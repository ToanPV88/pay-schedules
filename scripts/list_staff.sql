SELECT s.id, d.nces_id, d.state, d.name, s.school_year, s.title, s.pay_basis, sd.url,
  (SELECT group_concat(l.label_raw, ' ¦ ') FROM lanes l WHERE l.schedule_id = s.id) AS lanes,
  (SELECT max(c.amount_cents) FROM cells c WHERE c.schedule_id = s.id) AS max_cents
FROM schedules s
JOIN districts d ON d.id = s.district_id
LEFT JOIN source_documents sd ON sd.id = s.source_document_id
WHERE s.status = 'published' AND s.schedule_type = 'teacher' AND (
  s.title LIKE '%superintend%' OR s.title LIKE '%principal%' OR s.title LIKE '%director%'
  OR s.title LIKE '%chief%' OR s.title LIKE '%management%' OR s.title LIKE '%cabinet%'
  OR s.title LIKE '%administrator%'
  OR EXISTS (SELECT 1 FROM lanes l WHERE l.schedule_id = s.id AND (
    l.label_raw LIKE '%superintend%' OR l.label_raw LIKE '%principal%'
    OR l.label_raw LIKE '%director%' OR l.label_raw LIKE '%chief%'
    OR l.label_raw LIKE '%management%' OR l.label_raw LIKE '%cabinet%'
    OR l.label_raw LIKE '%administrator%'))
  OR sd.url LIKE '%admin%' OR sd.url LIKE '%cabinet%' OR sd.url LIKE '%manag%'
  OR sd.url LIKE '%director%' OR sd.url LIKE '%principal%' OR sd.url LIKE '%superintend%'
  OR EXISTS (SELECT 1 FROM district_summary m WHERE m.schedule_id = s.id
    AND s.pay_basis = 'annual' AND m.max_salary_cents >= 20000000)
)
ORDER BY max_cents DESC
