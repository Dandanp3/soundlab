/* =========================================================
   Quiz — 5 perguntas sorteadas de um banco de 15
   ========================================================= */

const Q = [
  {q:'Por que o CD de áudio usa 44,1 kHz de taxa de amostragem?',o:['Para armazenar apenas voz','Para representar frequências até cerca de 20 kHz, com margem acima do dobro (Nyquist)','Para reduzir o tamanho a 1/10','Porque 44,1 kHz é a frequência do som mais agudo'],a:1,e:'Pelo teorema de Nyquist, a taxa deve superar o dobro da maior frequência a registrar (≈20 kHz).'},
  {q:'Aumentar a profundidade de bits amplia a faixa dinâmica do áudio.',o:['Verdadeiro','Falso'],a:0,e:'Cada bit adiciona cerca de 6 dB de faixa dinâmica.'},
  {q:'Qual é a faixa dinâmica teórica aproximada de um áudio de 16 bits?',o:['48 dB','72 dB','96 dB','144 dB'],a:2,e:'6,02 × 16 ≈ 96 dB.'},
  {q:'Aliasing ocorre quando a taxa de amostragem é menor que o dobro da maior frequência do sinal.',o:['Verdadeiro','Falso'],a:0,e:'Frequências altas passam a aparecer como frequências falsas, mais graves.'},
  {q:'Qual formato de áudio é compactado SEM perdas?',o:['MP3','AAC','FLAC','Ogg Vorbis'],a:2,e:'FLAC comprime como um ZIP de áudio: decodifica idêntico ao original.'},
  {q:'Um arquivo WAV geralmente guarda áudio PCM sem compressão.',o:['Verdadeiro','Falso'],a:0,e:'WAV é contêiner que, na maioria dos casos, guarda PCM bruto.'},
  {q:'Qual o bitrate de um PCM estéreo a 44,1 kHz e 16 bits?',o:['705 kbps','1411 kbps','320 kbps','128 kbps'],a:1,e:'44.100 × 16 × 2 = 1.411.200 bps.'},
  {q:'Normalizar um áudio altera o timbre das frequências.',o:['Verdadeiro','Falso'],a:1,e:'Normalização apenas aplica ganho para atingir um nível de pico alvo.'},
  {q:'Para que serve o “dither” antes de reduzir a profundidade de bits?',o:['Aumentar o volume','Adicionar ruído leve que mascara a distorção de quantização','Cortar frequências graves','Comprimir o arquivo'],a:1,e:'O dither decorrela o erro de quantização, evitando distorção audível.'},
  {q:'O que um arquivo MIDI armazena?',o:['Amostras de áudio PCM','Instruções: notas, canal, velocidade, andamento e instrumentos','Apenas o texto da letra','Vídeo sincronizado'],a:1,e:'MIDI é partitura digital; o som é gerado pelo sintetizador que o executa.'},
  {q:'Um MIDI de 3 minutos costuma ser muito maior que o mesmo trecho em WAV.',o:['Verdadeiro','Falso'],a:1,e:'MIDI tem poucos KB, pois só guarda eventos.'},
  {q:'No padrão General MIDI, qual canal é reservado para percussão?',o:['1','5','10','16'],a:2,e:'Canal 10 (índice 9) é o canal de bateria.'},
  {q:'Uma taxa de 8 kHz é suficiente para voz em telefonia.',o:['Verdadeiro','Falso'],a:0,e:'A voz inteligível cabe em ≈ 300 Hz–3,4 kHz; 8 kHz atende Nyquist.'},
  {q:'Qual técnica remove ruído constante de fundo usando uma amostra do próprio ruído?',o:['Normalização','Redução de ruído por perfil espectral','Fade-out','Conversão para mono'],a:1,e:'O software aprende o “perfil” do ruído e o subtrai do espectro.'},
  {q:'Clique em “Ouvir” e responda: o tom tocado é um Lá4. Quantos ciclos por segundo ele possui?',o:['220','440','880','1000'],a:1,tone:440,e:'Lá4 = 440 Hz = 440 ciclos por segundo.'}
];

const shuf = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
let run, idx, hits;

function start() {
  run = shuf(Q).slice(0, 5);
  idx = 0;
  hits = 0;
  show();
}

function show() {
  const q = run[idx], B = $('#qbox');
  const tf = q.o.length === 2 && q.o[0] === 'Verdadeiro';
  const list = tf ? q.o.map((t, i) => ({ t, ok: i === q.a })) : shuf(q.o.map((t, i) => ({ t, ok: i === q.a })));

  B.innerHTML = `
    <div class="bar"><i style="width:${idx / 5 * 100}%"></i></div>
    <p class="stat" style="margin-top:12px">Pergunta ${idx + 1} de 5</p>
    <h3>${q.q}</h3>
    ${q.tone ? '<button class="btn" id="qt">Ouvir</button>' : ''}
    <div id="ol"></div>
    <p id="fb"></p>
    <button class="btn p" id="nx" style="display:none"></button>`;

  if (q.tone) $('#qt').onclick = () => {
    const a = ctx(), o = a.createOscillator(), g = a.createGain();
    o.frequency.value = q.tone;
    g.gain.value = .2;
    o.connect(g).connect(a.destination);
    o.start();
    o.stop(a.currentTime + 1);
  };

  list.forEach(o => {
    const b = document.createElement('button');
    b.className = 'opt';
    b.textContent = o.t;
    b.onclick = () => {
      $$('#ol .opt').forEach((x, i) => { x.disabled = true; if (list[i].ok) x.classList.add('ok'); });
      if (o.ok) hits++; else b.classList.add('no');
      $('#fb').innerHTML = (o.ok ? '<span class="fb-ok">Correto.</span> ' : '<span class="fb-no">Incorreto.</span> ') + q.e;
      const n = $('#nx');
      n.style.display = 'inline-block';
      n.textContent = idx < 4 ? 'Próxima' : 'Ver resultado';
      n.onclick = () => { idx++; idx < 5 ? show() : end(); };
    };
    $('#ol').appendChild(b);
  });
}

function end() {
  const p = hits / 5 * 100;
  const m = p === 100 ? 'Excelente! Domínio completo do tema.'
          : p >= 60 ? 'Bom desempenho. Revise os módulos que errou.'
          : 'Vale revisitar Conceitos e o Laboratório antes de tentar de novo.';
  $('#qbox').innerHTML = `
    <h3>Resultado</h3>
    <div class="big">${p.toFixed(0)}%</div>
    <p>Você acertou <b>${hits}</b> de 5 (${hits}/5 × 100 = ${p.toFixed(1)}%).</p>
    <p>${m}</p>
    <button class="btn p" id="again">Jogar novamente</button>`;
  $('#again').onclick = start;
}

start();
