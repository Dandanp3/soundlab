/* =========================================================
   Mídia 3 — Editor de áudio (antes / depois)
   Passa-altas, redução de ruído espectral, fades, cortes e normalização.
   ========================================================= */

const AU = { orig: null, proc: null };

/* FFT radix-2 in-place */
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang), h = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < h; k++) {
        const a = i + k, b = a + h, tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti;
        re[a] += tr; im[a] += ti;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}

/* Redução de ruído por subtração espectral:
   1) usa os 10% de quadros mais silenciosos para estimar o perfil do ruído;
   2) em cada quadro, atenua as frequências proporcionalmente a esse perfil. */
function denoise(x, amt) {
  const N = 1024, H = 256, w = new Float32Array(N);
  for (let i = 0; i < N; i++) w[i] = .5 - .5 * Math.cos(2 * Math.PI * i / N);   // janela de Hann

  const L = x.length + 2 * N, p = new Float32Array(L);
  p.set(x, N);
  const nF = Math.floor((L - N) / H) + 1;
  const re = new Float32Array(N), im = new Float32Array(N), noise = new Float32Array(N), en = new Float32Array(nF);

  for (let f = 0; f < nF; f++) { let s = 0; for (let i = 0; i < N; i++) { const v = p[f * H + i]; s += v * v; } en[f] = s; }
  let idx = [];
  for (let f = 0; f < nF; f++) if (f * H >= N && f * H <= x.length) idx.push(f);
  if (!idx.length) idx = [...Array(nF).keys()];
  idx.sort((a, b) => en[a] - en[b]);
  idx = idx.slice(0, Math.max(1, Math.ceil(idx.length * .1)));

  for (const f of idx) {
    for (let i = 0; i < N; i++) { re[i] = p[f * H + i] * w[i]; im[i] = 0; }
    fft(re, im);
    for (let k = 0; k < N; k++) noise[k] += Math.hypot(re[k], im[k]) / idx.length;
  }

  const out = new Float32Array(L), ws = new Float32Array(L), alpha = 1 + amt * 2, floor = 10 ** (-amt * 30 / 20);
  for (let f = 0; f < nF; f++) {
    const o = f * H;
    for (let i = 0; i < N; i++) { re[i] = p[o + i] * w[i]; im[i] = 0; }
    fft(re, im);
    for (let k = 0; k < N; k++) {
      const m = Math.hypot(re[k], im[k]) + 1e-12, g = Math.max(floor, 1 - alpha * noise[k] / m);
      re[k] *= g; im[k] = -im[k] * g;   // conjugado: a próxima FFT funciona como inversa
    }
    fft(re, im);
    for (let i = 0; i < N; i++) { out[o + i] += re[i] / N * w[i]; ws[o + i] += w[i] * w[i]; }
  }

  const r = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) { const j = i + N; r[i] = ws[j] > 1e-3 ? out[j] / ws[j] : 0; }
  return r;
}

function drawWave(id, b, col) {
  const c = $(id), g = c.getContext('2d'), W = c.width, H = c.height;
  g.clearRect(0, 0, W, H);
  g.strokeStyle = 'rgba(128,128,128,.35)';
  g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();
  if (!b) return;
  const d = b.getChannelData(0), step = d.length / W;
  g.fillStyle = col;
  for (let x = 0; x < W; x++) {
    let mn = 1, mx = -1;
    const s = Math.floor(x * step), e = Math.max(s + 1, Math.floor((x + 1) * step));
    for (let i = s; i < e && i < d.length; i++) { const v = d[i]; if (v < mn) mn = v; if (v > mx) mx = v; }
    if (mx >= mn) g.fillRect(x, (1 - mx) * H / 2, 1, Math.max(1, (mx - mn) * H / 2));
  }
}

function aStats(b) {
  let pk = 0, ss = 0, n = 0;
  for (let c = 0; c < b.numberOfChannels; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < d.length; i++) { const v = d[i], a = v < 0 ? -v : v; if (a > pk) pk = a; ss += v * v; }
    n += d.length;
  }
  const canais = b.numberOfChannels === 1 ? 'mono' : b.numberOfChannels === 2 ? 'estéreo' : b.numberOfChannels + ' canais';
  return `${b.duration.toFixed(2)} s · ${b.sampleRate} Hz · ${canais} · pico ${dBf(pk)} dBFS · RMS ${dBf(Math.sqrt(ss / n))} dBFS · WAV 16 bits ≈ ${fmtB(b.length * b.numberOfChannels * 2 + 44)}`;
}

const ACTL = ['ahp', 'anr', 'afi', 'afo', 'ats', 'ate', 'atg'];

function aLabels() {
  $('#vahp').textContent = +$('#ahp').value || 'desligado ';
  $('#vanr').textContent = $('#anr').value;
  $('#vafi').textContent = (+$('#afi').value).toFixed(1);
  $('#vafo').textContent = (+$('#afo').value).toFixed(1);
  $('#vats').textContent = (+$('#ats').value).toFixed(2);
  $('#vate').textContent = (+$('#ate').value).toFixed(2);
  $('#vatg').textContent = $('#atg').value;
}

/* Espera o usuário parar de mexer no controle antes de reprocessar */
let aGen = 0, aT;
function schedAudio() { aLabels(); clearTimeout(aT); aT = setTimeout(procAudio, 250); }
ACTL.forEach(k => $('#' + k).oninput = schedAudio);
$('#anorm').onchange = schedAudio;

async function procAudio() {
  const b = AU.orig;
  if (!b) return;
  const my = ++aGen;
  stopBuf();
  $('#ast').textContent = 'Processando…';
  await new Promise(r => setTimeout(r, 20));
  if (my !== aGen) return;

  const sr = b.sampleRate, ch = b.numberOfChannels;
  const s0 = Math.round(+$('#ats').value * sr), s1 = b.length - Math.round(+$('#ate').value * sr), len = s1 - s0;
  if (len < sr * .05) { $('#ast').innerHTML = '<span class="warn">Os cortes são maiores que o áudio. Diminua “Cortar início/fim”.</span>'; return; }

  // 1. Corte
  let data = [...Array(ch)].map((_, c) => b.getChannelData(c).slice(s0, s1));

  // 2. Filtro passa-altas
  const hp = +$('#ahp').value;
  if (hp > 0) {
    const oc = new OfflineAudioContext(ch, len, sr), tb = oc.createBuffer(ch, len, sr);
    data.forEach((d, c) => tb.copyToChannel(d, c));
    const s = oc.createBufferSource(), f = oc.createBiquadFilter();
    s.buffer = tb;
    f.type = 'highpass';
    f.frequency.value = hp;
    f.Q.value = .707;
    s.connect(f).connect(oc.destination);
    s.start();
    const r = await oc.startRendering();
    if (my !== aGen) return;
    data = data.map((_, c) => r.getChannelData(c).slice());
  }

  // 3. Redução de ruído
  const nr = +$('#anr').value / 100;
  if (nr > 0) data = data.map(d => denoise(d, nr));

  // 4. Fades
  const fi = Math.min(len, Math.round(+$('#afi').value * sr)), fo = Math.min(len, Math.round(+$('#afo').value * sr));
  data.forEach(d => {
    for (let i = 0; i < fi; i++) d[i] *= i / fi;
    for (let i = 0; i < fo; i++) d[len - 1 - i] *= i / fo;
  });

  // 5. Normalização de pico
  if ($('#anorm').checked) {
    let pk = 0;
    data.forEach(d => { for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > pk) pk = a; } });
    if (pk > 0) {
      const g = 10 ** (+$('#atg').value / 20) / pk;
      data.forEach(d => { for (let i = 0; i < d.length; i++) d[i] *= g; });
    }
  }
  if (my !== aGen) return;

  const out = new AudioBuffer({ numberOfChannels: ch, length: len, sampleRate: sr });
  data.forEach((d, c) => out.copyToChannel(d, c));
  AU.proc = out;
  drawWave('#wB', out, cor('--ac'));
  $('#sB').textContent = aStats(out);
  $('#ast').textContent = `Pronto: ${AU.name}`;
}

async function loadAudio(arrBuf, name) {
  $('#ast').textContent = 'Decodificando…';
  try {
    const dc = new OfflineAudioContext(1, 1, 44100);
    AU.orig = await new Promise((ok, no) => { const pr = dc.decodeAudioData(arrBuf, ok, no); if (pr && pr.catch) pr.catch(no); });
  } catch (e) {
    $('#ast').innerHTML = '<span class="warn">Formato de áudio não suportado por este navegador.</span>';
    return;
  }
  AU.name = name;
  stopBuf();
  const half = Math.max(.05, AU.orig.duration / 2).toFixed(2);
  $('#ats').max = $('#ate').max = half;
  if (+$('#ats').value > half) $('#ats').value = 0;
  if (+$('#ate').value > half) $('#ate').value = 0;
  drawWave('#wA', AU.orig, '#9a948e');
  $('#sA').textContent = aStats(AU.orig);
  aLabels();
  procAudio();
}

$('#faud').onchange = async e => { const f = e.target.files[0]; if (f) loadAudio(await f.arrayBuffer(), f.name); };

/* Exemplo: três notas + chiado + zumbido de 60 Hz */
function demoAudio() {
  const sr = 44100, len = sr * 4;
  const b = new AudioBuffer({ numberOfChannels: 1, length: len, sampleRate: sr }), d = b.getChannelData(0);
  const segs = [[.5, 1.2, 262], [1.6, 2.3, 330], [2.8, 3.5, 392]];
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    let v = .035 * (Math.random() * 2 - 1) + .06 * Math.sin(2 * Math.PI * 60 * t);
    for (const [a, z, f] of segs) if (t >= a && t < z) {
      const e = Math.min(1, (t - a) * 30, (z - t) * 30);
      v += e * .22 * (Math.sin(2 * Math.PI * f * t) + .4 * Math.sin(4 * Math.PI * f * t) + .2 * Math.sin(6 * Math.PI * f * t));
    }
    d[i] = v;
  }
  AU.orig = b;
  AU.name = 'exemplo (tons + chiado + zumbido de 60 Hz)';
  $('#ats').max = $('#ate').max = 2;
  drawWave('#wA', b, '#9a948e');
  $('#sA').textContent = aStats(b);
  aLabels();
  procAudio();
}
$('#ademo').onclick = demoAudio;

$('#pA').onclick = () => AU.orig && playBuf(AU.orig, $('#phA'));
$('#pB').onclick = () => AU.proc && playBuf(AU.proc, $('#phB'));
$('#astop').onclick = stopBuf;

/* Gravação pelo microfone */
let REC = null;
$('#arec').onclick = async () => {
  const btn = $('#arec');
  if (REC) { REC.stop(); return; }
  try {
    const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const mr = new MediaRecorder(st), ch = [];
    mr.ondataavailable = e => ch.push(e.data);
    mr.onstop = async () => {
      st.getTracks().forEach(t => t.stop());
      REC = null;
      btn.textContent = 'Gravar';
      btn.classList.remove('p');
      loadAudio(await new Blob(ch, { type: mr.mimeType }).arrayBuffer(), 'gravação do microfone');
    };
    mr.start();
    REC = mr;
    btn.textContent = 'Parar gravação';
    btn.classList.add('p');
    $('#ast').textContent = 'Gravando… fale ou toque algo e clique em “Parar gravação”.';
  } catch (e) {
    $('#ast').innerHTML = '<span class="warn">Microfone indisponível ou permissão negada.</span>';
  }
};

/* Converte um AudioBuffer em arquivo WAV PCM 16 bits */
function wavBlob(buf) {
  const ch = buf.numberOfChannels, sr = buf.sampleRate, len = buf.length;
  const dv = new DataView(new ArrayBuffer(44 + len * ch * 2));
  const ws = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
  ws(0, 'RIFF'); dv.setUint32(4, 36 + len * ch * 2, true); ws(8, 'WAVE');
  ws(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, ch, true);
  dv.setUint32(24, sr, true); dv.setUint32(28, sr * ch * 2, true); dv.setUint16(32, ch * 2, true); dv.setUint16(34, 16, true);
  ws(36, 'data'); dv.setUint32(40, len * ch * 2, true);
  const cs = [...Array(ch)].map((_, c) => buf.getChannelData(c));
  let o = 44;
  for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) {
    const v = Math.max(-1, Math.min(1, cs[c][i]));
    dv.setInt16(o, v < 0 ? v * 32768 : v * 32767, true);
    o += 2;
  }
  return new Blob([dv], { type: 'audio/wav' });
}
$('#awav').onclick = () => AU.proc && dl(wavBlob(AU.proc), 'audio-tratado.wav');

$('#tone').onclick = () => {
  const a = ctx(), o = a.createOscillator(), g = a.createGain();
  o.frequency.value = 440;
  g.gain.setValueAtTime(.2, a.currentTime);
  g.gain.setTargetAtTime(0, a.currentTime + .9, .03);
  o.connect(g).connect(a.destination);
  o.start();
  o.stop(a.currentTime + 1.1);
};

demoAudio();
