/* =========================================================
   Mídia 1 — Editor de imagem matricial (antes / depois)
   ========================================================= */

const IMG = { src: null, med: [], lv: null };

function loadImg(url) {
  const im = new Image();
  im.onload = () => {
    // Limita o maior lado a 1200 px para o processamento ficar rápido
    let w = im.naturalWidth, h = im.naturalHeight;
    const s = Math.min(1, 1200 / Math.max(w, h));
    w = Math.max(1, Math.round(w * s));
    h = Math.max(1, Math.round(h * s));

    const A = $('#cA'), B = $('#cB');
    A.width = B.width = w;
    A.height = B.height = h;
    const g = A.getContext('2d');
    g.drawImage(im, 0, 0, w, h);

    IMG.src = g.getImageData(0, 0, w, h);
    IMG.med = [IMG.src.data];
    IMG.lv = levels(IMG.src.data);
    IMG.orig = `${im.naturalWidth}×${im.naturalHeight}`;
    $('#ba').style.aspectRatio = w + '/' + h;
    procImg();
  };
  im.onerror = () => $('#iinfo').innerHTML = '<span class="warn">Não foi possível abrir esta imagem.</span>';
  im.src = url;
}

/* Auto-níveis: encontra o preto e o branco reais de cada canal (ignorando 0,5% das pontas) */
function levels(d) {
  const H = [0, 1, 2].map(() => new Uint32Array(256)), n = d.length / 4;
  for (let i = 0; i < d.length; i += 4) { H[0][d[i]]++; H[1][d[i + 1]]++; H[2][d[i + 2]]++; }
  return H.map(h => {
    let lo = 0, hi = 255, s = 0;
    while (lo < 255 && (s += h[lo]) < n * .005) lo++;
    s = 0;
    while (hi > 0 && (s += h[hi]) < n * .005) hi--;
    return hi - lo < 10 ? [0, 255] : [lo, hi];
  });
}

/* Filtro mediana 3×3 (redução de ruído) */
function median3(s, w, h) {
  const o = new Uint8ClampedArray(s.length), v = new Uint8Array(9);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - 1) * w, y1 = y * w, y2 = Math.min(h - 1, y + 1) * w;
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - 1), x2 = Math.min(w - 1, x + 1), i = (y1 + x) * 4;
      for (let c = 0; c < 3; c++) {
        v[0] = s[(y0 + x0) * 4 + c]; v[1] = s[(y0 + x) * 4 + c]; v[2] = s[(y0 + x2) * 4 + c];
        v[3] = s[(y1 + x0) * 4 + c]; v[4] = s[i + c];            v[5] = s[(y1 + x2) * 4 + c];
        v[6] = s[(y2 + x0) * 4 + c]; v[7] = s[(y2 + x) * 4 + c]; v[8] = s[(y2 + x2) * 4 + c];
        for (let a = 1; a < 9; a++) { const t = v[a]; let b = a - 1; while (b >= 0 && v[b] > t) { v[b + 1] = v[b]; b--; } v[b + 1] = t; }
        o[i + c] = v[4];
      }
      o[i + 3] = s[i + 3];
    }
  }
  return o;
}

/* Nitidez por máscara de desfoque (unsharp mask) */
function sharpen(s, w, h, amt) {
  const o = new Uint8ClampedArray(s.length);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - 1) * w, y1 = y * w, y2 = Math.min(h - 1, y + 1) * w;
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - 1), x2 = Math.min(w - 1, x + 1), i = (y1 + x) * 4;
      for (let c = 0; c < 3; c++) {
        const bl = (s[(y0 + x0) * 4 + c] + s[(y0 + x) * 4 + c] + s[(y0 + x2) * 4 + c] + s[(y1 + x0) * 4 + c] + s[i + c] + s[(y1 + x2) * 4 + c] + s[(y2 + x0) * 4 + c] + s[(y2 + x) * 4 + c] + s[(y2 + x2) * 4 + c]) / 9;
        o[i + c] = s[i + c] + amt * (s[i + c] - bl);
      }
      o[i + 3] = s[i + 3];
    }
  }
  return o;
}

let imgPend = 0;
function schedImg() {
  if (!imgPend) imgPend = requestAnimationFrame(() => { imgPend = 0; procImg(); });
}

function procImg() {
  const P = k => +$('#i' + k).value;
  ['br', 'ct', 'sa', 'te', 'sh', 'nr'].forEach(k => $('#v' + k).textContent = P(k));
  if (!IMG.src) return;

  const { width: w, height: h } = IMG.src, nr = P('nr');
  for (let k = IMG.med.length; k <= nr; k++) IMG.med[k] = median3(IMG.med[k - 1], w, h);   // cache de cada passada

  const s = IMG.med[nr], br = P('br') * 1.5, C = P('ct') * 2.55, cf = 259 * (C + 255) / (255 * (259 - C));
  const sa = P('sa') / 100, te = P('te'), gray = $('#igr').checked, lv = $('#ilv').checked ? IMG.lv : null;
  let o = new Uint8ClampedArray(s.length);

  for (let i = 0; i < s.length; i += 4) {
    let r = s[i], g = s[i + 1], b = s[i + 2];
    if (lv) {
      r = (r - lv[0][0]) * 255 / (lv[0][1] - lv[0][0]);
      g = (g - lv[1][0]) * 255 / (lv[1][1] - lv[1][0]);
      b = (b - lv[2][0]) * 255 / (lv[2][1] - lv[2][0]);
    }
    r = cf * (r + br - 128) + 128;
    g = cf * (g + br - 128) + 128;
    b = cf * (b + br - 128) + 128;
    r += te; b -= te;
    const l = .299 * r + .587 * g + .114 * b;
    if (gray) { r = g = b = l; }
    else { r = l + (r - l) * sa; g = l + (g - l) * sa; b = l + (b - l) * sa; }
    o[i] = r; o[i + 1] = g; o[i + 2] = b; o[i + 3] = s[i + 3];
  }

  const sh = P('sh') / 100;
  if (sh > 0) o = sharpen(o, w, h, sh);

  $('#cA').getContext('2d').putImageData(IMG.src, 0, 0);
  $('#cB').getContext('2d').putImageData(new ImageData(o, w, h), 0, 0);
  hist(IMG.src.data, o);
  $('#iinfo').textContent = `Original ${IMG.orig} px · editando em ${w}×${h} px · bitmap bruto (RGBA): ${fmtB(w * h * 4)}`;
}

/* Histograma de luminância: barras = antes, linha = depois */
function hist(a, b) {
  const c = $('#hist'), g = c.getContext('2d'), W = c.width, H = c.height;
  g.clearRect(0, 0, W, H);
  const mk = d => { const h = new Float32Array(256); for (let i = 0; i < d.length; i += 4) h[Math.round(.299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2])]++; return h; };
  const ha = mk(a), hb = mk(b), mx = Math.max(...[...ha].slice(1, 255), ...[...hb].slice(1, 255), 1);
  g.fillStyle = 'rgba(148,148,148,.45)';
  ha.forEach((v, i) => { const y = Math.min(H, v / mx * H); g.fillRect(i * 2, H - y, 2, y); });
  g.strokeStyle = cor('--ac');
  g.lineWidth = 1.5;
  g.beginPath();
  hb.forEach((v, i) => { const y = H - Math.min(H, v / mx * H); i ? g.lineTo(i * 2, y) : g.moveTo(i * 2, y); });
  g.stroke();
}

['br', 'ct', 'sa', 'te', 'sh', 'nr'].forEach(k => $('#i' + k).oninput = schedImg);
$('#ilv').onchange = $('#igr').onchange = schedImg;

const IDEF = { br: 0, ct: 0, sa: 100, te: 0, sh: 0, nr: 0 };
$('#irst').onclick = () => {
  Object.entries(IDEF).forEach(([k, v]) => $('#i' + k).value = v);
  $('#ilv').checked = $('#igr').checked = false;
  procImg();
};
$('#iauto').onclick = () => {
  Object.entries({ br: 0, ct: 10, sa: 115, te: 0, sh: 20, nr: 2 }).forEach(([k, v]) => $('#i' + k).value = v);
  $('#ilv').checked = true;
  $('#igr').checked = false;
  procImg();
};
$('#fimg').onchange = e => { const f = e.target.files[0]; if (f) loadImg(URL.createObjectURL(f)); };

/* Divisor arrastável antes/depois */
function setCmp(p) {
  p = Math.max(0, Math.min(100, p));
  $('#cB').style.clipPath = `inset(0 0 0 ${p}%)`;
  $('#hd').style.left = p + '%';
}
{
  const ba = $('#ba');
  let drag = false;
  const mv = e => { const r = ba.getBoundingClientRect(); setCmp((e.clientX - r.left) / r.width * 100); };
  ba.onpointerdown = e => { drag = true; ba.setPointerCapture(e.pointerId); mv(e); };
  ba.onpointermove = e => drag && mv(e);
  ba.onpointerup = ba.onpointercancel = () => drag = false;
}

function saveImg(type, ext, q) {
  if (!IMG.src) return;
  $('#cB').toBlob(b => {
    dl(b, 'imagem-tratada.' + ext);
    $('#iinfo').textContent += ` · ${ext.toUpperCase()} salvo: ${fmtB(b.size)}`;
  }, type, q);
}
$('#ipng').onclick = () => saveImg('image/png', 'png');
$('#ijpg').onclick = () => saveImg('image/jpeg', 'jpg', .85);

/* Imagem de exemplo propositalmente "estragada" (escura, lavada e com ruído) */
function demoImg() {
  const c = document.createElement('canvas');
  c.width = 800; c.height = 600;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 600);
  gr.addColorStop(0, '#5b9bd5');
  gr.addColorStop(.65, '#f6d7a7');
  g.fillStyle = gr;
  g.fillRect(0, 0, 800, 600);
  g.fillStyle = '#ffd966';
  g.beginPath(); g.arc(600, 170, 70, 0, 7); g.fill();
  const hill = (base, amp, per, col) => {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(0, 600);
    for (let x = 0; x <= 800; x += 10) g.lineTo(x, base + Math.sin(x / per) * amp);
    g.lineTo(800, 600);
    g.fill();
  };
  hill(400, 40, 90, '#4f8f4f');
  hill(470, 30, 60, '#2f6a33');
  g.fillStyle = '#fff';
  g.font = 'bold 44px system-ui,sans-serif';
  g.fillText('Sistemas Multimídia', 40, 80);
  const id = g.getImageData(0, 0, 800, 600), d = id.data;
  for (let i = 0; i < d.length; i += 4)
    for (let k = 0; k < 3; k++) d[i + k] = d[i + k] * .55 + 45 + (k === 0 ? 20 : k === 2 ? -18 : 0) + (Math.random() - .5) * 40;
  g.putImageData(id, 0, 0);
  loadImg(c.toDataURL());
}
$('#idemo').onclick = demoImg;
demoImg();
