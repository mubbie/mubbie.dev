// ─── The beach behind the GTA 6 essays: the drawing ───
//
// Everything is drawn here, 80 units high. beach.js decides where things go and when.

export const PAL={before:{sky:['#522875','#ab397f','#f4596c','#ff995d','#ffd986'],sea:'#7c2f74',road:'#2a1438',far:'#6d2b6e',dark:'#1c0c2a',palm:'#38173f',body:'#1c0c2a',rim:'#ffd9a0',orb:'#fff0bd'},
after:{sky:['#0c0b2e','#212057','#503179','#a94183'],sea:'#1c1446',road:'#0d0920',far:'#1a1240',dark:'#07040f',palm:'#150c36',body:'#0b0618',rim:'#ff8fc4',orb:'#f4f0ff'}};
export function star(c,x,y,r,rot=0){c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5+rot,q=i%2?r*.45:r;c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}c.closePath()}
export function wash(c,x,y,r,core,edge){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,core);g.addColorStop(1,edge);
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function gradient(c,y0,y1,...colors){
 const g=c.createLinearGradient(0,y0,0,y1);
 colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g
}
export function box(c,ink,x,y,w,h,r=0){
 c.fillStyle=ink;if(!r){c.fillRect(x,y,w,h);return}
 c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}
function line(c,ink,w,...xy){
 c.beginPath();c.strokeStyle=ink;c.lineWidth=w;
 c.moveTo(xy[0],xy[1]);for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);c.stroke()
}
// Small fluted towers, setback crowns and wraparound balcony eyebrows.
function hotel(c,x,y,s,nt,style){
 c.save();c.translate(x,y);c.scale(s,s);
 const body=nt?'#221a49':'#763264',side=nt?'#101330':'#49244f';
 const strip=nt?['#ff78b6','#6ce2e4','#ffbd82'][style]:['#ff9b72','#fa9e7e','#ffb272'][style];
 const shade=nt?'#34205a':'#9c436d';
 const glass=nt?'#120f33':'#512450';
 function wing(x,w,n){
  const y=-n*4.6-2;
  box(c,body,x,y,w,-y);
  box(c,shade,x+w-3,y,3,-y);
  box(c,side,x,y,3.4,-y);
  for(let f=0;f<n;f++){
   const v=y+f*4.6;
   box(c,glass,x+.65,v+1.3,w-1.7,2);
   for(let j=0;j*3.7<w-3.5;j++){
    const lit=(f*13+j*7+style*3+n)%9;
    if(lit<4)box(c,lit<2?'#ffbf85':'#f88279',x+1.65+j*3.7,v+1.5,1.85,1.44);
    else if(nt&&lit===7)box(c,'#70acc6',x+1.6+j*3.7,v+1.4,1.9,1.39);
   }
   box(c,f===0?strip:shade,x-.93,v,w+1.86,f===0?1.02:.69,1);
   if(f<2)box(c,strip,x-.75,v+1.01,w+1.54,.43,.3);
   box(c,strip,x+w-5.2,v,6,.53,1);
  }
 }
 if(style===0){
  wing(-22,20,4);wing(2,15,3);
  box(c,side,-5,-23,11,23);box(c,body,-3,-26,7,24);
  box(c,shade,-1,-29,3,28);box(c,body,-.12,-33,.82,8);
  box(c,strip,-1,-29,1.4,24);box(c,strip,-3,-25,.7,18);box(c,strip,1.84,-25,.7,18);
  for(let j=0;j<3;j++)box(c,strip,-4,-5+j*1.55,9,.61);
  if(!nt)box(c,'#ffc18b',2.9,-26,.9,21);
  if(nt){wash(c,0,-19,13,'#ff40886d','#fb3c8d00');oval(c,'#ffd4be',.25,-33,.62)}
 }else if(style===1){
  wing(-15,15,3);wing(-2,20,5);
  box(c,side,-3,-28,6,28);box(c,body,-1.5,-26,5,26);
  box(c,strip,-2,-28,1,27);box(c,strip,-.32,-27,.62,24);
  for(let j=0;j<4;j++)box(c,strip,1.27,-22+3*j,1.16,1.63);
  if(nt)wash(c,0,-20,12,'#37ddd363','#37ddd300');
 }else{
  wing(-14,19,2);wing(3,10,3);box(c,strip,-12,-13.2,15,.7);
 }
 c.restore()
}
export function waterfront(c,W,H,hz,ox,rx,P){
 const nt=P===PAL.after,oy=nt?32:hz-6.5;
 box(c,gradient(c,0,hz,...P.sky),0,0,W,H);
 wash(c,ox,oy,nt?87:96,nt?'#439dec96':'#ffce74da',nt?'#5166db00':'#ff7d6a00');
 wash(c,ox,oy,nt?27:35,nt?'#94d6ff99':'#ffed93cc',nt?'#69bfff00':'#ffc05500');
 let seed=862;
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 if(nt){
  for(let i=0;i<94;i++){
   const x=W-rnd()*490,y=rnd()*42;
   c.globalAlpha=.2+rnd()*.7;oval(c,'#ffefff',x,y,.22+rnd()*.45)
  }
  c.globalAlpha=1;
 }
 oval(c,nt?gradient(c,oy-7,oy+7,'#fffdf1','#c2eaff'):gradient(c,oy-15,oy+15,'#fff8cb','#fff6b1','#ffda7d'),ox,oy,nt?6.45:13);
 // Thin banks of vapour catch the last light.
 for(let i=0;i<23;i++){
  const x=ox+65-rnd()*355,y=11+rnd()*37,w=8+rnd()*32;
  if(Math.abs(x-ox)<23&&y<oy+1)continue;
  const color=nt?'#dab3fc19':y>32?'#ffe4ad66':'#ffac9552';
  oval(c,color,x,y,w,.13+rnd()*.6,-.018);
  oval(c,color,x-w*.32,y-.51,w*.43,.15+rnd()*.67,-.023);
  oval(c,color,x+w*.6,y+1.56,w*.51,.18,-.015)
 }
 if(!nt){
  box(c,'#ff9c5966',ox-16,oy+3.1,33,.57);
  box(c,'#ff9c5988',ox-16,oy+5,33,.84)
 }
 // Dusk gathers above the disc, behind the stars.
 const twilight=gradient(c,0,26,nt?'#10072755':'#41155377',nt?'#1e144300':'#511a5e00');
 box(c,twilight,0,0,W,26);
 // The distant shore recedes into haze. Leave an opening for the reflection.
 const center=Math.max(226,rx-104);
 for(let i=0;i<2;i++){
  const color=nt?['#524175','#34255a'][i]:['#e37a78','#bd5972'][i];
  for(let x=center+91-i*19;x>-8;x-=3+rnd()*7){
   const height=(2+rnd()**2*18)*(1-Math.min(.91,Math.max(0,x-center)/96));
   const w=4+rnd()*7;
   if(x+w>ox-20)continue;
   box(c,color,x,hz-height,w,height);
   if(height>4){
    box(c,color,x+w*.24,hz-height-1.3,w*.54,2);
    box(c,color,x+w*.38,hz-height-2.7,.64,2);
    box(c,nt?'#eda7cb97':'#ffc08b91',x+w-.6,hz-height,.61,height*.92);
   }
   if(nt)for(let j=0;j<height-2;j+=2.6)if(rnd()<.55)box(c,'#ffc0ab9c',x+2,hz-height+1+j,1.45,.63)
  }
 }
 const sea=gradient(c,hz,68,...(nt?['#73508a','#334075','#232853','#191736']:['#ffad88','#cc6686','#894783','#523364']));
 box(c,sea,0,hz,W,18);
 // A field of small, broken reflections. Keep the distant lights fine at the horizon.
 for(let i=0;i<330;i++){
  const x=W-rnd()*420,y=rnd()*16.8;
  const color=i%3===0?'#ffe9db38':i%3===1?'#281d582e':'#e29ac329';
  box(c,color,x,hz+y,1+rnd()*(4+y*.42),.25+rnd()*.42);
 }
 c.save();c.beginPath();c.rect(0,hz,W,17);c.clip();c.translate(ox,hz);c.scale(1,.64);
 wash(c,0,0,30,nt?'#79dfff99':'#ffcf6bdf',nt?'#8aaaff00':'#ff987100');c.restore();
 for(let i=0;i<65;i++){
  const y=rnd()*16,w=.6+rnd()*(2+y*.44),x=ox+(rnd()-.5)*(11+y*1.25);
  c.globalAlpha=.18+rnd()*.68;
  box(c,nt?'#a4e4ff':'#fff7ac',x-w*.5,hz+y,w,.25+rnd()*.67)
 }
 c.globalAlpha=1;
 for(let i=0;i<3;i++){
  const x=center+[-39,0,29][i];
  hotel(c,x,hz,[.82,.97,.65][i],nt,[1,0,2][i]);
  for(let j=0;j<32;j++){
   const dy=rnd()*13;
   c.globalAlpha=(1-dy/14)*.55;
   box(c,nt?['#69e2ed','#ff64ad','#ffbf8c'][i]:'#68325d',x+(rnd()-.5)*20,hz+dy,1+rnd()*4,.59)
  }
  c.globalAlpha=1;
 }
 box(c,nt?'#160f34':'#612752',0,hz-1,center+45,1.7);
 for(let i=0;i<29;i++){
  const x=center+46-i*4.65;
  if(i%6===1||i%5===1){
   palm(c,x,hz,5+rnd()*5,i,nt?'#191234':'#622658')
  }
  if(i%4){
   oval(c,'#ffd4a3',x,hz-1.35,.68,.58);
   if(nt)wash(c,x,hz-1,4,'#ffa77a73','#ff8e6400')
  }
 }
 for(let i=0;i<8;i++){
  const x=center+45+i*4.6;
  if(x>ox-19)break;
  box(c,nt?'#25204b':'#9e4464',x,hz-1,4.75,1);
  if(i%3===0)box(c,nt?'#221b40':'#984764',x+.56,hz-2.6,.63,2);
  if(i%2===0)oval(c,nt?'#ffe6b0':'#ffc890',x+.76,hz-1.17,.59,.41)
 }
 // Seawall and asphalt.
 box(c,nt?'#81659a':'#f69891',0,67,W,.64);
 box(c,gradient(c,67.64,H,nt?'#382350':'#713353',P.road,P.dark),0,67.64,W,H-67.64);
 box(c,'#170e30',0,69,W,1.1);
 // Light just grazes the lip of the pavement.
 c.save();c.translate(ox,68);c.scale(1,.071);
 wash(c,0,0,43,nt?'#81c9ff7a':'#ffbe798a',nt?'#73c5ff00':'#ffb35c00');c.restore()
}
// On each arching rib the leaflets grow along its normal, then droop toward the tip.
const crown=[
 [-25,7,-17,-11,2.75],[24,8,15,-10,2.94],[-18,15,-15,-1,2.81],
 [14,17,13,-1,2.71],[-22,-3,-13,-15,2.85],[25,-1,14,-14,2.72],
 [-10,-12,-9,-15,2.44],[14,-11,6,-16,2.54],[-7,14,-7,2,2.14],
 [3,-13,-.7,-10,1.69],[5,11,4,2,1.45]
].map(([ex,ey,mx,my,w],i)=>{
 const leaf=new Path2D(),side=Math.sign(ex);
 const point=(t,k)=>{
  const dx=mx+(ex-2*mx)*t,dy=my+(ey-2*my)*t;
  const f=t*(1-t)*2,r=w*Math.sin(Math.PI*t)**.76*k,n=side*r/Math.hypot(dx,dy);
  leaf.lineTo(f*mx+t*t*ex-dy*n+side*r*.63,f*my+t*t*ey+dx*n+r*.18)
 };
 leaf.moveTo(0,0);
 for(let j=1;j<=10;j++)point(j/10,-.34);
 for(let j=9;j>0;j--){
  const t=j/10,d=(i*17+j*13)%5;
  point(t+.029,1+d*.078);point(t-.056,d*.114);point(t-.035,.84);
 }
 leaf.closePath();return leaf
});
export function palm(c,x,y,h,t,col){
 c.save();c.translate(x,y);c.scale(h/50,h/50);
 const tall=h>15,nt=col===PAL.after.palm,tip=h%2===0?-9:8,bend=tip>0?-1.5:.6;
 c.fillStyle=col;c.beginPath();c.moveTo(-2.16,0);c.quadraticCurveTo(bend-1,-27,tip-.87,-50);
 c.lineTo(tip+1,-50);c.quadraticCurveTo(bend+1.55,-27,2.08,0);c.fill();
 if(tall){
  for(let j=0;j<10;j++){
   const v=(j+1)/11,cx=2*bend*v*(1-v)+tip*v*v;
   line(c,nt?'#49204e':'#65254d',.46,cx-.62,-50*v,cx+1,-50*v-.26)
  }
  c.beginPath();c.moveTo(tip+1,-50);c.quadraticCurveTo(bend+1.55,-27,2.08,0);
  c.quadraticCurveTo(bend+.39,-27,tip+.68,-50);c.fillStyle=nt?'#975989':'#ba5870';c.fill();
 }
 c.translate(tip,-50);c.rotate(Math.sin(t*.92+h)*.033+Math.sin(h*4)*.17);
 if(tip<0)c.scale(-1,1);
 oval(c,col,0,.6,2,2.6);
 for(let i=0;i<crown.length;i++){
  c.fillStyle=tall&&i%3===0?(nt?'#241643':'#572152'):col;c.fill(crown[i])
 }
 c.restore()
}
// One full stride. The foot travels with the pavement from landing through push-off.
// Each row gives ankle x, height above the ground, shoe pitch, upper arm and elbow flex.
const gait = [
 [4.4,1.1,-10,-68,91], [1.7,1,0,-54,83], [-1,1,0,-32,80], [-3.7,1.44,11,-9,86],
 [-6.25,2.5,35,15,93], [-7.88,3.04,53,36,101], [-9.52,5.75,68,46,105], [-9.7,7.8,75,45,103],
 [-9,9.15,78,36,99], [-7.25,9.85,73,22,93], [-4.87,9.65,62,3,86], [-2.55,8.6,49,-17,78],
 [-.35,7.4,39,-37,77], [2.15,5.98,24,-56,83], [4.9,4.1,5,-75,94], [5.85,2.31,-9,-78,96]
];
function pose(f,j,keys=gait){
 const i=Math.floor(f),t=f-i,a=keys[(i+15)%16][j],b=keys[i%16][j],c=keys[(i+1)%16][j],d=keys[(i+2)%16][j];
 return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
}
const paths=new Map();
function shape(c,ink,svg){
 let path=paths.get(svg);
 if(!path){path=new Path2D(svg);paths.set(svg,path)}
 c.fillStyle=ink;c.fill(path);
}
export function oval(c,ink,x,y,rx,ry=rx,rot=0){
 c.fillStyle=ink;c.beginPath();c.ellipse(x,y,rx,ry,rot,0,Math.PI*2);c.fill();
}
export function runner(c,x,y,h,p,col){
 const u=h/26,f=p*8/Math.PI%16,rad=Math.PI/180,nt=col===PAL.after.body;
 const edge=nt?'#ffc2d9':'#ffce85',skin=nt?'#55283c':'#62293a',shade=nt?'#221530':'#391937';
 const lift=13.15-.89*Math.cos((f-1.84)*Math.PI/4),lean=1.65+.22*Math.cos(p*2);
 c.save();c.translate(x,y);c.scale(u,u);
 oval(c,'#10082770',-1,.22,9-(lift-12)*1.6,.72);
 c.translate(0,-lift);
 function leg(q,front){
  const ax=pose(q,0),ay=lift-pose(q,1),pitch=pose(q,2)*rad;
  // Two equal-length bones meet at the forward intersection of the joint circles.
  const k=Math.sqrt(Math.max(0,43.56/(ax*ax+ay*ay)-.25)),kx=ax*.5+ay*k,ky=ay*.5-ax*k;
  c.save();c.translate(kx,ky);c.rotate(-Math.atan2(ax-kx,ay-ky));
  shape(c,front?skin:shade,'M-.96 0Q-.99 -1 .02 -1Q1.08 -.94 .96 .3L.52 6.8L-.55 6.8C-.48 4.1 -1.54 2.85 -.96 0');
  if(front)shape(c,'#b25349','M.96 .13L.53 6L.4 2.35Z');
  c.restore();
  c.save();c.rotate(-Math.atan2(kx,ky));
  shape(c,front?skin:shade,'M-1.61 1L1.66 .5C1.86 3.27 1.27 4.25 1.03 6.6Q.9 7.74 -.37 7.54Q-1.03 7.34 -1.05 6.39Z');
  shape(c,front?col:'#251733','M-1.88 -.24Q-1.4 -1.9 1.68 -.87L2.11 4L-1.54 4.24Q-2 2.39 -1.88 -1');
  if(front)shape(c,'#825076','M-.96 -.2L-.54 4.14L-.95 4.2Z');
  c.restore();
  c.save();c.translate(ax,ay);c.rotate(pitch);
  shape(c,col,'M-.82 -.72L.63 -.65Q1.24 -.21 2.4 .06Q3.14 .25 2.85 .77Q1.27 1.05 -.96 .86Z');
  shape(c,front?'#fff0ca':'#d29ca3','M-.97 .54Q1.92 .83 2.87 .41Q3.12 1.23 -.93 1Z');
  c.restore();
 }
 function arm(q,front){
  const a=pose(q,3)*rad,b=pose(q,4)*rad;
  c.save();c.translate(lean+.42*Math.sin(a),-7.35);c.rotate(-a);
  const ink=front?skin:shade;
  shape(c,ink,'M-1.13 .04C-1.16 -1.77 1.57 -1.46 1.09 .69L.71 4.33Q0 5.13 -.74 4.38Z');
  if(front)shape(c,'#a9514b','M-1.13 -.2Q-.62 -1.71 .72 -.87Q-.79 -.99 -1 1.05Z');
  c.translate(0,4.16);c.rotate(-b);
  shape(c,ink,'M-.73 -.19Q.01 -1.11 .74 -.18Q.98 .47 .51 3.39L.77 4Q.73 4.61 .23 4.7L-.54 4.53Q-.9 4.31 -.55 3.44Z');
  if(front)shape(c,edge,'M.52 3L.86 3.76L.61 4.42L.51 3.81L.31 3.48Z');
  c.restore();
 }
 arm(f+8,false);leg(f+8,false);
 // Neck, profile and close cropped hair.
 c.save();c.translate(lean,-7.24);
 shape(c,skin,'M-.63 .1L-.18 -2.96Q-.84 -5.95 1.76 -5.82Q3.66 -5.75 3.45 -3.6L3.97 -2.82L3.53 -2.68L3.41 -1.71Q3.28 -1.27 2.18 -1.47L1.91 .31Z');
 shape(c,col,'M-.31 -2.61Q-1.15 -3.93 -.68 -5.12Q-.32 -6.49 .89 -6.35Q1.49 -6.69 2.06 -6.36Q3.31 -6.58 3.57 -5.62L3.48 -4.65L2.35 -4.61L2.05 -3.57L1.56 -3.94Q.87 -3.88 1.14 -3.06Z');
 shape(c,edge,'M3.43 -4.61L3.64 -3.64L4 -2.83L3.48 -2.68L3.56 -3.02L3.19 -3.55Z');
 c.restore();
 shape(c,col,'M-1.96 -.26Q-1.42 -1.74 -.84 -3.59C-.5 -5.55 -.63 -8.1 1.46 -8.62L3.49 -7.63C4.42 -5.51 2.4 -4.69 1.61 -.48L1.26 .81L-1.95 1Z');
 shape(c,nt?'#c478b1':'#de805b','M3.4 -7.81Q4.44 -6.62 2.47 -3.84L3.28 -6.25Z');
 leg(f,true);arm(f,true);
 c.restore();
}
// A strawberry-and-cream van. The cab and sign ride on springs, the wheels stay planted.
export function truck(c,x,y,t,P,nt,tilt=0){
 c.save();c.translate(x,y);
 const ink=P.dark,cream=nt?'#f6dff0':'#fff1d5',pink=nt?'#e04982':'#ed4875';
 oval(c,'#0d0926ad',0,.57,21,1.36);
 c.save();c.scale(1,.29);wash(c,1,-3,22,'#fb3e8680','#ff499700');c.restore();
 const beam=c.createLinearGradient(17,0,56,0);
 beam.addColorStop(0,'#fff4bcba');beam.addColorStop(1,'#ffd78200');
 shape(c,beam,'M18 -8L56 -13L56 1.3L18 -5Z');
 c.save();c.translate(0,-4+Math.sin(t*12)*.25);c.rotate(tilt);c.translate(0,4);
 shape(c,ink,'M-19 -18L9 -18L18 -10Q21 -9 21 -6L21 -2.8L-19 -2.8Z');
 shape(c,cream,'M-20 -4L-20 -17Q-20 -21  -16 -21L5 -21Q8 -21 8 -18L8 -17L12 -17Q14 -17 15 -15L18 -10L19.5 -9.4Q21 -8.55 21 -6L21 -4Z');
 box(c,'#fffbe7',-18,-20.75,24.5,.79,.35);
 shape(c,pink,'M-20 -9L7 -9Q15 -9 21 -6L21 -3.5L-20 -3.5Z');
 box(c,'#a02d62',-20,-5.05,41,1.46);
 box(c,'#ffb2ac',-20,-8.85,28,.65);
 box(c,'#c46988',6,-18,.54,12);
 // Windscreen and serving hatch
 const glass=gradient(c,-16,-10,nt?'#352e62':'#593764','#281633');
 shape(c,glass,'M8 -15.36L12.77 -15.36L15.87 -10.15L8 -10.15Z');
 shape(c,'#85ccd3','M13.64 -15.35L14.3 -15.35L17.47 -10.15L16.66 -10.15Z');
 shape(c,'#ffb4c284','M11 -15.35L12.74 -15.35L9.56 -10.16L8 -10.16Z');
 box(c,ink,8.22,-9.2,1.96,.59,.27);
 box(c,glass,-16.1,-17.49,18,7.89,.57);
 box(c,'#ffc4ad',-10.25,-16,.68,6.5);
 for(let i=0;i<3;i++)box(c,['#f3b786','#fff0d8','#ef739d'][i],-7.7+2.42*i,-11.94,1.75,2.45,.8);
 box(c,'#fff8ee',-17,-10.32,20,1.08,.5);
 for(let i=0;i<7;i++){
  const left=-17.45+i*2.96;
  box(c,i%2?'#fffaf3':pink,left,-18.39,3.02,3.72,[.28,.28,1.28,1.28]);
  box(c,i%2?'#fff2dd':'#ff8a99',left,-18.38,3.02,1.03)
 }
 box(c,'#ffd87c',-20.5,-7.3,1.17,2.1,.4);
 box(c,cream,18,-4.9,3.69,1.56,.57);
 box(c,cream,-20.7,-4.9,3.66,1.56,.57);
 box(c,'#fffdeb',19,-8,2.46,2,.69);
 wash(c,20,-7,5,'#ffe979bb','#ffbd5400');
 // Roof sign
 c.save();c.translate(-8.75,-20.6);c.rotate(Math.sin(t*7)*.054-.06);
 shape(c,'#ab5936','M-3.84 -7L3.85 -7L0 1Z');
 shape(c,'#ffbb60','M-3.5 -6.74L3.7 -6.74L.34 .38Z');
 line(c,'#c37442',.54,-1.82,-3.34,1.6,-6.4);line(c,'#c37442',.54,-1.79,-6.2,1.6,-3.21);
 oval(c,'#ba396e',0,-7.47,4.69,3.35);
 oval(c,'#ff8ea8',.24,-8.2,4.6,3.17);
 shape(c,'#fff7df','M-3.38 -9.78Q-4 -13.45 -.48 -14.54Q3.61 -14.2 3.56 -10.24Q2.78 -9.31 1.45 -9.76Q.53 -8.34 -.56 -9.43Q-1.36 -8.22 -2 -9.38Z');
 oval(c,'#d52450',.55,-14.7,1.28);oval(c,'#ffb8af',1,-15,.38);
 c.restore();c.restore();
 for(const w of [-12.22,12.31]){
  oval(c,ink,w,-3.59,4.26,4.41);oval(c,'#372a4b',w,-3.3,3.33);
  oval(c,'#fee0bd',w,-3.3,1.88);oval(c,'#a76983',w,-3.3,.98);
  oval(c,'#fff',w+Math.cos(t*18)*1.48,-3.3+Math.sin(t*18)*1.48,.4)
 }
 c.restore()
}
function burger(c,x,y,a){
 c.save();c.translate(x,y);c.rotate(a);
 shape(c,'#be5d29','M-7 3L7 3Q7 7 4 7L-4 7Q-7 7 -7 3Z');
 box(c,'#f6a246',-6.88,3.41,13.76,2.46,1.2);
 box(c,'#492037',-7.51,1.2,15,3.15,1.39);
 shape(c,'#ffd23e','M-7.3 .8H7.3V2H4L1.26 3.77L-.4 2H-7.3Z');
 box(c,'#e2363a',-7.21,-.67,14.38,2.05,.8);
 shape(c,'#77c94a','M-7.94 -.4Q-7.4 -2 -5 -1L6.6 -1Q8.5 -.8 7.82 .49Q7.34 1.31 5.1 .49Q3.71 -.31 2.41 .53Q.73 1.29 -1 .51Q-3 -.31 -4.1 .68Q-7.8 1.44 -7.94 -.4Z');
 shape(c,gradient(c,-6,0,'#ffd97b','#ef9334','#c46428'),'M-7.25 -.9C-7.25 -8.16 7.25 -8.16 7.25 -.9Q7 .26 -7 -.16Z');
 for(const [i,j,r] of [[-3.8,-3.3,-.5],[-2,-4.8,-.2],[.3,-3,.25],[2.5,-4.55,.5],[4.4,-2.72,.22]])oval(c,'#fff2b6',i,j,.73,.35,r);
 c.restore()
}
export function heli(c,x,y,t,P,a,nt,sw=-.16,lean=0){
 c.save();c.globalAlpha=a;c.translate(x,y);
 const bx=6-13*Math.sin(sw),by=4.4+13*Math.cos(sw);
 line(c,'#fff8e1',.78,6,4,bx,by);
 wash(c,bx,by+4,12,'#ffc86c7d','#ffd26900');burger(c,bx,by+4.55,sw*.77);
 c.rotate(lean);
 const ink=nt?'#f2a6c1':'#401738',trim=nt?'#ff669c':'#e84270';
 c.lineCap=c.lineJoin='round';
 line(c,ink,1,-2,3,-1,6,6,6,5,3);line(c,ink,.86,-4,6,8.55,6,9.67,5.32);
 shape(c,trim,'M-3 -2L-16 -3.6L-18 -7L-19.66 -7L-18.14 -1.85L-4 1.49Z');
 line(c,ink,.87,-17.7,-3,-5,-.12);
 const r=t*24;
 line(c,ink,.8,-17.15-2.74*Math.cos(r),-3.35-2.74*Math.sin(r),-17.15+2.74*Math.cos(r),-3.35+2.74*Math.sin(r));
 oval(c,'#fff6ca',-17.15,-3.35,.8);
 line(c,ink,1.26,.4,-4,.4,-6.78);
 const length=11.35+3.1*Math.cos(t*25);
 oval(c,nt?'#ffccdb47':'#40173836',.4,-6.67,15.65,1.17);
 line(c,ink,.93,.4-length,-6.7,.4+length,-6.7);
 shape(c,trim,'M-6 -1Q-5 -5.45 -2 -5.45H3.6Q9.78 -5.24 10.91 .6Q11.12 4.52 5.78 4.59H.8Q-5.25 4.73 -6 -1Z');
 shape(c,'#ffe5c4','M-5.9 -1.21Q-1.31 1.51 10.88 1.05Q10.52 3.69 6.36 3.96Q-4.67 4.45 -5.9 -1.21Z');
 shape(c,gradient(c,-5,1,'#77d6dc','#46396c','#211734'),'M3.15 -4.72Q8.37 -4.53 9.87 .27L4.69 .27Q3.15 .23 3.15 -1.26Z');
 box(c,'#31244e',-2.03,-4.15,4.09,4.27,1);
 line(c,'#fff1dc',.61,4.44,-4.13,6.1,-3.69,7.38,-2.67);
 oval(c,'#fff9d9',9.45,2.03,.98,.61);c.restore()
}
