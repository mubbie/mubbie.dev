// The Boston to Seattle drive. One moving road through the twelve stops in data/places.json, six days
// and five nights, about 110 seconds. The wagon stays put and the country goes past it; ride-land.js
// lends the trees, hills and tiles. It waits for a tap, and the list of stops jumps straight to one.
// With reduced motion it is a still picture of the chosen stop.
// The last day it rains over the Cascades, and clears into the sunset on a wet road.
import { breath, reducedMotion, textScale, ICONS } from './util.js';
import { aim, ME, clamp, smooth, pens, palette, drawMoon, h, mix, INK, LAMP, PEARL, alpha } from './pixels.js';
import { createDriveLife } from './drive-life.js';
import { world, tinter, massif, block, barn, house } from './ride-land.js';
import { driveSeason, grove, snowLight, snowDepth, drift, scatter, flurries, snowfall, leaves, iceTop, falling } from './drive-seasons.js';
const SHIELD = (uid) => `<svg viewBox="0 0 42 44" aria-hidden="true"><defs><clipPath id="${uid}-sh"><path d="M3 6.5C9 2.5 15 4.5 21 1.5c6 3 12 1 18 5 1.6 15-5 27.5-18 35.5C8 34 1.4 21.5 3 6.5z"/></clipPath></defs><path d="M3 6.5C9 2.5 15 4.5 21 1.5c6 3 12 1 18 5 1.6 15-5 27.5-18 35.5C8 34 1.4 21.5 3 6.5z" fill="#fff" transform="translate(21 22) scale(1.09) translate(-21 -22)"/><g clip-path="url(#${uid}-sh)"><rect width="42" height="44" fill="#003f87"/><rect width="42" height="12" fill="#c8102e"/><rect y="12" width="42" height="1.4" fill="#fff"/></g><text x="21" y="10" text-anchor="middle" fill="white" font-family="IBM Plex Sans" font-weight="600" font-size="5">INTERSTATE</text><text x="21" y="32" text-anchor="middle" fill="#fff" font-family="IBM Plex Sans,sans-serif" font-weight="600" font-size="16" letter-spacing=".5">90</text></svg>`;

const STOPS = [0, 14, 24, 35, 44, 66, 74, 85, 96, 105, 112, 124];
const RATE=1.35;
const REST = [14,35,56,87.8,105], NIGHT = 5;
// The wagon waits in Yellowstone while bison cross
const HOLD = { t:96, secs:13.5 }, END = 149+HOLD.secs;
const firstLight = .19;
function atStop(t) {
  let low=0,high=END;
  if(!t||t===124)return t?END:0;
  for(let i=0;i<40;i++){
    const mid=(low+high)/2;
    if(moment(mid).t<t)low=mid;else high=mid;
  }
  return high;
}
function moment(s) {
  let a = 0;
  for (let i = 0; i <= REST.length; i++) {
    const z = REST[i] ?? 124, first = i ? .01 : firstLight, last = i === 5 ? 1.91 : 2.08;
    // How light it is follows how far into the day's drive the wagon is
    const at = (t,hold=0) => ({ t, p:first+(last-first)*(t-a)/(z-a), day:i+1, rest:0, hold });
    let u = s-i*NIGHT-a-(a>HOLD.t?HOLD.secs:0), from = a;
    if (HOLD.t>a&&HOLD.t<z) {
      if (u <= HOLD.t-a) return at(leg(a,HOLD.t,u));
      u -= HOLD.t-a;
      if (u < HOLD.secs) return at(HOLD.t,Math.max(1e-6,u/HOLD.secs));
      u -= HOLD.secs; from = HOLD.t;
    }
    if (u <= z-from) return at(leg(from,z,u));
    u -= z-from;
    if (u < NIGHT) {
      const f = u/NIGHT;
      return { t:z, day:i+1+(f>.68), p:f<.5 ? 2.08+.92*smooth(f/.43) : 3+1.01*smooth((f-.55)/.45), rest:f, hold:0 };
    }
    a=z;
  }
}
// One second of acceleration and braking, linear in between.
function leg(a,z,u) {
  const span=z-a, r=clamp(u/span), v=1/span;
  return a+span*(r < v ? r*r/(2*v) : r > 1-v ? 1-v-(1-r)**2/(2*v) : r-v/2)/(1-v);
}
const F=12, M=32, N=67, ROAD=86;
const mx=t=>-Math.round(t*M);
const fx=t=>-Math.round(t*F);
export const keys = [0,.32,.66,1,1.42,1.74,2,2.34,2.7,3,3.38,3.72,4,4.1];
export function light(p,season){
  const P=palette({p,cover:.035,snow:season?.kind==='winter'?.55:0,fog:0,rain:0});
  P.season=season;
  return P;
}
const water = [[-10,4.9],[11.3,16.9],[18.4,29.3],[29.9,40.3],[41.3,46.85],[58.7,60.5],[102.4,107.1],[107.4,115.9],[116.6,117.9],[118.7,120],[120.1,135]];
const bank=y=>Math.round((y-83)*1.18+Math.sin(y*.48)*7+h(y)*5);
const wet = (x,y=83) => water.some(([a,z]) => x>mx(z)+bank(y) && x<mx(a)-bank(y));
const hero = t => Math.min(...STOPS.map(v=>Math.abs(t-v)));
const range = (t,a,z,w=1) => smooth((t-a)/w)*smooth((z-t)/w);
const rollHills = (x,k) => .53+.3*Math.sin(x/31+k)+.17*Math.sin(x/13+2*k);

// Distant silhouettes, where a short pan can cover many miles.
function horizon(b,L,R,_,T,P) {
  const kind=P.season?.kind, winter=kind==='winter', fall=kind==='fall';
  const snowline=winter?19:kind==='spring'?13:fall?7:0;
  for(let j=0;j<3;j++) for(let x=L;x<R;x++) {
    const t=-x/F, east=range(t,1,13,3), plains=range(t,47,64,3)+range(t,77,90,2);
    const west=range(t,69,121,4)*(1-range(t,77,90,2))*(1-range(t,114,118,1));
    const valley=range(t,39,48,3)+range(t,58,62,1);
    const k= (east*21 + west*36 + plains*6 + valley*18 + range(t,62,70,2)*20)*(1-j*.24);
    const top=Math.round(83+j*2-(.36+.64*rollHills(x,j*7))*k - (h(x+j)*2+.6)*Math.min(1,k/16));
    const colors=winter?['#90a6bc','#708aa3','#465f76']:fall&&t<46?['#8f7287','#945a4e','#824132']:['#66809c','#40647e','#275455'];
    b.box(x,top,1,90-top,T(colors[j], [.6,.42,.24][j]));
    if(k>9 && h(x*5+j)>.6)b.box(x,top-1,1,2,T(winter?'#596e88':'#326364',.32+j*.03));
  }
  for (const [t,width,height,ice] of [[80,44,20,0],[94,62,39,16],[99,55,37,14],[109,56,35,0],[118.7,39,51,14],[130,64,16,0]]) {
    const X=fx(t);
    if(b.off(X,width)) continue;
    const pts=[];
    for(let i=-width;i<=width;i+=4) {
      const top=84-Math.sin((i/width+1)*Math.PI/2)*(height*(.63+.35*h(i*8+t))+6*Math.sin(i/8)+3*Math.sin(i/2));
      pts.push([X+i,top]);
    }
    massif(b,L,R,pts,86,T,.26,{snow:ice||(snowline&&height>24?13:0),line:89-height*.84+snowline,seed:Math.round(t*7)});
  }
}

// The skyline is built twice. Smaller blocks behind, a different silhouette on every shore.
function city(b,c,n,T,P) {
  const mid=n===0?6:n===11?-14:0;
  const X=c+mid, W=n===2?83:121;
  if(b.off(X,W+30))return;
  const {box,line,dot}=b, ice=P.season?.kind==='winter'&&n<11?snowLight(T,P):null;
  for(let j=0;j<2;j++)for(let i=-W;i<W;i+=j?10:7) {
    const t=h(i*31+j*8+n*711), y=(1-Math.abs(i)/W)**.55;
    const high=Math.round(4+y*(8+t*(j?20:31)));
    const wall=['#6288a3','#877570','#5a697e','#a79e90','#71919e'][Math.floor(h(i*3+n)*5)];
    block(b,X+i,84,Math.round(6+t*6),high,T,P,{wall,side:mix(wall,'#142439',.4),far:j?.16:.41,lit:j?.8:.42});
  }
  const tower=(x,w,t,dark=false)=>{
    x+=X;
    block(b,x,84,w,t,T,P,{wall:dark?'#24344b':'#6389a5',side:dark?'#142132':'#314e72',glass:dark?'#51637b':'#aecde0',far:.05,gap:3,lit:1.12});
    box(x,84-t,w,1,T('#dde6ed'));
  };
  const aerial=(x,y,k)=>{box(X+x,y-k,1,k,T('#34435b'));box(X+x,y-k,1,Math.ceil(k*.6),T('#f3eede'));dot(X+x,y-k,P.lamps>.27?'#ff7967':T('#a04338'));};
  const stone=T('#e7dcca'), shade=T('#645873'), shadow=T('#343749');
  if(n===0) {
    // Boston. The Pru's mast, the blue glass of 200 Clarendon, the Longfellow towers and the Red Line.
    tower(-37,17,46); box(X-37,38,17,5,shade); box(X-36,39,15,1,stone); aerial(-29,38,13);
    for(let i=0;i<13;i++){box(X-36+i,44,1,37,alpha(T('#c3d4da'),i%3?.18:.65));}
    tower(3,19,52);
    for(let i=0;i<19;i++) {
      const y=36-Math.floor(i/4); box(X+3+i,y,1,78-y,i<13?mix(P.glass[1],P.glass[3],.4+.3*i/13):P.glass[1]);
      if(i%4===1)box(X+3+i,y,1,78-y,alpha(P.glass[3],.5));
    }
    line(X+3,36,X+21,32,PEARL);
    for(let i=-110;i<115;i+=8){
      const high=6+Math.floor(h(i)*6);
      block(b,X+i,84,9,high,T,P,{wall:i%3?'#aa6350':'#c3a594',side:'#723d39',roof:'#444262',far:.06});
      if(ice)box(X+i,84-high,9,1,ice[h(i)>.4?3:2]);
    }
    for(let i=-4;i<=4;i++){
      const x=X+i*33-3;
      box(x-3,78,6,10,shade);box(x-3,79,2,9,stone);box(x-4,86,8,2,shadow);
      for(let j=-16;j<=16;j++)box(x+j,76,1,2+Math.floor(6*(1-Math.sqrt(1-((16-Math.abs(j))/16)**2))),shadow);
    }
    box(X-143,75,280,2,shade);box(X-143,75,280,1,stone);
    for(const off of [-69,-36]){
      const x=X+off;
      box(x-3,62,7,16,shade);box(x-2,63,3,13,stone);box(x-4,61,9,3,shadow);box(x-4,61,9,1,stone);
      box(x-3,57,7,4,shade);box(x-2,58,3,3,stone);box(x-1,55,3,2,shadow);box(x-1,65,1,4,shadow);
    }
  } else if(n===2) {
    // Cleveland's Key Tower and stepped Terminal Tower.
    for (const [x,hgt,w] of [[-24,45,13],[13,36,11]]) {
      tower(x,w,hgt);
      for(let j=0;j<5;j++)box(X+x+j,85-hgt-j*3,w-2*j,4,j%2?shade:stone);
      aerial(x+Math.floor(w/2),73-hgt,x<0?9:5);
    }
    for(let i=0;i<15;i++)box(X+29+i,81-i/1.3,23-i,1+i/1.3,T('#ebf3ef'));
    box(X+21,78,32,2,T('#98d2dd'));
  } else if(n===3) {
    tower(-45,17,48,true);tower(-42,13,61,true);tower(-33,7,40,true);
    aerial(-40,23,13);aerial(-33,23,13);
    tower(-8,10,39);tower(-6,8,49);tower(-4,5,53);aerial(-2,31,9);
    tower(42,14,46,true);aerial(44,38,11);aerial(53,38,11);
    for(let j=38;j<80;j+=10){line(X+42,j,X+55,j+10,shade);line(X+55,j,X+42,j+10,shade);}
    tower(16,7,43);tower(20,9,36);tower(29,7,30);
  } else {
    tower(-26,12,45,true);tower(-16,9,36,true);tower(-39,10,35);
    tower(2,9,37);tower(14,10,34);
    const x=X+57, y=36, metal=T('#f2f3ec'), blue=T('#34465d');
    for (let i=0;i<38;i++) {
      const w=Math.round(1+(i-14)**2/93);
      box(x-w-1,y+8+i,3,1,blue);box(x+w,y+8+i,2,1,blue);
      dot(x-w-1,y+8+i,metal);dot(x+w,y+8+i,metal);
    }
    box(x,y-13,1,15,metal);dot(x,y-14,'#ff594d');
    for(const [j,w,col] of [[-3,2,blue],[-2,4,metal],[-1,7,metal],[0,9,blue],[1,12,blue],[2,11,PEARL],[3,9,blue],[4,8,LAMP],[5,7,blue],[6,5,blue],[7,4,metal]]) box(x-w,y+j,2*w+1,1,col);
    for(let j=-1;j<2;j++)box(x+3*j,y+3,1,2,blue);
  }
  if(n)for(let i=-W;i<W;i+=8) {
    const high=4+Math.floor(h(i+9)*6);
    block(b,X+i,84,9,high,T,P,{wall:'#726b71',glass:'#a3bcc5',side:'#43394a',lit:1.3});
    if(ice)box(X+i,84-high,9,1,ice[h(i)>.4?3:2]);
    if(i%3===0)box(X+i,83,3,1,LAMP);
  }
}

// Landmarks live at fixed positions on the middle strip. The shores retreat toward the horizon.
// Nothing in a tree reaches further than this from its trunk. A tile starts this far out on both sides, so
// a tree on the edge between two of them is drawn in both
const REACH=40;
export function country(b,L,R,_,T,P) {
  const {box,dot,line}=b, {fir,leafy}=grove(P,T,M);
  const kind=P.season?.kind, winter=kind==='winter', spring=kind==='spring', fallow=kind==='fall'||kind==='bare';
  const ice=winter?snowLight(T,P):null;
  for(let x=L-REACH;x<R+REACH;x++){
    const t=-x/M, plain=range(t,47,69,2)+range(t,77,93,2)+range(t,114,118,1);
    const tree=range(t,2,12)+range(t,16,21)+range(t,26,31)+range(t,39,48)+range(t,69,78)+range(t,90,124);
    const top=Math.round(84-(3+8*tree)*rollHills(x,3)-tree*h(x)*3);
    const frozen=winter&&t<121, pale=frozen&&.5+.35*Math.sin(x/19)+.14*Math.cos(x/5)<snowDepth(t)*P.season.amount;
    const bands=pale?ice:spring?['#82b542','#b5d95f','#55984f']:fallow||frozen?['#c89750','#956140','#e4b960']:
      plain>.5?['#dfbf68','#b49145','#ebc75e']:['#659146','#a7b95c','#52864e'];
    const field=pale?ice[2]:T(spring?'#92c751':fallow?'#9e713e':plain>.5?'#c7a454':'#80a455',.09);
    box(x,top,1,110-top,frozen?ice[0]:T(tree>.2?'#275349':'#7f9152',.22));
    if(h(x*7)>.45)dot(x,top,frozen?ice[2]:T('#73965d',.25));
    box(x,85,1,25,field);
    for(let j=0;j<6;j++){
      const y=Math.floor(85+j*4-4*rollHills(x,j+3));
      box(x,y,1,4,pale?bands[1+j%3]:T(bands[j%3],.12));
      if(h(x+17*j)>.5)dot(x,y+1,field);
    }
    if(tree>.1 && x%5===0) {
      const k=tree*(.4+.6*rollHills(x,4));
      if(t<40) leafy(b,x,88,Math.round(3+8*h(x+1)*k),T,.18,6000+x);
      else fir(b,x,87,Math.round(5+27*h(x+1)*k),T,.16,6000+x);
    }
  }
  for(const t of [7.4,10,50.1,55.4,61.9,90.2,101]){
    const x=mx(t);
    if(b.off(x,80))continue;
    for(let j=0;j<5;j++)leafy(b,x-32+17*j,90,Math.round(3+6*h(j+x)),T,.08,j+5000+x);
    barn(b,x-16,91,T,P,'#ab4336',1.28);
    house(b,x+16,91,16,9,'#f2e2bf','#594347',T,P);
    box(x+5,73,6,18,T('#a29888'));box(x+5,73,2,18,T('#e0d4b7'));b.disc(x+8,73,3,T('#685563'));box(x+5,74,6,2,T('#b4aea7'));
    if(winter){
      for(let i=0;i<=5;i++){
        const o=i<3?i:2+(i-2)*2;
        box(x-4-o,80-i,10,1,ice[i<2?1:2]);dot(x-17+o,80-i,ice[3]);
      }
      box(x+5,70,6,1,ice[3]);box(x+16,80,16,2,ice[2]);box(x+17,79,14,1,ice[3]);
    }
  }
  // South Dakota. Each eroded buttress has its own runnels but shares the same beds.
  for(let layer=0;layer<3;layer++){
    const c=mx(66), w=135-layer*16;
    if(b.off(c,w))continue;
    const beds=['#fff0ca','#ddad84','#ecb486','#c57054','#f5c089','#e69565','#edb472','#ffcf69','#cf7653','#a86042'];
    const cols=beds.map(col=>[0,.25,.48].map(a=>T(mix(col,'#783d56',a),.3-layer*.12)));
    const yAt=i=>{
      const j=i+layer*57, k=Math.abs(i)/w;
      const top=49+11*layer+Math.sin(j/20)*7+Math.min(17,Math.abs(Math.sin(j/12))*14+Math.sin(j/4)*5)+h(j)*2;
      return Math.round(92-(92-top+Math.sin(i*.64)*3+Math.cos(i/2+layer)*2)*smooth((1-k)*3));
    };
    for(let i=-w;i<w;i++){
      const y0=yAt(i);
      for(let y=y0;y<92+layer*3;y++){
        const j=i+Math.floor((y-y0)*.29+1.3*Math.sin(i/6+y/7)+h(i+y)*1.5), slope=yAt(j+2)-yAt(j-2)+(h(j*17)-.5)*6;
        const bed=Math.floor((y+2*Math.sin(i/28)+h(i+2*y)*2-45)/5);
        const ledge=y-y0<1.6+h(i*5)*2&&Math.abs(slope)<10;
        const snow=winter&&(ledge||h(i+y*7)>.82&&slope< -5&&y-y0<11);
        const grass=spring&&y>85+3*Math.sin(i/11)+h(i*4)*3&&layer===2;
        const stone=cols[clamp(bed,0,9)][slope< -1?0:slope<2?1:2];
        dot(c+i,y,snow?ice[slope<0?3:1]:grass?T(slope+h(i*5+y)*4<0?'#a7c553':'#679341'):stone);
      }
    }
    if(winter&&layer===2)for(let i=-w;i<w;i++){
      const y=94-Math.round(1.8*Math.sin(i/18)+1.4*h(i));
      box(c+i,y,1,98-y,ice[1]);box(c+i,y,1,2,ice[2]);
    }
  }
  // Ponderosa and granite on SD 244.
  const rock=mx(74);
  if(!b.off(rock,105)){
    const pts=[[-105,85],[-80,62],[-71,46],[-66,45],[-60,57],[-54,45],[-49,33],[-43,25],[-31,21],[-17,24],[-4,21],[9,25],[22,23],[35,24],[44,31],[51,43],[56,41],[61,50],[69,49],[76,64],[105,86]];
    massif(b,L,R,pts.map(([x,y])=>[rock+x,y]),90,T,.03,{rock:['#857b7d','#afa095','#dcc9ae'],seed:23,rough:1.6,snow:winter?9:0,line:28});
    const tones=['#5d5661','#857b7d','#b3a598','#dccbb1','#f8ebd2'].map(c=>T(c,.03));
    // The blasted face below the heads, then the four of them from left to right.
    for(let i=-44;i<46;i++)for(let y=Math.round(52+5*h(i*3));y<72;y++)if(h(i*5+y*3)>.4)dot(rock+i,y,tones[h(i*7+y)>.6?3:2]);
    carved(dot,rock-32,41,11,16,tones,{turn:.35,rolls:1,line:-.72,seed:1});
    carved(dot,rock-11,42,10,14,tones,{turn:-.6,rolls:.7,line:-.66,part:.2,seed:2});
    carved(dot,rock+9,47,9,13,tones,{turn:.2,moustache:1,glasses:1,line:-.74,seed:3});
    carved(dot,rock+31,45,10,16,tones,{turn:-.7,beard:1,line:-.6,part:-.5,seed:4});
    for(let i=-40;i<42;i+=2)b.disc(rock+i,70+Math.round(h(i)*6),Math.round(1+2*h(i+4)),tones[1+Math.floor(h(i*3)*3)]);
    for(let j=-96;j<=96;j+=4)fir(b,rock+j,92,Math.round(9+9*h(j)+.32*Math.abs(j)),T,.06,130+j);
  }
  // Devils Tower, thirty miles north of the interstate in Wyoming.
  const tower=mx(79.7);
  if(!b.off(tower,84)){
    for(let i=-84;i<84;i++){
      const y=Math.round(92-26*Math.exp(-((i/42)**2))-h(i)*2);
      box(tower+i,y,1,94-y,T(h(i*3)>.5?'#a2694b':'#8d6a48',.05));
      if(winter){
        box(tower+i,y,1,2+h(i*7)*5,ice[i<4?2:1]);
        if(h(i*5)>.4)box(tower+i,y+7+h(i)*8,1,2+h(i*9)*4,ice[1]);
      }
    }
    for(let y=26;y<74;y++){
      const k=(y-26)/48, half=Math.round(14+3*k+13*k**3);
      for(let i=-half;i<=half;i++){
        const rib=Math.floor((i/half*13+40)%3), side=i/half;
        const col=side>.35?['#5f545f','#776a70','#6b5e67'][rib]:side<-.45?['#a89a93','#d0c0ae','#e2d2ba'][rib]:['#85787a','#a99b95','#968988'][rib];
        dot(tower+i,y,T(h(i*3+y*11)>.93?mix(col,'#4a4350',.4):col,.04));
      }
    }
    box(tower-13,25,27,1,winter?ice[1]:T('#c9c08d',.04));box(tower-10,24,20,1,winter?ice[3]:T('#9caa67',.04));
    for(let i=0;i<34;i++)b.disc(tower-30+i*1.8,74+Math.round(h(i*3)*8),Math.round(1+h(i)*2),T(h(i)>.5?'#9b8d87':'#776a70',.04));
    for(let j=-84;j<=84;j+=5)fir(b,tower+j,93,Math.round(7+11*h(j+4)+.09*Math.abs(j)),T,.06,430+j);
  }
  const hill=mx(85);
  if(!b.off(hill,96)){
    for(let i=-96;i<96;i++){
      const y=Math.round(89-25*Math.cos(i/62)**2);
      box(hill+i,y,1,94-y,winter?ice[1]:T(spring?'#7ca54c':'#bc9955'));
      box(hill+i,y,1,1+h(i)*4,winter?ice[3]:T(spring?'#b2cf66':'#e7cb80'));
      for(let j=y+4;j<94;j++)if(h(i*7+j*23)>.8)dot(hill+i,j,winter?ice[2]:T(spring?'#95bd56':'#d5b15a'));
      if(i>-46 && i<43 && h(i*13)>.65){
        const k=Math.round(y+h(i*11)*12);
        box(hill+i,k,2,4,T('#f4e7d4'));box(hill+i+2,k+1,1,3,T('#806857'));
      }
    }
    box(hill-6,61,13,4,T('#88817e'));box(hill-4,53,9,9,T('#cec1aa'));box(hill+2,53,3,9,T('#716668'));box(hill-5,52,11,2,T('#ece1c5'));
    line(hill-50,82,hill+47,81,T('#5a4640'));
    for(let i=-50;i<50;i+=8)box(hill+i,80,1,6,T('#5a4640'));
  }
  // Old Faithful's cone, with a hot spring and its rings of colour beside it.
  const hot=mx(96);
  if(!b.off(hot,112)){
    for(let i=-112;i<112;i+=4)fir(b,hot+i,88,Math.round((Math.abs(i+12)<16?9:15)+25*h(65+i)),T,.14,i+300);
    for(let i=-108;i<108;i++){
      const y=Math.round(90-1.5*Math.sin(i/19)-h(i)*1.2);
      box(hot+i,y,1,106-y,winter?ice[2]:T('#d9cdb6'));
      for(let j=y;j<106;j++)if(h(i*7+j*19)>.74)dot(hot+i,j,winter?ice[h(i+j*3)>.5?3:1]:T(h(i+j*3)>.5?'#f4ead4':'#b9a88f'));
    }
    for(let i=-32;i<=32;i++){
      const y=Math.round(91-5.5*Math.exp(-((i/15)**2))-2*Math.exp(-((i/4)**2))-h(i*5)*1.4);
      box(hot-12+i,y,1,95-y,T(['#fff8e8','#f0e4cd','#dccfb8','#c3b4a0'][clamp(Math.floor((i+14+h(i)*6)/9),0,3)]));
      if(h(i*3)>.5)dot(hot-12+i,y+2,T('#cdb594'));
    }
    // The Old Faithful Inn, all logs and one enormous roof.
    const inn=hot+64;
    box(inn-40,84,76,9,T('#5b4030'));box(inn-40,84,76,1,T('#8a6547'));
    for(let i=-38;i<34;i+=5)box(inn+i,87,2,3,T('#f0d9a0'));
    for(let y=0;y<30;y++){
      const w=Math.round(3+y*.78+(y>24?(y-24)*.9:0));
      box(inn-w,58+y,2*w,1,T(y%3?'#6b4a38':'#573b2f',.04));
      box(inn-w,58+y,Math.max(1,Math.round(w*.3)),1,T(y%3?'#8a6248':'#74503c',.04));
      if(winter){
        box(inn-w,58+y,Math.ceil(w*.41),1,ice[2]);
        box(inn+w-Math.ceil(w*.29),58+y,Math.ceil(w*.29),1,ice[1]);
        if(y<5||y===28)box(inn-w,58+y,2*w,1,ice[3]);
      }
    }
    for(const [y,a] of [[69,[-4,3]],[76,[-9,-1,7]],[83,[-15,-6,4,13]]])for(const i of a){box(inn+i-1,y-1,4,4,T('#8a6248'));box(inn+i,y,2,2,T('#f0d9a0'));}
    box(inn-4,56,8,2,T('#8a6248'));box(inn-5,88,9,5,T('#3a2821'));
    for(const [i,c] of [[-4,'#c8402f'],[0,'#e9e4d6'],[4,'#c8402f']]){box(inn+i,49,1,7,T('#4b3a33'));box(inn+i+1,49,3,2,T(c));}
    const pool=hot-66;
    for(const [w,t,col] of [[34,6,'#b9672f'],[31,5,'#e2903c'],[28,4.2,'#f4c653'],[25,3.5,'#8fbf6c'],[22,3,'#3bb3b4'],[16,2,'#1f7fb4'],[9,1.1,'#125a94']])
      for(let y=-Math.floor(t);y<=t;y++){
        const half=Math.round(w*Math.sqrt(1-(y/(t+.4))**2)+(w>25?2*h(y*3+w):0));
        box(pool-half,93+y,2*half,1,T(col,.02));
      }
    for(let i=0;i<5;i++)box(pool+27+i*5,95+Math.round(h(i)*3),6,1,T(i%2?'#e2903c':'#c97838'));
  }
  const m=mx(105);
  if(!b.off(m,105)) {
    for(let i=-98;i<99;i++) {
      const y=Math.round(81-48*smooth((100-Math.abs(i+12))/80)+2*Math.sin(i/7)+h(i)*2);
      box(m+i,y,1,86-y,winter?ice[0]:T(spring?'#83ae53':i<0?'#9a864b':'#ab9258',.14));
      if(winter)box(m+i,y,1,4+6*h(i),ice[2]);
      for(let j=y;j<81;j++) if(h(i*13+j*7)>.78)dot(m+i,j,T('#786e4c',.15));
    }
    for(let j=0;j<8;j++)line(m-17+(j%2)*15,58+3*j,m-2-(j%2)*15,61+3*j,T('#d7b884'));
    for(let i=0;i<2;i++)for(const [a,y,d,v] of [[-16,55,-16,47],[-16,47,-11,53],[-11,53,-6,47],[-6,47,-6,55]])line(m+a+i,y,m+d+i,v,T('#fffced'));
    for(let i=-74;i<70;i+=11){
      const high=5+Math.round(h(i)*10);
      block(b,m+i,85,11,high,T,P,{wall:'#9f5f4a',side:'#6b4942',lit:1.1});
      if(winter)box(m+i,85-high,11,1,ice[h(i)>.4?3:2]);
    }
  }
  for(const n of [0,2,3,11])city(b,mx(STOPS[n]),n,T,P);
  for(const [a,z] of water)for(let y=spring?82:84;y<=110;y++){
    const shift=Math.round(bank(y));
    const left=mx(z)+shift,right=mx(a)-shift;
    if(left>right)continue;
    box(left,y,right-left,1,mix(P.water[0],P.water[3],(y-84)/27));
    for(let x=Math.max(L,left);x<Math.min(R,right);x++){
      if(h(x*5+y*13)>.94)box(x,y,2+h(x)*8,1,alpha(P.water[y%3?1:3],.54));
    }
  }
  if(winter)for(const [a,z] of water){
    if(a>116)continue;
    for(let x=Math.max(L-4,mx(z));x<Math.min(R,mx(a));x++){
      const edge=iceTop(x,mx(z),mx(a));
      box(x,edge,1,108-edge,ice[1]);dot(x,edge,ice[3]);
      if(h(x*7)>.67)box(x,edge-1-h(x)*3,3,1,ice[2]);
      if(h(x*3)>.8)box(x,edge+1,4,1,ice[2]);
    }
  }
  // Deep rocks and scattered firs interrupt the graphic edge of each inlet.
  for(const [a,z] of water)for(const end of [a,z]){
    if(a===102.4)continue;
    const c=mx(end);
    if(b.off(c,85))continue;
    for(let j=-55;j<56;j+=4){
      const x=c+j;
      if(end===41.3||end===46.85||end===11.3||end===16.9||end>=107){
        fir(b,x,91,Math.round((.3+.7*smooth(1-Math.abs(j)/55))*(22+37*h(x))),T,.045,8000+x);
      }else leafy(b,x,90,Math.round(3+h(x)*9),T,.045,8000+x);
      const y=Math.round(97+4*Math.sin(j*.083+end));
      const cold=winter&&end<118;
      box(x,y,4,105-y,cold?ice[0]:T('#415440'));
      b.disc(x,y,Math.round(1+h(j+x)*3),cold?ice[1]:T('#5d713b'));
      box(x-1,y-2,3,1,cold?ice[3]:T('#b8bc67'));
    }
  }
  const fall=mx(14);
  if(!b.off(fall,110)){
    const deep=winter?P.season.amount:0;
    const white=winter?mix(ice[2],P.snowcap,.46):mix(mix(T('#fffcee'),'#fff1e6',.5*(1-P.night)),'#9deafa',P.night*.88);
    for(let i=-100;i<=100;i++){
      const y=Math.round(52+4*Math.sin(i/34)+h(i)*2+27*smooth((Math.abs(i)-71)/23));
      box(fall+i,y,1,90-y,T('#65545a'));
      box(fall+i,y,1,5,winter?ice[2]:T('#335d48'));
      if(winter&&!falling(i,deep)){
        box(fall+i,y+3,1,(6+22*h(i*7))*deep,ice[1]);box(fall+i,y+2,1,(4+9*h(i*7))*deep,ice[3]);
      }
      if(winter){
        const top=y-2-Math.round(1.5*Math.sin(i/7)+2*h(i*3));
        box(fall+i,top,1,y-top,T('#445269',.17));dot(fall+i,top,ice[2]);
        if(i%4===0)fir(b,fall+i,top+2,Math.round(4+h(i)*9),T,.2,i+300);
      }else if(i%5===0)leafy(b,fall+i,y+2,Math.floor(3+4*h(i)),T,.19,i+300);
      if (i< -64 || i>59 || (i>33&&i<40)||winter&&(i< -64+6*deep||i>59-5*deep))continue;
      const k=h(i*11);
      box(fall+i,y+3,1,86-y,mix(winter?mix(P.water[0],T('#498fa8'),.66):P.water[0],white,k*.88));
      box(fall+i,y+2,1,(spring?7:3)+k*8,white);
      box(fall+i,79+k*5,1,9,alpha(white,.68));
    }
    for(let i=-64;i<62;i+=3)b.disc(fall+i,88+Math.round(h(i*3)*4),Math.round(1+3*h(i)),T('#504551'));
    if(winter)for(let i=-77;i<76;i++){
      const y=90-Math.round(14*deep*smooth((Math.abs(i)-45)/30)+2*Math.sin(i/5)+h(i)*3);
      box(fall+i,y,1,95-y,ice[1]);box(fall+i,y,1,1+h(i+4)*2,ice[3]);
    }
    box(fall-75,51,6,40,T('#367c75'));box(fall-85,49,29,3,T('#46988b'));box(fall-86,48,30,1,T('#efdbbd'));
  }
  const d=mx(44);
  if(!b.off(d,105)) for(const [o,w,y] of [[-80,29,57],[-51,17,41],[-24,12,54],[24,20,65],[56,21,49],[83,22,43]]){
    const x=d+o;
    for(let j=y;j<92;j++) {
      const width=Math.round(w*(.87+.12*Math.sin(j/4+o)+.06*h(o*8+j))-(j<y+3?3:0));
      box(x-width,j,width*2,1,T(['#cea361','#d3a969','#e4bd7c','#ab714a','#dca767'][Math.floor(j/2)%5]));
      box(x+Math.floor(width*.3),j,Math.ceil(width*.7),1,T(j%7?'#8d5942':'#653f32'));
      if(j>86)box(x-width,j,2*width,1,T('#6b4f42'));
      for(let r=0;r<6;r++)box(x-width+h(j*27+r)*width,j,1+h(r+j)*4,1,alpha(T('#925431'),.4));
    }
    if(winter)box(x-w+4,y-1,2*w-8,3,ice[2]);
    for(let i=-w;i<w;i+=5)fir(b,x+i,y+4,Math.round(7+16*h(i+o)),T,.05,i+o+445);
    for(let i=0;i<12;i++)box(x-w+4+h(i)*w, y+4+h(i+80)*15,1,9*h(i+43),T('#aa774b'));
  }
}

// Each head is a small height map lit from the upper left, so the stone keeps one light.
const bump=(x,y,a,b,w,t)=>Math.exp(-(((x-a)/w)**2)-(((y-b)/t)**2));
function carved(dot,cx,cy,rx,ry,tones,{turn=0,moustache=0,glasses=0,beard=0,line=-.52,part=0,rolls=0,seed=1}={}) {
  const locks=(u,v)=>v<line+.42*Math.abs(u-part)**1.5 || Math.abs(u)>.82&&v<.1+rolls*.45;
  const chin=(a,v)=>beard&&v>.3+.5*(1-Math.min(1,Math.abs(a)*1.5))&&!(Math.abs(a)<.3&&v<.62);
  const z=(px,py)=>{
    const u=px/rx, v=py/ry, a=u-turn*.22, jaw=v>.3?1+.5*(v-.3):1, d=1-Math.abs(u*jaw)**2.7-Math.abs(v*.95)**2.7;
    if(d<=0)return 0;
    let q=d**.42;
    if(locks(u,v))q+=.03+.022*Math.sin(Math.atan2(u-part,v+1.6)*26+seed)+(Math.abs(u)>.82?rolls*.12*(.6+.4*Math.sin(v*16)):0);
    if(chin(a,v))q+=.13+.07*Math.sin(u*13+v*17);
    q+=.2*bump(a,v,0,-.25,.6,.085);
    q-=.34*bump(a,v,-.36,-.06,.2,.12)+.34*bump(a,v,.36,-.06,.2,.12);
    q+=.42*bump(a,v,0,.15,.13,.2)*(v<.32?1:.35);
    q+=.12*(bump(a,v,-.5,.2,.22,.18)+bump(a,v,.5,.2,.22,.18));
    q-=(beard?.1:.2)*bump(a,v,0,.5,beard?.2:.32,.055);
    q+=.16*bump(a,v,0,.77,.27,.12);
    return q+moustache*.3*bump(a,v,0,.39,.42,.075);
  };
  for(let y=Math.floor(-ry*1.08);y<=ry*1.08;y++)for(let x=-Math.ceil(rx);x<=rx;x++){
    const at=z(x,y), u=x/rx, v=y/ry, a=u-turn*.22;
    if(!at||v>.86&&h(x*7+y*3+seed)<(v-.8)*3.2)continue;
    const dx=(z(x+.6,y)-z(x-.6,y))*rx*.42, dy=(z(x,y+.6)-z(x,y-.6))*ry*.42;
    let n=.55+(dx*.52+dy*.62+.62)/Math.hypot(dx,dy,1)*4.4;
    if(locks(u,v)||chin(a,v))n-=.5+.5*(h(x*5+seed)>.6);
    if(glasses&&Math.abs(v+.06)<.05&&Math.abs(Math.abs(a)-.36)>.15&&Math.abs(a)<.62)n=0;
    dot(cx+x,cy+y,tones[clamp(Math.floor(n),0,4)]);
  }
}

export function verge(b,L,R,_,T,P){
  const {dot,box,line}=b, {fir,leafy}=grove(P,T,N);
  const kind=P.season?.kind, winter=kind==='winter', spring=kind==='spring', fall=kind==='fall';
  const ice=winter?snowLight(T,P):null;
  for(let x=L-REACH;x<R+REACH;x++) {
    const t=-x/N, forest=range(t,2,12)+range(t,16,21)+range(t,39,47)+range(t,69,77)+range(t,90,115)+range(t,118,122);
    const grass= t>47&&t<94 || t>114&&t<118;
    const depth=hero(t), shore=wet(mx(t),95);
    const y=shore?105:Math.round(102-4*rollHills(x,4)-h(x)*2);
    const depthSnow=winter?snowDepth(t)*P.season.amount:0;
    const dry=fall||kind==='bare'||winter&&t<120;
    box(x,y,1,111-y,depthSnow>.88?ice[1]:T(shore?'#4c5555':dry?'#806135':spring?'#47813f':grass?'#907b35':'#476937'));
    if(winter)box(x,125,1,3,T('#303443'));
    if((dry||spring)&&depthSnow<.9){
      if(!shore)for(let j=y;j<109;j++)if(h(j*13+x)>.42)dot(x,j,T(spring?(j<y+3?'#b7d955':'#70a84a'):(j<y+3?'#e2ac51':'#a37a43')));
      if(fall||spring&&!shore)scatter(b,x,shore?107:y+Math.round(h(x+1)*6),T,fall);
      if(fall&&grass&&h(x*9)>.7)box(x,y-1,1,2+h(x)*3,T('#ce963c'));
    }else if(!shore&&depthSnow<.9) {
      for(let j=y;j<109;j++) if(h(13*j+x)>.44)dot(x,j,T(grass?(j<y+3?'#ebc25e':'#b49147'):(j<y+3?'#97bc54':'#62883e')));
      if(x%4===0 && h(x+9)>.53)box(x,y-h(x)*2,1,2,T(grass?'#ffdb71':'#abc25b'));
    }
    if(depthSnow>.1)drift(b,x,y,depthSnow,ice,T);
    if(x%13===0&&depth>1.24&&forest>.12&&h(x+2)>.23) {
      const size=Math.round(9+smooth((depth-1)/1.3)*forest*63*h(x*9));
      if(t<39)leafy(b,x,107,Math.round(size*.38),T,0,x+15500);
      else fir(b,x,107,size,T,0,x+15500);
    }
  }
  // Darker vegetation at the edges of the view.
  for (const v of [0,14,24,35,44,66,74,85,96,105,112,124]) {
    for(const side of [-1,1]){
      const x=-Math.round(v*N)+side*(101+Math.round(h(v)*33));
      if(b.off(x,105))continue;
      for(let j=0;j<10;j++){
        const at=x+side*j*5;
        if(v===66||v===85) {
          const y=Math.round(104-h(j)*5);
          b.disc(at,y,Math.round(2+h(j+8)*3),T('#727637'));
          box(at-2,y-3,4,2,winter?ice[2]:T(spring?'#a0ce54':'#bfab51'));
        } else if(v>40&&v<124)fir(b,at,107,Math.round(23+55*h(j+v)),T,.015,j+v+45);
        else leafy(b,at,107,Math.round(4+12*h(v+j*4)),T,.02,j+200+v);
      }
    }
  }
  if(spring||winter||fall)for(const v of [0,24,35,124]){
    const x=-Math.round(v*N);
    if(b.off(x,136))continue;
    if(winter&&v===124)continue;
    for(const side of [-1,1])leafy(b,x+side*83,107,side<0?23:19,T,0,v+side+301);
  }
  for(let x=Math.floor(L/14)*14;x<R+(winter?1:0);x+=14){
    const t=-x/N;
    if(wet(mx(t),97)){
      box(x,99,1,10,T('#252c38'));box(x,99,14,1,T('#d7d7cb'));box(x,100,14,1,T('#3d464e'));box(x,104,14,1,T('#343d45'));
      if(winter&&t<120)box(x,98,14,1,ice[3]);
    }else if(t>46&&t<94 && hero(t)>1) {
      box(x,99,2,10,T('#645046'));line(x,101,x+14,101,T('#6a5740'));line(x,105,x+14,105,T('#6a5740'));
      if(winter){
        box(x-1,98,4,1,ice[3]);box(x+2,100,11,1,ice[2]);box(x+2,104,8,1,ice[2]);
      }
    }
  }
}

// Woodgrain, wraparound chrome, two leather straps. Wheel phase follows the road.
// The lights go off for the night and come on again before setting out
const headlights=(P,rest)=>P.lamps*(1-smooth((rest-.05)/.23)+smooth((rest-.8)/.19));
const carAt=(W,t)=>Math.round(W*(.58+.014*Math.sin(t*.52)));
function wagon(g,x,T,P,d,rest,act,wetness){
  g.save();g.translate(x-33,91);
  const {box,dot,line,disc,glow}=pens(g);
  const chrome=mix(T('#d7dee0'),'#dae7f7',.3), cream=mix(T('#ffdda2'),'#ffd596',.33);
  const amber=mix(T('#e58732'),'#c96528',.27), mahogany=mix(T('#7e381e'),'#7e391f',.29);
  const outline='#221e2a', glass=mix(P.glass[1],INK,.25), glassHi=mix(P.glass[3],PEARL,.13);
  // Flashed, the headlights reach further, by day too
  const hi=act.flash, lit=headlights(P,rest), beam=Math.max(lit,hi*.9), far=46+Math.round(20*hi);
  if(beam>.01){
    const grad=g.createLinearGradient(1,0,-far,0);
    grad.addColorStop(0,alpha(PEARL,Math.min(1,.77*beam+.23*hi)));grad.addColorStop(1,alpha(PEARL,0));
    for(let i=0;i<far;i++)box(-i,18-Math.floor(i/16),1,3+Math.floor(i/4),grad);
  }
  // and on a wet road they show in it
  const damp=hi&&wetness;
  if(damp)for(let i=0;i<9;i++){
    const j=h(i*5+3);
    box(-9-i+j*4,27+i,8+j*9,1,alpha(PEARL,hi*damp*(.8-i*.075)));
  }
  box(1,27,66,2,alpha(INK,.48));box(6,27,56,1,INK);
  box(2,16,63,9,outline);box(1,17,65,6,outline);box(5,15,55,1,outline);
  for(let i=0;i<9;i++){
    const l=25-i,r=59+Math.floor(i*.68);
    box(l,6+i,r-l,1,outline);
    if(i)box(l+1,6+i,r-l-2,1,amber);
    if(i>1)box(l+2,6+i,r-l-4,1,glass);
  }
  box(25,7,33,1,cream);line(17,15,25,7,cream);
  // Mubbie, both hands on the wheel.
  const [shade,skin,warm]=ME.skin.map(c=>mix(T(c),c,.35));
  box(28,13,6,3,T('#3c6f8f'));box(28,13,6,1,T('#6fa2bd'));
  box(29,9,4,5,skin);box(32,10,1,4,shade);dot(28,11,warm);box(29,10,1,3,warm);
  box(29,8,5,2,'#120c0b');box(33,9,1,2,'#120c0b');
  line(28,14,25,14,skin);box(24,12,1,4,outline);
  for(const i of [34,47]){box(i,8,2,8,outline);box(i,8,1,8,chrome);}
  for(const i of [29,42,55]){
    line(i-4,14,i,9,alpha(glassHi,.42));line(i-3,14,i+1,9,alpha(glassHi,.29));
  }
  box(2,16,62,8,amber);box(4,15,59,1,cream);box(2,17,62,6,cream);
  box(4,18,59,4,mahogany);box(5,19,57,1,mix(T('#bd7436'),'#d18349',.32));box(5,21,57,1,mix(T('#b96930'),'#a96930',.4));
  for(let i=0;i<9;i++)box(5+i*6,19+i%3,2+h(i)*4,1,alpha(mahogany,.58));
  box(3,23,61,1,chrome);
  for(const i of [19,34,48])box(i,16,1,8,alpha(outline,.6));
  for(const i of [29,43])box(i,17,3,1,chrome);
  box(17,13,4,2,outline);box(17,13,3,1,chrome);
  box(0,22,6,2,chrome);box(61,22,6,2,chrome);box(1,18,3,3,PEARL);
  box(63,17,2,5,mix('#af2e25','#ff3d2a',act.brake));box(63,18,2,2,mix('#ff5b37','#ffd0ae',act.brake));dot(3,21,'#ffb02d');
  glow(2,19,12+Math.round(5*hi),PEARL,Math.max(.72*beam,hi));glow(64,19,8+Math.round(2*act.brake),'#ff382a',Math.max(lit*.88,act.brake*.8));
  for(const i of [27,53])box(i,4,2,3,outline);
  box(25,4,32,1,chrome);
  box(29,0,16,5,outline);box(30,-1,14,5,T('#235b67'));box(31,-1,12,1,T('#81b7b5'));
  box(45,1,9,4,outline);box(46,0,7,4,T('#ac4b2d'));box(46,0,7,1,cream);
  for(const i of [32,41,49]){box(i,i>43?0:-1,2,6,outline);box(i,0,1,4,T('#d79e59'));dot(i,2,PEARL);}
  if(P.season?.kind==='winter'){
    const red=T('#d93721');
    for(const y of [1,3]){
      box(22,y,40,1,red);box(20,y-1,3,1,red);dot(19,y-2,red);
      box(26,y,3,1,P.snowcap);box(56,y,3,1,P.snowcap);
    }
    for(const i of [32,49])box(i,1,2,3,INK);
  }
  for(const i of [13,54]){
    disc(i,24,5,outline);disc(i,24,4,INK);disc(i,24,3,chrome);disc(i,24,2,T('#5f6f84'));
    for(let j=0;j<4;j++){const a=j*Math.PI/2-d/4;dot(i+2*Math.cos(a),24+2*Math.sin(a),chrome);}
    dot(i,24,PEARL);box(i-2,19,5,1,cream);
  }
  // One hand stays on the wheel. The other arm comes out of the window, elbow on the door, and waves
  if(act.arm>.02){
    const a=-.22+.52*act.swing*act.arm, long=2+7*act.arm, hx=27+Math.sin(a)*long, hy=15-Math.cos(a)*long;
    line(27,15,hx,hy,shade);line(28,15,hx+1,hy,skin);
    box(hx-1,hy-3,3,3,skin);box(hx-1,hy-3,3,1,warm);dot(hx+2,hy-2,warm);
    box(26,15,4,1,T('#3c6f8f'));
  }
  g.restore();
}

// Light on the water: the sun's path, the lamps of each shore, and the mist at Niagara. What lives along
// the road, and what answers a tap, is in drive-life.js
function living(g,W,X,t,s,P,sun) {
  s/=RATE;
  const {box,disc,glow}=pens(g), beat=Math.floor(s*4);
  const sx=v=>X+mx(v), winter=P.season?.kind==='winter';
  const frozen=(x,y)=>winter&&water.some(([a,z])=>a<=116&&x>=mx(z)&&x<mx(a)&&y>=iceTop(x,mx(z),mx(a)));
  // Narrow streaks reflect the lamps on each shore.
  for(let y=85;y<=104;y++)for(let i=0;i<W/13;i++) {
    const x=Math.round(h(i*9+y*5)*W+3*Math.sin(s*2+i));
    if(!wet(x-X,y)||frozen(x-X,y)||Math.abs(t-44)<2&&y<93||Math.abs(t-14)<2.7&&y<92)continue;
    const r=h(i+y+beat);
    box(x,y,1+r*5,1,alpha(P.water[(i+y)%2?3:0],.36));
    if(sun&&sun.y>0&&Math.abs(x-sun.x)<20)box(x,y,2+r*5,1,alpha(P.sun,.4+r*.48));
  }
  for(const v of [0,24,35,105,124]) {
    const c=sx(v);
    if(c< -160||c>W+160)continue;
    for(let j=-5;j<6;j++){
      const x=c+18*j, bright=P.lamps*(.5+h(j)*.48);
      if(!wet(x-X,90))continue;
      glow(x,83,8,LAMP,bright*.7);
      if(bright>.15)for(let i=0;i<12;i++){
        const k=h(j*6+i*12+beat);
        if(frozen(x-X,85+i))break;
        box(x-3+k*5,85+i,1+k*4,1,alpha(j%3?LAMP:'#8ac8ff',bright*(1-i/15)));
      }
    }
  }
  if(Math.abs(t-14)<8){
    const x=sx(14), c=mix('#fffaf3','#a4ebff',P.night);
    for(let i=0;i<130;i++){
      const j=h(i*13+beat),k=h(i+beat);
      box(x-63+j*121,87-k*6,2+k*3,1,alpha(c,.24+.5*j));
    }
    for(let i=-62;i<60;i+=2)if(winter?falling(i,P.season.amount):i<33||i>40) {
      const y=60+((Math.round(s*24)+Math.floor(26*h(i)))%25);
      box(x+i,y,1,2+5*h(i+4),alpha(c,.4));
    }
    for(let i=0;i<60;i++){
      const f=(s*.29+h(i*7))%1;
      disc(x+(h(7*i+3)-.5)*128+f*7,89-f*15-8*h(i*9),Math.round(3+f*6),alpha(c,.135*Math.sin(f*Math.PI)));
    }
  }
}
// ── Rain over the Cascades, then a wet road into Seattle. t is where the car is, s the film's clock ──
export const rainAt=t=>smooth((t-114.6)/2.2)*(1-smooth((t-121.2)/2.3));
export const wetAt=t=>smooth((t-115)/2.6);
export const greyAt=t=>smooth((t-113.4)/2.6)*(1-smooth((t-120.6)/2.6));
// A low deck of cloud slides down over the sky and drifts east
function deck({box},W,s,k,P){
  const tones=[mix(P.sky[3],'#a9b3c6',.45),mix(P.sky[2],'#6d7890',.55),mix(P.sky[1],'#3a4358',.5)];
  [[3,25,8,.9],[17,20,8,1.5],[41,12,7,2.3]].forEach(([seed,base,amp,speed],i)=>{
    const tone=alpha(tones[i],Math.min(1,k*1.3)*.93);
    let from=0, was=0;
    for(let x=0;x<=W;x++){
      const a=x-s*speed*2.2, low=base+amp*(.5*Math.sin(a/23+seed)+.32*Math.sin(a/9+seed*2))+3*h(Math.floor(a/3)+seed);
      const y=x<W?Math.max(0,Math.round(low*(.25+.75*k)-(1-k)*30)):-1;
      if(y===was)continue;
      if(was>0)box(from,0,x-from,was,tone);
      from=x;was=y;
    }
  });
}
// Damp air over the land, fading out toward the top of the sky
function haze(g,W,floor,c,k){
  const fade=g.createLinearGradient(0,0,0,48);
  fade.addColorStop(0,alpha(c,0));fade.addColorStop(1,alpha(c,k));
  pens(g).box(0,0,W,floor,fade);
}
// The road mirrors what stands above it, broken up row by row. The picture is copied once first:
// Safari is slow to draw a canvas onto itself
let copy;
function mirror(g,W,s,k){
  copy||=document.createElement('canvas').getContext('2d',{alpha:false});
  if(copy.canvas.width!==W||copy.canvas.height!==62){copy.canvas.width=W;copy.canvas.height=62;}
  copy.drawImage(g.canvas,0,48,W,62,0,0,W,62);
  g.save();
  for(let y=111;y<125;y++){
    const d=y-110;
    g.globalAlpha=k*(.62-d*.018);
    g.drawImage(copy.canvas,0,61-Math.round(d*4.1),W,1,Math.round((h(y*3+Math.floor(s*5))-.5)*(1+d*.32)),y,W,1);
  }
  g.restore();
}
// Rain slants back past the moving car. The near drops are longer, faster and fall in front of it
function rainfall(g,W,s,k,P,near){
  const {box}=pens(g), bright=clamp(P.day+.35*P.w.sunset), span=W+110;
  const [many,speed,slant,long,floor,strong,first]=near?[.17,150,.62,8,126,.62,900]:[.42,105,.5,5,112,.36,0];
  g.globalAlpha=strong*(.7+.3*bright);
  for(let i=first;i<first+W*many*k;i++){
    const start=h(i+1000)*150, y=(start+s*speed*(.9+h(i)*.25))%150-12;
    const x=(h(i+2000)*span+y*slant+Math.floor((start+s*speed)/150)*37)%span-60;
    for(let j=0;j<long&&y+j<floor;j++)box(x+j*slant,y+j,1,1,bright>.4?'#eef6ff':'#b4cdec');
  }
  g.globalAlpha=1;
}
// Rings on the road, spray off the tyres, and drops bouncing on the roof
function splashes(g,W,s,k,car){
  const {box}=pens(g), drop='#dcebfa';
  for(let i=0;i<W*.13*k;i++){
    const at=s*3.4+h(i+5)*7, f=at%1, n=(i*37+Math.floor(at)*53)%1999, x=h(n)*W, y=112+Math.floor(h(n+211)*13), wide=1+Math.floor(f*3);
    g.globalAlpha=.6*(1-f);
    box(x-wide,y,1,1,drop);box(x+wide,y,1,1,drop);
    if(f<.35)box(x,y-1,1,1,PEARL);
  }
  for(const wheel of [13,54])for(let i=0;i<9;i++){
    const f=(s*2.6+h(i*7+wheel))%1;
    g.globalAlpha=.5*k*(1-f);
    box(car-28+wheel+f*15,117-Math.sin(f*Math.PI)*(2+h(i)*4),f<.4?2:1,1,drop);
  }
  for(let i=0;i<10;i++){
    const at=s*4+h(i*3), f=at%1;
    g.globalAlpha=.7*k*(1-f);
    box(car-8+h(i+Math.floor(at)*13)*33,94-f*3,1,1,drop);
  }
  g.globalAlpha=1;
}
const layers=[['cloud',2],['horizon',F],['country',M],['verge',N]];
function paint(g,W,land,s,again,life,clock,season) {
  const {t,p,rest,hold}=moment(s), clear=light(p,season), T=tinter(p,clear);
  const winter=season.kind==='winter', snow=winter?flurries(t)*season.amount:0;
  const rain=rainAt(t)*(winter?1-range(t,113.6,121,1.3):1);
  const wetness=Math.max(wetAt(t),winter?.68*snowDepth(t):0), grey=Math.max(greyAt(t),.24*snow);
  // The land keeps its own light. Only the sky and what moves are repainted for the weather
  const P=grey?{...palette({p,cover:.035+.8*grey,snow:winter?.55+.45*snow:0,fog:.12*rain,rain}),season,lamps:Math.max(clear.lamps,.85*rain,.54*snow)}:clear;
  const pen=pens(g), {box,dot,line,disc,glow}=pen, cx=Math.round(W/2), car=carAt(W,t);
  // What drive-life.js is told. sx() turns a place on the drive into a column of the picture
  const scene=life.scene={ W, t, s, p, rest, hold, clock, P, T, car, again, rain, snow, wetness, season, sx:(v)=>cx+Math.round((t-v)*M), vx:(v)=>cx+Math.round((t-v)*N) };
  const key=clamp(keys.findLastIndex(k=>p>=k),0,keys.length-2), f=(p-keys[key])/(keys[key+1]-keys[key]);
  for(let y=0;y<90;y++){
    const v=Math.min(4.999,y/17), n=Math.floor(v);
    box(0,y,W,1,mix(P.sky[n],P.sky[n+1],v-n));
  }
  if(P.night>.16)for(let j=0;j<W*.46;j++){
    const x=h(j*7)*W,y=h(j*13)*64;
    const c=alpha(PEARL,P.night*(.5+.4*Math.sin(j+s*1.3)));
    dot(x,y,c);if(j%27===4){box(x-1,y,3,1,c);box(x,y-1,1,3,c);}
  }
  life.sky(g,scene);
  if(P.night>.22&&rest<.7){
    const x=Math.round(W*.152),y=Math.round(13+rest*26);
    g.globalAlpha=smooth((P.night-.22)/.64)*smooth((.7-rest)/.2);
    glow(x,y,32,'#80a7ec',.4);drawMoon(dot,x,y,7,.075+.033*Math.floor(s/25),'#def7ff',P.sky);
    g.globalAlpha=1;
  }
  const phase=p>3?p-4:p;
  let sun;
  if(phase<2.45){
    const u=clamp(phase/2);
    sun={x:Math.round(W*(.84-.68*u)),y:Math.round(55-93*Math.sin(Math.PI*phase/2))};
    const {x,y}=sun;
    const k=clamp(1-grey*1.1);
    glow(x,y,80,P.glow,.74*k);glow(x,y,25,P.sun,.48*k);
    if(k>.02){g.globalAlpha=k;disc(x,y,11,P.sun);g.globalAlpha=1;}
  }
  for(const [layer,rate] of layers){
    const x=cx+Math.round(t*rate+(layer==='cloud'?s*.54-72:0));
    land.lay(g,W,layer,0,key,x);
    if(f>0){g.globalAlpha=f;land.lay(g,W,layer,0,key+1,x);g.globalAlpha=1;}
    if(grey){
      if(layer==='cloud')deck({box},W,s,grey,P);
      if(layer==='horizon')haze(g,W,92,P.sky[3],.27*grey);
      if(layer==='country'){haze(g,W,110,mix(P.sky[2],'#54627c',.4),.19*grey);rainfall(g,W,s,rain,P,false);}
      if(layer==='verge')haze(g,W,109,mix(P.sky[1],'#3b475e',.5),.16*grey);
    }
    if(layer==='country'){
      living(g,W,x,t,s,P,grey>.5?null:sun);
      if(snow)snowfall(g,pen,scene,false);
      life.country(g,scene);
    }
  }
  // The waterfront lamps catch the roof rails, even after the headlights go out.
  for(const v of [0,24,35,105,124])for(const side of [-1,1]){
    const x=cx+Math.round((t-v)*N)+side*(v===124?76:69);
    if(x<-40||x>W+40) continue;
    const metal=T('#223549'), lit=mix(T('#f9e5ce'),LAMP,P.lamps);
    box(x-1,76,2,33,metal);box(x-2,104,4,5,metal);box(x-2,71,4,6,lit);
    box(x-3,70,6,1,metal);box(x-1,69,2,1,metal);box(x-3,76,6,1,metal);
    box(x-2,71,1,5,metal);box(x+1,71,1,5,metal);
    if(winter&&v!==124){box(x-3,69,6,1,P.peak[2]);box(x-2,68,4,1,P.snowcap);}
    glow(x,73,20,'#ffad49',P.lamps*.86);glow(x,73,8,PEARL,P.lamps*.72);
  }
  const d=Math.round(t*ROAD);
  box(0,109,W,winter?16:19,T('#4d515e'));box(0,109,W,1,T('#343747'));box(0,111,W,1,T('#e5d9b5'));
  if(!winter)box(0,125,W,3,T('#303443'));
  for(let i=d%43-43;i<W;i+=43){
    box(i,121,20,1,T('#f9f6e2'));
    for(let j=0;j<5;j++)dot(i+h(j)*43,113+h(j+3)*12,T('#646576'));
  }
  if(wetness){
    box(0,112,W,13,alpha('#1d2436',(.2+.13*grey)*wetness));
    mirror(g,W,s,wetness*(1.08-.28*grey));
    if(winter&&t<120)for(const y of [115,119])box(0,y,W,1,alpha(T('#233047'),.26*snowDepth(t)));
  }
  // Reflected street light on the shoulder.
  if(P.lamps>.12) for(const v of [0,24,35,105,124])for(const side of [-1,1]){
    const x=cx+Math.round((t-v)*N)+side*(v===124?76:69);
    if(x< -30||x>W+30)continue;
    g.save();g.translate(x,115);g.scale(1,.3);glow(0,0,28,LAMP,P.lamps*.27);g.restore();
  }
  // The tail light and the headlights run down into the wet
  if(wetness){
    const lit=headlights(P,rest), tail=Math.max(lit,life.wagon.brake);
    for(let i=0;i<8;i++){
      const j=h(i*5+Math.floor(s*7)), k=wetness*(.8-i*.085);
      g.globalAlpha=k*Math.min(1,tail*1.3);
      box(car+29-j*4,118+i,4+j*6,1,i<3?'#e2452f':'#9c2f2a');
      g.globalAlpha=k*Math.min(1,lit*1.3);
      box(car-39+j*4-i,118+i,5+j*6,1,i<4?'#ffe3ae':'#c79a68');
    }
    g.globalAlpha=1;
  }
  if(season.kind==='fall'||season.kind==='spring')leaves(g,pen,scene);
  life.road(g,scene);
  wagon(g,car,T,P,d,rest,life.wagon,wetness);
  // Setting off after the bison, the tyres throw up a little of the snow
  const off=t-96;
  if(winter&&off>0&&off<.9)for(const wheel of [13,54])for(let i=0;i<12;i++){
    const f=(off*3.2+h(i*7+wheel))%1;
    g.globalAlpha=smooth(off/.12)*smooth((.9-off)/.5)*(1-f);
    box(car-31+wheel+f*(13+h(i)*9),118-Math.sin(f*Math.PI)*(2+h(i*3)*7),f<.5?2:1,1,h(i*5)>.4?P.snowcap:P.peak[2]);
  }
  g.globalAlpha=1;
  if(rain>.15){
    const a=-.35-1.05*(.5+.5*Math.sin(s*4.6)), x=car-15, y=105;
    line(x,y,x+8*Math.cos(a),y+8*Math.sin(a),INK);
    line(x+1,y,x+1+8*Math.cos(a),y+8*Math.sin(a),'#c9d6e6');
  }
  if(rain){splashes(g,W,s,rain,car);rainfall(g,W,s,rain,P,true);}
  if(snow)snowfall(g,pen,scene,true);
  life.front(g,scene);
}

let serial=0;
const fmt=n=>Math.round(n).toLocaleString('en-US');
export function mountRoadSigns(trip,place,{date}={}){
  const el=trip.querySelector('.hw-scene'), stops=place.stops, total=stops.at(-1).mile;
  // Art anchors name the supplied twelve views. Extra stops still get a pickable
  // position between their neighbours if the list grows.
  const landmarks=['Boston','Niagara Falls','Cleveland','Chicago','Wisconsin Dells','Badlands','Mount Rushmore','Little Bighorn','Yellowstone','Missoula','Coeur d’Alene','Seattle'];
  const positions=stops.map(({name},i)=>i===0?0:i===stops.length-1?124:STOPS[landmarks.indexOf(name)]);
  for (let i=1;i<positions.length-1;i++) if(positions[i]==null){
    const next=positions.findIndex((x,j)=>j>i&&x!=null);
    const q=(stops[i].mile-stops[i-1].mile)/(stops[next].mile-stops[i-1].mile);
    positions[i]=positions[i-1]+q*(positions[next]-positions[i-1]);
  }
  const season=driveSeason(date);
  const land=world(p=>light(p,season),keys,{horizon,country,verge}), life=createDriveLife({date,season});
  let returns=0;
  try { returns=Number(localStorage.getItem('places-west'))||0; } catch { /* private session */ }
  let s=0, playing=false, again=returns, visible=false, near=false, frame=0, last=0, clock=0, W=0, g;
  const id='i90-'+(++serial);
  el.innerHTML=`<button type="button" class="hw-view" aria-describedby="${id}-about"><canvas height="128" aria-hidden="true"></canvas></button>
    <div class="hw-dash">
      <span class="hw-sign">${SHIELD(id)}<b>WEST</b><span></span></span>
      <div class="hw-track" aria-hidden="true"></div>
      <label class="hw-current"><small></small><strong></strong><select aria-label="Go to a stop"></select></label>
      <button type="button" class="hw-play"></button>
    </div><span class="sr-only" id="${id}-about"></span>`;
  let view=el.querySelector('.hw-view');
  const $=q=>el.querySelector(q), canvas=$('canvas'), button=$('.hw-play'), picker=$('select'), track=$('.hw-track');
  stops.forEach(({name,mile},i)=>{
    picker.add(new Option(name+' · '+fmt(mile)+' mi',i));
    const tick=document.createElement('i');
    tick.style.right=mile/total*100+'%';track.append(tick);
  });
  const put=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
  function update(){
    const {t,day}=moment(s), k=Math.min(positions.length-2,positions.findLastIndex(a=>a<=t)), f=(t-positions[k])/(positions[k+1]-positions[k]);
    const m=stops[k].mile+(stops[k+1].mile-stops[k].mile)*f;
    const index=k+(f>.5), there=s>=END;
    if(picker.selectedIndex!==index)picker.selectedIndex=index;
    const here=Math.abs(t-positions[index])<2.6;
    put($('.hw-current small'),'Day '+day);
    put($('.hw-current strong'),here?stops[index].name:fmt(m)+' mi');
    put($('.hw-sign span'),there?'Seattle':'Seattle '+fmt(Math.max(1,total-m))+' mi');
    put($('.hw-sign b'),there?'END':'WEST');
    track.style.setProperty('--pos',m/total*100+'%');
    const label=playing?'Pause':there?'Drive again':s?'Resume':'Drive it';
    if(button.getAttribute('aria-label')!==label) {
      button.setAttribute('aria-label',label);if(!reducedMotion.matches)view.setAttribute('aria-label',label);
      button.innerHTML=playing?ICONS.pause:ICONS.play;
    }
    put($('#'+id+'-about'),(here?stops[index].name:'Between '+stops[k].name+' and '+stops[k+1].name)+', mile '+fmt(m)+' of '+fmt(total)+', day '+day+'.');
    if(near&&g)paint(g,W,land,s,again,life,clock,season);
  }
  function layout(){
    const width=el.clientWidth;
    if(!width)return;
    // Set here, not with a container query, which makes Safari lose its place when a link lands further down
    const rem=width/parseFloat(getComputedStyle(document.documentElement).fontSize);
    el.classList.toggle('is-narrow',rem<=35);el.classList.toggle('is-tight',rem<=21);
    const dpr=devicePixelRatio||1,scale=textScale();
    const unit=Math.max(1,Math.round(dpr*scale*(width/scale<610?2:2.75)));
    const next=clamp(Math.round(width*dpr/unit),162,420);
    if (W===next && g) return;
    W=canvas.width=next;
    g=canvas.getContext('2d',{alpha:false});
    update();
  }
  // Paints one missing strip of the picture this many seconds on. True when there are none
  function ahead(secs){
    const future=moment(Math.min(END,s+secs));
    const key=clamp(keys.findLastIndex(k=>future.p>=k),0,keys.length-2);
    for(const [layer,rate] of layers)for(const k of [key,key+1]){
      const x=Math.round(W/2)+Math.round(future.t*rate+(layer==='cloud'?(s+secs)*.54-72:0));
      if(!land.ready(W,layer,0,k,x))return false;
    }
    return true;
  }
  // The first picture takes a dozen strips, so they're painted on the way here. Arriving early draws what's left
  let coming=false;
  async function prepare(){
    while(coming&&!near&&!ahead(0))await breath();
    if(coming&&!near){near=true;update();}
  }
  function tick(now){
    frame=0;
    if(!visible||document.hidden||!(playing||life.busy()))return;
    if(!last)last=now;
    if(now-last>=30){
      const dt=Math.min(100,now-last)/1000;
      last=now;clock+=dt;
      if(playing)s=Math.min(END,s+dt*RATE);
      life.step(dt,life.scene);
      if(playing&&s>=END){
        playing=false;
        try { localStorage.setItem('places-west','1'); } catch { /* replay still works */ }
      }
      update();
    }
    if(playing){
      // Prepare at most one missing strip before the next light change or tile edge.
      ahead(1.1);
    }
    if(playing||life.busy())frame=requestAnimationFrame(tick);
  }
  function go(){
    cancelAnimationFrame(frame);last=0;
    if((playing||life.busy())&&visible&&!document.hidden)frame=requestAnimationFrame(tick);
    update();
  }
  function press(){
    if(reducedMotion.matches)return;
    if(s>=END){s=0;again++;life.reset();}
    playing=!playing;go();
  }
  // Something in the picture answers a tap, or else it plays and pauses. A tap on the wagon never
  // pauses, and sets it off if it was standing. The keyboard always plays and pauses.
  function tapped(event){
    const spot=aim(event,canvas,W,128), hit=spot&&life.scene?life.tap(...spot,life.scene):null;
    const over=s>=END;
    if(!hit||hit==='go'&&!playing)press();
    else go();
    // Setting off again clears the picture, so the wave starts in Boston
    if(hit==='go'&&over)life.tap(life.scene.car,107,life.scene);
  }
  function mode(){
    playing=false;life.reset();
    button.hidden=reducedMotion.matches;
    // Standing still it's a picture, not a button
    const still=reducedMotion.matches, box=document.createElement(still?'div':'button');
    box.className='hw-view';
    box.setAttribute('aria-describedby',id+'-about');
    if(still){box.setAttribute('role','img');box.setAttribute('aria-label','Boston to Seattle on I-90');}
    else {box.type='button';box.setAttribute('aria-label',button.getAttribute('aria-label')||'Drive it');box.onclick=tapped;}
    box.append(canvas);view.replaceWith(box);view=box;
    go();
  }
  picker.onchange=()=>{playing=false;life.reset();s=atStop(positions[picker.selectedIndex]);go();};
  picker.addEventListener('keydown',event=>{
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const step = {ArrowLeft:1, ArrowDown:1, ArrowRight:-1, ArrowUp:-1}[event.key];
    if (!step && !['Home','End'].includes(event.key)) return;
    event.preventDefault();
    picker.selectedIndex=event.key==='Home'?0:event.key==='End'?stops.length-1:clamp(picker.selectedIndex+step,0,stops.length-1);
    picker.onchange();
  });
  picker.onfocus=()=>{if(playing){playing=false;go();}};
  picker.onblur=update;
  button.onclick=press;
  reducedMotion.addEventListener('change',mode);
  document.addEventListener('visibilitychange',go);
  let resize=0;
  new ResizeObserver(()=>{
    cancelAnimationFrame(resize);
    resize=requestAnimationFrame(layout);
  }).observe(el);
  if('IntersectionObserver' in window){
    new IntersectionObserver(([e])=>{coming=e.isIntersecting;if(coming)prepare();else near=false;},{rootMargin:'800px 0px'}).observe(canvas);
    new IntersectionObserver(([e])=>{visible=e.isIntersecting;near||=visible;go();}).observe(canvas);
  }else visible=near=true;
  layout();mode();
  return {
    stops:positions, END,
    seek(at){playing=false;life.reset();s=clamp(at,0,END);go();},
    stop(i){playing=false;life.reset();s=atStop(positions[i]);go();},
    run(secs,moving=true){for(let i=0;i<secs*30;i++){clock+=1/30;if(moving)s=Math.min(END,s+RATE/30);paint(g,W,land,s,again,life,clock,season);life.step(1/30,life.scene);}update();},
    tap:(x,y)=>{const hit=life.tap(x,y,life.scene);update();return hit;},
    get scene(){return life.scene;}, get s(){return s;}, get wave(){return life.wagon.arm;},
  };
}
