/* Gravina Consulting — scroll choreography (vanilla, rAF-throttled, transform/opacity only) */
(function () {
  'use strict';

  var doc = document.documentElement;
  var body = document.body;
  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var narrowMQ = window.matchMedia('(max-width: 859px)');

  var progressBar = document.querySelector('.progress__bar');
  var backdrop = document.querySelector('.backdrop');
  var hero = document.querySelector('.hero');
  var words = hero ? Array.prototype.slice.call(hero.querySelectorAll('.w')) : [];
  var heroRule = document.querySelector('.hero__rule');
  var approach = document.querySelector('.approach');
  var track = approach && approach.querySelector('.approach__track');
  var fill = approach && approach.querySelector('.approach__fill');
  var current = approach && approach.querySelector('.approach__current');
  var panelCount = approach ? approach.querySelectorAll('.panel:not(.panel--intro)').length : 0;
  var chapters = Array.prototype.slice.call(document.querySelectorAll('.chapter'));

  var vh = window.innerHeight;
  var trackDistance = 0;
  var lastLight = null;
  var lastIndex = '';
  var ticking = false;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function tone(el) { return el.getAttribute('data-tone') === 'light' ? 1 : 0; }
  function reduced() { return reduceMQ.matches; }

  /* ----- Layout measurement (on load/resize only) ----- */
  function measure() {
    vh = window.innerHeight;
    if (!approach || !track) return;
    var isStatic = reduced() || narrowMQ.matches;
    approach.classList.toggle('is-static', isStatic);
    if (isStatic) {
      approach.style.height = '';
      track.style.transform = '';
      trackDistance = 0;
      return;
    }
    trackDistance = Math.max(0, track.scrollWidth - window.innerWidth);
    approach.style.height = (trackDistance + vh) + 'px';
  }

  /* ----- Per-frame update ----- */
  function update() {
    ticking = false;
    var y = window.pageYOffset || doc.scrollTop;
    var max = doc.scrollHeight - vh;

    // (4) progress line
    if (progressBar) progressBar.style.transform = 'scaleX(' + (max > 0 ? clamp(y / max, 0, 1) : 0).toFixed(4) + ')';

    // (1) hero word-by-word reveal, scrubbed inside sticky scene
    if (hero && words.length && !reduced()) {
      var hr = hero.getBoundingClientRect();
      var span = hero.offsetHeight - vh;
      var p = span > 0 ? clamp(-hr.top / (span * 0.78), 0, 1) : 1;
      if (hr.bottom > 0) {
        var n = words.length;
        for (var i = 0; i < n; i++) {
          var local = ease(clamp(p * (n + 1.5) - i, 0, 1));
          words[i].style.opacity = (0.08 + 0.92 * local).toFixed(3);
          words[i].style.transform = 'translate3d(0,' + ((1 - local) * 0.18).toFixed(3) + 'em,0)';
        }
        if (heroRule) heroRule.style.transform = 'scaleX(' + ease(clamp((p - 0.55) / 0.45, 0, 1)).toFixed(4) + ')';
      }
    }

    // (2) horizontal track
    if (approach && track && trackDistance > 0) {
      var ar = approach.getBoundingClientRect();
      if (ar.top < vh && ar.bottom > 0) {
        var ap = clamp(-ar.top / trackDistance, 0, 1);
        track.style.transform = 'translate3d(' + (-ap * trackDistance).toFixed(1) + 'px,0,0)';
        if (fill) fill.style.transform = 'scaleX(' + ap.toFixed(4) + ')';
        if (current && panelCount) {
          var idx = String(Math.min(panelCount, 1 + Math.floor(ap * panelCount * 0.999))).padStart(2, '0');
          if (idx !== lastIndex) { current.textContent = idx; lastIndex = idx; }
        }
      }
    }

    // (3) chapter background crossfade black <-> ivory
    var v = chapters.length ? tone(chapters[0]) : 0;
    for (var c = 1; c < chapters.length; c++) {
      var top = chapters[c].getBoundingClientRect().top;
      var t = clamp((vh * 0.8 - top) / (vh * 0.55), 0, 1);
      if (t <= 0) break;
      v = v + (tone(chapters[c]) - v) * t;
    }
    if (backdrop) backdrop.style.opacity = v.toFixed(3);
    var light = v > 0.5;
    if (light !== lastLight) {
      body.classList.toggle('on-light', light);
      lastLight = light;
    }
  }

  function requestTick() {
    if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
  }

  function onResize() { measure(); requestTick(); }

  /* ----- Reveal on enter ----- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ----- Reduced motion: clear inline transforms ----- */
  function applyMotionPref() {
    if (reduced()) {
      words.forEach(function (w) { w.style.opacity = ''; w.style.transform = ''; });
      if (heroRule) heroRule.style.transform = '';
    }
    onResize();
  }

  var year = document.querySelector('.year');
  if (year) year.textContent = String(new Date().getFullYear());

  function listen(mq, fn) {
    if (mq.addEventListener) mq.addEventListener('change', fn); else if (mq.addListener) mq.addListener(fn);
  }
  listen(reduceMQ, applyMotionPref);
  listen(narrowMQ, onResize);
  window.addEventListener('scroll', requestTick, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('load', onResize);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(onResize);

  measure();
  update();
})();
