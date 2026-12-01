/**
 * Reproduce the confirmed business document of this app from the workbook:
 * excel-to-anything draft → the owner's answers (below) → check → spec (Clone Everything, pinned).
 *
 *   node spec/make-spec.ts            (writes spec/run/…, copies the result next to this file)
 *
 * Owner's decision for the first vertical slice (2026-12-01): agent-kit, tax out of scope (later through the accounting kit).
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, cpSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { main } from '../../../../cli.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const workbook = fileURLToPath(new URL('../../../../research/poc/fixtures/quotation.xlsx', import.meta.url));

export function ownerAnswers(dir: string): void {
  let doc = readFileSync(join(dir, 'business-doc.md'), 'utf8');
  const lines = doc.split('\n');
  const drop = (re: RegExp) => { const i = lines.findIndex((l) => re.test(l)); if (i >= 0) lines.splice(i, 1); };
  // Tax and the total with tax go to a later integration with the accounting kit (owner, 2026-12-01).
  drop(/^- BR-3: Quote!C11 = ROUND\(C10\*0\.08,0\)/);
  drop(/^- BR-4: Quote!C12 = C10\+C11/);
  drop(/^- AT-3: .*\(BR-3\)\.$/);
  drop(/^- AT-4: .*\(BR-4\)\.$/);
  doc = lines.join('\n')
    .replace(/<to confirm: who uses this app[^>]*>/, 'Salespeople prepare quotations from the price list, send them and record whether they were won or lost. Replaces one workbook per quotation and the hidden price sheet.')
    .replace('- <to confirm: role>: <to confirm: what this role can do, and on whose records>', '- Salesperson: creates, edits and sends their own quotations\n- Sales manager: sees and edits every quotation and maintains the price list')
    .replace(/- BR-6: Lines\[Unit price\] = IFERROR\(VLOOKUP\(\[Item code\],Items!A:C,3,FALSE\),0\) \(EV-006\)/, '- BR-6: Lines[Unit price] = the price of the item in the price list; an item without a price cannot be added (EV-006)')
    .replace('## Out of scope\n', '## Out of scope\n\n- Tax (8% typed in Quote!C11) and the total with tax (Quote!C12): later, through the accounting kit (EV-003, EV-004)\n');
  writeFileSync(join(dir, 'business-doc.md'), doc);
  const answers: Record<string, string> = {
    Q1: 'Tax is out of scope for this version; it will come from the accounting settings.',
    Q2: 'Refuse: an item without a price cannot be added.',
    Q3: 'Yes.',
    Q4: 'Salesperson: own quotations; sales manager: all.',
    Q5: 'Reference data: the price list.',
    Q6: 'Default 15 days; the salesperson may set another date.',
    Q7: 'Same as Q2.',
  };
  const qs = readFileSync(join(dir, 'questions.md'), 'utf8').split('\n').map((l) => {
    const m = /^\| (Q\d+) \|/.exec(l);
    return m && answers[m[1]] ? l.replace(/\| \|$/, `| ${answers[m[1]]} |`) : l;
  });
  writeFileSync(join(dir, 'questions.md'), qs.join('\n'));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(process.argv[1])) {
  const out = join(here, 'run');
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  if (await main(['draft', workbook, '--out', out]) !== 0) process.exit(1);
  const dir = join(out, readdirSync(out)[0]);
  ownerAnswers(dir);
  const code = await main(['spec', dir, '--source', workbook]);
  if (code !== 0) process.exit(code);
  for (const f of ['business-doc.md', 'questions.md', 'traceability.json', 'excel-evidence.json']) cpSync(join(dir, f), join(here, f));
  cpSync(join(dir, '.clone'), join(here, 'clone'), { recursive: true });
  const spec = JSON.parse(readFileSync(join(here, 'clone', 'business-spec.json'), 'utf8'));
  console.log(`\nroute: ${spec.route.kit} (${spec.route.reason})`);
  rmSync(out, { recursive: true, force: true });
}
