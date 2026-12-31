/* Pointer demos for Mubbie's Notebook.
   Each demo fills a <div data-demo="name"></div>.
   Names: hero, bytes, number, two, copy, step, past, free, alias, playground.
   Each demo runs by itself while it is on screen, and stops as soon as a reader touches it. */
(() => {
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const S = (tag, at) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in at) e.setAttribute(k, at[k]); return e; };
const ease = k => k < .5 ? 2*k*k : 1 - 2*(1-k)*(1-k);

/* one box of memory: a name, what it holds, and its address */
function box(o = {}){
  const e = h(o.tap ? 'button' : 'div', 'bx' + (o.cls ? ' ' + o.cls : ''));
  if (o.tap){ e.type = 'button'; e.onclick = o.tap; }
  const b = h('span', 'b', o.v ?? ''), nm = h('span', 'nm', o.nm ?? ''), ad = h('span', 'ad', o.ad ?? '');
  if (o.top) e.append(nm, ad, b); else e.append(b, nm, ad);
  if (o.nm == null) nm.remove(); if (o.ad == null) ad.remove();
  return Object.assign(e, {b, nm, ad, set(v){ const t = String(v); if (b.textContent !== t){ b.textContent = t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } }});
}

/* an arrow from one element to another. Sides: t(op), b(ottom), l(eft), r(ight) */
class Wire {
  constructor(st, from, side){ this.st = st; this.from = from; this.side = side;
    let svg = st.querySelector('.wires'); if (!svg){ svg = S('svg', {class:'wires', 'aria-hidden':'true'}); st.append(svg); }
    this.g = S('g', {}); this.p = S('path', {class:'w'}); this.q = S('path', {class:'wh'}); this.g.append(this.p, this.q); svg.append(this.g); }
  spot(el, side){ const r = el.getBoundingClientRect(), m = this.st.getBoundingClientRect(), x = r.left-m.left, y = r.top-m.top;
    return side === 't' ? [x+r.width/2, y, 0, -1] : side === 'b' ? [x+r.width/2, y+r.height, 0, 1] : side === 'l' ? [x, y+r.height/2, -1, 0] : [x+r.width, y+r.height/2, 1, 0]; }
  to(el, side, lost){ this.el = el; this.es = side; const end = this.spot(el, side), a = this.tip; this.show(true);
    for (const e of [this.p, this.q]) e.classList.toggle('lost', !!lost);
    cancelAnimationFrame(this.raf);
    if (!a || calm.matches || document.hidden){ this.draw(end); return; }
    const t0 = performance.now(), go = t => { const k = Math.max(0, Math.min(1, (t-t0)/380)), e = ease(k), z = this.spot(el, side); this.draw(z.map((v,i) => a[i] + (v-a[i])*e)); if (k < 1) this.raf = requestAnimationFrame(go); };
    this.raf = requestAnimationFrame(go); }
  draw(end){ this.tip = end; const [x1,y1,dx,dy] = this.spot(this.from, this.side), [x2,y2,ex,ey] = end;
    const d = Math.max(16, Math.hypot(x2-x1, y2-y1)*.45), tx = x2+ex*11, ty = y2+ey*11;
    this.p.setAttribute('d', `M${x1} ${y1}C${x1+dx*d} ${y1+dy*d} ${x2+ex*d} ${y2+ey*d} ${tx} ${ty}`);
    this.q.setAttribute('d', `M${x2} ${y2}L${tx+ey*7} ${ty-ex*7}L${tx-ey*7} ${ty+ex*7}Z`); }
  show(on){ this.on = on; this.g.setAttribute('visibility', on ? 'visible' : 'hidden'); if (!on) this.tip = null; }
  fix(){ if (this.on && this.el){ cancelAnimationFrame(this.raf); this.draw(this.spot(this.el, this.es)); } }
}

/* the shell every small demo shares: a question, a stage, one line on what just happened, and the controls */
class Demo {
  constructor(root, ask, every){ this.root = root; this.n = 0; this.every = every || 1900; this.wires = [];
    root.classList.add('pd'); root.setAttribute('role', 'group'); if (ask) root.setAttribute('aria-label', ask);
    if (ask) root.append(h('p', 'ask', ask));
    this.st = h('div', 'st'); root.append(this.st);
    this.sy = h('div', 'say'); this.sc = h('b'); this.sx = h('span'); this.sy.append(this.sc, this.sx); this.ct = h('div', 'ct');
    this.rb = this.btn('', () => this.run(!this.on), 'run'); }
  btn(t, f, cls, label){ const b = h('button', 'k' + (cls ? ' ' + cls : ''), t); b.type = 'button'; b.onclick = f; if (label) b.setAttribute('aria-label', label); return b; }
  act(t, f, cls, label){ const b = this.btn(t, () => { this.run(false); f(); }, cls, label); this.ct.append(b); return b; }
  sw(t, on, f){ const b = h('button', 'sw'), i = h('i'); b.type = 'button'; b.setAttribute('role', 'switch'); b.append(i, h('span', '', t)); this.ct.append(b);
    b.set = v => { b.on = v; b.setAttribute('aria-checked', v); }; b.set(on); b.onclick = () => { this.run(false); b.set(!b.on); f(b.on); }; return b; }
  wire(from, side){ const w = new Wire(this.st, from, side); this.wires.push(w); return w; }
  say(code, text, bad){ this.sc.textContent = code; this.sx.textContent = text; this.sy.classList.toggle('bad', !!bad);
    const t = this.sy.offsetHeight; if (t > (this.tall || 0)){ this.tall = t; this.sy.style.minHeight = t + 'px'; } }   // never shrink, so the page below doesn't jump
  run(on){ this.on = on; this.rb.textContent = on ? 'Pause' : 'Let it run'; this.sy.setAttribute('aria-live', on ? 'off' : 'polite'); clearTimeout(this.tm); if (on) this.wait(); }
  wait(){ clearTimeout(this.tm); if (this.on && this.seen && !document.hidden) this.tm = setTimeout(() => { this.auto(this.n++); this.wait(); }, this.every); }
  start(){ this.root.append(this.sy, this.ct); this.ct.append(this.rb); this.run(!calm.matches);
    this.io = new IntersectionObserver(e => { this.seen = e[e.length-1].isIntersecting; this.wait(); }, {threshold:.35}); this.io.observe(this.st);
    document.addEventListener('visibilitychange', () => this.wait());
    this.ro = new ResizeObserver(() => { const w = this.st.offsetWidth; if (w !== this.wide){ this.wide = w; this.tall = 0; this.sy.style.minHeight = ''; } this.wires.forEach(w => w.fix()); }); this.ro.observe(this.st);
    document.fonts?.ready.then(() => this.wires.forEach(w => w.fix())); }
}
const row = (st, cls) => { const r = h('div', 'rw' + (cls ? ' ' + cls : '')); st.append(r); return r; };
const gap = (st, s) => st.append(h('div', 'gap' + (s ? ' s' : '')));
const at = (list, i) => list.forEach((b, k) => b.classList.toggle('at', k === i));

const DEMOS = {
/* the pointer follows your pointer */
hero(root){
  const d = new Demo(root, '', 1500), vals = [7, 42, 30, 19, 88], A = 1000; root.classList.add('hero');
  root.setAttribute('aria-label', 'A pointer that follows your mouse or finger along a row of five boxes');
  const p = box({cls:'ptr', nm:'p, your ticket', top:1}); row(d.st).append(p); gap(d.st);
  const r = row(d.st), bs = vals.map((v, i) => box({v, ad:A+4*i, tap(){ d.run(false); aim(i); }})); r.append(...bs);
  const w = d.wire(p.b, 'b'); let cur = -1;
  function aim(i){ if (i === cur) return; cur = i; p.b.textContent = A+4*i; at(bs, i); w.to(bs[i].b, 't'); d.say('', `The ticket says ${A+4*i}. Go there, and you find ${vals[i]}.`); }
  const near = e => { let best = 0, bd = 1e9; bs.forEach((b, i) => { const q = b.getBoundingClientRect(), z = Math.abs(e.clientX - q.left - q.width/2); if (z < bd){ bd = z; best = i; } }); if (d.on) d.run(false); aim(best); };
  d.st.addEventListener('pointermove', near); d.st.addEventListener('pointerdown', near);
  d.auto = n => aim([3,1,4,0,2][n%5]); d.start(); aim(2);
},
/* memory is a row of numbered slots, and things take different amounts of it */
bytes(root){
  const d = new Demo(root, 'How many slots does each thing take?'), A = 1000, N = 24, m = h('div', 'mem'); d.st.append(m);
  const K = {letter:[1, 'A', 'A letter'], number:[4, '30', 'A whole number'], pointer:[8, 'pointer', 'A pointer']};
  let items = [], next = 0;
  const count = n => n === 1 ? '1 slot' : n + ' slots';
  function draw(){ m.replaceChildren(); const used = new Set(), skip = new Set(); let end = 0;
    for (const it of items){ const z = K[it.k][0]; for (let i = end; i < it.o; i++) skip.add(i); for (let i = 0; i < z; i++) used.add(it.o+i); end = it.o + z; }
    for (let y = 0; y < N/8; y++){ const a = h('span', 'ad', A+8*y); a.style.gridArea = `${y+1} / 1`; m.append(a); }
    for (let i = 0; i < N; i++) if (!used.has(i)){ const c = h('span', 'by' + (skip.has(i) ? ' skip' : '')); c.style.gridArea = `${(i>>3)+1} / ${i%8+2}`; m.append(c); }
    for (const it of items){ const c = h('span', 'it ' + it.k + (it === items[items.length-1] ? ' pop' : ''), K[it.k][1]); c.style.gridArea = `${(it.o>>3)+1} / ${it.o%8+2} / auto / span ${K[it.k][0]}`; m.append(c); } }
  function put(k){ const [z,, name] = K[k]; let o = Math.ceil(next/z)*z, note = '';
    if (o + z > N){ items = []; next = 0; o = 0; note = 'The rack was full, so we start again. '; }
    const sk = o - next; items.push({k, o}); next = o + z; draw();
    d.say(`${name}: ${count(z)}`, note + (z === 1 ? `It went in slot ${A+o}, so its address is ${A+o}.` : `It fills slots ${A+o} to ${A+o+z-1}. Its address is the first one, ${A+o}.`) + (sk ? ` (${count(sk)} left empty. The computer likes ${k === 'number' ? 'a whole number' : 'a pointer'} to start at a multiple of ${z}.)` : '')); }
  d.act('Add a letter', () => put('letter')); d.act('Add a whole number', () => put('number')); d.act('Add a pointer', () => put('pointer'));
  d.auto = n => put(['number','pointer','letter','letter','letter','letter','number','number'][n%8]); d.start(); put('number');
},
/* the arrow is ours, the number is the computer's */
number(root){
  const d = new Demo(root, 'Which one does the computer have, the arrow or the number?', 2300), A = 1000, vals = [7,42,30,19];
  const p = box({cls:'ptr', nm:'p', top:1}); row(d.st).append(p); gap(d.st);
  const bs = vals.map((v, i) => box({v, ad:A+4*i, tap(){ d.run(false); aim(i); }})); row(d.st).append(...bs);
  const w = d.wire(p.b, 'b'); let cur = 0;
  const sw = d.sw('Draw the arrow', true, show);
  function show(){ if (sw.on) w.to(bs[cur].b, 't'); else w.show(false); bs.forEach((b, i) => { b.ad.classList.toggle('hit', i === cur); b.classList.toggle('at', sw.on && i === cur); });
    d.say(`p holds ${A+4*cur}`, sw.on ? `There isn't a real arrow in there. We only draw one because it's easier to see.` : `You don't really need the arrow. Just find the box with ${A+4*cur} under it.`); }
  function aim(i){ cur = i; p.b.textContent = A+4*i; show(); }
  d.auto = n => { const k = n%4; if (k === 0){ sw.set(false); show(); } else if (k === 1) aim((cur+2)%4); else if (k === 2){ sw.set(true); show(); } else aim((cur+3)%4); };
  d.start(); aim(2);
},
/* p and *p */
two(root){
  const d = new Demo(root, 'Same ticket, two questions. What does each one get you?', 2600), A = 1000, vals = [7,42,30,19];
  const p = box({cls:'ptr', nm:'p', v:1008, top:1}); row(d.st).append(p); gap(d.st);
  const bs = vals.map((v, i) => box({v, nm:i === 2 ? 'x' : '\u00a0', ad:A+4*i})); row(d.st).append(...bs);
  const w = d.wire(p.b, 'b'), T = [['p', 1008, 'What number is on the ticket? You just read the number, so you don\'t go anywhere yet.'], ['*p', 30, 'What\'s hanging on that hook? The star says "go there", so you walk to 1008 and look in the box.']];
  function ask(i){ p.b.classList.toggle('hit', i === 0); bs[2].classList.toggle('at', i === 1); bs[2].b.classList.toggle('hit', i === 1); w.to(bs[2].b, 't');
    btn.forEach((b, k) => { b.classList.toggle('go', k === i); b.setAttribute('aria-pressed', k === i); }); d.say(`${T[i][0]} is ${T[i][1]}`, T[i][2]); }
  const btn = T.map((t, i) => d.act(t[0], () => ask(i), i ? 'c c2' : 'c', ['p, the number on the ticket', 'star p, go there'][i]));
  d.auto = n => ask((n+1)%2); d.start(); ask(0);
},
/* one call, two ways: a copy or the original */
copy(root){
  const d = new Demo(root, 'Two functions try to make you a year older. Which one does?', 2200), g = h('div', 'ln'); d.st.append(g);
  const lane = t => { const c = h('div'); c.append(h('p', 't', t)); g.append(c); return c; };
  const L = lane('copy(age)'), R = lane('original(&age)');
  const la = box({nm:'your age', ad:1000, v:27, top:1}), ra = box({nm:'your age', ad:1000, v:27, top:1}), lf = box({nm:'its own copy', v:'', cls:'off'}), rf = box({nm:'its pointer', v:1000, cls:'ptr off'});
  L.append(la); gap(L, 1); L.append(lf); R.append(ra); gap(R, 1); R.append(rf);
  const w = d.wire(rf.b, 't'); w.show(false); let k = 0;
  function next(){
    if (k === 0){ ra.classList.remove('at'); ra.b.textContent = 27; lf.b.textContent = 27; lf.classList.remove('off'); rf.classList.remove('off'); w.to(ra.b, 'b'); d.say('Call both', 'The left one gets a copy of your age. The right one gets the address of your age, 1000.'); }
    else if (k === 1){ lf.set(28); ra.set(28); ra.classList.add('at'); d.say('Add a year', 'On the left, only the copy went to 28. On the right, the function went to 1000 and changed your actual age.'); }
    else { lf.classList.add('off'); rf.classList.add('off'); w.show(false); d.say('Both finished', 'On the left, you\'re still 27. On the right, you\'re 28. (Happy birthday!)'); }
    k = (k+1)%3; b.textContent = ['Start again', 'Add a year', 'Finish'][k]; }
  const b = d.act('Call both', next, 'go'); d.auto = next; d.start(); next();
},
/* one step is one whole item */
step(root){
  const d = new Demo(root, 'Every pointer takes one step. How far does each one move?', 1900), A = 1000, g = h('div', 'rl'); d.st.append(g);
  const T = [['letters', 1], ['whole numbers', 4], ['decimals', 8]].map(([t, z]) => { const r = h('div'), hd = h('div', 'hd'), nm = h('span', '', t), ad = h('span'), tr = h('div', 'tr'); const it = [];
    for (let i = 0; i < 32/z; i++){ const c = h('i'); c.style.flex = z + ' 0 0'; it.push(c); tr.append(c); } hd.append(nm, ad); r.append(hd, tr); g.append(r); return {z, ad, it}; });
  let n = 0;
  function draw(){ for (const r of T){ r.it.forEach((c, i) => c.classList.toggle('at', i === n)); r.ad.textContent = 'at ' + (A+n*r.z); } }
  function go(){ n = (n+1)%4; draw(); d.say(n ? 'p++' : 'Back to the start', n ? `After ${n} step${n > 1 ? 's' : ''}, the one for letters moved ${n} slot${n > 1 ? 's' : ''}, the one for whole numbers moved ${4*n}, and the one for decimals moved ${8*n}. "Next" means the next whole thing.` : 'All three are at 1000 again. The type tells each one how big its next step is.'); }
  d.act('Take a step (p++)', go, 'go'); d.auto = go; d.start(); draw(); go();
},
/* off by one */
past(root){
  const d = new Demo(root, 'This loop should print four numbers. Does it?', 1500), A = 1000, vals = [10,20,30,40];
  const p = box({cls:'ptr', nm:'p', top:1}); row(d.st).append(p); gap(d.st);
  const bs = vals.map((v, i) => box({v, ad:A+4*i})); bs.push(box({v:'not yours', cls:'gh', ad:A+16})); row(d.st).append(...bs);
  const w = d.wire(p.b, 'b'), tm = h('div', 'tm'); d.st.append(tm); let i = 0;
  const sw = d.sw('Fix the loop', false, () => { i = 0; go(); }), code = () => sw.on ? 'while (p < nums + 4)' : 'while (p <= nums + 4)';
  function go(){ if (i > 4) i = 0; if (i === 0) tm.textContent = 'prints: ';
    p.b.textContent = A+4*i; at(bs, i); w.to(bs[i].b, 't', i === 4);
    if (i < 4){ tm.append(vals[i] + ' '); d.say(code(), `p is at ${A+4*i}. It prints ${vals[i]} and moves to the next box.`); }
    else if (sw.on){ tm.append('(stops)'); d.say(code(), 'p is one step past the end, and that\'s fine. The loop stops before it looks in the box.'); }
    else { tm.append(h('em', '', '???')); d.say(code(), 'That\'s one = too many. There is no fifth number, but the program looks anyway. You might get junk or a crash. C makes no promises.', 1); }
    i++; }
  d.act('Next step', go, 'go'); d.auto = () => { if (i > 4) sw.set(!sw.on); go(); }; d.start(); go();
},
/* use after free */
free(root){
  const d = new Demo(root, 'You gave the box back. What does your old ticket say?', 2600);
  const r = row(d.st), p = box({cls:'ptr', nm:'p', top:1}), q = box({cls:'ptr off', nm:'q', top:1, v:2000}); r.style.justifyContent = 'space-evenly'; r.append(p, q); gap(d.st);
  const m = box({ad:2000}), rr = row(d.st); m.style.maxWidth = 'min(9.4rem,47vw)'; rr.append(m);
  const wp = d.wire(p.b, 'b'), wq = d.wire(q.b, 'b'); let k = 0;
  const sw = d.sw('Tear up the ticket', false, () => { k = 0; go(); });
  const slot = (v, cls) => { m.className = 'bx ' + cls; m.b.textContent = v; };
  const F = [
    () => { p.b.textContent = 2000; q.classList.add('off'); wq.show(false); p.classList.remove('no'); slot('?', ''); wp.to(m.b, 't'); d.say('int *p = malloc(sizeof *p);', 'You ask for a box, and your ticket says 2000. There\'s nothing useful in the box yet.'); },
    () => { slot('42', 'at'); d.say('*p = 42;', 'The box is yours, so you can go there and put 42 in it.'); },
    () => { slot('free', 'gh'); if (sw.on){ p.b.textContent = 'NULL'; wp.show(false); d.say('free(p);  p = NULL;', 'You give the box back, and tear up the ticket right away. NULL is a blank ticket.'); }
      else { wp.to(m.b, 't', 1); d.say('free(p);', 'You give the box back, so your ticket is no good anymore. But nothing changes the number on it, so it still says 2000.'); } },
    () => { q.classList.remove('off'); slot('7', 'at'); wq.to(m.b, 't'); if (!sw.on) wp.to(m.b, 't', 1); d.say('int *q = malloc(sizeof *q);  *q = 7;', 'Someone else asks for a box, gets the very same one, and puts 7 in it.'); },
    () => { if (sw.on) d.say('if (p != NULL) printf("%d", *p);', 'The ticket is blank, so you don\'t go anywhere. Nothing goes wrong.');
      else { p.classList.add('no'); m.classList.add('no'); d.say('printf("%d", *p);', 'You wanted 42, but that box isn\'t yours anymore. You could find 7, or junk, or crash. This is called use after free.', 1); } }];
  function go(){ F[k](); k = (k+1)%F.length; }
  d.act('Next step', go, 'go'); d.auto = () => { if (k === 0) sw.set(!sw.on); go(); }; d.start(); go();
},
/* the same idea in Python */
alias(root){
  const d = new Demo(root, 'You only add to b. What happens to a?', 2100);
  const r = h('div', 'nms'), a = box({v:'a', cls:'ptr'}), b = box({v:'b', cls:'ptr'}); r.append(a, b); d.st.append(r); gap(d.st);
  const g = h('div', 'lss'), l1 = h('span', 'ls'), l2 = h('span', 'ls'); g.append(l1, l2); d.st.append(g);
  const wa = d.wire(a.b, 'b'), wb = d.wire(b.b, 'b'); let A = [1,2], B = A;
  const sw = d.sw('b = a.copy()', false, reset);
  function draw(){ l1.textContent = `[${A.join(', ')}]`; l2.textContent = `[${B.join(', ')}]`; l2.style.display = A === B ? 'none' : ''; wa.to(l1, 't'); wb.to(A === B ? l1 : l2, 't'); }
  function reset(){ A = [1,2]; B = sw.on ? A.slice() : A; draw(); d.say(sw.on ? 'b = a.copy()' : 'b = a', sw.on ? 'You asked for a second coat, so now there are two lists, with a ticket for each.' : 'This didn\'t copy the list. It just handed out a second ticket for the same one.'); }
  function add(){ if (B.length > 5) return reset(); const v = B.length + 1; B.push(v); draw(); d.say(`b.append(${v})`, A === B ? `a is [${A.join(', ')}] too. Nobody touched a, but it's the same list.` : `Only b changed. a is still [${A.join(', ')}].`); }
  d.act('Add to b', add, 'go'); d.auto = n => { if (n%4 === 3){ sw.set(!sw.on); reset(); } else add(); }; d.start(); reset();
},
playground
};

/* the big playground: everything at once, and it writes the C for you */
function playground(root){
root.classList.add('pd', 'play');
root.innerHTML = `<section id="stage" aria-label="Memory you can play with"><div class="wrap">
<div id="mem">
  <div class="row" id="top">
    <div id="p"><span class="nm">p, your ticket</span><div class="box b mono" id="pv"></div></div>
    <div class="xs" id="xs" role="group" aria-label="The box called copy. Press it to point p at it"></div>
  </div>
  <div class="cells" id="nums" role="group" aria-label="Four numbers in a row. Press a box to point p at it"></div>
  <div id="null"><svg width="44" height="22" viewBox="0 0 44 22" aria-hidden="true"><path d="M3 3 41 4M11 11 34 11M18 19 27 19" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>NULL</div>
  <svg id="wire" aria-hidden="true"><path class="a"/><path class="a a2"/><g id="grip"><circle class="hit" r="24"/><circle class="dot" r="10"/></g><g id="fly" visibility="hidden"><rect x="-24" y="-16" width="48" height="32" rx="10" fill="var(--ptr)"/><text></text></g></svg>
</div>
<div id="say" aria-live="polite"><b class="mono"></b><p></p></div>
<div id="ctl">
  <fieldset><legend>Move the arrow</legend><div class="bs"><button class="k" id="dec" aria-label="p minus minus, step back">p--</button><button class="k" id="inc" aria-label="p plus plus, step forward">p++</button><button class="k" id="nul">p = NULL</button></div></fieldset>
  <fieldset><legend>Go there</legend><div class="bs"><button class="k go" id="read">copy = *p</button><span class="set"><button class="k go" id="write">*p =</button><input id="val" inputmode="numeric" maxlength="4" value="99" aria-label="Number to write through p, from -999 to 999"></span></div></fieldset>
  <fieldset><legend>Start over</legend><div class="bs"><button class="k t" id="undo">Undo</button><button class="k t" id="reset">Reset</button></div></fieldset>
</div>
</div></section>

<section class="wrap" id="more">
<div><h2>Three things to try</h2>
<ol id="tasks">
<li><span class="tk" aria-hidden="true"></span><span>Change the 30 to a 99. Move <code>p</code> to that box first, then go there and change it.</span></li>
<li><span class="tk" aria-hidden="true"></span><span>Press <code>copy = *p</code>, then put a new number in the same box. Does your copy change too?</span></li>
<li><span class="tk" aria-hidden="true"></span><span>Walk <code>p</code> one hook too far, then try to look in the box.</span></li>
</ol>
<p class="fine">Real addresses are much longer than these, and they usually change every time the program runs. The spacing is real, though. On most computers today, a whole number takes 4 slots.</p>
</div>
<div><div class="hd"><h2>The C you just wrote</h2><button class="k t" id="copy">Copy</button></div>
<pre id="prog" tabindex="0" aria-label="C program"></pre></div>
</section>`;
/* ---- model: plain rules of C, no page code ---- */
const START = () => ({nums:[10,20,30,40], x:0, p:{o:'nums',i:0}, lines:[], done:[0,0,0], copied:null, said:null});
const LEN = {nums:4, x:1}, BASE = {nums:1000, x:1040};   // x is the box labelled copy
const addr = p => p.o ? String(BASE[p.o] + 4*p.i) : 'NULL';
const nameOf = p => p.o === 'x' ? 'copy' : `nums[${p.i}]`;
const past = p => !!p.o && p.i === LEN[p.o];
const get = s => s.p.o === 'x' ? s.x : s.nums[s.p.i];

function step(s0, a){                       // returns a new state, never edits s0
  const s = structuredClone(s0), say = (code,text,bad) => (s.said = {code,text,bad:!!bad}, s);
  const add = c => s.lines.push({c}), skip = c => s.lines.push({c, no:1});
  const from = addr(s.p);
  if (a.t === 'aim'){
    s.p = {o:a.o, i:a.i};
    const c = past(s.p) ? (a.o === 'x' ? 'p = &copy + 1;' : 'p = nums + 4;') : `p = &${nameOf(s.p)};`;
    add(c);
    return past(s.p) ? say(c, 'p is one step past the end. C lets it stand there, but that box isn\'t yours. Don\'t go in.')
      : say(c, `The ticket now says ${addr(s.p)}, the address of ${nameOf(s.p)}. None of the boxes moved.`);
  }
  if (a.t === 'null'){ s.p = {o:null,i:0}; add('p = NULL;'); return say('p = NULL;', 'A blank ticket, on purpose. p has nowhere to go yet.'); }
  if (a.t === 'inc' || a.t === 'dec'){
    const c = a.t === 'inc' ? 'p++;' : 'p--;', d = a.t === 'inc' ? 1 : -1;
    if (!s.p.o) return say(c, 'The ticket is blank, so there is no "next". Point p at a real box first.', 1);
    const i = s.p.i + d;
    if (i > LEN[s.p.o]) return say(c, 'One step past the end is as far as p is allowed to go. C won\'t stop you, but this page will.', 1);
    if (i < 0) return say(c, 'There is no box before the first one. C won\'t stop you, but this page will.', 1);
    s.p.i = i; add(c);
    return past(s.p) ? say(c, `${from} became ${addr(s.p)}, one step past the end. C lets p stand here, but that box isn't yours.`)
      : say(c, `${from} became ${addr(s.p)}. One step is one whole number, and that takes 4 slots.`);
  }
  const c = a.t === 'read' ? 'copy = *p;' : `*p = ${a.v};`;
  if (!s.p.o){ skip(c); return say(c, 'The ticket is blank, and the program tried to follow it anyway. That usually crashes it on the spot.', 1); }
  if (past(s.p)){ skip(c); if (a.t === 'read') s.done[2] = 1;
    return say(c, a.t === 'read' ? 'One hook too far. C won\'t stop you. You might get junk, or a crash. This is called undefined behavior.' : 'One hook too far. C won\'t stop you. You might change something that isn\'t yours, or crash. This is called undefined behavior.', 1); }
  add(c);
  if (a.t === 'read'){
    const v = get(s); s.x = v;
    if (s.p.o === 'x') return say(c, 'p already leads to copy, so nothing looks different.');
    s.copied = {i:s.p.i, v};
    return say(c, `The star says "go there". It found ${v} at ${addr(s.p)} and put a copy of it in the box called copy.`);
  }
  const old = get(s);
  if (s.p.o === 'x') s.x = a.v; else s.nums[s.p.i] = a.v;
  if (s.p.o === 'nums' && s.p.i === 2 && a.v === 99) s.done[0] = 1;
  const k = s.copied, split = k && s.p.o === 'nums' && k.i === s.p.i && s.x === k.v && a.v !== s.x;
  if (split) s.done[1] = 1;
  return say(c, split ? `${nameOf(s.p)} is now ${a.v}, but copy still says ${s.x}. It only got a copy. p has the ticket to the original.`
    : old === a.v ? `${nameOf(s.p)} already held ${a.v}, so nothing looks different.`
    : `Go to ${addr(s.p)}, and put ${a.v} in the box. The ${old} is gone, and the ticket still says ${addr(s.p)}.`);
}
function program(s){
  const L = [['#include <stdio.h>'],[''],['int main(void) {'],['    int nums[4] = {10, 20, 30, 40};'],['    int copy = 0;'],['    int *p = &nums[0];'],['']];
  for (const l of s.lines) L.push(l.no ? [`    // ${l.c}  left out: undefined behavior`,'no'] : ['    '+l.c,'me']);
  if (s.lines.length) L.push(['']);
  L.push(['    printf("nums: %d %d %d %d\\n", nums[0], nums[1], nums[2], nums[3]);'],['    printf("copy: %d\\n", copy);'],['    (void)p;'],['    return 0;'],['}']);
  return L;
}
/* ---- end model ---- */
const $ = id => document.getElementById(id);
let s = START(), past_ = [], tip = null, raf = 0, drag = null;
s.said = {code:'int *p = &nums[0];', text:'p holds 1000, the address of nums[0]. Drag the blue dot, or press a button.'};
const cells = [];
function cell(o,i){
  const g = i === LEN[o], b = document.createElement('button');
  b.type = 'button'; b.className = 'cell' + (g ? ' gh' : '');
  b.innerHTML = '<span class="b"></span><span class="nm"></span><span class="ad mono"></span>';
  if (o === 'x') b.prepend(b.children[1]);
  b.querySelector('.nm').textContent = g ? '\u00a0' : nameOf({o,i});
  b.querySelector('.ad').textContent = addr({o,i});
  b.onclick = () => act({t:'aim',o,i});
  cells.push({o,i,g,b,box:b.querySelector('.b')}); return b;
}
for (let i=0;i<=4;i++) $('nums').append(cell('nums',i));
for (let i=0;i<=1;i++) $('xs').append(cell('x',i));

const rel = el => { const r = el.getBoundingClientRect(), m = $('mem').getBoundingClientRect(); return {l:r.left-m.left,t:r.top-m.top,r:r.right-m.left,b:r.bottom-m.top,cx:(r.left+r.right)/2-m.left,cy:(r.top+r.bottom)/2-m.top}; };
function goal(){
  if (!s.p.o){ const n = rel($('null')); return {x:n.cx, y:n.t-9, k:1}; }
  const r = rel(cells.find(c => c.o === s.p.o && c.i === s.p.i).box);
  return s.p.o === 'x' ? {x:r.l-2, y:r.cy, k:0} : {x:r.cx, y:r.t-2, k:1};
}
function wire(t){
  const a = rel($('pv')), side = 1-t.k;                       // k: 1 lands from above, 0 lands from the left
  const x1 = a.cx+(a.r-a.cx)*side, y1 = a.b+(a.cy-a.b)*side, d = Math.max(26, Math.hypot(t.x-x1,t.y-y1)*.45);
  const c1 = [x1+d*side, y1+d*t.k], c2 = [t.x-d*side, t.y-d*t.k];
  const [m,n] = $('wire').querySelectorAll('.a');
  m.setAttribute('d',`M${x1} ${y1}C${c1} ${c2} ${t.x} ${t.y}`);
  n.setAttribute('d',`M${x1+3} ${y1+2}C${c1[0]+5} ${c1[1]-3} ${c2[0]-5} ${c2[1]+4} ${t.x-2} ${t.y-1}`);
  $('grip').setAttribute('transform',`translate(${t.x} ${t.y})`);
}
const ease = k => k<.5 ? 2*k*k : 1-2*(1-k)*(1-k);
function run(ms, f, end){ cancelAnimationFrame(raf); if (calm.matches || document.hidden){ f(1); end&&end(); return; }
  const t0 = performance.now(); raf = requestAnimationFrame(function go(t){ const k = Math.max(0, Math.min(1,(t-t0)/ms)); f(ease(k)); k<1 ? raf = requestAnimationFrame(go) : end&&end(); }); }
function moveTip(){ const a = tip || goal(), b = goal(); run(380, k => { tip = {x:a.x+(b.x-a.x)*k, y:a.y+(b.y-a.y)*k, k:a.k+(b.k-a.k)*k}; wire(tip); }); }
function fly(v, path, end){ const f = $('fly'); f.querySelector('text').textContent = v; f.setAttribute('visibility','visible');
  run(620, k => { const q = path(k); f.setAttribute('transform',`translate(${q.x} ${q.y})`); }, () => { f.setAttribute('visibility','hidden'); end(); }); }
function numbers(){ for (const c of cells) if (!c.g) c.box.textContent = c.o === 'x' ? s.x : s.nums[c.i]; else c.box.textContent = 'not yours'; }

function draw(){
  $('pv').textContent = s.p.o ? addr(s.p) : 'NULL';
  const lost = !s.p.o || past(s.p); $('null').classList.toggle('on', !s.p.o);
  $('wire').querySelectorAll('.a').forEach(e => e.classList.toggle('lost', lost)); $('grip').classList.toggle('lostg', lost);
  for (const c of cells){ const at = c.o === s.p.o && c.i === s.p.i; c.b.classList.toggle('at', at);
    c.b.setAttribute('aria-pressed', at); }
  $('say').className = s.said.bad ? 'bad' : ''; $('say').children[0].textContent = s.said.code; $('say').children[1].textContent = s.said.text;
  [...$('tasks').children].forEach((li,i) => { li.classList.toggle('done', !!s.done[i]); li.firstChild.textContent = s.done[i] ? '✓' : ''; li.firstChild.setAttribute('aria-label', s.done[i] ? 'Done' : 'Not done'); });
  const pr = $('prog'); pr.replaceChildren(...program(s).map(([t,c]) => { const e = document.createElement('span'); if (c) e.className = c; e.textContent = t+'\n'; return e; }));
  const last = pr.querySelectorAll('.me,.no'); if (last.length > 6) pr.scrollTop = last[last.length-1].offsetTop - pr.offsetTop - 120; else pr.scrollTop = 0;
  $('undo').disabled = !past_.length;
}
function act(a){
  settle(); past_.push(s); if (past_.length > 200) past_.shift();
  const old = s; s = step(s,a); draw();
  const ok = !s.said.bad;
  if (s.lines.length === old.lines.length && s.said.bad){ past_.pop(); s.said = old.said; nudge(); return; }   // a refused step is not worth an undo
  if (a.t === 'aim' || a.t === 'inc' || a.t === 'dec' || a.t === 'null'){ numbers(); moveTip(); return; }
  if (!ok){ nudge(); return; }
  const m = $('wire').querySelector('.a'), len = m.getTotalLength(), on = k => m.getPointAtLength(len*k);
  const here = cells.find(c => c.o === s.p.o && c.i === s.p.i), xc = cells.find(c => c.o === 'x' && !c.i);
  const pop = c => { c.b.classList.remove('pop'); void c.b.offsetWidth; c.b.classList.add('pop'); };
  if (a.t === 'write') fly(a.v, on, () => { numbers(); pop(here); });
  else if (here === xc) { numbers(); pop(xc); }
  else { const A = rel(here.box), B = rel(xc.box); fly(s.x, k => ({x:A.cx+(B.cx-A.cx)*k, y:A.cy+(B.cy-A.cy)*k}), () => { numbers(); pop(xc); }); }
}
function nudge(){ const m = $('mem'); m.classList.remove('shake'); void m.offsetWidth; m.classList.add('shake'); }
function settle(){ cancelAnimationFrame(raf); $('fly').setAttribute('visibility','hidden'); numbers(); tip = goal(); wire(tip); }

const val = () => { const n = Math.trunc(Number($('val').value)); const v = Number.isFinite(n) ? Math.max(-999, Math.min(999, n)) : 0; $('val').value = v; return v; };
$('inc').onclick = () => act({t:'inc'}); $('dec').onclick = () => act({t:'dec'}); $('nul').onclick = () => act({t:'null'});
$('read').onclick = () => act({t:'read'}); $('write').onclick = () => act({t:'write', v:val()});
$('val').onkeydown = e => { if (e.key === 'Enter') $('write').click(); };
$('undo').onclick = () => { if (!past_.length) return; settle(); s = past_.pop(); draw(); numbers(); moveTip(); };
$('reset').onclick = () => { settle(); past_.push(s); const d = s.done; s = START(); s.done = d; s.said = {code:'int *p = &nums[0];', text:'Back to the start. The ticket says 1000 again.'}; draw(); numbers(); moveTip(); };
$('copy').onclick = async () => { const t = program(s).map(l => l[0]).join('\n')+'\n'; let ok = true;
  try { await navigator.clipboard.writeText(t); } catch { ok = false; const r = document.createRange(); r.selectNodeContents($('prog')); getSelection().removeAllRanges(); getSelection().addRange(r); }
  $('copy').textContent = ok ? 'Copied' : 'Selected, now copy'; setTimeout(() => $('copy').textContent = 'Copy', 1800); };
$('mem').addEventListener('keydown', e => { const k = {ArrowRight:'inc',ArrowLeft:'dec'}[e.key]; if (!k) return; e.preventDefault(); act({t:k});
  const c = cells.find(c => c.o === s.p.o && c.i === s.p.i); if (c && document.activeElement?.classList.contains('cell')) c.b.focus(); });

/* drag the arrow */
const grip = $('grip'), at = e => { const m = $('mem').getBoundingClientRect(); return {x:e.clientX-m.left, y:e.clientY-m.top}; };
const near = q => { let best = null, bd = 70; for (const c of cells){ const r = rel(c.box), d = Math.hypot(Math.max(r.l-q.x,0,q.x-r.r), Math.max(r.t-q.y,0,q.y-r.b)); if (d < bd){ bd = d; best = c; } } return best; };
grip.addEventListener('pointerdown', e => { e.preventDefault(); settle(); drag = {q:at(e), moved:0}; grip.setPointerCapture(e.pointerId); grip.classList.add('drag'); });
grip.addEventListener('pointermove', e => { if (!drag) return; const q = at(e); if (Math.hypot(q.x-drag.q.x, q.y-drag.q.y) > 5) drag.moved = 1; if (!drag.moved) return;
  const c = near(q); for (const z of cells) z.b.classList.toggle('near', z === c); drag.c = c; tip = {x:q.x, y:q.y, k:c && c.o === 'x' ? 0 : 1}; wire(tip); });
const drop = e => { if (!drag) return; const d = drag; drag = null; grip.classList.remove('drag'); for (const z of cells) z.b.classList.remove('near');
  if (e.type === 'pointerup' && d.moved && d.c && !(d.c.o === s.p.o && d.c.i === s.p.i)){ const from = tip; const g = {t:'aim',o:d.c.o,i:d.c.i}; past_.push(s); s = step(s,g); draw(); numbers(); tip = from; moveTip(); } else moveTip(); };
grip.addEventListener('pointerup', drop); grip.addEventListener('pointercancel', drop);

/* place NULL in the gap, and keep the arrow on its boxes at any width */
function lay(){ const a = rel($('pv')), n = rel($('nums')), gap = n.t - a.b; $('null').style.left = (a.r + (rel($('xs')).l - a.r)/2 - 35) + 'px'; $('null').style.top = (a.b + gap*.42) + 'px'; if (!drag) settle(); }
draw(); numbers(); lay();
const ro = new ResizeObserver(lay); ro.observe($('mem')); document.fonts?.ready.then(lay);
/* keep a reader's place when the page is updated while open */
const hot = window.claude?.hot; hot?.snapshot?.(() => ({s, v:$('val').value}));
hot?.ready?.(d => { if (d?.s?.nums){ s = d.s; $('val').value = d.v; draw(); lay(); } });
}

const boot = () => document.querySelectorAll('[data-demo]:not([data-ready])').forEach(e => { e.dataset.ready = '1'; try { DEMOS[e.dataset.demo](e); } catch (x) { console.error('demo', e.dataset.demo, x); } });
document.readyState === 'loading' ? addEventListener('DOMContentLoaded', boot) : boot();
})();

