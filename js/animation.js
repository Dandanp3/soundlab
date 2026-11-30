/* =========================================================
   Mídia 6 — Animação da propagação da onda sonora
   Um "alto-falante" (barra à esquerda) vibra e empurra as partículas.
   ========================================================= */

(function () {
  const c = $('#an'), g = c.getContext('2d');
  let t = 0;

  (function loop() {
    const W = c.width, H = c.height;
    const sp = +$('#sp').value, fr = +$('#fr').value, am = +$('#am').value;
    const ac = cor('--ac'), tx = cor('--tx');
    t += sp * .03;
    g.clearRect(0, 0, W, H);

    g.fillStyle = ac;
    for (let x = 20; x < W; x += 14) {
      const y = H / 2 + Math.sin(x * fr * .012 - t) * am * Math.max(.3, 1 - x / W * .6);
      g.beginPath();
      g.arc(x, y, 4, 0, 7);
      g.fill();
    }

    const k = Math.sin(-t) * 4;
    g.fillStyle = tx;
    g.fillRect(k + 2, H / 2 - 30, 8, 60);
    requestAnimationFrame(loop);
  })();
})();
