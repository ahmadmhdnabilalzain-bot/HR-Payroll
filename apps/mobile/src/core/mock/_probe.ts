import { buildDemoCompany, homeRolePersonas, approvalsInbox, leaveRequests, esignDocs, esignProgress, payslipByEmployee, expiryFeed, waitingOnHr, homeTasksForEmployee, conversationsFor, messagesFor, myDocumentViews, teamToday, DEMO_LABELS_AR, DEMO_LABELS_EN } from "@payroll/demo-data";
const c = buildDemoCompany();
const ps = homeRolePersonas(c);
console.log(ps);
for (const p of ps) {
 const id = p.employeeId;
 console.log(p.role, "appr", approvalsInbox(c,id).length, "tasks", homeTasksForEmployee(c,id).length, "conv", conversationsFor(c,id).length, "docs", myDocumentViews(c,id).length, "slip", !!payslipByEmployee(c,id));
}
console.log(c.approvals);
console.log(c.leaveRequests.slice(0,3), c.leaveTypes.map(t=>[t.id,t.labelKey]));
const e = c.employees.find(x=>x.id===ps[0]!.employeeId)!;
console.log(e);
const s = payslipByEmployee(c, ps[0]!.employeeId)!;
console.log(s.payslip, s.trace.slice(0,2), c.payRun.totals.net, c.payRun.year);
const ed = esignDocs(c); console.log(ed.length, ed[0]); 
console.log(expiryFeed(c)[0], waitingOnHr(c)[0], homeTasksForEmployee(c, ps[2]!.employeeId)[0]);
const conv = conversationsFor(c, ps[2]!.employeeId); console.log(conv[0], messagesFor(c, conv[0]!.id, ps[2]!.employeeId)[0]);
console.log(Object.keys(DEMO_LABELS_EN).filter(k=>/leave|approval|expense/.test(k)));
console.log(teamToday(c, ps[3]!.employeeId));
