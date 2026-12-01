/**
 * What the clock module adds to the registry (spec C5, geofence): the
 * Work sites nav area, the geofence actions and the state slice they
 * change. Read by kernel-registry.test.ts.
 */
export default {
  areas: ["time.work-sites", "time.geofence-review"],
  reducers: ["geo-refuse", "geo-review", "geo-demo-fix",
    "geo-override"],
  stateKeys: ["clockGeo"],
};
