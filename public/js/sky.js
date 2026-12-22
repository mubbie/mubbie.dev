// ─── The Seattle waterfront at the bottom of the page, drawn pixel by pixel ───
//
// It follows the real light in Seattle (sunrise, midday, sunset, night via SunCalc).
// A tap shows the next time of day; it drifts back to Seattle time after 20 seconds.

import SunCalc from './vendor/suncalc.js';
import { q } from './util.js';

const PACIFIC = 'America/Los_Angeles';
const SEATTLE = [47.6062, -122.3321];
const RESUME_MS = 20000;
export const SKY_LABELS = { sunrise: 'sunrise', day: 'midday', sunset: 'sunset', night: 'night' };
const PHASES = Object.keys(SKY_LABELS);

let skyMode = 'auto';
let lastPhase = null;
let lastDark = null;
let resetTimer = null;

const isDark = () => document.documentElement.dataset.theme === 'dark';

// The same scene every time: a seeded generator, then hand-placed landmarks
function seattle(canvas, phase = 'night') {
const night=phase==='night',day=phase==='day',dawn=phase==='sunrise';
let g=canvas.getContext('2d'),seed=31;
const r=n=>((seed=seed*16807%2147483647)/2147483647*n)|0;
const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.floor(x),Math.floor(y),w,h)},dot=(x,y,c)=>box(x,y,1,1,c);
function line(x,y,a,b,c){let n=Math.max(Math.abs(a-x),Math.abs(b-y))||1;for(let i=0;i<=n;i++)dot(Math.round(x+i*(a-x)/n),Math.round(y+i*(b-y)/n),c)}
function circle(x,y,R,c){for(let i=-R;i<=R;i++){let j=Math.floor(Math.sqrt(R*R-i*i));box(x-j,y+i,2*j+1,1,c)}}
const ink='#0b1220',dark='#131d34',light=night?'#a1e2ff':'#fff0b3',gold=night?'#61abc9':'#ffa152',sky=day?['#409acf','#58b3e5','#64bcec','#87cdf1','#b6def1','#d7e9e7','#fff6db']:dawn?['#534881','#8864a3','#ce82ad','#f9a6a0','#ffb676','#ffdc89','#fff5d2']:night?['#0b1220','#101934','#1b2953','#273c6a','#365686','#4877a3','#70abc1']:['#0b1220','#1a203f','#383369','#704c88','#c16587','#fc896e','#ffcb7c'];
for(let y=0;y<88;y++){let t=Math.min(5.999,y/14),k=t|0,col=[1,3,5].map(j=>{let a=parseInt(sky[k].slice(j,j+2),16),b=parseInt(sky[k+1].slice(j,j+2),16);return Math.round((a+(b-a)*(t-k))/3)*3});box(0,y,520,1,'rgb('+col+')')}
for(let i=0;i<105;i++){let x=r(520),y=r(49);if(day||dawn)continue;dot(x,y,i%3?'#a097b5':light);if(i%18==0){box(x-1,y,3,1,light);box(x,y-1,1,3,light)}}
circle(201,day?27:night?42:67,13,light);if(night)circle(196,38,12,sky[2]);
for(let i=0;i<17;i++){let x=r(510),y=33+r(40);for(let j=0;j<15;j++){let xx=x+r(49),yy=y-Math.round(Math.sin((xx-x)/16)*r(6));box(xx,yy,5+r(19),1+r(2),day?'#e4f1f6':dawn?'#ffd8b6':night?'#344474':y<53?'#805486':'#e17b87');if(j%4==0)box(xx-7,y+2,12+r(22),1,day?'#fff':night?'#445997':'#ffac85')}}
function ridge(pts,c){for(let i=1;i<pts.length;i++){let [x,y]=pts[i-1],[a,b]=pts[i];for(let j=x;j<a;j++){let h=Math.round(y+(b-y)*(j-x)/(a-x))+r(2);box(j,h,1,92-h,c)}}}
ridge([[0,52],[44,58],[82,72],[96,65],[127,73],[152,69],[192,78],[214,72],[232,64],[246,58],[257,47],[262,46],[266,43],[276,43],[287,54],[296,60],[311,63],[322,72],[369,60],[406,64],[458,55],[520,73]],day?'#5681a4':night?'#304071':'#7c5478');
let snow=day?'#fffbf3':night?'#83aac6':'#ffc195';ridge([[222,70],[242,60],[251,54],[257,47],[263,46],[266,43],[275,43],[285,54],[290,58]],snow);
ridge([[218,71],[242,61],[249,58],[246,62],[254,55],[258,54],[263,48],[262,53],[271,46],[268,52],[276,48],[284,54],[290,58],[308,68]],day?'#5681a4':night?'#304071':'#7c5478');
for(let i=0;i<30;i++){let x=242+r(32),y=Math.round(68-(x-240)*.62)+r(7);line(x,y,x-3-r(6),y+3,day?'#97c5df':night?'#466495':'#b77888')}
ridge(Array.from({length:27},(_,i)=>[i*20,71+r(9)]),day?'#395f76':night?'#243155':'#503d64');
const deep='#1a2645';
for(let layer=0;layer<2;layer++){
for(let x=-2;x<524;){let w=4+r(10),h=6+r(7)+Math.round(31*Math.exp(-(((x-358)/35)**2))*r(11)/10)+r(9)*(x<140),y=90-h+layer*3,base=layer?deep:'#363058';
if(x<160||x>282){box(x,y,w,h,base);box(x+1,y-2,w-4,2,base);box(x,y,1,h,layer?'#373656':'#774c6c');
for(let a=x+2;a<x+w-1;a+=3)for(let b=y+2;b<88;b+=3)if(r(5)<3)box(a,b,1+r(2),1,r(4)?'#665073':gold)}x+=w+1}}
for(let [x,y,h] of [[346,37,51],[357,43,46],[373,50,39],[330,55,33]]){
box(x,y,10,h,dark);box(x+1,y-2,7,2,dark);box(x+2,y-5,1,4,ink);dot(x+2,y-6,'#ff8866');for(let j=y+2;j<88;j+=3)for(let k=x+1;k<x+9;k+=3)box(k,j,2,1,r(5)?'#444160':light)}
let x=306;for(let a of [-1,1]){for(let u=0;u<2;u++){line(x+u,45,x+u+a*5,86,dark);line(x+u,65,x+u+a*5,39,dark)}}box(x,20,1,45,dark);dot(x,19,'#ff8478');box(x-2,30,5,6,dark);box(x-6,34,13,6,dark);box(x-9,35,19,3,dark);box(x-11,36,23,1,dark);box(x-5,39,11,1,light);box(x-3,41,7,2,ink);box(x-3,56,7,3,dark);
for(let y=88;y<126;y++){box(0,y,520,1,day?(y<93?'#64abcb':y<105?'#3683a9':'#2c6285'):y<92?'#4b456f':y<103?'#333862':deep);for(let i=0;i<95;i++){let x=r(520);box(x,y,1+r(8),1,Math.abs(x-198)<5+r(17)&&!night&&!day?(r(2)?gold:light):day?(r(3)?'#619fc1':'#90c5db'):r(6)==0&&x>297&&x<382?'#c67a78':r(2)?'#5c5480':'#242c50')}}
function boat(x,y){box(x-6,y+2,49,1,'#b6bcce');box(x,y-1,34,3,dark);box(x+3,y-5,27,5,'#b9b8b3');box(x+5,y-8,5,4,light);box(x+23,y-8,5,4,light);box(x+16,y-10,1,6,dark);box(x+15,y-7,4,3,dark);box(x+3,y-2,27,2,'#2f6470');for(let i=4;i<30;i+=3)box(x+i,y-4,2,1,dark);dot(x+32,y-2,gold)}boat(night?227:151,99);
function pine(x,y,h,c){box(x,y-h,2,h,c);for(let j=2;j<h*.89;j++){let w=(j/h*13*(.4+r(6)/7))|0;box(x-w,y-h+j,2*w+1,1,c);if(r(3)==0)box(x-w-2,y-h+j+1,w*2+4,1,c)}}
for(let i=0;i<75;i++){let x=r(520);if(x<140||x>388)pine(x,119,(Math.abs(x-259)-105)*.47+r(17),r(2)?dark:ink)}
for(let j=0;j<520;j+=15)box(j,109,2,10,ink);box(0,109,520,1,ink);box(0,118,520,13,ink);box(0,119,520,1,'#2c3145');
for(let x of [109,404]){box(x,78,2,40,ink);box(x-3,75,8,3,light);box(x-4,74,10,2,ink);box(x-1,72,4,2,ink);box(x-3,78,8,1,ink)}
for(let x of [169,178,156]){let y=49+r(9);line(x-3,y,x,y+2,dark);line(x,y+2,x+3,y,dark)}
x=night?266:246;
for(let n of [x-7,x+7]){circle(n,113,5,ink);circle(n,113,4,'#4e4960');circle(n,113,3,'#232942');line(n,113,x+1,113,gold);line(n,113,n-3+(n<x?8:1),106,gold)}
line(x-2,106,x+5,106,gold);line(x,113,x+5,106,gold);line(x-3,104,x+1,113,ink);circle(x+2,98,3,ink);box(x+3,98,3,2,'#c5805d');line(x-4,104,x,100,'#fc6347');line(x-4,105,x+1,100,'#fc6347');line(x-2,105,x+1,102,'#ff8459');line(x+1,101,x+5,105,ink);line(x-4,105,x+1,108,ink);line(x+1,108,x,113,ink);line(x-4,105,x-3,110,ink);box(x-1,113,3,1,light);box(x-4,110,3,1,light);
}

// The sky fades out toward the top so it melts into the page
function waterfront(canvas, phase) {
  seattle(canvas, phase);
  const dark = isDark();
  const cx = canvas.getContext('2d');
  canvas.dataset.phase = phase;
  canvas.dataset.mode = String(dark);
  const fade = cx.createLinearGradient(0, 0, 0, phase === 'day' || (!dark && phase === 'night') ? 48 : 69);
  for (const [at, v] of [[0, 0], [0.15, 0.035], [0.38, 0.29], [0.64, 0.69], [0.86, 0.94], [1, 1]]) fade.addColorStop(at, `rgba(0,0,0,${v})`);
  cx.save();
  cx.globalCompositeOperation = 'destination-in';
  cx.fillStyle = fade;
  cx.fillRect(0, 0, 520, 128);
  cx.restore();
}

// The way people say it, like 7:05 am or 10:31 pm. The space never breaks, so pm stays with the time.
export const seattleTime = (d = new Date()) =>
  d.toLocaleTimeString('en-US', { timeZone: PACIFIC, hour: 'numeric', minute: '2-digit', hour12: true }).replace(/\s+/g, '\u00a0').toLowerCase();

// Which light Seattle is in right now
export function lightAt(d = new Date()) {
  const date = new Intl.DateTimeFormat('sv-SE', { timeZone: PACIFIC, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  // 20:00 UTC is midday in Seattle, so getTimes lands on the right local day
  const t = SunCalc.getTimes(new Date(`${date}T20:00:00Z`), ...SEATTLE);
  const valid = ['dawn', 'sunrise', 'sunset', 'dusk'].every((k) => !Number.isNaN(t[k]?.getTime()));
  if (!valid) return { phase: 'day', t };
  const half = 1800000;
  let phase = 'night';
  if (d < t.dawn) phase = 'night';
  else if (d < +t.sunrise + half) phase = 'sunrise';
  else if (d < t.sunset - half) phase = 'day';
  else if (d < t.dusk) phase = 'sunset';
  return { phase, t };
}

const following = (phase) => PHASES[(PHASES.indexOf(phase) + 1) % PHASES.length];
const capital = (s) => s[0].toUpperCase() + s.slice(1);

export function updateSky() {
  const now = new Date();
  const clock = q('#credit time');
  if (clock) {
    clock.textContent = seattleTime(now);
    clock.dateTime = now.toISOString();
  }
  const canvas = q('#skyline');
  if (!canvas?.getContext) return;
  const phase = skyMode === 'auto' ? lightAt(now).phase : skyMode;
  if (phase !== lastPhase || isDark() !== lastDark) {
    try {
      waterfront(canvas, phase);
    } catch (err) {
      console.warn('skyline:', err);
    }
    lastPhase = phase;
    lastDark = isDark();
  }
  const label = SKY_LABELS[phase];
  const view = q('.viewSky');
  view?.setAttribute('aria-label', `Seattle waterfront, ${label}. Show ${SKY_LABELS[following(phase)]} next`);
  if (view) view.title = `See Seattle at ${SKY_LABELS[following(phase)]}`;
  const live = q('#connect .live');
  if (live) {
    live.hidden = skyMode === 'auto';
    live.textContent = `${capital(label)} · Back to Seattle time ↺`;
  }
}

export function setSky(value) {
  clearTimeout(resetTimer);
  skyMode = value;
  updateSky();
  const status = q('#skyStatus');
  if (status) status.textContent = skyMode === 'auto' ? 'Following Seattle time' : `Seattle at ${SKY_LABELS[value]}`;
  if (value !== 'auto') resetTimer = setTimeout(resumeSky, RESUME_MS);
}

export function resumeSky() {
  if (document.activeElement === q('#connect .live')) q('.viewSky')?.focus({ preventScroll: true });
  setSky('auto');
}

function exploreSky() {
  const next = following(lastPhase ?? lightAt().phase);
  setSky(next === lightAt().phase ? 'auto' : next);
}

// The terminal's `sky` command: returns the line to print, or { error }
export function skyCommand(arg) {
  const word = String(arg ?? '').trim().toLowerCase();
  const value = { dusk: 'sunset', dawn: 'sunrise', midday: 'day', noon: 'day', live: 'auto', '': 'auto' }[word] ?? word;
  if (value !== 'auto' && !Object.hasOwn(SKY_LABELS, value)) {
    return { error: 'try sky sunrise, sky day, sky sunset, sky night or sky live.' };
  }
  document.dispatchEvent(new CustomEvent('terminal:close'));
  setSky(value);
  q('.viewSky')?.focus({ preventScroll: true });
  q('#connect')?.scrollIntoView({ block: 'end' });
  return { text: `Seattle at ${SKY_LABELS[value === 'auto' ? lightAt().phase : value]}` };
}

export function initSky() {
  q('.viewSky')?.addEventListener('click', exploreSky);
  q('#connect .live')?.addEventListener('click', resumeSky);
  updateSky();
  setInterval(updateSky, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) updateSky(); });
  // Redraw for the other theme
  new MutationObserver(updateSky).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}
