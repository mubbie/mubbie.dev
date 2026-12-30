export function trail(doc) {
  doc.addEventListener('click',event=>{
    const button = event.target.closest('.trail button');
    if (!button) return;
    const figure = button.closest('figure');
    const stops = [...figure.querySelectorAll('button')];
    const selected = stops.indexOf(button);
    stops.forEach(stop=>stop.setAttribute('aria-pressed',String(stop===button)));
    const legs = figure.querySelectorAll('.leg');
    const end = stops.length===1 ? legs.length : Math.round(selected*legs.length/(stops.length-1));
    const still = doc.defaultView.matchMedia('(prefers-reduced-motion: reduce)').matches;
    legs.forEach((leg,i)=>{
      leg.getAnimations().forEach(a=>a.cancel());
      leg.setAttribute('visibility',i<end?'visible':'hidden');
      if (i<end && !still) {
        const duration = 940/end;
        leg.animate({strokeDashoffset:[1,0]},{duration,delay:i*duration,fill:'backwards'});
      }
    });
    figure.querySelectorAll('.pin').forEach((pin,i)=>{
      pin.lastElementChild.setAttribute('r',i===selected?'16':'7');
    });
    figure.querySelectorAll('.here').forEach((name,i)=>{ name.hidden = i!==selected; });
    figure.querySelector('svg').scrollIntoView({block:'nearest'});
  });
}
