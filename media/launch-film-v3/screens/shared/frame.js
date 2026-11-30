/*
 * Video-only screen frame. Mounts a page's <template id="page"> inside MubinFlow's real shell
 * (harvested by tools/harvest.mjs: the product's own DOM, stylesheet and fonts), so a screen the app
 * does not have yet is drawn in the product's exact chrome. Deterministic: no clocks, no network.
 *
 *   <script src="shared/frame.js" data-role="hr|gm|employee" data-area="Pay" data-tab="Pay run"
 *           data-bare="1 (no shell: PRO link page, phone)"></script>
 *   <template id="page"> ...content of <main>... </template>
 *
 * States for the film: ?s=N (default 1). In the page markup:
 *   data-from="3"   shown when s >= 3         data-until="3"  shown when s < 3
 *   data-only="2,4" shown only in those states
 *   data-class-from="3:is-done"  adds the class from state 3
 * ?shell=0 hides the shell (content only); ?theme=dark uses the product's dark tokens.
 */
(function () {
  var me = document.currentScript, d = me.dataset, base = me.src.replace(/frame\.js.*$/, "");
  var q = new URLSearchParams(location.search), S = parseInt(q.get("s") || "1", 10);
  var role = d.role || "hr", bare = d.bare === "1" || q.get("shell") === "0";
  function css(href) { var l = document.createElement("link"); l.rel = "stylesheet"; l.href = href; document.head.appendChild(l); }
  css(base + "app.css"); css(base + "ui.css");
  document.write('<script src="' + base + "shell-" + role + '.js"><\/script>');
  var FINANCE_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5 12 4l8 5.5M5 9.5h14M6.5 9.5V17M10.5 9.5V17M13.5 9.5V17M17.5 9.5V17M4.5 20h15M5.5 17h13"></path></svg>';
  function applyStates(root) {
    root.querySelectorAll("[data-from],[data-until],[data-only]").forEach(function (el) {
      var ok = true;
      if (el.dataset.from) ok = ok && S >= +el.dataset.from;
      if (el.dataset.until) ok = ok && S < +el.dataset.until;
      if (el.dataset.only) ok = ok && el.dataset.only.split(",").map(Number).indexOf(S) >= 0;
      if (!ok) el.remove();
    });
    root.querySelectorAll("[data-class-from]").forEach(function (el) {
      el.dataset.classFrom.split(";").forEach(function (r) { var a = r.split(":"); if (S >= +a[0]) el.classList.add(a[1].trim()); });
    });
    root.querySelectorAll("[data-class-until]").forEach(function (el) {
      el.dataset.classUntil.split(";").forEach(function (r) { var a = r.split(":"); if (S < +a[0]) el.classList.add(a[1].trim()); });
    });
  }
  function mount() {
    var tpl = document.getElementById("page");
    var shell = window.MF_SHELL[role];
    for (var k in shell.htmlAttrs) document.documentElement.setAttribute(k, shell.htmlAttrs[k]);
    if (q.get("theme")) document.documentElement.setAttribute("data-theme", q.get("theme"));
    document.documentElement.setAttribute("data-mf-state", String(S));
    if (bare) {
      document.body.className = "mf-bare " + (d.bodyClass || "");
      document.body.appendChild(tpl.content.cloneNode(true));
    } else {
      document.body.className = shell.bodyClass || "";
      document.body.innerHTML = shell.body;
      // rail: add Finance (the final product's finance desk) after Pay, then light the page's area
      var items = [].slice.call(document.querySelectorAll("aside nav ul li"));
      var find = function (name) { return items.filter(function (li) { var s = li.querySelector("a span"); return s && s.textContent.trim() === name; })[0]; };
      var pay = find("Pay"), reports = find("Reports");
      if (pay && reports && !find("Finance")) {
        var fin = reports.cloneNode(true);
        fin.querySelector("a span").textContent = "Finance";
        fin.querySelector("a svg").outerHTML = FINANCE_ICON;
        var badge = fin.querySelectorAll("a span")[1]; if (badge) badge.innerHTML = "<span>" + (d.financeCount || "5") + "</span>";
        pay.after(fin); items = [].slice.call(document.querySelectorAll("aside nav ul li"));
      }
      var active = items.filter(function (li) { return li.querySelector("a[aria-current]"); })[0] || items[0];
      var target = find(d.area || "Home");
      if (target && target !== active) {
        var A = active.querySelector("a"), T = target.querySelector("a");
        var ac = A.className, tc = T.className; A.className = tc; T.className = ac;
        var cur = A.getAttribute("aria-current"); A.removeAttribute("aria-current"); if (cur) T.setAttribute("aria-current", cur);
        // the active row carries no count pill button; mirror the hover button visibility by swapping the trailing button
      }
      // tab strip
      var tab = document.querySelector("main") && document.querySelector("main").parentElement.querySelector("nav button span");
      if (tab && d.tab) { tab.textContent = d.tab; var ic = tab.parentElement.querySelector("svg"); if (ic && (d.area || "Home") !== "Home") ic.remove(); }
      var slot = document.getElementById("mf-slot");
      slot.replaceWith(tpl.content.cloneNode(true));
    }
    applyStates(document.body);
    document.documentElement.classList.add("mf-ready");
  }
  document.addEventListener("DOMContentLoaded", mount);
})();
