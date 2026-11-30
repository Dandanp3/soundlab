/* =========================================================
   Sequenciador MIDI (piano roll de 16 tempos) + exportação .mid
   ========================================================= */

const STEPS = 16, TOP = 72, ROWS = 13, LW = 40, CW = (800 - LW) / STEPS, RH = 22;
const SEQ = Array.from({ length: STEPS }, () => new Set());
const DEF = [[0,60],[1,62],[2,64],[3,65],[4,67],[6,67],[7,69],[8,67],[10,65],[11,64],[12,62],[13,60]];
let SQ = null;   // estado da reprodução

function seqDefault() {
  SEQ.forEach(s => s.clear());
  DEF.forEach(([s, n]) => SEQ[s].add(n));
  seqDraw();
  seqInfo();
}

function seqDraw(act = -1) {
  const c = $('#roll'), g = c.getContext('2d');
  g.clearRect(0, 0, 800, 286);
  g.font = '11px system-ui';
  g.textBaseline = 'middle';

  // Linhas das notas (teclas pretas mais escuras)
  for (let r = 0; r < ROWS; r++) {
    const m = TOP - r, blk = NN[m % 12].includes('#');
    g.fillStyle = blk ? 'rgba(128,128,128,.14)' : 'rgba(128,128,128,.04)';
    g.fillRect(LW, r * RH, 800 - LW, RH);
    g.fillStyle = '#888';
    g.fillText(nName(m), 4, r * RH + RH / 2);
  }

  // Coluna tocando agora
  if (act >= 0) {
    g.fillStyle = 'rgba(128,128,128,.18)';
    g.fillRect(LW + act * CW, 0, CW, 286);
  }

  // Grade (linha mais grossa a cada 4 tempos)
  g.strokeStyle = 'rgba(128,128,128,.3)';
  for (let s = 0; s <= STEPS; s++) {
    g.beginPath();
    g.moveTo(LW + s * CW + .5, 0);
    g.lineTo(LW + s * CW + .5, 286);
    g.lineWidth = s % 4 ? 1 : 2;
    g.stroke();
  }

  // Notas
  const ac = cor('--ac'), tx = cor('--tx');
  SEQ.forEach((set, s) => set.forEach(m => {
    const r = TOP - m;
    g.fillStyle = s === act ? tx : ac;
    g.fillRect(LW + s * CW + 3, r * RH + 3, CW - 6, RH - 6);
  }));
}

function seqInfo() {
  const n = SEQ.reduce((a, s) => a + s.size, 0), bytes = midiWrite().length, dur = STEPS * 60 / +$('#tempo').value;
  $('#sinfo').innerHTML = `${n} notas · ${dur.toFixed(1)} s · arquivo .mid: <b>${fmtB(bytes)}</b> · o mesmo trecho em WAV 44,1 kHz/16 bits/estéreo: <b>${fmtB(Math.round(dur * 44100 * 4))}</b>`;
}

/* Clique na grade liga/desliga a nota */
$('#roll').onclick = e => {
  const c = e.target, r = c.getBoundingClientRect();
  const x = (e.clientX - r.left) * 800 / r.width, y = (e.clientY - r.top) * 286 / r.height;
  if (x < LW) return;
  const s = Math.min(STEPS - 1, Math.floor((x - LW) / CW)), m = TOP - Math.min(ROWS - 1, Math.floor(y / RH));
  if (SEQ[s].has(m)) SEQ[s].delete(m);
  else {
    SEQ[s].add(m);
    const a = ctx();
    voice(a, a.destination, m, a.currentTime + .01, .25, .8, $('#inst').value);
  }
  seqDraw(SQ ? SQ.act : -1);
  seqInfo();
};

/* Reprodução com agendamento antecipado (lookahead) para manter o ritmo preciso */
function seqPlay() {
  seqStop();
  const a = ctx(), m = a.createGain();
  m.gain.value = .6;
  m.connect(a.destination);
  SQ = { m, next: a.currentTime + .06, step: 0, q: [], act: -1, end: 0 };

  SQ.timer = setInterval(() => {
    if (!SQ) return;
    const beat = 60 / +$('#tempo').value;
    while (!SQ.end && SQ.next < a.currentTime + .12) {
      const st = SQ.step;
      SEQ[st].forEach(n => voice(a, m, n, SQ.next, beat * .9, .8, $('#inst').value));
      SQ.q.push([SQ.next, st]);
      SQ.next += beat;
      if (++SQ.step >= STEPS) {
        if ($('#sloop').checked) SQ.step = 0;
        else SQ.end = SQ.next;
      }
    }
    if (SQ.end && a.currentTime > SQ.end) seqStop();
  }, 25);

  (function anim() {
    if (!SQ) return;
    const now = a.currentTime;
    while (SQ.q.length && SQ.q[0][0] <= now) { SQ.act = SQ.q.shift()[1]; seqDraw(SQ.act); }
    requestAnimationFrame(anim);
  })();
}

function seqStop() {
  if (!SQ) return;
  clearInterval(SQ.timer);
  const m = SQ.m;
  m.gain.setTargetAtTime(0, AC.currentTime, .02);
  setTimeout(() => m.disconnect(), 200);
  SQ = null;
  seqDraw();
}

$('#play').onclick = seqPlay;
$('#sstop').onclick = seqStop;
$('#sclr').onclick = () => { SEQ.forEach(s => s.clear()); seqDraw(); seqInfo(); };
$('#sdef').onclick = seqDefault;
$('#tempo').oninput = e => { $('#vt').textContent = e.target.value; seqInfo(); };

/* ---------- Gera um arquivo MIDI (SMF formato 0) ---------- */
const PROG = { sine: 0, square: 80, sawtooth: 81, triangle: 73 };

function midiWrite() {
  const ppq = 480, bpm = +$('#tempo').value, ev = [];
  SEQ.forEach((set, i) => set.forEach(n => {
    ev.push([i * ppq, 0x90, n, 100]);
    ev.push([i * ppq + Math.round(ppq * .9), 0x80, n, 0]);
  }));
  ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]);

  const vlq = v => { const b = [v & 127]; while (v >>= 7) b.unshift((v & 127) | 128); return b; };
  const tp = Math.round(6e7 / bpm);
  const trk = [0, 0xFF, 0x51, 3, (tp >> 16) & 255, (tp >> 8) & 255, tp & 255, 0, 0xC0, PROG[$('#inst').value]];
  let last = 0;
  ev.forEach(([t, s, n, v]) => { trk.push(...vlq(t - last), s, n, v); last = t; });
  trk.push(0, 0xFF, 0x2F, 0);

  const L = trk.length, str = s => [...s].map(c => c.charCodeAt(0));
  return new Uint8Array([
    ...str('MThd'), 0, 0, 0, 6, 0, 0, 0, 1, ppq >> 8, ppq & 255,
    ...str('MTrk'), (L >>> 24) & 255, (L >> 16) & 255, (L >> 8) & 255, L & 255,
    ...trk
  ]);
}

$('#smid').onclick = () => dl(new Blob([midiWrite()], { type: 'audio/midi' }), 'sequencia.mid');
$('#inst').onchange = seqInfo;
seqDefault();
