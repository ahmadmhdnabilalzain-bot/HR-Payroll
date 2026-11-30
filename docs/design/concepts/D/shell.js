/* MubinFlow concept D: the shell. Builds rail, top bar, tabs, folio, drawer,
   command surface, section index sheet and phone bottom bar around <main>.
   Page config on <body>: data-role=hr|employee  data-section  data-tab  data-dock=1
   data-auto="cmd:overtime in october" | "index:people" | "drawer:why"  data-nav-link=... */
(function () {
  var M = window.Motion, h = document.documentElement, B = document.body;
  var AR = h.lang === 'ar';
  var S = AR ? {
    home: 'الرئيسية', inbox: 'الوارد', people: 'الموظفون', time: 'الوقت', pay: 'الرواتب', reports: 'التقارير', setup: 'الإعدادات', more: 'المزيد', requests: 'الطلبات', me: 'أنا',
    ask: 'اسأل أو انتقل إلى…', hide: 'إخفاء المبالغ', fold: 'طي القائمة', all: 'كل الصفحات', theme: 'المظهر', lang: 'English', langHref: 'home-hr.html',
    fict: 'بيانات تجريبية', asof: 'حتى 28 أكتوبر 2026، 14:02', dens: 'الكثافة', comp: 'مريحة', compact: 'مدمجة', why: 'لماذا هذا الرقم', hist: 'السجل', close: 'إغلاق',
    hint: 'اضغط G ثم حرفاً للانتقال. ⌘\\ لطي القائمة.', person: 'هيا المزروعي', role: 'مديرة الموارد البشرية', pinned: 'المثبّتة', recent: 'الأخيرة', saved: 'العروض المحفوظة'
  } : {
    home: 'Home', inbox: 'Inbox', people: 'People', time: 'Time', pay: 'Pay', reports: 'Reports', setup: 'Setup', more: 'More', requests: 'Requests', me: 'Me',
    ask: 'Ask, search or run a command', all: 'All pages', fold: 'Fold the rail', theme: 'Theme', hide: 'Hide amounts', lang: 'العربية', langHref: 'home-hr-rtl.html',
    fict: 'Fictional data', asof: 'As of 28 Oct 2026, 14:02', dens: 'Density', comp: 'Comfortable', compact: 'Compact', why: 'Why this number', hist: 'History', close: 'Close',
    hint: 'G then a letter jumps to a space. ⌘\\ folds this rail.', person: 'Hessa Al Mazrouei', role: 'HR manager', pinned: 'Pinned', recent: 'Recent', saved: 'Saved views'
  };
  var role = B.dataset.role || 'hr', section = B.dataset.section || 'home';
  var NAV = role === 'employee'
    ? [['home', 'home-employee.html'], ['pay', '#', 0], ['time', '#'], ['requests', '#'], ['me', '#']]
    : [['home', 'home-hr.html'], ['inbox', '#', 4], ['people', 'people-workspace.html'], ['time', '#'], ['pay', 'pay-run.html', 2], ['reports', '#'], ['setup', '#']];
  var IC = {
    more: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
    home: 'M4 11l8-7 8 7M6 10v9h12v-9', inbox: 'M4 13l2-8h12l2 8M4 13v6h16v-6M4 13h5l1 2h4l1-2h5', people: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 4.5a3.5 3.5 0 010 6.5M18 14.5c1.8.8 3 2.6 3 5.5',
    time: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2', pay: 'M3 7h18v11H3zM3 11h18M7 15h3', reports: 'M5 20V10M12 20V4M19 20v-7', setup: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19 12l2-1-1-3-2 .5-1.5-1.5.5-2-3-1-1 2h-2l-1-2-3 1 .5 2L6 8.5 4 8l-1 3 2 1v2l-2 1 1 3 2-.5L7.5 19l-.5 2 3 1 1-2h2l1 2 3-1-.5-2 1.5-1.5 2 .5 1-3-2-1z',
    requests: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5', me: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.6-7 8-7s8 3 8 7',
    search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4', eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
    theme: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 3v18', fold: 'M15 6l-6 6 6 6', idx: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', hist: 'M4 12a8 8 0 108-8 8 8 0 00-6 2.7M4 4v4h4M12 8v4l3 2',
    x: 'M6 6l12 12M18 6L6 18', arr: 'M5 12h14M13 6l6 6-6 6', chev: 'M9 6l6 6-6 6', plus: 'M12 5v14M5 12h14', check: 'M5 12.5l4.5 4.5L19 7.5', filter: 'M4 6h16M7 12h10M10 18h4',
    list: 'M4 6h16M4 12h16M4 18h10', ret: 'M20 6v6H8M12 8l-4 4 4 4'
  };
  function ic(n, cls) { return '<svg class="i ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + IC[n] + '"/></svg>'; }
  window.MFIcon = ic;
  function money(v) { var i = v.lastIndexOf('.'); return '<span class="amt">' + v.slice(0, i) + '<span class="dec">' + v.slice(i) + '</span></span>'; }
  window.MFMoney = money;
  function fx(s) { return esc(s).replace(/\d[\d,]*\.\d\d/g, function (m) { return money(m); }); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- data: section index sheet (all seven sections have content) ---------- */
  var IDX = {
    home: { t: 'Home', m: 'Today, decisions and the pay run', g: [['Today', [['Today board'], ['Waiting for a decision', 4], ['Held pay', 2]]], ['Pay run', [['October pay run'], ['Why this number'], ['Compare with September']]], ['Notices', [['Eid holiday dates'], ['System status']]]] },
    inbox: { t: 'Inbox', m: '4 waiting for a decision', g: [['Decide', [['Leave requests', 2], ['Salary changes', 1], ['Offer letters', 1], ['Final settlements', 1]]], ['Fix', [['Payment accounts', 2], ['Document expiry', 7]]], ['Sent by you', [['Letters waiting', 3], ['Requests you raised', 2]]]] },
    people: { t: 'People', m: '148 on payroll, 3 need action, 7 areas, 41 pages', g: [['Team', [['Everyone', 148], ['Organisation chart'], ['Positions and headcount', 6], ['Cost centres']]], ['Joining and leaving', [['Joiner checklists', 2], ['Leaver checklists', 1], ['Probation ending', 4], ['Exit interviews']]], ['Requests and letters', [['Staff requests', 11], ['Profile changes', 2], ['Letters and certificates']]], ['Documents and visas', [['Document expiry', 7], ['Visas and government cases', 3], ['Electronic signatures']]], ['Hiring', [['Requisitions'], ['Candidates board', 12], ['Offers and letters', 1]]], ['Compliance and safety', [['UAE compliance overview'], ['Pension register'], ['Health insurance']]]] },
    time: { t: 'Time', m: '6 people out today', g: [['Attendance', [['Today'], ['Timesheets', 3], ['Overtime', 4], ['Shifts and rosters']]], ['Leave', [['Requests', 2], ['Calendar'], ['Balances'], ['Public holidays']]], ['Records', [['Monthly close'], ['Corrections', 1], ['Exports']]]] },
    pay: { t: 'Pay', m: 'October run: waiting for sign off', g: [['Pay run', [['October 2026', 2], ['Past runs', 12], ['Off-cycle payments']]], ['Pay items', [['Salary changes', 1], ['Allowances'], ['Deductions'], ['Final settlements', 1]]], ['Files and slips', [['Payment file'], ['Payslips'], ['Wage protection records']]]] },
    reports: { t: 'Reports', m: '24 reports, 6 saved', g: [['Cost', [['Net pay by month'], ['Overtime cost'], ['Cost centres']]], ['People', [['Headcount'], ['Joiners and leavers'], ['Document expiry']]], ['Compliance', [['Pension summary'], ['Audit trail'], ['Variance']]]] },
    setup: { t: 'Setup', m: 'Company, access and rules', g: [['Company', [['Company details'], ['Calendars'], ['Departments']]], ['Access', [['People and roles'], ['Who signs'], ['Sign-in rules']]], ['Rules', [['Pay rules'], ['Leave rules'], ['Letters and templates']]]] }
  };
  var SIDE = [[S.pinned, [['Everyone', 'People'], ['October pay run', 'Pay'], ['Document expiry', 'People']]], [S.recent, [['Priya Nair', '2 min'], ['October pay run', '1 h'], ['Staff requests', 'Yesterday']]], [S.saved, [['Needs action', 3], ['Payment account missing', 2], ['Visas, next 60 days', 9]]]];
  var CMD = [
    { g: 'Answer', t: 'Overtime in October', s: 'Operations, 212 hours', k: 'overtime october cost', fig: '18,940.00', src: 'Time records closed 27 Oct, 212 h at time and a quarter. Reads 4 sources.', act: 'Open overtime cost' },
    { g: 'Jump to', t: 'Overtime cost', s: 'Reports', k: 'overtime cost report' }, { g: 'Jump to', t: 'Overtime decisions', s: 'Time, 4 waiting', k: 'overtime decisions time' },
    { g: 'Do', t: 'Review and sign off October pay', s: 'Pay run', k: 'sign off october pay run review', key: 'G P', fig: '933,730.94', src: 'Net pay for 148 people. File 908,430.94, held 25,300.00.', act: 'Review and sign off' },
    { g: 'Do', t: 'Fix 2 payment accounts', s: 'Held pay, 2 people', k: 'fix payment account held', key: 'G F', fig: '25,300.00', src: 'Omar Haddad and Sara Al Hashimi are held out of the file.', act: 'Fix payment accounts' },
    { g: 'People', t: 'Omar Haddad', s: 'Finance, payment account missing', k: 'omar haddad finance', fig: '14,500.00', src: 'Basic pay held until the account is fixed.', act: 'Open Omar Haddad' },
    { g: 'People', t: 'Priya Nair', s: 'Finance, leave request waiting', k: 'priya nair finance leave', act: 'Open Priya Nair' }
  ];

  /* ---------- build ---------- */
  var main = document.getElementById('main'); if (!main) return;
  var navHtml = NAV.map(function (n) {
    var cur = n[0] === section; var cnt = n[2] ? '<span class="n" aria-label="' + n[2] + ' waiting">' + n[2] + '</span>' : '';
    return '<div class="rail-item"' + (cur ? ' aria-current="page"' : '') + '><a class="rl" href="' + n[1] + '" title="' + S[n[0]] + '">' + ic(n[0]) + '<span class="lbl">' + S[n[0]] + '</span>' + cnt + '</a>' + (IDX[n[0]] && role === 'hr' ? '<button class="ixb" data-ix="' + n[0] + '" aria-label="Open the ' + S[n[0]] + ' index">' + ic('idx') + '</button>' : '') + '</div>';
  }).join('');
  var tabsDef = [['home', S.home, 'home-hr.html', 0, ''], ['payrun', AR ? 'تشغيل أكتوبر' : 'October pay run', 'pay-run.html', 1, ''], ['priya', 'Priya Nair', 'people-workspace.html', 1, 'PN']];
  var closed = []; try { closed = JSON.parse(sessionStorage.getItem('mf-closed') || '[]'); } catch (e) {}
  function tabHtml(t) { return '<div class="tab" data-id="' + t[0] + '"' + (B.dataset.tab === t[0] ? ' aria-current="page"' : '') + '><a href="' + t[2] + '" style="display:flex;align-items:center;gap:8px">' + (t[4] ? '<span class="av">' + t[4] + '</span>' : (t[0] === 'home' ? ic('home') : '')) + '<span>' + esc(t[1]) + '</span></a>' + (t[3] ? '<button class="x" aria-label="Close ' + esc(t[1]) + '">' + ic('x') + '</button>' : '') + '</div>'; }
  var tabs = tabsDef.filter(function (t) { return closed.indexOf(t[0]) < 0 || B.dataset.tab === t[0]; }).map(tabHtml).join('');
  var segTheme = [['light', 'Paper'], ['dark', 'Ink'], ['sunlit', 'Sunlit'], ['oled', 'OLED']];
  var bottom = (role === 'employee' ? NAV : [NAV[0], NAV[1], NAV[2], NAV[4], ['more', '#']]);
  var shell = '<svg width="0" height="0" style="position:absolute"></svg><div id="live" class="sr" role="status" aria-live="polite"></div><div class="progress-top" aria-hidden="true"></div>' +
    '<div class="app" data-rail="' + (M.store('rail') === 'folded' ? 'folded' : 'open') + '">' +
    '<header class="top"><a class="logo" href="' + (role === 'employee' ? 'home-employee.html' : 'home-hr.html') + '" aria-label="MubinFlow home"><b>M</b><span>MubinFlow</span></a>' +
    '<button class="cmdfield" id="cmdopen" aria-haspopup="dialog" aria-label="' + S.ask + '">' + ic('search') + '<span class="ph">' + S.ask + '</span><span class="kbd">⌘K</span></button>' +
    '<div class="tools"><a class="btn btn-quiet sm hide-phone" href="' + S.langHref + '" lang="' + (AR ? 'en' : 'ar') + '" style="margin-inline:8px">' + S.lang + '</a>' +
    '<button class="iconbtn hide-phone" id="themebtn" aria-haspopup="menu" aria-expanded="false" aria-label="' + S.theme + '" title="' + S.theme + '">' + ic('theme') + '</button>' +
    '<button class="switch" id="hidesw" role="switch" aria-checked="' + (M.hidden() ? 'true' : 'false') + '"><span class="trk"></span><span class="hide-phone">' + S.hide + '</span><span class="sr phone-only">' + S.hide + '</span></button>' +
    '<button class="person" id="personbtn" aria-haspopup="menu" aria-expanded="false" aria-label="' + S.person + '">' + (AR ? 'هم' : 'HA') + '</button></div></header>' +
    '<nav class="rail" aria-label="Main">' + navHtml + '<div class="rail-sp"></div><div class="rail-hint">' + S.hint + '</div>' +
    '<div class="rail-foot">' + (role === 'hr' ? '<button class="rail-item" id="allpages">' + ic('idx') + '<span class="lbl">' + S.all + '</span></button>' : '') + '<button class="rail-item" id="foldbtn" aria-label="' + S.fold + '" aria-expanded="true">' + ic('fold', 'fold-ic flip') + '<span class="lbl">' + S.fold + '</span></button></div></nav>' +
    '<div class="stage"' + (B.dataset.dock ? ' data-dock="1"' : '') + '>' + (role === 'hr' ? '<div class="tabs" role="tablist" aria-label="Open records">' + tabs + '<button class="iconbtn" style="align-self:center;width:28px;height:28px" aria-label="Open a record" id="newtab">' + ic('plus') + '</button></div>' : '') + '<div id="slot"></div>' +
    '<footer class="folio"><span class="mark held" style="color:var(--ink-3)">' + S.fict + '</span><span>' + S.asof + '</span><span class="sp"></span><span>' + S.dens + '</span><span class="segmented" role="group" aria-label="' + S.dens + '"><button data-dens="compact" aria-pressed="' + (h.dataset.density === 'compact') + '">' + S.compact + '</button><button data-dens="comfortable" aria-pressed="' + (h.dataset.density !== 'compact') + '">' + S.comp + '</button></span></footer></div></div>' +
    '<nav class="bottombar" aria-label="Main">' + bottom.map(function (n) { return '<a href="' + n[1] + '"' + (n[0] === 'more' ? ' data-ix="' + section + '"' : '') + (n[0] === section ? ' aria-current="page"' : '') + '>' + ic(n[0]) + '<span>' + S[n[0]] + '</span>' + (n[2] ? '<span class="n">' + n[2] + '</span>' : '') + '</a>'; }).join('') + '</nav>' +
    '<div class="scrim" id="scrim"></div>' +
    '<aside class="drawer" id="drawer" role="dialog" aria-label="Detail" aria-modal="false"><header><h2 id="dtitle"></h2><button class="iconbtn" id="dclose" aria-label="' + S.close + '">' + ic('x') + '</button></header><div class="body" id="dbody"></div></aside>' +
    '<div class="index" id="index" role="dialog" aria-label="Section index"></div>' +
    '<div class="cmd" id="cmd" role="dialog" aria-modal="true" aria-label="Command surface"><div class="pane"><label class="q">' + ic('search') + '<input id="cq" type="text" autocomplete="off" placeholder="' + S.ask + '" aria-label="' + S.ask + '"><span class="kbd">Esc</span></label><div class="cols"><div class="res" id="cres" role="listbox"></div><div class="prev" id="cprev"></div></div><div class="foot"><span><span class="kbd">↑</span> <span class="kbd">↓</span> move</span><span><span class="kbd">↵</span> open</span><span><span class="kbd">></span> do &nbsp;<span class="kbd">@</span> people &nbsp;<span class="kbd">?</span> ask</span><span style="flex:1"></span><span>Answers come from your own records, with the source shown.</span></div></div></div>' +
    '<div class="pop" id="pop" role="menu" hidden></div>';
  var tmp = document.createElement('div'); tmp.innerHTML = shell;
  main.parentNode.removeChild(main);
  while (tmp.firstChild) B.appendChild(tmp.firstChild);
  var slot = document.getElementById('slot'); slot.replaceWith(main);
  main.classList.add('page'); main.setAttribute('tabindex', '-1');
  // main must sit before the folio inside .stage
  var stage = document.querySelector('.stage'); stage.insertBefore(main, stage.querySelector('.folio'));
  var app = document.querySelector('.app');
  var $ = function (s) { return document.querySelector(s); };

  /* ---------- carry ?theme ?hide ?density ?motion across pages ---------- */
  function carry() { var p = []; ['theme', 'density'].forEach(function (k) { if (h.dataset[k]) p.push(k + '=' + h.dataset[k]); }); if (M.hidden()) p.push('hide=1'); if (h.dataset.motion) p.push('motion=reduce'); return p.join('&'); }
  function syncLinks() { document.querySelectorAll('a[href]').forEach(function (a) { var raw = a.dataset.raw || a.getAttribute('href'); if (!/\.html/.test(raw)) return; a.dataset.raw = raw; a.setAttribute('href', raw.split('?')[0] + '?' + carry()); }); }
  syncLinks(); document.addEventListener('mf-hide', syncLinks);

  /* ---------- overlay helpers ---------- */
  var opener = null;
  function openScrim(on) { $('#scrim').dataset.on = on ? '1' : '0'; }
  function closeAll() { closeIndex(true); closeCmd(true); closeDrawer(true); closePop(); }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeAll(); }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openCmd('', true); }
    if ((e.metaKey || e.ctrlKey) && e.key === '\\') { e.preventDefault(); fold(); }
    if (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); openCmd('', true); }
  });
  $('#scrim').addEventListener('click', closeAll);

  /* ---------- rail fold ---------- */
  function fold(to) {
    var f = to === undefined ? app.dataset.rail !== 'folded' : to;
    app.dataset.rail = f ? 'folded' : 'open'; M.store('rail', f ? 'folded' : 'open');
    $('#foldbtn').setAttribute('aria-expanded', f ? 'false' : 'true');
  }
  $('#foldbtn').addEventListener('click', function () { fold(); });
  if (qsHas('rail', 'folded')) fold(true);
  function qsHas(k, v) { return new URLSearchParams(location.search).get(k) === v; }

  /* ---------- density, hide, theme, person ---------- */
  document.querySelectorAll('[data-dens]').forEach(function (b) { b.addEventListener('click', function () { h.dataset.density = b.dataset.dens; document.querySelectorAll('[data-dens]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); syncLinks(); }); });
  $('#hidesw').addEventListener('click', function () { var on = !M.hidden(); M.setHide(on); this.setAttribute('aria-checked', String(on)); });
  var pop = $('#pop'), popFor = null;
  function closePop() { if (!pop.hidden) { pop.hidden = true; if (popFor) popFor.setAttribute('aria-expanded', 'false'); popFor = null; } }
  function openPop(btn, html) {
    if (popFor === btn) return closePop(); closePop();
    pop.innerHTML = html; pop.hidden = false; popFor = btn; btn.setAttribute('aria-expanded', 'true');
    var r = btn.getBoundingClientRect(); pop.style.top = (r.bottom + 6) + 'px'; pop.style.insetInlineEnd = AR ? 'auto' : Math.max(8, innerWidth - r.right) + 'px'; if (AR) pop.style.insetInlineStart = Math.max(8, r.left) + 'px';
    pop.style.animation = 'none'; pop.offsetWidth; pop.style.animation = '';
    var f = pop.querySelector('button'); if (f) f.focus();
  }
  $('#themebtn').addEventListener('click', function () {
    openPop(this, segTheme.map(function (t) { return '<button role="menuitemradio" aria-checked="' + (h.dataset.theme === t[0]) + '" data-th="' + t[0] + '">' + t[1] + ic('check') + '</button>'; }).join(''));
  });
  $('#personbtn').addEventListener('click', function () {
    openPop(this, '<div class="who"><b>' + S.person + '</b><span class="muted">' + S.role + '</span></div><button role="menuitem">Switch role</button><button role="menuitem">Sign-in and devices</button><button role="menuitem">Sign out</button>');
  });
  pop.addEventListener('click', function (e) { var b = e.target.closest('[data-th]'); if (b) { h.dataset.theme = b.dataset.th; syncLinks(); closePop(); } });
  document.addEventListener('click', function (e) { if (!e.target.closest('#pop, #themebtn, #personbtn')) closePop(); });

  /* ---------- tabs: open and close with motion ---------- */
  var tabsEl = $('.tabs');
  if (tabsEl) tabsEl.addEventListener('click', function (e) {
    var x = e.target.closest('.x'); if (!x) return; e.preventDefault();
    var t = x.closest('.tab'), id = t.dataset.id; closed.push(id); try { sessionStorage.setItem('mf-closed', JSON.stringify(closed)); } catch (er) {}
    t.classList.add('leave'); setTimeout(function () { t.remove(); }, M.reduced() ? 0 : 220);
    if (t.getAttribute('aria-current')) location.href = 'home-hr.html?' + carry();
  });
  window.MFTabs = { open: function (id, label, href, av) {
    if (!tabsEl || tabsEl.querySelector('[data-id="' + id + '"]')) { var ex = tabsEl && tabsEl.querySelector('[data-id="' + id + '"]'); if (ex) { tabsEl.querySelectorAll('.tab').forEach(function (t) { t.removeAttribute('aria-current'); }); ex.setAttribute('aria-current', 'page'); } return; }
    tabsEl.querySelectorAll('.tab').forEach(function (t) { t.removeAttribute('aria-current'); });
    var d = document.createElement('div'); d.innerHTML = tabHtml([id, label, href, 1, av]); var t = d.firstChild; t.setAttribute('aria-current', 'page'); t.classList.add('enter');
    tabsEl.insertBefore(t, $('#newtab')); closed = closed.filter(function (c) { return c !== id; });
  } };

  /* ---------- drawer ---------- */
  var DR = {
    why: function () { var L = [['Net pay, September', '926,410.18'], ['Joiner, Hind Al Dhaheri', '+17,500.00'], ['Overtime, 14 people', '+8,420.00'], ['Promotion from 1 Oct, Tariq Mansour', '+1,500.00'], ['Leaver, Mariam Yusuf', '−16,100.00'], ['Unpaid leave, 3 people', '−2,400.00'], ['Deduction updates', '−1,599.24']];
      return '<div class="why"><p class="muted t13" style="margin-block:12px">October net pay moved by ' + money('7,320.76') + ' because of 6 changes.</p><ul class="eq">' + L.map(function (l) { return '<li><span>' + l[0] + '</span>' + money(l[1]) + '</li>'; }).join('') + '<li class="tot"><span>Net pay, October</span>' + money('933,730.94') + '</li></ul>' +
        '<ul class="eq" style="margin-top:24px"><li><span>Gross pay</span>' + money('938,680.94') + '</li><li><span>Deductions</span>' + money('−4,950.00') + '</li><li><span>Held, 2 people</span>' + money('−25,300.00') + '</li><li class="tot"><span>In the file</span>' + money('908,430.94') + '</li></ul><p class="src">Source: 148 pay records, time closed 27 Oct, 6 change records. Last changed by Aisha Rahman, 14:02.</p></div>'; },
    hist: function () { return '<ol class="hist"><li><div class="who"><span>Today, 14:02</span><span>Aisha Rahman</span></div><div class="what">Leave request, annual, 3 to 7 Dec</div><span class="mark wait">Waiting for a decision</span></li><li><div class="who"><span>21 Oct, 09:40</span><span>Aisha Rahman</span></div><div class="what">Changed payment account</div><div class="diff"><span class="muted">Old</span><span class="o">AE07 0331 •••• 3456</span><span class="muted">New</span><span>AE22 0260 •••• 7781</span></div></li><li><div class="who"><span>1 Jul, 11:15</span><span>Khalid Al Suwaidi</span></div><div class="what">Basic pay signed off</div><div class="diff"><span class="muted">Old</span><span class="o">' + money('13,800.00') + '</span><span class="muted">New</span><span>' + money('14,500.00') + '</span></div></li><li><div class="who"><span>14 Mar 2021</span><span>System</span></div><div class="what">Joined as accountant</div></li></ol>'; }
  };
  function openDrawer(mode, from) {
    opener = from || document.activeElement;
    $('#dtitle').textContent = mode === 'why' ? S.why : S.hist + (mode === 'hist' ? ', ' + ((document.querySelector('#rec h1') || {}).textContent || 'Priya Nair') : '');
    $('#dbody').innerHTML = DR[mode](); M.applyMask();
    var docked = stage.dataset.dock === '1'; h.dataset.drawer = 'open'; if (!docked) openScrim(true);
    setTimeout(function () { $('#dclose').focus(); }, 60);
  }
  function closeDrawer(quiet) { if (h.dataset.drawer !== 'open') return; delete h.dataset.drawer; openScrim(false); if (!quiet && opener && opener.focus) opener.focus(); }
  $('#dclose').addEventListener('click', function () { closeDrawer(); });
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-drawer]'); if (b) { if (h.dataset.drawer === 'open' && b.dataset.toggle) return closeDrawer(); openDrawer(b.dataset.drawer, b); } });
  window.MFDrawer = { open: openDrawer, close: closeDrawer };

  /* ---------- section index sheet ---------- */
  var ixEl = $('#index'), ixSec = null;
  function openIndex(sec, from) {
    closeCmd(true); closeDrawer(true); opener = from || document.activeElement; ixSec = sec; var d = IDX[sec];
    var i = 0, cnt = function (c) { return c === undefined ? '' : '<span class="c">' + c + '</span>'; };
    ixEl.innerHTML = '<div class="in"><div><div class="hd"><h2>' + d.t + '</h2><span class="muted t13">' + d.m + '</span><span class="sp" style="flex:1"></span><label class="flt">' + ic('search') + '<input type="text" placeholder="Filter ' + d.t + '" aria-label="Filter ' + d.t + '"></label><span class="muted t12"><span class="kbd">↑</span> <span class="kbd">↓</span> move <span class="kbd">↵</span> open <span class="kbd">Esc</span> close</span></div>' +
      '<nav class="secs" aria-label="Sections">' + NAV.map(function (n) { return '<button data-ix="' + n[0] + '" aria-current="' + (n[0] === sec) + '">' + S[n[0]] + '</button>'; }).join('') + '</nav><div class="groups">' + d.g.map(function (g) { return '<section class="g" style="--i:' + (i++) + '"><h3>' + g[0] + '</h3>' + g[1].map(function (it) { return '<a class="ix" href="' + (it[0] === 'Everyone' ? 'people-workspace.html' : (it[0].indexOf('October') === 0 ? 'pay-run.html' : '#')) + '">' + it[0] + cnt(it[1]) + '</a>'; }).join('') + '</section>'; }).join('') + '</div></div>' +
      '<aside class="side">' + SIDE.map(function (s) { return '<section style="--i:' + (i++) + '"><h3>' + s[0] + '</h3>' + s[1].map(function (it) { return '<a class="ix" href="#">' + it[0] + '<span class="c">' + it[1] + '</span></a>'; }).join('') + '</section>'; }).join('') + '</aside></div>';
    ixEl.dataset.on = '1'; openScrim(true); syncLinks();
    document.querySelectorAll('.rail-item').forEach(function (r) { r.classList.toggle('ixopen', !!r.querySelector('[data-ix="' + sec + '"]')); });
    var f = ixEl.querySelector('a.ix'); if (f) f.focus({ preventScroll: true });
    ixEl.querySelector('input').addEventListener('input', function (e) { var q = e.target.value.toLowerCase(); ixEl.querySelectorAll('.groups a.ix').forEach(function (a) { a.style.display = a.textContent.toLowerCase().indexOf(q) < 0 ? 'none' : ''; }); });
    ixEl.addEventListener('keydown', ixKeys);
  }
  function ixKeys(e) { if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; var l = Array.prototype.slice.call(ixEl.querySelectorAll('.groups a.ix')).filter(function (a) { return a.style.display !== 'none'; }); var k = l.indexOf(document.activeElement); if (k < 0) k = -1; k = e.key === 'ArrowDown' ? Math.min(l.length - 1, k + 1) : Math.max(0, k - 1); if (l[k]) { l[k].focus(); e.preventDefault(); } }
  function closeIndex(quiet) { if (ixEl.dataset.on !== '1') return; ixEl.dataset.on = '0'; openScrim(false); if (!quiet && opener && opener.focus) opener.focus(); }
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-ix]'); if (b) { e.preventDefault(); ixEl.dataset.on === '1' && ixSec === b.dataset.ix ? closeIndex() : openIndex(b.dataset.ix, b); } });
  var ap = $('#allpages'); if (ap) ap.addEventListener('click', function () { ixEl.dataset.on === '1' ? closeIndex() : openIndex(section, ap); });
  window.MFIndex = { open: openIndex, close: closeIndex };

  /* ---------- command surface ---------- */
  var cmdEl = $('#cmd'), cq = $('#cq'), act = 0, shown = [];
  function match(q) {
    q = q.trim().toLowerCase().replace(/^[>@?\/]\s*/, ''); if (!q) return CMD.slice();
    var w = q.split(/\s+/).filter(function (x) { return x.length > 2 && x !== 'the'; });
    var sc = CMD.map(function (c) { var hay = (c.t + ' ' + c.s + ' ' + c.k).toLowerCase(); return [c, w.filter(function (x) { return hay.indexOf(x) > -1; }).length]; });
    return sc.filter(function (x) { return x[1] > 0; }).map(function (x) { return x[0]; });
  }
  function renderCmd() {
    shown = match(cq.value); act = Math.min(act, Math.max(0, shown.length - 1)); var last = '', i = 0, out = '';
    shown.forEach(function (c, n) { if (c.g !== last) { out += '<div class="grp" role="presentation">' + c.g + '</div>'; last = c.g; } out += '<button class="it" role="option" data-n="' + n + '" aria-selected="' + (n === act) + '" style="--i:' + (i++) + '"><span class="t">' + esc(c.t) + '<small>' + esc(c.s) + '</small></span>' + (c.key ? '<span class="kbd">' + c.key + '</span>' : '') + '</button>'; });
    $('#cres').innerHTML = out || '<div class="none"><b>Nothing found for “' + esc(cq.value) + '”.</b><br>Try a person, a page or a question such as “who is out next week”.</div>';
    prev();
  }
  function prev() {
    var c = shown[act], p = $('#cprev'); if (!c) { p.innerHTML = '<span class="label">Preview</span><p class="muted t13">Pick a result to see the answer before opening anything.</p>'; return; }
    p.innerHTML = '<span class="label">' + (c.fig ? 'Answer' : 'Opens') + '</span><div class="t17" style="font-weight:500">' + esc(c.t) + '</div>' + (c.fig ? '<div class="fig-28"><span class="cur">AED</span>' + money(c.fig) + '</div>' : '') + (c.src ? '<p class="t13 ink2">' + fx(c.src) + '</p>' : '<p class="t13 ink2">' + fx(c.s) + '</p>') + '<div><span class="btn btn-primary sm" style="pointer-events:none"><span class="lab">' + esc(c.act || 'Open') + '</span><span class="kbd" style="border-color:currentColor;color:inherit">↵</span></span></div>';
    M.applyMask();
  }
  function setAct(n) { act = Math.max(0, Math.min(shown.length - 1, n)); document.querySelectorAll('#cres .it').forEach(function (b) { b.setAttribute('aria-selected', String(+b.dataset.n === act)); }); prev(); var s = $('#cres .it[aria-selected="true"]'); if (s) s.scrollIntoView({ block: 'nearest' }); }
  function openCmd(q, kb) { cmdEl.dataset.instant = kb ? '1' : '0'; closeIndex(true); closeDrawer(true); opener = document.activeElement; cq.value = q || ''; act = 0; renderCmd(); cmdEl.dataset.on = '1'; openScrim(true); setTimeout(function () { cq.focus(); }, 30); }
  function closeCmd(quiet) { if (cmdEl.dataset.on !== '1') return; cmdEl.dataset.on = '0'; openScrim(false); if (!quiet && opener && opener.focus) opener.focus(); }
  cq.addEventListener('input', function () { act = 0; renderCmd(); });
  cq.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown') { e.preventDefault(); setAct(act + 1); } if (e.key === 'ArrowUp') { e.preventDefault(); setAct(act - 1); } if (e.key === 'Enter') { var c = shown[act]; if (c) closeCmd(); } });
  $('#cres').addEventListener('mousemove', function (e) { var b = e.target.closest('.it'); if (b && +b.dataset.n !== act) setAct(+b.dataset.n); });
  $('#cres').addEventListener('click', function () { closeCmd(); });
  $('#cmdopen').addEventListener('click', function () { openCmd(); });
  window.MFCmd = { open: openCmd };

  /* ---------- auto-open for the static screenshots ---------- */
  var au = (B.dataset.auto || '').split(':'), qsA = new URLSearchParams(location.search).get('open');
  if (qsA) au = qsA.split(':');
  setTimeout(function () {
    if (au[0] === 'cmd') openCmd(decodeURIComponent(au.slice(1).join(':')));
    if (au[0] === 'index') openIndex(au[1] || section);
    if (au[0] === 'drawer') openDrawer(au[1] || 'why');
  }, 60);
  document.dispatchEvent(new CustomEvent('mf-shell'));
  M.applyMask();
})();
