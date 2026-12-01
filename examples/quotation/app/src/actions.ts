/**
 * Actions of the quotation module on the OpenSilk core runtime (defineAction: permission → zod input →
 * Idempotency-Key → transaction → evidence → events). Business rules live in ./domain.ts.
 */
import { z } from 'zod';
import { sql } from 'kysely';
import { defineAction } from '@bizcity/platform/core/actions';
import type { ActionContext, AnyActionDef } from '@bizcity/platform/core/actions';
import { Errors } from '@bizcity/platform/core/errors';
import { registerModulePermissions } from '@bizcity/platform/core/auth';
import { newId } from '@bizcity/contracts';
import { lineAmount, quotationTotal, validUntil, priceOf, checkTransition, checkDiscount, RuleError } from './domain.ts';
import type { Status } from './domain.ts';

export const MODULE = 'quotation';
/** Roles confirmed in the business document (Q4): salesperson = own quotations, sales manager = every quotation + price list. */
export const ROLES = { salesperson: 'salesperson', manager: 'sales_manager' } as const;
export const PERMISSIONS = [
  { key: 'quotation:read', label: 'See own quotations', roles: [ROLES.salesperson, ROLES.manager] },
  { key: 'quotation:write', label: 'Create and edit own quotations', roles: [ROLES.salesperson, ROLES.manager] },
  { key: 'quotation:read-all', label: 'See and edit every quotation of the tenant', roles: [ROLES.manager] },
  { key: 'quotation:price-list', label: 'Maintain the price list', roles: [ROLES.manager] },
];
registerModulePermissions(MODULE, PERMISSIONS);

const decimal = z.union([z.number(), z.string().regex(/^\d+(\.\d+)?$/)]).transform(String);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const rule = <T>(fn: () => T): T => { try { return fn(); } catch (e) { if (e instanceof RuleError) throw Errors.validation(`${e.rule}: ${e.message}`); throw e; } };

const quotationOut = z.object({
  id: z.string(), number: z.string(), customer: z.string(), quoteDate: z.string(), validUntil: z.string(), status: z.enum(['draft', 'sent', 'won', 'lost']),
  total: z.string(), createdBy: z.string(),
  lines: z.array(z.object({ lineNo: z.number(), itemCode: z.string(), itemName: z.string(), qty: z.string(), unitPrice: z.string(), discount: z.string(), amount: z.string(), sourceRef: z.string().nullable() })),
});
type QuotationOut = z.infer<typeof quotationOut>;

async function load(ctx: ActionContext, id: string, forWrite = false): Promise<QuotationOut> {
  const tx = ctx.data.tx;
  const h = (await sql<{ id: string; number: string; customer: string; quote_date: string; valid_until: string; status: Status; total: string; created_by: string }>`
    SELECT id::text, number, customer, to_char(quote_date, 'YYYY-MM-DD') quote_date, to_char(valid_until, 'YYYY-MM-DD') valid_until, status, total::text, created_by
    FROM quotations WHERE id = ${id}::bigint AND tenant_id = ${ctx.tenant.id}::bigint ${forWrite ? sql`FOR UPDATE` : sql``}`.execute(tx)).rows[0];
  // Salespeople see only their own quotations; the sales manager sees all (Users and roles, Q4).
  if (!h || (h.created_by !== ctx.actor.id && !ctx.can('quotation:read-all'))) throw Errors.notFound('quotation');
  const lines = (await sql<{ line_no: number; item_code: string; item_name: string; qty: string; unit_price: string; discount: string; amount: string; source_ref: string | null }>`
    SELECT line_no, item_code, item_name, qty::text, unit_price::text, discount::text, amount::text, source_ref FROM quotation_lines WHERE quotation_id = ${id}::bigint ORDER BY line_no`.execute(tx)).rows;
  return {
    id: h.id, number: h.number, customer: h.customer, quoteDate: h.quote_date, validUntil: h.valid_until, status: h.status, total: h.total, createdBy: h.created_by,
    lines: lines.map((l) => ({ lineNo: l.line_no, itemCode: l.item_code, itemName: l.item_name, qty: l.qty, unitPrice: l.unit_price, discount: l.discount, amount: l.amount, sourceRef: l.source_ref })),
  };
}

export const upsertPriceItems = defineAction({
  id: 'quotation.price-items.upsert', title: 'Add or update price list items', permission: 'quotation:price-list',
  effect: 'write', idempotency: 'required', sideEffects: ['masterdata'], dryRun: true,
  input: z.object({ items: z.array(z.object({ itemCode: z.string().min(1), name: z.string().min(1), unitPrice: decimal })).min(1).max(5000) }),
  output: z.object({ created: z.number(), updated: z.number(), items: z.array(z.object({ itemCode: z.string(), itemId: z.string() })) }),
  expose: { http: { method: 'POST', path: '/api/v1/quotation/price-items' } },
  async handler(ctx, input) {
    let created = 0, updated = 0;
    const out: Array<{ itemCode: string; itemId: string }> = [];
    for (const it of input.items) {
      const cur = (await sql<{ item_id: string }>`SELECT item_id FROM quotation_price_items WHERE tenant_id = ${ctx.tenant.id}::bigint AND item_code = ${it.itemCode}`.execute(ctx.data.tx)).rows[0];
      if (cur) {
        await sql`UPDATE quotation_price_items SET name = ${it.name}, unit_price = ${it.unitPrice}::numeric, updated_at = now() WHERE tenant_id = ${ctx.tenant.id}::bigint AND item_id = ${cur.item_id}`.execute(ctx.data.tx);
        updated++; out.push({ itemCode: it.itemCode, itemId: cur.item_id });
      } else {
        const itemId = newId('item');
        await sql`INSERT INTO quotation_price_items (tenant_id, item_id, item_code, name, unit_price) VALUES (${ctx.tenant.id}::bigint, ${itemId}, ${it.itemCode}, ${it.name}, ${it.unitPrice}::numeric)`.execute(ctx.data.tx);
        created++; out.push({ itemCode: it.itemCode, itemId });
      }
    }
    return { created, updated, items: out };
  },
});

export const createQuotation = defineAction({
  id: 'quotation.quotation.create', title: 'Create a draft quotation', permission: 'quotation:write',
  effect: 'write', idempotency: 'required', sideEffects: ['documents'], dryRun: true,
  input: z.object({ number: z.string().min(1).max(40), customer: z.string().min(1), quoteDate: isoDate, validUntil: isoDate.optional() }),
  output: quotationOut,
  expose: { http: { method: 'POST', path: '/api/v1/quotation/quotations', status: 201 } },
  async handler(ctx, input) {
    const until = input.validUntil ?? rule(() => validUntil(input.quoteDate));
    const dup = (await sql`SELECT 1 FROM quotations WHERE tenant_id = ${ctx.tenant.id}::bigint AND number = ${input.number}`.execute(ctx.data.tx)).rows.length;
    if (dup) throw Errors.conflict(`quotation ${input.number} already exists`);
    const r = (await sql<{ id: string }>`
      INSERT INTO quotations (tenant_id, number, customer, quote_date, valid_until, created_by)
      VALUES (${ctx.tenant.id}::bigint, ${input.number}, ${input.customer}, ${input.quoteDate}::date, ${until}::date, ${ctx.actor.id}) RETURNING id::text`.execute(ctx.data.tx)).rows[0];
    await ctx.events.emit('quotation.quotation.created', { number: input.number }, { subject: `quotation.quotation:${r.id}` });
    return load(ctx, r.id);
  },
});

export const addLine = defineAction({
  id: 'quotation.line.add', title: 'Add a line to a draft quotation', permission: 'quotation:write',
  effect: 'write', idempotency: 'required', sideEffects: ['documents'], dryRun: true,
  input: z.object({ id: z.string().regex(/^\d+$/), itemCode: z.string().min(1), qty: decimal, discount: decimal.default('0'), sourceRef: z.string().max(200).optional() }),
  output: quotationOut,
  expose: { http: { method: 'POST', path: '/api/v1/quotation/quotations/:id/lines' } },
  async handler(ctx, input) {
    const q = await load(ctx, input.id, true);
    if (q.status !== 'draft') throw Errors.conflict(`a ${q.status} quotation cannot be changed`);
    const item = (await sql<{ item_id: string; name: string; unit_price: string }>`
      SELECT item_id, name, unit_price::text FROM quotation_price_items WHERE tenant_id = ${ctx.tenant.id}::bigint AND item_code = ${input.itemCode}`.execute(ctx.data.tx)).rows[0];
    const price = rule(() => priceOf(input.itemCode, new Map(item ? [[input.itemCode, item.unit_price]] : [])));
    rule(() => checkDiscount(input.discount));
    const amount = rule(() => lineAmount(input.qty, price, input.discount));
    const lineNo = q.lines.length + 1;
    await sql`INSERT INTO quotation_lines (tenant_id, quotation_id, line_no, item_id, item_code, item_name, qty, unit_price, discount, amount, source_ref)
      VALUES (${ctx.tenant.id}::bigint, ${input.id}::bigint, ${lineNo}, ${item!.item_id}, ${input.itemCode}, ${item!.name}, ${input.qty}::numeric, ${price}::numeric, ${input.discount}::numeric, ${amount}::numeric, ${input.sourceRef ?? null})`.execute(ctx.data.tx);
    const total = quotationTotal([...q.lines.map((l) => l.amount), amount]);
    await sql`UPDATE quotations SET total = ${total}::numeric, updated_at = now() WHERE id = ${input.id}::bigint`.execute(ctx.data.tx);
    return load(ctx, input.id);
  },
});

function transition(to: Status) {
  return defineAction({
    id: `quotation.quotation.${to === 'sent' ? 'send' : to === 'won' ? 'win' : 'lose'}`, title: `Mark a quotation ${to}`, permission: 'quotation:write',
    effect: 'write', idempotency: 'natural', sideEffects: ['documents'],
    input: z.object({ id: z.string().regex(/^\d+$/) }), output: quotationOut,
    expose: { http: { method: 'POST', path: `/api/v1/quotation/quotations/:id/${to === 'sent' ? 'send' : to === 'won' ? 'win' : 'lose'}` } },
    async handler(ctx, input) {
      const q = await load(ctx, input.id, true);
      if (q.status === to) return q; // natural idempotency: sending twice changes nothing
      rule(() => checkTransition(q.status, to, q.lines.length));
      await sql`UPDATE quotations SET status = ${to}, updated_at = now() WHERE id = ${input.id}::bigint`.execute(ctx.data.tx);
      await ctx.events.emit(`quotation.quotation.${to}`, { number: q.number, total: q.total }, { subject: `quotation.quotation:${q.id}` });
      return load(ctx, input.id);
    },
  });
}
export const sendQuotation = transition('sent');
export const winQuotation = transition('won');
export const loseQuotation = transition('lost');

export const getQuotation = defineAction({
  id: 'quotation.quotation.get', title: 'Read one quotation', permission: 'quotation:read', effect: 'read', idempotency: 'natural',
  input: z.object({ id: z.string().regex(/^\d+$/) }), output: quotationOut,
  expose: { http: { method: 'GET', path: '/api/v1/quotation/quotations/:id' } },
  handler: (ctx, input) => load(ctx, input.id),
});

export const listQuotations = defineAction({
  id: 'quotation.quotation.list', title: 'List quotations', permission: 'quotation:read', effect: 'read', idempotency: 'natural',
  input: z.object({ status: z.enum(['draft', 'sent', 'won', 'lost']).optional() }),
  output: z.object({ items: z.array(quotationOut.omit({ lines: true })) }),
  expose: { http: { method: 'GET', path: '/api/v1/quotation/quotations' } },
  async handler(ctx, input) {
    const all = ctx.can('quotation:read-all');
    const rows = (await sql<{ id: string; number: string; customer: string; quote_date: string; valid_until: string; status: Status; total: string; created_by: string }>`
      SELECT id::text, number, customer, to_char(quote_date, 'YYYY-MM-DD') quote_date, to_char(valid_until, 'YYYY-MM-DD') valid_until, status, total::text, created_by
      FROM quotations WHERE tenant_id = ${ctx.tenant.id}::bigint
      ${all ? sql`` : sql`AND created_by = ${ctx.actor.id}`} ${input.status ? sql`AND status = ${input.status}` : sql``} ORDER BY id`.execute(ctx.data.tx)).rows;
    return { items: rows.map((h) => ({ id: h.id, number: h.number, customer: h.customer, quoteDate: h.quote_date, validUntil: h.valid_until, status: h.status, total: h.total, createdBy: h.created_by })) };
  },
});

export const ACTIONS: AnyActionDef[] = [upsertPriceItems, createQuotation, addLine, sendQuotation, winQuotation, loseQuotation, getQuotation, listQuotations];
