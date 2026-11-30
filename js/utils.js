/* =========================================================
   Utilidades compartilhadas por todos os módulos
   ========================================================= */

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

/* Lê uma cor definida no CSS (ex.: cor('--ac')), para os desenhos em canvas
   seguirem o mesmo tema da página (claro ou escuro). */
const cor = nome => getComputedStyle(document.documentElement).getPropertyValue(nome).trim();

/* Contexto de áudio único, criado sob demanda (navegadores exigem um clique antes). */
let AC;
function ctx() {
  AC = AC || new (window.AudioContext || window.webkitAudioContext)();
  if (AC.state === 'suspended') AC.resume();
  return AC;
}

/* Faz o download de um Blob com o nome indicado. */
function dl(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/* Formatação */
const fmtB = b => b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : (b / 1048576).toFixed(2) + ' MB';
const fmtT = s => { s = Math.max(0, s); const m = Math.floor(s / 60); return m + ':' + (s % 60).toFixed(1).padStart(4, '0'); };
const dBf = v => v > 0 ? (20 * Math.log10(v)).toFixed(1) : '-∞';

/* Notas musicais: número MIDI -> frequência e nome */
const mf = m => 440 * 2 ** ((m - 69) / 12);
const NN = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const nName = m => NN[m % 12] + (Math.floor(m / 12) - 1);

/* ---------- Reprodução de AudioBuffer com cursor de posição ---------- */
let cur = null;

function playBuf(buf, ph) {
  stopBuf();
  const a = ctx(), s = a.createBufferSource();
  s.buffer = buf;
  s.connect(a.destination);
  s.start();
  cur = { s, ph, t0: a.currentTime, dur: buf.duration };
  if (ph) ph.style.display = 'block';
  s.onended = () => { if (cur && cur.s === s) stopBuf(); };
  phLoop();
}

function stopBuf() {
  if (!cur) return;
  const c = cur;
  cur = null;
  try { c.s.stop(); } catch (e) {}
  if (c.ph) c.ph.style.display = 'none';
}

function phLoop() {
  if (!cur) return;
  if (cur.ph) cur.ph.style.left = Math.min(100, (AC.currentTime - cur.t0) / cur.dur * 100) + '%';
  requestAnimationFrame(phLoop);
}
