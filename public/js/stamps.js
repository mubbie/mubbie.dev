// Postage stamps for /places: one drawn per place, a plain one for any other, and postmarks for visits.
(()=>{
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const path=d=>'<path d="'+d+'"/>'
const at=(x,y,s,art)=>'<g transform="translate('+x+' '+y+') scale('+s+')">'+art+'</g>'
const pine=path('M0 0l-10 25h5l-10 17h6l-11 19h40L9 42h6L5 25h5Z')
const sea=path('M0 112H200v40H0Z')+'<g fill="var(--paper)">'+repeat(5,i=>path('M'+(i%2*29)+' '+(117+i*7)+'h48l-16 2h-32Zm72 0h97l-30 2H72Z'))+'</g>'
const hills=path('M0 93 44 48 64 67 110 18 158 69 177 52 200 79V116H0Z')+'<path fill="var(--paper)" d="M80 54 110 22 136 52 114 41 106 51 100 40Z"/>'
const palm=path('M0 100Q0 45 29 15Q5 27-8 53Q-5 24 19 14Q-6 11-21 22Q-2-4 25 7Q11-10-4-11Q22-17 31 6Q49-17 72-6Q50-6 38 11Q68 6 76 33Q55 17 37 17Q57 32 44 58Q43 32 31 19Q10 51 11 100Z')
const windows=repeat(6,i=>'<path fill="var(--paper)" d="M'+(i%3*12+6)+' '+(Math.floor(i/3)*23+10)+'v14h6v-14Z"/>')
const house=path('M0 0H42V70H0Z')+windows
const forest=repeat(7,i=>at(i*34,69+i%3*10,1.5,pine))
const boat=path('M80 105h75l-10 8H89ZM118 35v65H85Zm5 15v50h27Z')
const r_cypress=path('M0 0Q-9-16-6-36Q-4-54 0-62Q4-54 6-36Q9-16 0 0Z')
const r_colosseum=(()=>{
 const f=n=>n.toFixed(1),g=x=>118+40*(x/200)*(1-x/200),y=(x,h)=>g(x)-h-h*.22*4*((x-20)/170)*(1-(x-20)/170),pt=(x,h)=>f(x)+' '+f(y(x,h))
 const xs=(a,b)=>Array.from({length:Math.round((b-a)/4)+1},(_,i)=>a+i*4)
 const broken=[[46,47],[50,55],[55,52],[60,63],[64,60],[70,71],[74,68],[79,80]]
 const wall=path('M'+['20 '+f(g(20)),...xs(20,44).map(x=>pt(x,47)),...broken.map(([x,h])=>pt(x,h)),...xs(80,180).map(x=>pt(x,80)),pt(182,80),pt(189,20),pt(190,0),...xs(20,188).reverse().map(x=>pt(x,0))].join('L')+'Z')
 const inner='<g opacity=".45">'+path('M'+[pt(24,40),pt(28,58),pt(40,62),pt(52,66),pt(64,70),pt(70,40)].join('L')+'Z')+'</g>'
 const line=(a,b,h)=>'M'+xs(a,b).map(x=>pt(x,h)).join('L')
 const arch=(x,bottom,h,w)=>'M'+f(x-w/2)+' '+f(bottom)+'V'+f(bottom-h+w/2)+'A'+f(w/2)+' '+f(w/2)+' 0 0 1 '+f(x+w/2)+' '+f(bottom-h+w/2)+'V'+f(bottom)+'Z'
 let holes=''
 for(let k=0;k<8;k++){
  const x=30+20*k,w=10.5*(.5+.5*Math.sin(Math.PI*(x-20)/160))
  for(let j=0;j<3;j++){if(!(j===2&&x<62))holes+=arch(x,y(x,22*j+(j?3:0)),j?15:18,w)}
  if(x>80)holes+='M'+f(x-w*.2)+' '+f(y(x,76))+'h'+f(w*.4)+'v5h-'+f(w*.4)+'Z'
 }
 return inner+wall+'<path fill="var(--paper)" d="'+holes+'"/><path fill="none" stroke="var(--paper)" stroke-width="2" d="'+line(20,188,22)+line(20,188,44)+line(68,182,66)+'"/>'+path('M0 150V118Q100 138 200 118V150Z')+'<path fill="none" stroke="var(--paper)" stroke-width="2.5" d="M0 121Q100 141 200 121"/>'+at(9,g(9)+3,1,r_cypress)+at(19,g(19)+3,.74,r_cypress)+at(194,g(194)+3,.86,r_cypress)
})()
const art=[
 distant(hills)+sea+at(14,12,1.85,pine)+at(50,58,1,pine)+at(72,39,.65,boat),
 sea+boat+at(9,21,1,palm)+path('M0 108Q55 102 90 150H0Z'),
 sea+path('M0 107V68L10 51 20 68V54H30V66H50V37L67 5 84 37V109H90V84H200V113H0Z')+'<circle cx="67" cy="56" r="13" fill="var(--paper)"/><path d="M67 45v11l8 4" fill="none" stroke="currentColor" stroke-width="3"/>',
 r_colosseum,
 sea+at(122,35,1,palm),
 repeat(5,i=>at(i*42,53+i%2*20,1.5,house))+path('M0 140H200V150H0Z'),
 path('M0 128Q100 112 200 128V150H0ZM36 127V70L49 40 62 70V127ZM71 128V50L86 1 90 52H100V87H109V128ZM124 128Q170 73 146 23Q183 63 180 128Z'),
 path('M75 150V53H126V150ZM38 150V90H160V150Z')+repeat(3,i=>at(100,25+i*35,.6+i*.3,path('M0-23Q8 4 75 0L46 14H-46L-75 0Q-8 4 0-23Z'))),
 path('M0 96H200V150H0Z')+repeat(3,i=>at(i*68,38+i%2*14,1.6,house))+'<path stroke="var(--paper)" stroke-width="4" d="M0 78H200M0 90H200"/>',
 distant(hills)+sea+at(0,55,.63,forest),
 path('M0 150V90H49L90 0 131 90H200V150Z')+'<path fill="var(--paper)" d="M58 150 90 65 122 150Z"/>'+at(140,36,1,house)+path('M38 112H146V124H38Z'),
 distant(hills)+distant(sea)+path('M0 150Q190 90 60 80L200 64V150Z')+'<path fill="none" stroke="var(--paper)" stroke-width="4" stroke-dasharray="10 5" d="M90 150Q190 104 128 85Q113 78 200 76"/>',
 at(0,35,.8,forest)+at(66,70,1.5,house)+path('M47 72 98 24 149 72Z'),
 path('M0 150V64H40V37H160V64H200V150Z')+'<g fill="var(--paper)">'+path('M10 79H190V88H10ZM74 150V112Q100 90 126 112V150Z')+'</g>',
 sea+repeat(3,i=>at(9+i*61,62,1,house+path('M-6 0 21-30 48 0Z'))),
 path('M0 150V117H65L88 49H112L135 117H200V150Z')+repeat(4,i=>'<g transform="translate(100 52) rotate('+(i*90+34)+')">'+path('M0 0H4V22H16V63H0Z')+'</g>')
]
function distant(artwork){return '<g opacity=".4">'+artwork+'</g>'}
const ids='vancouver bahamas london italy hawaii puerto-rico dubai china new-orleans bellingham europe pch leavenworth winthrop poulsbo lynden theme-towns'.split(' ')
const cut=d=>'<path fill="var(--paper)" d="'+d+'"/>'
const r_snow=d=>'<path fill="#fffdf3" d="'+d+'"/>'
const r_tint=(color,d)=>'<path fill="'+color+'" d="'+d+'"/>'
const r_lionsgate=path('M106 112Q108 100 114 99Q116 95 121 96Q125 92 130 95Q135 93 139 97Q145 99 148 106V112ZM145 112V58H150V112ZM185 112V58H190V112ZM112 97H200V101H112Z')+'<path fill="none" stroke="currentColor" stroke-width="2" d="M114 98Q136 86 147.5 59Q167 131 187.5 59Q193 74 202 80"/><path fill="none" stroke="currentColor" stroke-width="1.2" d="'+repeat(8,i=>{const x=151+i*4.5;return 'M'+x+' 98V'+(95-36*((x-167.5)/20)**2).toFixed(1)})+'"/>'
art[0]=distant(path('M0 98L22 72 34 80 58 46 74 62 92 44 112 64 128 54 150 30 170 56 186 46 200 58V112H0Z'))+r_snow('M48 60L58 46 68 58 62 56 58 61 54 56ZM86 51L92 44 100 53 95 51 91 56ZM140 43L150 30 162 45 156 42 151 49 146 43ZM180 52L186 46 192 52 188 51 185 54Z')+path('M0 112V86H8V76H18V92H24V64L32 58 40 64V80H48V70H58V52H64V46H70V52H76V74L86 68V60H92L98 54V84H104V112Z')+cut('M27 68h2.5v40H27ZM34 68h2.5v40H34ZM60.5 56h2.5v52h-2.5ZM68 56h2.5v52H68ZM89 64h2.5v44H89Z')+r_lionsgate+sea
art[4]=distant(path('M0 102Q40 90 68 66L88 48H100L106 53 112 48H124Q150 70 200 92V112H0Z'))+path('M0 150V96Q4 74 30 68Q56 64 70 80Q76 88 72 96Q66 86 56 86Q44 88 44 100Q46 112 60 114Q78 116 96 112Q108 118 116 124V150Z')+r_snow('M10 80Q28 64 52 66Q68 70 72 86Q62 72 48 72Q28 72 10 84Z')+cut('M8 104Q16 92 30 90M14 118Q24 108 34 108')+sea+r_snow('M104 150Q126 112 200 105V150Z')+at(128,38,.8,palm)+'<g transform="translate(176 120) rotate(8)"><path fill="#fffdf3" stroke="currentColor" stroke-width="2" d="M0 0Q-7-18 0-46Q7-18 0 0Z"/><path fill="#ce3419" d="M-1.3-38h2.6v34h-2.6Z"/></g>'
art[5]=sea+path('M0 150V124L76 97V88H69V80H75V45H68V38H74Q76 22 94 18L98 5 103 18Q121 21 123 38H130V45H124V80H130V88H122L138 111H200V150Z')+cut('M95 52H103V70H95ZM72 40H126V43H72ZM75 81H124V84H75ZM82 47H86V78H82Z')
art[6]=distant(path('M0 112V84H10V70H20V88H30V62H38V56H44V80H58V68H66V112ZM106 112V76H114V66H122V80H134V60H142V112ZM186 112V90H194V80H200V112Z'))+sea+path('M48 112V76H58V70H62V112ZM66 112V84L71 74 76 84V112ZM104 112V82H112L116 76V112ZM116 112V70L122 60 128 70V112ZM76 112V98H79V80H82V62H84.5V44H86.5V26H88L89 2 90 26 91 34V52H93V70H96V88H99V104H102V112Z')+path('M149 112L151 24H153L154 13 155 24Q180 42 186 74Q188 96 179 112Z')+cut('M156 32Q176 48 180 74Q182 94 175 108H165Q169 70 156 32Z')+'<path fill="none" stroke="currentColor" stroke-width="1.5" d="M158 44L178 62M162 60L180 78M164 76L181 92M165 92L178 106"/>'+path('M166 38h22v3.5h-22ZM140 115Q162 108 196 113V118H140Z')+path('M16 125H58L53 133Q36 137 22 133ZM37 125V100H39V125Z')+'<path fill="#fffdf3" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" d="M19 118L58 86Q54 110 46 123Z"/>'
const tower=path('M0 0V-36H8V-30H16V-36H24V-30H32V-36H40V0Z')+cut('M6-23H12V-12H6ZM17-23H23V-12H17ZM28-23H34V-12H28Z')
const r_wall=(d,w)=>'<g fill="none"><path stroke="currentColor" stroke-width="'+(w+2.4)+'" d="'+d+'"/><path stroke="#fffdf3" stroke-width="'+w+'" d="'+d+'"/><path transform="translate(0 -'+(w/2+2.6)+')" stroke="#fffdf3" stroke-width="3" stroke-dasharray="2.6 2.6" d="'+d+'"/></g>'
const r_watch='<path fill="#fffdf3" stroke="currentColor" stroke-width="1.2" d="M-8 2V-21H-5V-18H-1.5V-21H1.5V-18H5V-21H8V2Z"/>'+path('M-2.5-5V-10Q0-13 2.5-10V-5Z')
art[7]='<g opacity=".2">'+path('M0 84L16 66 28 74 46 46 60 60 76 40 92 58 108 50 126 70 146 44 160 56 178 38 200 54V112H0Z')+'</g>'+'<g opacity=".8">'+r_snow('M0 78Q40 70 80 78T160 76T200 74V88Q160 82 120 88T40 86T0 90Z')+'</g>'+'<g opacity=".45">'+path('M0 100L20 84 36 92 60 70 84 88 104 76 124 92 150 74 172 86 200 72V120H0Z')+'</g>'+'<g opacity=".8">'+r_snow('M0 98Q50 90 100 98T200 94V104Q150 98 100 104T0 106Z')+'</g>'+path('M0 150V114Q18 102 34 104Q56 90 72 92Q90 98 104 94Q126 72 150 63Q170 60 186 74Q194 80 200 82V150Z')+r_wall('M-4 128Q16 112 34 110Q54 98 72 99',7)+r_wall('M72 99Q90 104 104 100Q128 78 150 70Q170 66 186 80L204 90',5)+at(34,110,.75,r_watch)+at(150,71,1,r_watch)
const rail=path('M0 0H200V5H0ZM0 24H200V32H0Z')+repeat(12,i=>at(i*17,2,1,'<path stroke="currentColor" stroke-width="3" fill="none" d="M0 0V24M8 0Q-4 12 8 23Q21 12 8 0Z"/>'))
art[8]=distant(path('M104 40H186V128H104Z'))+path('M100 34H190V40H100ZM104 28H186V34H104ZM136 28L145 21 154 28ZM112 46h12v28h-12ZM139 46h12v28h-12ZM166 46h12v28h-12ZM112 92Q118 84 124 92V128H112ZM139 92Q145 84 151 92V128H139ZM166 92Q172 84 178 92V128H166Z')+cut('M117.5 48h1v26h-1ZM144.5 48h1v26h-1ZM171.5 48h1v26h-1ZM117.5 94h1v34h-1ZM144.5 94h1v34h-1ZM171.5 94h1v34h-1Z')+path('M97 74H193V79H97ZM99 58H191V61H99ZM99 71H191V74H99ZM99 79h2.5v49H99ZM143.8 79h2.5v49h-2.5ZM188.5 79h2.5v49h-2.5ZM126 99h6l-3-4ZM128.2 92h1.6v3h-1.6Z')+r_tint('#ffdf63','M126.5 100h5l-1 7h-3Z')+'<g fill="none" stroke="currentColor" stroke-width="1.4">'+repeat(15,i=>'<circle cx="'+(102+i*6)+'" cy="66" r="2.5"/>')+'<path stroke-width="1.8" d="M101.5 92Q101.5 80 113 80M143.8 92Q143.8 80 132 80M146.3 92Q146.3 80 158 80M188.5 92Q188.5 80 177 80M0 60H99M62 81L44 60"/></g>'+path('M10 122V96Q10 91 15 91H87Q92 91 92 96V122ZM14 91Q16 85 22 85H80Q86 85 88 91ZM26 85V81H76V85Z')+cut('M15 96h9v12h-9ZM28 96h9v12h-9ZM41 96h9v12h-9ZM54 96h9v12h-9ZM67 96h9v12h-9ZM80 96h7v12h-7ZM10 113H92V115H10Z')+'<circle cx="30" cy="125" r="4.5"/><circle cx="72" cy="125" r="4.5"/>'+path('M0 128H200V150H0Z')+cut('M0 133H200V135H0Z')
const r_yacht=path('M-13 0H13L9 4H-9ZM-.7-1V-27H.7V-1Z')+'<path fill="#fffdf3" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" d="M-1.6-2V-25L-12-2ZM1.6-2V-21L10-2Z"/>'
art[9]=distant(path('M0 100L30 86 54 72Q76 50 96 36Q104 30 112 30Q122 30 134 40Q160 62 200 84V108H0Z'))+r_snow('M76 56Q88 42 100 33Q106 30 112 30Q122 30 132 38Q146 50 158 62L148 58 141 65 133 56 124 66 116 56 107 65 99 56 90 63 85 56Z')+path('M0 105Q20 100 44 103Q70 100 96 104Q130 101 160 104Q182 102 200 104V112H0Z')+sea+cut('M0 111.5H200V113H0Z')+at(158,114,1,r_yacht)+path('M0 150V120Q30 114 58 122Q82 130 98 150Z')+at(14,60,.92,pine)+at(38,80,.64,pine)+at(57,92,.46,pine)
art[12]+=cut('M74 68L98 44 122 68ZM74 111H122V116H74Z')+path('M96 40H100V70H96Z')
art[13]+='<text x="100" y="69" text-anchor="middle" font-size="24" font-family="serif" font-weight="bold" fill="var(--paper)">SALOON</text>'
art[14]+=at(78,68,.67,boat)
art[15]+=cut('M94 117V99Q100 91 106 99V117Z')
art.push(at(0,39,.72,art[15])+at(111,62,1.3,house+path('M-7 0 21-29 49 0Z'))+at(184,48,1.7,pine))
ids.push('kenya','tanzania','ethiopia','mauritius','south-africa','ghana')
const acacia=path('M42 100L46 66 17 43 48 59 54 39 55 62 82 43 54 70 55 100ZM0 45Q3 30 25 31Q37 14 59 24Q88 20 99 42Q78 51 56 44Q30 53 0 45Z')
const cross=path('M-17-51H17V-17H51V17H17V51H-17V17H-51V-17H-17Z')
const weave=repeat(10,i=>at(i*20,0,1,'<rect width="20" height="14" fill="'+['#137a38','#b9460b'][i%2]+'"/><path fill="#ffcd51" d="M0 7L10 0 20 7 10 14Z"/>'))
const r_elephant=path('M40-20Q36-30 22-30Q14-32 8-29Q3-27 3-21Q2-12 1-7Q0-2 4 0H6Q4-4 5-8Q6-13 8-15V0H15V-8H30V0H37V-10Q40-14 40-20Z')+cut('M12-27Q20-27 20-20Q19-15 14-14Q17-20 12-27Z')+'<path fill="#fffdf3" d="M7-15Q6-10 2-10Q5-12 5-16Z"/><path fill="none" stroke="currentColor" stroke-width="1.2" d="M39.5-19Q43-14 42-8"/>'
art.push(
 at(2,37,.9,acacia)+path('M0 118Q54 110 200 124V150H0ZM99 121L103 85Q103 75 133 77L147 29 143 20 151 25 153 16 156 25 160 17 161 27 173 35 169 40 156 36 146 84 151 122H145L135 93 133 121H128L129 93 113 90 107 121Z')+cut('M111 80h7v6h-7ZM125 81h6v6h-6ZM138 74h5v7h-5Z'),
 distant(path('M0 104L30 92 48 84 54 72 58 76 62 66 66 72 70 68 76 72Q88 58 98 50Q106 45 114 45H140Q152 46 162 54Q178 66 200 78V112H0Z'))+r_snow('M100 49Q106 45 114 45H140Q150 46 158 52L152 57 146 53 140 59 134 53 126 59 120 53 112 58 106 53Z')+'<g opacity=".9">'+r_snow('M22 96Q40 88 60 92Q80 84 104 90Q128 82 150 88Q172 84 196 90V95Q170 91 148 95Q126 90 104 96Q80 92 60 98Q40 94 22 100Z')+'</g>'+path('M0 150V110Q60 104 120 108Q160 106 200 110V150Z')+repeat(9,i=>at(6+i*22,110-(i%3),1,path('M0 0L2-5 3 0 5-6 6 0 8-4 9 0Z')))+at(146,44,.6,acacia)+at(30,112,1.15,r_elephant)+at(84,111,.66,r_elephant),
 '<g transform="translate(100 75) rotate(-14)"><rect x="-65" y="-65" width="130" height="130" fill="currentColor"/><g fill="var(--paper)">'+cross+'</g>'+at(0,0,.79,cross)+'<g fill="var(--paper)">'+at(0,0,.63,cross)+'</g>'+at(0,0,.37,cross)+'</g>',
 '<rect y="96" width="200" height="54" fill="#48cfcc"/>'+path('M0 104L43 86 62 65 70 42 84 36 95 42 109 38 119 44 125 71 146 90 200 105Z')+cut('M63 79L79 45 73 72ZM15 116H129L70 120ZM63 132H180L105 136Z')+at(156,62,.9,palm),
 distant(path('M0 112V90L12 80 24 60 30 64 38 62 46 66 52 54H134L138 60 144 74 152 88Q160 80 164 66Q170 50 176 48Q182 50 186 62Q190 74 200 80V112Z'))+path('M10 88L24 60 30 64 38 62 46 66 52 54H134L138 60 144 76 147 84Q128 90 110 86Q88 92 68 87Q46 93 26 89ZM157 86Q162 66 170 53Q176 46 182 52Q189 64 195 82Q185 79 177 84Q168 80 157 86Z')+r_snow('M88 54Q94 47 104 49Q112 44 122 48Q132 46 136 54L138 59Q134 62 133 72Q129 63 124 67Q119 60 113 70Q108 61 102 66Q97 59 92 63Q89 58 86 60Z')+sea+cut('M0 111.5H200V113H0Z')+'<path fill="none" stroke="var(--paper)" stroke-width="1.2" d="M131 58L154 104"/>'+r_tint('#ffbf18','M139 77h7v6h-7Z')+'<path fill="none" stroke="currentColor" stroke-width="1" d="M139 77h7v6h-7ZM142.5 77v-3"/>'+at(60,124,.9,r_yacht),
 weave+at(0,136,1,weave)+path('M100 17L107 34 126 35 111 46 116 63 100 53 84 63 89 46 74 35 93 34ZM35 65H165V76H157V123H172V129H28V123H43V76H35ZM72 123H128V83H72Z')+cut('M48 71H152V75H48Z')
)
function generic(id,place){
 const name=String(place.name||id).trim()
 const initials=name.split(/\s+/).slice(0,3).map(w=>Array.from(w)[0]).join('')
 const code=Array.from(String(place.code||initials).toUpperCase()).slice(0,4).join('')
 const escape=t=>t.replaceAll('&','&amp;').replaceAll('<','&lt;')
 return '<g text-anchor="middle" font-family="IBM Plex Sans, sans-serif" font-weight="600"><text x="100" y="91" font-size="'+(code.length>3?58:72)+'">'+escape(code)+'</text><rect x="8" y="103" width="184" height="39"/><text x="100" y="131" font-size="25" fill="var(--paper)" '+(name.length>10?'textLength="165" lengthAdjust="spacingAndGlyphs"':'')+'>'+escape(name)+'</text></g>'
}
ids.push('japan','australia','thailand')
const snow=d=>'<path fill="#fffdf3" d="'+d+'"/>'
const roof=path('M0-32Q26 1 56-10L47 2H-47L-56-10Q-26 1 0-32Z')
art.push(
 path('M0 107Q52 86 87 32H110Q139 73 200 100V114H0Z')+snow('M58 68L87 32H110L141 67 113 53 104 64 92 50 82 61 78 54Z')+sea+
 '<path fill="#ce3419" stroke="#fff5d8" stroke-width="2" d="M10 65Q65 75 122 65L115 79H98L102 139H89L86 101H45L42 139H29L33 79H17ZM46 80V91H60V80ZM72 80V91H85V80Z"/>'+path('M8 60Q66 70 124 60L121 67Q66 77 11 67Z'),
 sea+path('M8 99H191L175 112H26Z')+
 '<g stroke="currentColor" stroke-width="3" fill="#fffdf4">'+path('M76 98Q63 44 39 16Q109 27 127 98Z')+path('M108 98Q107 50 162 36Q138 65 139 98Z')+path('M132 98Q153 64 192 67L174 98Z')+path('M45 98Q39 70 11 47Q71 45 91 98Z')+path('M72 98Q82 58 133 50Q107 76 106 98Z')+'</g>'+path('M19 51Q49 58 63 98H44ZM48 23Q78 41 86 70L73 81ZM124 55Q101 73 97 98H78ZM182 71L158 98H137Z'),
 sea+path('M0 102H17V77H103V102H118V112H0ZM53 46L60 4 67 46Z')+at(60,43,.5,roof)+at(60,61,.76,roof)+at(60,81,1.04,roof)+cut('M50 105V92Q60 75 70 92V105ZM26 88H34V102H26ZM86 88H94V102H86Z')+
 '<g fill="#153d62">'+path('M84 116Q171 121 191 91Q188 120 164 126H100ZM111 99H169L157 91H121ZM116 98H120V119H116ZM154 98H158V117H154ZM97 120L64 134 61 131 96 115ZM92 114V105H105V114Z')+'</g>'
)
art[10]=path('M4 108Q45 74 50 18H54V4H58V18H62Q67 74 108 108H80Q55 63 32 108ZM39 49H73V55H39ZM26 75H86V82H26Z')+cut('M55 39L64 73H47Z')+
 path('M102 108V65Q151 62 195 37V108Z')+repeat(5,i=>at(108+i*17,76-i*3,1,cut('M0 8V0Q5-10 10 0V8ZM0 27V19Q5 9 10 19V27Z')))+
 path('M0 114H144Q163 114 190 137H0ZM0 142H200V148H0Z')+repeat(8,i=>at(6+i*17,120,1,cut('M0 0H12V9H0Z')))+cut('M146 120H156L170 129H149Z')
ids.push('san-francisco','chicago','georgia','mexico','brazil')
const pier=path('M0 0H6V7H16V0H22V108H16V83H6V108H0Z')+cut('M6 13H16V29H6ZM6 35H16V51H6ZM6 57H16V73H6Z')
const skyline=path('M0 121V68H14V52H29V84H39V44H56V67H80V59H103V82H122V54H138V75H148V47H168V84H179V66H200V150H0Z')
art.push(
 sea+'<g fill="#c13f19">'+at(34,13,1,pier)+at(144,13,1,pier)+path('M0 89H200V98H0Z')+'<path fill="none" stroke="#c13f19" stroke-width="5" d="M-2 71Q26 58 44 20Q100 134 155 20Q177 59 205 72"/>'+repeat(9,i=>at(59+i*10,0,1,path('M0 94V'+(77-(i-4)**2*1.86)+'H3V94Z')))+'</g><g opacity=".85">'+snow('M0 68Q13 56 31 67Q58 54 81 76H0ZM200 101Q187 86 163 100Q131 86 106 110H200ZM0 120Q24 102 60 119Q81 109 108 128H0Z')+'</g>',
 skyline+path('M53 88V42H61V22H65V7H68V22H78V7H81V22H86V38H93V91ZM141 80L149 31H152V16H155V31H163V16H166V31H169L176 80Z')+
 '<path fill="#adbddd" stroke="var(--paper)" stroke-width="4" d="M35 103C38 58 155 46 172 96C183 132 137 144 122 119Q104 95 85 119C67 147 30 133 35 103Z"/>'+snow('M44 100Q60 64 132 75Q77 77 44 100Z')+path('M49 115Q105 78 161 112Q128 98 105 104Q79 101 49 115Z'),
 distant(skyline)+path('M123 118V47H130L144 19 158 47H165V122ZM172 124V68L185 47 198 68V124ZM0 123H200V150H0Z')+
 '<path fill="#ff9456" stroke="#963716" stroke-width="4" d="M74 54C6 23 3 120 72 138C135 128 155 30 74 54Z"/>'+path('M73 54Q77 9 126 14Q110 46 73 54ZM71 54L55 23H62L78 52Z')+'<path fill="#bb4517" d="M75 53Q111 80 76 126Q97 80 75 53Z"/>',
 path('M0 132H200V150H0ZM77 48V25H73V19H127V25H123V48Z')+cut('M94 29H106V47H94Z')+repeat(9,i=>at(68-i*8,46+i*10,1,path('M0 0h'+(64+16*i)+'v8H0Z')))+cut('M92 44H108L132 136H68Z')+repeat(9,i=>at(95-i*2.5,48+i*10,1,path('M0 0h'+(10+5*i)+'v6H0Z'))),
 '<rect y="89" width="200" height="61" fill="#7fcdd8"/>'+distant(path('M0 105L27 69 52 82 117 102 200 77V109H0Z'))+path('M108 115Q129 112 138 71C146 30 173 42 178 86L200 114ZM0 150V129L25 111 47 98 56 86H83L95 106 151 150ZM54 83L61 42 21 31V24L63 28Q53 10 69 9Q84 10 75 28L118 24V31L78 42 85 83Z')+cut('M65 77L69 42 71 77Z')+snow('M127 124H189L155 127ZM153 136H200L179 139Z')
)
ids.push('iceland','peru','spain','morocco','egypt','greece','portugal','croatia','vietnam','indonesia')
const tint=(color,d)=>'<path fill="'+color+'" d="'+d+'"/>'
const spire=path('M-12 117L-7 45 -3 16Q-10 9 0 1Q10 9 3 16L7 45 12 117Z')+cut('M-2 37H2V56H-2ZM-3 62H3V84H-3Z')
const lantern=path('M-1 0H1V30L12 41 8 61 0 69 -8 61 -12 41 -1 30Z')+tint('#ffdf63','M-6 42H6L4 57H-4Z')
const dome=snow('M0 0H54V70H0Z')+path('M-2 0Q0-27 25-30V-42H29V-30Q54-27 56 0ZM19 49V23Q27 8 35 23V49Z')
const gate=path('M0 132V116H9V96H20V74H30V54H41V36H49L64 6V132Z')+cut('M8 118H56V122H8ZM18 98H56V102H18ZM28 76H56V80H28ZM38 56H56V60H38Z')
const r_bentar=path('M80 124H14V119H19V115H24V86H21V82H30V77L27 73H35V68L32 64H40V59L37 55H45V50L42 46H50V41L47 37H55V32L52 28H60V23L57 19H65L72 13 80 3Z')+cut('M21 115.5H80V117H21ZM24 86.5H80V88H24ZM31 92H74V110H31ZM27 73.5H80V75H27ZM32 64.5H80V66H32ZM37 55.5H80V57H37ZM42 46.5H80V48H42ZM47 37.5H80V39H47ZM52 28.5H80V30H52Z')+path('M34 95H71V107H34Z')+cut('M38 98h6v6h-6ZM50 98h6v6h-6ZM62 98h6v6h-6Z')
art.push(
 path('M0 0H200V150H0Z')+tint('#64e6af','M0 12Q40 71 99 28T200 19V47Q155 17 102 53T0 41Z')+tint('#b9faca','M0 29Q34 76 109 36T200 37Q163 13 108 45T0 39Z')+snow('M0 113L47 75 66 91 92 61 129 99 155 77 200 108V116H0Z')+path('M19 109L47 82 41 101 61 96 90 72 86 94 104 88 127 108Z')+tint('#739bcc','M0 111H200V148Q137 121 0 124Z')+snow('M0 121Q151 120 200 148Q128 125 0 125Z'),
 distant(hills)+path('M0 122L37 78 55 89 84 51 102 19 118 10 131 29 139 57 164 80 181 66 200 92V150H0Z')+cut('M80 75L116 17 101 56 114 42 101 74ZM0 109L84 86 200 101V108L84 94 0 116ZM0 126L84 102 200 117V124L84 110 0 133ZM0 143L84 118 200 133V140L84 126 0 150Z')+repeat(3,i=>at(31+i*37,91-i*7,.85,snow('M0 0V-22L18-37 36-22V0Z')+path('M12 0V-17H23V0Z'))),
 at(47,36,.89,spire)+at(79,9,1.12,spire)+at(121,9,1.12,spire)+at(153,36,.89,spire)+path('M0 150V126L29 98 55 112 100 66 145 112 171 98 200 126V150Z')+cut('M82 150V127L100 103 118 127V150ZM44 150V130L56 117 68 130V150ZM132 150V130L144 117 156 130V150Z'),
 path('M0 0H200V150H160V118C201 69 150 25 100 14C50 25-1 69 40 118V150H0Z')+at(47,25,.85,lantern)+at(153,25,.85,lantern)+path('M0 139H77V71H89V55H97V37H103V55H111V71H123V139H200V150H0Z')+cut('M82 78H118V84H82ZM94 114V97Q100 85 106 97V114ZM82 123H118V130H82Z'),
 path('M0 106L49 45 73 75 112 14 161 82 177 56 200 96V112H0Z')+tint('#df7937','M112 14L160 83 142 107ZM49 45L72 75 56 99Z')+cut('M0 105Q112 94 200 106V150H0Z')+'<g stroke="var(--paper)" stroke-width="4">'+path('M0 141H19L28 132H65L80 111 71 87 80 74H110L119 88 110 110Q165 105 175 130H193V150H0Z')+'</g>'+cut('M84 85H106L101 101H90ZM83 112L75 131H82L91 112ZM26 136H70V140H26Z'),
 sea+at(127,84,.7,dome)+at(60,57,1,dome)+at(8,91,.88,dome)+snow('M0 140V110H58V87H81V120H135V149H0Z')+path('M13 140V122H32V140ZM91 143V126H110V143Z'),
 distant(skyline)+path('M0 126L200 84V150H0Z')+cut('M0 136L200 94V98L0 140ZM52 150L200 112V117L73 150Z')+'<g transform="translate(95 74) rotate(-12)">'+path('M-45-38H45V48H-45ZM-29-39L0-67 28-39H20L0-59 -20-39Z')+tint('#ffbf18','M-40-32H40V39H-40Z')+path('M-35-17H-14V9H-35ZM-10-17H10V9H-10ZM14-17H35V9H14Z')+snow('M-39 12H39V17H-39Z')+'<circle cy="28" r="8" fill="white"/></g>',
 sea+repeat(7,i=>at(13+i*24,66+(i%3)*12,.72,snow('M0 0H40V42H0Z')+tint('#db5423','M-4 0L20-25 44 0Z')+path('M15 8H23V22H15Z')))+path('M0 113V67H34V94H155V61H190V115H0Z')+tint('#db5423','M0 67L17 43 36 67ZM151 61L173 33 194 61Z')+cut('M35 98H154V102H35ZM12 78H20V91H12ZM168 71H176V87H168Z'),
 distant(hills)+sea+path('M0 116V67L15 35 31 31 43 54 50 98 65 60 79 56 89 85 93 116ZM161 114L167 73 180 44 194 51 200 71V114Z')+tint('#b9460b','M122 35Q93 58 99 101H128ZM133 53Q155 69 154 99H133Z')+path('M83 104Q132 111 169 104L155 118H98Z')+snow('M105 72H124V75H104ZM100 88H126V91H100ZM134 86H152V89H134Z'),
 distant(path('M0 104Q36 96 60 78Q82 58 94 30H106Q118 58 140 78Q164 96 200 104V124H0Z'))+'<g opacity=".25">'+path('M97 28Q91 20 98 14Q96 7 105 5Q113 3 117 8Q124 7 124 13Q118 12 113 15Q114 21 107 22Q104 26 104 28Z')+'</g>'+r_bentar+'<g transform="translate(200 0) scale(-1 1)">'+r_bentar+'</g>'+path('M0 124H200V150H0Z')+cut('M84 128H116V130H84ZM80 134H120V136H80ZM76 140H124V142H76ZM72 146H128V148H72Z'),
)
ids.push('utah','las-vegas','montana','boston-seattle','washington-dc','dallas','denver','arizona','miami','tampa','philadelphia')
const peaks=path('M0 100L24 76 34 82 60 38 72 50 92 18 108 40 120 30 146 66 160 58 182 80 200 72V100Z')
const saguaro=path('M-7 0V-88Q-7-96 0-96Q7-96 7-88V0ZM-7-38H-15Q-21-38-21-44V-66Q-21-72-16-72Q-11-72-11-66V-48H-7ZM7-52H15V-74Q15-80 20-80Q25-80 25-74V-52Q25-44 17-44H7Z')
const minaret=h=>path('M-4 0V-'+h+'H4V0Z')+'<path fill="#fffdf3" stroke="currentColor" stroke-width="2" d="M-6-'+h+'Q-9-'+(h+8)+' 0-'+(h+16)+'Q9-'+(h+8)+' 6-'+h+'Z"/>'+path('M0-'+(h+16)+'V-'+(h+20)+'H1V-'+(h+16)+'Z')
const r_minaret=h=>path('M-4 0V-'+h+'H4V0ZM-6-'+h+'H6V-'+(h+2.5)+'H-6Z')+'<path fill="#fffdf3" stroke="currentColor" stroke-width="1.6" d="M-6-'+(h+2.5)+'Q-12-'+(h+9)+' 0-'+(h+19)+'Q12-'+(h+9)+' 6-'+(h+2.5)+'Z"/>'+path('M-.6-'+(h+19)+'V-'+(h+24)+'H.6V-'+(h+19)+'Z')+'<path fill="none" stroke="currentColor" stroke-width="1.3" d="M-2.4-'+(h+27.5)+'A2.6 2.6 0 1 0 2.4-'+(h+27.5)+'"/>'
const r_pirate=path('M140 103H186L189 95H198L197 103Q193 116 182 118H153Q145 114 140 103ZM157 103V50H159V103ZM175 103V42H177V103ZM177 42h11l-3 3.5 3 3.5h-11Z')+'<path fill="none" stroke="currentColor" stroke-width="2" d="M141 103L127 93"/>'+cut('M148 108h3v2.5h-3ZM157 108h3v2.5h-3ZM166 108h3v2.5h-3ZM175 108h3v2.5h-3ZM143 104.5H195V105.8H143Z')+'<circle cx="181.5" cy="45.5" r="1.3" fill="var(--paper)"/>'+'<g fill="#fffdf3" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="M131 94L157 55V97Z"/><path d="M148 57Q158 54 168 57Q166 65 168 73Q158 70 148 73Q150 65 148 57Z"/><path d="M149 77Q158 74 167 77Q165 86 167 95Q158 92 149 95Q151 86 149 77Z"/><path d="M165 49Q176 46 187 49Q185 59 187 69Q176 66 165 69Q167 59 165 49Z"/><path d="M166 73Q176 70 186 73Q184 83 186 93Q176 90 166 93Q168 83 166 73Z"/></g>'
art.push(
 distant(path('M0 96L20 86 36 88 52 74 66 82 80 70 96 80 112 72 130 84 150 78 170 88 200 84V106H0Z'))+snow('M48 78L52 74 57 78 53 77ZM76 74L80 70 85 74 81 73ZM108 76L112 72 117 76 113 75ZM146 81L150 78 155 81 151 80Z')+'<g opacity=".6">'+path('M0 106Q30 98 60 102Q100 96 140 102Q170 98 200 102V122H0Z')+'</g>'+'<path fill-rule="evenodd" d="M68 118Q63 96 65 76Q67 52 77 38Q89 22 106 22Q122 22 131 36Q138 48 138 66Q138 82 133 92Q130 100 132 108Q134 114 140 118ZM87 118Q87 98 89 78Q92 54 101 41Q107 33 114 34Q121 38 124 56Q127 76 125 92Q124 104 126 118Z"/>'+'<g opacity=".18" fill="var(--paper)">'+path('M68 118Q63 96 65 76Q67 52 77 38Q89 22 106 22Q92 28 84 42Q74 60 73 80Q72 100 76 118Z')+'</g>'+path('M0 150V122Q40 114 72 117H140Q170 116 200 122V150Z')+'<path fill="none" stroke="var(--paper)" stroke-width="1.6" opacity=".6" d="M10 136Q60 124 110 130T200 130M30 146Q80 136 130 142"/>',
 distant(skyline)+path('M34 130L37 50H43L46 130ZM26 48H54L50 36H30ZM32 36V30H48V36ZM39 30L40 2 41 30ZM0 128H200V150H0ZM108 128V100H113V128ZM123 128V100H128V128ZM60 78L118 50 176 78 118 106Z')+'<path fill="none" stroke="var(--paper)" stroke-width="2" d="M70 78L118 55 166 78 118 101Z"/>'+repeat(7,i=>'<circle cx="'+(85+i*11)+'" cy="78" r="4.5" fill="var(--paper)"/>')+tint('#ffdf63','M118 34l2.6 7.4h8l-6.4 4.8 2.4 7.6-6.6-4.6-6.6 4.6 2.4-7.6-6.4-4.8h8Z'),
 '<g opacity=".3" transform="matrix(1 0 0 -1 0 200)">'+peaks+'</g>'+peaks+snow('M52 52L60 38 68 47 63 46 58 52ZM84 30L92 18 101 30 96 28 91 34 88 29ZM114 36L120 30 126 39 121 37Z')+cut('M20 112H90V114H20ZM96 120H130V122H96Z')+at(4,62,.8,pine)+path('M0 150V130Q40 122 80 134Q130 126 200 132V150Z')+at(142,134,1,path('M5 0L5-8Q0-9 0-14Q0-20 4-22Q8-31 18-31Q30-29 40-22Q46-20 45-10L44 0H41L40-7H35L34 0H31L30-8H16L15 0H12L11-8Q8-6 8-2V0ZM5-22L3-26 6-24Z')),
 distant(path('M0 86L26 70 40 76 80 40 108 62 122 56 150 72 176 62 200 70V86Z'))+snow('M70 49L80 40 91 50 85 48 80 53 75 48Z')+path('M0 86H200V150H0Z')+cut('M88 86H92L150 150H30Z')+path('M89.6 90h.8v3h-.8ZM89.4 97h1.2v5h-1.2ZM89 108h2v8h-2ZM88.4 124h3.2v13h-3.2Z')+'<g stroke="var(--paper)" stroke-width="2.5">'+path('M166 150V70H170V150Z')+at(150,40,1,path('M0 5Q9 0 18 3Q27 0 36 5Q39 28 18 41Q-3 28 0 5Z'))+'</g>'+at(150,40,1,tint('#db5423','M3 8Q10 4 18 6.5Q26 4 33 8L33.5 13H2.5Z')+'<text x="18" y="33" text-anchor="middle" font-size="17" font-family="IBM Plex Sans, sans-serif" font-weight="600" fill="var(--paper)">90</text>'),
 path('M24 126L27 30 31 22 35 30 38 126ZM58 126V100H178V126ZM92 100V90H144V100ZM98 90V72H138V90ZM96 72Q98 44 118 40Q138 44 140 72ZM114 40V30H122V40ZM117 30L118 22 119 30ZM0 126H200V150H0Z')+repeat(6,i=>cut('M'+(101+i*6)+' 76h2v11h-2Z'))+repeat(8,i=>cut('M'+(64+i*7+(i>3?80:0))+' 106h3v12h-3Z'))+cut('M108 126V112Q118 102 128 112V126ZM20 134H180V140H20Z'),
 at(0,18,1,distant(skyline))+path('M100 126V50H118V126ZM124 126V54L136 34 146 60V126ZM160 126V76L172 68 184 76V126ZM38 126V58H48V126ZM0 126H200V150H0Z')+'<circle cx="43" cy="44" r="17"/>'+'<path fill="none" stroke="var(--paper)" stroke-width="1.6" d="M27 38H59M26 46H60M29 54H57M43 27V61M35 29Q30 44 35 59M51 29Q56 44 51 59M103 53H115V123H103Z"/>',
 '<g opacity=".25">'+path('M0 76L18 62 30 68 48 46 62 58 78 40 96 56 112 44 128 60 146 38 164 56 182 48 200 60V112H0Z')+'</g>'+snow('M42 54L48 46 54 54 50 53 47 57ZM73 46L78 40 84 47 80 46 77 50ZM140 45L146 38 152 46 148 45 145 49Z')+'<g opacity=".55">'+path('M0 100L22 80 36 88 58 62 74 78 96 54 116 76 134 64 156 82 176 70 200 86V120H0Z')+'</g>'+snow('M50 72L58 62 66 72 61 70 57 75 54 70ZM88 64L96 54 104 64 99 62 95 67 92 62ZM129 69L134 64 140 70 136 69 133 72Z')+path('M64 118V100H72V92H80V118ZM82 118V70H92V118ZM94 118V82Q94 74 101 74Q108 74 108 82V118ZM110 118V86H118V96H126V118ZM128 118V78L134 72 140 78V118ZM142 118V96H150V118Z')+cut('M85 74h1.6v40H85ZM88.5 74h1.6v40h-1.6ZM97 84h1.6v30H97ZM103 84h1.6v30h-1.6ZM131 80h1.6v34h-1.6ZM135.5 80h1.6v34h-1.6Z')+path('M0 150V118Q100 113 200 118V150Z')+cut('M0 125Q100 120 200 125V127Q100 122 0 127Z'),
 distant(path('M0 70H50L58 78H96L102 70H150L156 80H200V100H0Z'))+path('M0 150V84H28L34 92H62L70 104H86L92 116H100V150ZM200 150V88H170L164 96H140L132 108H118L112 120H106V150Z')+cut('M0 100H64V103H0ZM0 120H90V123H0ZM200 104H138V107H200ZM200 126H110V129H200Z')+'<g stroke="var(--paper)" stroke-width="3">'+at(164,150,1.05,saguaro)+'</g>',
 path('M64 118V58H164V118ZM104 58V34H110V28H118V34H124V58ZM0 118H200V121H0ZM0 134H200V150H0Z')+tint('#ff6f9c','M111 6H117V56H111Z')+cut('M64 76H164V78H64ZM64 96H164V98H64Z')+repeat(6,i=>cut('M'+(72+i*10+(i>2?40:0))+' 62h6v10h-6ZM'+(72+i*10+(i>2?40:0))+' 82h6v10h-6Z'))+'<circle cx="114" cy="67" r="4" fill="var(--paper)"/><circle cx="114" cy="87" r="4" fill="var(--paper)"/>'+cut('M108 118V104Q114 96 120 104V118ZM0 140Q50 136 100 140T200 140V142Q150 138 100 142T0 142Z')+at(6,40,.7,palm),
 path('M8 112V84H134V112ZM5 84H137V80H5ZM54 80V72H88V80ZM52 72H90V69H52Z')+at(20,80,1,r_minaret(16))+at(44,80,1,r_minaret(12))+at(71,69,1.15,r_minaret(22))+at(98,80,1,r_minaret(12))+at(122,80,1,r_minaret(16))+cut(Array.from({length:12},(_,i)=>{const x=12+i*10;return 'M'+x+' 112V103Q'+(x+3)+' 96 '+(x+6)+' 103V112ZM'+x+' 88h6v6h-6Z'}).join(''))+sea+r_pirate,
 path('M14 126V88H186V126ZM10 88L16 82H184L190 88ZM86 88V48H114V88ZM89 48V36H111V48ZM92 36V26Q100 16 108 26V36ZM98 22L100 4 102 22ZM0 126H200V150H0Z')+'<circle cx="100" cy="62" r="7" fill="var(--paper)"/><path d="M100 57v5l4 2" fill="none" stroke="currentColor" stroke-width="2"/>'+cut('M97 46V40Q100 37 103 40V46ZM96 88V76Q100 71 104 76V88Z')+repeat(10,i=>cut('M'+(22+i*16+(i>4?32:0))+' 93h6v9h-6ZM'+(22+i*16+(i>4?32:0))+' 110h6v9h-6Z'))+at(40,104,1,'<g stroke="var(--paper)" stroke-width="3">'+path('M-4 0h8v5Q14 6 15 16Q16 30 21 36H-21Q-16 30-15 16Q-14 6-4 5Z')+'</g>'+cut('M3 14l-2 6 3 5-2 7 1.5 .4 2-7-3-5 2-6Z'))
)
ids.push('seabrook','port-townsend','roslyn','forks','shelton','odessa','soap-lake','langley','elbe','orlando')
const cottage=path('M0 0V-30H40V0ZM-5-30L20-52 45-30Z')+cut('M3-16H37V0H3ZM17-42h6v7h-6ZM6-27h7v6H6ZM27-27h7v6h-7Z')+path('M3-16h3V0H3ZM18-16h4V0h-4ZM34-16h3V0h-3ZM3-7H37V-5H3Z')
const loco=path('M10-14V-36H62V-14ZM16-36L13-50H27L24-36ZM36-36Q36-44 42-44Q48-44 48-36ZM62-14V-50H92V-14ZM58-50H96V-55H58ZM10-22L-2-4H10ZM2-14H94V-8H2Z')+cut('M68-45h18v12H68Z')+'<g stroke="var(--paper)" stroke-width="2"><circle cx="30" cy="-7" r="9"/><circle cx="52" cy="-7" r="9"/><circle cx="80" cy="-5" r="6"/><circle cx="12" cy="-4" r="4"/></g>'+'<path stroke="var(--paper)" stroke-width="2" d="M30-7H52"/>'
const r_sage=path('M-2 0Q-6-6-2-10Q-3-16 4-16Q7-22 13-18Q20-20 21-13Q27-11 25-5Q27-1 24 0Z')+'<path fill="none" stroke="var(--paper)" stroke-width="1" opacity=".6" d="M6 0V-8M12 0L14-9M17-1L21-6M3-9L6-6"/>'
const r_basalt=path('M0 120V56L8 53 16 55 24 52 34 55 42 54 48 58 50 66 48 74 52 82 50 94 58 102 74 120Z')+'<path fill="none" stroke="var(--paper)" stroke-width="1.5" d="M4 60V80M10 58V77M16 60V81M22 57V79M28 59V80M34 59V76M40 59V80M45.5 63V75M0 84H50M6 88V99M12 87V101M18 88V98M24 87V100M30 88V101M36 87V99M42 88V97"/>'
art.push(
 sea+path('M0 113Q30 96 64 106Q110 94 150 104Q178 98 200 104V113Z')+at(14,102,.9,cottage)+at(80,100,1.1,cottage)+at(150,103,.85,cottage)+'<path fill="none" stroke="currentColor" stroke-width="2" d="M58 104L54 90M62 104V88M66 104L70 91M134 102L130 89M138 102V87M142 102L146 90"/>',
 sea+path('M10 112V54H62V112ZM60 112V44H80V112ZM58 44L70 16 82 44ZM69 16V8H71V16ZM84 112V64H128V112ZM82 64H130V59H82Z')+repeat(8,i=>cut('M'+(16+i%4*11)+' '+(72+(i>3?22:0))+'v-8q3-5 6 0v8Z'))+cut('M66 54h8v10h-8ZM66 76h8v10h-8ZM90 72h8v10h-8ZM104 72h8v10h-8ZM118 72h6v10h-6ZM90 92h8v10h-8ZM104 92h8v10h-8ZM12 100H128V103H12Z')+at(98,40,.62,boat),
 distant(hills)+path('M16 122V62H52V56H76V62H112V122ZM0 122H200V150H0Z')+cut('M16 70H112V73H16ZM22 84H54V110H22ZM74 84H106V110H74ZM58 88H70V122H58ZM20 132H200V134H20Z')+'<g fill="none" stroke="currentColor" stroke-width="5"><path d="M140 122L154 46M172 122L158 46M146 98H166M150 74H162M158 46L196 122"/><circle cx="156" cy="38" r="10" stroke-width="4"/></g>'+path('M154 30h4v16h-4Z'),
 '<circle cx="52" cy="27" r="18" fill="var(--paper)"/>'+distant(repeat(6,i=>at(16+i*36,42+i%2*12,1.3,pine)))+'<g opacity=".7">'+snow('M0 96Q50 84 100 96T200 92V108Q150 100 100 106T0 108Z')+'</g>'+repeat(4,i=>at(14+i*56,50+i%2*14,1.5,pine))+path('M0 134H200V150H0Z'),
 distant(at(0,40,.63,forest))+path('M100 22L124 52H114L136 84H122L148 118H52L78 84H64L86 52H76ZM94 118h12v10H94ZM0 128H200V150H0Z')+tint('#ffdf63','M100 8l2.6 7.4h8l-6.4 4.8 2.4 7.6-6.6-4.6-6.6 4.6 2.4-7.6-6.4-4.8h8Z')+repeat(12,i=>'<circle cx="'+[96,106,88,112,92,104,80,120,70,98,128,86][i]+'" cy="'+[40,46,62,68,74,78,96,92,110,104,108,112][i]+'" r="3" fill="'+['#ffdf63','#db5423'][i%2]+'"/>')+repeat(6,i=>'<g transform="translate('+[160,176,192,168,184,176][i]+' '+[121,121,121,107,107,93][i]+')"><circle r="7"/><circle r="4" fill="none" stroke="var(--paper)" stroke-width="1.4"/></g>'),
 path('M0 150V104Q100 96 200 106V150Z')+'<path fill="none" stroke="var(--paper)" stroke-width="2.5" d="M0 116Q100 106 200 118M0 130Q100 118 200 132M0 144Q100 132 200 146"/>'+path('M20 104V44H58V104ZM28 44V28H50V44ZM26 28L39 18 52 28Z')+cut('M36 32h6v8h-6ZM24 56H54V58H24Z')+at(110,104,1,snow('M0 0V-32H44V0Z')+path('M-4-32L22-56 48-32Z')+'<path fill="none" stroke="currentColor" stroke-width="3" d="M0-32H44V0H0ZM0-16H44M11-32V0M33-32V0M0-32L11-16M44-32L33-16M11-16L0 0M33-16L44 0"/>'+snow('M15-34L22-46 29-34Z'))+repeat(5,i=>at(164+i*7,104-i%2*2,1,path('M0 0L1-14 2 0ZM-2-14Q1-22 4-14Q1-10-2-14Z'))),
 r_tint('#e6f7f4','M0 100H200V134H0Z')+distant(path('M36 102V84L46 82 66 83 72 86H128L134 82 154 83 166 85V102Z'))+'<path fill="none" stroke="currentColor" stroke-width="1.3" opacity=".35" d="M70 110Q80 107 90 110T110 110M104 117Q116 114 128 117T152 117M50 123Q64 120 78 123T106 123M124 129Q134 126 144 129"/>'+r_basalt+'<g transform="translate(200 8) scale(-1.08 .94)">'+r_basalt+'</g>'+path('M0 150V134Q40 130 100 134T200 132V150Z')+repeat(4,i=>at([10,34,150,176][i],[134,135,134,133][i],[1,.75,.85,1.1][i],r_sage)),
 distant(path('M84 112Q110 92 140 96Q170 90 200 98V112Z'))+sea+path('M0 112V78Q20 72 40 74Q60 72 72 78Q80 92 86 112Z')+repeat(4,i=>at(5+i*15,[52,55,51,56][i],.3,house+path('M-7 0 21-29 49 0Z')))+at(66,56,.3,pine)+r_snow('M106 124Q114 114 122 121Q127 111 134 119Q141 111 146 121Q154 114 162 124Q134 129 106 124Z')+path('M126 124Q130 104 128 92Q112 84 98 66Q92 58 88 46Q102 56 114 60Q126 62 134 70Q142 62 154 60Q166 56 180 46Q176 58 170 66Q156 84 140 92Q138 104 142 124Z')+cut('M104 64a1.8 1.8 0 1 0 .1 0ZM113 70a1.4 1.4 0 1 0 .1 0ZM98 58a1.2 1.2 0 1 0 .1 0ZM154 68a1.7 1.7 0 1 0 .1 0ZM164 62a1.3 1.3 0 1 0 .1 0ZM133 100a1.5 1.5 0 1 0 .1 0ZM136 110a1.2 1.2 0 1 0 .1 0Z')+'<g fill="currentColor"><circle cx="89" cy="56" r="1.8"/><circle cx="91" cy="65" r="1.3"/><circle cx="179" cy="56" r="1.8"/><circle cx="177" cy="65" r="1.3"/><circle cx="134" cy="77" r="1.3"/></g>',
 distant(path('M0 104L50 72 76 40 100 28 126 42 150 70 200 96V110H0Z'))+snow('M74 42L100 28 128 44 118 52 110 46 100 56 92 46 84 52Z')+path('M0 128H200V132H0ZM0 140H200V150H0Z')+repeat(13,i=>at(i*16,132,1,path('M2 0h6v8H2Z')))+'<g fill="#fffdf3" stroke="currentColor" stroke-width="1.5"><circle cx="72" cy="66" r="7"/><circle cx="84" cy="58" r="9"/><circle cx="100" cy="52" r="11"/></g>'+at(52,128,1,loco),
 '<g fill="none" stroke="currentColor"><circle cx="84" cy="56" r="38" stroke-width="4"/><circle cx="84" cy="56" r="29" stroke-width="1.5"/><path stroke-width="1.5" d="M84 18V94M46 56H122M57 29L111 83M111 29L57 83"/><path stroke-width="6" d="M96 112C120 112 150 104 160 84C170 64 160 44 144 44C128 44 120 60 128 74C138 92 170 100 204 70"/><path stroke="var(--paper)" stroke-width="1.4" d="M96 112C120 112 150 104 160 84C170 64 160 44 144 44C128 44 120 60 128 74C138 92 170 100 204 70"/><path stroke-width="2" d="M120 108V112M140 102V112M156 92V112M176 92V112M192 80V112"/></g>'+repeat(12,i=>'<circle cx="'+(84+38*Math.sin(i*Math.PI/6)).toFixed(1)+'" cy="'+(56-38*Math.cos(i*Math.PI/6)).toFixed(1)+'" r="4"/>')+path('M84 56L66 112H72L84 64 96 112H102Z')+'<circle cx="84" cy="56" r="5"/>'+sea+at(-6,44,.66,palm)
)
ids.push('new-york','boston','nashville','houston','austin','san-jose','detroit','dearborn','dayton','cincinnati','lexington','grand-rapids','connecticut','abu-dhabi','portland','maine')
const line=(w,d,c)=>'<path fill="none" stroke="'+(c||'currentColor')+'" stroke-width="'+w+'" d="'+d+'"/>'
const hangers=(x0,x1,y,cy,deck,step)=>repeat(Math.floor((x1-x0)/step)-1,i=>{const x=x0+(i+1)*step,t=(x-x0)/(x1-x0);return 'M'+x+' '+(y+2*t*(1-t)*(cy-y)).toFixed(1)+'V'+deck})
const liberty=path('M-12 0V-14H-9V-26H9V-14H12V0Z')+path('M6-26L5-52Q5-58 0-58Q-4-58-5-54L-7-74H-11L-8-52-6-26Z')+path('M-4-62A4 4 0 1 0 4-62A4 4 0 1 0-4-62Z')+path('M-6-64L-9-69-4-66-3-71 0-67 3-71 4-66 9-69 6-64Z')+path('M5-46L11-48 12-40 6-38Z')+path('M-11-74L-11.5-78H-6.5L-7-74Z')+tint('#ffdf63','M-9-78Q-12-82-9-88Q-6-82-9-78Z')
const sail=(c,y,w,h)=>path('M'+(c-w/2)+' '+y+'H'+(c+w/2)+'L'+(c+w/2+1.5)+' '+(y+h)+'Q'+c+' '+(y+h+3)+' '+(c-w/2-1.5)+' '+(y+h)+'Z')
const zakim=path('M-10 0L-2-38V-64L0-72 2-64V-38L10 0H6L0-28-6 0Z')
const guitar=path('M-3-16V-66H3V-16Z')+path('M-5-66L-6-84H6L5-66Z')+path('M-9-80h4v3h-4ZM-9-73h4v3h-4ZM5-80h4v3h-4ZM5-73h4v3h-4Z')+'<circle cy="-4" r="13"/><circle cy="18" r="18"/>'+path('M-11-2H11V10H-11Z')+'<circle cy="2" r="5" fill="var(--paper)"/>'+cut('M-7 22H7V25H-7Z')+line(1,'M-1.5 23V-80M1.5 23V-80','var(--paper)')
const rocket=path('M-1-96V-106L0-110 1-106V-96H2L6-84V-72L9-62V-20L13-12V0H-13V-12L-9-20V-62L-6-72V-84L-2-96Z')+path('M-13-12L-19 2V4L-13 0ZM13-12L19 2V4L13 0Z')+path('M-9 0L-11 5H-4L-6 0ZM6 0L4 5H11L9 0ZM-2 0L-3 5H3L2 0Z')+cut('M-9-52H9V-50H-9ZM-6-74H6V-72H-6ZM0-46H9V-38H0ZM-9-38H0V-30H-9Z')+tint('#ffdf63','M-9 5Q0 40 9 5Z')+tint('#db5423','M-5 5Q0 24 5 5Z')
const bat=path('M0 0Q4-4 8-2L10-4 12-2Q16-4 20 0Q16-1 14 2Q12 0 10 3Q8 0 6 2Q4-1 0 0Z')
const wheel=x=>'<circle cx="'+x+'" cy="-9" r="9"/><circle cx="'+x+'" cy="-9" r="6.5" fill="var(--paper)"/>'+line(1.4,'M'+(x-6.5)+'-9H'+(x+6.5)+'M'+x+'-15.5V-2.5M'+(x-4.6)+'-13.6L'+(x+4.6)+'-4.4M'+(x-4.6)+'-4.4L'+(x+4.6)+'-13.6')+'<circle cx="'+x+'" cy="-9" r="2"/>'
const modelT=path('M2-15H64V-12H2Z')+path('M6-16V-48Q6-51 9-51H33V-16Z')+path('M33-16V-32H54L58-29V-16Z')+path('M57-36H62V-16H57Z')+cut('M10-46H19V-33H10ZM22-46H29V-33H22ZM34-27H52V-25H34Z')+path('M0-11Q1-22 12-22Q23-22 25-13H21Q20-18 12-18Q4-18 4-11Z')+path('M40-11Q41-22 52-22Q63-22 66-13H62Q61-18 52-18Q44-18 44-11Z')+wheel(12)+wheel(52)+'<circle cx="64" cy="-24" r="2.6"/>'
const flyer=path('M-90-18Q0-23 90-18V-13Q0-18-90-13Z')+path('M-90 12Q0 7 90 12V17Q0 12-90 17Z')+line(1.8,repeat(10,i=>'M'+[-82,-64,-46,-28,-10,10,28,46,64,82][i]+'-15V13'))+path('M-7 11Q-4 4 0 4Q4 4 7 11Z')+line(1.4,'M-8 43L-12 13M8 43L12 13')+path('M-24 30Q0 27 24 30V33Q0 30-24 33Z')+path('M-24 42Q0 39 24 42V45Q0 42-24 45Z')+line(1.6,'M-20 31V43M-6 30V42M6 30V42M20 31V43')
const roebling=path('M-11 0V-66H-13V-70H13V-66H11V0Z')+path('M-11-70V-74Q-11-80-7-82Q-3-80-3-74V-70Z')+path('M3-70V-74Q3-80 7-82Q11-80 11-74V-70Z')+path('M-7.6-82V-86H-6.4V-82ZM6.4-82V-86H7.6V-82Z')+cut('M-8-14V-46Q-5-52-2-46V-14ZM2-14V-46Q5-52 8-46V-14ZM-11-56H11V-54H-11Z')
const horse=path('M18 14Q34 10 52 12Q58 6 66 0L66-4 69-1Q72 1 74 4L81 12Q81 16 77 15L70 13Q66 18 62 24Q62 30 58 34L68 32 76 32 80 36 76 37 69 36 58 38 60 44 56 49 53 48 56 44 52 38Q42 38 34 37L36 44 40 48 38 50 34 47 30 40 28 38 18 42 8 48 6 46 15 39 20 34Q16 28 16 22Q10 28 0 30Q6 18 18 14Z')+tint('#db5423','M40 12Q42 3 52 1L56 5 50 9Q48 12 40 12Z')+'<circle cx="57" cy="-1" r="3.5" fill="#ffdf63"/>'
const vitesse=path('M0 0L6-30Q10-48 26-56L22-40Q36-46 46-62L50-40Q60-30 64 0H50Q46-18 34-20Q22-18 18 0Z')+path('M48-30L72-44 60-22Z')
const dome2=(cx,cy,r)=>path('M'+(cx-r)+' '+cy+'Q'+(cx-r)+' '+(cy-r*1.1)+' '+cx+' '+(cy-r*1.35)+'Q'+(cx+r)+' '+(cy-r*1.1)+' '+(cx+r)+' '+cy+'Z')
const stjohns=path('M-10 0V-58L-6-66V-74L0-90 6-74V-66L10-58V0Z')+cut('M-6-14V-40L0-50 6-40V-14ZM-2.5-56L0-61 2.5-56V-50H-2.5Z')
const buoy=tint('#db5423','M-4 0V-8Q-4-12 0-12Q4-12 4-8V0Z')+snow('M-4-6H4V-4H-4Z')+path('M-0.6-12V-16H0.6V-12Z')
const tower2=(x,top)=>path('M'+(x-4)+' 112V'+top+'H'+(x+4)+'V112Z')+path('M'+(x-6)+' '+(top+18)+'H'+(x+6)+'V'+(top+22)+'H'+(x-6)+'Z')+path('M'+(x-6)+' '+(top+44)+'H'+(x+6)+'V'+(top+48)+'H'+(x-6)+'Z')
art.push(
 distant(skyline)+path('M44 112V84H58V96H70V80H76V62H80V50H84V40H86V28H87.4V10H88.6V28H90V40H92V50H96V62H100V80H106V90H118V78H136V64H138V56Q146 34 154 56V64H156V92H170V82H186V96H200V112Z')+path('M145 44L146 14 147 44Z')+cut('M79 84h2v26h-2ZM87 84h2v26h-2ZM95 84h2v26h-2ZM141 70h2v40h-2ZM149 70h2v40h-2Z')+line(1.6,'M140.5 63Q146 46 151.5 63M143 63Q146 53 149 63','var(--paper)')+sea+at(24,112,1,liberty),
 at(136,112,1,zakim)+at(182,112,1,zakim)+path('M104 90H200V94H104Z')+line(1.3,repeat(4,k=>'M136 '+(50+k*4)+'L'+(128-k*6)+' 90M136 '+(50+k*4)+'L'+(144+k*6)+' 90M182 '+(50+k*4)+'L'+(174-k*6)+' 90M182 '+(50+k*4)+'L'+(190+k*6)+' 90'))+sea+
 path('M17 100V30H19V100ZM41 100V22H43V100ZM65 100V32H67V100Z')+repeat(3,i=>{const c=[18,42,66][i],m=[30,22,32][i];return sail(c,m+6,14,10)+sail(c,m+19,18,12)+sail(c,m+34,22,14)})+path('M78 46L100 88H80Z')+path('M2 93H12V97H80L101 88 102 90 86 100 80 112H10Z')+cut('M12 102H82V104H12Z'),
 distant(skyline)+path('M82 126V58H86V44L88 40V6H91V36L100 24 109 36V6H112V40L114 44V58H118V126Z')+cut('M95 40L100 33 105 40V54H95Z')+repeat(7,i=>cut('M86 '+(64+i*8)+'H114V'+(66+i*8)+'H86Z'))+path('M124 126V84H140V126ZM146 126V96H160V76H172V126ZM176 126V90H196V126Z')+tint('#ff6f9c','M128 92h8v14h-8Z')+tint('#ffdf63','M150 100h6v12h-6ZM180 96h12v5h-12Z')+path('M0 126H200V150H0Z')+'<g transform="translate(46 84) rotate(-22) scale(.9)">'+guitar+'</g>',
 distant(skyline)+path('M104 126V74H118V126ZM122 126V56H132L138 46 144 56V126ZM150 126V66Q158 58 166 66V126ZM170 126V84H184V70H192V126Z')+cut('M108 80h6v3h-6ZM108 90h6v3h-6ZM108 100h6v3h-6ZM132 62h2v56h-2ZM157 70h2v50h-2Z')+at(54,104,.82,rocket)+path('M0 126H200V150H0Z')+'<g fill="#fffdf3" stroke="currentColor" stroke-width="2"><circle cx="24" cy="122" r="9"/><circle cx="84" cy="122" r="9"/><circle cx="36" cy="114" r="12"/><circle cx="72" cy="114" r="12"/><circle cx="54" cy="128" r="10"/></g>',
 distant(skyline)+path('M40 96V82H160V96Z')+path('M84 82V72L100 64 116 72V82Z')+path('M84 66V50H116V66Z')+path('M84 50Q84 26 100 22Q116 26 116 50Z')+path('M96 22V14H104V22Z')+path('M95 14Q100 8 105 14Z')+path('M99 10V2H101V10Z')+repeat(7,i=>cut('M'+(87+i*4)+' 54h2v10h-2Z'))+line(1.2,'M92 48Q92 32 100 26M108 48Q108 32 100 26','var(--paper)')+repeat(8,i=>cut('M'+(46+i*8+(i>3?44:0))+' 85h4v6h-4Z'))+sea+path('M0 94H200V112H0Z')+repeat(6,i=>cut('M'+(4+i*33)+' 112V106Q'+(16+i*33)+' 96 '+(28+i*33)+' 106V112Z'))+cut('M0 97.5H200V99H0Z')+repeat(11,i=>at([126,138,150,164,176,188,170,184,158,192,178][i],[78,68,60,54,46,40,66,58,44,28,30][i],[.5,.6,.55,.6,.5,.55,.45,.5,.45,.4,.45][i],bat)),
 distant(hills)+path('M0 114V96Q20 84 44 92Q74 70 106 86Q134 74 160 84Q182 78 200 88V114Z')+at(2,30,.82,palm)+at(40,56,.58,palm)+at(168,70,.44,palm)+path('M0 116H200V150H0Z')+cut('M80 120H120V146H80Z')+path('M86 125H114V141H86Z')+repeat(4,i=>cut('M72 '+(123+i*6)+'h8v2h-8ZM120 '+(123+i*6)+'h8v2h-8Z'))+line(1.8,'M72 124H52L44 132H0M72 130H58L52 136H24M72 136H62L58 142H0M128 124H148L156 132H200M128 130H142L148 138H176M128 136H136L140 144H200','var(--paper)')+'<circle cx="24" cy="136" r="2.6" fill="var(--paper)"/><circle cx="176" cy="138" r="2.6" fill="var(--paper)"/>',
 distant(skyline)+path('M12 112V50H16V112ZM54 112V50H58V112Z')+line(2,'M14 50Q35 122 56 50M-2 90Q8 74 14 50M56 50Q62 74 70 88')+line(1,hangers(14,56,50,122,94,4))+path('M0 94H70V98H0Z')+path('M62 112V100H158V112Z')+path('M68 100V52Q79 48 90 52V100Z')+path('M130 100V52Q141 48 152 52V100Z')+path('M94 100V22Q110 16 126 22V100Z')+path('M98 22V14Q110 10 122 14V22Z')+cut('M72 58h2v40h-2ZM100 30h2v68h-2ZM134 58h2v40h-2ZM94 32H126V34H94Z')+sea,
 path('M14 126V92H104V126Z')+repeat(6,i=>cut('M'+(20+i*14)+' 122V108Q'+(25+i*14)+' 100 '+(30+i*14)+' 108V122Z'))+path('M36 92V82H82V92Z')+path('M36 82Q36 48 59 42Q82 48 82 82Z')+path('M58 42V32H60V42Z')+'<circle cx="59" cy="31" r="2"/>'+at(8,126,1,minaret(80)+path('M-7-58H7V-55H-7Z'))+at(110,126,1,minaret(80)+path('M-7-58H7V-55H-7Z'))+path('M0 126H200V150H0Z')+'<path stroke="var(--paper)" stroke-width="2.5" stroke-dasharray="10 6" d="M0 138H200"/>'+at(126,126,1,modelT),
 distant(path('M0 120Q60 108 120 116T200 110V150H0Z'))+path('M0 134Q100 126 200 136V150H0Z')+'<g fill="#fffdf3" stroke="currentColor" stroke-width="1.5">'+path('M150 30Q150 20 160 22Q166 12 176 18Q186 16 186 26Q192 30 186 34H154Q148 34 150 30Z')+path('M14 116Q14 108 22 110Q28 102 36 108Q44 108 42 116Z')+'</g><g transform="translate(100 64) rotate(-6)">'+flyer+'</g>',
 distant(skyline)+at(70,112,1,roebling)+at(170,112,1,roebling)+path('M0 89H200V93H0Z')+line(2.5,'M70 44Q120 124 170 44M70 44Q40 84-4 88M170 44Q186 70 204 84')+line(1,hangers(70,170,44,124,89,6))+sea,
 distant(path('M0 104Q30 80 70 92Q120 66 160 84Q180 78 200 84V150H0Z'))+path('M142 100V74L150 62 164 54 178 62 186 74V100Z')+path('M160 56V48L164 44 168 48V56Z')+cut('M156 100V80H172V100ZM161 66h6v6h-6Z')+line(2,'M156 80L172 100M172 80L156 100')+repeat(10,i=>snow('M'+(4+i*22)+' 100h3v20h-3Z'))+snow('M0 104H200V107H0ZM0 112H200V115H0Z')+path('M0 132Q100 124 200 132V150H0Z')+at(34,70,1.15,horse),
 distant(skyline)+path('M70 80H200V83H70ZM70 98H200V102H70Z')+repeat(7,i=>path('M'+(70+i*20-1.2)+' 83h2.4v15h-2.4Z'))+line(1.8,repeat(6,i=>i<3?'M'+(70+i*20)+' 83L'+(90+i*20)+' 98':'M'+(90+i*20)+' 83L'+(70+i*20)+' 98'))+path('M66 78H74V102H66ZM128 102h8v10h-8Z')+sea+path('M0 150V112H70L80 122V150Z')+cut('M0 118H74V120H0Z')+at(4,112,.92,'<g fill="#db5423">'+vitesse+'</g>'),
 distant(hills)+path('M0 120Q100 110 200 120V150H0Z')+'<circle cx="36" cy="92" r="20" fill="#db5423"/><circle cx="14" cy="104" r="13" fill="#ffdf63"/><circle cx="166" cy="90" r="19" fill="#b9460b"/><circle cx="190" cy="100" r="13" fill="#ffdf63"/><circle cx="150" cy="104" r="11" fill="#db5423"/>'+path('M34 100h4v22h-4ZM164 100h4v22h-4ZM13 106h3v14h-3ZM189 104h3v16h-3ZM149 108h3v12h-3Z')+
 '<g fill="#fffdf3" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round">'+path('M70 122V82L100 62 130 82V122Z')+path('M90 70V50H110V70Z')+path('M92 50V34H108V50Z')+path('M94 34V26H106V34Z')+'</g>'+path('M93 27L100 2 107 27Z')+path('M97 47V40Q100 36 103 40V47Z')+'<circle cx="100" cy="60" r="4"/>'+path('M94 121V104Q100 98 106 104V121ZM78 112V94Q81 90 84 94V112ZM116 112V94Q119 90 122 94V112Z')+repeat(14,i=>'<ellipse cx="'+(6+i*14)+'" cy="'+(132+i%2)+'" rx="6" ry="3.4" fill="var(--paper)"/>'),
 '<g fill="#fffdf3" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round">'+tower2(30,24)+tower2(170,24)+path('M40 112V86H160V112Z')+dome2(56,86,8)+dome2(76,86,10)+dome2(124,86,10)+dome2(144,86,8)+path('M80 86V76H120V86Z')+dome2(100,76,22)+'</g>'+path('M25 24L30 12 35 24ZM165 24L170 12 175 24Z')+repeat(5,i=>{const [x,t]=[[56,75],[76,72],[100,46],[124,72],[144,75]][i];return path('M'+(x-.8)+' '+t+'v-6h1.6v6Z')})+repeat(7,i=>path('M'+(47+i*16)+' 112V102Q'+(51+i*16)+' 94 '+(55+i*16)+' 102V112Z'))+sea+at(2,74,.38,palm)+'<g transform="translate(198 74) scale(-.38 .38)">'+palm+'</g>',
 distant(path('M12 112L80 50 98 26 108 30 124 50 196 112Z'))+snow('M86 40L98 26 108 30 118 44 111 41 105 47 99 41 92 46Z')+at(60,112,1,stjohns)+at(150,112,1,stjohns)+path('M0 89H200V93H0Z')+line(2.5,'M60 46Q105 126 150 46M60 46Q30 80-4 86M150 46Q176 78 204 86')+line(1,hangers(60,150,46,126,89,6))+distant(sea)+path('M0 150V130Q100 120 200 130V150Z')+repeat(9,i=>{const x=[12,30,50,72,100,126,148,170,190][i],y=[134,130,136,131,135,130,135,131,136][i];return '<circle cx="'+x+'" cy="'+y+'" r="5" fill="#ff6f9c"/><circle cx="'+x+'" cy="'+y+'" r="1.8" fill="#b9264f"/>'}),
 at(10,44,.8,pine)+at(32,56,.6,pine)+sea+path('M0 150V94L14 88 26 92 40 84 58 86 72 96 84 100 96 112 110 122 118 150Z')+line(2,'M22 104L30 110M50 100L58 106M12 126L22 131','var(--paper)')+'<g fill="#fffdf3" stroke="currentColor" stroke-width="2" stroke-linejoin="round">'+path('M44 88L47 38H59L62 88Z')+path('M66 98V84H90V98Z')+'</g>'+path('M46 38V30H60V38ZM45 30L53 21 61 30ZM43 38H63V41H43Z')+tint('#ffdf63','M48 31h10v6H48Z')+tint('#db5423','M63 84L70 76H86L93 84Z')+path('M51 88V78Q53 75 55 78V88ZM72 88h5v6h-5ZM81 88h5v6h-5Z')+path('M128 112L132 102H180L188 95 190 97 184 112Z')+path('M148 102V88H166V102ZM158 88V76H160V88Z')+cut('M152 91h5v5h-5ZM159 91h5v5h-5ZM132 106H184V108H132Z')+at(112,122,1,buoy)+at(190,130,1,buoy)+at(102,138,.8,buoy)
)
ids.push('vienna','netherlands','hungary','germany','belgium')
const zigzag=(y,x0,x1)=>'M'+x0+' '+y+repeat(Math.floor((x1-x0)/8),()=>'l4-4l4 4')
const sailBlade=path('M-1.5-2H1.5V50H-1.5Z')+line(1.4,'M1.5 10H12V50H1.5M6.8 10V50'+repeat(6,i=>'M1.5 '+(16+i*6)+'H12'))
const mill=path('M-16 0L-10-52H10L16 0ZM-12-52Q-12-62 0-64Q12-62 12-52Z')+cut('M-4 0V-10Q0-14 4-10V0ZM-3-40h6v6h-6Z')+repeat(4,i=>'<g transform="translate(0 -56) rotate('+(i*90+45)+')">'+sailBlade+'</g>')+'<circle cy="-56" r="3.5"/>'
const stepped=(w,h,n,s)=>{const d=w/(2*n+1);return path('M0 0V-'+h+repeat(n,()=>'v-'+s+'h'+d)+'h'+d+repeat(n,()=>'v'+s+'h'+d)+'V0Z')+cut('M'+(w/2-2)+' -'+(h+n*s-8)+'h4v6h-4Z')+repeat(6,i=>cut('M'+(w*(.2+(i%3)*.24))+' -'+(h-6-(i>2?15:0))+'h'+(w*.12)+'v10h-'+(w*.12)+'Z'))}
const parliament=path('M10 104V78H190V104ZM12 78L18 70H182L188 78ZM66 104V64H134V104ZM64 64L70 58H130L136 64ZM80 58V50H120V58ZM80 50Q80 26 100 18Q120 26 120 50ZM98 18V10L100 2 102 10V18ZM34 104V68L42 50 50 68V104ZM150 104V68L158 50 166 68V104ZM10 104V66L15 56 20 66V104ZM180 104V66L185 56 190 66V104Z')+repeat(12,i=>{const x=[24,30,54,60,26,56,140,146,170,176,144,174][i];return path('M'+(x-1.5)+' 71L'+x+' '+(i%6>3?58:62)+' '+(x+1.5)+' 71Z')})+repeat(9,i=>path('M'+(68+i*8)+' 60L'+(69.5+i*8)+' 50 '+(71+i*8)+' 60Z'))
art.push(
 path('M0 126H200V150H0ZM14 126V94H132V126ZM14 94L34 54H132V94ZM10 126V84H22V126ZM10 84L16 70 22 84ZM70 54L72 38 74 54Z')+line(3,zigzag(66,32,128)+zigzag(90,22,130),'var(--paper)')+line(3,zigzag(78,26,130),'#ffdf63')+repeat(6,i=>cut('M'+(26+i*17)+' 121V105Q'+(29.5+i*17)+' 98 '+(33+i*17)+' 105V121Z'))+
 path('M130 126V68L134 64V48L137 45V32L140 28L146 2L152 28L155 32V45L158 48V64L162 68V126ZM128 70L131 54 134 70ZM158 70L161 54 164 70ZM133 49L135.5 37 138 49ZM154 49L156.5 37 159 49Z')+cut('M141 121V100Q146 92 151 100V121ZM142 84V72Q146 66 150 72V84ZM144 58V48Q146 45 148 48V58ZM144 32h4v1.6h-4ZM145 22h2v1.4h-2ZM10 132H190V134H10Z'),
 distant(path('M0 98V93H200V98Z')+at(34,94,.34,mill)+at(68,94,.27,mill))+path('M0 98H200V102H0Z')+line(1.6,'M18 106h22M58 105h14M164 106h20M96 107h10')+at(138,98,.78,mill)+
 path('M0 110H200V150H0Z')+repeat(9,i=>{const b=-80+i*40,w=24,vx=110,f=.5;return tint(i%2?'#ffdf63':'#db5423','M'+(vx+(b-vx)*f)+' 110H'+(vx+(b+w-vx)*f)+'L'+(b+w)+' 150H'+b+'Z')}),
 path('M0 108H200V150H0Z')+'<g opacity=".28" transform="matrix(1 0 0 -.55 0 161.2)" fill="var(--paper)">'+parliament+'</g>'+parliament+cut('M0 104H200V108H0Z')+repeat(5,i=>cut('M'+(10+i%2*24)+' '+(116+i*7)+'h40l-8 2h-32Zm80 0h70l-14 2h-56Z'))+repeat(16,i=>cut('M'+(14+i*11.3)+' 98V91L'+(16+i*11.3)+' 87 '+(18+i*11.3)+' 91V98Z'))+line(1.2,'M100 20V50M90 24Q86 36 86 50M110 24Q114 36 114 50','var(--paper)')+cut('M84 52h4v5h-4ZM98 52h4v5h-4ZM112 52h4v5h-4Z'),
 distant(path('M0 104L30 54 46 66 78 22 104 50 120 40 150 72 172 44 200 66V150H0Z'))+snow('M66 38L78 22 90 36 84 34 78 40 72 35ZM164 54L172 44 180 52 175 51 172 55 168 51Z')+
 path('M0 150V128L20 118 36 112 50 104 60 98H150L160 104 170 110 186 120 200 124V150Z')+repeat(9,i=>at([2,16,30,44,148,162,176,190,-8][i],[104,98,92,86,86,92,100,106,114][i],.5,pine))+
 '<g fill="#fffdf3" stroke="currentColor" stroke-width="2" stroke-linejoin="round">'+path('M84 100V62H106V100Z')+'</g>'+path('M82 63L95 52 108 63Z')+'<g fill="#fffdf3" stroke="currentColor" stroke-width="2" stroke-linejoin="round">'+path('M106 100V40H142V100Z')+path('M92 100V22H102V100Z')+path('M142 100V38H150V100Z')+'</g>'+
 '<g fill="#db5423" stroke="currentColor" stroke-width="2" stroke-linejoin="round">'+path('M62 100V74H86V100Z')+'</g>'+
 path('M104 41L124 20 144 41ZM90 23L97 2 104 23ZM140.5 39L146 24 151.5 39ZM58 75L64 62 70 75ZM78 75L84 62 90 75Z')+repeat(3,i=>path('M'+(113+i*10)+' 74V62Q'+(115+i*10)+' 59 '+(117+i*10)+' 62V74ZM'+(113+i*10)+' 92V80Q'+(115+i*10)+' 77 '+(117+i*10)+' 80V92ZM'+(113+i*10)+' 56V48Q'+(115+i*10)+' 45 '+(117+i*10)+' 48V56Z'))+path('M95 34h4v7h-4ZM95 50h4v7h-4ZM95 66h4v7h-4ZM70 100V90Q74 85 78 90V100Z'),
 path('M112 106V52H136V106ZM110 54L112 42 114 54ZM134 54L136 42 138 54ZM115 52V30H133V52ZM113 32L115 21 117 32ZM131 32L133 21 135 32ZM117 30V14H131V30ZM116 14H132L129 9H119ZM123 9L124 1 125 9Z')+'<circle cx="124" cy="41" r="4.5" fill="var(--paper)"/>'+cut('M117 72V60Q120 55 123 60V72ZM125 72V60Q128 55 131 60V72ZM120 108V96Q124 90 128 96V108ZM120 26V19Q121.5 16 123 19V26ZM125 26V19Q126.5 16 128 19V26Z')+
 '<g stroke="var(--paper)" stroke-width="2">'+at(4,108,1,stepped(28,34,3,5))+at(32,108,1,stepped(26,26,3,4))+at(58,108,1,stepped(30,42,3,5))+at(88,108,1,stepped(22,24,2,4))+at(142,108,1,stepped(26,32,2,6))+at(168,108,1,stepped(28,24,3,4))+'</g>'+
 path('M0 110H200V150H0Z')+repeat(4,i=>cut('M'+(6+i%2*20)+' '+(118+i*8)+'h44l-8 2h-36Z'))+cut('M106 122Q148 104 192 122V136H182Q178 122 149 122Q120 122 116 136H106Z')+'<g fill="none" stroke="var(--paper)" stroke-width="2" opacity=".55"><path d="M118 140Q124 150 149 150Q174 150 180 140"/></g>'
)
ids.push('spokane','walla-walla','yakima','olympia','port-angeles','toronto','montreal','snoqualmie','tacoma')
const capitol=path('M-70 0V-22H70V0ZM-73-22H73V-26H-73ZM-20-26L0-38 20-26ZM-24-30V-42H24V-30ZM-26-42H26V-45H-26ZM-22-45V-62H22V-45ZM-24-62H24V-65H-24ZM-19-65V-69H19V-65ZM-18-69C-18-84-10-92 0-94C10-92 18-84 18-69ZM-4-93V-101H4V-93ZM-5-101Q0-107 5-101ZM-.6-106V-111H.6V-106Z')+cut(repeat(9,i=>'M'+(-19+i*4.5)+'-59h2v12h-2Z')+repeat(6,i=>'M'+(-17+i*6.4)+'-21h2.6v17h-2.6Z')+repeat(8,i=>'M'+(i<4?-64+i*10:26+(i-4)*10)+'-18h5v12h-5Z'))
const hop=(x,t,b,w)=>{let l='',r='';for(let k=0;k<=8;k++){const y=(b-(b-t)*k/8).toFixed(1),v=w*(.35+.65*k/8)*(k%2?1.35:1);l+='L'+(x-v).toFixed(1)+' '+y;r='L'+(x+v).toFixed(1)+' '+y+r}return 'M'+x+' '+b+l+'L'+x+' '+t+r+'Z'}
const appleTree='<g stroke="var(--paper)" stroke-width="2.5">'+path('M-2.5 0V-14H2.5V0Z')+'<circle cy="-24" r="14"/></g>'+repeat(5,i=>'<circle cx="'+[-7,4,-2,8,-9][i]+'" cy="'+[-30,-32,-22,-22,-18][i]+'" r="2.4" fill="#db5423"/>')
art.push(
 distant(path('M96 8L30 104H142Z'))+line(1.3,repeat(13,i=>'M96 8L'+(30+i*9.33).toFixed(1)+' 104'))+line(1.8,repeat(3,i=>{const f=[.35,.6,.82][i],y=8+96*f;return 'M'+(96-66*f)+' '+y+'Q'+(96-10*f)+' '+(y+10*f)+' '+(96+46*f)+' '+y}))+path('M95 8V0H97V8Z')+
 path('M156 104V40H172V104ZM154 40H174V36H154ZM156 36L164 22 172 36ZM163.4 22V12H164.6V22Z')+'<circle cx="164" cy="50" r="5.5" fill="var(--paper)"/>'+line(1.4,'M164 46.5V50L166.5 51.5')+cut('M159 62h3v14h-3ZM166 62h3v14h-3ZM159 82h3v14h-3ZM166 82h3v14h-3Z')+
 path('M0 104H200V150H0Z')+snow('M0 113Q100 106 200 113V128H0Z')+'<g opacity=".28">'+line(1.3,repeat(22,k=>{const x=4+k*9.2+[0,3,-2,1][k%4];return 'M'+x.toFixed(1)+' '+(112+[1,3,0,2][k%4])+'v'+[10,14,8,12,15,9][k%6]}))+'</g>'+'<g fill="#fffdf3">'+repeat(29,k=>'<circle cx="'+(k*7.2)+'" cy="'+(128+[0,1.5,-.5,1][k%4])+'" r="'+[3,4,2.6,3.6,3.2][k%5]+'"/>')+'</g>'+cut('M10 140h40l-8 2H10ZM90 138h60l-10 2H96ZM150 144h40l-6 2h-34Z'),
 distant(path('M0 86L24 72 46 66 70 54 92 60 118 48 146 58 170 52 200 62V112H0Z'))+path('M50 150V102Q110 66 200 76V150Z')+'<g stroke-dasharray="6 3">'+line(2.4,repeat(6,i=>{const o=8+i*10;return 'M50 '+(102+o)+'Q110 '+(66+o)+' 200 '+(76+o)}),'var(--paper)')+'</g>'+
 '<g stroke="var(--paper)" stroke-width="3">'+path('M0 150V96Q70 88 130 124Q150 136 160 150Z')+'</g>'+'<g stroke-dasharray="5 3">'+line(2.2,repeat(7,i=>{const t=(i+.5)/7,x=140*t-10*t*t,y=96*(1-t)**2+176*t*(1-t)+124*t*t;return 'M'+x.toFixed(1)+' '+(y+4).toFixed(1)+'L'+(x*1.5-20).toFixed(1)+' 150'}),'var(--paper)')+'</g>'+
 '<g fill="#db5423" stroke="currentColor" stroke-width="2" stroke-linejoin="round">'+path('M136 79V66L141 58 150 53 159 58 164 66V79Z')+'</g>'+snow('M146 79V70H154V79Z')+line(1.2,'M146 70L154 79M154 70L146 79')+path('M166 79V58Q166 52 171 52Q176 52 176 58V79Z'),
 distant(tint('#b9460b','M0 100L26 78 50 84 84 58 116 72 146 56 176 70 200 64V112H0Z'))+path('M0 104Q100 98 200 106V150H0Z')+
 path(repeat(12,j=>{const s=.9**(j+1);return hop(16+174*s,94-77*s,94+24*s,4.2*s)}))+repeat(6,j=>{const s=.9**(j+1),x=16+174*s;return repeat(3,k=>'<ellipse cx="'+(x+(k%2?2.6:-2.6)*s).toFixed(1)+'" cy="'+(94-77*s+(22+k*16)*s).toFixed(1)+'" rx="'+(1.8*s).toFixed(1)+'" ry="'+(2.8*s).toFixed(1)+'" fill="#d9f2a0"/>')})+
 repeat(5,k=>{const s=[1,.7,.49,.34,.24][k],x=16+174*s;return path('M'+(x-1.6*s)+' '+(94+24*s)+'V'+(94-80*s)+'H'+(x+1.6*s)+'V'+(94+24*s)+'Z')})+line(1.6,'M190 14L57.8 74.8')+
 at(20,136,1,appleTree)+at(54,144,1.15,appleTree)+at(90,148,.95,appleTree),
 path('M0 104H200V108H0Z')+at(14,46,.95,pine)+at(36,66,.62,pine)+at(186,46,.95,pine)+at(164,66,.62,pine)+at(100,104,.85,capitol)+
 '<g opacity=".3" transform="matrix(1 0 0 -.6 0 172.8)">'+at(100,104,.85,capitol)+at(14,46,.95,pine)+at(36,66,.62,pine)+at(186,46,.95,pine)+at(164,66,.62,pine)+'</g>'+line(1.6,'M30 116H80M120 116H170M50 124H150M70 132H130','var(--paper)')+path('M0 150V140Q50 134 100 138T200 136V150Z'),
 distant(path('M0 92L26 70 44 76 66 50 80 58 98 36 112 46 130 28 148 48 164 40 184 58 200 52V112H0Z'))+path('M0 108L16 96 30 98 50 74 62 80 84 52 96 60 112 40 128 58 140 50 160 72 176 66 200 84V112H0Z')+snow('M76 62L84 52 96 60 112 40 128 58 140 50 152 63 144 60 138 65 130 61 122 66 114 56 106 64 98 62 90 66 84 60Z')+snow('M124 33L130 28 140 41 134 38 128 42Z')+sea+
 '<g stroke="var(--paper)" stroke-width="3" stroke-linejoin="round">'+path('M36 124H168L160 138H50Z')+'</g>'+'<g fill="#fffdf3" stroke="currentColor" stroke-width="2" stroke-linejoin="round">'+path('M50 124V114H152V124Z')+path('M66 114V106H140V114Z')+path('M70 106V100H94V106Z')+'</g>'+path('M112 106V93H125L123 106Z')+path(repeat(13,i=>'M'+(55+i*7.4)+' 117h4v3.5h-4Z')+repeat(9,i=>'M'+(72+i*7.4)+' 108.5h4v3h-4Z')+'M74 102h16v2.4H74Z')+cut('M170 128h24l-6 2h-18ZM174 134h24l-6 2h-16Z'),
 at(0,22,1,distant(skyline))+path('M116 112Q123 98 123.8 84L124.2 46H127.8L128.2 84Q129 98 136 112ZM111 46Q111 40 118 39H134Q141 40 141 46Q141 51 134 52H118Q111 51 111 46ZM118 39L121 33H131L134 39ZM124 33V21H128V33ZM122.6 23H129.4V17H122.6ZM125 17L126 0 127 17Z')+cut('M112 45H140V47.4H112Z')+
 path('M0 112V94H14V82H28V98H38V74H52V90H62V70H76V88H86V80H100V96H110V112ZM142 112V90H152V78H164V92H172V84H186V96H200V112Z')+cut('M66 76h2v32h-2ZM42 80h2v26h-2ZM156 84h2v24h-2Z')+
 '<g fill="#fffdf3" stroke="currentColor" stroke-width="2" stroke-linejoin="round">'+path('M138 112V106Q160 92 182 106V112Z')+path('M37 110V76L22 110ZM40 110V80L54 110Z')+'</g>'+line(1.4,'M150 112V100M160 112V97M170 112V100')+sea+path('M20 113H56L51 119H26Z'),
 path('M50 130V30H76V130ZM53 30V16H73V30ZM52 16L54 7 56 16ZM70 16L72 7 74 16ZM58.5 16L60 11 61.5 16ZM64.5 16L66 11 67.5 16ZM108 130V30H134V130ZM111 30V16H131V30ZM110 16L112 7 114 16ZM128 16L130 7 132 16ZM116.5 16L118 11 119.5 16ZM122.5 16L124 11 125.5 16ZM76 130V62H108V130ZM76 62L92 50 108 62ZM91 50L92 44 93 50Z')+
 cut('M78.5 130V110Q81.5 104 84.5 110V130ZM89 130V108Q92 102 95 108V130ZM99.5 130V110Q102.5 104 105.5 110V130ZM80 94V84Q82 81 84 84V94ZM90 94V82Q92 79 94 82V94ZM100 94V84Q102 81 104 84V94ZM55 56V38Q58 33 61 38V56ZM65 56V38Q68 33 71 38V56ZM113 56V38Q116 33 119 38V56ZM123 56V38Q126 33 129 38V56ZM59 92V74Q63 68 67 74V92ZM117 92V74Q121 68 125 74V92ZM50 60H76V62H50ZM108 60H134V62H108ZM50 98H134V100H50ZM58 130V114Q63 108 68 114V130ZM116 130V114Q121 108 126 114V130Z')+
 path('M0 130V100H44V130ZM138 130V98H200V130Z')+tint('#3f9c8a','M-2 100L4 88H40L46 100ZM136 98L142 86H202V98Z')+path('M8 88V80H12V88ZM30 88V82H34V88ZM160 86V78H164V86ZM186 86V80H190V86Z')+cut(repeat(4,i=>'M'+(5+i*10)+' 106h5v7h-5ZM'+(5+i*10)+' 118h5v7h-5Z')+repeat(6,i=>'M'+(142+i*10)+' 104h5v7h-5ZM'+(142+i*10)+' 116h5v7h-5Z'))+
 path('M40 134H144V130H40ZM0 138H200V150H0Z')+cut(repeat(10,i=>'M'+(i*20+(i%2)*6)+' 142h12v2H'+(i*20+(i%2)*6)+'Z')),
 distant(path('M0 150V56Q30 50 72 52H114Q150 48 200 54V150Z'))+repeat(5,i=>at([8,24,42,170,188][i],[34,40,36,34,30][i],[.36,.28,.3,.32,.38][i],pine))+
 '<g fill="#fffdf3" stroke="currentColor" stroke-width="2" stroke-linejoin="round">'+path('M118 52V40H152V52Z')+'</g>'+path('M115 41L124 32H146L155 41ZM140 32V26H144V32Z')+path(repeat(4,i=>'M'+(122+i*7)+' 44h4v4.5h-4Z'))+
 snow('M74 54H114Q116 90 124 126H64Q72 90 74 54Z')+snow('M80 55L87 47H101L108 55Z')+'<g opacity=".3">'+line(1.3,'M79 58Q77 92 70 124M86 58Q85 92 80 124M93 58V124M100 58Q101 92 106 124M108 58Q110 92 117 124')+'</g>'+
 path('M0 150V68Q18 64 32 78Q44 96 54 150ZM200 150V62Q178 64 162 86Q150 108 146 150Z')+'<g fill="#fffdf3" opacity=".92">'+repeat(9,i=>'<circle cx="'+[58,70,82,94,106,118,130,76,112][i]+'" cy="'+[128,124,121,120,121,124,128,130,130][i]+'" r="'+[7,9,10,11,10,9,7,8,8][i]+'"/>')+'</g>'+path('M54 150V136Q94 128 146 136V150Z')+cut('M64 142h30l-6 2H64ZM104 146h32l-6 2h-26Z')+
 repeat(2,i=>at([10,184][i],[50,44][i],[.5,.56][i],pine)),
 distant(path('M0 104L34 84 62 56 80 38 90 31 100 30 112 40 132 60 162 82 200 96V112H0Z'))+snow('M66 52L80 38 90 31 100 30 112 40 126 54 116 50 110 56 102 48 96 56 88 48 80 56 74 50Z')+path('M0 112V100Q16 95 32 101Q46 106 58 112Z')+sea+
 '<g fill="#2f8a5f">'+path('M152 112V12H156V112ZM164 112V12H168V112ZM152 12H168V16H152ZM152 40H168V43H152ZM60 106V56H62V106ZM66 106V56H68V106ZM60 56H68V58H60ZM0 96.7L200 69.6V78.6L0 99.7Z')+'</g>'+line(1.2,'M156 16L164 40M164 16L156 40','#2f8a5f')+line(.9,'M0 98.2'+repeat(25,k=>{const x=(k+1)*8,y=96.7-.1355*x,th=3+6*x/200;return 'L'+x+' '+(k%2?y+1:y+th-1).toFixed(1)}),'var(--paper)')+
 line(2.2,'M160 12Q112 120 64 56M160 12Q182 50 204 66M64 56Q40 86-4 94','#2f8a5f')+line(1,repeat(14,i=>{const x=70+i*6,t=(160-x)/96,y=12*(1-t)**2+240*t*(1-t)+56*t*t;return 'M'+x+' '+y.toFixed(1)+'V'+(75+(160-x)*13/96).toFixed(1)}),'#2f8a5f')+path('M150 112H170V116H150Z')
)
ids.push('manchester')
const r_trafford=(()=>{
 const f=n=>n.toFixed(1),P=Math.PI,sp=(v,k)=>Math.sign(v)*Math.abs(v)**k
 const pt=([cx,cy,rx,ry,k],a)=>f(cx+rx*sp(Math.cos(a),k))+' '+f(cy+ry*sp(Math.sin(a),k))
 const arc=(e,a0,a1,n=60)=>Array.from({length:n+1},(_,i)=>pt(e,a0+(a1-a0)*i/n))
 const mix=(e,g,t)=>e.map((v,i)=>v+(g[i]-v)*t)
 const zig=(a,b,a0,a1,n)=>repeat(n,i=>'M'+pt(i%2?b:a,a0+(a1-a0)*i/n)+'L'+pt(i%2?a:b,a0+(a1-a0)*(i+1)/n))
 const O=[100,70,128,27,1],I=[107,73,94,17,.8],T=[100,70,128,40,1],G=[100,140,128,0,1],W=t=>mix(O,G,t)
 const full=e=>'M'+arc(e,0,2*P,96).join('L')+'Z'
 const wall=(a,b)=>'M'+arc(a,0,P).join('L')+'L'+arc(b,P,0).join('L')+'Z'
 const span=(e,a0=1.13,a1=1.87)=>'M'+arc(e,P*a0,P*a1,40).join('L')
 const S=[107,90,70,6,.6]
 const stripes=repeat(5,i=>{const x0=107+(i*2-4.5)*8.6,x1=106+(i*2-4.5)*11;return 'M'+f(x0)+' 80H'+f(x0+8.6)+'L'+f(x1+11)+' 96H'+f(x1)+'Z'})
 return line(2.6,'M'+arc(T,P*1.06,P*1.94).join('L')+zig(O,T,P*1.06,P*1.94,22))+
  tint('#ce3419',full(I))+line(1,[.12,.24,.36,.62,.74].map(t=>span(mix(I,S,t))).join(''),'var(--paper)')+line(2.4,span(mix(I,S,.49)))+
  tint('#3f9c5a','M20 96Q32 84 49 80H165Q181 84 193 96Z')+tint('#6cc07a',stripes)+
  '<path fill-rule="evenodd" d="'+full(O)+full(I)+'"/>'+line(1,span(mix(O,I,.4),1.06,1.94)+span(mix(O,I,.82),1.06,1.94)+zig(mix(O,I,.4),mix(O,I,.82),P*1.06,P*1.94,34),'var(--paper)')+
  path(wall(O,G))+tint('#ce3419',wall(W(.14),W(.44)))+line(1.6,repeat(30,i=>{const a=P*(i+.5)/30;return 'M'+pt(W(.14),a)+'L'+pt(W(.44),a)}))+
  line(1.3,repeat(38,i=>{const a=P*(i+.5)/38;return 'M'+pt(W(.58),a)+'L'+pt(G,a)}),'var(--paper)')+cut(wall(W(.48),W(.52)))+
  path('M0 136H200V150H0Z')+cut('M0 140H200V141.5H0Z')
})()
art.push(distant(path('M23 136V32H19V10H31V32H33V136ZM29 10V0H30.6V10ZM181 136L183 24H188L190 136ZM182 25H189V21H182Z'))+r_trafford)
ids.push('vancouver-wa')
const r_fort=(()=>{
 // Fort Vancouver: the palisade, its corner bastion, the Chief Factor's house, a flag, and Mount Hood behind
 const posts=(x0,x1,base,h)=>repeat(Math.round((x1-x0)/6),i=>{const x=x0+i*6;return 'M'+x+' '+base+'V'+(base-h)+'L'+(x+3)+' '+(base-h-5)+'L'+(x+6)+' '+(base-h)+'V'+base+'Z'})
 const bastion=path('M-17 0V-34H17V0Z')+path('M-21-34V-56H21V-34Z')+path('M-25-56L0-76 25-56Z')+path('M-1-76V-82H1V-76Z')
  +cut('M-12-46h5v6h-5ZM-2-46h5v6h-5ZM8-46h5v6h-5ZM-4-20h8v11h-8Z')
 const house=path('M-34 0V-22H34V0Z')+path('M-38-22L-28-36H28L38-22Z')+path('M-10-36V-42H-4V-36ZM6-36V-42H12V-36Z')
  +cut(repeat(5,i=>'M'+(-29+i*12)+'-17h6v9h-6Z'))+line(1.6,'M-34-4H34','var(--paper)')
 return distant(path('M0 104L40 86 70 60 92 38 100 32 110 40 132 62 162 84 200 100V112H0Z'))
  +snow('M78 52L92 38 100 32 110 40 122 52 114 48 108 54 101 46 95 54 88 47Z')
  +path('M0 112Q100 104 200 112V150H0Z')
  +at(82,100,1,house)
  +path('M131 100V46H133V100Z')+tint('#c8102e','M133 47H150V58H133Z')
  +path(posts(0,150,122,20))+line(1.6,'M0 114H150','var(--paper)')
  +at(170,126,1,bastion)
  +cut('M0 136H200V137.5H0Z')+cut(repeat(6,i=>'M'+(8+i*33)+' 143h14l-4 2H8Z'))
})()
art.push(r_fort)

ids.push('new-hampshire')
art.push(distant(path('M0 98L26 74 46 84 80 42 100 58 122 38 150 68 172 58 200 80V114H0Z'))
 +snow('M68 54L80 42 92 52 86 50 80 56 74 51ZM112 47L122 38 133 50 127 48 121 53 116 48Z')
 +path('M0 106Q40 100 70 104V114H0ZM130 104Q170 99 200 104V114H130Z')
 +at(10,64,.72,pine)+at(186,66,.66,pine)
 +sea
 +path('M26 112h16v16H26ZM158 112h16v16h-16Z')
 +tint('#b8321f','M36 112V86H164V112Z')
 +path('M28 88L44 72H156L172 88Z')
 +cut('M34 87.5H166V89.5H34Z'+repeat(8,i=>'M'+(46+i*14.5)+' 94h7v6h-7Z'))
 +line(1.3,repeat(16,i=>'M'+(39+i*8)+' 102V111'),'rgb(0 0 0/.25)'))
ids.push('vermont')
const r_maple=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'+path('M'+(x-1.2)+' '+(y+r-2)+'h2.4v'+(r*.7)+'h-2.4Z')
art.push(distant(path('M0 84Q40 60 90 74T200 66V120H0Z'))
 +path('M0 112Q60 88 120 102T200 96V150H0Z')
 +'<path fill="#fffdf3" d="M106 110V82H138V110ZM102 84L122 68 142 84ZM116 82V56H128V82ZM114 58L122 26 130 58Z"/>'
 +path('M118 110V98Q122 93 126 98V110ZM119.5 66h5v6h-5ZM110 88h5v8h-5ZM129 88h5v8h-5Z')+line(1.2,'M102 84L122 68 142 84M114 58L122 26 130 58','currentColor')
 +r_maple(30,96,13,'#d9542b')+r_maple(52,104,10,'#e8a33a')+r_maple(14,108,9,'#c23a22')+r_maple(78,104,11,'#e07a2e')
 +r_maple(160,98,12,'#e8a33a')+r_maple(182,92,13,'#c23a22')+r_maple(150,112,8,'#d9542b')
 +cut('M0 132Q60 124 120 132T200 128V131Q140 133 120 135T0 135Z'))
ids.push('jersey-city')
const r_oct=(cx,cy,r)=>'M'+Array.from({length:8},(_,k)=>{const a=Math.PI/8+k*Math.PI/4;return (cx+r*Math.cos(a)).toFixed(1)+' '+(cy+r*Math.sin(a)).toFixed(1)}).join('L')+'Z'
art.push(at(0,6,1,distant(skyline))
 +distant(path('M100 112L104 36H118L122 112ZM110.4 36V8H111.6V36Z'))
 +sea
 +path('M0 128H200V150H0Z')+cut('M0 131H200V132.4H0Z'+repeat(13,i=>'M'+(4+i*16)+' 131v8h1.4v-8Z'))
 +path('M44 128L52 98H58L66 128ZM48 120H62')
 +path(r_oct(55,74,27))+cut(r_oct(55,74,22))+path(r_oct(55,74,19.5))+cut(r_oct(55,74,17.5))
 +line(2.4,'M55 74V61M55 74L64 78')+'<circle cx="55" cy="74" r="2.4"/>'
 +line(1.4,repeat(12,i=>{const a=i*Math.PI/6;return 'M'+(55+15*Math.cos(a)).toFixed(1)+' '+(74+15*Math.sin(a)).toFixed(1)+'L'+(55+12.6*Math.cos(a)).toFixed(1)+' '+(74+12.6*Math.sin(a)).toFixed(1)})))
ids.push('indiana')
const r_tier=(w,y,h)=>'M'+(100-w)+' '+y+'V'+(y-h)+'H'+(100+w)+'V'+y+'Z'
const r_roof=(w,y)=>'M'+(100-w-9)+' '+(y+1)+'L'+(100-w)+' '+(y-5)+'H'+(100+w)+'L'+(100+w+9)+' '+(y+1)+'Z'
art.push(distant(path('M0 104H200V120H0Z'+repeat(20,i=>'M'+(i*10)+' 104v-8h8v8Z')))
 +path(r_tier(30,118,22)+r_roof(30,96)+r_tier(24,92,15)+r_roof(24,77)+r_tier(18,73,12)+r_roof(18,61)+r_tier(12,57,9)+r_roof(12,48)+'M99 43V26H101V43Z')
 +cut(repeat(3,j=>{const w=[30,24,18][j],y=[110,87,69][j],h=[6,4,3][j];return 'M'+(102-w)+' '+(y-h)+'H'+(98+w)+'V'+y+'H'+(102-w)+'Z'}))
 +line(1.2,repeat(9,i=>'M'+(76+i*6)+' 104V116')+repeat(7,i=>'M'+(82+i*6)+' 82V91'),'currentColor')
 +path('M150 118V30H152.4V118Z')+path('M152 32Q166 27 186 34V60Q166 53 152 58Z')
 +cut(repeat(12,k=>{const c=k%4,r=(k/4|0);const x0=152+c*8.5,yOff=(c*8.5)*(c*8.5-34)*.006;return (c+r)%2?'':'M'+x0.toFixed(1)+' '+(32.6+r*8.6+yOff).toFixed(1)+'h8.5v8.6h-8.5Z'}))
 +path('M0 118H200V150H0Z')+cut('M0 124H200V125.6H0ZM0 141H200V142.6H0Z')
 +'<path fill="var(--paper)" d="'+repeat(50,k=>((k%25+(k/25|0))%2)?'':'M'+(k%25*8)+' '+(127+(k/25|0)*4)+'h8v4h-8Z')+'"/>')
ids.push('mountain-view')
art.push(distant(path('M0 96Q30 72 60 84T120 70T200 82V118H0Z'))
 +path('M12 114Q14 58 100 54Q186 58 188 114Z')
 +line(1.4,repeat(13,i=>{const x=24+i*12.7,t=(x-100)/88,top=55+40*t*t;return 'M'+x.toFixed(1)+' '+(top+2).toFixed(1)+'V114'}),'var(--paper)')
 +cut('M88 114V92Q100 86 112 92V114Z')+line(1,'M100 88V114','currentColor')
 +path('M0 114H200V150H0Z')+cut(repeat(6,i=>'M'+(6+i*34)+' 131h20v2.4h-20Z'))+cut('M0 120H200V121.4H0Z'))
ids.push('cupertino')
const r_ell=(cx,cy,rx,ry,a0,a1,n=48)=>Array.from({length:n+1},(_,k)=>{const a=a0+(a1-a0)*k/n;return (cx+rx*Math.cos(a)).toFixed(1)+' '+(cy+ry*Math.sin(a)).toFixed(1)})
art.push(distant(path('M0 88Q50 60 110 76T200 70V110H0Z'))
 +path('M0 100Q100 90 200 100V150H0Z')
 +'<path fill="#fffdf3" fill-rule="evenodd" d="M'+r_ell(100,104,84,24,0,2*Math.PI).join('L')+'ZM'+r_ell(100,103,60,14,0,2*Math.PI).join('L')+'Z"/>'
 +tint('#cfe9e2','M'+r_ell(100,104,84,24,0,Math.PI).join('L')+'L'+r_ell(100,112,84,24,Math.PI,0).join('L')+'Z')
 +line(1,repeat(23,i=>{const a=(i+.5)*Math.PI/23,x=100+84*Math.cos(a),y=104+24*Math.sin(a);return 'M'+x.toFixed(1)+' '+y.toFixed(1)+'v8'}),'currentColor')
 +line(1.4,'M'+r_ell(100,104,84,24,0,2*Math.PI).join('L')+'ZM'+r_ell(100,103,60,14,0,2*Math.PI).join('L')+'Z','currentColor')
 +'<g fill="#6cc07a">'+repeat(11,i=>'<circle cx="'+(52+i*9.6)+'" cy="'+(99+(i%2)*4)+'" r="4.2"/>')+'</g>'+repeat(6,i=>'<circle cx="'+(8+i*6)+'" cy="'+(96-(i%2)*4)+'" r="5"/><circle cx="'+(170+i*6)+'" cy="'+(94-(i%2)*4)+'" r="5"/>')
 +repeat(7,i=>'<circle cx="'+(8+i*30+(i%2)*6)+'" cy="'+(138+(i%2)*4)+'" r="7"/>'))
ids.push('palo-alto')
const r_palm=(x,y,h,lean)=>line(2.6,'M'+x+' '+y+'Q'+(x+lean*.3)+' '+(y-h*.6)+' '+(x+lean)+' '+(y-h),'currentColor')
 +at(x+lean,y-h,1,line(2.4,'M0 0Q-9-6-17 1M0 0Q-6-9-14-11M0 0Q2-11 9-13M0 0Q9-6 17 1M0 0Q8-2 13 8M0 0Q-8-2-13 8','currentColor'))
art.push(distant(path('M0 100Q60 80 120 92T200 86V120H0Z'))
 +path('M92 114V50H112V114Z')+path('M89 52V34H115V52Z')+cut('M93 37h4v11h-4ZM100 37h4v11h-4ZM107 37h4v11h-4Z')
 +path('M90 34.5H114V31H90Z')+tint('#c4532c','M93 31Q93 20 102 15Q111 20 111 31Z')+path('M101 15V8H103V15ZM100 9h4v2h-4Z')
 +cut('M96 60h3v40h-3ZM105 60h3v40h-3Z')
 +r_palm(24,124,52,-6)+r_palm(56,124,44,4)+r_palm(150,124,46,-4)+r_palm(180,124,54,6)
 +path('M0 112H200V150H0Z')+cut(repeat(10,i=>'M'+(6+i*20)+' 128V120Q'+(13+i*20)+' 113 '+(20+i*20)+' 120V128Z'))+cut('M0 116H200V117.4H0Z'))
ids.push('vashon-island')
art.push(distant(path('M60 104L104 52 116 46 128 54 168 104Z'))
 +snow('M96 62L104 52 116 46 128 54 136 64 126 60 118 66 110 58 102 66Z')
 +path('M0 106Q90 98 200 106V114H0Z')+sea
 +path('M8 150V60Q4 40 0 30V0H70V22Q62 34 58 58V150Z')
 +at(48,0,1,path('M-8 0Q8 20 30 28L28 32Q4 24-12 4Z'))
 +cut('M18 46q4-14 2-30M40 28q-4 20 2 36M24 92q4 16 2 36M46 104q-4 12 0 28')
 +at(0,-26,1,'<g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><circle cx="88" cy="112" r="15"/><path d="M88 112L79 84M58 92H80M72 80Q79 77 84 82Q86 86 82 88"/></g>'
 +line(1,'M88 97V127M73 112H103M77.4 101.4 98.6 122.6M77.4 122.6 98.6 101.4','currentColor')
 +'<circle cx="88" cy="112" r="2.6"/>'))
ids.push('bainbridge-island')
art.push(distant(path('M0 104V84H8V70H16V88H22V62H30V80H36V66H44V104ZM60 104V90H70V78H80V96H88V72H98V104ZM150 104V86H160V74H168V92H178V82H190V104Z'))
 +distant(path('M112 104L115 56H117L120 104ZM106 56H126L122 52H110ZM113 52L116 34 119 52Z'))
 +sea
 +path('M24 116L32 128H170L180 116Z')
 +path('M36 116V104H168V116Z')+path('M52 104V94H152V104Z')+path('M84 94V86H120V94Z')+path('M98 86V78H106V86Z')
 +tint('#2f8a4e','M36 112H168V116H36Z')
 +cut(repeat(16,i=>'M'+(41+i*7.8)+' 107h4.6v3h-4.6Z')+repeat(11,i=>'M'+(57+i*8.6)+' 97h5v3h-5Z')+'M88 88h28v3H88Z')
 +cut('M10 132q14-4 28 0t28 0M150 132q14-4 28 0t28 0'))

const palettes=['115933 b8eac8','194bb4 c3deff','983806 ffd2ae','143b74 aae5ef','253040 e1e5ff']
const months=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC']
function mark(visit){
 const date=/^\d{4}-(0[1-9]|1[0-2])$/.test(visit?.when)?months[visit.when.slice(5)-1]+' '+visit.when.slice(0,4):'VISITED'
 return `<svg class="ps-mark" viewBox="0 0 220 170" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="5">${repeat(4,i=>at(0,67+i*14,1,path('M-5 0q14-10 29 0t29 0t29 0t29 0')))}<circle cx="158" cy="88" r="55"/><circle cx="158" cy="88" r="47" stroke-width="2"/><path d="M118 71H198M118 103H198"/></g><g fill="currentColor" text-anchor="middle" font-family="monospace" font-weight="bold"><text x="158" y="94" font-size="${date.length>7?17:18}">${date}</text><text x="158" y="64" font-size="15">POST</text><text x="158" y="122" font-size="17">★</text></g></svg>`
}
function html(id,place={}){
 const i=ids.indexOf(id)
 const hash=Array.from(id).reduce((h,c)=>(31*h+c.codePointAt(0))>>>0,0)
 const [ink,paper]=palettes[[1,3,4,2,0,1,4,0,2,0,1,2,1,2,3,0,4,2,1,2,3,4,0,1,3,2,3,4,0,2,0,4,0,2,2,2,1,3,3,3,0,2,4,3,0,1,4,0,2,3,1,2,1,3,2,4,0,2,3,1,0,3,4,1,2,3,2,0,4,3,1,2,0,1,4,3,0,1,2,3,0,1,4,1,2,0,4,1,3,2,0,3,2,0,3,2,4,1,3,0,2,0,1][i]??hash%palettes.length].split(' ')
 const last=place.visits?.at(-1)
 const pic=`<span class="ps-paper"><svg viewBox="0 0 200 150"><rect width="200" height="150" fill="var(--paper)"/><circle cx="${[1,2,5,7,11,14,42,45,46,49,51,53,57,59,63,64,67,69,73,77,89,92,96,101].includes(i)?161:42}" cy="34" r="21" fill="#fff7cd"/><g fill="currentColor">${art[i]??generic(id,place)}</g><rect x="1" y="1" width="198" height="148" stroke="currentColor" stroke-width="3" fill="none"/></svg></span>`
 return `<span aria-hidden="true" class="ps-kit" style="--paper:#${paper};--ps-ink:#${ink};--ps-angle:${[-4,3,-2,4,-3,2][(i<0?hash:i)%6]}deg">${last&&place.again?'<span class="ps-old">'+pic+mark(last)+'</span>':''}<span class="ps-front">${pic}${last&&!place.again?mark(last):''}</span></span>`
}
const observer=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
 if(isIntersecting){target.classList.add('ps-in');observer.unobserve(target)}
}))
new MutationObserver(records=>records.forEach(r=>r.addedNodes.forEach(node=>{
 if(node.nodeType!==1)return
 if(node.matches('.ps-kit'))observer.observe(node)
 node.querySelectorAll('.ps-kit').forEach(el=>observer.observe(el))
}))).observe(document.documentElement,{subtree:true,childList:true})
function postmark(el,visit){
 const front=(el.closest('.ps-kit')||el).querySelector('.ps-front')
 if(!front)return
 front.querySelector('.ps-mark')?.remove()
 front.insertAdjacentHTML('beforeend',mark(visit))
}
function previewAll(on){
 document.querySelectorAll('.ps-front').forEach(front=>{
 if(!on)front.querySelector('.ps-preview')?.remove()
 else if(!front.querySelector('.ps-mark')){
 front.insertAdjacentHTML('beforeend',mark())
 front.lastElementChild.classList.add('ps-preview')
 }
 })
}
window.Stamps={html,postmark,previewAll}
})()
