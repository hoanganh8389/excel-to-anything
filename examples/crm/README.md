# CRM list → contact spine (crm-kit / open-cake)

[`tests/fixtures/crm.xlsx`](../../tests/fixtures/crm.xlsx) is a synthetic customer list with the cases that break CRM imports: the same person typed twice (with and without accents), two different people with the same name, a look-alike sharing a phone with someone else, a contact with no phone or e-mail, and a broken phone number.

```bash
e2a="npx -y github:hoanganh8389/excel-to-anything"
$e2a draft crm.xlsx --out .excel-to-anything                     # routes to opensilk-crm-kit
$e2a migrate .excel-to-anything/<run> --plan migration-plan.json --source crm.xlsx
```

| Row | Result |
| --- | --- |
| Nguyễn Văn An, 0912 000 001 | accepted, phone `+84912000001` |
| Nguyen Van An, +84912000001 | duplicate of row 2 (same phone, same name without accents): kept once |
| Trần Thị Bình, 0987654321 | accepted |
| Trần Thị Bình, 0911111111 | accepted: same name, different phone → a different person |
| Lê Minh (no phone, no e-mail) | rejected: a name is not an identity |
| Phạm Hoa, 0987654321 | rejected for review: shares a phone with row 4 but the name differs |
| Bad Phone, 12345 | rejected: not a phone number |

`--apply` sends each accepted contact to open-cake's `POST /api/v1/contacts/resolve` with its identities (the body comes from `bodyTemplate` in [`migration-plan.json`](migration-plan.json)) and gets a stable `contact_id` back.

**Blocked today:** the open-cake server answers `501 CAPABILITY_MISSING` for `cake.contact.resolve` (the action exists as a spec, the server part is planned). See [P6c](../../docs/phases/P6c-crm.md).
