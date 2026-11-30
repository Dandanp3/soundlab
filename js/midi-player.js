/* =========================================================
   Leitor de arquivos MIDI (SMF formato 0/1) e player
   ========================================================= */

function parseMidi(buf) {
  const d = new DataView(buf);
  let p = 0;
  const str = n => { let s = ''; for (let i = 0; i < n; i++) s += String.fromCharCode(d.getUint8(p++)); return s; };
  const u32 = () => { const v = d.getUint32(p); p += 4; return v; };
  const u16 = () => { const v = d.getUint16(p); p += 2; return v; };
  const u8 = () => d.getUint8(p++);
  const vlq = () => { let v = 0, b; do { b = u8(); v = v * 128 + (b & 127); } while (b & 128); return v; };

  if (str(4) !== 'MThd') throw Error('não é um arquivo MIDI válido');
  const hl = u32(), fmt = u16(), nt = u16(), div = u16();
  p = 8 + hl;
  if (div & 0x8000) throw Error('divisão de tempo SMPTE não suportada');

  const ev = [];
  let name = '';
  for (let k = 0; k < nt && p + 8 <= d.byteLength; k++) {
    let id = str(4), len = u32();
    while (id !== 'MTrk' && p + len + 8 <= d.byteLength) { p += len; id = str(4); len = u32(); }
    const end = Math.min(p + len, d.byteLength);
    let tick = 0, rs = 0;
    while (p < end) {
      tick += vlq();
      let st = d.getUint8(p);
      if (st & 0x80) p++; else st = rs;   // running status
      if (st === 0xFF) {
        const ty = u8(), l = vlq();
        if (ty === 0x51) ev.push({ tick, tempo: (d.getUint8(p) << 16) | (d.getUint8(p + 1) << 8) | d.getUint8(p + 2) });
        else if (ty === 3 && !name) { for (let i = 0; i < l; i++) name += String.fromCharCode(d.getUint8(p + i)); }
        p += l;
      } else if (st === 0xF0 || st === 0xF7) {
        p += vlq();
      } else {
        rs = st;
        const ty = st & 0xF0, ch = st & 15, a = u8(), b = (ty === 0xC0 || ty === 0xD0) ? 0 : u8();
        if (ty === 0x90 && b > 0) ev.push({ tick, on: 1, ch, n: a, v: b });
        else if (ty === 0x80 || ty === 0x90) ev.push({ tick, on: 0, ch, n: a });
      }
    }
    p = end;
  }

  ev.sort((a, b) => a.tick - b.tick || (a.tempo ? -1 : 0) - (b.tempo ? -1 : 0) || (a.on === 0 ? -1 : 0) - (b.on === 0 ? -1 : 0));

  // Converte ticks em segundos, respeitando as mudanças de andamento
  let tempo = 500000, lt = 0, sec = 0, bpm0 = null;
  const open = {}, notes = [], chs = new Set();
  ev.forEach(e => {
    sec += (e.tick - lt) * tempo / 1e6 / div;
    lt = e.tick;
    if (e.tempo) { tempo = e.tempo; if (bpm0 === null && e.tick === 0) bpm0 = 6e7 / tempo; return; }
    const key = e.ch * 128 + e.n;
    if (e.on) { (open[key] = open[key] || []).push({ n: e.n, ch: e.ch, v: e.v, t: sec }); chs.add(e.ch + 1); }
    else if (open[key] && open[key].length) { const o = open[key].shift(); o.d = sec - o.t; notes.push(o); }
  });
  Object.values(open).flat().forEach(o => { o.d = Math.max(.1, sec - o.t); notes.push(o); });
  notes.sort((a, b) => a.t - b.t);

  const dur = notes.reduce((m, n) => Math.max(m, n.t + n.d), 0);
  return { notes, dur, fmt, nt, div, bpm: bpm0 || 6e7 / 500000, chs: [...chs].sort((a, b) => a - b), name };
}

/* ---------- Player ---------- */
const MP = { song: null, timer: 0, master: null };

function mpLoad(song, size, label) {
  mpStop();
  MP.song = song;
  $('#mplay').disabled = !song.notes.length;

  // Pré-desenha o "piano roll" do arquivo em um canvas fora da tela
  const c = document.createElement('canvas');
  c.width = 800; c.height = 200;
  const g = c.getContext('2d');
  const ns = song.notes.filter(n => n.ch !== 9);
  const lo = Math.min(...ns.map(n => n.n), 60) - 1, hi = Math.max(...ns.map(n => n.n), 72) + 1, D = song.dur || 1;
  song.notes.forEach(n => {
    const x = n.t / D * 800, w = Math.max(2, n.d / D * 800);
    if (n.ch === 9) { g.fillStyle = '#888'; g.fillRect(x, 194, 2, 6); }
    else {
      const y = 190 - (n.n - lo) / (hi - lo) * 185;
      g.fillStyle = `hsl(${(20 + n.ch * 40) % 360},65%,${42 + n.v / 127 * 12}%)`;
      g.fillRect(x, y, w, 3);
    }
  });
  MP.img = c;
  mpDraw(-1);

  $('#minfo').innerHTML = `<b>${label}</b>${song.name ? ' — “' + song.name.replace(/[<>&]/g, '') + '”' : ''} · formato ${song.fmt} · ${song.nt} faixa(s) · ${song.div} PPQ · ${Math.round(song.bpm)} BPM inicial · ${song.notes.length} notas · canais ${song.chs.join(', ') || '—'} · ${fmtT(song.dur)}<br>Tamanho do .mid: <b>${fmtB(size)}</b> · equivalente em WAV 44,1 kHz/16 bits/estéreo: <b>${fmtB(Math.round(song.dur * 44100 * 4))}</b>`;
}

function mpDraw(t) {
  const c = $('#mroll'), g = c.getContext('2d');
  g.clearRect(0, 0, 800, 200);
  if (MP.img) g.drawImage(MP.img, 0, 0);
  if (t >= 0 && MP.song) {
    const x = t / (MP.song.dur || 1) * 800;
    g.fillStyle = cor('--no');
    g.fillRect(x, 0, 2, 200);
  }
}

function mpPlay() {
  mpStop();
  if (!MP.song) return;
  const a = ctx(), m = a.createGain(), comp = a.createDynamicsCompressor();
  m.gain.value = .5;
  m.connect(comp).connect(a.destination);
  Object.assign(MP, { master: m, comp, t0: a.currentTime + .1, ptr: 0 });
  const notes = MP.song.notes, type = () => $('#minst').value;

  MP.timer = setInterval(() => {
    const now = a.currentTime - MP.t0;
    while (MP.ptr < notes.length && notes[MP.ptr].t < now + 1) {
      const n = notes[MP.ptr++], t = MP.t0 + n.t;
      if (t < a.currentTime - .05) continue;
      n.ch === 9 ? drum(a, m, n.n, t, n.v / 127) : voice(a, m, n.n, t, Math.max(.05, n.d), n.v / 127, type());
    }
    if (MP.ptr >= notes.length && now > MP.song.dur + .5) mpStop();
  }, 50);

  (function anim() {
    if (!MP.timer) return;
    mpDraw(a.currentTime - MP.t0);
    requestAnimationFrame(anim);
  })();
}

function mpStop() {
  clearInterval(MP.timer);
  MP.timer = 0;
  if (MP.master) {
    const m = MP.master, c = MP.comp;
    m.gain.setTargetAtTime(0, AC.currentTime, .02);
    setTimeout(() => { m.disconnect(); c.disconnect(); }, 200);
    MP.master = null;
  }
  mpDraw(-1);
}

$('#mplay').onclick = mpPlay;
$('#mstop').onclick = mpStop;

$('#mf').onchange = async e => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    const song = parseMidi(await f.arrayBuffer());
    mpLoad(song, f.size, f.name);
    const a = $('#ml');
    a.href = URL.createObjectURL(f);
    a.download = f.name;
    a.style.display = 'inline';
    a.textContent = 'Baixar ' + f.name;
  } catch (err) {
    $('#minfo').innerHTML = `<span class="warn">Erro ao ler o arquivo: ${err.message}</span>`;
  }
};

$('#mseq').onclick = () => {
  const b = midiWrite();
  mpLoad(parseMidi(b.buffer), b.length, 'sequencia.mid (do Sequenciador)');
};
