-- Ruling 12 (controller, 1 Dec 2026): company setting that refuses a
-- clock-in outside its work site. Off by default: the default policy is to
-- accept it and flag it for review.
ALTER TABLE company_time_settings
  ADD COLUMN refuse_outside_site boolean NOT NULL DEFAULT false;
