// The drive keeps Seattle's date. As on the photo, the four dates are first, full, waning and gone.
// Between displays the road stays bare through the thaw and leafless into December.
import { clamp, h, mix, smooth } from './pixels.js';
import { fir, leafy } from './ride-land.js';

const day = md => Date.UTC(2027, +md.slice(0,2)-1, +md.slice(3))/864e5;
export function driveSeason(date = new Date().toLocaleDateString('sv-SE',{timeZone:'America/Los_Angeles'})) {
  const md=date.slice(5), today=day(md==='02-29'?'02-28':md);
  for(const [kind,start,full,wane,end] of [
    ['winter','12-01','12-14','02-08','02-26'],
    ['spring','03-12','03-24','04-14','05-06'],
    ['summer','05-26','05-27','09-05','09-06'],
    ['fall','09-22','10-14','11-08','11-26'],
  ]){
    const since=d=>(d-day(start)+365)%365, at=since(today), span=since(day(end));
    if(at>=span)continue;
    const strength=Math.min(1,at/since(day(full)),(span-at)/(span-since(day(wane))));
    return {kind,amount:Math.round(30+70*strength)/100,progress:at/span};
  }
  if(md>='11-26'||md>='02-26'&&md<'03-12')return {kind:'bare',amount:0,progress:1};
  return {kind:'summer',amount:0,progress:md<'05-26'?0:1};
}

// Sheltered snow turns blue. Even at dusk the upper edge picks up some light from the sky.
export function snowLight(T,P){
  return [mix(T('#7895b6'),P.glass[1],.23),mix(T('#bdcfdf'),P.peak[2],.3),
    mix(T('#e3edf5'),P.snowcap,.23),mix(T('#fffdf8'),P.snowcap,.48)];
}
// Where the ice along a shore begins, from the water's two ends in columns. Below this row it is frozen over
export const iceTop=(x,left,right)=>101-Math.round(2*Math.sin(x/13)+h(Math.floor(x/4))*3+8*smooth((64-Math.min(x-left,right-x))/50));
// Niagara freezes in from its edges, and further in the depth of winter
export const falling=(i,cold)=>Math.abs(i)<=64-10*cold&&!(i>33-2*cold&&i<40+2*cold);
// Small bare trees are thinned out, so the hills show between them
export const thinned=(season,t,r,seed,far=0)=>(season?.kind==='winter'||season?.kind==='bare')&&t<=120&&r<17&&h(seed*17+5)<(far>.1?.42:.64);
export const snowDepth=t=>(1-smooth((t-119)/2.5))*(1-.73*smooth((t-60)/4)*smooth((71-t)/3));

// The same branches in bloom, in leaf and bare. Each twig ends in a spray.
// Coordinates are relative to the fork, with the ground at 0 and the crown at 28.
const limbs=[
  [0,0, -1,7, 0,14, -2,20, -1,27],
  [-1,8, -6,12, -9,17, -9,22], [-8,15, -13,16, -15,19],
  [0,13, 5,17, 7,23, 6,26], [5,17, 11,19, 13,23],
  [-2,20, -5,23, -6,26], [-1,9, 5,12, 10,13, 14,16],
  [-9,19, -12,22, -13,25], [0,15, 1,22, 4,28],
  [-6,12, -10,11, -13,13], [7,22, 11,25], [-1,24, -4,29],
  [10,13, 11,16], [-5,13, -5,17, -7,20], [5,12, 6,15],
  [-1,20, -5,19, -8,21], [1,21, 2,24], [3,16, 4,19], [-6,12, -8,14],
];
const sprays=[
  ['    333','  2233332',' 2232222222','12222222112','1111221111',' 00111100','    00'],
  ['   33',' 2333322','222222222','1122211222',' 1111111','  00110'],
  ['  33  33',' 222332222','22221222222','1111221112',' 00111000'],
];
const green=['#20483e','#377348','#80af49','#c3d962'];
const blooms=[['#663c58','#bf6684','#f69bac','#ffe5da'],['#794e60','#d48a99','#ffd1d9','#fff4e8']];
const autumn=[
  ['#542333','#9f2830','#dc3822','#ff8150'], ['#782a24','#be4221','#f5721e','#ffc24c'],
  ['#825025','#c3821a','#f7bc24','#ffe578'], ['#53302a','#914328','#bd6329','#eea342'],
];

function branches(b,x,base,r,T,far,seed,colors,full,snow){
  const mirror=h(seed+32)>.5?1:-1, lean=(h(seed+4)-.5)*.27;
  const X=(u,v)=>x+Math.round((mirror*u+lean*v)*r/15), Y=v=>base-Math.round(v*r/13);
  const bark=T('#30212a',far), rim=T('#73504a',far), thick=r>11;
  for(let i=0;i<limbs.length;i++){
    if(i>5&&r<8||i>14&&!full)break;
    const limb=limbs[i];
    for(let j=2;j<limb.length;j+=2){
      const a=X(limb[j-2],limb[j-1]), y=Y(limb[j-1]), d=X(limb[j],limb[j+1]), e=Y(limb[j+1]);
      if(thick&&(!i||i<5&&j===2))b.line(a-1,y,d-1,e,rim);
      if(!i&&r>16&&j<6)b.line(a+1,y,d+1,e,bark);
      b.line(a,y,d,e,bark);
      if(snow&&Math.abs(d-a)>=Math.abs(e-y)&&h(seed+i*11+j)<.78)b.line(a,y-1,d,e-1,snow[3]);
    }
  }
  if(!full)return;
  const scale=clamp(r/12,.75,1.68);
  for(let i=0;i<limbs.length;i++){
    if(h(seed+i*37)>full)continue;
    const limb=limbs[i], u=limb.at(-2), v=limb.at(-1), a=X(u,v), y=Y(v);
    const rows=sprays[Math.floor(h(seed+19*i)*3)], shade=i<4&&h(seed+i)>.4?1:0;
    for(let j=0;j<rows.length;j++){
      const row=rows[j];
      for(let k=0;k<row.length;k++)if(row[k]!==' '){
        const left=Math.round((k-5)*scale), top=Math.round((j-3)*scale);
        b.box(a+left,y+top,Math.round((k-4)*scale)-left,Math.round((j-2)*scale)-top,colors[Math.max(0,row[k]-shade)]);
      }
    }
  }
}

// A stand of pale trunks, with narrow crowns that turn together.
function aspen(b,x,base,height,T,far,seed,full){
  const tall=Math.round(height), light=T('#efe3bb',far), bark=T('#594039',far);
  const gold=autumn[2].map(c=>T(c,far));
  b.box(x,base-tall,1,tall,bark);
  for(let j=1;j<tall;j++){
    const w=Math.round(tall*.15*Math.sin(Math.PI*j/tall)), y=base-tall+j;
    if(tall>16&&h(seed+j)>.16)b.dot(x-1,y,light);
    if(j%5===2&&w>1)b.line(x,y,x+(j%2?w:-w),y-w,bark);
    if(j>tall*.78||!full)continue;
    const r=Math.ceil((w+1)*full*(.72+h(seed+j)*.42));
    b.box(x-r,y,2*r,1,gold[h(seed+3*j)>.47?1:0]);
    b.box(x-r,y,Math.ceil(r*1.33),1,gold[2]);
    if(h(seed+7*j)>.4)b.box(x-r+1,y,Math.ceil(r*.54),1,gold[3]);
  }
}

// Snow comes to rest on each tier, leaving dark gaps beneath the branches.
function spruce(b,x,base,tall,T,far,seed,snow,amount){
  if(b.off(x,30))return;
  const deep=T('#18403e',far), mid=T('#376c5b',far), top=base-tall;
  b.box(x,top,1,tall,deep);
  // A heavy bough dips at the tip. Its neighbour on the other side may still be green.
  for(let j=2;j<tall-2;j++){
    const salt=seed+j*17, w=Math.floor(j*.24*(.55+.6*h(salt)))+1;
    b.box(x-w,top+j,w+1+Math.floor(w*(.58+.47*h(salt+1))),1,deep);
    if(j%4===0)b.box(x-w,top+j,1+Math.floor(w*.45),1,mid);
  }
  for(const side of [-1,1]){
    for(let j=3+Math.floor(h(seed*5+side)*3);j<tall-3;){
      const salt=seed*13+j*47+side, y=top+j, w=Math.round(j*(.15+.13*h(salt)));
      const a=x+side*w, d=Math.ceil(w*(.35+.42*h(salt+1))), from=side<0?a:a-d;
      b.box(from,y,d+1,1,mid);b.box(a-1,y+1,3,1,deep);
      if(h(salt+3)<amount*(side<0?.84:.64)){
        b.box(from,y,d+1,1,snow[side<0?1:0]);
        b.box(a-1,y+1,2,1,snow[side<0?1:0]);
        b.box(from+(side<0?1:0),y-1,Math.max(1,d-1),1,snow[side<0&&h(salt+4)<.62?3:2]);
        if(d>4)b.box(from+2,y-2,2,1,snow[2]);
      }
      j+=3+Math.floor(h(salt+8)*4);
    }
  }
}

// Keep the August originals on the summer road. Nearby broadleaves get the finer drawing.
export function grove(P,T,rate){
  const season=P.season;
  if(!season||season.kind==='summer')return {fir,leafy};
  const {kind,amount,progress}=season, winter=kind==='winter', fall=kind==='fall', spring=kind==='spring';
  const snow=winter?snowLight(T,P):null;
  function hardwood(b,x,base,r,T,far,seed){
    if(b.off(x,40))return;
    const t=-x/rate, west=t>120, own=h(seed*17+5);
    if(west&&(winter||kind==='bare'))return leafy(b,x,base,r,T,far,seed);
    if(thinned(season,t,r,seed,far))return;
    const turn=progress+.23*(h(seed+199)-.5);
    const bloom=spring&&(t<3||west||own<.13)&&h(seed*9)<amount;
    const gone=fall?smooth((turn-.43)/.41):0;
    const full=winter||kind==='bare'?0:spring&&!bloom?(.57+.43*progress)*smooth(.2+progress*4):1-gone;
    const hues=bloom?blooms[+(own>.46)]:fall&&turn>.08+own*.21?autumn[Math.floor(own*4)]:green;
    if(r<9&&full>.44)return leafy(b,x,base,r,T,far,seed,hues.slice(1));
    if(fall&&hues===autumn[2]&&r>11)return aspen(b,x,base,r*2,T,far,seed,full);
    branches(b,x,base,r,T,far,seed,hues.map(c=>T(c,far)),full,snow);
  }
  function evergreen(b,x,base,tall,T,far,seed){
    const t=-x/rate;
    if(winter&&t<(base===107?121:118))return spruce(b,x,base,tall,T,far,seed,snow,amount*snowDepth(t));
    if(fall&&t>90&&t<118&&h(seed*31)<.29*amount){
      if(t<102)return aspen(b,x,base,tall,T,far,seed,1-smooth((progress-.49)/.32));
      return fir(b,x,base,tall,T,far,seed,'#bc801e','#ffda48');
    }
    return fir(b,x,base,tall,T,far,seed);
  }
  return {fir:evergreen,leafy:hardwood};
}

// Drifts on the verge and a low ridge where the plough passed. Dry grass breaks through at the rim.
export function drift(b,x,y,depth,snow,T){
  const roll=Math.sin(x/13)+Math.sin(x/5)*.51;
  const crest=Math.min(108,Math.round(y+1.3+roll-.7*h(x)+(1-depth)*7));
  b.box(x,crest,1,109-crest,snow[1]);
  b.box(x,crest,1,Math.min(109-crest,2+h(3*x)),snow[2]);
  if(h(x*5)>.58)b.dot(x,crest,snow[3]);
  if(h(x*9)>.9)b.box(x,crest-2,1,3,T('#997246'));
  const lip=108-Math.round(depth*(2.5+1.5*roll+1.3*h(x)));
  b.box(x,lip,1,109-lip,snow[0]);
  b.box(x,lip,1,1+h(x),snow[2]);
  if(h(x+2)>.7)b.dot(x,lip+2,snow[1]);
  const toe=126+Math.round(roll*.68-h(Math.floor(x/3))*.6);
  if(depth>.5||roll<-.62){
    b.box(x,toe,1,128-toe,snow[1]);
    b.dot(x,toe,h(Math.floor(x/5))>.4?snow[2]:snow[0]);
  }
}

export function flurries(t){
  const band=(a,z,w)=>smooth((t-a)/w)*smooth((z-t)/w);
  return .7*band(-5,8,3)+.85*band(10,20,3)+.58*band(31,40,3)+.68*band(41,48,2)+
    .62*band(70,78,3)+.85*band(91,100,3)+.55*band(103,110,3)+band(113.6,121,1.3);
}

// The flakes nearest the window overtake the trees. They drift down when the car stops.
export function snowfall(g,b,{W,P,t,s,snow},near){
  const span=W+14, pearl=P.snowcap;
  for(let i=near?600:0;i<(near?600:0)+W*(near?.093:.33);i++){
    const speed=(near?30:17)*(1+.55*h(i*19)), y=(h(i+13)*144+s*speed)%144-8;
    const x=(h(i+172)*span+t*(near?79:33)+s*6+Math.sin(i+s*1.6)*3)%span-7;
    g.globalAlpha=clamp(snow*2-h(i*23))*(near?.88:.42+.25*h(i+37));
    b.box(x,y,near&&h(i)>.53?2:1,near&&h(i+2)>.72?2:1,pearl);
  }
  g.globalAlpha=1;
}

export function scatter(b,x,y,T,fall){
  const n=h(x*5);
  if(fall){
    if(n>.59)b.box(x,y,1+h(x+3),1,T(['#923225','#e56021','#f3a12c','#ffd747'][Math.floor(h(x)*4)]));
  }else if(n>.85){
    b.box(x,y-2,1,3,T('#447039'));
    b.box(x,y-3,1+h(x),1,T(['#ffcf33','#fef4cf','#ce97e6','#f87944'][Math.floor(h(x*17)*4)]));
    if(n>.96){
      b.box(x,y-5,1,3,T('#9970ad'));b.box(x-1,y-4,2,2,T('#c68ada'));
      b.dot(x,y-6,T('#f5d5fa'));b.dot(x-1,y-4,T('#edd1ff'));
    }
  }
}
// The same gusts that lift autumn leaves carry a few petals by the river in spring.
export function leaves(g,b,{W,t,s,T,season}){
  const petals=season.kind==='spring', span=W+28;
  const east=1-smooth((t-42)/6), west=smooth((t-90)/4)*smooth((119-t)/5);
  const trees=petals?.52*(1-smooth((t-2)/2)+smooth((t-121)/2)):east+.42*west;
  const count=W*.055*season.amount*trees;
  for(let i=0;i<count;i++){
    const f=(h(i*7)+s*(.31+.11*h(i)))%1, spin=s*7+i, curl=Math.cos(spin);
    const x=(h(i+17)*span+t*70+s*(15+8*h(i))+curl*5)%span-12;
    const y=65+55*f+Math.sin(spin*.67)*5;
    const c=T(petals?'#ffe0ef':west||i%3===0?'#ffbd28':i%3===1?'#f77321':'#d73519');
    g.globalAlpha=smooth(f*8)*smooth((1-f)*8)*clamp(count-i);
    b.box(x,y,1+Math.abs(curl)*(petals?.8:1.7),1,c);
    if(!petals&&curl>.2)b.dot(x+1,y-1,T('#ffdb65'));
  }
  g.globalAlpha=1;
}
