/* Shyam Electronics — main interactions & animations
   GSAP + ScrollTrigger + SplitText, Lenis smooth scroll. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(pointer: fine)').matches;
  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  var SplitText = window.SplitText;
  var preloader = document.querySelector('.preloader');
  var header = document.querySelector('[data-header]');
  var lenis = null;

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  /* ---------------- Basic UI (no GSAP required) ---------------- */

  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  var toastEl = $('[data-toast]');
  var toastTimer;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-visible'); }, 2200);
  }

  var WA_NUMBER = '919650248651';
  function openWhatsApp(text) {
    var a = document.createElement('a');
    a.href = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(text);
    a.target = '_blank';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  var remoteForm = $('[data-remote-form]');
  if (remoteForm) {
    remoteForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var device = remoteForm.elements.device.value;
      var model = remoteForm.elements.model.value.trim();
      openWhatsApp('Hi Shyam Electronics, I need a remote for my ' + device + (model ? ' (' + model + ')' : '') + '. Is it available?');
    });
  }

  var waForm = $('[data-wa-form]');
  if (waForm) {
    waForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var device = (waForm.querySelector('input[name="device"]:checked') || {}).value || 'Electronics';
      var issue = waForm.elements.issue.value.trim();
      var name = waForm.elements.name.value.trim();
      var lines = [
        'Hi Shyam Electronics,' + (name ? ' this is ' + name + '.' : ''),
        'Device: ' + device,
        'Problem: ' + (issue || 'I will explain on chat.')
      ];
      openWhatsApp(lines.join('\n'));
    });
  }

  $$('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var value = btn.getAttribute('data-copy');
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(value).then(
          function () { toast('Number copied: 96502 48651'); },
          function () { toast('Call us on 96502 48651'); }
        );
      } else {
        toast('Call us on 96502 48651');
      }
    });
  });

  /* Mobile menu */
  var menuBtn = $('[data-menu-btn]');
  var menu = $('[data-menu]');
  var menuOpen = false;
  function setMenu(open) {
    if (!menu || !menuBtn || open === menuOpen) return;
    menuOpen = open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.querySelector('.sr-only').textContent = open ? 'Close menu' : 'Open menu';
    if (open) {
      menu.hidden = false;
      void menu.offsetWidth;
      menu.classList.add('is-open');
      if (lenis) lenis.stop();
      document.body.style.overflow = 'hidden';
      header.classList.remove('is-hidden');
      if (gsap && !reduceMotion) {
        gsap.fromTo($$('li', menu), { y: 40, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.06, duration: 0.6, ease: 'power3.out', delay: 0.15 });
      }
      var first = $('a', menu);
      if (first) first.focus({ preventScroll: true });
    } else {
      menu.classList.remove('is-open');
      if (lenis) lenis.start();
      document.body.style.overflow = '';
      setTimeout(function () { if (!menuOpen) menu.hidden = true; }, reduceMotion ? 0 : 600);
    }
  }
  if (menuBtn) menuBtn.addEventListener('click', function () { setMenu(!menuOpen); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menuOpen) { setMenu(false); menuBtn.focus(); }
  });
  window.matchMedia('(min-width: 960px)').addEventListener('change', function (e) { if (e.matches) setMenu(false); });

  /* In-page anchors (works with or without Lenis) */
  function headerOffset() { return header ? header.offsetHeight : 0; }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href');
    if (id.length < 2) return;
    var target = document.getElementById(id.slice(1));
    if (!target) return;
    e.preventDefault();
    var wasOpen = menuOpen;
    setMenu(false);
    var go = function () {
      var offset = id === '#top' ? 0 : -headerOffset() + 1;
      if (lenis) {
        lenis.scrollTo(target, { offset: offset, duration: 1.4 });
      } else {
        var y = target.getBoundingClientRect().top + window.scrollY + offset;
        window.scrollTo({ top: id === '#top' ? 0 : y, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
      if (history.replaceState) history.replaceState(null, '', id);
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    };
    // let the menu close before scrolling so Lenis is running again
    if (wasOpen) setTimeout(go, 50); else go();
  });

  /* ---------------- Without GSAP: graceful exit ---------------- */
  if (!gsap || !ScrollTrigger) {
    if (preloader) preloader.remove();
    window.addEventListener('scroll', function () {
      header.classList.toggle('is-scrolled', window.scrollY > 40);
    }, { passive: true });
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  if (SplitText) gsap.registerPlugin(SplitText);

  /* ---------------- Smooth scroll ---------------- */
  if (!reduceMotion && window.Lenis) {
    lenis = new window.Lenis({ duration: 1.15, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    window.__lenis = lenis;
  }

  /* ---------------- Header, progress, active nav ---------------- */
  var progressBar = $('.progress span');
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: function (self) {
      var y = self.scroll();
      header.classList.toggle('is-scrolled', y > 40);
      header.classList.toggle('is-hidden', !menuOpen && self.direction === 1 && y > 600);
      if (progressBar) progressBar.style.transform = 'scaleX(' + self.progress.toFixed(4) + ')';
    }
  });

  var navLinks = $$('.nav__list a');
  ['services', 'remotes', 'process', 'contact'].forEach(function (id) {
    var sec = document.getElementById(id);
    if (!sec) return;
    ScrollTrigger.create({
      trigger: sec,
      start: 'top 55%',
      end: 'bottom 55%',
      onToggle: function (self) {
        navLinks.forEach(function (a) {
          var match = a.getAttribute('href') === '#' + id;
          if (match) {
            a.classList.toggle('is-active', self.isActive);
            if (self.isActive) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
          }
        });
      }
    });
  });

  /* ---------------- Hero TV repair sequence ---------------- */
  var tvBtn = $('[data-hero-tv]');
  var tvPicture = $('.tv__picture');
  var tvNoiseCanvas = $('.tv__noise');
  var tvFixed = $('.tv__fixed');
  var tvLed = $('.tv__led');
  var screwdriver = $('.tool--screwdriver');
  var tvNoise = window.SE && window.SE.createNoise ? window.SE.createNoise(tvNoiseCanvas) : null;
  var tvBusy = false;

  function repairTimeline(fromBroken) {
    var tl = gsap.timeline({
      onStart: function () { tvBusy = true; },
      onComplete: function () { tvBusy = false; if (tvNoise) tvNoise.stop(); }
    });

    if (!fromBroken) {
      // glitch the working picture, then drop to static
      tl.to(tvPicture, { x: 8, skewX: 8, filter: 'hue-rotate(90deg) saturate(3)', duration: 0.06, repeat: 5, yoyo: true, ease: 'none' })
        .set(tvPicture, { x: 0, skewX: 0, filter: 'none' })
        .add(function () { if (tvNoise) tvNoise.start(); })
        .to(tvNoiseCanvas, { opacity: 1, duration: 0.15 })
        .to(tvPicture, { scaleY: 0.01, opacity: 0, duration: 0.2 }, '<')
        .to(tvFixed, { opacity: 0, y: 10, duration: 0.2 }, '<');
    }

    tl.set(tvLed, { background: '#ff3355', boxShadow: '0 0 10px #ff3355' })
      .fromTo(screwdriver,
        { x: -80, y: 60, rotate: -40, opacity: 0 },
        { x: 0, y: 0, rotate: -12, opacity: 1, duration: 0.6, ease: 'back.out(1.6)' })
      .to(screwdriver, { rotate: 18, duration: 0.14, repeat: 5, yoyo: true, ease: 'sine.inOut' })
      .to(tvNoiseCanvas, { opacity: 0.55, duration: 0.05, repeat: 3, yoyo: true }, '<')
      .to(screwdriver, { x: -60, y: -40, rotate: -60, opacity: 0, duration: 0.45, ease: 'power2.in' })
      // CRT power on: thin bright line expands into the picture
      .set(tvPicture, { opacity: 1, scaleY: 0.01, scaleX: 0.2, filter: 'brightness(4)' }, '-=0.1')
      .to(tvNoiseCanvas, { opacity: 0, duration: 0.12 }, '<')
      .to(tvPicture, { scaleX: 1, duration: 0.25, ease: 'power4.out' })
      .to(tvPicture, { scaleY: 1, duration: 0.45, ease: 'expo.out' })
      .to(tvPicture, { filter: 'brightness(1)', duration: 0.5 }, '<')
      .set(tvLed, { background: '#7fffd4', boxShadow: '0 0 10px #7fffd4' }, '<')
      .fromTo(tvFixed, { opacity: 0, y: 14, scale: 0.8 }, { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: 'back.out(2)' }, '-=0.2');
    return tl;
  }

  function primeBrokenTV() {
    gsap.set(tvPicture, { opacity: 0, scaleY: 0.01 });
    gsap.set(tvFixed, { opacity: 0 });
    gsap.set(tvNoiseCanvas, { opacity: 1 });
    if (tvNoise) tvNoise.start();
  }

  if (tvBtn) {
    tvBtn.addEventListener('click', function () {
      if (tvBusy || reduceMotion) return;
      repairTimeline(false);
    });
  }

  /* TV tilts toward the pointer */
  var bezel = $('.tv__bezel');
  var visual = $('.hero__visual');
  if (finePointer && !reduceMotion && visual && bezel) {
    var rx = gsap.quickTo(bezel, 'rotationX', { duration: 0.6, ease: 'power3' });
    var ry = gsap.quickTo(bezel, 'rotationY', { duration: 0.6, ease: 'power3' });
    visual.addEventListener('pointermove', function (e) {
      var r = visual.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5;
      var py = (e.clientY - r.top) / r.height - 0.5;
      ry(px * 14);
      rx(-py * 10);
    });
    visual.addEventListener('pointerleave', function () { rx(0); ry(0); });
  }

  /* ---------------- Intro (preloader → hero) ---------------- */
  function fontsReady() {
    var timeout = new Promise(function (res) { setTimeout(res, 1500); });
    return document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, timeout]) : timeout;
  }

  function splitLines(el) {
    if (!SplitText) return null;
    return SplitText.create(el, { type: 'lines,words', mask: 'lines', linesClass: 'split-line', autoSplit: true });
  }

  function heroIntro() {
    var heroSub = $('.hero__sub');
    var heroSplit = splitLines(heroSub);
    var tl = gsap.timeline({ defaults: { ease: 'power4.out' } });

    if (preloader && getComputedStyle(preloader).display !== 'none') {
      var line = $('.preloader__line');
      var plogo = $('.preloader__logo');
      tl.to(line, { scaleX: 1, duration: 0.45 })
        .to(plogo, { opacity: 1, duration: 0.35 }, '-=0.1')
        .to(plogo, { opacity: 0, scale: 1.08, duration: 0.3 }, '+=0.35')
        .to(line, { scaleY: 600, duration: 0.45, ease: 'expo.in' }, '-=0.1')
        .to(preloader, { opacity: 0, duration: 0.35, ease: 'power2.out', onComplete: function () { preloader.remove(); } });
    } else if (preloader) {
      preloader.remove();
    }

    tl.fromTo('.hero__logo',
      { clipPath: 'inset(-20% 100% -20% 0)', y: 30 },
      { clipPath: 'inset(-20% 0% -20% 0)', y: 0, duration: 1.2, ease: 'power3.inOut' }, '-=0.1')
      .from('.hero__eyebrow', { y: 20, opacity: 0, duration: 0.7 }, '<0.2');

    if (heroSplit) {
      tl.from(heroSplit.words, { yPercent: 110, duration: 0.9, stagger: 0.04 }, '<0.3');
    } else {
      tl.from(heroSub, { y: 30, opacity: 0, duration: 0.8 }, '<0.3');
    }

    tl.from('.hero__lead', { y: 24, opacity: 0, duration: 0.8 }, '<0.25')
      .from('.hero__ctas .btn', { y: 24, opacity: 0, duration: 0.7, stagger: 0.08 }, '<0.15')
      .from('.hero__owner', { opacity: 0, duration: 0.6 }, '<0.2')
      .from('.tv', { y: 60, scale: 0.85, rotationX: 25, opacity: 0, duration: 1.2, transformPerspective: 1000 }, 0.9 + (preloader ? 1.2 : 0))
      .from('.chip', { scale: 0, opacity: 0, duration: 0.6, stagger: 0.12, ease: 'back.out(2.5)' }, '-=0.5')
      .from('.tv__hint', { opacity: 0, duration: 0.6 }, '<')
      .add(repairTimeline(true), '-=0.3');
    return tl;
  }

  /* ---------------- Scroll animations ---------------- */
  function scrollAnimations() {
    // Hero parallax
    gsap.to('.hero__copy', {
      y: -60, opacity: 0.25, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    });
    gsap.to('.hero__visual', {
      yPercent: -14, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    });
    $$('.chip').forEach(function (chip, i) {
      gsap.to(chip, {
        y: -80 - i * 50, ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
      });
    });

    // Floating chips idle motion
    gsap.to('.chip', { yPercent: 35, duration: 2.4, repeat: -1, yoyo: true, ease: 'sine.inOut', stagger: { each: 0.4 } });

    // Marquee: infinite loop that reacts to scroll velocity & direction
    var track = $('.marquee__track');
    if (track) {
      track.innerHTML += track.innerHTML;
      var loop = gsap.to(track, { xPercent: -50, duration: 28, ease: 'none', repeat: -1 });
      loop.totalTime(loop.duration() * 100);
      var dir = 1;
      ScrollTrigger.create({
        start: 0,
        end: 'max',
        onUpdate: function (self) {
          dir = self.direction;
          var boost = Math.min(Math.abs(self.getVelocity()) / 250, 5);
          gsap.to(loop, { timeScale: dir * (1 + boost), duration: 0.2, overwrite: true });
          gsap.to(loop, { timeScale: dir, duration: 1.2, delay: 0.2, ease: 'power2.out' });
        }
      });
    }

    // Section titles: masked line reveal
    $$('.section__title[data-split]').forEach(function (el) {
      if (!SplitText) {
        gsap.from(el, { y: 40, opacity: 0, duration: 0.9, scrollTrigger: { trigger: el, start: 'top 85%' } });
        return;
      }
      SplitText.create(el, {
        type: 'lines,words', mask: 'lines', linesClass: 'split-line', autoSplit: true,
        onSplit: function (self) {
          return gsap.from(self.words, {
            yPercent: 115, duration: 1, stagger: 0.06, ease: 'power4.out',
            scrollTrigger: { trigger: el, start: 'top 88%' }
          });
        }
      });
    });

    $$('.section__lead, .section__head .eyebrow, .remotes__copy .eyebrow').forEach(function (el) {
      gsap.from(el, { y: 24, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
    });

    // Service cards
    var cards = $$('.card');
    gsap.set(cards, { y: 70, opacity: 0, rotationX: -10, transformPerspective: 900 });
    ScrollTrigger.batch(cards, {
      start: 'top 92%',
      once: true,
      onEnter: function (batch) {
        gsap.to(batch, { y: 0, opacity: 1, rotationX: 0, duration: 1, stagger: 0.12, ease: 'power3.out', overwrite: true });
      }
    });

    // Statement: words light up as you scroll
    var statement = $('[data-scrub-text]');
    if (statement && SplitText) {
      var st = SplitText.create(statement, { type: 'words', wordsClass: 'word' });
      gsap.fromTo(st.words, { opacity: 0.12 }, {
        opacity: 1, stagger: 0.1, ease: 'none',
        scrollTrigger: { trigger: statement, start: 'top 80%', end: 'bottom 45%', scrub: true }
      });
    }

    // Remote section
    gsap.from('.remote', {
      y: 140, rotation: 25, opacity: 0, duration: 1.3, ease: 'power3.out',
      scrollTrigger: { trigger: '.remotes__stage', start: 'top 80%' }
    });
    gsap.from('.mini-tv', {
      scale: 0.88, opacity: 0, duration: 1.1, ease: 'power3.out',
      scrollTrigger: { trigger: '.remotes__stage', start: 'top 85%' }
    });
    gsap.from('.remote-req', {
      y: 40, opacity: 0, duration: 0.9, ease: 'power3.out',
      scrollTrigger: { trigger: '.remote-req', start: 'top 90%' }
    });

    // Process: horizontal pinned scroll on desktop, stacked reveal on mobile
    var mm = gsap.matchMedia();
    mm.add('(min-width: 960px)', function () {
      var section = $('.process');
      var track = $('.process__track');
      var bar = $('.process__bar span');
      section.classList.add('is-horizontal');
      var dist = function () { return Math.max(0, track.scrollWidth - window.innerWidth); };
      var tween = gsap.to(track, {
        x: function () { return -dist(); },
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: function () { return '+=' + dist(); },
          pin: true,
          scrub: 0.8,
          invalidateOnRefresh: true,
          onUpdate: function (self) { if (bar) bar.style.transform = 'scaleX(' + self.progress.toFixed(4) + ')'; }
        }
      });
      $$('.step', track).forEach(function (step) {
        gsap.from(step, {
          y: 60, rotation: 4, opacity: 0, duration: 0.8, ease: 'power3.out',
          scrollTrigger: { trigger: step, containerAnimation: tween, start: 'left 92%' }
        });
      });
      return function () { section.classList.remove('is-horizontal'); };
    });
    mm.add('(max-width: 959px)', function () {
      var steps = $$('.step');
      gsap.set(steps, { y: 50, opacity: 0 });
      ScrollTrigger.batch(steps, {
        start: 'top 90%',
        once: true,
        onEnter: function (batch) { gsap.to(batch, { y: 0, opacity: 1, duration: 0.8, stagger: 0.1, ease: 'power3.out' }); }
      });
    });

    // Contact
    var infos = $$('.contact .info-card, .contact .map');
    gsap.set(infos, { y: 50, opacity: 0 });
    ScrollTrigger.batch(infos, {
      start: 'top 92%',
      once: true,
      onEnter: function (batch) { gsap.to(batch, { y: 0, opacity: 1, duration: 0.9, stagger: 0.1, ease: 'power3.out' }); }
    });

    gsap.from('.footer__inner > *', {
      y: 30, opacity: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out',
      scrollTrigger: { trigger: '.footer', start: 'top 95%' }
    });
  }

  /* ---------------- Pointer niceties ---------------- */
  function pointerEffects() {
    // Button light follows pointer
    $$('.btn').forEach(function (btn) {
      btn.addEventListener('pointermove', function (e) {
        var r = btn.getBoundingClientRect();
        btn.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        btn.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });

    if (!finePointer) return;

    // Magnetic buttons
    $$('.magnetic').forEach(function (el) {
      var xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
      var yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.3);
        yTo((e.clientY - r.top - r.height / 2) * 0.4);
      });
      el.addEventListener('pointerleave', function () {
        gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.35)' });
      });
    });

    // 3D tilt cards
    $$('[data-tilt]').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;
        var py = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mx', px * 100 + '%');
        card.style.setProperty('--my', py * 100 + '%');
        gsap.to(card, { rotationY: (px - 0.5) * 12, rotationX: -(py - 0.5) * 12, transformPerspective: 900, duration: 0.5, ease: 'power2.out' });
      });
      card.addEventListener('pointerleave', function () {
        gsap.to(card, { rotationY: 0, rotationX: 0, duration: 0.8, ease: 'elastic.out(1, 0.5)' });
      });
    });

    // Custom cursor
    var cursor = $('.cursor');
    if (cursor) {
      root.classList.add('has-cursor');
      var dot = $('.cursor__dot', cursor);
      var ring = $('.cursor__ring', cursor);
      gsap.set([dot, ring], { x: -100, y: -100 });
      var dx = gsap.quickTo(dot, 'x', { duration: 0.1 });
      var dy = gsap.quickTo(dot, 'y', { duration: 0.1 });
      var rxq = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3' });
      var ryq = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3' });
      window.addEventListener('pointermove', function (e) {
        dx(e.clientX); dy(e.clientY); rxq(e.clientX); ryq(e.clientY);
        var hover = e.target.closest && e.target.closest('a, button, [data-tilt], input, select, textarea, label');
        cursor.classList.toggle('is-hover', !!hover);
      }, { passive: true });
      document.addEventListener('pointerleave', function () { gsap.to([dot, ring], { opacity: 0, duration: 0.2 }); });
      document.addEventListener('pointerenter', function () { gsap.to([dot, ring], { opacity: 1, duration: 0.2 }); });
    }
  }

  /* ---------------- Boot ---------------- */
  if (reduceMotion) {
    if (preloader) preloader.remove();
    // Show the repaired TV immediately and keep everything static.
    gsap.set([tvPicture, tvFixed], { opacity: 1, clearProps: 'transform' });
    $$('.marquee__track').forEach(function (t) { t.style.flexWrap = 'wrap'; t.style.width = 'auto'; t.style.justifyContent = 'center'; });
    return;
  }

  primeBrokenTV();
  if (lenis) lenis.stop();
  fontsReady().then(function () {
    heroIntro();
    // Let the page scroll once the preloader has cleared
    gsap.delayedCall(preloader ? 1.6 : 0, function () { if (lenis && !menuOpen) lenis.start(); });
    scrollAnimations();
    pointerEffects();
    ScrollTrigger.refresh();
  });
})();
