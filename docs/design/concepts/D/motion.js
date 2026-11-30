/* MubinFlow concept D: preferences and motion. Reduced-motion aware.
   Prototype uses WAAPI and CSS; the product maps every call to a GSAP
   timeline with the same durations (120 to 240 ms, ease-out, no bounce).
   Query: ?theme=light|dark|sunlit|oled  ?hide=1  ?density=compact|comfortable  ?motion=reduce */
(function () {
  var h = document.documentElement, qs = new URLSearchParams(location.search);
  var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  function store(k, v) { try { if (v === undefined) return localStorage.getItem('mf-' + k); localStorage.setItem('mf-' + k, v); } catch (e) {} return null; }
  var theme = qs.get('theme') || 'light', dens = qs.get('density') || 'comfortable';
  h.dataset.theme = theme; h.dataset.density = dens;
  if (qs.get('hide') === '1') h.dataset.hide = '1';
  if (qs.get('motion') === 'reduce') h.dataset.motion = 'reduce';

  var EASE = 'cubic-bezier(.2,.7,.2,1)';
  function reduced() { return h.dataset.motion === 'reduce' || mq.matches; }
  function hidden() { return h.dataset.hide === '1'; }
  function dur(ms) { return reduced() ? 0 : ms; }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, reduced() ? Math.min(ms, 30) : ms); }); }
  function anim(el, kf, ms, o) { return el.animate(kf, Object.assign({ duration: dur(ms), easing: EASE, fill: 'both' }, o || {})); }

  /* ---- amounts: one place masks every figure, chart labels included ---- */
  function maskText(el) {
    var digits = (el.dataset.orig || el.textContent).replace(/[^0-9]/g, '').length;
    return '•'.repeat(Math.max(5, digits));
  }
  function applyMask() {
    var on = hidden();
    document.querySelectorAll('.amt').forEach(function (el) {
      if (on && el.dataset.orig === undefined) { el.dataset.orig = el.innerHTML; el.textContent = maskText({ dataset: { orig: el.textContent }, textContent: el.textContent }); el.setAttribute('aria-label', 'Amount hidden'); }
      else if (!on && el.dataset.orig !== undefined) { el.innerHTML = el.dataset.orig; delete el.dataset.orig; el.removeAttribute('aria-label'); }
    });
  }
  function setHide(on) { if (on) h.dataset.hide = '1'; else delete h.dataset.hide; applyMask(); document.dispatchEvent(new CustomEvent('mf-hide')); }

  /* ---- number roll for the hero figure (product: ui/Rolling.tsx) ---- */
  function fmtDec(s) { var i = s.lastIndexOf('.'); return i < 0 ? s : s.slice(0, i) + '<span class="dec">' + s.slice(i) + '</span>'; }
  function plain(el) { return (el.dataset.orig !== undefined ? el.dataset.v : el.textContent); }
  function roll(el, next) {
    var prev = el.dataset.v || el.textContent;
    el.dataset.v = next;
    if (el.dataset.orig !== undefined) { el.dataset.orig = fmtDec(next); return; }   // masked: keep mask width
    if (prev === next) return;
    if (reduced()) { el.innerHTML = fmtDec(next); return; }
    var up = parseFloat(next.replace(/,/g, '')) > parseFloat(prev.replace(/,/g, ''));
    var n = Math.max(prev.length, next.length), p = prev.padStart(n, ' '), c = next.padStart(n, ' ');
    el.innerHTML = ''; el.style.display = 'inline-flex'; el.style.lineHeight = '1.05';
    var count = 0, total = 0;
    for (var i = 0; i < n; i++) if (p[i] !== c[i] && /\d/.test(c[i])) total++;
    var k = 0, ds = c.lastIndexOf('.');
    for (i = 0; i < n; i++) {
      var s = document.createElement('span'), isDec = ds > -1 && i >= ds;
      if (p[i] === c[i] || !/\d/.test(c[i])) { s.textContent = c[i].trim() ? c[i] : ''; if (isDec) s.className = 'dec'; el.appendChild(s); continue; }
      s.style.cssText = 'display:inline-block;overflow:hidden;height:1.05em;';
      var col = document.createElement('span'); col.style.cssText = 'display:flex;flex-direction:column;';
      var a = document.createElement('span'), b = document.createElement('span');
      a.textContent = p[i].trim() ? p[i] : '0'; b.textContent = c[i];
      if (isDec) { a.className = b.className = 'dec'; }
      if (up) { col.append(a, b); } else { col.append(b, a); }
      s.appendChild(col); el.appendChild(s);
      var from = up ? 0 : -50, to = up ? -50 : 0;
      (function (col, from, to, delay) {
        var an = col.animate([{ transform: 'translateY(' + from + '%)' }, { transform: 'translateY(' + to + '%)' }], { duration: 240, easing: EASE, delay: delay, fill: 'both' });
        an.onfinish = function () { if (++count === total) { el.style.display = ''; el.style.lineHeight = ''; el.innerHTML = fmtDec(next); } };
      })(col, from, to, (total - 1 - k++) * 18);
    }
  }

  /* ---- a button that works: working word, thin progress line, success settle ---- */
  function swapLabel(btn, text, icon) {
    var lab = btn.querySelector('.lab'); if (!lab) return Promise.resolve();
    return anim(lab, [{ opacity: 1 }, { opacity: 0 }], 80).finished.then(function () {
      lab.innerHTML = text; return anim(lab, [{ opacity: 0, transform: 'translateY(-3px)' }, { opacity: 1, transform: 'none' }], 120).finished;
    });
  }
  var TICK = '<svg class="i tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  function runButton(btn, o) {
    o = o || {};
    if (btn.dataset.state === 'loading') return Promise.resolve();
    var lab = btn.querySelector('.lab'), orig = btn.dataset.label || lab.innerHTML; btn.dataset.label = orig;
    btn.style.minWidth = btn.offsetWidth + 'px';                 // width stays put
    btn.dataset.state = 'loading'; btn.setAttribute('aria-busy', 'true');
    var live = document.getElementById('live'); if (live) live.textContent = (o.working || btn.dataset.working);
    return swapLabel(btn, o.working || btn.dataset.working).then(function () { return wait(o.ms || +btn.dataset.ms || 1400); })
      .then(function () {
        btn.removeAttribute('aria-busy'); btn.dataset.state = 'done';
        return swapLabel(btn, TICK + '<span>' + (o.done || btn.dataset.done) + '</span>');
      }).then(function () { if (live) live.textContent = (o.done || btn.dataset.done); if (o.onDone) o.onDone(btn); if (o.reset === false || btn.dataset.reset === '0') return; return wait(1600).then(function () { return swapLabel(btn, orig); }).then(function () { delete btn.dataset.state; btn.style.minWidth = ''; }); });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.btn[data-working]'); if (!b || b.dataset.manual) return;
    runButton(b);
  });

  /* ---- route: thin progress line, cross-fade 160 ms ---- */
  function progress(ms) {
    var p = document.querySelector('.progress-top'); if (!p) return;
    p.className = 'progress-top run';
    return wait(ms || 800).then(function () { p.className = 'progress-top fin'; });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || a.target) return;
    var u = a.getAttribute('href'); if (!u || u[0] === '#' || /^(https?:|mailto:)/.test(u)) return;
    var pg = document.querySelector('.page'); if (!pg || reduced()) return;
    e.preventDefault(); pg.classList.add('leaving');
    var p = document.querySelector('.progress-top'); if (p) p.className = 'progress-top run';
    setTimeout(function () { location.href = a.href; }, 100);
  });

  window.Motion = { reduced: reduced, hidden: hidden, setHide: setHide, applyMask: applyMask, anim: anim, wait: wait, roll: roll, runButton: runButton, progress: progress, fmtDec: fmtDec,
    setMotion: function (r) { if (r) h.dataset.motion = 'reduce'; else delete h.dataset.motion; document.dispatchEvent(new CustomEvent('mf-motion')); }, store: store };
  document.addEventListener('DOMContentLoaded', applyMask);
})();
