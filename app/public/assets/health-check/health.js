/* The Health Check (client-sites/_shared/health-check; from the Armoury's, Dec 2026). Age > the taps > their details >
   the results. Everything it needs is in the page's #hc-data (build.py writes it from content.json and the gym config).

   The visible name, email and mobile carry their own names; the results go into the off-screen boxes after them
   (each a GHL contact field, keys from the config's "fields"), and GoHighLevel's External Tracking sends the form when
   it's submitted:

     "Show me my score"         -> forms.lead   the lead; the Pixel's Lead fires here
     an offer's button          -> forms.call   the same form again, with what they want (the button opens the booking page)

   Scoring: each point out of 10, shown score = floor + raw x scale (from about 35 to 98; every band framed around getting started), strength age always a few
   years under their own. Everything is worked out here; nothing needs a server. */
(function () {
  'use strict';
  var D = JSON.parse(document.getElementById('hc-data').textContent);
  var form = document.querySelector('form.af-form');
  if (!form) return;
  var home = document.getElementById('hc-home');
  var steps = [].slice.call(form.querySelectorAll('[data-step]'));
  var quizSteps = steps.filter(function (s) { return s.hasAttribute('data-q'); });
  var startStep = form.querySelector('[data-start]');   // the priority question: after the points, not counted or scored
  var bar = home.querySelector('.flow__bar i'), back = home.querySelector('.flow__back'), count = home.querySelector('.flow__count');
  var at = 0, captured = false, wants = '', R = null;
  var F = D.fields;

  function track(name, extra) {
    try { (window.dataLayer = window.dataLayer || []).push(Object.assign({ event: name }, extra || {})); } catch (e) { /* fine */ }
  }
  function step(name) { return form.querySelector('[data-step="' + name + '"]'); }
  function show(i, quiet) {
    at = Math.max(0, Math.min(i, steps.length - 1));
    steps.forEach(function (s, k) { s.hidden = k !== at; });
    var name = steps[at].getAttribute('data-step'), q = quizSteps.indexOf(steps[at]);
    var n = quizSteps.length, done = name === 'age' ? 0 : q !== -1 ? q + 1 : n + 1;
    bar.style.transform = 'scaleX(' + Math.min(1, done / (n + 1)) + ')';
    count.textContent = q === -1 ? '' : (q + 1) + ' of ' + n;
    back.hidden = at === 0 || captured;
    if (quiet) return;
    var h = steps[at].querySelector('legend, h3');
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    var top = home.getBoundingClientRect().top;
    if (top < 0 || top > innerHeight * .6) home.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  back.addEventListener('click', function () { show(at - 1); });
  [].forEach.call(document.querySelectorAll('[data-go]'), function (b) {
    b.addEventListener('click', function (e) { e.preventDefault(); home.scrollIntoView({ behavior: 'smooth', block: 'start' });
      var f = form.querySelector('[data-age]'); if (at === 0 && f) setTimeout(function () { f.focus({ preventScroll: true }); }, 500); });
  });

  // ---------------------------------------------------------------- the scroll rail
  var rail = document.getElementById('hc-rail');
  if (rail && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var railTick = function () { var h = document.documentElement.scrollHeight - innerHeight; rail.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, scrollY / h) : 0) + ')'; };
    addEventListener('scroll', railTick, { passive: true }); addEventListener('resize', railTick); railTick();
  }

  // ---------------------------------------------------------------- the age, then a tap is an answer
  var ageIn = form.querySelector('[data-age]'), age = 0;
  function takeAge() {
    var v = parseInt(ageIn.value, 10), err = step('age').querySelector('.flow__err');
    if (!(v >= 18 && v <= 99)) { err.textContent = D.age_err; err.hidden = false; ageIn.focus(); return; }
    err.hidden = true; age = v; track('hc_age'); show(1);
  }
  form.querySelector('.js-age').addEventListener('click', takeAge);
  ageIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); takeAge(); } });

  var moving = null;
  function answered(e) {
    var t = e.target;
    if (!t || t.type !== 'radio' || !t.checked) return;
    var s = t.closest('[data-step]');
    if (!s || steps[at] !== s || moving === s) return;
    moving = s;
    track('hc_answer', { q: s.getAttribute('data-q') });
    setTimeout(function () { moving = null; if (steps[at] === s) show(steps.indexOf(s) + 1); }, 220);
  }
  form.addEventListener('click', answered);
  form.addEventListener('change', answered);
  addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });

  // ---------------------------------------------------------------- scoring
  function picked(key) {
    var s = form.querySelector('[data-step="' + key + '"] input:checked');
    if (!s) return null;
    var p = D.points.concat(D.start ? [D.start] : []).filter(function (x) { return x.key === key; })[0];
    return { point: p, opt: p.options[Number(s.getAttribute('data-i'))] };
  }
  function byRole(role) {
    var p = D.points.concat(D.start ? [D.start] : []).filter(function (x) { return x.role === role; })[0];
    return p ? picked(p.key) : null;
  }
  function cond(expr, pts) {   // "steps<=4", "food>7"
    if (!expr) return true;
    var m = /^(\w+)(<=|>=|<|>)(\d+)$/.exec(expr);
    if (!m) return true;
    var v = pts[m[1]], n = Number(m[3]);
    return m[2] === '<=' ? v <= n : m[2] === '>=' ? v >= n : m[2] === '<' ? v < n : v > n;
  }
  function score() {
    var S = D.scoring, pts = {}, raw = 0, lines = [];
    D.points.forEach(function (p) {
      var x = picked(p.key);
      pts[p.key] = x ? x.opt.p : 5;
      raw += pts[p.key];
      lines.push(p.label + ': ' + (x ? x.opt.a : '') + ' (' + pts[p.key] + '/10)');
    });
    var shown = Math.max(0, Math.min(99, Math.round(S.floor + raw * S.scale)));
    var band = S.bands.filter(function (b) { return shown >= b.min; })[0];
    var sa = S.strength_age, avg = sa.from.reduce(function (a, k) { return a + pts[k]; }, 0) / sa.from.length;
    var younger = Math.round(sa.min_younger + (avg - 2) / 8 * (sa.max_younger - sa.min_younger));
    var sAge = Math.max(18, age - younger);
    // The three quickest wins: the lowest points first (ties by wins_order); "keep" wording where a point is already 10.
    var order = S.wins_order;
    var cands = order.map(function (k) { return { k: k, p: pts[k] }; }).sort(function (a, b) { return a.p - b.p || order.indexOf(a.k) - order.indexOf(b.k); });
    var groups = S.win_groups || [], taken = {};
    cands = cands.filter(function (c) {
      var g = groups.filter(function (x) { return x.indexOf(c.k) !== -1; })[0];
      if (!g) return true;
      if (taken[g.join()]) return false;
      taken[g.join()] = true; return true;
    });
    var wins = cands.slice(0, 3).map(function (c) {
      var x = picked(c.k), w = c.p >= 10 ? x.point.keep : x.point.win;
      return { key: c.k, title: w.title, why: w.why.replace('{said}', x.opt.said) };
    });
    var plan = {}, counts = D.plan_counts || [3, 2, 1];
    ['sessions', 'food', 'habit'].forEach(function (part, i) {
      plan[part] = D.plan[part].filter(function (it) { return cond(it['if'], pts); }).slice(0, counts[i]);
    });
    var st = D.start && picked(D.start.key);
    if (st) lines.push(D.start.label + ': ' + st.opt.a);
    lines.unshift('Age: ' + age + ', strength age ' + sAge);
    return { pts: pts, raw: raw, shown: shown, band: band, sAge: sAge, gap: age - sAge, wins: wins, plan: plan, lines: lines };
  }

  // ---------------------------------------------------------------- 1. their details: the lead
  var DETAILS = ['first_name', 'last_name', 'email', 'phone'];
  function field(n) { return form.querySelector('[data-name="' + n + '"]'); }
  function set(role, v) { var el = F[role] && form.querySelector('.offscreen [name="' + F[role] + '"]'); if (el) el.value = v; }
  function valid(n) {
    var el = field(n), v = el.value.trim(), ok = !!v;
    if (n === 'email') ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    if (n === 'phone') ok = v.replace(/[^\d]/g, '').length >= 10;
    if (n === 'first_name' || n === 'last_name') ok = ok && !/@/.test(v);
    el.setAttribute('aria-invalid', ok ? 'false' : 'true');
    return ok;
  }
  form.querySelector('.js-details').addEventListener('click', function () {
    var err = step('details').querySelector('.flow__err');
    if (!age) { show(0); return; }
    var missing = quizSteps.concat(startStep ? [startStep] : []).filter(function (s) { return !s.querySelector('input:checked'); })[0];
    if (missing) { show(steps.indexOf(missing)); return; }
    var bad = DETAILS.filter(function (n) { return !valid(n); });
    if (bad.length) {
      var f = bad[0], v = field(f).value, E = D.errors;
      err.textContent = f === 'email' ? E.email : f === 'phone' ? E.phone : /@/.test(v) ? E.name_at : E.name;
      err.hidden = false; field(f).focus(); return;
    }
    err.hidden = true;
    capture();
  });

  function name(n) { form.id = n; form.setAttribute('name', n); }
  function capture() {
    if (captured) return;
    captured = true;
    R = score();
    var story = byRole('sounds_like'), ready = byRole('priority');
    set('sounds_like', story ? story.opt.a : '');
    set('priority', ready ? ready.opt.a : '');
    set('score', String(R.shown));
    set('band', R.band.name);
    set('strength_age', String(R.sAge));
    set('wins', R.wins.map(function (w, i) { return (i + 1) + '. ' + w.title; }).join('; '));
    set('answers', R.lines.join(' | '));
    name(D.forms.lead);
    submit();
    if (window.fbq) window.fbq('track', 'Lead', { content_name: D.pixel_name, content_category: story ? (story.opt.id || '') : '' });
    track('hc_lead', { site: D.site, score: R.shown });
    results();
  }

  // ---------------------------------------------------------------- the results
  function esc(s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
  function results() {
    var first = field('first_name').value.trim();
    var res = document.getElementById('results');
    res.querySelector('[data-score-h]').textContent = D.text.score_h.replace('{first}', first);
    res.querySelector('[data-band]').textContent = R.band.name;
    res.querySelector('[data-band-line]').textContent = R.band.line;
    var gap = R.gap === 1 ? 'a year' : R.gap + ' years';
    res.querySelector('[data-sa]').textContent = D.text.age_line.replace('{sa}', R.sAge).replace('{gap}', gap);
    res.querySelector('[data-bars]').innerHTML = D.points.map(function (p) {
      return '<li><span>' + esc(p.label) + '</span><span class="of">' + R.pts[p.key] + '/10</span><span class="bar"><i data-w="' + (R.pts[p.key] * 10) + '"></i></span></li>';
    }).join('');
    res.querySelector('[data-wins]').innerHTML = R.wins.map(function (w, i) {
      return '<article class="hc-win"><span class="n">' + (i + 1) + '</span><h3>' + esc(w.title) + '</h3><p>' + esc(w.why) + '</p></article>';
    }).join('');
    res.querySelector('[data-plan-h]').textContent = D.text.plan_h + (first ? ', ' + first : '');
    var pc = D.plan_cols, heads = { sessions: pc[0], food: pc[1], habit: pc[2] };
    res.querySelector('[data-plan]').innerHTML = ['sessions', 'food', 'habit'].map(function (k) {
      return '<div><h3>' + esc(heads[k]) + '</h3><ol>' + R.plan[k].map(function (i) {
        return '<li><b>' + esc(i.title) + '</b><span>' + esc(i.line) + '</span></li>'; }).join('') + '</ol></div>';
    }).join('');
    document.getElementById('start-here').hidden = true;
    res.hidden = false;
    res.scrollIntoView({ behavior: 'smooth', block: 'start' });
    // The ring and the bars fill, and the number counts up.
    var ring = res.querySelector('.fg'), C = 2 * Math.PI * 52;
    ring.style.strokeDasharray = C; ring.style.strokeDashoffset = C;
    var num = res.querySelector('[data-score]'), t0 = null, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      ring.style.strokeDashoffset = C * (1 - R.shown / 100);
      [].forEach.call(res.querySelectorAll('[data-w]'), function (i) { i.style.width = i.getAttribute('data-w') + '%'; });
    }); });
    if (still) { num.textContent = R.shown; return; }
    function tick(t) { t0 = t0 || t; var k = Math.min(1, (t - t0) / 1500); num.textContent = Math.round(R.shown * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); }
    requestAnimationFrame(tick);
  }
  var pr = document.querySelector('[data-print]');
  if (pr) pr.addEventListener('click', function () { track('hc_plan_saved'); window.print(); });

  // ---------------------------------------------------------------- 2. an offer's button: the booking page
  // Each button is a link to the site's own booking page (new tab: pick a time, the team rings then). Once their details
  // are in, a tap also sends forms.call with what they want (the offer's "wants"), so the team knows.
  [].forEach.call(document.querySelectorAll('[data-want]'), function (b) {
    b.addEventListener('click', function () {
      if (!captured) return;
      wants = b.getAttribute('data-want');
      set('wants', wants);
      name(D.forms.call);
      submit();
      track('hc_book', { wants: wants });
      var first = field('first_name').value.trim();
      [].forEach.call(document.querySelectorAll('.hc-slot'), function (x) { x.innerHTML = ''; });
      var slot = document.getElementById(b.getAttribute('data-slot')), msg = document.createElement('p');
      msg.className = 'hc-booked';
      msg.textContent = (D.done[wants] || '').replace('{first}', first);
      if (slot) slot.appendChild(msg);
    });
  });

  function submit() {
    if (form.requestSubmit) form.requestSubmit(); else form.dispatchEvent(new Event('submit', { cancelable: true }));
  }
  // External Tracking has read the form (capture phase) by the time this runs: stay on the page.
  form.addEventListener('submit', function (e) { e.preventDefault(); });

  show(0, true);
})();
