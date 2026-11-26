import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import {
  createAssignments,
  listAssignments,
  updateAssignment,
} from "../talent/assignments";
import {
  certAlerts,
  createCert,
  listCerts,
  trainingCompliance,
  updateCert,
} from "../talent/certifications";
import {
  createCourse,
  createRequirement,
  listCourses,
  listRequirements,
  updateCourse,
  updateRequirement,
} from "../talent/courses";

/** Plan 10 Task 7: training, certifications, compliance. */
export function registerTalentTrainingRoutes(app: App, deps: AppDeps) {
  register(app, deps, "listCourses", listCourses);
  register(app, deps, "createCourse", createCourse);
  register(app, deps, "updateCourse", updateCourse);
  register(app, deps, "listTrainingRequirements", listRequirements);
  register(app, deps, "createTrainingRequirement", createRequirement);
  register(app, deps, "updateTrainingRequirement", updateRequirement);
  register(app, deps, "listTrainingAssignments", listAssignments);
  register(app, deps, "createTrainingAssignments", createAssignments);
  register(app, deps, "updateTrainingAssignment", updateAssignment);
  register(app, deps, "listCertifications", listCerts);
  register(app, deps, "createCertification", createCert);
  register(app, deps, "updateCertification", updateCert);
  register(app, deps, "listCertificationAlerts", certAlerts);
  register(app, deps, "getTrainingCompliance", trainingCompliance);
}
