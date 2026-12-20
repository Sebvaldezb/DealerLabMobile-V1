'use strict';
const T=DLT,$=id=>document.getElementById(id), HISTORY='dealerlab.texas.v80', SESSION='dealerlab.texas.session.v80';
const modeNames={identify:'Identificar jugada',five:'Mejores 5 cartas',duel:'Jugador vs dealer',table:'Resolver mesa'};
const modeDesc={identify:'Identifica la jerarquía de la mejor mano posible del jugador.',five:'Selecciona exactamente las cinco cartas que forman su mejor jugada.',duel:'Determina quién gana sin ayuda de totales. Practica también el motivo del desempate.',table:'Califica primero al dealer; resuelve cada posición de derecha a izquierda.'};
const outcomes={player:'Gana jugador',tie:'Empate',dealer:'Gana dealer'}, reasonChoices={0:['high','tie','board'],1:['pair','kicker1','kicker2','kicker3','tie','board'],2:['twoHigh','twoLow','kicker1','tie','board'],3:['trips','kicker1','kicker2','tie','board'],4:['straight','tie','board'],5:['flush','tie','board'],6:['fullTrips','fullPair','tie','board'],7:['quads','kicker1','tie','board'],8:['straight','tie','board'],9:['tie','board']};
const suitInfo={c:['♣','Tréboles','T'],d:['♦','Diamantes','D'],h:['♥','Corazones','C'],s:['♠','Picas','P']};
const num=n=>Math.round(n*10)/10, asArray=x=>Array.isArray(x)?x:[], median=a=>{const b=[...a].sort((x,y)=>x-y);return b.length?(b[Math.floor((b.length-1)/2)]+b[Math.floor(b.length/2)])/2:null};
let mode='duel', s=null, running=null, page='setup', timer=null, lastSave=true;
function node(tag,text='',cls=''){const n=document.createElement(tag);if(text!==''&&text!=null)n.textContent=text;if(cls)n.className=cls;return n}
function button(label,fn,cls=''){let b=node('button',label,cls);b.type='button';b.onclick=fn;return b}
function box(cls,...children){let n=node('div','',cls);n.append(...children);return n}
function card(c,opts={}){
 const n=node(opts.click?'button':'div','','tx-card'+(c&&'dh'.includes(c[1])?' red':'')+(opts.selected?' tx-selected':'')+(opts.best?' tx-best':'')+(opts.dim?' tx-notbest':'')+(!c?' tx-back':''));
 if(!c){n.textContent='♠';n.setAttribute('aria-label','Carta oculta');return n}
 const [symbol,word,code]=suitInfo[c[1]],value=T.rankNames[T.rank(c)];
 n.setAttribute('aria-label',value+' de '+word+(opts.best?', pertenece a las mejores cinco':''));
 n.append(node('span',value,'tx-rank'),node('span',symbol,'tx-suit'),node('span',code,'tx-code'));
 if(opts.click){n.type='button';n.setAttribute('aria-pressed',String(!!opts.selected));n.onclick=opts.click}
 return n;
}
function cards(cs,options=c=>({})){return box('tx-cards',...cs.map(c=>card(c,options(c))))}
function row(label,cs,options,cls=''){return box('tx-row '+cls,node('div',label,'tx-label'),cards(cs,options))}
function readData(){let x=DLP.read(HISTORY,{});return {history:asArray(x?.history),rows:asArray(x?.rows),settings:x?.settings||{}}}
function chooseMode(m){mode=m;document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===m)));$('modeTitle').textContent=modeNames[m];$('modeDesc').textContent=modeDesc[m];$('seatField').hidden=m!=='table';$('countLabel').textContent=m==='table'?'Rondas':'Preguntas';$('whyField').hidden=m!=='duel';setupFields()}
function setupFields(){const natural=$('distribution').value==='natural';$('topicField').hidden=natural;$('topic').disabled=natural;if(natural)$('topic').value='all';$('setupNote').textContent=mode==='table'?'Se practica calificación y comparación de cada mano; no los importes de apuestas.':$('distribution').value==='natural'?'Una sola baraja de 52 cartas, sin cartas repetidas.':'Los casos de refuerzo son posibles en una baraja real, pero aparecen más a menudo para entrenarlos.'}
function display(which){page=which;for(const id of ['setup','game','done'])$(id).hidden=id!==which;window.scrollTo(0,0)}
function config(){return {mode,distribution:$('distribution').value,topic:$('distribution').value==='natural'?'all':$('topic').value,seats:mode==='table'?Number($('seats').value):1,count:Number($('count').value),why:mode==='duel'&&$('why').checked}}
function restoreSettings(c){if(!c||!modeNames[c.mode])return;for(const [id,value] of Object.entries({distribution:c.distribution,topic:c.topic,seats:c.seats,count:c.count}))if([...$(id).options].some(o=>o.value===String(value)))$(id).value=value;if(c.mode==='duel')$('why').checked=c.why!==false;chooseMode(c.mode)}
function validSession(x){return x&&typeof x.id==='string'&&x.c&&Object.hasOwn(modeNames,x.c.mode)&&Array.isArray(x.deals)&&x.deals.length>0&&x.deals.length<=40&&x.deals.every(T.validDeal)&&x.deals.every(d=>d.players.length===x.c.seats)&&Number.isInteger(x.r)&&x.r>=0&&x.r<x.deals.length&&Number.isInteger(x.seat)&&x.seat>=-1&&x.seat<x.c.seats&&(x.c.mode==='table'||x.seat===0)&&Array.isArray(x.rows)&&Array.isArray(x.selected)&&['answer','why','feedback'].includes(x.phase)&&Number.isFinite(x.elapsed)&&x.elapsed>=0}
function refreshResume(){let x=DLP.read(SESSION,null);$('resume').hidden=!validSession(x)}
function save(){if(!s)return false;lastSave=DLP.write(SESSION,s);$('saveNote').textContent=lastSave?'':'No se pudo guardar el avance en este dispositivo.';return lastSave}
function elapsed(){return (s?.elapsed||0)+(running===null?0:Math.max(0,performance.now()-running)/1000)}
function stopClock(){if(running!==null&&s){s.elapsed=elapsed();running=null}}
function startClock(){if(running===null&&s&&s.phase!=='feedback'&&document.visibilityState==='visible')running=performance.now()}
function updateClock(){if(page==='game'&&s)$('time').textContent=elapsed().toFixed(1)+' s'}
function total(){return s.deals.length*(s.c.mode==='table'?s.c.seats+1:1)}
function stats(){let n=s.rows.length,ok=s.rows.filter(x=>x.ok).length;$('score').textContent=ok+'/'+n;$('accuracy').textContent=n?Math.round(100*ok/n)+'%':'—';$('bar').style.width=(100*n/total())+'%';$('position').textContent=(s.c.mode==='table'?'Ronda ':'Pregunta ')+(s.r+1)+' / '+s.deals.length;updateClock()}
function deal(){return s.deals[s.r]}
function duel(){let d=deal();return T.showdown(d.board,d.players[Math.max(0,s.seat)],d.dealer)}
function target(){let d=deal();return T.best([...d.board,...d.players[0]])}
function bestCards(h,d){const bh=T.eval5(d.board);return T.cmp(h.vector,bh.vector)===0?d.board:h.cards}
function seatStatus(i){return s.rows.find(r=>r.round===s.r&&r.seat===i)?.expected}
function fieldCardOptions(c,highlight,selectable){let good=highlight&&highlight.includes(c);return {best:!!good,dim:!!highlight&&!good,selected:s.selected.includes(c),click:selectable?()=>toggle(c):null}}
function renderTable(){
 let d=deal(),table=s.c.mode==='table',pick=s.c.mode==='five'&&s.phase==='answer',qual=table&&s.seat===-1,active=s.seat>=0?s.seat:0,feedback=s.phase==='feedback';
 let compare=feedback&&!qual&&(s.c.mode==='duel'||table)?duel():null, ph=feedback&&(s.c.mode==='five'||s.c.mode==='identify')?target():compare?.ph;
 let dh=feedback&&qual?T.best([...d.board,...d.dealer]):compare?.dh;
 const playerBest=ph?bestCards(ph,d):null,dealerBest=dh?bestCards(dh,d):null;
 let children=[];
 if(table){
  let positions=d.players.map((cs,i)=>{let resolved=seatStatus(i),label=resolved?outcomes[resolved]||'Resuelto':i===s.seat?'En turno':'Pendiente';
   let n=box('tx-seat'+(i===s.seat?' active':'')+(resolved?' done':''),node('div','P'+(i+1),'tx-label'),cards(i===s.seat||resolved?cs:[null,null]),node('small',label));n.dataset.seat=i;return n});
  let strip=box('tx-seats',...positions);strip.setAttribute('aria-label','Posiciones de izquierda a derecha');children.push(strip);
  if(!qual)children.push(row('Jugador P'+(active+1)+' · mano en turno',d.players[active],c=>fieldCardOptions(c,playerBest,false),'tx-active'));
  else children.push(node('span','Dealer primero · luego P'+s.c.seats+' → P1','tx-position'));
 }else children.push(row('Jugador · 2 privadas',d.players[0],c=>fieldCardOptions(c,playerBest,pick)));
 let boardHighlight=qual?dealerBest:compare?null:playerBest;
 children.push(row('Comunitarias · 5 cartas',d.board,c=>fieldCardOptions(c,boardHighlight,pick),'tx-board'));
 if(s.c.mode==='duel'||table)children.push(row('Dealer · 2 privadas',d.dealer,c=>fieldCardOptions(c,dealerBest,false)));
 else children.push(node('span',pick?'Selecciona 5 entre jugador y mesa.':'Lee la mano desde la perspectiva del dealer.','tx-label'));
 $('felt').replaceChildren(...children);
 if(table&&active>=0){const strip=$('felt').querySelector('.tx-seats'),item=strip.querySelector('.active');if(item&&strip.scrollWidth>strip.clientWidth)strip.scrollLeft=item.offsetLeft-strip.offsetLeft-(strip.clientWidth-item.offsetWidth)/2}
}
function toggle(c){
 if(!s||s.phase!=='answer'||s.c.mode!=='five')return;
 const index=s.selected.indexOf(c);if(index>=0)s.selected.splice(index,1);else if(s.selected.length<5)s.selected.push(c);else return;
 save();renderTable();renderControls();
}
function reasonOptions(result){return result.ph.category!==result.dh.category?['category','high','pair','kicker1','tie','board']:reasonChoices[result.ph.category]}
function decisionButtons(){const grid=box('tx-decisions');for(const [k,a,b] of [['dealer','Dealer','Gana dealer'],['tie','Empate','Mismo valor'],['player','Jugador','Gana jugador']]){
 let btn=button('',()=>answer(k));btn.setAttribute('aria-label',b+' ('+a+')');btn.append(node('b',a),node('small',b));grid.append(btn)
 }return grid}
function renderControls(){
 let wrap=$('controls');wrap.replaceChildren();if(s.phase==='feedback')return;
 const m=s.c.mode;
 if(s.phase==='why'){
  const selected=node('p','Elegiste: '+outcomes[s.pending]+'. Ahora indica qué decide la comparación.','muted');
  const options=box('tx-options',...reasonOptions(duel()).map(k=>button(T.reasons[k],()=>answerReason(k))));
  wrap.append(selected,options);return;
 }
 if(m==='identify')wrap.append(box('tx-options',...T.names.map((name,i)=>button(name,()=>answer(i)))));
 else if(m==='five'){let b=button('Confirmar mejores cinco',()=>answer([...s.selected]),'primary');b.disabled=s.selected.length!==5;wrap.append(node('p',s.selected.length+'/5 seleccionadas · toca una carta para quitarla.','tx-selected-note'),b,button('Limpiar selección',()=>{s.selected=[];save();renderTable();renderControls()},'ghost'))}
 else if(m==='table'&&s.seat===-1)wrap.append(box('tx-options',button('Sí, califica',()=>answer(true)),button('No califica',()=>answer(false))));
 else wrap.append(decisionButtons());
}
function renderPrompt(){
 let m=s.c.mode;
 $('prompt').textContent=s.phase==='why'?'¿Qué decide la comparación?':m==='identify'?'¿Qué jugada tiene el jugador?':m==='five'?'Construye la mejor mano':m==='table'&&s.seat===-1?'¿Califica el dealer?':m==='table'?'Resuelve posición P'+(s.seat+1):'¿Quién gana la mano?';
 $('instruction').textContent=s.phase==='why'?'Elige el criterio aplicable, no una carta que esté fuera de las mejores cinco.':m==='identify'?'Lee las dos privadas y las cinco comunitarias.':m==='five'?'Usa las cinco de mayor valor como combinación, no necesariamente las cinco cartas más altas.':m==='table'&&s.seat===-1?'Par o superior, contando las comunitarias.':m==='table'?'Resultado de la mano, sin calcular pagos.':'Compara las mejores cinco; los palos no desempatan.';
}
function resultBlock(title,h,d){
 let used=bestCards(h,d),priv=used.filter(c=>!d.board.includes(c)).length,other=(title==='Dealer'?d.dealer:d.players[Math.max(0,s.seat)]).filter(c=>!used.includes(c));
 return box('tx-result',node('b',title+' · '+T.label(h)),cards(used),node('p',T.details(h),'muted'),node('small',priv===0?'Juega la mesa: ninguna privada.':priv+' privada'+(priv===1?'':'s')+' incluida'+(priv===1?'':'s')+'.','muted'),...(other.length?[node('small','No cuentan: '+other.map(c=>T.rankNames[T.rank(c)]+suitInfo[c[1]][0]).join(' · ')+'.','muted')]:[]));
}
function renderFeedback(){
 const f=$('feedback');f.hidden=s.phase!=='feedback';$('next').hidden=s.phase!=='feedback';if(f.hidden)return;
 const record=s.rows[s.rows.length-1],d=deal(),m=s.c.mode;f.dataset.good=String(record.ok);f.replaceChildren(node('div',record.ok?'✓ Correcto':'✗ Revisa este caso','tx-status'));
 if(m==='identify'||m==='five'){
  const h=target();f.append(node('p',m==='identify'?'Respuesta: '+T.names[h.category]:record.ok?'Tu selección es una combinación óptima.':'La selección no alcanza la mejor combinación posible.'));
  if(m==='five'&&!record.ok&&Array.isArray(record.answer)){const actual=T.eval5(record.answer);f.append(node('p','Seleccionaste: '+T.label(actual)+'.','muted'))}
  f.append(resultBlock('Jugador',h,d));
  if(h.category===4&&h.vector[1]===5)f.append(node('p','El as cuenta como 1 en A–2–3–4–5.','muted'));
 }else if(m==='table'&&s.seat===-1){
  const h=T.best([...d.board,...d.dealer]);f.append(node('p',h.category>=1?'Sí califica: par o superior.':'No califica: carta alta. Esto no significa que todos los jugadores ganen.'),resultBlock('Dealer',h,d));
 }else{
  const x=duel();f.append(node('p',outcomes[x.winner]+'. '+x.explanation));
  if(s.c.why){f.append(node('small','Ganador '+(record.winnerOk?'correcto':'incorrecto')+' · motivo '+(record.reasonOk?'correcto':'incorrecto')+'.'))}
  f.append(resultBlock('Jugador',x.ph,d),resultBlock('Dealer',x.dh,d),node('p',x.qualifies?'Dealer califica (par o mejor).':'Dealer no califica con carta alta; aun así se decide el ganador de la mano.','muted'));
  if(x.ph.category===4&&x.ph.vector[1]===5||x.dh.category===4&&x.dh.vector[1]===5)f.append(node('p','As bajo: A–2–3–4–5 es escalera al 5.','muted'));
 }
 $('next').textContent=s.rows.length>=total()?'Ver resultados':m==='table'&&s.seat>0?'Siguiente posición':'Continuar';
}
function render(){renderPrompt();renderTable();renderControls();renderFeedback();stats()}
function makeConfigDeals(c){let last=-1;return Array.from({length:c.count},()=>{let d=T.deal(c.distribution,c.topic,c.seats,Math.random,last);last=d.id??-1;return d})}
function newSession(c,ds){
 s={id:Date.now()+'-'+Math.random().toString(36).slice(2),c:{...c,count:ds.length},deals:ds,r:0,seat:c.mode==='table'?-1:0,phase:'answer',rows:[],selected:[],pending:null,elapsed:0};running=null;
 display('game');render();startClock();save();DLP.wake();if(timer)clearInterval(timer);timer=setInterval(updateClock,100);
}
function launch(c,ds){let x=DLP.read(SESSION,null);if(validSession(x)&&!confirm('¿Reemplazar la sesión pendiente por esta nueva?'))return;let data=readData();data.settings=c;DLP.write(HISTORY,data);newSession(c,ds||makeConfigDeals(c))}
function complete(answerValue,reasonValue=null){
 if(!s||!['answer','why'].includes(s.phase))return;
 stopClock();const m=s.c.mode,d=deal();let ok=false, expected,pattern,reason=null,winnerOk=null,reasonOk=null;
 if(m==='identify'){let h=target();expected=h.category;ok=answerValue===expected;pattern=T.names[h.category]}
 else if(m==='five'){let h=target();ok=Array.isArray(answerValue)&&answerValue.length===5&&T.valid(answerValue)&&answerValue.every(c=>[...d.board,...d.players[0]].includes(c))&&T.cmp(T.eval5(answerValue).vector,h.vector)===0;expected=bestCards(h,d);pattern=T.names[h.category]}
 else if(m==='table'&&s.seat===-1){expected=T.best([...d.board,...d.dealer]).category>=1;ok=answerValue===expected;pattern='Calificación del dealer'}
 else{let x=duel();expected=x.winner;reason=x.reason;winnerOk=answerValue===expected;reasonOk=!s.c.why||reasonValue===reason;ok=winnerOk&&reasonOk;pattern=T.reasons[reason]}
 let rec={round:s.r,seat:s.seat,date:Date.now(),mode:m,ok,t:num(s.elapsed),pattern,answer:answerValue,expected,reason,reasonValue,winnerOk,reasonOk,topic:d.topic,deal:d};
 s.rows.push(rec);s.phase='feedback';save();DLP.signal(ok);render();
}
function answer(v){
 if(!s||s.phase!=='answer')return;
 if(s.c.mode==='duel'&&s.c.why){s.pending=v;s.phase='why';save();renderPrompt();renderControls();return}
 if(s.c.mode==='five'&&s.selected.length!==5)return;
 complete(v)
}
function answerReason(v){if(s.phase==='why')complete(s.pending,v)}
function next(){
 if(!s||s.phase!=='feedback')return;
 if(s.rows.length>=total()){finish();return}
 if(s.c.mode==='table'&&s.seat===-1)s.seat=s.c.seats-1;
 else if(s.c.mode==='table'&&s.seat>0)s.seat--;
 else{s.r++;s.seat=s.c.mode==='table'?-1:0}
 s.phase='answer';s.pending=null;s.selected=[];s.elapsed=0;running=null;render();startClock();save();window.scrollTo(0,0)
}
function finish(){
 stopClock();DLP.sleep();clearInterval(timer);timer=null;const data=readData(), rows=s.rows,ok=rows.filter(r=>r.ok).length,med=median(rows.filter(r=>r.ok).map(r=>r.t)),entry={id:s.id,date:Date.now(),mode:'texas-'+s.c.mode,name:'Texas · '+modeNames[s.c.mode],n:rows.length,ok,med};
 if(!data.history.some(h=>h.id===s.id)){data.history.push(entry);data.rows.push(...rows);data.history=data.history.slice(-300);data.rows=data.rows.slice(-1500)}
 const persisted=DLP.write(HISTORY,data);if(persisted)try{localStorage.removeItem(SESSION)}catch{}
 display('done');$('summary').replaceChildren(node('h2',modeNames[s.c.mode]),box('stats',stat('Aciertos',ok+'/'+rows.length),stat('Precisión',Math.round(100*ok/rows.length)+'%'),stat('Mediana aciertos',med===null?'—':med.toFixed(1)+' s')),node('small','El objetivo es mejorar la precisión antes de acelerar.'));
 const mistakes=rows.filter(r=>!r.ok);$('errors').replaceChildren(node('h2','Diagnóstico'),node('p',mistakes.length?mistakes.length+' respuesta(s) por reforzar.':'¡Sin errores en esta sesión!','muted'),...groupRows(rows).map(g=>box('tx-statrow',node('span',g.pattern),node('b',g.ok+'/'+g.n))));
 $('retry').hidden=!mistakes.length;$('retry').onclick=()=>{const ds=[...new Set(mistakes.map(r=>r.round))].map(i=>s.deals[i]),c={...s.c,count:ds.length};if(!persisted&&!confirm('El historial de la sesión aún no pudo guardarse. ¿Iniciar otra sesión de todas formas?'))return;newSession(c,ds)};
 $('doneNote').textContent=persisted?'Historial guardado localmente.':'No se pudo guardar el historial. Tu sesión sigue pendiente para intentar guardarla otra vez.';
}
function stat(label,value){return box('stat',node('small',label),node('b',String(value)))}
function groupRows(rows){let map=new Map;for(const r of rows){if(!r||typeof r.pattern!=='string')continue;let g=map.get(r.pattern)||{pattern:r.pattern,n:0,ok:0};g.n++;if(r.ok)g.ok++;map.set(r.pattern,g)}return [...map.values()].sort((a,b)=>(b.n-b.ok)-(a.n-a.ok)||b.n-a.n)}
function refreshHistory(){
 let data=readData(),h=data.history.filter(x=>x&&Number.isFinite(x.n)&&x.n>0&&Number.isFinite(x.ok)),n=h.reduce((a,x)=>a+x.n,0),ok=h.reduce((a,x)=>a+x.ok,0);
 $('overall').replaceChildren(stat('Sesiones',h.length),stat('Respuestas',n),stat('Precisión',n?Math.round(100*ok/n)+'%':'—'));
 let weaknesses=groupRows(data.rows).filter(g=>g.ok<g.n).slice(0,5);
 $('weak').replaceChildren(node('h3','Por reforzar'),...(weaknesses.length?weaknesses.map(g=>box('tx-statrow',node('span',g.pattern),node('b',(g.n-g.ok)+' error(es)'))):[node('p','Completa una práctica para detectar puntos débiles.','muted')]));
 let errors=data.rows.filter(r=>r&&r.ok===false&&T.validDeal(r.deal)&&modeNames[r.mode]);$('review').hidden=!errors.length;
 $('review').onclick=()=>{let recent=errors.slice(-40).reverse(),m=recent[0].mode,selected=recent.filter(r=>r.mode===m),seen=new Set,ds=[];for(let r of selected){let key=JSON.stringify(r.deal);if(!seen.has(key)){seen.add(key);ds.push(r.deal)}if(ds.length===10)break}const seats=ds[0].players.length;ds=ds.filter(d=>d.players.length===seats);let c={mode:m,distribution:'focus',topic:'all',seats,count:ds.length,why:m==='duel'};launch(c,ds)};
 $('history').replaceChildren(node('h3','Últimas sesiones'),...(h.length?h.slice(-5).reverse().map(x=>box('tx-statrow',box('',node('b',x.name||'Texas'),node('small',new Date(x.date).toLocaleDateString('es-MX'))),node('b',x.ok+'/'+x.n))):[node('p','Todavía no hay registros.','muted')]));
}
function pause(){stopClock();save();DLP.sleep();clearInterval(timer);timer=null;display('setup');refreshResume();refreshHistory()}
function resume(){const x=DLP.read(SESSION,null);if(!validSession(x)){refreshResume();return}restoreSettings(x.c);s=x;running=null;display('game');render();startClock();DLP.wake();if(timer)clearInterval(timer);timer=setInterval(updateClock,100)}
function guide(){let examples=[
 ['As; después las cartas restantes.','Ac Jd 8h 5s 2c'],['Par; luego 3 kickers.','8c 8h As Kd 5s'],['Par alto, par bajo, kicker.','Ac Ad 8h 8s Kc'],['Tercia; luego 2 kickers.','Qc Qd Qh As 5c'],['Carta superior de la secuencia.','9c 8s 7h 6d 5c'],['Compara cinco valores de mayor a menor.','Ah Jh 8h 5h 2h'],['Tercia primero, después par.','Kc Kd Kh 8s 8c'],['Cuatro iguales y un kicker.','7c 7d 7h 7s Ac'],['Secuencia del mismo palo.','9h 8h 7h 6h 5h'],['10, J, Q, K, A del mismo palo.','Ah Kh Qh Jh Th']];
 $('rankGuide').replaceChildren(...examples.map((x,i)=>box('tx-guide',box('',node('b',T.names[i]),node('small',x[0])),cards(x[1].split(' ')))).reverse());
}
$('topic').replaceChildren(...Object.entries(T.topics).map(([k,v])=>{let o=node('option',v);o.value=k;return o}));
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>chooseMode(b.dataset.mode));$('distribution').onchange=setupFields;$('topic').onchange=()=>{if($('topic').value!=='all'&&$('distribution').value==='mixed')$('distribution').value='focus';setupFields()};$('start').onclick=()=>launch(config());$('resume').onclick=resume;$('pause').onclick=pause;$('next').onclick=next;$('again').onclick=()=>{display('setup');refreshResume();refreshHistory()};document.addEventListener('visibilitychange',()=>{if(page!=='game'||!s)return;if(document.visibilityState==='hidden'){stopClock();save()}else startClock()});window.addEventListener('pagehide',()=>{if(page==='game'){stopClock();save()}});window.addEventListener('pageshow',()=>{if(page==='game')startClock();else if(page==='setup'){refreshResume();refreshHistory()}});
guide();chooseMode('duel');restoreSettings(readData().settings);refreshResume();refreshHistory();if(new URLSearchParams(location.search).get('resume')==='1'&&validSession(DLP.read(SESSION,null)))resume();

const requestedMode=new URLSearchParams(location.search).get('mode');
if(page==='setup'&&Object.hasOwn(modeNames,requestedMode)){chooseMode(requestedMode);document.querySelector('#modeTitle').scrollIntoView({block:'center'})}
