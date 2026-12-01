-- Quotation app (recovered from quotation.xlsx by Excel to Anything). Source "quotation", applied after the core migrations.
-- Tenant isolation uses the core's bizcity_tenant_visible() like every core table.

-- Price list: reference data the quotation app owns (workbook sheet "Items", EV-011 key Item code).
-- item_id is the immutable ULID (spine R-SPINE-1); item_code keeps the workbook's text code, leading zeros included.
CREATE TABLE public.quotation_price_items (
  tenant_id bigint NOT NULL REFERENCES public.tenants(id),
  item_id text NOT NULL,
  item_code text NOT NULL,
  name text NOT NULL,
  unit_price numeric(18,2) NOT NULL CHECK (unit_price >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, item_id),
  UNIQUE (tenant_id, item_code)
);
COMMENT ON TABLE public.quotation_price_items IS 'Price list of the quotation app (workbook sheet Items). Projection keyed by item_id; the item master stays with its owner app.';
COMMENT ON COLUMN public.quotation_price_items.item_id IS 'Immutable item identifier (ULID).';
COMMENT ON COLUMN public.quotation_price_items.item_code IS 'Item code as typed in the workbook (text, leading zeros kept).';
COMMENT ON COLUMN public.quotation_price_items.unit_price IS 'Unit price in đồng.';

CREATE TABLE public.quotations (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id bigint NOT NULL REFERENCES public.tenants(id),
  number text NOT NULL,
  customer text NOT NULL,
  quote_date date NOT NULL,
  valid_until date NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'won', 'lost')),
  total numeric(18,2) NOT NULL DEFAULT 0,
  created_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, number)
);
COMMENT ON TABLE public.quotations IS 'Quotation header (workbook sheet Quote). Workflow draft -> sent -> won / lost (EV-008).';
COMMENT ON COLUMN public.quotations.customer IS 'Customer reference (partner code or name until the partner master is connected).';
COMMENT ON COLUMN public.quotations.valid_until IS 'BR-1: quote date + 15 days by default.';
COMMENT ON COLUMN public.quotations.total IS 'BR-2: sum of line amounts, recomputed on every line change.';
COMMENT ON COLUMN public.quotations.created_by IS 'Actor that created the quotation (user:<id>); salespeople see only their own.';

CREATE TABLE public.quotation_lines (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id bigint NOT NULL REFERENCES public.tenants(id),
  quotation_id bigint NOT NULL REFERENCES public.quotations(id),
  line_no integer NOT NULL,
  item_id text NOT NULL,
  item_code text NOT NULL,
  item_name text NOT NULL,
  qty numeric(18,4) NOT NULL CHECK (qty > 0),
  unit_price numeric(18,2) NOT NULL CHECK (unit_price > 0),
  discount numeric(6,4) NOT NULL DEFAULT 0 CHECK (discount >= 0 AND discount <= 0.3),
  amount numeric(18,2) NOT NULL,
  source_ref text,
  UNIQUE (quotation_id, line_no),
  FOREIGN KEY (tenant_id, item_id) REFERENCES public.quotation_price_items(tenant_id, item_id)
);
COMMENT ON TABLE public.quotation_lines IS 'Quotation lines (workbook sheet Lines).';
COMMENT ON COLUMN public.quotation_lines.unit_price IS 'BR-6: price of the item when the line was added; must be > 0.';
COMMENT ON COLUMN public.quotation_lines.discount IS 'BR-8: between 0 and 0.3.';
COMMENT ON COLUMN public.quotation_lines.amount IS 'BR-7: ROUND(qty × unit price × (1 − discount), 0).';
COMMENT ON COLUMN public.quotation_lines.source_ref IS 'Workbook row this line was imported from (sha256 prefix + sheet!row), null when typed in the app.';

ALTER TABLE public.quotation_price_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotation_price_items FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON public.quotation_price_items USING (public.bizcity_tenant_visible(tenant_id)) WITH CHECK (public.bizcity_tenant_visible(tenant_id));
ALTER TABLE public.quotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotations FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON public.quotations USING (public.bizcity_tenant_visible(tenant_id)) WITH CHECK (public.bizcity_tenant_visible(tenant_id));
ALTER TABLE public.quotation_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotation_lines FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON public.quotation_lines USING (public.bizcity_tenant_visible(tenant_id)) WITH CHECK (public.bizcity_tenant_visible(tenant_id));
