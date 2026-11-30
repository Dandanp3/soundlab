/* =========================================================
   Navegação não linear entre seções e abas
   ========================================================= */

function go(id) {
  if (!document.getElementById(id)) id = 'home';
  $$('section').forEach(s => s.classList.toggle('on', s.id === id));
  $$('.nav-links button').forEach(b => b.classList.toggle('on', b.dataset.go === id));
  history.replaceState(null, '', '#' + id);
  scrollTo(0, 0);
}

/* Qualquer elemento com data-go="secao" leva para aquela seção
   (menu lateral, cartões do início e links dentro do texto). */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-go]');
  if (!el) return;
  e.preventDefault();
  go(el.dataset.go);
});

/* Abas: cada grupo [data-tabs] controla os .pane irmãos */
$$('[data-tabs]').forEach(t => {
  const panes = [...t.parentElement.querySelectorAll(':scope > .pane')];
  [...t.children].forEach((b, i) => b.onclick = () => {
    [...t.children].forEach((x, j) => x.classList.toggle('on', i === j));
    panes.forEach((p, j) => p.classList.toggle('on', i === j));
  });
});

/* Abre a seção indicada na URL (ex.: index.html#quiz) e acompanha mudanças */
if (location.hash) go(location.hash.slice(1));
addEventListener('hashchange', () => go(location.hash.slice(1)));
