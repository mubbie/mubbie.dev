// ─── The Seattle waterfront, drawn pixel by pixel: the time of day, the weather and the moon ───
//
// sky.js decides what to show and when. scene() draws everything that stands still, once;
// the function it returns copies that onto the canvas with the rain or snow of one moment.

const hex = (c) => [1, 3, 5].map((j) => parseInt(c.slice(j, j + 2), 16));
// Colour a moved toward colour b, k from 0 to 1
const mix = (a, b, k) => { const p = hex(a), s = hex(b); return '#' + p.map((v, i) => Math.round(v + (s[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
// Overcast skies, top to horizon, for each time of day
const SKIES = {
  rain: {
    night: ['#0c121e', '#131d31', '#1d2b45', '#2a3d5b', '#3a5272', '#4e6b8a', '#6785a0'],
    day: ['#5f7788', '#6e8697', '#8097a6', '#93a8b4', '#a6b8c1', '#b9c7cc', '#cdd6d6'],
    sunrise: ['#3a3d58', '#524f6d', '#6d6782', '#8b8095', '#a898a3', '#c4b0ac', '#dcc8b8'],
    sunset: ['#0f1421', '#1a2035', '#2d2f4a', '#48425c', '#6a566c', '#906e79', '#b68b86'],
  },
  snow: {
    night: ['#0f1528', '#182140', '#253154', '#36456b', '#4a5b82', '#647699', '#8293b0'],
    day: ['#8ba2b5', '#9bb0c0', '#acbecb', '#bdccd5', '#ced9df', '#dde5e8', '#eceff0'],
    sunrise: ['#5b5c7c', '#75718f', '#9088a1', '#aba0b1', '#c5b8c0', '#dccecb', '#efe2d6'],
    sunset: ['#151a2e', '#232947', '#3b3c61', '#5a5278', '#7f6a8b', '#a5869b', '#c9a6a9'],
  },
};
// The moon as it is tonight: phase 0 new, 0.25 first quarter, 0.5 full, 0.75 last quarter
function drawMoon(dot, cx, cy, R, phase, light, sky) {
  // Lit toward the sun below the horizon: lower right while it grows, lower left while it shrinks
  const tilt = phase < 0.5 ? 0.5 : -0.5, k = Math.cos(2 * Math.PI * phase), shade = mix(light, sky[2], 0.86), sea = mix(light, sky[4], 0.35);
  const seas = [[-4, -5, 3.4], [3, -3, 2.6], [-6, 1, 2.6], [1, 4, 2.2], [5, 3, 1.6]];
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    if (x * x + y * y > R * R + 4) continue;
    const u = x * Math.cos(tilt) + y * Math.sin(tilt), v = -x * Math.sin(tilt) + y * Math.cos(tilt);
    const edge = Math.sqrt(Math.max(0, R * R + 4 - v * v));
    const lit = phase < 0.5 ? u > edge * k + 0.01 : u < -edge * k - 0.01;
    const dark = seas.some(([a, b, r]) => (x - a) ** 2 + (y - b) ** 2 <= r * r);
    dot(cx + x, cy + y, lit ? (dark ? sea : light) : shade);
  }
}
const seeded = (n) => () => (n = n * 16807 % 2147483647) / 2147483647;
// A bank of flat-bottomed clouds
function clouds(box, sky, snowing) {
  const r = seeded(77);
  for (let i = 0; i < 26; i++) {
    const x = r() * 540 - 30, y = 24 + r() * 27, n = 3 + r() * 4 | 0, body = mix(sky[1], sky[3], 0.25 + r() * 0.5), top = mix(body, sky[5], snowing ? 0.4 : 0.26);
    let at = x;
    for (let j = 0; j < n; j++) {
      const R = 4 + r() * (j && j < n - 1 ? 6 : 2) | 0;
      for (let k = -R; k <= 0; k++) { const w = Math.sqrt(R * R - k * k) | 0; box(at - w, y + k, 2 * w + 1, 1, k < -R + 2 ? top : body); }
      at += R * 1.5;
    }
    box(x - 6, y + 1, at - x + 6, 1, body);
  }
}
// City and lamp light stretching across the wet water
function glimmer(box, gold, light) {
  const r = seeded(5);
  for (const [x, w, n, far] of [[352, 34, 60, 1], [306, 5, 9, 1], [110, 4, 14, 0], [405, 4, 14, 0]])
    for (let i = 0; i < n; i++) box(x - w + r() * w * 2, 89 + r() * 19, 1 + r() * (far ? 4 : 5), 1, r() < 0.7 ? gold : light);
}
// Lamplight in the rain
function halo(g, x, y, night) {
  for (const [R, a] of [[15, 0.07], [10, 0.1], [6, 0.16]]) {
    g.fillStyle = night ? `rgba(161,226,255,${a})` : `rgba(255,240,179,${a})`;
    for (let i = -R; i <= R; i++) { const j = Math.sqrt(R * R - i * i) | 0; g.fillRect(x - j, y + i, 2 * j + 1, 1); }
  }
}
// What falls, at tick t (15 a second). Where each drop starts comes from a fixed list.
const HASH = Array.from({ length: 3000 }, seeded(4242));
const h = (i) => HASH[i % 3000];
function fall(g, weather, phase, t) {
  const day = phase === 'day' || phase === 'sunrise';
  if (weather === 'snow') {
    for (let i = 0; i < 400; i++) {
      const near = i % 4 === 0, v = near ? 0.75 : 0.32 + h(i) * 0.2, y = (h(i + 1000) * 128 + t * v) % 128;
      const x = (h(i + 2000) * 540 + Math.sin(t / 22 + i) * (near ? 4 : 2) + t * 0.12) % 530;
      if (y > 118) continue;
      g.fillStyle = near ? '#fff' : day ? 'rgba(255,255,255,.85)' : 'rgba(214,226,246,.62)';
      g.fillRect(x | 0, y | 0, near ? 2 : 1, near ? 2 : 1);
    }
    return;
  }
  const n = weather === 'light' ? 130 : 430;
  for (let i = 0; i < n; i++) {
    const near = i % 5 === 0, v = near ? 6.5 : 4 + h(i) * 1.2, len = near ? 7 : 4, y = (h(i + 1000) * 140 + t * v) % 140 - 6 | 0;
    const x = ((h(i + 2000) * 560 - (t * v / 5)) % 560 + 560) % 560;
    g.fillStyle = day ? (near ? 'rgba(246,251,255,.8)' : 'rgba(240,247,252,.5)') : (near ? 'rgba(178,208,236,.62)' : 'rgba(150,182,214,.36)');
    for (let j = 0; j < len && y + j < 118; j++) g.fillRect(x - (j / 3 | 0) | 0, y + j, 1, 1);
  }
  // Rings on the water and little splashes on the path, each lasting a few ticks
  const tick = t / 3 | 0;
  for (let i = 0; i < (weather === 'light' ? 9 : 26); i++) {
    const k = (i * 37 + tick * 53) % 2000, x = 148 + h(k) * 232 | 0, y = 91 + h(k + 211) * 16 | 0, wide = 1 + t % 3 | 0;
    g.fillStyle = day ? 'rgba(240,248,252,.55)' : 'rgba(158,186,220,.5)';
    g.fillRect(x - wide, y, 2 * wide + 1, 1);
    if (i % 3 === 0) { g.fillRect(h(k + 97) * 520 | 0, 117, 1, 1); g.fillRect((h(k + 97) * 520 | 0) + 2, 116, 1, 1); }
  }
}

// The same scene every time: a seeded generator, then hand-placed landmarks. In rain and snow
// `wet` greys the sky and hides the sun, moon, stars and most of Mount Rainier.
function seattle(canvas, { phase, weather, moon }) {
const wet=weather!=='clear',snowing=weather==='snow';
const night=phase==='night',day=phase==='day',dawn=phase==='sunrise';
let g=canvas.getContext('2d'),seed=31;
const r=n=>((seed=seed*16807%2147483647)/2147483647*n)|0;
const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.floor(x),Math.floor(y),w,h)},dot=(x,y,c)=>box(x,y,1,1,c);
function line(x,y,a,b,c){let n=Math.max(Math.abs(a-x),Math.abs(b-y))||1;for(let i=0;i<=n;i++)dot(Math.round(x+i*(a-x)/n),Math.round(y+i*(b-y)/n),c)}
function circle(x,y,R,c){for(let i=-R;i<=R;i++){let j=Math.floor(Math.sqrt(R*R-i*i));box(x-j,y+i,2*j+1,1,c)}}
const ink='#0b1220',dark='#131d34',light=night?'#a1e2ff':'#fff0b3',gold=night?'#61abc9':'#ffa152',sky=wet?SKIES[snowing?'snow':'rain'][phase]:day?['#409acf','#58b3e5','#64bcec','#87cdf1','#b6def1','#d7e9e7','#fff6db']:dawn?['#534881','#8864a3','#ce82ad','#f9a6a0','#ffb676','#ffdc89','#fff5d2']:night?['#0b1220','#101934','#1b2953','#273c6a','#365686','#4877a3','#70abc1']:['#0b1220','#1a203f','#383369','#704c88','#c16587','#fc896e','#ffcb7c'];
const T=(c,k)=>wet?mix(c,sky[3],k):c;
for(let y=0;y<88;y++){let t=Math.min(5.999,y/14),k=t|0,col=[1,3,5].map(j=>{let a=parseInt(sky[k].slice(j,j+2),16),b=parseInt(sky[k+1].slice(j,j+2),16);return Math.round((a+(b-a)*(t-k))/3)*3});box(0,y,520,1,'rgb('+col+')')}
for(let i=0;i<105;i++){let x=r(520),y=r(49);if(day||dawn||wet)continue;dot(x,y,i%3?'#a097b5':light);if(i%18==0){box(x-1,y,3,1,light);box(x,y-1,1,3,light)}}
if(!wet){if(night)drawMoon(dot,201,42,13,moon,light,sky);else circle(201,day?27:67,13,light)}
for(let i=0;i<17;i++){let x=r(510),y=33+r(40);for(let j=0;j<15;j++){let xx=x+r(49),yy=y-Math.round(Math.sin((xx-x)/16)*r(6));box(xx,yy,5+r(19),1+r(2),T(day?'#e4f1f6':dawn?'#ffd8b6':night?'#344474':y<53?'#805486':'#e17b87',.8));if(j%4==0)box(xx-7,y+2,12+r(22),1,T(day?'#ffffff':night?'#445997':'#ffac85',.8))}}
if(wet)clouds(box,sky,snowing);
function ridge(pts,c){for(let i=1;i<pts.length;i++){let [x,y]=pts[i-1],[a,b]=pts[i];for(let j=x;j<a;j++){let h=Math.round(y+(b-y)*(j-x)/(a-x))+r(2);box(j,h,1,92-h,c)}}}
ridge([[0,52],[44,58],[82,72],[96,65],[127,73],[152,69],[192,78],[214,72],[232,64],[246,58],[257,47],[262,46],[266,43],[276,43],[287,54],[296,60],[311,63],[322,72],[369,60],[406,64],[458,55],[520,73]],T(day?'#5681a4':night?'#304071':'#7c5478',.62));
let snow=day?'#fffbf3':night?'#83aac6':'#ffc195';snow=T(snow,.78);ridge([[222,70],[242,60],[251,54],[257,47],[263,46],[266,43],[275,43],[285,54],[290,58]],snow);
ridge([[218,71],[242,61],[249,58],[246,62],[254,55],[258,54],[263,48],[262,53],[271,46],[268,52],[276,48],[284,54],[290,58],[308,68]],T(day?'#5681a4':night?'#304071':'#7c5478',.62));
for(let i=0;i<30;i++){let x=242+r(32),y=Math.round(68-(x-240)*.62)+r(7);line(x,y,x-3-r(6),y+3,T(day?'#97c5df':night?'#466495':'#b77888',.72))}
ridge(Array.from({length:27},(_,i)=>[i*20,71+r(9)]),T(day?'#395f76':night?'#243155':'#503d64',.3));
const deep='#1a2645',cap=night?'#b9c9e6':phase==='sunset'?'#e6d3dc':'#f4f8fb',capDim=mix(cap,dark,.38);
for(let layer=0;layer<2;layer++){
for(let x=-2;x<524;){let w=4+r(10),h=6+r(7)+Math.round(31*Math.exp(-(((x-358)/35)**2))*r(11)/10)+r(9)*(x<140),y=90-h+layer*3,base=layer?deep:'#363058';
if(x<160||x>282){box(x,y,w,h,base);box(x+1,y-2,w-4,2,base);if(snowing){box(x,y-1,w,1,cap);box(x+1,y-3,w-4,1,cap)}box(x,y,1,h,layer?'#373656':'#774c6c');
for(let a=x+2;a<x+w-1;a+=3)for(let b=y+2;b<88;b+=3)if(r(5)<3)box(a,b,1+r(2),1,r(4)?'#665073':gold)}x+=w+1}}
for(let [x,y,h] of [[346,37,51],[357,43,46],[373,50,39],[330,55,33]]){
box(x,y,10,h,dark);box(x+1,y-2,7,2,dark);if(snowing){box(x,y-1,10,1,cap);box(x+1,y-3,7,1,cap)}box(x+2,y-5,1,4,ink);dot(x+2,y-6,'#ff8866');for(let j=y+2;j<88;j+=3)for(let k=x+1;k<x+9;k+=3)box(k,j,2,1,r(5)?'#444160':light)}
let x=306;for(let a of [-1,1]){for(let u=0;u<2;u++){line(x+u,45,x+u+a*5,86,dark);line(x+u,65,x+u+a*5,39,dark)}}box(x,20,1,45,dark);dot(x,19,'#ff8478');box(x-2,30,5,6,dark);box(x-6,34,13,6,dark);box(x-9,35,19,3,dark);box(x-11,36,23,1,dark);if(snowing){box(x-6,33,13,1,cap);box(x-10,35,21,1,cap)}box(x-5,39,11,1,light);box(x-3,41,7,2,ink);box(x-3,56,7,3,dark);
for(let y=88;y<126;y++){box(0,y,520,1,day?T(y<93?'#64abcb':y<105?'#3683a9':'#2c6285',.45):y<92?'#4b456f':y<103?'#333862':deep);for(let i=0;i<95;i++){let x=r(520);box(x,y,1+r(8),1,Math.abs(x-198)<5+r(17)&&!night&&!day?(r(2)?wet?T('#5c5480',.35):gold:wet?'#242c50':light):day?T(r(3)?'#619fc1':'#90c5db',.45):r(6)==0&&x>297&&x<382?'#c67a78':r(2)?T('#5c5480',.35):'#242c50')}}
if(wet&&!day)glimmer(box,gold,light);
function boat(x,y){box(x-6,y+2,49,1,'#b6bcce');box(x,y-1,34,3,dark);box(x+3,y-5,27,5,'#b9b8b3');box(x+5,y-8,5,4,light);box(x+23,y-8,5,4,light);if(snowing){box(x+3,y-6,27,1,cap);box(x+5,y-9,5,1,cap);box(x+23,y-9,5,1,cap)}box(x+16,y-10,1,6,dark);box(x+15,y-7,4,3,dark);box(x+3,y-2,27,2,'#2f6470');for(let i=4;i<30;i+=3)box(x+i,y-4,2,1,dark);dot(x+32,y-2,gold)}boat(night?227:151,99);
function pine(x,y,h,c){box(x,y-h,2,h,c);for(let j=2;j<h*.89;j++){let w=(j/h*13*(.4+r(6)/7))|0;box(x-w,y-h+j,2*w+1,1,c);if(r(3)==0)box(x-w-2,y-h+j+1,w*2+4,1,c);if(snowing&&(w<2?j%2:(j*7+x)%4==0)){let o=(j*13+x*5)%3;box(x-w+o*(w>>1),y-h+j,Math.max(1,w*.55|0),1,(j+x)%3?capDim:cap)}}}
for(let i=0;i<75;i++){let x=r(520);if(x<140||x>388)pine(x,119,(Math.abs(x-259)-105)*.47+r(17),r(2)?dark:ink)}
for(let j=0;j<520;j+=15)box(j,109,2,10,ink);box(0,109,520,1,ink);box(0,118,520,13,ink);box(0,119,520,1,'#2c3145');if(snowing){box(0,108,520,1,cap);box(0,117,520,2,cap)}
for(let x of [109,404]){box(x,78,2,40,ink);box(x-3,75,8,3,light);box(x-4,74,10,2,ink);if(snowing)box(x-4,73,10,1,cap);if(wet&&!day)halo(g,x+1,77,night);box(x-1,72,4,2,ink);box(x-3,78,8,1,ink)}
for(let x of [169,178,156]){let y=49+r(9);line(x-3,y,x,y+2,dark);line(x,y+2,x+3,y,dark)}
x=night?266:246;
for(let n of [x-7,x+7]){circle(n,113,5,ink);circle(n,113,4,'#4e4960');circle(n,113,3,'#232942');line(n,113,x+1,113,gold);line(n,113,n-3+(n<x?8:1),106,gold)}
line(x-2,106,x+5,106,gold);line(x,113,x+5,106,gold);line(x-3,104,x+1,113,ink);circle(x+2,98,3,ink);box(x+3,98,3,2,'#c5805d');line(x-4,104,x,100,'#fc6347');line(x-4,105,x+1,100,'#fc6347');line(x-2,105,x+1,102,'#ff8459');line(x+1,101,x+5,105,ink);line(x-4,105,x+1,108,ink);line(x+1,108,x,113,ink);line(x-4,105,x-3,110,ink);box(x-1,113,3,1,light);box(x-4,110,3,1,light);
}

// The sky fades out toward the top so it melts into the page
function fadeTop(g, phase, dark) {
  const fade = g.createLinearGradient(0, 0, 0, phase === 'day' || (!dark && phase === 'night') ? 48 : 69);
  for (const [at, v] of [[0, 0], [0.15, 0.035], [0.38, 0.29], [0.64, 0.69], [0.86, 0.94], [1, 1]]) fade.addColorStop(at, `rgba(0,0,0,${v})`);
  g.save();
  g.globalCompositeOperation = 'destination-in';
  g.fillStyle = fade;
  g.fillRect(0, 0, 520, 128);
  g.restore();
}

// weather is 'clear', 'light' (rain), 'rain' or 'snow'; moon is SunCalc's phase, 0 to 1
export function scene(canvas, { phase, weather, moon, dark }) {
  const still = Object.assign(document.createElement('canvas'), { width: 520, height: 128 });
  seattle(still, { phase, weather, moon });
  const g = canvas.getContext('2d');
  return (tick) => {
    g.clearRect(0, 0, 520, 128);
    g.drawImage(still, 0, 0);
    if (weather !== 'clear') fall(g, weather, phase, tick);
    fadeTop(g, phase, dark);
  };
}
