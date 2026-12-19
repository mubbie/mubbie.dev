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
const art=[
 distant(hills)+sea+at(14,12,1.85,pine)+at(50,58,1,pine)+at(72,39,.65,boat),
 sea+boat+at(9,21,1,palm)+path('M0 108Q55 102 90 150H0Z'),
 sea+path('M0 107V68L10 51 20 68V54H30V66H50V37L67 5 84 37V109H90V84H200V113H0Z')+'<circle cx="67" cy="56" r="13" fill="var(--paper)"/><path d="M67 45v11l8 4" fill="none" stroke="currentColor" stroke-width="3"/>',
 path('M0 135V66Q80 57 200 17V150H0Z')+'<g fill="var(--paper)">'+repeat(7,i=>at(i*30,80-i*5,1+i*.07,path('M0 0v-5q10-18 20 0V8H0Zm0 40V29q10-22 20 0v11ZM0 75V61q10-23 20 0v14Z')))+'</g>',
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
art[0]=distant(hills)+path('M0 115V87H22V62H36V103H48V74H67V113H78V88H99V112H124L130 62H115L108 51H153L147 62H138L145 112H159V76H177V90H200V115Z')+sea
art[4]=path('M0 112L78 44 98 46 111 65 157 91 200 105V120H0Z')+sea+at(126,22,.97,palm)+cut('M0 138Q55 101 96 133Q72 123 68 139Q59 122 0 138')
art[5]=sea+path('M0 150V124L76 97V88H69V80H75V45H68V38H74Q76 22 94 18L98 5 103 18Q121 21 123 38H130V45H124V80H130V88H122L138 111H200V150Z')+cut('M95 52H103V70H95ZM72 40H126V43H72ZM75 81H124V84H75ZM82 47H86V78H82Z')
art[6]=path('M0 137V97H14V115H23V75L34 66V125H48V90H61V129H72V106H79V83H85V57H91V36H96L99 1 102 46H106V69H112V93H119V110H126V131H139Q168 110 157 60Q186 87 181 131H200V150H0Z')+cut('M98 58H101V130H98ZM159 77Q174 90 176 117H153Q167 99 159 77Z')
const tower=path('M0 0V-36H8V-30H16V-36H24V-30H32V-36H40V0Z')+cut('M6-23H12V-12H6ZM17-23H23V-12H17ZM28-23H34V-12H28Z')
art[7]='<g opacity=".36">'+hills+'</g>'+path('M0 110L40 89 136 48 200 72V94L147 68 62 116 0 150Z')+at(129,67,.78,tower)+at(22,131,1.65,tower)+path('M51 150Q170 66 200 103V150Z')+cut('M71 150Q168 74 200 110V116Q164 86 83 150Z')+repeat(7,i=>at(99+i*15,113-5*i+i*i*.36,1,path('M0 0V-14H9V0Z')))
const rail=path('M0 0H200V5H0ZM0 24H200V32H0Z')+repeat(12,i=>at(i*17,2,1,'<path stroke="currentColor" stroke-width="3" fill="none" d="M0 0V24M8 0Q-4 12 8 23Q21 12 8 0Z"/>'))
art[8]=path('M0 0H200V13H0Z')+repeat(3,i=>at(13+i*64,15,1,path('M0 135V0H45V135Z')+cut('M10 42V16Q22-3 35 16V42ZM10 135V93Q22 75 35 93V135Z')))+at(0,50,1,rail)+at(0,119,1,rail)
art[9]=distant(hills)+sea+at(0,55,.63,forest)+path('M0 150V131H143V138H121V150H114V138H70V150H63V138H20V150ZM100 131V111L119 96 139 111V131Z')
art[12]+=cut('M74 68L98 44 122 68ZM74 111H122V116H74Z')+path('M96 40H100V70H96Z')
art[13]+='<text x="100" y="69" text-anchor="middle" font-size="24" font-family="serif" font-weight="bold" fill="var(--paper)">SALOON</text>'
art[14]+=at(78,68,.67,boat)
art[15]+=cut('M94 117V99Q100 91 106 99V117Z')
art.push(at(0,39,.72,art[15])+at(111,62,1.3,house+path('M-7 0 21-29 49 0Z'))+at(184,48,1.7,pine))
ids.push('kenya','tanzania','ethiopia','mauritius','south-africa','ghana')
const acacia=path('M42 100L46 66 17 43 48 59 54 39 55 62 82 43 54 70 55 100ZM0 45Q3 30 25 31Q37 14 59 24Q88 20 99 42Q78 51 56 44Q30 53 0 45Z')
const cross=path('M-17-51H17V-17H51V17H17V51H-17V17H-51V-17H-17Z')
const weave=repeat(10,i=>at(i*20,0,1,'<rect width="20" height="14" fill="'+['#137a38','#b9460b'][i%2]+'"/><path fill="#ffcd51" d="M0 7L10 0 20 7 10 14Z"/>'))
art.push(
 at(2,37,.9,acacia)+path('M0 118Q54 110 200 124V150H0ZM99 121L103 85Q103 75 133 77L147 29 143 20 151 25 153 16 156 25 160 17 161 27 173 35 169 40 156 36 146 84 151 122H145L135 93 133 121H128L129 93 113 90 107 121Z')+cut('M111 80h7v6h-7ZM125 81h6v6h-6ZM138 74h5v7h-5Z'),
 path('M0 102L43 79 67 57 80 38 94 33 127 34 144 54 155 75 200 102V150H0Z')+'<path fill="#fffefa" d="M53 75L81 39 94 34 126 35 151 73 124 56 130 70 107 50 90 66 92 53Z"/>'+cut('M0 115Q65 95 200 119V129Q75 109 0 123Z')+at(5,84,.64,acacia),
 '<g transform="translate(100 75) rotate(-14)"><rect x="-65" y="-65" width="130" height="130" fill="currentColor"/><g fill="var(--paper)">'+cross+'</g>'+at(0,0,.79,cross)+'<g fill="var(--paper)">'+at(0,0,.63,cross)+'</g>'+at(0,0,.37,cross)+'</g>',
 '<rect y="96" width="200" height="54" fill="#48cfcc"/>'+path('M0 104L43 86 62 65 70 42 84 36 95 42 109 38 119 44 125 71 146 90 200 105Z')+cut('M63 79L79 45 73 72ZM15 116H129L70 120ZM63 132H180L105 136Z')+at(156,62,.9,palm),
 path('M0 101L19 81 34 76 47 43 59 46 72 42 130 42 138 50 145 78 162 62 186 95 200 106V114H0Z')+cut('M45 77L54 50 56 69ZM126 51L138 84 128 72Z')+sea+repeat(12,i=>at(i*17,101-i%4*3,1,path('M0 12V0H12V12Z'))),
 weave+at(0,136,1,weave)+path('M100 17L107 34 126 35 111 46 116 63 100 53 84 63 89 46 74 35 93 34ZM35 65H165V76H157V123H172V129H28V123H43V76H35ZM72 123H128V83H72Z')+cut('M48 71H152V75H48Z')
)
function generic(id,place){
 const name=String(place.name||id).trim()
 const initials=name.split(/\s+/).slice(0,3).map(w=>Array.from(w)[0]).join('')
 const code=Array.from(String(place.code||initials).toUpperCase()).slice(0,4).join('')
 const escape=t=>t.replaceAll('&','&amp;').replaceAll('<','&lt;')
 return '<g text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="900"><text x="100" y="91" font-size="'+(code.length>3?58:72)+'">'+escape(code)+'</text><rect x="8" y="103" width="184" height="39"/><text x="100" y="131" font-size="25" fill="var(--paper)" '+(name.length>10?'textLength="165" lengthAdjust="spacingAndGlyphs"':'')+'>'+escape(name)+'</text></g>'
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
 distant(hills)+repeat(4,i=>at(0,94+i*16,1,path('M0 0Q50-14 100 0T200 0V11Q150 25 100 11T0 11Z')))+at(15,0,1,gate)+'<g transform="translate(185 0) scale(-1 1)">'+gate+'</g>'
)
ids.push('utah','las-vegas','montana','boston-seattle','washington-dc','dallas','denver','arizona','miami','tampa','philadelphia')
const peaks=path('M0 100L24 76 34 82 60 38 72 50 92 18 108 40 120 30 146 66 160 58 182 80 200 72V100Z')
const saguaro=path('M-7 0V-88Q-7-96 0-96Q7-96 7-88V0ZM-7-38H-15Q-21-38-21-44V-66Q-21-72-16-72Q-11-72-11-66V-48H-7ZM7-52H15V-74Q15-80 20-80Q25-80 25-74V-52Q25-44 17-44H7Z')
const minaret=h=>path('M-4 0V-'+h+'H4V0Z')+'<path fill="#fffdf3" stroke="currentColor" stroke-width="2" d="M-6-'+h+'Q-9-'+(h+8)+' 0-'+(h+16)+'Q9-'+(h+8)+' 6-'+h+'Z"/>'+path('M0-'+(h+16)+'V-'+(h+20)+'H1V-'+(h+16)+'Z')
art.push(
 path('M56 116C54 90 62 70 66 50C72 30 92 20 110 24C130 30 140 56 140 84L146 116Z')+cut('M74 116C72 96 78 72 86 58C96 44 110 44 118 56C126 70 126 96 124 116Z')+distant(path('M0 104V86H22L28 74H66L72 86H200V104Z'))+path('M0 150V116Q50 104 100 112Q150 100 200 112V150Z')+cut('M0 128Q60 116 120 124T200 124V128Q150 130 120 128T0 132Z'),
 distant(skyline)+path('M34 130L37 50H43L46 130ZM26 48H54L50 36H30ZM32 36V30H48V36ZM39 30L40 2 41 30ZM0 128H200V150H0ZM108 128V100H113V128ZM123 128V100H128V128ZM60 78L118 50 176 78 118 106Z')+'<path fill="none" stroke="var(--paper)" stroke-width="2" d="M70 78L118 55 166 78 118 101Z"/>'+repeat(7,i=>'<circle cx="'+(85+i*11)+'" cy="78" r="4.5" fill="var(--paper)"/>')+tint('#ffdf63','M118 34l2.6 7.4h8l-6.4 4.8 2.4 7.6-6.6-4.6-6.6 4.6 2.4-7.6-6.4-4.8h8Z'),
 '<g opacity=".3" transform="matrix(1 0 0 -1 0 200)">'+peaks+'</g>'+peaks+snow('M52 52L60 38 68 47 63 46 58 52ZM84 30L92 18 101 30 96 28 91 34 88 29ZM114 36L120 30 126 39 121 37Z')+cut('M20 112H90V114H20ZM96 120H130V122H96Z')+at(4,62,.8,pine)+path('M0 150V130Q40 122 80 134Q130 126 200 132V150Z')+at(142,134,1,path('M5 0L5-8Q0-9 0-14Q0-20 4-22Q8-31 18-31Q30-29 40-22Q46-20 45-10L44 0H41L40-7H35L34 0H31L30-8H16L15 0H12L11-8Q8-6 8-2V0ZM5-22L3-26 6-24Z')),
 distant(path('M0 86L26 70 40 76 80 40 108 62 122 56 150 72 176 62 200 70V86Z'))+snow('M70 49L80 40 91 50 85 48 80 53 75 48Z')+path('M0 86H200V150H0Z')+cut('M88 86H92L150 150H30Z')+path('M89.6 90h.8v3h-.8ZM89.4 97h1.2v5h-1.2ZM89 108h2v8h-2ZM88.4 124h3.2v13h-3.2Z')+'<g stroke="var(--paper)" stroke-width="2.5">'+path('M166 150V70H170V150Z')+at(150,40,1,path('M0 5Q9 0 18 3Q27 0 36 5Q39 28 18 41Q-3 28 0 5Z'))+'</g>'+at(150,40,1,tint('#db5423','M3 8Q10 4 18 6.5Q26 4 33 8L33.5 13H2.5Z')+'<text x="18" y="33" text-anchor="middle" font-size="17" font-family="DM Sans, sans-serif" font-weight="900" fill="var(--paper)">90</text>'),
 path('M24 126L27 30 31 22 35 30 38 126ZM58 126V100H178V126ZM92 100V90H144V100ZM98 90V72H138V90ZM96 72Q98 44 118 40Q138 44 140 72ZM114 40V30H122V40ZM117 30L118 22 119 30ZM0 126H200V150H0Z')+repeat(6,i=>cut('M'+(101+i*6)+' 76h2v11h-2Z'))+repeat(8,i=>cut('M'+(64+i*7+(i>3?80:0))+' 106h3v12h-3Z'))+cut('M108 126V112Q118 102 128 112V126ZM20 134H180V140H20Z'),
 at(0,18,1,distant(skyline))+path('M100 126V50H118V126ZM124 126V54L136 34 146 60V126ZM160 126V76L172 68 184 76V126ZM38 126V58H48V126ZM0 126H200V150H0Z')+'<circle cx="43" cy="44" r="17"/>'+'<path fill="none" stroke="var(--paper)" stroke-width="1.6" d="M27 38H59M26 46H60M29 54H57M43 27V61M35 29Q30 44 35 59M51 29Q56 44 51 59M103 53H115V123H103Z"/>',
 distant(path('M0 96L30 60 46 72 74 34 96 58 112 46 140 76 164 40 200 76V100H0Z'))+snow('M66 45L74 34 82 45 77 43 73 48 70 43ZM156 51L164 40 172 51 167 49 163 54 160 49Z')+path('M0 128V92H14V78H30V100H40V70H56V90H66V60H80V96H88V56Q88 40 101 40Q114 40 114 56V96H120V36H136V88H146V66H160V96H172V80H186V100H200V128Z')+cut('M126 42h4v40h-4ZM93 58H109V61H93Z')+path('M0 126H200V150H0Z'),
 distant(path('M0 70H50L58 78H96L102 70H150L156 80H200V100H0Z'))+path('M0 150V84H28L34 92H62L70 104H86L92 116H100V150ZM200 150V88H170L164 96H140L132 108H118L112 120H106V150Z')+cut('M0 100H64V103H0ZM0 120H90V123H0ZM200 104H138V107H200ZM200 126H110V129H200Z')+'<g stroke="var(--paper)" stroke-width="3">'+at(164,150,1.05,saguaro)+'</g>',
 path('M64 118V58H164V118ZM104 58V34H110V28H118V34H124V58ZM0 118H200V121H0ZM0 134H200V150H0Z')+tint('#ff6f9c','M111 6H117V56H111Z')+cut('M64 76H164V78H64ZM64 96H164V98H64Z')+repeat(6,i=>cut('M'+(72+i*10+(i>2?40:0))+' 62h6v10h-6ZM'+(72+i*10+(i>2?40:0))+' 82h6v10h-6Z'))+'<circle cx="114" cy="67" r="4" fill="var(--paper)"/><circle cx="114" cy="87" r="4" fill="var(--paper)"/>'+cut('M108 118V104Q114 96 120 104V118ZM0 140Q50 136 100 140T200 140V142Q150 138 100 142T0 142Z')+at(6,40,.7,palm),
 path('M18 112V82H150V112Z')+at(30,82,1,minaret(22))+at(62,82,1,minaret(30))+at(100,82,1,minaret(40))+at(138,82,1,minaret(28))+repeat(9,i=>cut('M'+(24+i*14)+' 108V96Q'+(28+i*14)+' 89 '+(32+i*14)+' 96V108Z'))+sea+at(156,112,1,path('M0 0H40L35 8H6Z')+'<g fill="#fffdf3" stroke="currentColor" stroke-width="1.6">'+path('M6-6Q13-10 20-6V-22Q13-26 6-22Z')+path('M22-6Q29-10 36-6V-26Q29-30 22-26Z')+'</g>'+path('M28-30V-38H33V-35H29Z')),
 path('M14 126V88H186V126ZM10 88L16 82H184L190 88ZM86 88V48H114V88ZM89 48V36H111V48ZM92 36V26Q100 16 108 26V36ZM98 22L100 4 102 22ZM0 126H200V150H0Z')+'<circle cx="100" cy="62" r="7" fill="var(--paper)"/><path d="M100 57v5l4 2" fill="none" stroke="currentColor" stroke-width="2"/>'+cut('M97 46V40Q100 37 103 40V46ZM96 88V76Q100 71 104 76V88Z')+repeat(10,i=>cut('M'+(22+i*16+(i>4?32:0))+' 93h6v9h-6ZM'+(22+i*16+(i>4?32:0))+' 110h6v9h-6Z'))+at(40,104,1,'<g stroke="var(--paper)" stroke-width="3">'+path('M-4 0h8v5Q14 6 15 16Q16 30 21 36H-21Q-16 30-15 16Q-14 6-4 5Z')+'</g>'+cut('M3 14l-2 6 3 5-2 7 1.5 .4 2-7-3-5 2-6Z'))
)
ids.push('seabrook','port-townsend','roslyn','forks','shelton','odessa','soap-lake','langley','elbe','orlando')
const cottage=path('M0 0V-30H40V0ZM-5-30L20-52 45-30Z')+cut('M3-16H37V0H3ZM17-42h6v7h-6ZM6-27h7v6H6ZM27-27h7v6h-7Z')+path('M3-16h3V0H3ZM18-16h4V0h-4ZM34-16h3V0h-3ZM3-7H37V-5H3Z')
const loco=path('M10-14V-36H62V-14ZM16-36L13-50H27L24-36ZM36-36Q36-44 42-44Q48-44 48-36ZM62-14V-50H92V-14ZM58-50H96V-55H58ZM10-22L-2-4H10ZM2-14H94V-8H2Z')+cut('M68-45h18v12H68Z')+'<g stroke="var(--paper)" stroke-width="2"><circle cx="30" cy="-7" r="9"/><circle cx="52" cy="-7" r="9"/><circle cx="80" cy="-5" r="6"/><circle cx="12" cy="-4" r="4"/></g>'+'<path stroke="var(--paper)" stroke-width="2" d="M30-7H52"/>'
art.push(
 sea+path('M0 113Q30 96 64 106Q110 94 150 104Q178 98 200 104V113Z')+at(14,102,.9,cottage)+at(80,100,1.1,cottage)+at(150,103,.85,cottage)+'<path fill="none" stroke="currentColor" stroke-width="2" d="M58 104L54 90M62 104V88M66 104L70 91M134 102L130 89M138 102V87M142 102L146 90"/>',
 sea+path('M10 112V54H62V112ZM60 112V44H80V112ZM58 44L70 16 82 44ZM69 16V8H71V16ZM84 112V64H128V112ZM82 64H130V59H82Z')+repeat(8,i=>cut('M'+(16+i%4*11)+' '+(72+(i>3?22:0))+'v-8q3-5 6 0v8Z'))+cut('M66 54h8v10h-8ZM66 76h8v10h-8ZM90 72h8v10h-8ZM104 72h8v10h-8ZM118 72h6v10h-6ZM90 92h8v10h-8ZM104 92h8v10h-8ZM12 100H128V103H12Z')+at(98,40,.62,boat),
 distant(hills)+path('M16 122V62H52V56H76V62H112V122ZM0 122H200V150H0Z')+cut('M16 70H112V73H16ZM22 84H54V110H22ZM74 84H106V110H74ZM58 88H70V122H58ZM20 132H200V134H20Z')+'<g fill="none" stroke="currentColor" stroke-width="5"><path d="M140 122L154 46M172 122L158 46M146 98H166M150 74H162M158 46L196 122"/><circle cx="156" cy="38" r="10" stroke-width="4"/></g>'+path('M154 30h4v16h-4Z'),
 '<circle cx="52" cy="27" r="18" fill="var(--paper)"/>'+distant(repeat(6,i=>at(16+i*36,42+i%2*12,1.3,pine)))+'<g opacity=".7">'+snow('M0 96Q50 84 100 96T200 92V108Q150 100 100 106T0 108Z')+'</g>'+repeat(4,i=>at(14+i*56,50+i%2*14,1.5,pine))+path('M0 134H200V150H0Z'),
 distant(at(0,40,.63,forest))+path('M100 22L124 52H114L136 84H122L148 118H52L78 84H64L86 52H76ZM94 118h12v10H94ZM0 128H200V150H0Z')+tint('#ffdf63','M100 8l2.6 7.4h8l-6.4 4.8 2.4 7.6-6.6-4.6-6.6 4.6 2.4-7.6-6.4-4.8h8Z')+repeat(12,i=>'<circle cx="'+[96,106,88,112,92,104,80,120,70,98,128,86][i]+'" cy="'+[40,46,62,68,74,78,96,92,110,104,108,112][i]+'" r="3" fill="'+['#ffdf63','#db5423'][i%2]+'"/>')+repeat(6,i=>'<g transform="translate('+[160,176,192,168,184,176][i]+' '+[121,121,121,107,107,93][i]+')"><circle r="7"/><circle r="4" fill="none" stroke="var(--paper)" stroke-width="1.4"/></g>'),
 path('M0 150V104Q100 96 200 106V150Z')+'<path fill="none" stroke="var(--paper)" stroke-width="2.5" d="M0 116Q100 106 200 118M0 130Q100 118 200 132M0 144Q100 132 200 146"/>'+path('M20 104V44H58V104ZM28 44V28H50V44ZM26 28L39 18 52 28Z')+cut('M36 32h6v8h-6ZM24 56H54V58H24Z')+at(110,104,1,snow('M0 0V-32H44V0Z')+path('M-4-32L22-56 48-32Z')+'<path fill="none" stroke="currentColor" stroke-width="3" d="M0-32H44V0H0ZM0-16H44M11-32V0M33-32V0M0-32L11-16M44-32L33-16M11-16L0 0M33-16L44 0"/>'+snow('M15-34L22-46 29-34Z'))+repeat(5,i=>at(164+i*7,104-i%2*2,1,path('M0 0L1-14 2 0ZM-2-14Q1-22 4-14Q1-10-2-14Z'))),
 distant(sea)+path('M0 116V52H24L30 58H54L62 72H74L86 116ZM200 116V60H176L170 66H148L140 80H128L114 116Z')+repeat(8,i=>cut('M'+(5+i*6)+' 61h2.5v22H'+(5+i*6)+'Z'))+repeat(6,i=>cut('M'+(193-i*6)+' 69h2.5v20H'+(193-i*6)+'Z'))+repeat(5,i=>at(16+i*36+(i>1?40:0),116,.9,path('M0 0Q2-8 6-4Q8-10 12-3Q16-7 16 0Z')))+cut('M0 86H64V89H0ZM200 92H134V95H200Z'),
 distant(path('M70 112Q110 90 150 100T200 94V112Z'))+sea+path('M0 112V90Q36 82 64 92L84 112Z')+repeat(3,i=>at(6+i*20,90,.36,house+path('M-7 0 21-29 49 0Z')))+at(30,48,.62,boat)+path('M148 116Q151 100 144 92Q134 86 120 90Q136 76 150 88Q153 84 155 84Q157 84 160 88Q174 76 190 90Q176 86 166 92Q159 100 162 116Z')+cut('M136 118h40v2h-40Z'),
 distant(path('M0 104L50 72 76 40 100 28 126 42 150 70 200 96V110H0Z'))+snow('M74 42L100 28 128 44 118 52 110 46 100 56 92 46 84 52Z')+path('M0 128H200V132H0ZM0 140H200V150H0Z')+repeat(13,i=>at(i*16,132,1,path('M2 0h6v8H2Z')))+'<g fill="#fffdf3" stroke="currentColor" stroke-width="1.5"><circle cx="72" cy="66" r="7"/><circle cx="84" cy="58" r="9"/><circle cx="100" cy="52" r="11"/></g>'+at(52,128,1,loco),
 '<g fill="none" stroke="currentColor"><circle cx="84" cy="56" r="38" stroke-width="4"/><circle cx="84" cy="56" r="29" stroke-width="1.5"/><path stroke-width="1.5" d="M84 18V94M46 56H122M57 29L111 83M111 29L57 83"/><path stroke-width="6" d="M96 112C120 112 150 104 160 84C170 64 160 44 144 44C128 44 120 60 128 74C138 92 170 100 204 70"/><path stroke="var(--paper)" stroke-width="1.4" d="M96 112C120 112 150 104 160 84C170 64 160 44 144 44C128 44 120 60 128 74C138 92 170 100 204 70"/><path stroke-width="2" d="M120 108V112M140 102V112M156 92V112M176 92V112M192 80V112"/></g>'+repeat(12,i=>'<circle cx="'+(84+38*Math.sin(i*Math.PI/6)).toFixed(1)+'" cy="'+(56-38*Math.cos(i*Math.PI/6)).toFixed(1)+'" r="4"/>')+path('M84 56L66 112H72L84 64 96 112H102Z')+'<circle cx="84" cy="56" r="5"/>'+sea+at(-6,44,.66,palm)
)
const palettes=['115933 b8eac8','194bb4 c3deff','983806 ffd2ae','143b74 aae5ef','253040 e1e5ff']
function mark(visit){
 const date=/^\d{4}-\d{2}$/.test(visit?.when)?visit.when:'VISITED'
 return `<svg class="ps-mark" viewBox="0 0 220 170" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="5">${repeat(4,i=>at(0,67+i*14,1,path('M-5 0q14-10 29 0t29 0t29 0t29 0')))}<circle cx="158" cy="88" r="55"/><circle cx="158" cy="88" r="47" stroke-width="2"/><path d="M118 71H198M118 103H198"/></g><g fill="currentColor" text-anchor="middle" font-family="monospace" font-weight="bold"><text x="158" y="94" font-size="18">${date}</text><text x="158" y="64" font-size="15">POST</text><text x="158" y="122" font-size="17">★</text></g></svg>`
}
function html(id,place={}){
 const i=ids.indexOf(id)
 const hash=Array.from(id).reduce((h,c)=>(31*h+c.codePointAt(0))>>>0,0)
 const [ink,paper]=palettes[[1,3,4,2,0,1,4,0,2,0,1,2,1,2,3,0,4,2,1,2,3,4,0,1,3,2,3,4,0,2,0,4,0,2,2,2,1,3,3,3,0,2,4,3,0,1,4,0,2,3,1,2,1,3,2,4,0,2,3,1,0,3][i]??hash%palettes.length].split(' ')
 const last=place.visits?.at(-1)
 const pic=`<span class="ps-paper"><svg viewBox="0 0 200 150"><rect width="200" height="150" fill="var(--paper)"/><circle cx="${[1,2,5,7,11,14,42,45,46,49,51,53,57,59].includes(i)?161:42}" cy="34" r="21" fill="#fff7cd"/><g fill="currentColor">${art[i]??generic(id,place)}</g><rect x="1" y="1" width="198" height="148" stroke="currentColor" stroke-width="3" fill="none"/></svg></span>`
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
