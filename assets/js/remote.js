/* Interactive remote control that drives the mini TV in the
   "All remotes are available" section. Works without GSAP. */
(function () {
  'use strict';

  var tv = document.querySelector('[data-mini-tv]');
  var remote = document.querySelector('.remote');
  if (!tv || !remote) return;

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var channels = Array.prototype.slice.call(tv.querySelectorAll('.channel'));
  var noiseCanvas = tv.querySelector('.mini-tv__noise');
  var osdCh = tv.querySelector('.osd-ch');
  var osdVol = tv.querySelector('.osd-vol');
  var volBar = tv.querySelector('.osd-vol__bar span');
  var status = document.querySelector('[data-tv-status]');
  var ir = remote.querySelector('.remote__ir');
  var noise = window.SE && window.SE.createNoise ? window.SE.createNoise(noiseCanvas) : null;

  var state = { ch: 1, vol: 12, maxVol: 20, on: true, muted: false };
  var volTimer, irTimer, staticTimer;

  var autoSurf = false;
  function announce(msg) {
    if (status && !autoSurf) status.textContent = msg;
  }

  function channelLabel(n) {
    var el = channels[n - 1];
    return el ? el.querySelector('strong').textContent + ', ' + el.querySelector('span:last-child').textContent : '';
  }

  function flashStatic(ms) {
    if (!noise || reduceMotion) return;
    noiseCanvas.style.opacity = '1';
    noise.start();
    clearTimeout(staticTimer);
    staticTimer = setTimeout(function () {
      noise.stop();
      noiseCanvas.style.opacity = '0';
    }, ms);
  }

  function setChannel(n) {
    var count = channels.length;
    n = ((n - 1 + count) % count) + 1;
    state.ch = n;
    flashStatic(220);
    channels.forEach(function (c, i) { c.classList.toggle('is-active', i === n - 1); });
    osdCh.textContent = 'CH ' + String(n).padStart(2, '0');
    var active = channels[n - 1];
    if (window.gsap && !reduceMotion) {
      window.gsap.fromTo(active.children, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.05, ease: 'power3.out', delay: 0.15 });
    }
    announce('Channel ' + n + ': ' + channelLabel(n));
  }

  function showVolume() {
    volBar.style.width = (state.vol / state.maxVol) * 100 + '%';
    osdVol.style.opacity = '1';
    clearTimeout(volTimer);
    volTimer = setTimeout(function () { osdVol.style.opacity = '0'; }, 1400);
  }

  function setVolume(delta) {
    state.vol = Math.max(0, Math.min(state.maxVol, state.vol + delta));
    if (state.muted) toggleMute();
    showVolume();
    announce('Volume ' + state.vol);
  }

  function toggleMute() {
    state.muted = !state.muted;
    tv.classList.toggle('is-muted', state.muted);
    announce(state.muted ? 'Muted' : 'Sound on');
  }

  function togglePower() {
    state.on = !state.on;
    tv.classList.toggle('is-off', !state.on);
    if (state.on) setChannel(state.ch);
    announce(state.on ? 'TV on' : 'TV off');
  }

  function fireIR() {
    ir.classList.add('is-firing');
    clearTimeout(irTimer);
    irTimer = setTimeout(function () { ir.classList.remove('is-firing'); }, 140);
  }

  function press(key) {
    fireIR();
    if (key === 'power') return togglePower();
    if (!state.on) {
      // any key wakes the TV, like a real set
      return togglePower();
    }
    if (key === 'mute') return toggleMute();
    if (key === 'vol+') return setVolume(1);
    if (key === 'vol-') return setVolume(-1);
    if (key === 'ch+') return setChannel(state.ch + 1);
    if (key === 'ch-') return setChannel(state.ch - 1);
    if (/^\d$/.test(key)) return setChannel(parseInt(key, 10));
  }

  var userTookOver = false;
  remote.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-key]');
    if (!btn) return;
    userTookOver = true;
    press(btn.getAttribute('data-key'));
  });

  // Keyboard shortcuts while focus is inside the remote
  var keyMap = { ArrowUp: 'ch+', ArrowRight: 'vol+', ArrowDown: 'ch-', ArrowLeft: 'vol-', m: 'mute', p: 'power' };
  remote.addEventListener('keydown', function (e) {
    var key = keyMap[e.key] || (/^[1-6]$/.test(e.key) ? e.key : null);
    if (!key) return;
    e.preventDefault();
    userTookOver = true;
    var btn = remote.querySelector('[data-key="' + key + '"]');
    if (btn) {
      btn.classList.add('is-pressed');
      setTimeout(function () { btn.classList.remove('is-pressed'); }, 120);
    }
    press(key);
  });

  // Swipe on the mini TV to change channel (mobile nicety)
  var sx = null;
  tv.addEventListener('pointerdown', function (e) { sx = e.clientX; });
  tv.addEventListener('pointerup', function (e) {
    if (sx === null) return;
    var dx = e.clientX - sx;
    sx = null;
    if (Math.abs(dx) > 40) press(dx < 0 ? 'ch+' : 'ch-');
  });

  // Auto-surf a couple of channels the first time the section is seen
  if (!reduceMotion && 'IntersectionObserver' in window) {
    var surfed = false;
    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting || surfed) return;
      surfed = true;
      io.disconnect();
      var steps = [2, 3, 4, 1];
      steps.forEach(function (ch, i) {
        setTimeout(function () {
          if (userTookOver) return;
          var btn = remote.querySelector('[data-key="' + ch + '"]');
          if (btn) {
            btn.classList.add('is-pressed');
            setTimeout(function () { btn.classList.remove('is-pressed'); }, 140);
          }
          autoSurf = true;
          press(String(ch));
          autoSurf = false;
        }, 900 + i * 1100);
      });
    }, { threshold: 0.5 });
    io.observe(tv);
  }
})();
