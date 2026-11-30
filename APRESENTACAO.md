# Roteiro de apresentação — SoundLab

Cinco partes de cerca de 3 a 4 minutos cada (total de 15 a 20 min).
Cada pessoa explica a teoria e depois **mostra ao vivo** a parte correspondente do site.

---

## 1. Abertura: o projeto, a história e o que é o som
**Onde no site:** Início → Linha do tempo → Conceitos › Som e onda

- Apresentar o grupo e o objetivo: um material interativo que explica como o som vira dado.
- Mostrar que a navegação é **não linear**: dá para abrir qualquer módulo em qualquer ordem.
- Linha do tempo: destacar 3 ou 4 marcos (fonógrafo 1877, PCM 1937, CD 1982, MP3 1993) e usar os filtros por categoria.
- Som como onda mecânica: compressão e rarefação, velocidade no ar (343 m/s).
- Frequência, amplitude e timbre.
- **Demo:** no experimento da onda, mudar a frequência e a forma de onda e tocar o som.
- Fechar com a escala de decibéis (as barras vermelhas mostram o que causa dano auditivo).

## 2. Digitalização: amostragem e quantização
**Onde no site:** Conceitos › Digitalização → Laboratório de amostragem

- Conversores A/D e D/A; as 4 etapas (filtro anti-aliasing, amostragem, quantização, codificação).
- Teorema de Nyquist: a taxa de amostragem precisa ser maior que o dobro da maior frequência. Por isso o CD usa 44,1 kHz.
- Profundidade de bits: cada bit dobra os níveis e soma ~6 dB de faixa dinâmica (16 bits ≈ 96 dB).
- **Demo no laboratório:**
  1. Reduzir o número de amostras até aparecer o aviso de ALIASING.
  2. Baixar os bits para 1 e ouvir a senoide virar onda quadrada; comparar com a referência.
- **Demo na calculadora PCM:** mostrar que 3 min em 44,1 kHz/16 bits/estéreo dá cerca de 30 MB.

## 3. Formatos, compressão e tratamento de áudio
**Onde no site:** Conceitos › Formatos e Tratamento → As 6 mídias › 3. Áudio

- As quatro famílias: sem compressão (WAV), sem perdas (FLAC), com perdas (MP3, AAC, Opus) e simbólico (MIDI).
- Como o MP3 "engana" o ouvido: psicoacústica e mascaramento.
- Diferença entre contêiner e codec; por que converter MP3 em AAC acumula perdas.
- Fluxo de tratamento: gravar → limpar → editar → equalizar → comprimir → normalizar → exportar.
- **Demo no editor de áudio:** carregar o "Exemplo com ruído", tocar o antes e o depois, mexer no filtro passa-altas (zumbido de 60 Hz) e na redução de ruído. Mostrar o download do WAV tratado.

## 4. MIDI: sequenciador e player
**Onde no site:** Sequenciador MIDI → As 6 mídias › 4. MIDI

- MIDI não guarda som, guarda **eventos** (nota, duração, intensidade, instrumento), como uma partitura digital.
- História rápida: MIDI 1.0 em 1983 e MIDI 2.0 em 2020.
- **Demo no sequenciador:** tocar a melodia de exemplo, adicionar notas clicando na grade, trocar o andamento e o timbre.
- Comparar tamanhos: o .mid tem cerca de 150 bytes; o mesmo trecho em WAV passa de 1 MB.
- Exportar o .mid e abri-lo no player (botão "Usar a sequência do Sequenciador"). Mencionar o canal 10, reservado para bateria no General MIDI.

## 5. As outras mídias, como foi feito e encerramento
**Onde no site:** As 6 mídias › 1, 2, 5 e 6 → Quiz

- Imagem matricial: editor com antes/depois (brilho, contraste, nitidez, redução de ruído) e histograma. Comparar o tamanho de PNG e JPEG.
- Imagem vetorial: o diagrama em SVG não perde qualidade ao ampliar.
- Vídeo: informações do arquivo (resolução, taxa média em kbps) e captura de quadro enviada ao editor de imagem.
- Animação: propagação da onda sonora em tempo real.
- Parte técnica: tudo roda no navegador, sem servidor (HTML, CSS e JavaScript com Web Audio API e Canvas). O código está dividido em `index.html`, `css/` e `js/`, com um arquivo por módulo.
- **Encerramento:** fazer o quiz ao vivo com a turma e agradecer.

---

### Dicas
- Testem o som do projetor antes; deixem o volume baixo nas demos com tom contínuo.
- Abram o site antes de começar para não perder tempo carregando.
- Combinem a passagem entre as partes: quem termina chama a próxima pessoa pelo nome.
