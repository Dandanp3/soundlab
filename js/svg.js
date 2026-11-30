/* =========================================================
   Mídia 2 — Imagem vetorial (download do SVG)
   ========================================================= */

$('#svgdl').onclick = () => {
  const s = $('#vsvg').cloneNode(true);
  s.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  s.setAttribute('color', '#1c1917');   // cor fixa para o arquivo exportado
  s.removeAttribute('class');
  dl(new Blob([new XMLSerializer().serializeToString(s)], { type: 'image/svg+xml' }), 'cadeia-digitalizacao.svg');
};
