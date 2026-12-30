export function loom(doc) {
  doc.addEventListener('click',event => {
    const button = event.target.closest('.loom button');
    if (!button) return;

    const drafts = [...button.querySelectorAll('.weft')];
    const old = drafts.findIndex(g=>g.getAttribute('opacity')==='1');
    const next = (old+1)%drafts.length;

    drafts.forEach((g,i)=>{
      g.getAnimations().forEach(a=>a.cancel());
      g.setAttribute('opacity',i===next?'1':'0');
    });

    if (doc.defaultView.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    drafts[old].animate({
      opacity:[1,1],
      clipPath:['inset(0)','inset(0 0 100% 0)']
    },740);

    drafts[next].animate({
      clipPath:['inset(100% 0 0 0)','inset(0)']
    },740);
  });
}
