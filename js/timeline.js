/* =========================================================
   Linha do tempo do áudio
   ========================================================= */

const CAT = {
  ana:  ['Analógico',      '#b45309'],
  teo:  ['Teoria',         '#7c3aed'],
  dig:  ['Digital',        '#2563eb'],
  fmt:  ['Formatos',       '#0e7490'],
  midi: ['MIDI e síntese', '#be185d'],
  dist: ['Distribuição',   '#15803d']
};

const TL = [
  {y:1857,c:'ana',t:'Fonautógrafo',d:'Édouard-Léon Scott de Martinville cria um aparelho que desenha as vibrações do som em papel enegrecido. Ele registrava, mas não conseguia reproduzir.',w:'Foi a primeira vez que o som virou um registro visível — a ideia de “transformar som em outra coisa” começa aqui.'},
  {y:1877,c:'ana',t:'Fonógrafo de Edison',d:'Thomas Edison grava e reproduz a voz humana usando uma agulha que marca sulcos em um cilindro coberto de estanho.',w:'Primeiro aparelho capaz de gravar E reproduzir som: nasce a gravação de áudio.'},
  {y:1887,c:'ana',t:'Gramofone e o disco plano',d:'Emile Berliner troca o cilindro por um disco plano, que pode ser copiado em grande quantidade a partir de uma matriz.',w:'Permitiu a produção em massa de música gravada: nasce a indústria fonográfica.'},
  {y:1925,c:'ana',t:'Gravação elétrica',d:'Microfones e amplificadores substituem a gravação puramente acústica (por corneta).',w:'Grande salto de qualidade: captação de muito mais frequências e detalhes.'},
  {y:1928,c:'teo',t:'Nyquist e a taxa de amostragem',d:'Harry Nyquist publica estudos de telegrafia mostrando a relação entre largura de banda e quantidade de amostras necessárias.',w:'É a base do teorema de Nyquist–Shannon, usado para definir os 44,1 kHz do CD.'},
  {y:1935,c:'ana',t:'Fita magnética',d:'A AEG apresenta o Magnetofone, gravador de fita magnética.',w:'Permitiu editar cortando e colando fita — o avô do editor de áudio digital.'},
  {y:1937,c:'dig',t:'Invenção do PCM',d:'Alec Reeves inventa a modulação por código de pulsos (PCM): amostrar o sinal e representá-lo por números.',w:'PCM é até hoje o formato dentro de arquivos WAV, CDs e da maioria dos sistemas digitais.'},
  {y:1948,c:'teo',t:'Teoria da informação de Shannon',d:'Claude Shannon publica “A Mathematical Theory of Communication”, que define o bit como unidade de informação. No mesmo ano surge o LP de vinil.',w:'Fundamenta toda a comunicação digital e a compressão de dados.'},
  {y:1957,c:'midi',t:'Primeira música gerada por computador',d:'Max Mathews, nos Bell Labs, cria o programa MUSIC, que sintetiza sons num computador IBM 704.',w:'Mostrou que um computador podia criar som, e não apenas calcular.'},
  {y:1963,c:'ana',t:'Fita cassete',d:'A Philips lança a fita cassete compacta, barata e portátil.',w:'Popularizou a gravação caseira e, com o Walkman (1979), a música portátil.'},
  {y:1964,c:'midi',t:'Sintetizador Moog',d:'Robert Moog apresenta seu sintetizador modular controlado por tensão.',w:'Levou a síntese sonora para a música popular; os timbres do nosso sequenciador vêm dessa ideia.'},
  {y:1982,c:'fmt',t:'CD de áudio',d:'Sony e Philips lançam o Compact Disc: PCM com 44,1 kHz, 16 bits, estéreo — cerca de 74 minutos por disco.',w:'Levou o áudio digital para dentro das casas e definiu o padrão de qualidade por décadas.'},
  {y:1983,c:'midi',t:'MIDI 1.0',d:'Fabricantes como Roland, Sequential Circuits, Yamaha e Korg apresentam o padrão MIDI para instrumentos conversarem entre si.',w:'Um protocolo de 1983 que ainda é usado em praticamente todo estúdio do mundo.'},
  {y:1987,c:'fmt',t:'DAT (Digital Audio Tape)',d:'A Sony lança fitas que gravam áudio digital PCM, populares em estúdios e rádios.',w:'Permitiu gravar digitalmente fora do CD, sem perda a cada cópia.'},
  {y:1991,c:'dig',t:'Edição de áudio no computador',d:'Surge o Pro Tools, sistema de gravação e edição multipista em computador pessoal.',w:'Começa a era das DAWs: o estúdio inteiro cabe em um computador.'},
  {y:1993,c:'fmt',t:'MP3',d:'O MPEG-1 Audio Layer III, desenvolvido com participação do Instituto Fraunhofer, é padronizado.',w:'Reduziu músicas para cerca de 1/10 do tamanho usando psicoacústica — tornou a música digital viável na internet.'},
  {y:1997,c:'fmt',t:'AAC',d:'O Advanced Audio Coding é padronizado como sucessor do MP3, com melhor qualidade no mesmo bitrate.',w:'É o formato de áudio do YouTube, de vídeos MP4 e do Apple Music.'},
  {y:1999,c:'dist',t:'Napster',d:'Serviço de compartilhamento de MP3 entre usuários se espalha pela internet.',w:'Mudou para sempre a distribuição de música e forçou a indústria a se adaptar ao digital.'},
  {y:2001,c:'fmt',t:'FLAC e o iPod',d:'É lançado o FLAC 1.0, compressão sem perdas e aberta. No mesmo ano a Apple lança o iPod.',w:'FLAC virou padrão para quem quer qualidade sem perdas; o iPod popularizou carregar milhares de músicas no bolso.'},
  {y:2008,c:'dist',t:'Streaming: Spotify',d:'O Spotify é lançado e populariza ouvir música por streaming em vez de baixar arquivos.',w:'Hoje o streaming é a principal forma de consumo de música no mundo.'},
  {y:2012,c:'fmt',t:'Codec Opus',d:'O Opus é padronizado pela IETF (RFC 6716): aberto, flexível e com latência muito baixa.',w:'É usado em chamadas do WhatsApp, Discord e WebRTC — ótimo tanto para voz quanto para música.'},
  {y:2020,c:'midi',t:'MIDI 2.0',d:'A MIDI Association adota o MIDI 2.0, com mais resolução e comunicação nos dois sentidos.',w:'Primeira grande atualização do MIDI em 37 anos, mantendo compatibilidade com o 1.0.'},
  {y:2021,c:'dist',t:'Áudio espacial no streaming',d:'Serviços de streaming passam a oferecer música em formatos imersivos como o Dolby Atmos.',w:'O som deixa de ser só “esquerda e direita” e ganha posição em 3D ao redor do ouvinte.'}
];

let tlCat = 'all', tlI = 0, tlTimer = 0;
const tlList = () => TL.filter(e => tlCat === 'all' || e.c === tlCat);

function tlRender(scroll) {
  const L = tlList();
  tlI = Math.max(0, Math.min(tlI, L.length - 1));
  const e = L[tlI], [cn, col] = CAT[e.c];

  $('#tl').max = L.length - 1;
  $('#tl').value = tlI;

  const f = $('#tlf');
  f.style.setProperty('--c', col);
  f.innerHTML = `
    <div class="feat">
      <div class="yr">${e.y}</div>
      <div>
        <span class="cat">${cn}</span> <span class="stat">· ${tlI + 1} de ${L.length}</span>
        <h3 style="margin:6px 0">${e.t}</h3>
        <p style="margin:0">${e.d}</p>
        <div class="why"><b>Por que importa:</b> ${e.w}</div>
      </div>
    </div>`;

  $('#tll').innerHTML = L.map((x, i) => `
    <div class="ev${i === tlI ? ' on' : ''}" data-i="${i}" style="--c:${CAT[x.c][1]}">
      <span class="y">${x.y}</span> <span class="stat">· ${CAT[x.c][0]}</span>
      <h4>${x.t}</h4>
      <p>${x.d}</p>
    </div>`).join('');

  $$('#tll .ev').forEach(el => el.onclick = () => {
    tlI = +el.dataset.i;
    tlStopAuto();
    tlRender();
    if (innerWidth <= 860) f.scrollIntoView({ behavior: 'smooth' });
  });

  if (scroll) {
    const a = $('#tll .ev.on');
    a && a.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function tlStep(d) {
  const n = tlList().length;
  tlI = (tlI + d + n) % n;
  tlRender(true);
}

function tlStopAuto() {
  clearInterval(tlTimer);
  tlTimer = 0;
  $('#tlauto').textContent = 'Reproduzir';
}

$('#tl').oninput = e => { tlI = +e.target.value; tlRender(true); };
$('#tlp').onclick = () => { tlStopAuto(); tlStep(-1); };
$('#tln').onclick = () => { tlStopAuto(); tlStep(1); };
$('#tlauto').onclick = () => {
  if (tlTimer) return tlStopAuto();
  tlTimer = setInterval(() => tlStep(1), 3500);
  $('#tlauto').textContent = 'Pausar';
};

$('#tlc').innerHTML = `<button class="chip on" data-c="all">Todos</button>` +
  Object.entries(CAT).map(([k, [n, c]]) => `<button class="chip" data-c="${k}"><i style="background:${c}"></i>${n}</button>`).join('');

$$('#tlc .chip').forEach(b => b.onclick = () => {
  $$('#tlc .chip').forEach(x => x.classList.toggle('on', x === b));
  tlCat = b.dataset.c;
  tlI = 0;
  tlRender();
});

tlRender();
