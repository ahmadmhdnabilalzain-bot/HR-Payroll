-- Plan 10 Task 5: final ratings set at calibration. The rating is a
-- plain integer (calibration counts it); the reason is sealed with
-- the company key (column final_reason_enc).

ALTER TABLE appraisals ADD COLUMN final_rating integer;
ALTER TABLE appraisals ADD COLUMN final_reason_enc text;
ALTER TABLE appraisals ADD COLUMN final_set_by uuid REFERENCES users (id);
ALTER TABLE appraisals ADD COLUMN final_set_at timestamptz;
