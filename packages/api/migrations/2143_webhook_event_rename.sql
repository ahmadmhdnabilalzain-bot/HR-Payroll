-- The pay-run sign-off webhook event was renamed from "pay-run.approved"
-- to "pay-run.signed-off". Stored subscriptions that name the old event
-- are rewritten to the new name. The list keeps its order, each name
-- appears once (an endpoint that had both keeps the first), and rows
-- without the old name are not touched. Additive: no column or
-- constraint changes.

UPDATE webhook_endpoints AS w
SET events = ARRAY(
  SELECT m.name
  FROM (
    SELECT CASE WHEN u.name = 'pay-run.approved'
      THEN 'pay-run.signed-off' ELSE u.name END AS name,
      min(u.ord) AS first_at
    FROM unnest(w.events) WITH ORDINALITY AS u (name, ord)
    GROUP BY 1
  ) AS m
  ORDER BY m.first_at
)
WHERE 'pay-run.approved' = ANY (w.events);
