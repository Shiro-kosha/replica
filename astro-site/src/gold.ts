// Match GoldMaterial's screen-space projection. The band crosses every surface
// at the same screen coordinate, including surfaces outside the hovered element.
const layers: HTMLElement[] = [];
for (const img of document.querySelectorAll<HTMLImageElement>('header img,.clan-art .frame,.node .circle-frame,.clan-name')) {
  const overlay = document.createElement('span');
  overlay.className = 'gold-mask sprite-highlight';
  overlay.setAttribute('aria-hidden','true');
  overlay.style.setProperty('--sprite', `url("${img.src}")`);
  if (img.classList.contains('clan-name')) {
    const label = document.createElement('span');
    label.className = 'name-wrap';
    img.before(label);
    label.append(img,overlay);
  } else {
    img.after(overlay);
  }
  layers.push(overlay);
}
layers.push(...document.querySelectorAll<HTMLElement>('.plate,.cutout,.clan-layout .panel'));
let x = 0, y = 0, queued = false;
function paint() {
  queued = false;
  const w = innerWidth, h = innerHeight;
  const projection = x/w + y/h;
  document.documentElement.style.setProperty('--shine-angle', Math.atan2(h,-w)+'rad');
  for (const layer of layers) {
    const r = layer.getBoundingClientRect();
    const span = r.width/w + r.height/h;
    if (!span || r.bottom<0 || r.top>h) continue;
    const center = (projection-r.left/w-r.top/h)/span*100;
    layer.style.setProperty('--shine-at',center+'%');
    layer.style.setProperty('--shine-width',Math.SQRT2*10/span+'%');
  }
}
function schedule() {
  if (!queued) {queued=true; requestAnimationFrame(paint);}
}
addEventListener('pointermove', e=>{x=e.clientX;y=e.clientY;schedule();},{passive:true});
addEventListener('scroll',schedule,{passive:true,capture:true});
addEventListener('resize',schedule);
addEventListener('click',schedule);
addEventListener('load',schedule);
schedule();
