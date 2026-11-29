import type {
  ACCESSORIES,
  AssignCheck,
  AssignRefusal,
  ChargeKind,
  Checklist,
  Condition,
  CostKind,
  DrivingLicence,
  FleetAssignment,
  FleetCharge,
  FleetCost,
  FleetFine,
  FleetVehicle,
  LicenceState,
  Moment,
  Ownership,
  PermittedUse,
  Plate,
  ServiceDue,
  VehicleStatus,
} from "@payroll/demo-data";

/** Fleet: cars, who held them, licences, fines, charges and costs. */
export type {
  AssignCheck,
  AssignRefusal,
  ChargeKind,
  Checklist,
  Condition,
  CostKind,
  DrivingLicence,
  FleetAssignment,
  FleetCharge,
  FleetCost,
  FleetFine,
  FleetVehicle,
  LicenceState,
  Moment,
  Ownership,
  PermittedUse,
  Plate,
  ServiceDue,
  VehicleStatus,
};

export interface FleetData {
  vehicles: readonly FleetVehicle[];
  assignments: readonly FleetAssignment[];
  licences: readonly DrivingLicence[];
  fines: readonly FleetFine[];
  charges: readonly FleetCharge[];
  costs: readonly FleetCost[];
  accessories: typeof ACCESSORIES;
  statusText: Record<VehicleStatus, string>;
  useText: Record<PermittedUse, string>;
  conditionText: Record<Condition, string>;
  refusalText: Record<AssignRefusal, string>;
  costKindText: Record<CostKind, string>;
  plateText(p: Plate): string;
  vehicleName(v: FleetVehicle): string;
  /** The holder of a car at a moment, or null (no driver on record). */
  driverAt(list: readonly FleetAssignment[], vehicleId: string,
    at: Moment): FleetAssignment | null;
  heldNow(list: readonly FleetAssignment[], vehicleId: string)
    : FleetAssignment | null;
  carOf(list: readonly FleetAssignment[], employeeId: string)
    : FleetAssignment | null;
  licenceOf(employeeId: string): DrivingLicence | null;
  licenceState(l: DrivingLicence | null, on: string): LicenceState;
  assignRefusal(a: AssignCheck): AssignRefusal | null;
  serviceDue(v: FleetVehicle): ServiceDue;
  /** People whose licence on file is valid on a day. */
  mayDrive(on: string): string[];
}
