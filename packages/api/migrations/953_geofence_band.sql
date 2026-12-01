-- Ruling 12 follow-up (controller, 1 Dec 2026): a clock-in keeps how far it
-- was from its work site as a band, never as exact metres. New rows write
-- geofence_band; geofence_distance_m stays on old rows and is no longer
-- written or read.
ALTER TABLE attendance
  ADD COLUMN geofence_band text
    CHECK (geofence_band IN ('under-50', '50-200', '200-500', 'over-500'));
