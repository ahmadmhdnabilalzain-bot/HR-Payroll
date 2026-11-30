import { add } from "@payroll/engine";
import { useDemo } from "../demo/state";
import { hrefOf } from "../demo/route";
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
  const w = useWorld();
  const cars = carCosts(data, w);
  const drivers = driverCosts(data, w);
  const before = STEPS.reduce((n, x) => n + x.before, 0);
  const after = STEPS.reduce((n, x) => n + x.after, 0);
  const nm = (id: string): string => data.people.person(id)?.name.en ?? id;
  return (
    <div className={`${s.page} ${s.frame}`}>
      <PageHead title="Fleet report"
        state={{ word: `${cars.length} ${cars.length === 1 ? "car"
          : "cars"}` }}
        back={{ label: "Company cars", href: hrefOf("fleet", "vehicles") }}
        lede={"The cars, the fines and what each car and each driver " +
          "costs. A fine counts as a cost once the General manager has " +
          "signed off the payment."} />
      <section className={s.form} aria-labelledby="fr-docs">
        <h2 id="fr-docs" className={s.sectionTitle}>Reports to download</h2>
        <ul className={s.mine}>
          <li className={s.mineRow}><span>Company cars report</span>
            <DownloadDoc doc={() => carsDoc(data, w)}
              filename="company-cars-report" /></li>
          <li className={s.mineRow}><span>Traffic fines report</span>
            <DownloadDoc doc={() => finesDoc(data, w)}
              filename="traffic-fines-report" /></li>
          <li className={s.mineRow}><span>Cost per car and per driver</span>
            <DownloadDoc doc={() => costsDoc(data, w)}
              filename="fleet-cost-report" /></li>
        </ul>
      </section>
      <section className={s.form} aria-labelledby="fr-car">
        <h2 id="fr-car" className={s.sectionTitle}>Cost per car</h2>
        <table className={s.table}>
          <thead><tr><th>Car</th><th>Fuel</th><th>Service and repair</th>
            <th>Tolls and parking</th><th>Fines paid</th><th>Fines open</th>
            <th>Total</th></tr></thead>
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
        <h2 id="fr-driver" className={s.sectionTitle}>Cost per driver</h2>
        <p className={s.muted}>From the driver at the time of each line.
          It is cost to the company, not a deduction.</p>
        <table className={s.table}>
          <thead><tr><th>Driver</th><th>Fuel</th><th>Tolls</th>
            <th>Parking</th><th>Fines paid</th><th>Fines open</th>
            <th>Total</th></tr></thead>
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
          Manual steps before and after</h2>
        <p>Before: {before} manual steps for these six jobs. After:{" "}
          {after}. The count is a demo assumption from a spreadsheet and
          messages process, not a measurement.</p>
        <table className={s.table}>
          <thead><tr><th>Job</th><th>Before</th><th>After</th></tr></thead>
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
