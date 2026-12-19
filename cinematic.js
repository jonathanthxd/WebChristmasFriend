(() => {
  'use strict';
  const stage=document.getElementById('stage'), pin=document.getElementById('pin');
  const open=document.getElementById('openLetter'), hint=document.getElementById('hint');
  const chapter=document.getElementById('chapterText');
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  let pending=false;
  function progress(){
    pending=false;
    const p=Math.max(0,Math.min(1,-stage.getBoundingClientRect().top/Math.max(1,stage.offsetHeight-pin.offsetHeight)));
    const label=p<.048?'01 / El comienzo':p<.405?'02 / La apertura':p<.788?'03 / Unas palabras':'04 / Feliz Navidad';
    if(chapter.textContent!==label)chapter.textContent=label;
    const hidden=p>.05;
    hint.style.visibility=hidden?'hidden':'visible';
    open.tabIndex=hidden?-1:0;
  }
  function schedule(){if(!pending){pending=true;requestAnimationFrame(progress)}}
  addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);
  open.addEventListener('click',()=>{
    const top=window.scrollY+stage.getBoundingClientRect().top;
    window.scrollTo({top:top+(stage.offsetHeight-pin.offsetHeight)*.405,behavior:media.matches?'auto':'smooth'});
  });
  progress();
})();