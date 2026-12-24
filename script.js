// Aryan Parashar — personal portfolio
// Plain JavaScript: no npm install, build system, or API keys required.

document.documentElement.classList.add('js-active');

const menuToggle = document.getElementById('menuToggle');
const mobileNav = document.getElementById('mobileNav');
const themeToggle = document.getElementById('themeToggle');
const filters = document.querySelectorAll('[data-filter]');
const projectCards = document.querySelectorAll('[data-category]');

const setMenuOpen = (isOpen) => {
  menuToggle.setAttribute('aria-expanded', String(isOpen));
  menuToggle.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
  mobileNav.classList.toggle('is-open', isOpen);
  mobileNav.inert = !isOpen;
  document.body.classList.toggle('menu-open', isOpen);
};

menuToggle.addEventListener('click', () => {
  setMenuOpen(menuToggle.getAttribute('aria-expanded') !== 'true');
});

mobileNav.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => setMenuOpen(false));
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') setMenuOpen(false);
});

window.matchMedia('(min-width: 821px)').addEventListener('change', (event) => {
  if (event.matches) setMenuOpen(false);
});

// Theme persists across visits when browser storage is available.
const applyTheme = (theme) => {
  document.documentElement.setAttribute('data-theme', theme);
  themeToggle.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`);
  themeToggle.setAttribute('title', `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`);
};
let savedTheme = 'dark';
try { savedTheme = localStorage.getItem('aryan-portfolio-theme') || 'dark'; } catch (_) {}
applyTheme(savedTheme === 'light' ? 'light' : 'dark');

themeToggle.addEventListener('click', () => {
  const nextTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  applyTheme(nextTheme);
  try { localStorage.setItem('aryan-portfolio-theme', nextTheme); } catch (_) {}
});

// Real project filtering: hide cards that don't match the selected category.
filters.forEach((button) => {
  button.addEventListener('click', () => {
    const category = button.dataset.filter;
    filters.forEach((filter) => {
      const selected = filter === button;
      filter.classList.toggle('is-active', selected);
      filter.setAttribute('aria-pressed', String(selected));
    });
    projectCards.forEach((card) => {
      card.hidden = category !== 'all' && card.dataset.category !== category;
    });
  });
});

// Reveal on scroll, while respecting reduced-motion preferences.
const revealItems = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.09, rootMargin: '0px 0px 40px 0px' });
  revealItems.forEach((item) => revealObserver.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add('is-visible'));
}

// Current year automatically updates.
document.getElementById('year').textContent = String(new Date().getFullYear());

// Each project owns its own selector. Without JS the details show every step.
projectCards.forEach((card) => {
  const controls = card.querySelector('.walk-controls');
  if (!controls) return;
  const steps = card.querySelectorAll('.walk-step');
  const buttons = controls.querySelectorAll('button');
  function selectStep(index) {
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    steps.forEach((step, i) => { step.hidden = i !== index; });
  }
  buttons.forEach((button, i) => button.addEventListener('click', () => selectStep(i)));
  selectStep(0);
  controls.hidden = false;

});

// Every card has a permanent link, including projects without a walkthrough.
projectCards.forEach((card) => {
  const share = card.querySelector('.share-project');
  share.hidden = false;
  share.setAttribute('aria-label', 'Copy link to ' + card.querySelector('h3').textContent);
  share.setAttribute('aria-live', 'polite');
  let reset;
  share.addEventListener('click', async () => {
    const url = new URL(location.pathname, location.origin);
    url.hash = card.id;
    try {
      await navigator.clipboard.writeText(url.href);
      share.textContent = 'Copied!';
      clearTimeout(reset);
      reset = setTimeout(() => { share.textContent = 'Copy link'; }, 2000);
    } catch {
      window.prompt('Copy this project link', url.href);
    }
  });
});

// Shared links always open the right card, even after filtering.
function revealLinkedProject() {
  const target = document.getElementById(location.hash.slice(1));
  if (!target?.matches('[data-category]')) return;
  if (target.hidden) document.querySelector('[data-filter="all"]').click();
  const walkthrough = target.querySelector('.walk');
  if (walkthrough) walkthrough.open = true;
  target.scrollIntoView({block: 'start'});
}
window.addEventListener('hashchange', revealLinkedProject);
revealLinkedProject();

// Quick navigation uses existing project titles and section anchors.
const finder = document.querySelector('#finder');
const jump = document.querySelector('#jump');
const lookup = document.querySelector('#lookup');
const results = document.querySelector('#results');
const routes = [...projectCards].map(card => [card.id, card.querySelector('h3').textContent, 'PROJECT'])
  .concat([...mobileNav.querySelectorAll('a')].map(a => [a.hash.slice(1), a.textContent, 'SECTION']));
function searchRoutes() {
  results.replaceChildren();
  for (const [id, title, type] of routes) {
    if (!(title + ' ' + type).toLowerCase().includes(lookup.value.trim().toLowerCase())) continue;
    const link = document.createElement('a');
    link.href = '#' + id;
    const tag = document.createElement('small');
    tag.textContent = type;
    link.append(tag, title);
    link.onclick = () => {
      finder.close();
      if (type === 'PROJECT') {
        document.querySelector('[data-filter="all"]').click();
        if (location.hash === link.hash) revealLinkedProject();
      }
    };
    results.append(link);
  }
  if (!results.childElementCount) {
    const empty = document.createElement('p');
    empty.textContent = 'No matches. Try a project name or section.';
    results.append(empty);
  }
}
function openFinder() {
  setMenuOpen(false);
  lookup.value = '';
  searchRoutes();
  finder.showModal();
  lookup.focus();
}
jump.hidden = false;
if (/Mac|iPhone|iPad/.test(navigator.platform)) jump.querySelector('kbd').textContent = '⌘ K';
jump.onclick = openFinder;
document.querySelector('#dismiss').onclick = () => finder.close();
lookup.oninput = searchRoutes;
document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    if (!finder.open) openFinder();
  }
});
finder.addEventListener('keydown', event => {
  const links = [...results.querySelectorAll('a')];
  if (event.target === lookup && event.key === 'Enter') links[0]?.click();
  if (!links.length || !['ArrowDown','ArrowUp'].includes(event.key)) return;
  event.preventDefault();
  const i = links.indexOf(document.activeElement);
  const next = event.key === 'ArrowDown' ? i + 1 : i <= 0 ? links.length - 1 : i - 1;
  links[next % links.length].focus();
});
const reading = document.querySelector('#reading');
function updateReading() {
  const total = document.documentElement.scrollHeight - innerHeight;
  reading.style.transform = 'scaleX(' + (total > 0 ? Math.max(0, Math.min(1,scrollY/total)) : 0) + ')';
}
window.addEventListener('scroll', updateReading, {passive:true});
window.addEventListener('resize',updateReading);
updateReading();

// Generate three point clouds with equal point counts so shapes can morph in place.
function startStudio() {
  const canvas = document.querySelector('#sculpture');
  const ctx = canvas.getContext('2d');
  if (!ctx) { canvas.closest('.studio').hidden = true; return; }
  const {sin,cos,PI} = Math;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const motion = document.querySelector('#motion');
  const forms = [...document.querySelectorAll('[data-form]')];
  const clouds = [[],[],[]];
  const N = 192, M = 32;
  for (let i=0; i<N; i++) {
    const a = i * 2*PI/N;
    const radius = .57 + .23*cos(3*a);
    for (let j=0; j<M; j++) {
      const b = j * 2*PI/M;
      const r = radius + .17*cos(b);
      clouds[0].push([r*cos(2*a), r*sin(2*a), .34*sin(3*a)+.17*sin(b)]);
      const lat = PI*((j+.5)/M-.5);
      const ripple = .77 + .065*cos(6*a+5*lat)*cos(lat);
      clouds[1].push([ripple*cos(lat)*cos(a),ripple*sin(lat),ripple*cos(lat)*sin(a)]);
      const x = (i/(N-1)-.5)*1.6, z = (j/(M-1)-.5)*1.25;
      clouds[2].push([x,.28*sin(5*x+3*z)+.13*cos(7*z-2*x),z]);
    }
  }
  let current = clouds[0].map(p=>p.slice()), form=0, yaw=.25, pitch=-.48;
  let playing=!reduced.matches, visible=true, frame=0, last=0, morph=false, drag=null;
  function schedule() {
    if (!frame && visible && !document.hidden) frame=requestAnimationFrame(draw);
  }
  function draw(now) {
    frame=0;
    const elapsed=Math.min(50,now-last);
    if (elapsed<30 && playing && !drag) {schedule();return;}
    last=now;
    if (playing && !drag) yaw+=elapsed*.00023;
    const sx=sin(pitch),cx=cos(pitch),sy=sin(yaw),cy=cos(yaw);
    const w=canvas.width,h=canvas.height, scale=h*.435;
    const light=document.documentElement.dataset.theme==='light';
    ctx.clearRect(0,0,w,h);
    ctx.globalCompositeOperation=light?'source-over':'lighter';
    const hues=light?['#446c07','#087563','#1551a4','#6025ac']:['#d4ff6b','#58f9c9','#64c6ff','#bc94ff'];
    let moving=false;
    for (let i=0;i<current.length;i++) {
      const point=current[i], goal=clouds[form][i];
      if (morph) for(let k=0;k<3;k++) {
        const delta=goal[k]-point[k];
        if (Math.abs(delta)>.001 && !reduced.matches) {moving=true;point[k]+=delta*.16;}
        else point[k]=goal[k];
      }
      const [x,y,z]=point;
      const yy=y*cx-z*sx, zz=z*cx+y*sx;
      const xx=x*cy+zz*sy, depth=zz*cy-x*sy;
      const p=scale/(1-depth*.19);
      const size=(1.19+depth*.48)*h/360;
      ctx.globalAlpha=Math.min(.98,Math.max(.14,.56+depth*.48));
      ctx.fillStyle=hues[Math.max(0,Math.min(3,Math.floor((x+y*.65+1)*2)))];
      ctx.fillRect(w/2+xx*p,h/2+yy*p,size,size);
    }
    morph=moving;
    if ((playing&&!drag)||morph) schedule();
  }
  function playback(value) {
    playing=value;
    motion.textContent='';
    motion.dataset.playing=String(playing);
    motion.title=playing?'Pause animation':'Play animation';
    motion.setAttribute('aria-label',motion.title);
    schedule();
  }
  motion.onclick=()=>playback(!playing);
  reduced.addEventListener('change',()=>playback(!reduced.matches));
  forms.forEach((button,index)=>button.onclick=()=>{
    form=index; morph=true;
    yaw=.25; pitch=form===2?-.65:-.48;
    forms.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    document.querySelector('#figIndex').textContent='0'+(form+1);
    schedule();
  });
  canvas.onpointerdown=e=>{
    if (!e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    drag=[e.clientX,e.clientY];
  };
  canvas.onpointermove=e=>{
    if(!drag||!e.isPrimary)return;
    yaw+=(e.clientX-drag[0])*.012;
    pitch-=(e.clientY-drag[1])*.012;
    drag=[e.clientX,e.clientY];schedule();
  };
  canvas.onlostpointercapture=()=>{drag=null;schedule();};
  canvas.onkeydown=e=>{
    if (!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    yaw+=e.key==='ArrowLeft'?-.2:e.key==='ArrowRight' ? .2 : 0;
    pitch+=e.key==='ArrowUp' ? .2 : e.key==='ArrowDown'?-.2:0;
    schedule();
  };
  new ResizeObserver(()=>{
    const ratio=Math.min(devicePixelRatio,2);
    canvas.width=Math.round(canvas.clientWidth*ratio);
    canvas.height=Math.round(canvas.clientHeight*ratio);
    schedule();
  }).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule();}).observe(canvas);
  new MutationObserver(schedule).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  document.addEventListener('visibilitychange',schedule);
  playback(playing);
}
startStudio();
