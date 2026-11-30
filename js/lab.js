/* =========================================================
   Laboratório de amostragem e quantização
   ========================================================= */

function lab() {
  const f = +$('#f').value, n = +$('#n').value, b = +$('#b').value;
  $('#vf').textContent = f;
  $('#vn').textContent = n;
  $('#vb').textContent = b;
  $('#vb2').textContent = b;

  const c = $('#cv'), g = c.getContext('2d'), W = c.width, H = c.height, L = 2 ** b;
  g.clearRect(0, 0, W, H);

  // Linhas dos níveis de quantização
  g.strokeStyle = '#888';
  g.lineWidth = 1;
  g.globalAlpha = .15;
  if (L <= 64) for (let i = 0; i < L; i++) {
    const y = H / 2 - ((i / (L - 1)) * 2 - 1) * (H / 2 - 10);
    g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
  }
  g.globalAlpha = 1;

  // Sinal original (contínuo)
  g.strokeStyle = 'rgba(128,128,128,.55)';
  g.lineWidth = 2;
  g.beginPath();
  for (let x = 0; x <= W; x++) {
    const y = H / 2 - Math.sin(2 * Math.PI * f * x / W) * (H / 2 - 10);
    x ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.stroke();

  // Amostras quantizadas
  const ac = cor('--ac');
  g.fillStyle = ac;
  g.strokeStyle = ac;
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const x = i * W / n, v = Math.sin(2 * Math.PI * f * i / n);
    const q = (Math.round((v + 1) / 2 * (L - 1)) / (L - 1)) * 2 - 1;
    const y = H / 2 - q * (H / 2 - 10);
    i ? g.lineTo(x, y) : g.moveTo(x, y);
    g.fillRect(x - 2, y - 2, 5, 5);
  }
  g.lineWidth = 1.5;
  g.stroke();

  const ok = n > 2 * f;
  $('#info').innerHTML = `Níveis: <b>${L}</b> · SNR teórico ≈ <b>${(6.02 * b + 1.76).toFixed(1)} dB</b> · Nyquist: ${ok ? '<b>OK</b> (amostras > 2 × frequência)' : '<span class="warn">ALIASING: amostras ≤ 2 × frequência</span>'}`;
}
['f', 'n', 'b'].forEach(i => $('#' + i).oninput = lab);
lab();

/* Gera 1,5 s de um tom de 440 Hz quantizado com o número de bits escolhido */
function labTone(bits) {
  const a = ctx(), sr = a.sampleRate, len = sr * 1.5 | 0;
  const buf = a.createBuffer(1, len, sr), d = buf.getChannelData(0), L = 2 ** bits;
  for (let i = 0; i < len; i++) {
    const v = Math.sin(2 * Math.PI * 440 * i / sr);
    const q = bits >= 32 ? v : (Math.round((v + 1) / 2 * (L - 1)) / (L - 1)) * 2 - 1;
    const env = Math.min(1, i / 400, (len - i) / 400);
    d[i] = q * .25 * env;
  }
  playBuf(buf);
}
$('#labPlay').onclick = () => labTone(+$('#b').value);
$('#labRef').onclick = () => labTone(32);
