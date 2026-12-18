/* TV static generator for small canvases (scaled up with CSS). */
(function () {
  'use strict';

  function createNoise(canvas) {
    var ctx = canvas.getContext('2d');
    var w = canvas.width;
    var h = canvas.height;
    var img = ctx.createImageData(w, h);
    var buf = new Uint32Array(img.data.buffer);
    var raf = 0;
    var running = false;
    var frame = 0;

    function draw() {
      var roll = (frame * 3) % h;
      for (var y = 0; y < h; y++) {
        // A brighter rolling band makes the static feel like an analog signal.
        var band = Math.abs(y - roll) < 6 ? 60 : 0;
        for (var x = 0; x < w; x++) {
          var v = (Math.random() * 200 + band) | 0;
          if (v > 255) v = 255;
          buf[y * w + x] = (255 << 24) | (v << 16) | (v << 8) | v;
        }
      }
      ctx.putImageData(img, 0, 0);
    }

    function loop() {
      frame++;
      // ~30fps is plenty for static and halves the CPU cost.
      if (frame % 2 === 0) draw();
      if (running) raf = requestAnimationFrame(loop);
    }

    return {
      start: function () {
        if (running) return;
        running = true;
        draw();
        raf = requestAnimationFrame(loop);
      },
      stop: function () {
        running = false;
        cancelAnimationFrame(raf);
      },
      once: draw
    };
  }

  window.SE = window.SE || {};
  window.SE.createNoise = createNoise;
})();
