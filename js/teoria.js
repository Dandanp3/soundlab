/* =========================================================
   Conceitos: onda interativa, gráficos de barras,
   calculadora PCM e glossário
   ========================================================= */

/* ---------- Onda interativa ---------- */
const wF = () => Math.round(20 * 1000 ** (+$('#wf').value / 2000));   // escala logarítmica 20 Hz – 20 kHz
let wOsc = null;

const WFN = {
  sine:     p => Math.sin(2 * Math.PI * p),
  square:   p => p % 1 < .5 ? 1 : -1,
  sawtooth: p => 2 * ((p + .5) % 1) - 1,
  triangle: p => 1 - 4 * Math.abs((p + .25) % 1 - .5)
};

function wDraw() {
  const f = wF(), a = +$('#wa').value / 100, t = $('#wt').value;
  $('#wvf').textContent = f.toLocaleString('pt-BR');
  $('#wva').textContent = Math.round(a * 100);

  const c = $('#wcv'), g = c.getContext('2d'), W = c.width, H = c.height, fn = WFN[t];
  g.clearRect(0, 0, W, H);
  g.strokeStyle = 'rgba(128,128,128,.3)';
  g.lineWidth = 1;
  g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();

  const cyc = f * .01, cy = Math.min(cyc, 60);
  g.strokeStyle = cor('--ac');
  g.lineWidth = 2.5;
  g.beginPath();
  for (let x = 0; x <= W; x++) {
    const y = H / 2 - fn(x / W * cy) * a * (H / 2 - 14);
    x ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.stroke();

  g.fillStyle = '#888';
  g.font = '12px system-ui';
  g.fillText('janela de 10 ms' + (cyc > 60 ? ' (desenho simplificado: ciclos demais para mostrar)' : ''), 8, 16);

  const m = Math.round(69 + 12 * Math.log2(f / 440));
  $('#winfo').innerHTML = `Período T = <b>${(1000 / f).toFixed(f >= 1000 ? 3 : 2).replace('.', ',')} ms</b> · λ no ar = <b>${(343 / f).toFixed(f >= 1000 ? 3 : 2).replace('.', ',')} m</b> · nota mais próxima: <b>${nName(m)}</b> · região: <b>${f < 250 ? 'grave' : f < 2000 ? 'média' : 'aguda'}</b> · nível ${dBf(a)} dBFS`;

  if (wOsc) {
    const n = AC.currentTime;
    wOsc.o.frequency.setTargetAtTime(f, n, .02);
    wOsc.o.type = t;
    wOsc.g.gain.setTargetAtTime(a * .18, n, .02);
  }
}

function wStop() {
  if (!wOsc) return;
  wOsc.g.gain.setTargetAtTime(0, AC.currentTime, .03);
  wOsc.o.stop(AC.currentTime + .2);
  wOsc = null;
  $('#wplay').textContent = 'Ouvir';
}

['wf', 'wa'].forEach(k => $('#' + k).oninput = wDraw);
$('#wt').onchange = wDraw;
$('#wplay').onclick = () => {
  if (wOsc) return wStop();
  const a = ctx(), o = a.createOscillator(), g = a.createGain();
  g.gain.value = 0;
  o.connect(g).connect(a.destination);
  o.start();
  wOsc = { o, g };
  $('#wplay').textContent = 'Parar';
  wDraw();
};
// Para o som ao trocar de seção ou de aba
$$('.nav-links button, #teoria [data-tabs] button').forEach(b => b.addEventListener('click', wStop));
wDraw();

/* ---------- Gráficos de barras horizontais ---------- */
const hbars = (id, rows, max, fmt) => $(id).innerHTML = rows.map(([l, v, risco]) =>
  `<div class="${risco ? 'risk' : ''}"><span>${l}</span><s style="width:${Math.max(.4, v / max * 100)}%"></s><em>${fmt(v)}</em></div>`
).join('');

hbars('#dbs', [
  ['Limiar da audição', 0],
  ['Sussurro, biblioteca', 30],
  ['Conversa normal', 60],
  ['Trânsito intenso', 85, true],
  ['Show, fone no máximo', 105, true],
  ['Limiar da dor', 120, true],
  ['Avião a jato a 30 m', 140, true]
], 140, v => v + ' dB');

hbars('#fsz', [
  ['WAV 44,1 kHz/16 bits', 31.75],
  ['FLAC (≈ 60%)', 19],
  ['MP3 320 kbps', 7.2],
  ['AAC 256 kbps', 5.76],
  ['MP3 128 kbps', 2.88],
  ['Opus 96 kbps', 2.16],
  ['MIDI', .03]
], 31.75, v => v < .1 ? '~30 KB' : v.toLocaleString('pt-BR') + ' MB');

/* ---------- Calculadora PCM ---------- */
function calc() {
  const sr = +$('#csr').value, b = +$('#cb').value, ch = +$('#cch').value;
  const min = Math.max(0, +$('#cmin').value || 0);
  const bps = sr * b * ch, bytes = bps * min * 60 / 8;
  const nf = (v, d = 1) => v.toLocaleString('pt-BR', { maximumFractionDigits: d });

  $('#cout').innerHTML = `
    <div class="kpi"><b>${nf(bps / 1000)} kbps</b>bitrate</div>
    <div class="kpi"><b>${bytes >= 1e9 ? nf(bytes / 1e9, 2) + ' GB' : nf(bytes / 1e6) + ' MB'}</b>tamanho em ${nf(min)} min</div>
    <div class="kpi"><b>${nf(bps / 128000)}×</b>maior que um MP3 de 128 kbps</div>
    <div class="kpi"><b>${nf(sr * min * 60, 0)}</b>amostras por canal</div>`;
  $('#cform').textContent = `Bitrate = ${nf(sr, 0)} amostras/s × ${b} bits × ${ch} canal(is) = ${nf(bps, 0)} bits/s. Tamanho = bitrate × segundos ÷ 8.`;
}
['csr', 'cb', 'cch'].forEach(k => $('#' + k).onchange = calc);
$('#cmin').oninput = calc;
calc();

/* Botão "Abrir o editor de áudio" leva à aba 3 das Mídias */
$('#goEdit').onclick = () => { go('midias'); $('#mtabs').children[2].click(); };

/* ---------- Glossário ---------- */
const GL = [
  ['ADC / DAC', 'Conversor analógico-digital (grava) e digital-analógico (reproduz).'],
  ['Aliasing', 'Distorção que surge quando a taxa de amostragem é menor que o dobro da maior frequência: aparecem frequências falsas.'],
  ['Amostra', 'Cada medida individual do sinal feita durante a amostragem.'],
  ['Amplitude', 'Tamanho da variação de pressão da onda; relacionada ao volume.'],
  ['Bitrate', 'Quantidade de bits usados por segundo de áudio (kbps). PCM = taxa × bits × canais.'],
  ['Canal', 'Fluxo de áudio independente: mono (1), estéreo (2), 5.1 (6).'],
  ['Clipping', 'Corte do sinal que passa de 0 dBFS; gera distorção irreversível.'],
  ['Codec', 'Algoritmo que codifica/decodifica o áudio (MP3, AAC, Opus, FLAC).'],
  ['Compressão dinâmica', 'Reduz a diferença entre sons fortes e fracos (limiar, razão, ataque, liberação).'],
  ['Contêiner', 'Formato de arquivo que embala áudio, vídeo e metadados (.wav, .mp4, .ogg, .mkv).'],
  ['DAW', 'Digital Audio Workstation: programa de gravação e edição (Audacity, Reaper, Pro Tools).'],
  ['dB / dBFS', 'Decibel, escala logarítmica. dBFS: relativo ao máximo digital (0 dBFS).'],
  ['Dither', 'Ruído leve adicionado ao reduzir a profundidade de bits para mascarar a distorção de quantização.'],
  ['Equalização (EQ)', 'Ajuste do volume de faixas de frequência específicas.'],
  ['Faixa dinâmica', 'Diferença entre o som mais forte e o mais fraco que o sistema representa (≈ 6 dB por bit).'],
  ['Frequência', 'Número de ciclos por segundo (Hz); define a altura do som.'],
  ['Harmônicos', 'Frequências múltiplas da fundamental; formam o timbre.'],
  ['Latência', 'Atraso entre a entrada do som e sua saída; crítico em chamadas e instrumentos.'],
  ['LUFS', 'Unidade de volume percebido usada por plataformas de streaming para nivelar músicas.'],
  ['MIDI', 'Protocolo que transmite eventos musicais (nota, velocidade, canal), não o som.'],
  ['Mascaramento', 'Fenômeno em que um som forte torna outro mais fraco imperceptível; base do MP3/AAC.'],
  ['Normalização', 'Ganho único aplicado para atingir um nível alvo de pico ou volume.'],
  ['Nyquist', 'Regra: a taxa de amostragem deve ser maior que o dobro da maior frequência.'],
  ['PCM', 'Pulse Code Modulation: representação do áudio por amostras numéricas sem compressão.'],
  ['Psicoacústica', 'Estudo de como o ser humano percebe o som; usada nos codecs com perdas.'],
  ['Quantização', 'Arredondamento de cada amostra para um dos 2^b níveis possíveis.'],
  ['Ruído de quantização', 'Erro causado pelo arredondamento na quantização.'],
  ['Taxa de amostragem', 'Quantas amostras por segundo são medidas (Hz), ex.: 44.100 Hz.'],
  ['Timbre', 'Característica que diferencia sons de mesma altura e intensidade.'],
  ['Velocity', 'No MIDI, a força com que a nota foi tocada (0–127).']
];

// Remove acentos para a busca funcionar com ou sem eles
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function glos() {
  const q = norm($('#gq').value.trim());
  const r = GL.filter(([t, d]) => norm(t + ' ' + d).includes(q));
  $('#gl').innerHTML = r.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')
    || '<p class="stat">Nenhum termo encontrado.</p>';
}
$('#gq').oninput = glos;
glos();
