const input = document.querySelector<HTMLInputElement>('#menu-search')!;
const clear = document.querySelector<HTMLButtonElement>('#clear-search')!;
const sections = [...document.querySelectorAll<HTMLElement>('.menu-section')];
const links = [...document.querySelectorAll<HTMLAnchorElement>('.category-link')];
const items = [...document.querySelectorAll<HTMLElement>('.menu-item')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const normalize = (value: string) => value.normalize('NFKD').replace(/[\u064B-\u065F\u0670\u0640]/g, '').toLocaleLowerCase().trim();
function activate(id: string) {
  links.forEach(link => { const active = link.dataset.category === id; link.classList.toggle('active',active); if(active) link.setAttribute('aria-current','location'); else link.removeAttribute('aria-current'); });
  const active = links.find(link=>link.dataset.category===id);
  const scroller = active?.parentElement;
  if (active && scroller) {
    const left = active.offsetLeft - scroller.offsetLeft;
    if(left < scroller.scrollLeft || left + active.offsetWidth > scroller.scrollLeft+scroller.clientWidth) scroller.scrollTo({left:left-scroller.clientWidth/2+active.offsetWidth/2,behavior:reduced.matches?'instant':'smooth'});
  }
}
function filterMenu() {
  const query = normalize(input.value);
  let count = 0;
  items.forEach(item=>{ const match = normalize(item.dataset.search || '').includes(query); item.hidden = !match; if(match) count++; });
  sections.forEach(section=>{
    const count = section.querySelectorAll('.menu-item:not([hidden])').length;
    section.hidden = !count;
    const link = links.find(link=>link.dataset.category===section.id);
    if(link) link.hidden = !count;
    section.querySelector('.section-count')!.textContent = `${count} ${count===1?'item':'items'}`;
  });
  clear.hidden = !input.value;
  document.querySelector('#no-results')!.toggleAttribute('hidden', count>0);
  document.querySelector('#item-count')!.textContent = `${count} ${count===1?'item':'items'}`;
  document.querySelector('#search-status')!.textContent = query ? `${count} matching menu items` : 'All menu items shown';
  activate(sections.find(s=>!s.hidden)?.id || '');
}
input.addEventListener('input',filterMenu);
function resetSearch() { input.value=''; filterMenu(); input.focus(); }
clear.addEventListener('click',resetSearch);
document.querySelector('#reset-search')?.addEventListener('click',resetSearch);
links.forEach(link=>link.addEventListener('click',()=>activate(link.dataset.category!)));
let ticking = false;
function trackCategory() {
  const offset = (document.querySelector('.category-nav') as HTMLElement).offsetHeight + 85;
  const visible = sections.filter(section=>!section.hidden);
  const current = [...visible].reverse().find(section=>section.getBoundingClientRect().top<=offset) || visible[0];
  if(current) activate(current.id);
  ticking=false;
}
window.addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(trackCategory);}},{passive:true});
trackCategory();

// One passive, frame-limited loop; animate only visible background layers.
const motionBands = [...document.querySelectorAll<HTMLElement>('.menu-motion')];
let motionFrame = 0;
function renderMotion() {
  motionFrame = 0;
  if (reduced.matches) return;
  const height = window.innerHeight;
  const mobile = window.innerWidth <= 680;
  motionBands.forEach(band => {
    if (band.closest<HTMLElement>('.menu-section')?.hidden) return;
    const rect = band.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > height) return;
    const progress = Math.max(-1, Math.min(1, (height / 2 - rect.top - rect.height / 2) / (height / 2 + rect.height / 2)));
    band.querySelectorAll<HTMLElement | SVGElement>('[data-drift]').forEach(piece => {
      const speed = Number(piece.dataset.drift);
      const angle = Number(piece.dataset.angle || 0);
      const x = Math.sin(progress * Math.PI) * speed * (mobile ? 28 : 65);
      const y = progress * speed * (mobile ? -45 : -100);
      piece.style.transform = `translate(-50%, -50%) translate3d(${x}px, ${y}px, 0) rotate(${angle + progress * speed * 90}deg)`;
    });
  });
}
function scheduleMotion() {
  if (!motionFrame && !reduced.matches) motionFrame = requestAnimationFrame(renderMotion);
}
window.addEventListener('scroll', scheduleMotion, { passive: true });
window.addEventListener('resize', scheduleMotion, { passive: true });
input.addEventListener('input', scheduleMotion);
clear.addEventListener('click', scheduleMotion);
document.querySelector('#reset-search')?.addEventListener('click', scheduleMotion);
reduced.addEventListener('change', () => {
  if (reduced.matches) {
    cancelAnimationFrame(motionFrame); motionFrame = 0;
    motionBands.forEach(band => band.querySelectorAll<HTMLElement | SVGElement>('[data-drift]').forEach(piece => piece.style.removeProperty('transform')));
  } else scheduleMotion();
});
scheduleMotion();
