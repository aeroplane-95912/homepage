import {projects} from './pieces.js';
const works = document.querySelector('.works');
const dialog = document.querySelector('dialog');
const viewer = document.querySelector('.viewer');
const image = document.querySelector('#large');
const filters = document.querySelectorAll('[data-filter]');
let category = 'all';
let current;
let opener;

for (const [title, kind, paper, files] of projects) {
  const tile = document.createElement('a');
  tile.href = '#' + files[0];
  tile.className = 'tile';
  tile.dataset.kind = kind;
  tile.style.setProperty('--paper', paper);
  tile.innerHTML = `<span class="art"><img loading="lazy" src="assets/work/${files[0]}-sm.webp" alt=""></span>
    <span class="caption">${title}<small>${kind[0].toUpperCase()+kind.slice(1)}${files.length > 1 ? ' × '+files.length : ''}</small></span>`;
  tile.setAttribute('aria-haspopup','dialog');
  works.append(tile);
}
for (const filter of filters) {
  filter.onclick = () => {
    category = filter.dataset.filter;
    for (const item of filters) item.setAttribute('aria-pressed', item === filter);
    for (const tile of works.children) tile.hidden = category !== 'all' && category !== tile.dataset.kind;
  };
}
function showPiece() {
  const file = location.hash.slice(1);
  const project = projects.find(item => item[3].includes(file));
  if (!project) return dialog.close();
  const [title, kind, , files] = project;
  if (category !== 'all' && category !== kind) filters[0].click();
  if(!dialog.open)opener=works.children[projects.indexOf(project)];
  current = file;
  viewer.classList.remove('zoom');
  image.src = 'assets/work/' + file + '.webp';
  image.alt = title;
  image.setAttribute('aria-pressed','false');
  viewer.scrollTo(0,0);
  document.querySelector('#piece').textContent = title;
  document.querySelector('#position').textContent = files.length > 1
    ? title + '　' + (files.indexOf(file)+1) + ' / ' + files.length
    : kind.toUpperCase();
  if (!dialog.open) dialog.showModal();
}
function move(direction) {
  const list = projects.filter(item => category === 'all' || category === item[1]).flatMap(item => item[3]);
  const file = list[(list.indexOf(current)+direction+list.length)%list.length];
  history.replaceState(null, '', '#' + file);
  showPiece();
}
document.querySelector('#prev').onclick = () => move(-1);
document.querySelector('#next').onclick = () => move(1);
document.querySelector('#close').onclick = () => dialog.close();
image.onclick=()=>{
  const zoom=viewer.classList.toggle('zoom');
  image.setAttribute('aria-pressed',String(zoom));
  if(!zoom)viewer.scrollTo(0,0);
};
image.onkeydown=e=>{
  if(e.key==='Enter'||e.key===' '){e.preventDefault();image.click()}
};
dialog.onkeydown = event => {
  if (event.key === 'ArrowLeft') move(-1);
  if (event.key === 'ArrowRight') move(1);
};
dialog.onclose = () => {
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  opener?.focus();
};
window.addEventListener('hashchange', showPiece);
showPiece();
