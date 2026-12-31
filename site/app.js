/* Havbruksforvaltning 2.0 – interaktive visninger. Ingen avhengigheter. */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const nf = new Intl.NumberFormat('nb-NO');
  const nf1 = new Intl.NumberFormat('nb-NO', { maximumFractionDigits: 1 });
  const fmt = (n) => nf.format(Math.round(n));
  // Rømmer HTML og holder tall og paragrafer sammen på linjen (5 940, § 34-2).
  const esc = (s) => String(s).replace(/(\d) (\d{3})(?!\d)/g, '$1\u00A0$2').replace(/§ (\d+)-(\d+)/g, '§\u00A0$1\u2011$2').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Designsystemet-tagg. color: neutral | accent | info | success | warning | danger
  const tag = (text, color = 'neutral', outline = false) =>
    `<span class="ds-tag" data-size="sm" data-color="${color}"${outline ? ' data-variant="outline"' : ''}>${esc(text)}</span>`;
  // Velger i en ds-toggle-group: valgt knapp får aria-checked og primærvariant.
  const selectToggle = (buttons, active) => buttons.forEach((b) => {
    b.setAttribute('aria-checked', String(b === active));
    b.dataset.variant = b === active ? 'primary' : 'tertiary';
  });

  const ICON = {
    check: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7"/></svg>',
    cross: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="m4.5 4.5 7 7m0-7-7 7"/></svg>',
    dash: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4.5 8h7"/></svg>',
    spark: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M8 1.5 9.6 6.4 14.5 8 9.6 9.6 8 14.5 6.4 9.6 1.5 8 6.4 6.4z"/></svg>',
    pen: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.5 2.5 13.5 5.5 5.5 13.5H2.5V10.5z"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15m-5-5 5 5-5 5"/></svg>',
    chev: '<svg class="chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 3.5 4.5 4.5L6 12.5"/></svg>',
    play: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4 2.5v11l9-5.5z"/></svg>',
    pause: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4 2.5h3v11H4zm5 0h3v11H9z"/></svg>',
  };

  /* ---------------- Tema ---------------- */
  const root = document.documentElement;
  try {
    const saved = localStorage.getItem('hf2-theme');
    if (saved === 'dark' || saved === 'light') root.dataset.colorScheme = saved;
  } catch (e) { /* lagring ikke tilgjengelig */ }
  $('#theme-toggle').addEventListener('click', () => {
    const scheme = root.dataset.colorScheme;
    const current = scheme === 'dark' || scheme === 'light' ? scheme : (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const next = current === 'dark' ? 'light' : 'dark';
    root.dataset.colorScheme = next;
    try { localStorage.setItem('hf2-theme', next); } catch (e) { /* ignorer */ }
  });

  /* ---------------- Verktøytips ---------------- */
  const tip = $('#tip');
  let tipFor = null;
  function showTip(el, x, y) {
    tip.innerHTML = el.dataset.tip;
    tip.classList.add('on');
    tipFor = el;
    placeTip(x, y);
  }
  function placeTip(x, y) {
    const r = tip.getBoundingClientRect();
    let left = x + 14, top = y + 16;
    if (left + r.width > window.innerWidth - 8) left = x - r.width - 14;
    if (top + r.height > window.innerHeight - 8) top = y - r.height - 12;
    tip.style.left = Math.max(8, left) + 'px';
    tip.style.top = Math.max(8, top) + 'px';
  }
  function hideTip() { tip.classList.remove('on'); tipFor = null; }
  document.addEventListener('pointerover', (e) => {
    const el = e.target.closest('[data-tip]');
    if (el) showTip(el, e.clientX, e.clientY);
    else if (tipFor) hideTip();
  });
  document.addEventListener('pointermove', (e) => { if (tipFor) placeTip(e.clientX, e.clientY); });
  document.addEventListener('focusin', (e) => {
    const el = e.target.closest('[data-tip]');
    if (el) { const r = el.getBoundingClientRect(); showTip(el, r.left + r.width / 2, r.bottom); }
  });
  document.addEventListener('focusout', hideTip);
  window.addEventListener('scroll', () => { if (tipFor && tipFor.matches(':not(:focus)')) hideTip(); }, { passive: true });

  /* ---------------- Navigasjon og presentasjonsmodus ---------------- */
  const navLinks = $$('.chapters a');
  const chapterIds = navLinks.map((a) => a.getAttribute('href').slice(1));
  const progress = $('#progress');
  function onScroll() {
    const h = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = (h > 0 ? (window.scrollY / h) * 100 : 0) + '%';
    let current = null;
    for (const id of chapterIds) {
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top < window.innerHeight * 0.35) current = id;
    }
    navLinks.forEach((a) => a.setAttribute('aria-current', String(a.getAttribute('href') === '#' + current)));
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const slides = $$('[data-slide]');
  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target;
    // Piltastene hører til kontrollen som har fokus: felt, valggrupper og kartet.
    if (t.closest('input, select, textarea, [contenteditable="true"], [role="radiogroup"], .map')) return;
    let dir = 0;
    if (e.key === 'ArrowRight' || e.key === 'j') dir = 1;
    if (e.key === 'ArrowLeft' || e.key === 'k') dir = -1;
    if (!dir) return;
    e.preventDefault();
    const offset = 80;
    const tops = slides.map((s) => s.getBoundingClientRect().top - offset);
    let idx;
    if (dir > 0) idx = tops.findIndex((top) => top > 4);
    else { idx = -1; tops.forEach((top, i) => { if (top < -4) idx = i; }); }
    if (idx < 0) idx = dir > 0 ? slides.length - 1 : 0;
    slides[idx].scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  });

  // Valggrupper: ett tabbstopp, piltaster flytter og velger.
  $$('[role="radiogroup"]').forEach((group) => {
    const radios = $$('[role="radio"]', group);
    const sync = () => radios.forEach((r) => { r.tabIndex = r.getAttribute('aria-checked') === 'true' ? 0 : -1; });
    group.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const next = radios[(radios.indexOf(document.activeElement) + step + radios.length) % radios.length];
      next.click();
      next.focus();
    });
    group.addEventListener('click', () => setTimeout(sync));
    sync();
  });

  /* ---------------- 1. Frist mot faktisk ---------------- */
  (function deadlines() {
    const MAX = 104;
    const NTNU = 'NTNU Samfunnsforskning 2025, vedtak i 2023';
    const KS = 'KS 27.06.2025, snitt for 2024';
    const rows = [
      { head: 'Hele saken, fra komplett søknad til vedtak' },
      { etat: 'Alle saker, median', kind: 'Halvparten går raskere', frist: 22, lo: 24, src: NTNU },
      { etat: 'Endring av lokalitet', kind: 'Snitt', frist: 22, lo: 27, src: NTNU },
      { etat: 'Alle saker i Nordland', kind: 'Snitt, median 34 uker', frist: 22, lo: 46, src: NTNU },
      { etat: 'Ny lokalitet', kind: 'Snitt, også klagesaker og dispensasjoner', frist: 22, lo: 79, src: NTNU },
      { head: 'Etatenes del av saken' },
      { etat: 'Mattilsynet', kind: 'Standard saksgang, snitt', frist: 4, lo: 19, src: KS },
      { etat: 'Statsforvalterne', kind: 'Standard saksgang, snitt', frist: 4, lo: 29, src: KS },
      { etat: 'Mattilsynet', kind: 'Spesielle omstendigheter, snitt', lo: 41, src: KS, note: 'fristen gjelder ikke direkte' },
      { etat: 'Statsforvalterne', kind: 'Spesielle omstendigheter, snitt', lo: 57, src: KS, note: 'fristen gjelder ikke direkte' },
      { etat: 'Klage i Mattilsynet', kind: 'Møre og Romsdal, verste erfaring', frist: 12, lo: 104, upto: true, label: 'opptil 2 år', src: 'KS 27.06.2025' },
    ];
    const pct = (w) => (w / MAX) * 100;
    const chart = $('#deadline-chart');
    let html = '';
    const data = [];
    for (const r of rows) {
      if (r.head) { html += `<h4 class="dl-head">${esc(r.head)}</h4>`; continue; }
      data.push(r);
      const valTxt = r.label || `${r.lo} uker`;
      const ratio = r.note || `frist ${r.frist} uker`;
      r.tipHtml = `<b>${esc(r.etat)}</b><br>${esc(r.kind)}<br>${r.frist ? `Frist: ${r.frist} uker` : 'Fristen gjelder ikke direkte'}<br>Faktisk: ${esc(valTxt)}<br><span class="muted">Kilde: ${esc(r.src)}</span>`;
      let bars = '';
      if (r.frist) {
        bars += `<div class="dl-bar within" style="left:0;width:${pct(r.frist)}%"></div>`;
        bars += `<div class="dl-bar${r.upto ? ' fade' : ''}" style="left:${pct(r.frist)}%;width:${pct(r.lo - r.frist)}%"></div>`;
        bars += `<div class="dl-frist" style="left:${pct(r.frist)}%"></div>`;
      } else {
        bars += `<div class="dl-bar range" style="left:0;width:${pct(r.lo)}%"></div>`;
      }
      const inside = pct(r.lo) > (chart.clientWidth < 700 ? 60 : 80);
      const valStyle = inside
        ? `right:${100 - pct(r.lo)}%;padding:0 .45rem;margin-right:.35rem;background:var(--surface);border-radius:3px`
        : `left:${pct(r.lo)}%`;
      let grid = '<div class="dl-grid" aria-hidden="true">';
      for (let w = 26; w < MAX; w += 26) grid += `<i class="${w % 52 ? 'minor' : ''}" style="left:${pct(w)}%"></i>`;
      grid += '</div>';
      html += `<div class="dl-row">
        <div class="dl-label"><b>${esc(r.etat)}</b><span>${esc(r.kind)}</span></div>
        <div class="dl-track" tabindex="0" role="img" data-tip="" aria-label="${esc(r.etat)}, ${esc(r.kind)}: ${esc(valTxt)}, ${esc(ratio)}">
          ${grid}${bars}
          <div class="dl-val" style="${valStyle}"><b>${esc(valTxt)}</b>${r.frist ? `<span>${esc(ratio)}</span>` : ''}</div>
        </div>
      </div>`;
    }
    html += `<div class="dl-axis" aria-hidden="true">${[[0, '0'], [26, '½ år'], [52, '1 år'], [78, '1½ år'], [104, '2 år']].map(([w, l]) => `<span style="left:${pct(w)}%">${l}</span>`).join('')}</div>`;
    chart.innerHTML = html;
    $$('.dl-track', chart).forEach((el, i) => { el.dataset.tip = data[i].tipHtml; });
  })();

  /* ---------------- 1b. Samme sak, to systemer ---------------- */
  (function timeline() {
    const D1 = 1 / 7;
    // Regneeksempel: snittid per etat i 2024 lagt inn i saksgangen i tidsfristforskriften § 4.
    // Etatenes frist løper fra de har fått høringsmerknadene, og de arbeider parallelt.
    const TODAY = [
      { label: 'Fylkes\u00ADkommunen', sub: 'Sender ut, fatter vedtak', bars: [{ s: 0, e: 2, cls: 'neutral' }, { s: 43, e: 47, cls: 'neutral' }] },
      { label: 'Kommunen', sub: 'Ettersyn og uttalelse', bars: [{ s: 2, e: 14, cls: 'neutral', txt: '12 uker, fristen' }] },
      { label: 'Kystverket', sub: 'Vedtak, om lag 4 uker', bars: [{ s: 14, e: 18, cls: 'neutral' }], frist: 18 },
      { label: 'Fiskeri\u00ADdirektoratet', sub: 'Uttalelse, om lag 4 uker', bars: [{ s: 14, e: 18, cls: 'neutral' }], frist: 18 },
      { label: 'Mattilsynet', sub: 'Vedtak, snitt 19 uker', bars: [{ s: 14, e: 18, cls: 'neutral' }, { s: 18, e: 33, cls: 'late', txt: '15 uker over fristen' }], frist: 18 },
      { label: 'Stats\u00ADforvalteren', sub: 'Miljø, snitt 29 uker', bars: [{ s: 14, e: 18, cls: 'neutral' }, { s: 18, e: 43, cls: 'late', txt: '25 uker over fristen' }], frist: 18 },
    ];
    const etat = (label, sub) => ({ label, sub, bars: [{ s: D1, e: 4, cls: 'prep', txt: 'forbereder' }, { s: 4, e: 6, cls: 'ok', txt: '10 virkedager' }] });
    const NEW = [
      { label: 'Søker', sub: 'Søknad validert', ms: [0] },
      { label: 'Publikum', sub: 'Offentlig ettersyn', bars: [{ s: D1, e: 4, cls: 'neutral', txt: '4 uker' }] },
      etat('Kommunen', 'Uttalelse'),
      etat('Fiskeri\u00ADdirektoratet', 'Uttalelse'),
      etat('Mattilsynet', 'Vedtak'),
      etat('Kystverket', 'Vedtak'),
      etat('Stats\u00ADforvalteren', 'Miljøvurdering'),
      { label: 'Fylkes\u00ADkommunen', sub: 'Sporvalg, avklaring, vedtak', ms: [D1], bars: [{ s: 6, e: 8, cls: 'ok', txt: 'vedtak' }] },
      { label: 'Klage', sub: 'Tre ukers klagefrist', bars: [{ s: 8, e: 11, cls: 'dashed', txt: 'klagefrist' }] },
    ];
    const MARKS = {
      today: [{ x: 22, label: 'Forskriftens ramme: 22 uker', dash: true }],
      new: [{ x: 8, label: 'Vedtak uke 8', dash: true }],
    };

    let D = 56;
    let week = 12;
    const input = $('#tl-week');
    const readout = $('#tl-readout');
    const panels = { today: $('#tl-today'), new: $('#tl-new') };

    const xp = (w) => Math.min(Math.max(w / D, 0), 1);
    function build(sys, rows) {
      const p = panels[sys];
      const body = $('.g-body', p);
      body.style.paddingTop = '1.4rem';
      let html = '';
      for (const r of rows) {
        let inner = '';
        for (const b of r.bars || []) {
          inner += `<div class="g-bar ${b.cls}" data-s="${b.s}" data-e="${b.e}" data-txt="${b.txt || ''}"></div>`;
        }
        for (const t of r.ms || []) inner += `<div class="g-ms" data-t="${t}"></div>`;
        if (r.frist) inner += `<div class="g-mark" data-x="${r.frist}" data-tip="" title=""></div>`;
        html += `<div class="g-row"><div class="g-label">${esc(r.label)}<small>${esc(r.sub || '')}</small></div><div class="g-track">${inner}</div></div>`;
      }
      for (const m of MARKS[sys]) {
        html += `<div class="g-mark ${m.dash ? 'dash' : ''} overlay" data-x="${m.x}" style="top:1.1rem;bottom:0"></div><div class="g-anno" data-x="${m.x}">${esc(m.label)}</div>`;
      }
      html += '<div class="g-playhead"></div>';
      body.innerHTML = html;
      $$('.g-mark[data-tip]', body).forEach((el) => { el.dataset.tip = `<b>Frist</b><br>Fire uker etter at etaten fikk høringsmerknadene (uke ${el.dataset.x})`; });
    }
    build('today', TODAY);
    build('new', NEW);

    function layout() {
      for (const sys of ['today', 'new']) {
        const p = panels[sys];
        $$('.g-bar', p).forEach((el) => {
          const s = +el.dataset.s, e = +el.dataset.e;
          const l = xp(s) * 100, w = (xp(e) - xp(s)) * 100;
          el.style.left = l + '%';
          el.style.width = Math.max(w, 0) + '%';
          el.textContent = (e - s) / D > 0.13 ? el.dataset.txt : '';
          el.hidden = s >= D;
        });
        $$('.g-ms', p).forEach((el) => { el.style.left = `max(.5rem, ${xp(+el.dataset.t) * 100}%)`; });
        $$('.g-track .g-mark', p).forEach((el) => { el.style.left = xp(+el.dataset.x) * 100 + '%'; el.hidden = +el.dataset.x > D; });
        $$('.g-mark.overlay, .g-anno', p).forEach((el) => {
          const x = +el.dataset.x;
          el.hidden = x > D;
          el.style.left = `calc(var(--lw) + (100% - var(--lw)) * ${xp(x)})`;
        });
        const ticks = $('.g-axis .ticks', p);
        const narrow = $('.g-track', p).clientWidth < 420;
        const step = D > 20 ? (narrow ? 16 : 8) : (narrow ? 2 : 1);
        let t = '';
        for (let w = 0; w <= D - step * 0.75; w += step) t += `<span style="left:${xp(w) * 100}%">${w}</span>`;
        t += `<span style="left:100%;transform:translateX(-100%)">${D} uker</span>`;
        ticks.innerHTML = t;
      }
    }

    function whoToday(w) {
      if (w < 14) return 'kommunen';
      if (w < 33) return 'Mattilsynet og Statsforvalteren';
      if (w < 43) return 'Statsforvalteren';
      if (w < 47) return 'fylkeskommunen';
      return null;
    }
    function statusToday(w) {
      if (w < 2) return 'Fylkeskommunen sender søknaden til kommunen og etatene.';
      if (w < 14) return 'Saken er på offentlig ettersyn og til uttalelse i kommunen. Etatene har søknaden, men fristen deres begynner først når de får høringsmerknadene.';
      if (w < 18) return 'Høringsmerknadene er sendt ut. Alle fire etater har fire uker på seg.';
      if (w < 33) return `Fristen gikk ut i uke 18. Mattilsynet og Statsforvalteren har ikke svart.${w >= 22 ? ' Forskriftens ramme for hele saken, 22 uker, er passert.' : ''}`;
      if (w < 43) return 'Mattilsynet har svart. Alt annet er klart, og saken venter på Statsforvalteren.';
      if (w < 47) return 'Fylkeskommunen har fått det siste svaret og skriver vedtak.';
      return 'Vedtak i uke 47. Snittet for nye lokaliteter var enda høyere, 79 uker i 2023, fordi noen saker tar svært lang tid.';
    }
    function statusNew(w) {
      if (w < D1) return 'Søknaden er sendt, og kravene som kan sjekkes maskinelt, er sjekket.';
      if (w < 4) return 'Offentlig ettersyn. Etatene har saken og forbereder seg, men konkluderer ikke før høringen er ferdig.';
      if (w < 6) return 'Høringen er ferdig. Kommunen og fire etater konkluderer samtidig, med innspillene foran seg.';
      if (w < 8) return 'Fylkeskommunen avklarer motstrid mellom etatene, svarer på innspill og skriver vedtaket.';
      if (w < 11) return 'Vedtak fattet i uke 8. Klagefristen løper til uke 11.';
      const who = whoToday(w);
      return `Klagefristen er ute. ${who ? `I dagens system ligger den samme saken fortsatt hos ${who}.` : 'Dagens system har også fattet vedtak nå, 39 uker senere.'}`;
    }

    function setWeek(w) {
      week = Math.min(Math.max(w, 0), D);
      input.value = week;
      readout.textContent = week < 1 ? `Dag ${Math.round(week * 7)}` : `Uke ${Math.floor(week)}`;
      for (const sys of ['today', 'new']) {
        const p = panels[sys];
        p.style.setProperty('--p', xp(week));
        $$('.g-bar', p).forEach((el) => {
          const s = +el.dataset.s, e = +el.dataset.e;
          el.classList.toggle('future', s > week);
          el.classList.toggle('active', s <= week && week < e);
        });
        $$('.g-ms', p).forEach((el) => el.classList.toggle('future', +el.dataset.t > week));
      }
      // Skriv bare når teksten endres, så skjermlesere ikke får samme melding for hvert bilde.
      for (const [sys, txt] of [['today', statusToday(week)], ['new', statusNew(week)]]) {
        const el = $('.tl-status .txt', panels[sys]);
        if (el.textContent !== txt) el.textContent = txt;
      }
    }

    let raf = null, last = 0;
    const playBtn = $('#tl-play');
    function setPlayUi(on) {
      playBtn.innerHTML = (on ? ICON.pause : ICON.play) + `<span>${on ? 'Pause' : 'Spill av'}</span>`;
    }
    function stop() { if (raf) cancelAnimationFrame(raf); raf = null; setPlayUi(false); }
    function tick(ts) {
      if (!last) last = ts;
      const dt = Math.min((ts - last) / 1000, 0.1);
      last = ts;
      const speed = D > 20 ? 7 : 1.4; // uker per sekund
      setWeek(week + dt * speed);
      if (week >= D) { stop(); return; }
      raf = requestAnimationFrame(tick);
    }
    playBtn.addEventListener('click', () => {
      if (raf) { stop(); return; }
      if (week >= D - 0.01) setWeek(0);
      last = 0;
      setPlayUi(true);
      raf = requestAnimationFrame(tick);
    });
    input.addEventListener('input', () => { stop(); setWeek(+input.value); });
    $$('#timeline [data-zoom]').forEach((btn) => btn.addEventListener('click', () => {
      selectToggle($$('#timeline [data-zoom]'), btn);
      D = +btn.dataset.zoom;
      input.max = D;
      layout();
      setWeek(Math.min(week, D));
    }));
    layout();
    setWeek(week);
    let rz;
    window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(layout, 150); });
  })();

  /* ---------------- 2. Sakene ---------------- */
  (function cases() {
    const MAXY = 9;
    const CASES = [
      {
        id: 'watermoon', name: 'Watermoon', sub: 'Lukkede enheter, Hardangerfjorden',
        bar: { lo: 3.3, hold: [0.35, 2.92] }, todayTxt: '3,3 år, herav 2,5 år på vent',
        newTxt: 'kjent grense før søknaden ble skrevet',
        title: 'Watermoon: 2,5 år på vent til fjordens tåleevne var utredet',
        story: [
          'Eide Fjordbruk søkte om å utvide Brandaskuta fra 2 340 til 5 940 tonn MTB med fire lukkede enheter i tillegg til de åpne merdene. Våren 2023 satte Statsforvalteren alle nye søknader i fjorden på vent.',
          'Avslaget er grundig begrunnet: oksygenet i bunnvannet faller og nærmer seg grensen for god tilstand, sinkverdiene er nær grenseverdien, og tre søknader i samme vannforekomst ville gitt 9 540 tonn mer MTB. Saken er et argument for å ha kunnskapen klar, ikke for at svaret burde vært ja.',
        ],
        events: [
          { d: 'Desember 2022', t: 'Søknad om utvidelse fra 2 340 til 5 940 tonn MTB.' },
          { d: 'Våren 2023', t: 'Alle nye søknader i Hardangerfjorden settes på vent til Havforskningsinstituttet (HI) har levert nytt kunnskapsgrunnlag.', bad: true },
          { d: 'November 2025', t: 'HI leverer rapporten «Hardangerfjorden under press».' },
          { d: 'Mars 2026', t: 'Avslag. Statsforvalteren peker også på at det finnes svært lite erfaringsdata om rensegraden i slike anlegg.', end: true },
        ],
        newSys: 'Tilstand og ledig kapasitet er oppdatert og åpent før søknaden skrives. Søkeren ser at det ikke er plass til 3 600 tonn, og kan i stedet søke om å bytte ut åpne merder.',
        src: 'Statsforvalteren i Vestland, vedtak 26.03.2026',
      },
      {
        id: 'lysefjorden', name: 'Lysefjorden', sub: 'To lukkede anlegg, Rogaland',
        bar: { lo: 4.95 }, todayTxt: 'nesten 5 år til et nei',
        newTxt: 'mangler oppdaget på dag 0',
        title: 'Lysefjorden: nesten fem år før svaret kom',
        story: [
          'Grieg Seafood søkte om to nye lokaliteter, Mulen og Krossnes, med lukket eller delvis lukket teknologi. Statsforvalteren fikk søknadene i november 2021 og avslo dem i oktober 2026.',
          'Begrunnelsen er fjordens tilstand: grunne terskler, lite oksygen i dypet og en vannforekomst som er i ferd med å bli dårligere. Statsforvalteren skriver selv at saksbehandlingen tok lang tid, blant annet fordi opplysninger måtte hentes inn.',
        ],
        events: [
          { d: 'November 2021', t: 'Statsforvalteren mottar søknadene fra fylkeskommunen.' },
          { d: 'Juni 2022', t: 'Søkeren sender modellering av utslippene, etter spørsmål i mars.' },
          { d: 'Oktober 2022', t: 'Mattilsynet gir tilsagn om godkjenning av Mulen, med forbehold.' },
          { d: 'Mars 2025', t: 'Statsforvalteren opplyser at saken er stilt i bero fordi forundersøkelser og vurdering av biologisk mangfold mangler.', bad: true },
          { d: 'September 2025', t: 'Varsel om avslag, tre måneder etter at dokumentasjonen kom.' },
          { d: 'Oktober 2026', t: 'Avslag etter vannforskriften. «Dette er ikke et nei til lukket oppdrett», sier Statsforvalteren til iLaks.', end: true },
        ],
        newSys: 'Kravene til forundersøkelser sjekkes før innsending, og tilstanden i fjorden er synlig for søkeren. Et nei på åtte uker er bedre for alle enn et nei etter fem år.',
        src: 'Statsforvalteren i Rogaland, vedtak 23.10.2026; iLaks 30.10.2026',
      },
      {
        id: 'nordland', name: 'Nordland', sub: 'Lokalitetssøknader',
        bar: { lo: 46 / 52 }, todayTxt: 'snitt 46 uker, enkelte over 100',
        newBar: [8 / 52, 10 / 52], newTxt: '8–10 uker i spor B',
        title: 'Nordland: samme regelverk, mer enn dobbelt så lang tid som i Vestland',
        story: [
          'I 2023 tok lokalitetssaker 46 uker i snitt i Nordland. Medianen var 34 uker, mot 16 i Vestland. SinkabergHansen fortalte i 2024 om flere saker på godt over 100 uker, noen på 150.',
          'Sakene kan være ulike, så forskjellen måler ikke bare effektivitet. Men uten åpne tall per embete går det ikke an å skille ulik praksis fra ulike saker.',
        ],
        mini: {
          title: 'Median behandlingstid i 2023, uker', max: 50, unit: '',
          note: 'NTNU Samfunnsforskning, 2025',
          rows: [['Vestland', 16], ['Troms og Finnmark', 20], ['Rogaland', 23], ['Trøndelag', 30], ['Nordland', 34, true], ['Møre og Romsdal', 46]],
        },
        events: [],
        newSys: 'Tid per etat og embete publiseres løpende. Når køen vokser ett sted, flyttes saker til et embete med ledig kapasitet.',
        src: 'NTNU Samfunnsforskning 2025, vedlegg 7; iLaks 03.05.2024. Rogaland (21) og Møre og Romsdal (14) hadde få saker.',
      },
      {
        id: 'blar', name: 'Blár', sub: 'Utviklingstillatelser, klagesak',
        bar: { lo: 8 }, todayTxt: 'om lag 8 år',
        newTxt: 'egen frist for departementet',
        title: 'Blár: ett år til vedtak, sju år med klage og omgjøring',
        story: [
          'Roxel Aqua, i dag Blár, søkte i november 2017 om 14 utviklingstillatelser. Fiskeridirektoratet svarte på ett år. Resten av tiden gikk til klage, omgjøring og ny behandling.',
          'Særtillatelser er ikke omfattet av tidsfristforskriften. Saken viser derfor et annet hull enn lokalitetssakene: når departementet er klageinstans, finnes det ingen frist.',
          'Blár er ikke alene. Av 104 søknader om utviklingstillatelser i 2015–2017 ble 70 avslått og påklaget, og i 2023 var fortsatt ikke alle klagene avgjort.',
        ],
        events: [
          { d: 'November 2017', t: 'Søknad om 14 utviklingstillatelser.' },
          { d: 'November 2018', t: 'Fiskeridirektoratet avslår. Selskapet klager i januar 2019.' },
          { d: 'Mars 2021', t: 'Nærings- og fiskeridepartementet opphever avslaget, vel to år etter klagen.', bad: true },
          { d: 'November 2022', t: 'Departementet omgjør sitt eget vedtak, delvis etter kritikk fra Sivilombudet i en annen sak.', bad: true },
          { d: 'Mai 2024', t: 'Sivilombudet mener departementet ikke hadde grunnlag for omgjøringen. Departementet oversitter deretter svarfrister.', bad: true },
          { d: 'November 2025', t: 'Blár får 9,3 av 14 omsøkte tillatelser.', end: true },
        ],
        newSys: 'Klageinstansen får hele sakmappen med en gang og en frist som også gjelder departementet.',
        src: 'Sivilombudet, sak 2022/6056; Stortinget, Dokument 15:544 (2024–2025); iLaks 02.12.2025; NOU 2023:23, kap. 15.4.5',
      },
      {
        id: 'p15', name: 'Akvakulturloven § 15', sub: 'Plan og lokalitet samtidig',
        todayTxt: 'plan først, så lokalitet',
        newTxt: 'samtidig når kommunen samtykker',
        title: 'Akvakulturloven § 15: adgangen finnes, men brukes ikke alltid',
        story: [
          'Kommunen kan samtykke til at en lokalitetssøknad behandles mens dispensasjon eller planendring pågår. Advokatene Lars S. Alsaker og Halfdan Mellbye skrev i et debattinnlegg i 2021 at flere fylkeskommuner likevel venter til planspørsmålet er avklart.',
          'Vi har ikke funnet tall på hvor vanlig dette er. Det bør være noe av det første en åpen statistikk viser.',
        ],
        schematic: true,
        events: [],
        newSys: 'Samtidig behandling er hovedregelen når kommunen samtykker. Å vente krever begrunnelse.',
        src: 'iLaks 22.10.2021 (debattinnlegg)',
      },
    ];

    const list = $('#case-list');
    const detail = $('#case-detail');
    const pct = (y) => (y / MAXY) * 100;

    list.innerHTML = CASES.map((c) => {
      let t = '';
      if (c.bar) {
        const b = c.bar;
        if (b.hold) {
          t += `<i class="t" style="left:0;width:${pct(b.hold[0])}%"></i><i class="t hold" style="left:${pct(b.hold[0])}%;width:${pct(b.hold[1] - b.hold[0])}%"></i><i class="t" style="left:${pct(b.hold[1])}%;width:${pct(b.lo - b.hold[1])}%"></i>`;
        } else {
          t += `<i class="t${b.open ? ' open' : ''}" style="left:0;width:${pct(b.lo)}%"></i>`;
          if (b.hi) t += `<i class="t range" style="left:${pct(b.lo)}%;width:${pct(b.hi - b.lo)}%"></i>`;
        }
        const end = b.hi || b.lo;
        t += pct(end) > 70
          ? `<em style="right:${100 - pct(end)}%;padding:0 .35rem;background:var(--surface);border-radius:3px;top:-.1rem;line-height:1rem">${esc(c.todayTxt)}</em>`
          : `<em style="left:${pct(end)}%">${esc(c.todayTxt)}</em>`;
      } else {
        t += `<em style="left:0;padding-left:0">${esc(c.todayTxt)}</em>`;
      }
      let n = '';
      if (c.newBar) n = `<i class="n" style="left:0;width:${pct(c.newBar[1])}%"></i><em class="newtxt" style="left:${pct(c.newBar[1])}%">${esc(c.newTxt)}</em>`;
      else n = `<em class="newtxt" style="left:0;padding-left:0">${esc(c.newTxt)}</em>`;
      return `<button type="button" class="case-btn" data-id="${c.id}" aria-pressed="false">
        <span class="nm">${esc(c.name)}<small>${esc(c.sub)}</small></span>
        <span class="case-bars"><span class="cb">${t}</span><span class="cb">${n}</span></span>
      </button>`;
    }).join('');

    $('#case-ticks').innerHTML = [0, 2, 4, 6, 8].map((y) => `<span style="left:${pct(y)}%">${y ? y + ' år' : '0'}</span>`).join('');

    function show(id) {
      const c = CASES.find((x) => x.id === id);
      $$('.case-btn', list).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === id)));
      let html = `<p class="eyebrow">Sak</p><h3>${esc(c.title)}</h3>`;
      html += c.story.map((s) => `<p class="story">${esc(s)}</p>`).join('');
      if (c.mini) {
        html += `<div class="mini-bars" role="table" aria-label="${esc(c.mini.title)}"><p class="small" style="grid-template-columns:none;display:block">${esc(c.mini.title)} (${esc(c.mini.note)})</p>`;
        html += c.mini.rows.map(([n, v, hl]) => `<div role="row"><span role="cell">${esc(n)}</span><span class="b" role="cell"><i class="${hl ? 'hl' : ''}" style="width:${(v / c.mini.max) * 100}%"></i></span><span class="v" role="cell">${v}${c.mini.unit}</span></div>`).join('');
        html += '</div>';
      }
      if (c.schematic) {
        html += `<div class="mini-bars" aria-label="Sekvens mot parallell">
          <p class="small" style="display:block">Skjematisk, uten tidsskala</p>
          <div><span>I dag: plan</span><span class="b"><i style="width:50%"></i></span><span></span></div>
          <div><span>I dag: lokalitet</span><span class="b"><i class="hl" style="left:50%;width:50%"></i></span><span></span></div>
          <div><span>Nytt: plan</span><span class="b"><i style="width:50%;background:var(--new)"></i></span><span></span></div>
          <div><span>Nytt: lokalitet</span><span class="b"><i style="width:50%;background:var(--new)"></i></span><span></span></div>
        </div>`;
      }
      if (c.events.length) {
        html += '<ol class="events">' + c.events.map((e) => `<li class="${e.bad ? 'bad' : ''}${e.end ? ' end' : ''}"><time>${esc(e.d)}</time>${esc(e.t)}</li>`).join('') + '</ol>';
      }
      html += `<div class="ds-alert newbox" data-color="info" data-size="sm"><p><strong>I nytt system:</strong> ${esc(c.newSys)}</p></div>`;
      html += `<p class="small" style="margin-top:1rem">Kilde: ${esc(c.src)}</p>`;
      detail.innerHTML = html;
    }
    list.addEventListener('click', (e) => {
      const b = e.target.closest('.case-btn');
      if (b) show(b.dataset.id);
    });
    show('watermoon');
  })();

  /* ---------------- 3. Årsaker og prinsipper ---------------- */
  (function causes() {
    const ROWS = [
      ['Frister uten konsekvens', 'Etter tidsfristforskriften § 7 har brutte frister ingen betydning for vedtaket og gir ingen rett til erstatning. Klager på etatenes vedtak har tolv ukers frist. Klager til departementet har ingen tallfestet frist.',
        'Frister som merkes', 'Søkeren ser hvor saken ligger. Brudd publiseres, reduserer gebyret og utløser at saken flyttes.'],
      ['For få folk på de tyngste sakene', 'KS og NTNU peker på manglende kapasitet og kompetanse i Mattilsynet og hos statsforvalterne som en del av årsaken. Det løses ikke av en plattform alene.',
        'Kapasitet der køen er', 'Saker fordeles mellom embeter, og tiden som spares på innhenting, brukes på de vanskelige sakene. Behovet for flere folk måles og sies høyt.'],
      ['Kunnskap samles inn sak for sak', 'Manglende eller usikker kunnskap er omtalt i 125 av 139 avslag fra 2020 til 2024. Når kunnskapen mangler, kan alle saker i en fjord stoppe.',
        'Kunnskap på forhånd', 'Tilstand, tåleevne og sårbar natur holdes oppdatert og åpent, med avklarte grenser for hva som er akseptabelt.'],
      ['Etatenes klokke starter sent', 'Etatene får søknaden tidlig, men fristen deres løper først når kommunen er ferdig med høring og uttalelse. Det kan ta tolv uker.',
        'Forberedelse fra dag 1', 'Alle ser det samme fra første dag og konkluderer samtidig når høringen er ferdig.'],
      ['Søknader som ikke er komplette', 'Fristen løper fra komplett søknad. Behov for tilleggsdokumentasjon underveis er en av årsakene NTNU trekker fram når saker drar ut.',
        'Komplett før start', 'Opplysninger det offentlige allerede har, hentes automatisk. Krav som kan sjekkes maskinelt, sjekkes før innsending.'],
      ['Krav etter teknologi, ikke etter utslipp', 'Åpne merder følger som hovedregel standardkrav i forskrift. Lukkede anlegg med vanninntak og avløp trenger egen tillatelse, også når de erstatter åpne merder.',
        'Krav etter dokumentert utslipp', 'En felles standard for å måle rensegrad gir samme krav for samme utslipp. Endringer som reduserer belastningen, får en rask vei.'],
      ['Ingen styrer helheten', 'Fylkeskommunen koordinerer, men har ingen myndighet over etatene og ingen virkemidler når fristen brytes.',
        'Én ansvarlig', 'En utpekt sakseier kan kalle inn til avklaring og flytte saken videre når den står.'],
    ];
    $('#causes').innerHTML = ROWS.map(([c, cp, f, fp], i) => `<div class="cause">
      <span class="i">${String(i + 1).padStart(2, '0')}</span>
      <div><h4>${esc(c)}</h4><p>${esc(cp)}</p></div>
      <span class="arrow">${ICON.arrow}</span>
      <div class="fix"><h4>${esc(f)}</h4><p>${esc(fp)}</p></div>
    </div>`).join('');
  })();

  /* ---------------- Felles modell for resipientregnskapet (eksempeldata) ----------------
     coef: utslipp per tonn MTB (tonn/år), illustrativt nivå.
     part: andelen av utslippet som er partikler og derfor kan samles opp som slam.
     Nitrogen og fosfor er regnet fra Wang mfl. 2012 (17 av 62 og 44 av 70 prosent av fôrets innhold).
     Organisk stoff er forenklet til bare partikler.
     o2: oksygen i bunnvannet (ml/l). 3,5 er grensen mellom god og moderat tilstand. */
  const STOFF = [
    { k: 'N', name: 'Nitrogen', coef: 0.04, part: 0.27 },
    { k: 'P', name: 'Fosfor', coef: 0.006, part: 0.63 },
    { k: 'O', name: 'Organisk stoff', coef: 0.2, part: 1 },
  ];
  const O2_MIN = 3.5;
  const O2_WATCH = 4;
  const MARGIN = 80; // prosent av kapasiteten; over dette kreves særskilt vurdering
  const BODIES = [
    { id: 'ytre', name: 'Ytre kyst', type: 'Åpen kyst', cap: { N: 900, P: 120, O: 4000 }, load: { N: 380, P: 44, O: 1500 }, site: 3900, o2: 5.8, trend: 'stabilt', queue: 0 },
    { id: 'ytrefj', name: 'Ytre fjord', type: 'Fjord, god vannutskiftning', cap: { N: 520, P: 70, O: 2400 }, load: { N: 300, P: 41, O: 1500 }, site: 2340, o2: 5.2, trend: 'stabilt', queue: 3120 },
    { id: 'midt', name: 'Midtfjorden', type: 'Fjord', cap: { N: 400, P: 52, O: 1800 }, load: { N: 290, P: 38, O: 1250 }, site: 3120, o2: 4.7, trend: 'stabilt', queue: 2340 },
    { id: 'nord', name: 'Nordarmen', type: 'Sidearm', cap: { N: 180, P: 24, O: 800 }, load: { N: 120, P: 15, O: 500 }, site: 1560, o2: 3.8, trend: 'fallende', queue: 780 },
    { id: 'indre', name: 'Indre fjord', type: 'Smal fjordarm', cap: { N: 220, P: 30, O: 900 }, load: { N: 205, P: 29, O: 880 }, site: 2340, o2: 3.6, trend: 'fallende', queue: 1560 },
    { id: 'pollen', name: 'Sørpollen', type: 'Terskelfjord, svak utskiftning', cap: { N: 60, P: 8, O: 250 }, load: { N: 66, P: 8.5, O: 270 }, site: 1170, o2: 2.9, trend: 'fallende', queue: 0 },
  ];
  // rens: andel av partiklene som samles opp (0–100). Løste næringsstoffer går ut uansett.
  const kept = (s, rens) => 1 - (rens / 100) * s.part;
  function applyAction(body, act, mtb, rens, withQueue = false) {
    const out = {};
    for (const s of STOFF) {
      let add = 0;
      if (act === 'open') add = mtb * s.coef;
      else if (act === 'closed') add = mtb * s.coef * kept(s, rens);
      else if (act === 'swap') add = -body.site * s.coef * (1 - kept(s, rens));
      const queue = withQueue ? body.queue * s.coef : 0;
      const before = body.load[s.k] + queue;
      const after = before + add;
      out[s.k] = { add, queue, after, pct: (after / body.cap[s.k]) * 100, beforePct: (before / body.cap[s.k]) * 100, basePct: (body.load[s.k] / body.cap[s.k]) * 100 };
    }
    out.max = Math.max(...STOFF.map((s) => out[s.k].pct));
    return out;
  }
  function maxMtb(body, closed, rens, withQueue = false) {
    if (body.o2 < O2_MIN) return 0;
    let m = Infinity;
    for (const s of STOFF) {
      const room = body.cap[s.k] - body.load[s.k] - (withQueue ? body.queue * s.coef : 0);
      m = Math.min(m, room / (s.coef * (closed ? kept(s, rens) : 1)));
    }
    return Math.max(0, Math.floor(m / 390) * 390);
  }

  /* ---------------- 4a. Søkerens side ---------------- */
  (function application() {
    const body = BODIES.find((b) => b.id === 'midt');
    const f = {
      type: $('#f-type'), mtb: $('#f-mtb'), tech: $('#f-tech'),
      strom: $('#a-strom'), bunn: $('#a-bunn'), fort: $('#a-fort'), rens: $('#a-rens'),
    };
    const rulesEl = $('#rules');
    const submit = $('#app-submit');
    const badge = $('#track-badge');
    const statusBox = $('#app-status');
    const stepper = $('#stepper');
    let submitted = false, step = 0, prevType = f.type.value;

    function state() {
      const type = f.type.value;
      if (type === 'bytte') { f.mtb.value = 0; f.tech.value = 'closed'; }
      else if (prevType === 'bytte') { f.mtb.value = 1560; f.tech.value = 'open'; }
      prevType = type;
      if (!submitted) {
        f.mtb.disabled = type === 'bytte';
        f.tech.disabled = type === 'bytte';
      }
      const mtb = Math.max(0, +f.mtb.value || 0);
      const tech = f.tech.value;
      const act = type === 'bytte' ? 'swap' : tech === 'closed' ? 'closed' : 'open';
      const res = applyAction(body, act, mtb, 60);
      const within = STOFF.every((s) => res[s.k].after <= body.cap[s.k] + 1e-9);
      const tight = within && res.max > MARGIN && act !== 'swap';
      const worst = STOFF.reduce((a, s) => (res[s.k].pct > res[a.k].pct ? s : a), STOFF[0]);
      const rules = [
        { ok: true, t: 'Lokaliteten ligger i område avsatt til akvakultur', s: 'Kystsoneplan, hentet automatisk' },
        { ok: body.o2 >= O2_MIN, t: 'Vannforekomsten har minst god tilstand', s: `Oksygen i bunnvannet ${nf1.format(body.o2)} ml/l, grense ${nf1.format(O2_MIN)}` },
        {
          ok: within,
          t: type === 'bytte' ? 'Utslippet av alle stoffer går ned' : 'Søkt MTB får plass innenfor kapasiteten',
          s: `Midtfjorden: ${fmt(res[worst.k].pct)} % av kapasiteten for ${worst.name.toLowerCase()} brukt etter tiltaket${tech === 'closed' ? ', med 60 % av slammet samlet opp' : ''}`,
        },
        { ok: f.strom.checked, na: type === 'bytte', t: 'Strømmåling er vedlagt', s: 'Akvakulturforskriften' },
        { ok: f.bunn.checked, na: type === 'bytte', t: 'Bunnundersøkelse er vedlagt', s: 'NS 9410' },
        { ok: f.fort.checked, t: 'Fortøyningsanalyse er vedlagt', s: 'NS 9415' },
        { ok: f.rens.checked, na: tech !== 'closed', t: 'Oppsamling av slam er dokumentert', s: 'Krever en felles målestandard, som ikke finnes i dag' },
      ];
      if (type !== 'bytte' && mtb <= 0) { rules[2].ok = false; rules[2].s = 'Oppgi en økning i MTB større enn 0'; }
      return { type, mtb, tech, rules, within, tight };
    }

    function render() {
      const st = state();
      const active = st.rules.filter((r) => !r.na);
      const passed = active.filter((r) => r.ok).length;
      rulesEl.innerHTML = st.rules.map((r) => {
        const cls = r.na ? 'na' : r.ok ? 'pass' : 'fail';
        const ic = r.na ? ICON.dash : r.ok ? ICON.check : ICON.cross;
        return `<li class="${cls}"><span class="ic">${ic}</span><span>${esc(r.t)}<small>${r.na ? 'Gjelder ikke for denne søknaden' : esc(r.s)}</small></span></li>`;
      }).join('');
      $('#rule-count').textContent = `${passed} av ${active.length} krav oppfylt`;
      const ready = passed === active.length;
      submit.disabled = !ready || submitted;
      submit.textContent = submitted ? 'Søknaden er sendt' : ready ? 'Send søknad' : 'Rett opp før innsending';
      const spor = st.type === 'bytte' ? ['A', '3–4 uker'] : ['B', '8–10 uker'];
      if (!st.within) badge.innerHTML = '<div class="ds-alert" data-color="danger" data-size="sm"><p>Over kapasiteten i resipientregnskapet. Prøv en lavere økning.</p></div>';
      else badge.innerHTML = `<div class="ds-alert" data-color="info" data-size="sm"><p><strong>Spor ${spor[0]}:</strong> forventet vedtak innen ${spor[1]}.${st.tight ? ' Marginen i fjorden er liten, så Statsforvalteren må vurdere om det trengs særskilt tillatelse.' : ''}</p></div>`;
      if (submitted) renderSteps(st);
    }

    function steps(st) {
      if (st.type === 'bytte') {
        return [
          ['Sendt og validert', 'Dag 0', 'Maskinelle krav oppfylt før innsending'],
          ['Sakmappe åpnet, spor A', 'Dag 1', 'Utslippet går ned for alle stoffer, arealbruken er uendret'],
          ['Berørte varsles, etatene svarer', 'Uke 0–2', 'Ligger hos: alle etater samtidig, 10 virkedager'],
          ['Vedtak', 'Uke 3–4', 'Signert av navngitt saksbehandler'],
        ];
      }
      return [
        ['Sendt og validert', 'Dag 0', 'Maskinelle krav oppfylt før innsending'],
        ['Sakmappe åpnet, spor B', 'Dag 1', 'Alle etater har saken, høringsvarsel er sendt'],
        ['Offentlig ettersyn', 'Uke 0–4', 'Innspill kommer inn, etatene forbereder seg'],
        ['Etatene konkluderer', 'Uke 4–6', 'Ligger hos: kommunen og fire etater, med innspillene foran seg'],
        ['Motstrid avklares', 'Uke 6–7', 'Ligger hos: fylkeskommunen'],
        ['Vedtak', 'Uke 8', 'Signert av navngitt saksbehandler, publisert i eInnsyn'],
      ];
    }
    function renderSteps(st) {
      const list = steps(st);
      step = Math.min(step, list.length - 1);
      stepper.innerHTML = list.map(([t, when, sub], i) => {
        const cls = i < step || (i === step && i === list.length - 1) ? 'done' : i === step ? 'now' : '';
        return `<li class="${cls}"><span class="dot">${i < step || cls === 'done' ? ICON.check : i + 1}</span><span class="t">${esc(t)}<small>${esc(sub)}</small></span><span class="when">${esc(when)}</span></li>`;
      }).join('');
      const nextBtn = $('#step-next');
      nextBtn.disabled = step >= list.length - 1;
      nextBtn.textContent = step >= list.length - 1 ? 'Vedtak fattet' : 'Neste steg';
    }

    $('#app-form').addEventListener('input', render);
    $('#app-form').addEventListener('change', render);
    $('#app-form').addEventListener('submit', (e) => e.preventDefault());
    submit.addEventListener('click', () => {
      submitted = true; step = 1;
      $$('#app-form input, #app-form select').forEach((el) => { if (!el.readOnly) el.disabled = true; });
      statusBox.hidden = false;
      render();
    });
    $('#step-next').addEventListener('click', () => { step++; render(); });
    $('#step-reset').addEventListener('click', () => {
      submitted = false; step = 0;
      $$('#app-form input, #app-form select').forEach((el) => { el.disabled = false; });
      statusBox.hidden = true;
      render();
    });
    render();
  })();

  /* ---------------- 4b. Sakmappe ---------------- */
  (function folder() {
    // rolle: uttalelse kan utebli, vedtak kan ikke. miljo er Statsforvalterens vurdering etter § 34-2.
    const ETATER = [
      { id: 'kommune', name: 'Kommunen', rolle: 'uttalelse', law: 'Plan- og bygningsloven · kystsoneplan',
        draft: 'Kommunen anbefaler innvilgelse. Lokaliteten ligger i område avsatt til akvakultur i vedtatt kystsoneplan, og utvidelsen er innenfor arealformålet.',
        srcs: ['Kystsoneplan, arealformål A'] },
      { id: 'fdir', name: 'Fiskeridirektoratet', rolle: 'uttalelse', law: 'Akvakulturloven § 16 · arealinteresser', flag: true,
        draft: 'Ingen innvendinger til arealbruken slik den er søkt. Registrert gytefelt for torsk ligger sør for lokaliteten; fortøyninger må ikke legges i feltet.',
        srcs: ['Kartdata: gytefelt'] },
      { id: 'mt', name: 'Mattilsynet', rolle: 'vedtak', law: 'Matloven · etableringsforskriften',
        draft: 'Forslag: godkjennes. Smittestatus og avstand til nabolokaliteter er sammenstilt, og lusenivået siste 12 måneder er tatt med.',
        srcs: ['Etablerings\u00ADforskriften', 'BarentsWatch: lus og sykdom'] },
      { id: 'kv', name: 'Kystverket', rolle: 'vedtak', law: 'Havne- og farvannsloven § 14', flag: true, objection: true,
        draft: 'Forslag: tillatelse på vilkår. Nordre fortøyningsline krysser en biled og må flyttes 120 m sørover for å holde leia fri.',
        srcs: ['Kystverket: farledsdata'] },
      { id: 'sf', name: 'Statsforvalteren', rolle: 'miljo', law: 'Forurensningsforskriften § 34-2 · naturmangfoldloven §§ 8–12',
        draft: 'Til vurdering: Midtfjorden har god tilstand, og tiltaket holder seg innenfor kapasiteten, men marginen er liten (91 % for fosfor, 88 % for nitrogen). Holder standardkravene, eller tilsier marginen særskilt tillatelse?',
        srcs: ['Resipientregnskap: Midtfjorden', 'Vannmiljø'] },
    ];
    const ROLLE = { uttalelse: 'Gir uttalelse', vedtak: 'Fatter eget vedtak', miljo: 'Vurderer om særskilt tillatelse trengs' };
    const state = { day: 7, signed: { kommune: 4 }, editing: null };
    const cols = $('#cols');

    const signedOn = (id) => (state.signed[id] && state.signed[id] <= state.day ? state.signed[id] : 0);

    function render() {
      const { day } = state;
      const passed = day > 10;
      cols.innerHTML = ETATER.map((e) => {
        const signed = signedOn(e.id);
        const lapsed = passed && !signed && e.rolle === 'uttalelse';
        const breach = passed && !signed && e.rolle !== 'uttalelse';
        let chip;
        if (signed) chip = e.objection ? tag('Vilkår satt', 'warning') : tag(e.rolle === 'uttalelse' ? 'Uttalelse sendt' : 'Ferdig vurdert', 'success');
        else if (lapsed) chip = tag('Går videre uten uttalelse');
        else if (breach) chip = tag('Fristbrudd', 'danger');
        else chip = tag('Under vurdering', 'info');
        const shown = Math.min(day, 10);
        const countLbl = passed ? '<span>Fristen gikk ut</span><span>dag 10</span>' : `<span>Virkedag ${shown} av 10</span><span>${10 - shown} igjen</span>`;
        const who = signed ? `${ICON.pen} Signert` : `${ICON.spark} AI-utkast · ikke sendt`;
        const editing = state.editing === e.id;
        let acts = '';
        if (!signed && !lapsed) {
          acts = `<div class="acts"><button type="button" class="ds-button" data-variant="primary" data-size="sm" data-act="sign" data-id="${e.id}">${e.rolle === 'miljo' ? 'Avgjør og signer' : 'Godkjenn og signer'}</button><button type="button" class="ds-button" data-variant="secondary" data-size="sm" data-act="edit" data-id="${e.id}">${editing ? 'Ferdig' : 'Rediger'}</button></div>`;
        }
        const foot = signed
          ? `<span class="signed">${ICON.check} Signert av saksbehandler, dag ${signed}</span>`
          : lapsed ? '<span class="small">Utkastet ble ikke sendt. Fylkeskommunen avgjør på det som ligger i mappen.</span>'
            : breach ? '<span class="small">Vedtaket må fortsatt fattes. Bruddet publiseres, gebyret reduseres, og saken tilbys et embete med ledig kapasitet.</span>' : '';
        return `<div class="col${(e.flag && !lapsed && !signed) || breach ? ' flag' : ''}">
          <div><h4>${esc(e.name)}</h4><div class="rolle">${ROLLE[e.rolle]}</div><div class="law">${esc(e.law)}</div></div>
          <div class="count${passed ? ' over' : ''}"><div class="lbl">${countLbl}</div><div class="bar"><i style="width:${shown * 10}%"></i></div></div>
          <div>${chip}</div>
          <div class="draft${lapsed ? ' lapsed' : ''}"><div class="who">${who}</div><div class="txt" data-id="${e.id}" ${editing ? `contenteditable="true" role="textbox" aria-multiline="true" aria-label="Utkast fra ${esc(e.name)}"` : ''}>${esc(e.draft)}</div>
            <div class="srcs">${e.srcs.map((s) => tag(s, 'neutral', true)).join('')}</div></div>
          ${acts}${foot}
        </div>`;
      }).join('');
      if (state.editing) {
        const t = $(`.txt[data-id="${state.editing}"]`, cols);
        if (t) t.focus();
      }
      const open = ETATER.filter((e) => !signedOn(e.id));
      const missing = open.filter((e) => e.rolle !== 'uttalelse').length;
      $('#folder-note').textContent = !passed
        ? `${open.length} av 5 er ikke ferdige. Fristen er 10 virkedager etter at høringen er avsluttet, og alle ser den samme nedtellingen.`
        : missing
          ? `Saken kan ikke avgjøres ennå: ${missing} ${missing === 1 ? 'vurdering' : 'vurderinger'} som loven krever, mangler. En uttalelse kan utebli, men et vedtak om fiskehelse, ferdsel eller miljø kan ikke passere på frist.`
          : 'Alle vurderinger som loven krever, er på plass. Fylkeskommunen kan fatte vedtak.';
    }
    cols.addEventListener('click', (ev) => {
      const b = ev.target.closest('button[data-act]');
      if (!b) return;
      const id = b.dataset.id;
      const e = ETATER.find((x) => x.id === id);
      const t = $(`.txt[data-id="${id}"]`, cols);
      if (t && state.editing === id) e.draft = t.textContent.trim() || e.draft;
      if (b.dataset.act === 'sign') { state.signed[id] = state.day; state.editing = null; }
      else state.editing = state.editing === id ? null : id;
      render();
    });
    $$('#sakmappe [data-day]').forEach((btn) => btn.addEventListener('click', () => {
      selectToggle($$('#sakmappe [data-day]'), btn);
      if (state.editing) {
        const t = $(`.txt[data-id="${state.editing}"]`, cols);
        const e = ETATER.find((x) => x.id === state.editing);
        if (t && e) e.draft = t.textContent.trim() || e.draft;
        state.editing = null;
      }
      state.day = +btn.dataset.day;
      render();
    }));
    render();
  })();

  /* ---------------- 4c. Resipientregnskap ---------------- */
  (function recipient() {
    const svg = $('#map');
    const NS = 'http://www.w3.org/2000/svg';
    const cs = [[125, 120, 250], [180, 128, 236], [240, 134, 226], [290, 140, 222], [350, 150, 216], [420, 158, 212], [480, 168, 212], [540, 180, 214], [600, 190, 214], [630, 199, 207]];
    const strip = (a, b) => {
      const s = cs.slice(a, b + 1);
      return s.map(([x, t]) => [x, t]).concat(s.slice().reverse().map(([x, , bt]) => [x, bt]));
    };
    const SHAPES = {
      nord: [[333, 156], [322, 110], [330, 70], [346, 36], [362, 18], [380, 22], [376, 50], [368, 84], [372, 120], [390, 162]],
      pollen: [[205, 222], [198, 262], [206, 300], [228, 326], [256, 334], [272, 318], [262, 292], [250, 262], [252, 218]],
      ytre: [[0, 0], [112, 0], [118, 60], [125, 120], [125, 250], [116, 320], [104, 380], [0, 380]],
      ytrefj: strip(0, 3),
      midt: strip(3, 5),
      indre: strip(5, 9),
    };
    const LABELS = { ytre: [60, 140], ytrefj: [196, 176], midt: [400, 184], nord: [352, 64], indre: [548, 199], pollen: [236, 296] };
    const SITES = [[318, 205, 'Nordneset'], [190, 160], [250, 196], [462, 190], [505, 197], [356, 112], [230, 280], [70, 268]];
    const order = ['nord', 'pollen', 'ytre', 'ytrefj', 'midt', 'indre'];

    let out = `<defs><pattern id="over" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="7" height="7" style="fill:var(--seq-5)"/><rect width="2.5" height="7" style="fill:var(--crit)"/></pattern></defs>
      <rect width="640" height="380" style="fill:var(--land)"/>`;
    for (const id of order) {
      const b = BODIES.find((x) => x.id === id);
      const pts = SHAPES[id].map((p) => p.join(',')).join(' ');
      out += `<polygon class="wb" data-id="${id}" points="${pts}" tabindex="0" role="button" aria-label="${esc(b.name)}"/>`;
    }
    out += '<ellipse class="isle" cx="52" cy="92" rx="20" ry="11"/><ellipse class="isle" cx="78" cy="304" rx="24" ry="12"/><ellipse class="isle" cx="30" cy="198" rx="13" ry="8"/><ellipse class="isle" cx="98" cy="176" rx="9" ry="6"/>';
    for (const [x, y, name] of SITES) {
      out += `<circle class="site${name ? ' app' : ''}" cx="${x}" cy="${y}" r="${name ? 5.5 : 3.5}"/>`;
      if (name) out += `<text class="sitelbl" x="${x - 9}" y="${y + 16}" text-anchor="end">${esc(name)}</text>`;
    }
    for (const id of order) {
      const [x, y] = LABELS[id];
      const b = BODIES.find((q) => q.id === id);
      out += `<text class="lbl" x="${x}" y="${y}" text-anchor="middle">${esc(b.name)}</text><text class="lbl pct" data-pct="${id}" x="${x}" y="${y + 14}" text-anchor="middle"></text>`;
    }
    out += `<g transform="translate(600 46)"><circle class="compass" r="16"/><path d="M0 -13 4 4 0 1 -4 4z" style="fill:var(--ink-2)"/><text class="compass-t" y="-20" text-anchor="middle">N</text></g>
      <text class="compass-t" x="630" y="370" text-anchor="end">Skjematisk · tenkt fjord</text>`;
    svg.innerHTML = out;

    const BINS = [[50, 1, 'under 50 %'], [65, 2, '50–65 %'], [80, 3, '65–80 %'], [90, 4, '80–90 %'], [100, 5, '90–100 %']];
    const fillFor = (p) => {
      if (p > 100) return 'url(#over)';
      const bin = BINS.find(([lim]) => p < lim) || BINS[BINS.length - 1];
      return `var(--seq-${bin[1]})`;
    };
    $('#map-legend').innerHTML = '<span>Brukt av kapasiteten, høyeste stoff:</span>' + BINS.map(([, i, l]) => `<span><i style="background:var(--seq-${i})"></i>${l}</span>`).join('') + '<span><i class="over"></i>over kapasitet</span>';

    const sel = $('#r-body'), act = $('#r-act'), mtb = $('#r-mtb'), rens = $('#r-rens');
    sel.innerHTML = BODIES.map((b) => `<option value="${b.id}">${esc(b.name)}</option>`).join('');
    sel.value = 'midt';

    const queueBox = $('#r-queue');
    function render() {
      const body = BODIES.find((b) => b.id === sel.value);
      const a = act.value, m = +mtb.value, r = +rens.value;
      $('#r-queue-f').hidden = !body.queue;
      $('#r-queue-l').textContent = `Ta med søknadene som allerede ligger i køen (${fmt(body.queue)} t)`;
      const q = queueBox.checked && body.queue > 0;
      $('#r-mtb-f').hidden = a === 'swap' || a === 'none';
      $('#r-rens-f').hidden = !(a === 'closed' || a === 'swap');
      $('#r-mtb-o').textContent = `${fmt(m)} t`;
      $('#r-rens-o').textContent = `${r} %`;
      $('#wb-name').textContent = body.name;
      $('#wb-type').textContent = body.type + (a === 'swap' ? ` · eksisterende anlegg ${fmt(body.site)} t MTB` : '');

      for (const b of BODIES) {
        const own = b.id === body.id;
        const res = applyAction(b, own ? a : 'none', m, r, own && q);
        const poly = $(`.wb[data-id="${b.id}"]`, svg);
        poly.style.fill = fillFor(res.max);
        poly.classList.toggle('sel', own);
        poly.setAttribute('aria-label', `${b.name}, ${fmt(res.max)} prosent av kapasiteten brukt`);
        poly.setAttribute('aria-pressed', String(own));
        $(`[data-pct="${b.id}"]`, svg).textContent = `${fmt(res.max)} %`;
      }

      const res = applyAction(body, a, m, r, q);
      const S = 130;
      const w = (v) => Math.min(Math.max(v, 0), S) / S * 100;
      $('#loads').innerHTML = STOFF.map((s) => {
        const x = res[s.k];
        const cut = Math.max(0, x.beforePct - x.pct);
        const base = x.basePct - cut, queued = base + (x.beforePct - x.basePct);
        const part = (cls, from, to) => (to - from > 0.01 ? `<i class="${cls}" style="left:${w(from)}%;width:${w(to) - w(from)}%"></i>` : '');
        const bars = part('base', 0, base) + part('queue', base, queued) + part('cut', x.pct, x.beforePct) + part('add', x.beforePct, x.pct);
        const tipHtml = `<b>${s.name}</b><br>Kapasitet: ${fmt(body.cap[s.k])} t/år<br>I dag: ${nf1.format(body.load[s.k])} t/år${q ? `<br>Køen: +${nf1.format(x.queue)} t/år` : ''}<br>Etter tiltaket: ${nf1.format(x.after)} t/år (${x.add >= 0 ? '+' : '−'}${nf1.format(Math.abs(x.add))})<br><span class="muted">${fmt(s.part * 100)} % av utslippet er partikler som kan samles opp</span>`;
        return `<div class="load"><div class="top"><b>${s.name}</b><span class="num">${nf1.format(x.after)} / ${fmt(body.cap[s.k])} t/år · ${fmt(x.pct)} %</span></div>
          <div class="bar" tabindex="0" role="img" data-tip="${esc(tipHtml)}" aria-label="${s.name}: ${fmt(x.pct)} prosent av kapasiteten">${bars}<span class="cap" style="left:${100 / S * 100}%"></span></div></div>`;
      }).join('');
      const o2 = body.o2 < O2_MIN ? 'bad' : body.o2 < O2_WATCH ? 'watch' : 'fine';
      $('#o2').className = `o2 ${o2}`;
      $('#o2').innerHTML = `<b>Oksygen i bunnvannet</b><span class="num">${nf1.format(body.o2)} ml/l, ${body.trend} · grense for god tilstand ${nf1.format(O2_MIN)}</span>`;

      const v = $('#verdict');
      const set = (color, title, ...lines) => {
        v.dataset.color = color;
        v.innerHTML = `<b>${title}</b>${lines.filter(Boolean).map((l) => `<span>${l}</span>`).join('')}`;
      };
      const over = STOFF.filter((s) => res[s.k].after > body.cap[s.k] + 1e-9);
      if (a === 'none') {
        set('info', 'Ledig kapasitet', STOFF.map((s) => `${s.name}: ${nf1.format(Math.max(0, body.cap[s.k] - res[s.k].after))} t/år`).join(' · '), 'Søkeren ser dette før søknaden skrives.');
      } else if (a === 'swap') {
        if (r === 0) set('info', 'Ingen endring', 'Uten oppsamling av slam endrer ikke byttet belastningen.');
        else set('success', 'Belastningen går ned · kan gå i spor A, 3–4 uker', `Organisk stoff ned ${fmt(-res.O.add)} t/år, fosfor ned ${nf1.format(-res.P.add)}, nitrogen bare ${nf1.format(-res.N.add)}. Det meste av nitrogenet er løst i vannet og går ut uansett.`, 'Forutsetter dokumentert oppsamling og at utslippspunktet er vurdert.');
      } else if (m === 0) {
        set('info', 'Velg en økning i MTB', 'Flytt glidebryteren for å se hva søknaden gjør med regnskapet.');
      } else if (body.o2 < O2_MIN) {
        set('danger', 'Tilstanden er allerede dårligere enn god', 'Vannforskriften stenger som hovedregel for tiltak som gjør tilstanden dårligere. Økning er ikke aktuelt her, uansett teknologi.', 'Et bytte fra åpen til lukket kan derimot bedre situasjonen.');
      } else if (over.length) {
        const names = new Intl.ListFormat('nb').format(over.map((s) => s.name.toLowerCase()));
        const alone = applyAction(body, a, m, r, false);
        const queueIsWhy = q && STOFF.every((s) => alone[s.k].after <= body.cap[s.k] + 1e-9);
        if (queueIsWhy) {
          set('danger', 'Alene får søknaden plass. Sammen med køen gjør den ikke det.', `Kapasiteten for ${names} rekker ikke til alle. Regnskapet viser konflikten. Forslaget er at høyeste bud per kilo utslipp avgjør, og at bare anlegg som får plass alene, kan by.`);
        } else {
          const closed = a === 'closed';
          const same = maxMtb(body, closed, r, q);
          const altR = closed ? Math.min(90, r + 20) : 60;
          const alt = maxMtb(body, true, altR, q);
          let hint = same > 0 ? `Største økning som får plass: ${fmt(same)} t med ${closed ? `${r} % av slammet samlet opp` : 'åpen merd'}.` : '';
          if (alt > same) hint += ` Med lukket anlegg og ${altR} % oppsamling: ${fmt(alt)} t.`;
          if (!hint) hint = 'Ingen økning får plass, heller ikke med lukket anlegg.';
          set('danger', `Over kapasiteten for ${names}`, hint);
        }
      } else if (res.max > MARGIN || body.o2 < O2_WATCH) {
        set('warning', 'Får plass, men marginen er liten · spor B med særskilt vurdering', body.o2 < O2_WATCH ? 'Oksygenet i bunnvannet er nær grensen og faller. Tallene alene er ikke nok.' : `${fmt(res.max)} % av kapasiteten er brukt for stoffet med minst margin.`, a === 'closed' ? 'Lukkede anlegg med vanninntak og avløp trenger uansett egen tillatelse i dag.' : 'Statsforvalteren avgjør om det trengs særskilt tillatelse etter forurensningsforskriften §\u00A034\u20112.');
      } else {
        set('success', 'Får plass med god margin · spor B, 8–10 uker', `${fmt(res.max)} % av kapasiteten er brukt for stoffet med minst margin.${a === 'open' ? ' Standardkravene i forskriften dekker normalt saken.' : ' Lukkede anlegg trenger likevel egen tillatelse i dag.'}`);
      }
    }
    svg.addEventListener('click', (e) => {
      const p = e.target.closest('.wb');
      if (p) { sel.value = p.dataset.id; render(); }
    });
    svg.addEventListener('keydown', (e) => {
      const p = e.target.closest('.wb');
      if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); sel.value = p.dataset.id; render(); }
    });
    [sel, act, mtb, rens, queueBox].forEach((el) => el.addEventListener('input', render));
    render();
  })();

  /* ---------------- 4d. Høringsappen ---------------- */
  (function hearing() {
    const GROUPS = [
      { id: 'fiske', name: 'Fiske og ferdsel', count: 12, kw: ['garn', 'fiskeplass', 'fiskar', 'fiske', 'båt', 'led', 'ferdsel', 'fortøyning', 'sjark', 'teine', 'krabbe'],
        quotes: [['Vi setter garn ved Nordneset hver høst. Fortøyningene må ikke gå inn i fiskeplassen.', 'Fiskar, Nordneset'], ['Leia nord for neset brukes av fritidsbåter hele sommeren.', 'Båtforening']] },
      { id: 'jobb', name: 'Arbeidsplasser og ringvirkninger', count: 10, kw: ['jobb', 'arbeid', 'stilling', 'ringvirkning', 'leverandør', 'bygd', 'skatt', 'næring', 'lokal'],
        quotes: [['Utvidelsen betyr tre nye helårsstillinger i bygda.', 'Næringsforening'], ['Lokale leverandører trenger at anlegget har aktivitet hele året.', 'Nabo']] },
      { id: 'villfisk', name: 'Villaks og lus', count: 9, kw: ['villaks', 'laks', 'lus', 'sjøaure', 'sjøørret', 'elv', 'rømming', 'rømt'],
        quotes: [['Elva innerst i fjorden har en sårbar laksebestand. Hva gjør dere med lusa?', 'Elveeierlag'], ['Jeg vil se lusetallene fra anlegget før det utvides.', 'Grunneier']] },
      { id: 'naer', name: 'Lys, støy og utsikt', count: 7, kw: ['lys', 'støy', 'utsikt', 'lukt', 'hytte', 'friluft', 'bad'],
        quotes: [['Fôrflåten lyser rett inn i stua om vinteren.', 'Nabo, 1,2 km'], ['Støy fra servicebåter tidlig om morgenen er allerede et problem.', 'Hytteeier']] },
      { id: 'tek', name: 'Teknologivalg', count: 3, kw: ['lukket', 'teknologi', 'åpen merd', 'åpne merder', 'rensing', 'slam'],
        quotes: [['Hvorfor ikke lukket anlegg når de først utvider?', 'Naturvernforbund, lokallag']] },
    ];
    const ORDER = ['tek', 'villfisk', 'naer', 'jobb', 'fiske'];
    const open = new Set();
    const groupsEl = $('#groups');

    function render(flashId) {
      const max = Math.max(...GROUPS.map((g) => g.count));
      const total = GROUPS.reduce((a, g) => a + g.count, 0);
      $('#h-summary').textContent = `${total} innspill i ${GROUPS.length} grupper. Gruppene er sortert etter antall.`;
      const sorted = GROUPS.slice().sort((a, b) => b.count - a.count);
      groupsEl.innerHTML = sorted.map((g) => {
        const isOpen = open.has(g.id);
        return `<div class="group${g.id === flashId ? ' flash' : ''}" data-id="${g.id}">
          <button type="button" aria-expanded="${isOpen}" aria-controls="q-${g.id}">
            <span class="gname">${esc(g.name)}</span>
            <span><span class="gbar" style="display:block;width:${(g.count / max) * 100}%"></span></span>
            <span class="gcount">${g.count}</span>${ICON.chev}
          </button>
          <div class="quotes" id="q-${g.id}" ${isOpen ? '' : 'hidden'}>
            ${g.quotes.map(([q, who, fresh]) => `<blockquote class="${fresh ? 'fresh' : ''}">«${esc(q)}»<cite>${esc(who)}</cite></blockquote>`).join('')}
          </div>
        </div>`;
      }).join('');
    }
    groupsEl.addEventListener('click', (e) => {
      const b = e.target.closest('.group > button');
      if (!b) return;
      const id = b.parentElement.dataset.id;
      open.has(id) ? open.delete(id) : open.add(id);
      render();
    });

    function classify(text) {
      const t = text.toLowerCase();
      for (const id of ORDER) {
        const g = GROUPS.find((x) => x.id === id);
        if (g.kw.some((k) => t.includes(k))) return g;
      }
      let other = GROUPS.find((x) => x.id === 'andre');
      if (!other) { other = { id: 'andre', name: 'Andre innspill', count: 0, kw: [], quotes: [] }; GROUPS.push(other); }
      return other;
    }
    const toast = $('#h-toast');
    $('#h-send').addEventListener('click', () => {
      const ta = $('#h-text');
      const text = ta.value.trim();
      if (!text) {
        toast.hidden = false;
        toast.dataset.color = 'warning';
        $('.msg', toast).textContent = 'Skriv et innspill først, så sender du det.';
        ta.focus();
        return;
      }
      const g = classify(text);
      g.count += 1;
      g.quotes.unshift([text, 'Ditt innspill · nå', true]);
      open.add(g.id);
      ta.value = '';
      toast.hidden = false;
      toast.dataset.color = 'success';
      $('.msg', toast).textContent = `Innspillet er registrert og foreslått i gruppen «${g.name}». Du får varsel når saken avgjøres.`;
      render(g.id);
    });
    render();
  })();

  /* ---------------- 4e. AI-modenhet ---------------- */
  (function ai() {
    const ROWS = [
      ['Sjekke preskriptive krav som regler i kode', 'Moden', 4, 'Etter mønster fra DiBKs Fellestjenester plan og bygg'],
      ['Modellere spredning, lus og næringssalter', 'I drift', 4, 'Havmodeller, ikke språkmodeller. HIs modeller brukes i trafikklyssystemet og i fjordvurderinger'],
      ['Gruppere høringsinnspill', 'Prøvd i stor skala', 3, 'Britiske i.AI Consult sorterte over 50 000 svar på to timer, med 22 timers faglig kontroll. Tallene er utviklerens egne, og på engelsk'],
      ['Lese søknadsdokumenter og tegninger', 'Moden for tekst, delvis for tegninger', 3, 'Strukturert innsending gjør mye av dette unødvendig'],
      ['Utkast til uttalelser og vedtak med kildehenvisning', 'Må prøves ut', 2, 'Krever søk i lov og vedtaksarkiv, faste henvisninger og menneskelig redigering. Nytten er ikke målt på akvakultursaker'],
      ['Skjønnsvurderinger', 'Ikke egnet', 0, '«Miljømessig forsvarlig», naturmangfoldloven §§ 8–12. Gjøres av mennesker.'],
    ];
    $('#ai-list').innerHTML = ROWS.map(([t, lvl, n, note]) => `<tr><td>${esc(t)}</td><td>${n ? `<span class="meter" aria-hidden="true">${[1, 2, 3, 4].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>${esc(lvl)}` : tag(lvl, 'danger')}</td><td>${esc(note)}</td></tr>`).join('');
  })();

  /* ---------------- 5a. Hvor tidsgevinsten kommer fra ---------------- */
  (function gains() {
    // Kritisk linje for spor B i uker. Samme tall som «I dag» i tidslinjen: 2 + 12 + 29 + 4 = 47.
    const MAX = 48;
    const FRAME = 22;
    const MEASURES = [
      { id: 'cap', t: 'Etatene holder fristen de har i dag', s: 'Fire uker i stedet for 19 og 29. Krever folk, kompetanse og kunnskap som er klar på forhånd.', k: 'Kapasitet og kunnskap' },
      { id: 'par', t: 'Etatenes frist løper fra høringen er ferdig', s: 'I dag løper den fra kommunens uttalelse er mottatt, som kan komme åtte uker senere.', k: 'Forskrift' },
      { id: 'kom', t: 'Kommunen uttaler seg innen to uker etter høringen', s: 'I dag har kommunen tolv uker til høring og uttalelse samlet. Politiske møteplaner må tilpasses.', k: 'Forskrift' },
      { id: 'dig', t: 'Utsending på dag 1 og vedtak på to uker', s: 'I dag har fylkeskommunen to uker til å sende ut og fire til å fatte vedtak.', k: 'Plattform' },
      { id: 'ti', t: 'Etatene svarer på 10 virkedager', s: 'Siste steg, ikke første. Realistisk bare når fire uker holdes og etatene har forberedt seg under høringen.', k: 'Kapasitet og kunnskap' },
    ];
    function plan(on) {
      const intake = on.has('dig') ? 0 : 2;
      const hearing = intake + 4;
      const kom = on.has('kom') ? hearing + 2 : intake + 12;
      const start = on.has('par') ? hearing : kom;
      const mt = start + (on.has('ti') ? 2 : on.has('cap') ? 4 : 19);
      const sf = start + (on.has('ti') ? 2 : on.has('cap') ? 4 : 29);
      const ready = Math.max(kom, mt, sf);
      return { intake, hearing, kom, start, mt, sf, ready, end: ready + (on.has('dig') ? 2 : 4) };
    }
    const TODAY_END = plan(new Set()).end;
    const on = new Set(['cap']);
    const box = $('#gain-list');
    const pct = (x) => (x / MAX) * 100;

    box.innerHTML = MEASURES.map((m) => {
      const alone = TODAY_END - plan(new Set(m.id === 'ti' ? ['cap', 'ti'] : [m.id])).end;
      return `<div class="gain ds-field"><input class="ds-input" type="checkbox" id="g-${m.id}" data-id="${m.id}"><label class="ds-label" data-weight="regular" for="g-${m.id}"><b>${esc(m.t)}</b><span>${esc(m.s)}</span></label><span class="gain-meta">${tag(m.k, 'neutral', true)}<span class="num">alene: −${alone} uker</span></span></div>`;
    }).join('');

    function render() {
      $$('input', box).forEach((i) => { i.checked = on.has(i.dataset.id); });
      const p = plan(on);
      const bar = (s, e, cls, txt = '') => (e > s ? `<div class="g-bar ${cls}" style="left:${pct(s)}%;width:${pct(e - s)}%">${(e - s) / MAX > 0.12 ? txt : ''}</div>` : '');
      const late = (s, e) => (e - s > 4 ? bar(s, s + 4, 'neutral') + bar(s + 4, e, 'late', `${e - s} uker`) : bar(s, e, 'ok'));
      const row = (name, inner) => `<div class="g-row"><div class="g-label">${name}</div><div class="g-track">${inner}</div></div>`;
      $('#gain-chart').innerHTML =
        row('Høring', bar(p.intake, p.hearing, 'neutral', '4 uker'))
        + row('Kommunen', bar(p.hearing, p.kom, on.has('kom') ? 'ok' : 'neutral', 'uttalelse'))
        + row('Mattilsynet', late(p.start, p.mt))
        + row('Stats\u00ADforvalteren', late(p.start, p.sf))
        + row('Fylkes\u00ADkommunen', bar(0, p.intake, 'neutral') + bar(p.ready, p.end, on.has('dig') ? 'ok' : 'neutral'))
        + `<div class="g-mark dash overlay" style="top:1.1rem;bottom:0;left:calc(var(--lw) + (100% - var(--lw)) * ${FRAME / MAX})"></div><div class="g-anno" style="left:calc(var(--lw) + (100% - var(--lw)) * ${FRAME / MAX})">Dagens ramme: 22 uker</div>`;
      $('#gain-weeks').textContent = `${p.end} uker`;
      const saved = TODAY_END - p.end;
      $('#gain-saved').textContent = saved ? `${saved} uker kortere enn i dag` : 'Slik er det i dag, med snittider';
      let note;
      if (!on.size) note = 'Etatenes tid står for det meste. Slå på ett tiltak om gangen for å se hva det gir.';
      else if (on.size === MEASURES.length) note = 'Dette er målet for spor B. Det krever alle fem tiltakene samtidig.';
      else if (!on.has('cap')) note = `Etatenes tid er urørt, og saken bruker fortsatt mer enn rammen på 22 uker.`;
      else if (on.size === 1) note = 'Ingen ny lov og ingen ny plattform, bare fristene som allerede gjelder. Dette er det viktigste enkelttiltaket.';
      else note = 'Etatene holder fristen, og saken er innenfor dagens ramme.';
      $('#gain-note').textContent = note;
    }
    box.addEventListener('change', (e) => {
      const id = e.target.dataset.id;
      if (e.target.checked) { on.add(id); if (id === 'ti') on.add('cap'); }
      else { on.delete(id); if (id === 'cap') on.delete('ti'); }
      render();
    });
    render();
  })();

  /* ---------------- 5. Veien dit ---------------- */
  (function road() {
    const MAX = 5;
    const ROWS = [
      ['Åpne tall per etat og embete', 'Fylkeskommunene samler dem allerede gjennom FAKS', 0.5, 1, 'under 1 år', true],
      ['Pilot i ett fylke', 'Ny arbeidsform innenfor dagens regler', 1, 1.5, '12–18 måneder', true],
      ['Resipientregnskap for prioriterte fjorder', 'Data og modeller finnes; grensene for hva som er akseptabelt, må avklares', 1, 2, '1–2 år', true],
      ['Forskriftsendringer', 'Når etatenes frist løper, gebyr ved fristbrudd, rask vei', 1, 2, '1–2 år'],
      ['Felles søknadstjeneste, første versjon', 'Bygger på Akvakulturportalen og DiBKs erfaring', 2, 3, '2–3 år'],
      ['Lovendringer', 'Delegering av myndighet og én sakseier', 2, 4, '2–4 år'],
      ['Drift i alle fylker', 'Nederlands felles miljø- og planlov ble vedtatt i 2016 og trådte i kraft i 2024', 4, 5, '4–5 år, trolig mer'],
    ];
    const pct = (y) => (y / MAX) * 100;
    $('#road').innerHTML = ROWS.map(([n, sub, lo, hi, lbl, noLaw]) => {
      const inside = pct(hi) > 85;
      const em = inside
        ? `<em style="right:${100 - pct(lo)}%;margin-right:.3rem;padding:0 .4rem;background:var(--surface);border-radius:3px;top:.2rem;line-height:1.2rem">${lbl}</em>`
        : `<em style="left:${pct(hi)}%">${lbl}</em>`;
      return `<div class="road-row">
        <div class="nm">${esc(n)}${noLaw ? ' ' + tag('Kan starte nå', 'success') : ''}<small>${esc(sub)}</small></div>
        <div class="road-track"><i class="solid" style="width:${pct(lo)}%"></i>${hi > lo ? `<i class="maybe" style="left:${pct(lo)}%;width:${pct(hi - lo)}%"></i>` : ''}${em}</div>
      </div>`;
    }).join('') + `<div class="road-axis" aria-hidden="true"><span></span><div class="ticks">${[0, 1, 2, 3, 4, 5].map((y) => `<span style="left:${pct(y)}%">${y ? y + ' år' : 'Start'}</span>`).join('')}</div></div>`;
  })();
})();
