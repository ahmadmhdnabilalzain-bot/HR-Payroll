-- The 15 expense accounts the claim map starts categories on (LEDGER
-- 24bn). `accounts.json` has had them since 24bn, but a company that
-- chose its chart before that copied the chart without them, and a claim
-- must never post to an account the company does not have (it is held
-- as ACCOUNT_NOT_OPEN, never a guessed account). This adds each missing
-- account to every entity whose chart was already copied, in both modes,
-- exactly as `accounts.json` states it. Idempotent: an account the
-- entity already has (same code, whatever its name or state) is never
-- touched, so a second run adds nothing. The names are the file's;
-- the Arabic names are drafts until a native reader signs them off.
INSERT INTO ledger_accounts (company_id, entity_id, code, name, name_ar,
  name_ar_reviewed, type, normal_side, contra, class, modes, profile,
  ct_tag, default_tax_code, presentation, wrong_side, active, created_by,
  created_at, updated_at)
SELECT e.company_id, e.id, v.code, v.name, v.name_ar, false, 'expense',
  'debit', false, 'normal', ARRAY['sub-ledger', 'books']::text[], NULL,
  v.ct_tag, NULL, '{}'::jsonb, 'show', true, e.created_by, now(), now()
FROM ledger_entities e
CROSS JOIN (VALUES
  ('5330', 'Medical, paid by staff',
    'تكاليف طبية يدفعها الموظفون', 'deductible'),
  ('6250', 'Parking', 'مواقف السيارات', 'deductible'),
  ('6260', 'Mileage allowance', 'بدل المسافة', 'deductible'),
  ('6520', 'Gifts to non-staff',
    'الهدايا لغير الموظفين', 'entertainment-partial'),
  ('6530', 'Staff welfare and events',
    'رعاية الموظفين وفعالياتهم', 'deductible'),
  ('6540', 'Memberships and licences', 'العضويات والتراخيص', 'deductible'),
  ('6550', 'Postage and courier', 'البريد والشحن', 'deductible'),
  ('6610', 'Business travel, flights', 'سفر العمل، الطيران', 'deductible'),
  ('6620', 'Business travel, hotels', 'سفر العمل، الفنادق', 'deductible'),
  ('6630', 'Local transport and taxis',
    'النقل المحلي وسيارات الأجرة', 'deductible'),
  ('6640', 'Meals and subsistence', 'الوجبات والإعاشة', 'deductible'),
  ('6650', 'Per diem allowances', 'بدلات السفر اليومية', 'deductible'),
  ('6660', 'Telephone and internet', 'الهاتف والإنترنت', 'deductible'),
  ('6670', 'Office supplies', 'مستلزمات المكاتب', 'deductible'),
  ('6690', 'Other claims, for review',
    'مطالبات أخرى قيد المراجعة', 'deductible')
) AS v (code, name, name_ar, ct_tag)
WHERE e.chart_template IS NOT NULL
ON CONFLICT (company_id, entity_id, code) DO NOTHING;
