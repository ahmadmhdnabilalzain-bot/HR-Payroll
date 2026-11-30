-- Attendance rows written by a confirmed device match.
-- Convention: employee_id is the OWNER of the row (the person the punch
-- was matched to); created_by is the ACTOR who confirmed the match;
-- device_punch_id links the row to its punch. The unique index means
-- one punch can never create two rows (a second match is a no-op).

ALTER TABLE attendance DROP CONSTRAINT attendance_source_check;
ALTER TABLE attendance ADD CONSTRAINT attendance_source_check
  CHECK (source IN ('self', 'hr', 'correction', 'device'));

ALTER TABLE attendance
  ADD COLUMN created_by uuid,
  ADD COLUMN device_punch_id uuid REFERENCES device_punches (id),
  ADD CONSTRAINT attendance_device_link
    CHECK (device_punch_id IS NULL OR source = 'device');

CREATE UNIQUE INDEX attendance_device_punch_once
  ON attendance (device_punch_id) WHERE device_punch_id IS NOT NULL;
