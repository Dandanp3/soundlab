/* =========================================================
   Mídia 5 — Vídeo autoral
   ========================================================= */

$('#vf2').onchange = e => {
  const f = e.target.files[0];
  if (!f) return;
  const v = $('#vid');
  v.src = URL.createObjectURL(f);
  v.onloadedmetadata = () => $('#vinfo').textContent =
    `${v.videoWidth}×${v.videoHeight} px · ${fmtT(v.duration)} · ${fmtB(f.size)} · taxa média ≈ ${Math.round(f.size * 8 / v.duration / 1000)} kbps`;
  v.onerror = () => $('#vinfo').innerHTML = '<span class="warn">O navegador não conseguiu abrir este vídeo. Exporte em MP4 (H.264 + AAC).</span>';
};

/* Copia o quadro atual do vídeo para um canvas */
function frame() {
  const v = $('#vid');
  if (!v.videoWidth) { $('#vinfo').textContent = 'Carregue um vídeo primeiro.'; return null; }
  const c = document.createElement('canvas');
  c.width = v.videoWidth;
  c.height = v.videoHeight;
  c.getContext('2d').drawImage(v, 0, 0);
  return c;
}

$('#vcap').onclick = () => { const c = frame(); c && c.toBlob(b => dl(b, 'quadro.png')); };
$('#vtoimg').onclick = () => {
  const c = frame();
  if (!c) return;
  loadImg(c.toDataURL());
  $('#mtabs').children[0].click();
};
