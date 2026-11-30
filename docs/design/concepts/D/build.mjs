// node build.mjs  -> writes the interactive pages next to this file.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const D = dirname(fileURLToPath(import.meta.url));

const ic = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-${n}"/></svg>`;
const P = { arr: 'M5 12h14M13 6l6 6-6 6', check: 'M5 12.5l4.5 4.5L19 7.5', hist: 'M4 12a8 8 0 108-8 8 8 0 00-6 2.7M4 4v4h4M12 8v4l3 2', chev: 'M9 6l6 6-6 6', x: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14', filter: 'M4 6h16M7 12h10M10 18h4', idx: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', fold: 'M15 6l-6 6 6 6', search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4', more: 'M5 12h.01M12 12h.01M19 12h.01', letter: 'M4 6h16v12H4zM4 7l8 6 8-6', req: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5', clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2', doc: 'M7 3h7l4 4v14H7zM14 3v5h4', pay: 'M3 7h18v11H3zM3 11h18M7 15h3', ask: 'M5 5h14v10H9l-4 4zM9 9h6' };
// inline icons: arrow, tick
const arr = (c = 'flip') => `<svg class="i arr ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P.arr}"/></svg>`;
const tick = `<svg class="i tick" viewBox="0 0 24 24" aria-hidden="true"><path d="${P.check}"/></svg>`;
const I = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const amt = (v) => { const i = v.lastIndexOf('.'); return `<span class="amt">${v.slice(0, i)}<span class="dec">${v.slice(i)}</span></span>`; };
const aed = (v) => `<span class="cur">AED</span>${amt(v)}`;
const spark = (pts) => { const mx = Math.max(...pts), mn = Math.min(...pts); const xy = pts.map((p, i) => [i * (88 / (pts.length - 1)), 24 - ((p - mn) / (mx - mn || 1)) * 20 - 2]); return `<svg class="spark viz" viewBox="0 0 88 28" aria-hidden="true"><path d="M${xy.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join(' L')}"/><circle cx="${xy.at(-1)[0]}" cy="${xy.at(-1)[1].toFixed(1)}" r="2.6"/></svg>`; };

// 12 months, thousands of AED; last point (Oct) is unpaid.
const SERIES = [884.2, 889.5, 896.1, 894.8, 903.2, 907.9, 915.4, 912.6, 918.8, 922.3, 926.41, 933.73];
const chart = (ar = false) => {
  const W = 640, H = 236, x0 = 56, x1 = 612, y = (v) => 196 - ((v - 870) / 70) * 168, xs = (i) => x0 + i * ((x1 - x0) / 11);
  const mon = ar ? ['نوف', 'ديس', 'يناير', 'فبر', 'مارس', 'أبر', 'مايو', 'يونيو', 'يوليو', 'أغس', 'سبت', 'أكت'] : ['Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'];
  const X = (i) => (ar ? W - xs(i) : xs(i));
  const line = SERIES.slice(0, 11).map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  const fc = `M${X(10).toFixed(1)} ${y(SERIES[10]).toFixed(1)} L${X(11).toFixed(1)} ${y(SERIES[11]).toFixed(1)}`;
  const grid = [880, 900, 920].map((v) => `<line class="gl" x1="${x0 - 6}" x2="${x1 + 4}" y1="${y(v)}" y2="${y(v)}"/><text class="amt" x="${ar ? W - 0 : 0}" y="${y(v) + 4}" ${ar ? 'text-anchor="end"' : ''}>${v}k</text>`).join('');
  const labels = mon.map((m, i) => (i % 1 === 0 ? `<text class="mo" x="${X(i).toFixed(1)}" y="${H - 10}" text-anchor="middle">${m}</text>` : '')).join('');
  const hov = SERIES.map((v, i) => { const t = (v * 1000).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); return `<g class="hvg"><rect class="hv" x="${(X(i) - 24).toFixed(1)}" y="0" width="48" height="${H - 30}"/><line class="hl" x1="${X(i).toFixed(1)}" x2="${X(i).toFixed(1)}" y1="14" y2="196"/><g class="tip"><rect x="${(X(i) - 44).toFixed(1)}" y="${(y(v) - 34).toFixed(1)}" width="88" height="22" rx="4"/><text class="amt" x="${X(i).toFixed(1)}" y="${(y(v) - 19).toFixed(1)}" text-anchor="middle">${t}</text></g></g>`; }).join('');
  return `<svg class="viz" viewBox="0 0 ${W} ${H}" role="img" aria-label="${ar ? 'صافي الرواتب خلال 12 شهراً' : 'Net pay, last 12 months. October is unpaid and shown dashed.'}">${grid}<path class="ln" d="${line}"/><path class="fc" d="${fc}"/><circle class="dot o" cx="${X(10).toFixed(1)}" cy="${y(SERIES[10]).toFixed(1)}" r="4"/><circle class="dot" cx="${X(11).toFixed(1)}" cy="${y(SERIES[11]).toFixed(1)}" r="5"/>${labels}${hov}<text class="maskmsg" x="${W / 2}" y="110" text-anchor="middle">${ar ? 'المبالغ مخفية' : 'Amounts are hidden'}</text></svg>`;
};
const spine = (steps, now, ar = false) => {
  const sub = ar ? ['تم', 'أنت هنا', 'التالي', 'لاحقاً'] : ['Done', 'You are here', 'Next', 'Later'];
  return `<ol class="spine" aria-label="${ar ? 'خطوات تشغيل الرواتب' : 'Pay run steps'}">${steps.map((w, i) => { const c = i < now ? 'done' : i === now ? 'now' : ''; const s = i < now ? sub[0] : i === now ? sub[1] : i === now + 1 ? sub[2] : sub[3]; return `<li class="${c}" style="--i:${i}" ${i === now ? 'aria-current="step"' : ''}><span class="nd">${i < now ? `<svg class="i" viewBox="0 0 24 24"><path d="${P.check}"/></svg>` : ''}</span><span class="w">${w}</span><span class="s">${s}</span></li>`; }).join('')}</ol>`;
};
const head = (crumbs, title, state, end = '') => `<div class="pagehead"><nav class="crumbs" aria-label="You are here">${crumbs.map((c, i) => (i === crumbs.length - 1 ? `<span aria-current="page">${c[0]}</span>` : `<a href="${c[1] || '#'}">${c[0]}</a><span class="sep" aria-hidden="true">/</span>`)).join('')}</nav><div class="titlerow"><h1>${title}</h1>${state}<span class="grow"></span>${end}</div></div>`;
const btn = (cls, label, extra = '') => `<button class="btn ${cls}" ${extra}><span class="lab">${label}</span></button>`;
const drawerBtn = (kind, label, cls = 'btn-quiet') => `<button class="btn ${cls}" data-drawer="${kind}"><span class="lab">${label}</span></button>`;

const page = ({ file, title, body, role = 'hr', section = 'home', tab = '', lang = 'en', dock = '', auto = '', script = '', cls = '' }) => {
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const html = `<!doctype html>
<html lang="${lang}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · MubinFlow concept D</title>
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="ui.css">
<script src="motion.js"></script>
</head>
<body data-role="${role}" data-section="${section}" data-tab="${tab}" ${dock ? 'data-dock="1"' : ''} ${auto ? `data-auto="${auto}"` : ''}>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs></defs></svg>
<main id="main" class="${cls}">
${body}
</main>
<script src="shell.js"></script>
<script>
document.querySelectorAll('.chart .ln').forEach(function (p) { var L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.setProperty('--len', L); p.classList.add('draw'); });
${script}
</script>
</body>
</html>
`;
  writeFileSync(join(D, file + '.html'), html);
};

/* ============ HOME (HR) : the Today board ============ */
const homeHR = (ar = false) => {
  const T = ar ? {
    crumb: 'الرئيسية', title: 'اليوم', state: '4 بانتظار قرارك', lbl: 'صافي رواتب أكتوبر 2026 · 148 موظفاً', held: 'بانتظار الاعتماد', gross: 'الإجمالي', heldL: 'محجوز', file: 'في الملف',
    primary: 'مراجعة واعتماد الرواتب', fix: 'إصلاح حسابين للدفع', why: 'لماذا هذا الرقم', chartT: 'صافي الرواتب، آخر 12 شهراً', chartN: 'أكتوبر لم يُدفع بعد، بخط متقطع', run: 'تشغيل رواتب أكتوبر', step: 'الخطوة 3 من 5',
    steps: ['فحص', 'مراجعة', 'اعتماد', 'الملف', 'مدفوع'], decide: 'بانتظار قرار', fixH: 'إصلاح', next: 'القادم', all: 'كل الأولويات 12', dec: 'قرار',
    rows: [['إجازة، 12 يوماً من 8 ديسمبر', 'راشد خان، العمليات', 'إجازة'], ['تغيير راتب، من 1 يناير', 'حنان القاسمي، المالية', 'راتب'], ['خطاب عرض، الدرجة 7', 'دانيال أوكافور، الهندسة', 'عرض'], ['تسوية نهائية، موظف مغادر', 'نورة الكتبي، الالتزام', 'تسوية']],
    fixRows: [['عمر حداد', 'حساب الدفع غير مسجل'], ['سارة الهاشمي', 'حساب الدفع لم يجتز الفحص']], fixNote: 'يبقى المبلغ محجوزاً حتى يُصلح الحسابان.',
    tl: [['اليوم', 'الأربعاء 28', '6 موظفين خارج المكتب'], ['الخميس 29', '', 'الملف مستحق للمالية'], ['الاثنين 2', 'نوفمبر', 'ينضم موظفان: ماريا سانتوس، بريا مينون'], ['الخميس 5', 'نوفمبر', 'تنتهي 3 وثائق']],
    facts: [['الموظفون', '148', 'ينضم 2 في نوفمبر'], ['أجور محجوزة', '25,300.00', 'شخصان، حساب الدفع'], ['وثائق تنتهي، 30 يوماً', '7', '3 هذا الأسبوع'], ['طلبات مفتوحة', '11', 'الأقدم 5 أيام']]
  } : {
    crumb: 'Home', title: 'Today', state: '4 waiting for you', lbl: 'October 2026 net pay · 148 people', held: 'Waiting for sign off', gross: 'Gross', heldL: 'Held', file: 'In the file',
    primary: 'Review and sign off', fix: 'Fix 2 payment accounts', why: 'Why this number', chartT: 'Net pay, last 12 months', chartN: 'November 2025 to October 2026. October is unpaid, dashed.', run: 'October pay run', step: 'Step 3 of 5',
    steps: ['Check', 'Review', 'Sign off', 'File', 'Paid'], decide: 'Waiting for a decision', fixH: 'Fix', next: 'Coming up', all: 'All 12 priorities', dec: 'Decide',
    rows: [['Leave, 12 days from 8 December', 'Rashid Khan, Operations', 'Leave'], ['Salary change, from 1 January', 'Hanan Al Qasimi, Finance', 'Pay'], ['Offer letter, grade 7', 'Daniel Okafor, Engineering', 'Offer'], ['Final settlement, 1 leaver', 'Noura Al Ketbi, Compliance', 'Leaver']],
    fixRows: [['Omar Haddad', 'Payment account missing'], ['Sara Al Hashimi', 'Account failed the check']], fixNote: 'This pay stays held until both accounts are fixed.',
    tl: [['Today', 'Wed 28 Oct', '6 people are out, 2 on leave'], ['Thu 29 Oct', '', 'The file is due with Finance'], ['Mon 2', 'November', 'Maria Santos and Priya Menon join'], ['Thu 5', 'November', '3 documents expire, first on Thursday']],
    facts: [['People on payroll', '148', '2 joining in November'], ['Held pay', '25,300.00', '2 people, payment account'], ['Documents expiring, 30 days', '7', '3 this week'], ['Requests open', '11', 'Oldest 5 days']]
  };
  const sp = [[20, 21, 22, 22.5, 23, 24, 25, 26], [0, 0, 0, 0, 0, 0, 0.2, 1], [4, 9, 5, 7, 8, 6, 9, 7], [6, 9, 7, 11, 8, 12, 9, 11]];
  const fr = T.fixRows, amts = ['14,500.00', '10,800.00'];
  return `${head([[T.crumb, 'home-hr.html'], [T.title]], T.title, `<span class="mark wait">${T.state}</span>`, `<span class="label">${ar ? 'الأربعاء 28 أكتوبر 2026' : 'Wednesday 28 October 2026'}</span>`)}
<section class="grid12 hero" aria-labelledby="h-net">
  <div class="figblock">
    <div class="hstack" style="gap:12px"><span class="label" id="h-net">${T.lbl}</span><span class="mark held">${T.held}</span></div>
    <div class="fig" aria-label="${ar ? 'صافي الرواتب' : 'Net pay'}">${ar ? `<span class="amt roll" data-v="933,730.94">933,730<span class="dec">.94</span></span><span class="cur">AED</span>` : `<span class="cur">AED</span><span class="amt roll" data-v="933,730.94">933,730<span class="dec">.94</span></span>`}</div>
    <p class="sumline"><span>${T.gross} <b>${amt('938,680.94')}</b></span><span>${T.heldL} <b>${amt('25,300.00')}</b></span><span>${T.file} <b>${amt('908,430.94')}</b></span><button class="btn btn-quiet sm" data-drawer="why" style="min-height:20px"><span class="lab">${T.why}</span></button></p>
    <div class="actions">
      <a class="btn btn-primary lg" href="pay-run.html"><span class="lab">${T.primary}</span>${arr()}</a>
      <a class="btn btn-quiet" href="people-workspace.html"><span class="lab">${T.fix}</span></a>
    </div>
  </div>
  <div class="chart"><div class="hstack" style="justify-content:space-between;align-items:baseline;margin-bottom:8px"><h2 class="t15" style="font-weight:600">${T.chartT}</h2><span class="label">${T.chartN}</span></div>${chart(ar)}</div>
</section>
<section style="margin-top:32px" aria-label="${T.run}">
  <div class="sec"><h2>${T.run}</h2><span class="grow"></span><span class="label">${T.step}</span></div>
  <div style="padding-top:12px">${spine(T.steps, 2, ar)}</div>
</section>
<section class="facts" aria-label="${ar ? 'حقائق' : 'Facts'}">${T.facts.map((f, i) => `<div><span class="label">${f[0]}</span><div class="row1"><span class="v">${i === 1 ? amt(f[1]) : `<span class="amt">${f[1]}</span>`}</span>${spark(sp[i])}</div><span class="label">${f[2]}</span></div>`).join('')}</section>
<div class="board">
  <section class="b-decide" aria-labelledby="b1"><div class="sec"><h2 id="b1">${T.decide}</h2><span class="ct">4</span><span class="grow"></span><a class="btn btn-quiet" href="#"><span class="lab">${T.all}</span></a></div>
    <ul class="rows">${T.rows.map((r) => `<li tabindex="0"><div class="main"><div class="ttl">${r[0]}</div><div class="sub">${r[1]}</div></div><div class="row-act"><span class="kind">${r[2]}</span><a class="btn btn-secondary sm reveal" href="#"><span class="lab">${T.dec}</span><span class="kbd">D</span></a></div></li>`).join('')}</ul></section>
  <section class="b-fix" aria-labelledby="b2"><div class="sec"><h2 id="b2">${T.fixH}</h2><span class="ct">2</span></div>
    <ul class="rows">${fr.map((r, i) => `<li tabindex="0"><div class="main"><div class="ttl">${r[0]}</div><div class="sub">${r[1]}</div></div><div class="row-act"><span class="kind">${amt(amts[i])}</span><a class="btn btn-secondary sm reveal" href="people-workspace.html"><span class="lab">${ar ? 'إصلاح' : 'Fix'}</span></a></div></li>`).join('')}</ul>
    <p class="label" style="margin-top:12px">${T.fixNote}</p></section>
  <section class="b-next" aria-labelledby="b3"><div class="sec"><h2 id="b3">${T.next}</h2></div>
    <ul class="timeline">${T.tl.map((t) => `<li><span class="d"><b>${t[0]}</b>${t[1]}</span><span>${t[2]}</span></li>`).join('')}</ul></section>
</div>`;
};

/* ============ HOME (employee, phone) ============ */
const homeEmp = `<div class="pagehead"><div class="titlerow"><h1>Hello, Priya</h1><span class="grow"></span></div></div>
<section aria-labelledby="e-l"><div class="hstack" style="gap:8px"><span class="label" id="e-l">October pay arrives Friday 30 October</span></div>
<div class="fig" style="margin-block:8px 4px"><span class="cur">AED</span><span class="amt roll" data-v="19,500.00">19,500<span class="dec">.00</span></span></div>
<span class="mark">On schedule</span>
<div class="actions" style="margin-top:16px"><a class="btn btn-primary lg" href="#" style="width:100%"><span class="lab">Open payslip</span>${arr()}</a></div></section>
<section style="margin-top:32px"><div class="sec"><h2>Everyday jobs</h2></div>
<nav class="jobs" aria-label="Everyday jobs">
<a href="#">${I('doc')}<span>Payslips<span class="sub">Latest: September</span></span></a>
<a href="#">${I('req')}<span>Request leave<span class="sub">18.5 days left</span></span></a>
<a href="#">${I('clock')}<span>Clock in<span class="sub">Not started today</span></span></a>
<a href="#">${I('letter')}<span>Letters<span class="sub">1 ready</span></span></a>
<a href="#">${I('doc')}<span>Documents<span class="sub">Visa valid to Aug 2027</span></span></a>
<a href="#">${I('ask')}<span>Ask HR<span class="sub">Usually answered today</span></span></a></nav></section>
<section style="margin-top:32px"><div class="sec"><h2>Today</h2></div>
<ul class="rows"><li><div class="main"><div class="ttl">Leave, 3 to 7 November</div><div class="sub">Waiting for Finance</div></div><span class="mark wait">Waiting</span></li>
<li><div class="main"><div class="ttl">Salary certificate</div><div class="sub">Ready to download</div></div><a class="btn btn-quiet sm" href="#"><span class="lab">Open</span></a></li></ul></section>`;

/* ============ PAY RUN : sign-off step ============ */
const payRun = `${head([['Pay', '#'], ['Pay run', '#'], ['October 2026']], 'Sign off October pay', '<span class="mark wait" id="runstate">Waiting for your sign off</span>', '<a class="btn btn-quiet" href="home-hr.html"><span class="lab">Back to review</span></a>')}
<section aria-label="Pay run steps" id="spinewrap">${spine(['Check', 'Review', 'Sign off', 'File', 'Paid'], 2)}</section>
<div class="payrun" style="margin-top:32px">
<div>
  <section aria-labelledby="pr1"><div class="sec"><h2 id="pr1">What you are signing</h2><span class="grow"></span>
    <span class="segmented" role="group" aria-label="Figure shown"><button data-fig="933,730.94|Net pay for 148 people" aria-pressed="false">Net pay</button><button data-fig="25,300.00|Held back, 2 people" aria-pressed="false">Held</button><button data-fig="908,430.94|Goes to the file, 146 people" aria-pressed="true">In the file</button></span></div>
    <div style="padding-block:20px 8px"><div class="label" id="figlbl">Goes to the file, 146 people</div><div class="fig" style="margin-top:4px"><span class="cur">AED</span><span class="amt roll" id="runfig" data-v="908,430.94">908,430<span class="dec">.94</span></span></div></div>
    <ul class="eq3"><li><span>Net pay for 148 people<br><span class="label">September was ${aed('926,410.18')}, a rise of ${aed('7,320.76')}</span></span><span>${aed('933,730.94')}</span></li>
    <li><span>Held back<br><span class="label">2 people have no valid payment account</span></span><span>${aed('−25,300.00')}</span></li>
    <li class="tot"><span>Goes to the file</span><span>${aed('908,430.94')}</span></li></ul></section>
  <section style="margin-top:40px" aria-labelledby="pr2"><div class="sec"><h2 id="pr2">Checks</h2><span class="grow"></span><span class="label">4 of 5 clear</span></div>
    <ul class="checks">
    <li><div><div>Everyone has a salary</div><div class="label">148 of 148 people</div></div><span class="mark ok">Passed</span></li>
    <li><div><div>Time is closed</div><div class="label">Closed by Fatima Al Mansoori on 27 Oct</div></div><span class="mark ok">Passed</span></li>
    <li><div><div>Changes are explained</div><div class="label">All 6 have a reason and a named owner</div></div><span class="mark ok">Passed</span></li>
    <li><div><div>Payment accounts</div><div class="label">Omar Haddad and Sara Al Hashimi are held out</div></div><span class="mark held">2 held</span></li>
    <li><div><div>Totals tie to last month</div><div class="label">The difference is explained by the 6 changes</div></div><span class="mark ok">Passed</span></li></ul></section>
  <section style="margin-top:40px" aria-labelledby="pr3"><div class="sec"><h2 id="pr3">What changed since September</h2><span class="grow"></span>${drawerBtn('why', 'Why this number')}</div>
    <table class="tbl"><thead><tr><th>Person</th><th>Reason</th><th class="r">Effect on net pay</th></tr></thead><tbody>
    <tr><td>Hind Al Dhaheri</td><td>Joined on 1 Oct</td><td class="r">${aed('+17,500.00')}</td></tr>
    <tr><td>Operations team</td><td>Overtime, 14 people</td><td class="r">${aed('+8,420.00')}</td></tr>
    <tr><td>Tariq Mansour</td><td>Promotion from 1 Oct</td><td class="r">${aed('+1,500.00')}</td></tr>
    <tr><td>Mariam Yusuf</td><td>Left on 30 Sep, paid separately</td><td class="r">${aed('−16,100.00')}</td></tr></tbody></table></section>
</div>
<aside class="next" aria-labelledby="nx">
  <span class="label">Your next step</span>
  <h2 id="nx">Sign off and send to Finance for release</h2>
  <p class="ink2">${aed('908,430.94')} goes to 146 people. The 2 held payments wait for their payment accounts.</p>
  <p class="label">You sign off now, then Khalid Rahman in Finance releases the file. Nobody can do both.</p>
  <div class="ack" role="checkbox" aria-checked="false" tabindex="0" id="ack"><span class="bx">${I('check')}</span><span>I reviewed the 6 changes and the 2 held payments</span></div>
  <button class="btn btn-primary lg" id="signoff" data-working="Signing off…" data-done="Signed off" data-ms="1500" data-reset="0" data-manual="1" aria-disabled="true" style="width:100%"><span class="lab">Sign off pay run</span>${arr()}</button>
  <p class="label" id="reason">Tick the box above to continue.</p>
  <div class="hstack" style="justify-content:space-between"><a class="btn btn-quiet" href="home-hr.html"><span class="lab">Save and leave</span></a><button class="btn btn-danger sm" id="cancelrun"><span class="lab">Cancel this pay run</span></button></div>
  <p class="label">Signing off is recorded with your name and the time. You can still stop it before Finance releases the file.</p>
</aside></div>`;
const payRunScript = `
var ack = document.getElementById('ack'), so = document.getElementById('signoff'), why = document.getElementById('reason');
function tog() { var on = ack.getAttribute('aria-checked') !== 'true'; ack.setAttribute('aria-checked', on); so.setAttribute('aria-disabled', String(!on)); so.removeAttribute('disabled'); why.textContent = on ? 'Ready. This is recorded with your name.' : 'Tick the box above to continue.'; }
ack.addEventListener('click', tog); ack.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); tog(); } });
so.addEventListener('click', function () {
  if (so.getAttribute('aria-disabled') === 'true') { ack.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], { duration: Motion.reduced() ? 0 : 160 }); why.textContent = 'Tick the box first, so we know you reviewed the changes.'; return; }
  Motion.runButton(so, { working: 'Signing off\\u2026', done: 'Signed off', ms: 1500, reset: false, onDone: function () {
    document.getElementById('runstate').className = 'mark ok'; document.getElementById('runstate').textContent = 'Signed off, waiting for Finance';
    var lis = document.querySelectorAll('.spine li'); lis[2].className = 'done just'; lis[2].querySelector('.nd').innerHTML = '<svg class="i" viewBox="0 0 24 24"><path d="${P.check}"/></svg>'; lis[2].querySelector('.s').textContent = 'Done'; lis[2].removeAttribute('aria-current');
    lis[3].className = 'now just'; lis[3].setAttribute('aria-current', 'step'); lis[3].querySelector('.s').textContent = 'You are here'; lis[4].querySelector('.s').textContent = 'Next';
    why.textContent = 'Finance has been told. You can still stop it before the file is released.';
  } });
});
document.querySelectorAll('[data-fig]').forEach(function (b) { b.addEventListener('click', function () {
  var p = b.dataset.fig.split('|'); document.querySelectorAll('[data-fig]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
  document.getElementById('figlbl').textContent = p[1]; Motion.roll(document.getElementById('runfig'), p[0]); }); });
var cr = document.getElementById('cancelrun'); cr.addEventListener('click', function () { if (!cr.classList.contains('armed')) { cr.classList.add('armed'); cr.firstChild.textContent = 'Click again to cancel the run'; setTimeout(function () { cr.classList.remove('armed'); cr.firstChild.textContent = 'Cancel this pay run'; }, 3000); } });
`;

/* ============ PEOPLE workspace ============ */
const PEOPLE = [
  ['Aisha Rahman', 'AR', 'HR', 'HR officer', '', 'Active', '3 Feb 2019', '21 days', '28 Oct, AED 16,200.00', 'Valid to 4 Mar 2028'],
  ['Omar Haddad', 'OH', 'Finance', 'Accounts clerk', 'held', 'Account missing', '9 Jun 2022', '16 days', 'Held, AED 14,500.00', 'Valid to 11 Jan 2027'],
  ['Priya Nair', 'PN', 'Finance', 'Senior accountant', 'wait', 'Leave request', '14 Mar 2021', '18.5 days', '30 Oct, AED 19,500.00', 'Valid to 9 Aug 2027'],
  ['Fatima Al Mansoori', 'FM', 'Operations', 'Operations lead', '', 'Active', '1 Sep 2018', '24 days', '30 Oct, AED 27,900.00', 'Valid to 20 May 2029'],
  ['Sara Al Hashimi', 'SH', 'Support', 'Support agent', 'held', 'Account failed', '2 Feb 2023', '12 days', 'Held, AED 10,800.00', 'Valid to 2 Dec 2026'],
  ['Hassan Karimi', 'HK', 'Operations', 'Driver', '', 'Active', '17 Nov 2020', '9 days', '30 Oct, AED 7,400.00', 'Valid to 30 Jun 2027'],
  ['Mei Lin Tan', 'MT', 'Finance', 'Analyst', 'probation', 'Probation', '4 Aug 2026', '2 days', '30 Oct, AED 12,000.00', 'Valid to 8 Aug 2028'],
  ['Hanan Al Qasimi', 'HQ', 'Finance', 'Finance manager', 'wait', 'Salary change', '5 May 2017', '25 days', '30 Oct, AED 31,200.00', 'Valid to 12 Feb 2030'],
  ['Rashid Khan', 'RK', 'Operations', 'Site supervisor', 'wait', 'Leave request', '22 Jan 2020', '14 days', '30 Oct, AED 15,300.00', 'Valid to 1 Oct 2027'],
  ['Noura Al Ketbi', 'NK', 'Compliance', 'Compliance officer', 'leaver', 'Leaving', '8 Oct 2016', '0 days', 'Final settlement', 'Valid to 6 Mar 2028'],
  ['Daniel Okafor', 'DO', 'Engineering', 'Engineer, offer stage', '', 'Offer letter', 'Offer', '0 days', 'Not on payroll', 'Not yet issued'],
  ['Zainab Khoury', 'ZK', 'Support', 'Support agent', '', 'Active', '11 Apr 2022', '15 days', '30 Oct, AED 9,100.00', 'Valid to 17 Jul 2027'],
  ['Ivan Petrov', 'IP', 'Operations', 'Warehouse operative', '', 'On leave', '2 Mar 2021', '3 days', '30 Oct, AED 6,800.00', 'Valid to 28 Sep 2027'],
  ['Amal Yousef', 'AY', 'HR', 'HR assistant', '', 'Active', '19 Jul 2023', '20 days', '30 Oct, AED 8,500.00', 'Valid to 3 Nov 2028'],
  ['Maria Santos', 'MS', 'Finance', 'Accountant, joins 2 Nov', 'join', 'Joining', '2 Nov 2026', '0 days', 'First pay, 30 Nov', 'In progress'],
  ['Priya Menon', 'PM', 'Support', 'Support agent, joins 2 Nov', 'join', 'Joining', '2 Nov 2026', '0 days', 'First pay, 30 Nov', 'In progress']
];
const peopleWS = () => `<div class="ws" id="ws">
<section class="list" aria-label="People list">
  <div class="lh"><h1>People <span class="muted" style="font-weight:400">148</span></h1><button class="btn btn-secondary sm"><span class="lab">${I('filter')} Filter</span><span class="kbd">F</span></button><button class="btn btn-primary sm"><span class="lab">${I('plus')} New</span></button></div>
  <div class="views" role="tablist" aria-label="Saved views"><button role="tab" aria-selected="true" data-v="all">All 148</button><button role="tab" aria-selected="false" data-v="act">Needs action 5</button><button role="tab" aria-selected="false" data-v="held">Fix 2</button><button role="tab" aria-selected="false" data-v="join">Joining 2</button></div>
  <ul class="ppl" id="ppl" role="listbox" aria-label="People">${PEOPLE.map((p, i) => `<li role="option" tabindex="0" data-i="${i}" data-st="${p[4]}" aria-selected="${i === 2}"><span class="av">${p[1]}</span><span><span class="nm">${p[0]}</span><span class="tm">${p[2]}</span></span>${p[4] ? `<span class="mark ${p[4] === 'held' ? 'held' : p[4] === 'wait' ? 'wait' : p[4] === 'join' ? 'wait' : ''}">${p[5]}</span>` : `<span class="label">${p[5]}</span>`}</li>`).join('')}</ul>
  <div class="empty" id="none" hidden style="margin:24px 16px"><h3>No one matches</h3><p>No people in this view. Try All 148.</p></div>
</section>
<section class="record" id="rec" aria-live="polite"></section></div>`;
const peopleScript = `
var P = ${JSON.stringify(PEOPLE)};
var rec = document.getElementById('rec'), ws = document.getElementById('ws');
function money(v) { var i = v.lastIndexOf('.'); return '<span class="amt">' + v.slice(0, i) + '<span class="dec">' + v.slice(i) + '</span></span>'; }
function showRec(i, anim) {
  var p = P[i], mk = p[4] === 'held' ? 'held' : p[4] ? 'wait' : '';
  var act = p[4] === 'wait' ? '<button class="btn btn-primary" id="rp"><span class="lab">' + (p[5] === 'Salary change' ? 'Decide on salary change' : 'Decide on leave') + '</span></button>' : (p[4] === 'held' ? '<a class="btn btn-primary" href="#"><span class="lab">Fix payment account</span></a>' : '<a class="btn btn-secondary" href="#"><span class="lab">Letter</span></a>');
  rec.innerHTML = '<div class="pagehead" style="margin-bottom:8px"><nav class="crumbs" aria-label="You are here"><a href="#">People</a><span class="sep">/</span><a href="#">Everyone</a><span class="sep">/</span><span aria-current="page">' + p[0] + '</span></nav>' +
    '<div class="titlerow"><h1>' + p[0] + '</h1>' + (p[4] ? '<span class="mark ' + mk + '">' + p[5] + '</span>' : '<span class="mark ok">Active</span>') + '<span class="grow"></span><button class="iconbtn" data-drawer="hist" data-toggle="1" aria-label="History" title="History">${I('hist')}</button>' + act + '</div></div>' +
    '<p class="muted" style="margin-bottom:8px">' + p[3] + ', ' + p[2] + '. Reports to Khalid Al Suwaidi.</p>' +
    '<dl class="dl"><div><dt>Joined</dt><dd>' + p[6] + '</dd></div><div><dt>Annual leave</dt><dd><b>' + p[7] + '</b> left</dd></div><div><dt>Next pay</dt><dd>' + (p[8].indexOf('AED') > -1 ? p[8].replace(/AED ([\\d,]+\\.\\d\\d)/, function (m, v) { return 'AED ' + money(v); }) : p[8]) + '</dd></div><div><dt>Visa and ID</dt><dd>' + p[9] + '</dd></div></dl>' +
    '<div class="utabs" role="tablist"><button role="tab" aria-selected="true">Overview</button><button role="tab" aria-selected="false">Pay</button><button role="tab" aria-selected="false">Time</button><button role="tab" aria-selected="false">Documents</button></div>' +
    '<ul class="pay-lines" style="margin-top:8px"><li><span>Basic</span>' + money('14,500.00') + '</li><li><span>Housing and transport</span>' + money('5,000.00') + '</li><li class="tot"><span>Package, a month</span>' + money('19,500.00') + '</li></ul><p class="label" style="margin-top:12px">Changed by Khalid Al Suwaidi, 1 Jul 2026. <span class="kbd">H</span> opens the full history.</p>';
  if (anim && !Motion.reduced()) Motion.anim(rec, [{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], 200);
  Motion.applyMask();
  window.MFTabs && p[0] !== 'Priya Nair' && MFTabs.open('p' + i, p[0], '#', p[1]);
  window.MFTabs && p[0] === 'Priya Nair' && MFTabs.open('priya', p[0], 'people-workspace.html', 'PN');
}
rec.addEventListener('click', function (e) { var a = e.target.closest('.crumbs a'); if (a) { e.preventDefault(); ws.dataset.open = ''; } });
document.getElementById('ppl').addEventListener('click', function (e) { var li = e.target.closest('li'); if (!li) return; document.querySelectorAll('#ppl li').forEach(function (x) { x.setAttribute('aria-selected', String(x === li)); }); ws.dataset.open = '1'; showRec(+li.dataset.i, true); });
document.getElementById('ppl').addEventListener('keydown', function (e) { var li = e.target.closest('li'); if (!li) return; if (e.key === 'Enter') li.click(); if (e.key === 'ArrowDown' || e.key === 'j') { var n = li.nextElementSibling; n && n.focus(); } if (e.key === 'ArrowUp' || e.key === 'k') { var q = li.previousElementSibling; q && q.focus(); } });
document.querySelector('.views').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; document.querySelectorAll('.views button').forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); }); var v = b.dataset.v, n = 0;
  document.querySelectorAll('#ppl li').forEach(function (li) { var st = li.dataset.st, ok = v === 'all' || (v === 'act' && (st === 'wait' || st === 'held')) || (v === 'held' && st === 'held') || (v === 'join' && st === 'join'); li.hidden = !ok; if (ok) { li.style.setProperty('--i', n++); li.classList.remove('enter'); li.offsetWidth; li.classList.add('enter'); } });
  document.getElementById('none').hidden = n > 0; });
document.addEventListener('keydown', function (e) { if (e.key.toLowerCase() === 'h' && !/INPUT/.test(document.activeElement.tagName) && !e.metaKey && !e.ctrlKey) { var d = document.documentElement.dataset.drawer === 'open'; d ? MFDrawer.close() : MFDrawer.open('hist'); } });
document.addEventListener('mf-shell', function () { document.querySelectorAll('#ppl li').forEach(function (li, i) { li.style.setProperty('--i', i); li.classList.add('enter'); }); });
showRec(2, false);
var back = document.createElement('button');
`;

/* ============ BUTTONS AND MOTION SHEET ============ */
const states = (cls, label, extra = '') => ['', 'is-hover', 'is-active', 'is-focus'].map((s) => `<div><div class="cap">${s ? s.replace('is-', '').replace('active', 'pressed') : 'rest'}</div><button class="btn ${cls} ${s}" tabindex="-1">${label}${extra}</button></div>`).join('') +
  `<div><div class="cap">working</div><button class="btn ${cls}" data-state="loading" tabindex="-1"><span class="lab">Signing off…</span></button></div><div><div class="cap">done</div><button class="btn ${cls}" data-state="done" tabindex="-1"><span class="lab">${tick}<span>Signed off</span></span></button></div><div><div class="cap">disabled</div><button class="btn ${cls}" disabled>${label}</button></div>`;
const buttonsSheet = `${head([['Design system', '#'], ['Buttons and motion']], 'Buttons and motion', '<span class="mark ok">Live, every state</span>', `<span class="switch" role="switch" tabindex="0" aria-checked="false" id="rm"><span class="trk"></span>Reduce motion</span>`)}
<p class="ink2" style="max-width:68ch;margin-bottom:24px">Hover a button: it lifts one pixel and its ink shifts (120 ms). Press: it settles down (80 ms). Click the live ones: the label changes to its working word, a thin line runs along the foot, then a short settle confirms. Nothing bounces, nothing glows. With Reduce motion on, the same states show without movement.</p>
<section><div class="sec"><h2>Live, try them</h2></div>
<div class="hstack" style="padding-block:20px;gap:24px">
<button class="btn btn-primary lg" data-working="Signing off…" data-done="Signed off" data-ms="1600"><span class="lab">Sign off pay run</span>${arr()}</button>
<button class="btn btn-primary" data-working="Saving…" data-done="Saved" data-ms="1000"><span class="lab">Save changes</span></button>
<button class="btn btn-secondary" data-working="Preparing the file…" data-done="File ready" data-ms="1400"><span class="lab">Prepare the file</span></button>
<a class="btn btn-quiet" href="#"><span class="lab">Why this number</span>${arr()}</a>
<button class="btn btn-danger" id="dng"><span class="lab">Cancel this pay run</span></button>
<span class="split"><button class="btn btn-primary" data-working="Sending…" data-done="Sent" data-ms="1000"><span class="lab">Send letter</span></button><button class="btn btn-primary" aria-label="More ways to send">${I('chev', 'flip')}</button></span>
</div></section>
<section style="margin-top:16px"><div class="sec"><h2>Primary: ink fill, verb plus object</h2></div><div class="hstack" style="padding-block:20px;gap:28px;align-items:flex-end">${states('btn-primary', `<span class="lab">Sign off</span>${arr()}`)}</div></section>
<section style="margin-top:16px"><div class="sec"><h2>Secondary: 1px ink outline</h2></div><div class="hstack" style="padding-block:20px;gap:28px;align-items:flex-end">${states('btn-secondary', '<span class="lab">Decide</span>')}</div></section>
<section style="margin-top:16px"><div class="sec"><h2>Quiet and destructive</h2></div><div class="sheet2" style="padding-block:20px"><div class="hstack" style="gap:28px;align-items:flex-end">${['', 'is-hover', 'is-active', 'is-focus'].map((s) => `<div><div class="cap">${s ? s.replace('is-', '').replace('active', 'pressed') : 'rest'}</div><button class="btn btn-quiet ${s}" tabindex="-1"><span class="lab">Open history</span></button></div>`).join('')}</div>
<div class="hstack" style="gap:28px;align-items:flex-end">${['', 'is-hover', 'is-active'].map((s) => `<div><div class="cap">${s ? s.replace('is-', '').replace('active', 'pressed') : 'rest'}</div><button class="btn btn-danger ${s}" tabindex="-1"><span class="lab">Cancel pay run</span></button></div>`).join('')}<div><div class="cap">armed, second click</div><button class="btn btn-danger armed" tabindex="-1"><span class="lab">Cancel pay run, now</span></button></div></div></div></section>
<section style="margin-top:16px"><div class="sec"><h2>Sizes, icon, toggle, switch, keys</h2></div><div class="hstack" style="padding-block:20px;gap:32px">
<div><div class="cap">52, 44, 32 (phone 48, 40)</div><div class="hstack"><button class="btn btn-primary lg"><span class="lab">Large</span></button><button class="btn btn-primary"><span class="lab">Medium</span></button><button class="btn btn-primary sm"><span class="lab">Small</span></button></div></div>
<div><div class="cap">Icon, always named</div><div class="hstack" style="gap:4px"><button class="iconbtn" aria-label="History" title="History">${I('hist')}</button><button class="iconbtn is-hover" aria-label="Search">${I('search')}</button><button class="iconbtn" aria-label="More">${I('more')}</button></div></div>
<div><div class="cap">Segmented</div><span class="segmented" role="group"><button aria-pressed="true">Paper</button><button aria-pressed="false">Ink</button><button aria-pressed="false">Sunlit</button><button aria-pressed="false">OLED</button></span></div>
<div><div class="cap">Switch</div><span class="switch" role="switch" tabindex="0" aria-checked="true" id="sw1"><span class="trk"></span>Hide amounts</span></div>
<div><div class="cap">Key chips</div><span class="kbd">⌘K</span> <span class="kbd">G</span> <span class="kbd">P</span> <span class="kbd">D</span></div></div></section>
<section style="margin-top:16px"><div class="sec"><h2>Rows: hairline emphasis, action reveal</h2></div>
<ul class="rows" style="max-width:720px"><li tabindex="0"><div class="main"><div class="ttl">Leave, 12 days from 8 December</div><div class="sub">Rashid Khan, Operations</div></div><div class="row-act"><span class="kind">Leave</span><button class="btn btn-secondary sm reveal"><span class="lab">Decide</span><span class="kbd">D</span></button></div></li>
<li tabindex="0"><div class="main"><div class="ttl">Salary change, from 1 January</div><div class="sub">Hanan Al Qasimi, Finance</div></div><div class="row-act"><span class="kind">Pay</span><button class="btn btn-secondary sm reveal"><span class="lab">Decide</span><span class="kbd">D</span></button></div></li>
<li tabindex="0"><div class="main"><div class="ttl">Offer letter, grade 7</div><div class="sub">Daniel Okafor, Engineering</div></div><div class="row-act"><span class="kind">Offer</span><button class="btn btn-secondary sm reveal"><span class="lab">Decide</span><span class="kbd">D</span></button></div></li></ul></section>
<section style="margin-top:32px"><div class="sec"><h2>Number roll, shell and overlays</h2></div>
<div class="sheet2" style="padding-block:20px"><div class="stack"><div class="fig"><span class="cur">AED</span><span class="amt roll" id="demo-fig" data-v="933,730.94">933,730<span class="dec">.94</span></span></div><div class="hstack"><button class="btn btn-secondary sm" id="r1"><span class="lab">Show file figure</span></button><button class="btn btn-secondary sm" id="r2"><span class="lab">Show net pay</span></button></div><p class="label">Digits roll in place, 240 ms, 18 ms apart. Masked: the width holds, nothing rolls.</p></div>
<div class="stack"><div class="hstack"><button class="btn btn-secondary sm" id="o1"><span class="lab">Command surface</span><span class="kbd">⌘K</span></button><button class="btn btn-secondary sm" data-drawer="why"><span class="lab">Drawer</span></button><button class="btn btn-secondary sm" id="o3"><span class="lab">Section index</span></button><button class="btn btn-secondary sm" id="o4"><span class="lab">Fold the rail</span></button></div><p class="label">Command surface: results stagger 20 ms. Index sheet: groups stagger 20 ms. Drawer: 240 ms slide. Rail fold: 200 ms.</p></div></div></section>
<section style="margin-top:32px"><div class="sec"><h2>Motion tokens</h2></div>
<table class="tbl" style="margin-top:8px"><thead><tr><th>Moment</th><th>What moves</th><th>Time</th><th>Reduced motion</th></tr></thead><tbody>
<tr><td>Button hover</td><td>Lift 1px, ink shift, arrow 3px</td><td>120 ms</td><td>Colour shift only</td></tr>
<tr><td>Button press</td><td>Settle down 1px, scale .992</td><td>80 ms</td><td>Colour shift only</td></tr>
<tr><td>Working</td><td>Label swaps, thin line sweeps</td><td>80 + 120 ms, loop</td><td>Word shows, static 40% line</td></tr>
<tr><td>Success</td><td>Tick draws, label settles</td><td>200 ms</td><td>Tick and word appear</td></tr>
<tr><td>Row hover</td><td>Tone, hairline, action reveal</td><td>120 ms</td><td>Instant</td></tr>
<tr><td>Tab open and close</td><td>Width grows, rule draws</td><td>200 ms</td><td>Instant</td></tr>
<tr><td>Rail fold</td><td>Width, labels fade</td><td>200 ms</td><td>Instant</td></tr>
<tr><td>Drawer</td><td>Slides from the edge</td><td>240 ms</td><td>Appears</td></tr>
<tr><td>Command surface</td><td>Fade and rise 8px, rows stagger</td><td>200 ms, 20 ms apart</td><td>Appears at once</td></tr>
<tr><td>Hero figure change</td><td>Digits roll</td><td>240 ms</td><td>Figure replaces</td></tr>
<tr><td>Route change</td><td>Cross-fade, thin top line</td><td>90 out, 160 in</td><td>Instant</td></tr>
<tr><td>Skeleton</td><td>Soft pulse, layout-true</td><td>1.2 s loop</td><td>Static tone</td></tr></tbody></table></section>`;
const buttonsScript = `
document.querySelectorAll('.switch[role=switch]').forEach(function (s) { s.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); s.click(); } }); });
document.getElementById('rm').addEventListener('click', function () { var on = this.getAttribute('aria-checked') !== 'true'; this.setAttribute('aria-checked', on); Motion.setMotion(on); });
var dn = document.getElementById('dng'); dn.addEventListener('click', function () { if (!dn.classList.contains('armed')) { dn.classList.add('armed'); dn.firstChild.textContent = 'Click again to cancel the run'; setTimeout(function () { dn.classList.remove('armed'); dn.firstChild.textContent = 'Cancel this pay run'; }, 3000); } });
document.getElementById('r1').addEventListener('click', function () { Motion.roll(document.getElementById('demo-fig'), '908,430.94'); });
document.getElementById('r2').addEventListener('click', function () { Motion.roll(document.getElementById('demo-fig'), '933,730.94'); });
document.getElementById('o1').addEventListener('click', function () { MFCmd.open('overtime'); });
document.getElementById('o3').addEventListener('click', function () { MFIndex.open('people'); });
document.getElementById('o4').addEventListener('click', function () { document.getElementById('foldbtn').click(); });
document.getElementById('sw1').addEventListener('click', function () { var on = this.getAttribute('aria-checked') !== 'true'; this.setAttribute('aria-checked', on); Motion.setHide(on); document.getElementById('hidesw').setAttribute('aria-checked', on); });
document.addEventListener('mf-motion', function () {});
`;

/* ============ LOADING AND EMPTY STATES ============ */
const skel = `<div class="grid12 hero" aria-hidden="true"><div class="figblock"><div class="skel l" style="width:200px"></div><div class="skel fig56"></div><div class="skel l" style="width:360px"></div><div class="hstack" style="margin-top:12px;gap:24px"><div class="skel" style="width:216px;height:52px"></div><div class="skel l" style="width:120px"></div></div></div><div class="chart"><div class="skel l" style="width:180px;margin-bottom:12px"></div><div class="skel chartbox"></div></div></div>
<div style="margin-top:32px" aria-hidden="true"><div class="sec"><div class="skel l" style="width:140px"></div></div><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:12px;padding-top:14px">${[0, 1, 2, 3, 4].map(() => '<div><div class="skel" style="width:20px;height:20px;border-radius:50%"></div><div class="skel l" style="width:70px;margin-top:12px"></div></div>').join('')}</div></div>
<div class="board" aria-hidden="true"><div class="b-decide"><div class="sec"><div class="skel l" style="width:160px"></div></div>${[0, 1, 2, 3].map(() => '<div style="padding-block:14px;border-bottom:1px solid var(--line)"><div class="skel l" style="width:70%"></div><div class="skel l" style="width:40%;margin-top:8px"></div></div>').join('')}</div><div class="b-fix"><div class="sec"><div class="skel l" style="width:60px"></div></div>${[0, 1].map(() => '<div style="padding-block:14px;border-bottom:1px solid var(--line)"><div class="skel l" style="width:60%"></div><div class="skel l" style="width:80%;margin-top:8px"></div></div>').join('')}</div><div class="b-next"><div class="sec"><div class="skel l" style="width:100px"></div></div>${[0, 1, 2].map(() => '<div style="padding-block:14px;border-bottom:1px solid var(--line)"><div class="skel l" style="width:90%"></div></div>').join('')}</div></div>`;
const loadingPage = `${head([['Design system', '#'], ['Loading, empty and error states']], 'Loading and empty states', '<span class="mark ok">Layout-true</span>', `<button class="btn btn-secondary" id="replay" data-manual="1"><span class="lab">Replay loading</span></button>`)}
<p class="ink2" style="max-width:68ch;margin-bottom:24px">Loading shows within 100 ms: a thin line across the top for a route, a layout-true skeleton for a screen, a working word on a button. Nothing blocks a figure that is already known.</p>
<section><div class="sec"><h2>Skeleton of the Today board</h2><span class="grow"></span><span class="label" id="lstate">Showing the skeleton, loads in 2 s</span></div><div id="stage-skel" style="padding-top:24px;overflow-x:clip">${skel}</div></section>
<section style="margin-top:48px"><div class="sec"><h2>Empty, error, offline, no access</h2></div>
<div class="sheet2" style="padding-top:24px">
<div class="empty" style="border-top-width:1px"><span class="label">First use</span><h3>No pay run yet</h3><p>Pay runs appear here after you add people and their pay. Start with the people, then come back.</p><div class="hstack"><a class="btn btn-primary" href="#"><span class="lab">Add people</span>${arr()}</a><a class="btn btn-quiet" href="#"><span class="lab">Import from a sheet</span></a></div></div>
<div class="empty" style="border-top-width:1px"><span class="label">No results</span><h3>No one matches “visa 2029”</h3><p>Nothing in People matches those words. Check the spelling, or clear the filter to see all 148.</p><div class="hstack"><button class="btn btn-secondary"><span class="lab">Clear the filter</span></button></div></div>
<div class="empty" style="border-top-width:1px"><span class="label">Error</span><h3>The pay figures did not load</h3><p>We could not reach the pay records. Nothing was changed. Your sign off is still waiting.</p><div class="hstack"><button class="btn btn-secondary" data-working="Trying again…" data-done="Loaded" data-ms="1200"><span class="lab">Try again</span></button><span class="mark fail">Request failed, 14:02</span></div></div>
<div class="empty" style="border-top-width:1px"><span class="label">Offline, stale data</span><h3>You are offline</h3><p>You can read what is already here. It was last updated at 14:02. Changes wait until the connection returns.</p><div class="hstack"><span class="mark held">Offline, showing 14:02</span></div></div>
<div class="empty" style="border-top-width:1px"><span class="label">No access</span><h3>This is for Finance</h3><p>Your role cannot open pay files. Ask Khalid Rahman in Finance, or request access from the people who set roles.</p><div class="hstack"><button class="btn btn-secondary"><span class="lab">Request access</span></button></div></div>
<div class="empty" style="border-top-width:1px"><span class="label">Saving</span><h3>Saved states, quietly</h3><p class="hstack"><span class="mark wait" id="sv">Saved 14:02</span><button class="btn btn-secondary sm" id="svb" data-manual="1"><span class="lab">Edit a value</span></button></p><p class="label">A change shows Saving… beside the field, then Saved with the time. No toast covers the work.</p></div>
</div></section>`;
const loadingScript = `
var st = document.getElementById('stage-skel'), real = null, rb = document.getElementById('replay'), ls = document.getElementById('lstate'), sk = st.innerHTML;
function realView() { return '<div class="grid12 hero"><div class="figblock"><div class="hstack" style="gap:12px"><span class="label">October 2026 net pay \\u00b7 148 people</span><span class="mark held">Waiting for sign off</span></div><div class="fig"><span class="cur">AED</span>' + MFMoney('933,730.94').replace('class="amt"','class="amt"') + '</div><p class="sumline"><span>Gross <b>' + MFMoney('938,680.94') + '</b></span><span>Held <b>' + MFMoney('25,300.00') + '</b></span></p><div class="actions"><a class="btn btn-primary lg" href="#"><span class="lab">Review and sign off</span></a></div></div><div class="chart"><h2 class="t15" style="font-weight:600">Net pay, last 12 months</h2><div class="skel chartbox" style="animation:none;background:var(--tone)"></div></div></div>'; }
function load() { st.innerHTML = sk; ls.textContent = 'Showing the skeleton, loads in 2 s'; var p = document.querySelector('.progress-top'); p.className = 'progress-top run'; Motion.wait(2000).then(function () { p.className = 'progress-top fin'; st.innerHTML = realView(); Motion.applyMask(); ls.textContent = 'Loaded'; Motion.anim(st, [{ opacity: 0 }, { opacity: 1 }], 160); }); }
rb.addEventListener('click', load); document.addEventListener('mf-shell', function () { load(); });
var svb = document.getElementById('svb'), sv = document.getElementById('sv'); svb.addEventListener('click', function () { sv.className = 'mark wait'; sv.textContent = 'Saving\\u2026'; Motion.wait(900).then(function () { sv.className = 'mark ok'; sv.textContent = 'Saved 14:03'; }); });
`;

/* ============ write pages ============ */
page({ file: 'home-hr', title: 'Home, HR', body: homeHR(false), section: 'home', tab: 'home', script: "Motion.applyMask();" });
page({ file: 'home-hr-rtl', title: 'Home, HR, Arabic', body: homeHR(true), section: 'home', tab: 'home', lang: 'ar' });
page({ file: 'home-employee', title: 'Home, employee', body: homeEmp, role: 'employee', section: 'home' });
page({ file: 'pay-run', title: 'Pay run, sign off', body: payRun, section: 'pay', tab: 'payrun', script: payRunScript });
page({ file: 'people-workspace', title: 'People workspace', body: peopleWS(), section: 'people', tab: 'priya', dock: true, cls: 'flush', script: peopleScript });
page({ file: 'command-surface-open', title: 'Command surface', body: homeHR(false), section: 'home', tab: 'home', auto: 'cmd:overtime in october' });
page({ file: 'section-index-open', title: 'Section index', body: homeHR(false), section: 'people', tab: 'home', auto: 'index:people' });
page({ file: 'buttons-and-motion-sheet', title: 'Buttons and motion', body: buttonsSheet, section: 'setup', script: buttonsScript });
page({ file: 'loading-and-empty-states', title: 'Loading and empty states', body: loadingPage, section: 'setup', script: loadingScript });
console.log('built');
