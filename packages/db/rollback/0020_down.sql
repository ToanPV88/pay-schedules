-- Hoàn tác migration 0020 (D-166). KHÔNG nằm trong packages/db/migrations (wrangler sẽ áp dụng nó).
-- Chạy: npx wrangler d1 execute <DB> --remote --file packages/db/rollback/0020_down.sql
-- Trước khi chạy: sao lưu bằng scripts/d1-backup.sh. Rollback xóa MỌI dữ liệu trong các bảng mới
-- (employers, chức danh, bảng lương employer). Các bảng cũ (districts, schedules, lanes, steps,
-- cells...) không bị đụng: migration 0020 chỉ thêm, nên dữ liệu giáo viên nguyên vẹn.
-- Cuối tệp xóa dòng ghi nhận migration để wrangler có thể áp dụng lại 0020 sau này.

DROP TRIGGER IF EXISTS districts_to_employers_insert;
DROP TRIGGER IF EXISTS districts_to_employers_update;
DROP TRIGGER IF EXISTS districts_to_employers_delete;
DROP TRIGGER IF EXISTS schedule_occupations_publish_gate;
DROP TRIGGER IF EXISTS schedule_occupations_publish_gate_update;
DROP TRIGGER IF EXISTS rate_schedules_no_demote;
DROP TRIGGER IF EXISTS employers_uid_immutable;

DROP TABLE IF EXISTS employer_document_candidates;
DROP TABLE IF EXISTS employer_pipeline;
DROP TABLE IF EXISTS source_document_employers;
DROP TABLE IF EXISTS schedule_occupations;
DROP TABLE IF EXISTS pay_rates;
DROP TABLE IF EXISTS rate_schedules;
DROP TABLE IF EXISTS classification_occupations;
DROP TABLE IF EXISTS job_classifications;
DROP TABLE IF EXISTS employers;
DROP TABLE IF EXISTS pay_bases;
DROP TABLE IF EXISTS occupations;
DROP TABLE IF EXISTS occupation_groups;

-- Các loại employer thêm bởi 0020 (employer_types được districts tham chiếu: chỉ xóa loại không dùng).
DELETE FROM employer_types
 WHERE code IN ('city', 'county', 'consolidated_city_county', 'special_district', 'state',
                'federal', 'hospital', 'other')
   AND code NOT IN (SELECT employer_type FROM districts);

DELETE FROM d1_migrations WHERE name = '0020_multi_occupation.sql';
