import { add } from "@payroll/engine";
import { useDemo } from "../demo/state";
import { hrefOf } from "../demo/route";
import { useLocale } from "../i18n/LocaleProvider";
import { Money } from "../ui/Money";
import { DownloadDoc } from "../ui/DownloadDoc";
import { Card, SectionHeader } from "../ui/kit";
import { PageFoot, PageHead } from "../ui/templates";
import { useWorld } from "./actions";
import { carCosts, driverCosts } from "./costs";
import { carsDoc, costsDoc, finesDoc, STEPS } from "./report";
import s from "./Fleet.module.css";

/**
 * `#/fleet/report`: the vehicle report, the fines report and the cost
 * per car and per driver, each as a PDF on the letterhead with CSV and
 * Excel beside it. Hide amounts masks every figure, also in the files.
 * HR and the General manager only.
 */
export function FleetReport() {
  const { data } = useDemo();
  const { t: tr } = useLocale();
  const w = useWorld();
  const cars = carCosts(data, w);
  const drivers = driverCosts(data, w);
  const before = STEPS.reduce((n, x) => n + x.before, 0);
  const after = STEPS.reduce((n, x) => n + x.after, 0);
  const nm = (id: string): string => data.people.person(id)?.name.en ?? id;
  return (
    <div className={s.page}>
      <PageHead title={tr("swFleetIt.frTitle")}
        state={{ word: tr("swW2C.flCarsN", { count: cars.length }) }}
        back={{ label: tr("swFleetIt.frBack"),
          href: hrefOf("fleet", "vehicles") }}
        lede={tr("swFleetIt.frLede")} />
      <Card as="section" labelledBy="fr-docs" pad="md">
        <div className={s.form}>
          <SectionHeader level={2} id="fr-docs"
            title={tr("swFleetIt.frDocsH")} />
          <ul className={s.mine}>
            <li className={s.mineRow}>
              <span>{tr("swFleetIt.frCarsReport")}</span>
              <DownloadDoc doc={() => carsDoc(data, w)}
                filename="company-cars-report" /></li>
            <li className={s.mineRow}>
              <span>{tr("swFleetIt.frFinesReport")}</span>
              <DownloadDoc doc={() => finesDoc(data, w)}
                filename="traffic-fines-report" /></li>
            <li className={s.mineRow}>
              <span>{tr("swFleetIt.frCostsReport")}</span>
              <DownloadDoc doc={() => costsDoc(data, w)}
                filename="fleet-cost-report" /></li>
          </ul>
        </div>
      </Card>
      <Card as="section" labelledBy="fr-car" pad="md">
        <div className={s.form}>
          <SectionHeader level={2} id="fr-car"
            title={tr("swFleetIt.frCarH")} />
          <div className={s.scroll}>
            <table className={s.table}>
              <thead><tr><th>{tr("swFleetIt.frColCar")}</th>
                <th>{tr("swFleetIt.frColFuel")}</th>
                <th>{tr("swFleetIt.frColService")}</th>
                <th>{tr("swFleetIt.frColTollsParking")}</th>
                <th>{tr("swFleetIt.frColFinesPaid")}</th>
                <th>{tr("swFleetIt.frColFinesOpen")}</th>
                <th>{tr("swFleetIt.frColTotal")}</th></tr></thead>
              <tbody>
                {cars.map((c) => {
                  const v = w.vehicles.find((x) => x.id === c.vehicleId)!;
                  return (
                    <tr key={c.vehicleId}><td>{data.fleet.plateText(v.plate)}
                    </td><td><Money value={c.fuel} size="sm" /></td>
                    <td><Money value={add(c.service,
                      c.repair)} size="sm" /></td>
                    <td><Money value={add(c.tolls,
                      c.parking)} size="sm" /></td>
                    <td><Money value={c.fines} size="sm" /></td>
                    <td><Money value={c.open} size="sm" /></td>
                    <td><Money value={c.total} size="sm" /></td></tr>);
                })}
              </tbody>
            </table>
          </div>
        </div>
      </Card>
      <Card as="section" labelledBy="fr-driver" pad="md">
        <div className={s.form}>
          <SectionHeader level={2} id="fr-driver"
            title={tr("swFleetIt.frDriverH")} />
          <p className={s.muted}>{tr("swFleetIt.frDriverNote")}</p>
          <div className={s.scroll}>
            <table className={s.table}>
              <thead><tr><th>{tr("swFleetIt.frColDriver")}</th>
                <th>{tr("swFleetIt.frColFuel")}</th>
                <th>{tr("swFleetIt.frColTolls")}</th>
                <th>{tr("swFleetIt.frColParking")}</th>
                <th>{tr("swFleetIt.frColFinesPaid")}</th>
                <th>{tr("swFleetIt.frColFinesOpen")}</th>
                <th>{tr("swFleetIt.frColTotal")}</th></tr></thead>
              <tbody>
                {drivers.map((c) => (
                  <tr key={c.employeeId}><td>{nm(c.employeeId)}</td>
                    <td><Money value={c.fuel} size="sm" /></td>
                    <td><Money value={c.tolls} size="sm" /></td>
                    <td><Money value={c.parking} size="sm" /></td>
                    <td><Money value={c.fines} size="sm" /></td>
                    <td><Money value={c.open} size="sm" /></td>
                    <td><Money value={c.total} size="sm" /></td></tr>))}
              </tbody>
            </table>
          </div>
        </div>
      </Card>
      <Card as="section" labelledBy="fr-manual" pad="md">
        <div className={s.form}>
          <SectionHeader level={2} id="fr-manual"
            title={tr("swFleetIt.frManualH")} />
          <p>{tr("swFleetIt.frManualP", { before, after })}</p>
          <div className={s.scroll}>
            <table className={s.table}>
              <thead><tr><th>{tr("swFleetIt.frColJob")}</th>
                <th>{tr("swFleetIt.frColBefore")}</th>
                <th>{tr("swFleetIt.frColAfter")}</th></tr></thead>
              <tbody>
                {STEPS.map((x) => (
                  <tr key={x.job}><td>{x.job}</td><td>{x.before}</td>
                    <td>{x.after}</td></tr>))}
              </tbody>
            </table>
          </div>
        </div>
      </Card>
      <PageFoot />
    </div>
  );
}
