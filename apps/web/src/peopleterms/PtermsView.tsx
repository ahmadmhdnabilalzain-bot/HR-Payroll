import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import type { ViewProps } from "../kernel/ui";
import { seatOf } from "./access";
import { CategoriesPage } from "./Categories";
import { PeopleList } from "./People";
import { PersonPage } from "./Person";
import { PolicyPage } from "./Policy";
import { CategoryPeople, ReportPage } from "./Report";
import { Outside } from "./Shell";

/**
 * `#/pterms`: terms, pay terms and categories.
 *
 *   #/pterms                    company payroll policy defaults
 *   #/pterms/people             everyone, terms in force, category
 *   #/pterms/person/<id>        one person: versions, explain, category
 *   #/pterms/categories         the company's categories and flags
 *   #/pterms/report             counts per category
 *   #/pterms/category/<id>      the people in one category
 *
 * HR and the General manager open every page; a person is taken to
 * their own terms and reads nothing else; the IT role none.
 */
export function PtermsView(p: ViewProps) {
  const { data, state } = useDemo();
  const seat = seatOf(state.role);
  const [page, id] = p.rest;
  if (seat === "none") return <Outside />;
  if (seat === "own") {
    const me = personFor(data, state.role);
    return page === "person" && id !== undefined
      ? <PersonPage key={id} employeeId={id} />
      : <PersonPage key="own" employeeId={me} />;
  }
  switch (page) {
    case undefined: return <PolicyPage />;
    case "people": return <PeopleList />;
    case "person": return id === undefined ? <PeopleList />
      : <PersonPage key={id} employeeId={id} />;
    case "categories": return <CategoriesPage />;
    case "report": return <ReportPage />;
    case "category": return id === undefined ? <ReportPage />
      : <CategoryPeople key={id} id={id} />;
    default: return <PolicyPage />;
  }
}
