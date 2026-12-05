/* Motor visual compartido. El orden del DOM sigue siendo el orden de reparto. */
window.MesaUI=(()=>{
 function stack(node, cards, options={}) {
  node.classList.add('rtl-stack');node.classList.toggle('dense',cards.length>=5);node.classList.toggle('compact',!!options.compact);node.classList.toggle('has-double',!!options.double&&cards.length===3);
  Array.from(node.children).forEach((el,i)=>{el.style.setProperty('--i',i);el.classList.toggle('double-card',!!options.double&&cards.length===3&&i===2);const index=document.createElement('span');index.className='corner-back';index.setAttribute('aria-hidden','true');index.textContent=cards[i].r+cards[i].s;el.append(index);});
 }
 function reset(node){node.classList.remove('rtl-stack','compact','has-double','dense');}
 function arc(node){Array.from(node.children).forEach((el,i)=>el.style.setProperty('--arc',[3,1.5,.4,0,.4,1.5,3][i]||0));}
 return {stack,reset,arc};
})();
