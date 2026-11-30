import { add } from "@payroll/engine";
import { useDemo } from "../demo/state";
import { hrefOf } from "../demo/route";
import { useLocale } from "../i18n/LocaleProvider";
import { Money } from "../ui/Money";
import { DownloadDoc } from "../ui/DownloadDoc";
import { PageFoot, PageHead } from "../ui/templates";
import { useWorld } from "./actions";
import { carCosts, driverCosts } from "./costs";
import { carsDoc, costsDoc, finesDoc, STEPS } from "./report";
import s from "../asks/asks.module.css";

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
    <div className={`${s.page} ${s.frame}`}>
      <PageHead title={tr("swFleetIt.frTitle")}
        state={{ word: tr("swW2C.flCarsN", { count: cars.length }) }}
        back={{ label: tr("swFleetIt.frBack"),
          href: hrefOf("fleet", "vehicles") }}
        lede={tr("swFleetIt.frLede")} />
      <section className={s.form} aria-labelledby="fr-docs">
        <h2 id="fr-docs" className={s.sectionTitle}>
          {tr("swFleetIt.frDocsH")}</h2>
        <ul className={s.mine}>
          <li className={s.mineRow}><span>{tr("swFleetIt.frCarsReport")}</span>
            <DownloadDoc doc={() => carsDoc(data, w)}
              filename="company-cars-report" /></li>
          <li className={s.mineRow}><span>{tr("swFleetIt.frFinesReport")}</span>
            <DownloadDoc doc={() => finesDoc(data, w)}
              filename="traffic-fines-report" /></li>
          <li className={s.mineRow}><span>{tr("swFleetIt.frCostsReport")}</span>
            <DownloadDoc doc={() => costsDoc(data, w)}
              filename="fleet-cost-report" /></li>
        </ul>
      </section>
      <section className={s.form} aria-labelledby="fr-car">
        <h2 id="fr-car" className={s.sectionTitle}>
          {tr("swFleetIt.frCarH")}</h2>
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
      </section>
      <section className={s.form} aria-labelledby="fr-driver">
        <h2 id="fr-driver" className={s.sectionTitle}>
          {tr("swFleetIt.frDriverH")}</h2>
        <p className={s.muted}>{tr("swFleetIt.frDriverNote")}</p>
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
      </section>
      <section className={s.form} aria-labelledby="fr-manual">
        <h2 id="fr-manual" className={s.sectionTitle}>
          {tr("swFleetIt.frManualH")}</h2>
        <p>{tr("swFleetIt.frManualP", { before, after })}</p>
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
      </section>
      <PageFoot />
    </div>
  );
}
