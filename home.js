'use strict';
const $=id=>document.getElementById(id);
const keys=['dealerlab.instant.v1','dealerlab.speed.v4','dealerlab-pagos-3-2-v1','dealerlab.liquidacion.v1','dealerlab.history.v5','dealerlab.preferences.v5','dealerlab.session.v5','dealerlab.last.v5','dealerlab.smart.v53','dealerlab.smart.session.v53','dealerlab.pro.v54','dealerlab.pro.sessions.v54','dealerlab.analytics.goals.v55','dealerlab.bonus.session.rc3','dealerlab.roulette.v70','dealerlab.roulette.session.v70','dealerlab.texas.v80','dealerlab.texas.session.v80'];
const oldNames=['Clásico','Lectura / velocidad','Pagos numéricos','Liquidación clásica'];
const modeNames={recognize:'Lectura instantánea',draw:'Reparto acumulativo',compare:'Duelo de totales',sprint:'Sprint de mesa',sum:'Sumas clásicas',resolve:'Resolución',table:'Mesa clásica',chips:'Pagos con fichas',sim:'Simulador profesional',bonus:'Bonos'};
function el(tag,t,cls){const e=document.createElement(tag);e.textContent=t;if(cls)e.className=cls;return e}
function getHistory(){return [...keys.slice(0,5),keys[8],keys[10],keys[14],keys[16]].flatMap((k,i)=>{let h=DLP.read(k,{})?.history;return Array.isArray(h)?h.flatMap(x=>{if(!x||!Number.isFinite(x.n)||x.n<=0)return [];const ok=Number.isFinite(x.ok)?x.ok:Math.round((x.acc||0)*x.n);return [{name:x.name||modeNames[x.mode]||oldNames[i],date:new Date(x.date).getTime()||0,n:x.n,ok:Math.max(0,Math.min(x.n,ok)),seconds:Number.isFinite(x.med)?x.med:Number.isFinite(x.avg)?x.avg/1000:null,metric:Number.isFinite(x.med)?'mediana':'promedio',source:i}]}):[]}).sort((a,b)=>b.date-a.date)}
function statGrid(id,h){const n=h.reduce((s,x)=>s+x.n,0),ok=h.reduce((s,x)=>s+x.ok,0);$(id).replaceChildren(...[['Sesiones',h.length],['Respuestas',n],['Precisión',n?Math.round(ok/n*100)+'%':'—']].map(([t,v])=>{let e=el('div','','stat');e.append(el('small',t),el('b',v));return e}))}
function progress(){physicalSummary();const smart=DLP.read(keys[8],{history:[],rows:[]});const weak=DLS.profile(Array.isArray(smart?.rows)?smart.rows:[]).filter(x=>x.n>=4).sort((a,b)=>b.weight-a.weight);$('smartHint').textContent=DLP.read(keys[9],null)?'Tienes una sesión inteligente pendiente.':weak.length?'Enfoque sugerido: '+weak[0].name+'.':'Diagnóstico, refuerzo y objetivos a tu ritmo.';const hist=getHistory();statGrid('summary',hist);statGrid('homeSummary',hist);$('newHistory').replaceChildren(...(hist.length?hist.slice(0,30).map(x=>el('div',`${x.name} · ${x.ok}/${x.n}${x.seconds!==null?' · '+x.seconds.toFixed(2)+' s ('+x.metric+')':''} · ${x.date?new Date(x.date).toLocaleDateString('es-MX'):'Sin fecha'}`,'entry')):[el('p','Aún no hay sesiones.','muted')]));$('legacy').replaceChildren(...[...oldNames,'Práctica y simulador','Smart Training','Práctica profesional','Ruleta','Ultimate Texas'].map((x,i)=>el('div',`${x}: ${hist.filter(y=>y.source===i).length} sesiones registradas`,'entry')))}
function physicalSummary(){const raw=DLP.read(keys[10],{});const rows=Array.isArray(raw?.physical)?raw.physical.filter(x=>Number.isFinite(x.seconds)&&x.seconds>=0):[];$('physicalSummary').replaceChildren(el('p',rows.length?`${rows.length} intentos · mejor marca ${Math.min(...rows.map(x=>x.seconds)).toFixed(1)} s`:'Aún no hay intentos de chipeo.','muted'))}
const games={bj:'Blackjack',tx:'Ultimate Texas Hold’em',rt:'Ruleta'};
const library={
bj:[
['Lectura','Sumas flash','Reconoce el total de un vistazo','velocidad.html?mode=recognize'],
['Lectura','Reparto acumulativo','Suma cada carta nueva','velocidad.html?mode=draw'],
['Resolución','Duelo de totales','Compara dos totales cercanos','velocidad.html?mode=compare'],
['Resolución','Mano individual','Dobles y splits','practica.html?mode=resolve&seats=1'],
['Resolución','Mesa completa','Siete posiciones de derecha a izquierda','practica.html?mode=resolve&seats=7'],
['Pagos','Cálculo de Blackjack 3:2','Calcula el premio mentalmente','pagos.html'],
['Pagos','Pagar con fichas','Construye el importe exacto','practica.html?mode=chips'],
['Pagos','Bonos','Par Perfecto y Lucky Lucky','bonos.html'],
['Pagos','Seguros','Resuelve al destapar el as','profesional.html?mode=insurance'],
['Práctica profesional','Simulador de mesa','Reparte y liquida una ronda completa','practica.html?mode=sim'],
['Práctica profesional','Auditoría','Detecta errores en decisiones y pagos','profesional.html?mode=audit'],
['Práctica profesional','Lectura de stacks','Cuenta fichas sin ver el total','profesional.html?mode=stacks'],
['Práctica profesional','Chipeo físico','200 fichas en 10 pilas','profesional.html?mode=chipeo'],
['Práctica profesional','Entrenador clásico','Práctica e historial original','clasico.html']],
tx:[['Lectura','Identificar jugada','Reconoce la jerarquía de la mano','texas.html?mode=identify'],['Lectura','Mejores cinco cartas','Elige las cinco que cuentan','texas.html?mode=five'],['Resolución','Jugador contra dealer','Kickers, pares y empates','texas.html?mode=duel'],['Resolución','Resolver mesa','Califica al dealer y compara cada mano','texas.html?mode=table']],
rt:[['Fundamentos','Cálculo mental','Tablas y multiplicadores hasta 100','roulette.html?mode=tables'],['Fundamentos','Reconocer apuestas','Identifica la posición en el tapete','roulette.html?mode=recognize'],['Pagos','Pagos combinados','Suma apuestas ganadoras','roulette.html?mode=combined'],['Pagos','Pagar con fichas','Construye el premio','roulette.html?mode=chips']]};
let current=DLP.read('dl.game','bj');if(!Object.hasOwn(games,current))current='bj';
const fold=x=>x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
function showGames(){
 const query=fold($('find').value);let count=0,group='',list;
 $('choices').replaceChildren();
 for(const b of document.querySelectorAll('[data-game]'))b.setAttribute('aria-pressed',String(!query&&b.dataset.game===current));
 $('overview').hidden=!!query||current==='bj';$('overview').href=current==='tx'?'texas.html':'roulette.html';
 $('smartBox').hidden=!!query||current!=='bj';
 for(const k of query?Object.keys(games):[current])for(const [section,title,desc,url] of library[k]){
 if(!fold([games[k],section,title,desc].join(' ')).includes(query))continue;
 const heading=query?games[k]:section;
 if(group!==heading){group=heading;list=el('div','','exerciseList');$('choices').append(el('h3',group),list)}
 const link=el('a','','exercise');link.href=url;link.onclick=()=>DLP.write('dl.game',k);
 const copy=el('span','','grow');copy.append(el('b',title),el('small',desc));const arrow=el('span','›','arrow');arrow.setAttribute('aria-hidden','true');link.append(copy,arrow);list.append(link);count++;
 }
 $('gameName').textContent=query?(count?count+' resultado'+(count===1?'':'s'):'Sin resultados'):games[current];
 if(!count)$('choices').append(el('p','Prueba con “fichas”, “kicker” o “bonos”.','muted'));
}
for(const b of document.querySelectorAll('[data-game]'))b.onclick=()=>{current=b.dataset.game;DLP.write('dl.game',current);$('find').value='';showGames()};
$('find').oninput=showGames;showGames();
function openPage(id){if(!['progress','settings'].includes(id))id='home';
 for(const k of ['home','progress','settings'])$(k).hidden=k!==id;
 for(const b of document.querySelectorAll('.nav button'))if(b.dataset.open===id)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
 if(id==='progress')progress();if(id==='home'&&$('update').textContent==='Recargar aplicación'&&!$('find').value)location.reload();window.scrollTo(0,0);const title=$(id).querySelector('h1');title.tabIndex=-1;title.focus({preventScroll:true})}

document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{location.hash=b.dataset.open;openPage(b.dataset.open)});document.querySelectorAll('[data-pref]').forEach(i=>{const k=i.dataset.pref,v=DLP.get()[k];if(i.type==='checkbox')i.checked=v;else i.value=v;i.onchange=()=>{$('saved').textContent=DLP.set(k,i.type==='checkbox'?i.checked:i.value)?'Preferencias guardadas.':'No se pudo guardar en este dispositivo.'}});
function refreshResume(){const tx=DLP.read(keys[17],null);$('texasResume').hidden=!(tx&&['answer','why','feedback'].includes(tx.phase)&&Array.isArray(tx.deals));const rt=DLP.read(keys[15],null);$('rouletteResume').hidden=!(rt&&['answer','feedback'].includes(rt.phase));const s=DLP.read(keys[6],null);$('resumeCard').hidden=!(s&&s.phase!=='done'&&s.c);const b=DLP.read('dealerlab.bonus.session.rc3',null);$('bonusResume').hidden=!(b&&['answer','feedback'].includes(b.phase)&&Array.isArray(b.queue)&&b.i<b.queue.length);const last=DLP.read(keys[7],null);if(last&&/^(velocidad\.html\?mode=(recognize|draw|compare)|pagos\.html|bonos\.html|practica\.html\?mode=(chips|sim|resolve)(&seats=[137])?)$/.test(last)){$('quick').href=last;$('quick').textContent='Inicio rápido · Última actividad'}}
refreshResume();progress();openPage(location.hash.slice(1));window.addEventListener('hashchange',()=>openPage(location.hash.slice(1)));window.addEventListener('pageshow',()=>{refreshResume();progress()});
$('export').onclick=()=>{try{const values=Object.fromEntries(keys.map(k=>{const raw=localStorage.getItem(k);return [k,raw===null?null:JSON.parse(raw)]}));const data={format:'dealerlab-v5-backup',data:values};let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='DealerLab-respaldo.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}catch{alert('No se pudo leer todo el historial. No se creó un respaldo incompleto. Conserva tus datos y revisa el diagnóstico.')}};
$('import').onchange=async e=>{try{let f=e.target.files[0];if(!f)return;let x=JSON.parse(await f.text());if(x.format!=='dealerlab-v5-backup'||!x.data||typeof x.data!=='object')throw Error();for(let i=0;i<5;i++){let d=x.data[keys[i]];if(d!=null&&(!Array.isArray(d.history)||!Array.isArray(d[i===1||i===4?'review':'errors'])))throw Error()}if(x.data[keys[8]]!=null&&(!Array.isArray(x.data[keys[8]].history)||!Array.isArray(x.data[keys[8]].rows)))throw Error();if(x.data[keys[10]]!=null&&(!Array.isArray(x.data[keys[10]].history)||!Array.isArray(x.data[keys[10]].review)||!Array.isArray(x.data[keys[10]].physical)))throw Error();if(x.data[keys[11]]!=null&&(typeof x.data[keys[11]]!=='object'||Array.isArray(x.data[keys[11]])))throw Error();if(x.data[keys[12]]!=null&&(typeof x.data[keys[12]]!=='object'||Array.isArray(x.data[keys[12]])))throw Error();if(x.data[keys[14]]!=null&&(!Array.isArray(x.data[keys[14]].history)||!Array.isArray(x.data[keys[14]].rows)))throw Error();if(x.data[keys[16]]!=null&&(!Array.isArray(x.data[keys[16]].history)||!Array.isArray(x.data[keys[16]].rows)))throw Error();if(confirm('¿Restaurar los datos del respaldo y reemplazar los datos actuales incluidos?')){const result=DLDiagnostics.restore(keys,x.data);alert(result.ok?'Respaldo restaurado.':result.rolledBack?'No se pudo restaurar. Se recuperaron los valores anteriores.':'No se pudo garantizar la recuperación completa. Conserva tu respaldo y no borres los datos.');if(result.ok)location.reload();else progress()}}catch{alert('Archivo de respaldo no válido.')}e.target.value=''};
const status=t=>{$('updateStatus').hidden=false;$('updateStatus').textContent=t};
async function check(){const h=await DLDiagnostics.workerHealth();$('offline').textContent=h.ok?'V'+DLRelease.version+' · Archivos disponibles sin conexión':h.mismatch?'Actualización en curso':h.reason||'Preparando archivos…'}
if('serviceWorker'in navigator&&isSecureContext){
 const worker=navigator.serviceWorker;
 let reg,checking=false,last=0,controlled=!!worker.controller;
 function refresh(){if(!$('home').hidden&&!$('find').value&&!document.hidden)location.reload();else{status('Hay cambios disponibles. Recarga cuando termines.');$('update').textContent='Recargar aplicación';$('update').onclick=()=>location.reload()}}
 worker.addEventListener('controllerchange',()=>{if(controlled)refresh();controlled=true;check()});
 async function sync(manual=false){
 if(navigator.onLine===false){status('Sin conexión. Se comprobará al reconectar.');return}
 if(checking||(!manual&&Date.now()-last<15000))return;
 checking=true;last=Date.now();
 try{
 reg=reg||await worker.register('./sw.js',{updateViaCache:'none'});
 if(manual)status('Buscando cambios…');
 if(reg.active)await reg.update();
 if(reg.installing||reg.waiting)status('Descargando cambios…');
 else if(manual){location.reload();return}
 else if(worker.controller&&navigator.onLine){
 const response=await fetch('./release.js?check='+Date.now(),{cache:'no-store'});
 const match=(await response.text()).match(/"version"\s*:\s*"([^"]+)"/);
 if(match&&match[1]!==DLRelease.version){let token='dl.reload.'+match[1];if(!sessionStorage.getItem(token)){sessionStorage.setItem(token,'1');refresh()}}
 }
 await check();
 }catch{status('No se pudo comprobar la versión. Vuelve a intentarlo con conexión.')}finally{checking=false}
 }
 $('update').onclick=()=>sync(true);sync();check();
 window.addEventListener('online',()=>{last=0;sync()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(!$('home').hidden&&$('update').textContent==='Recargar aplicación'&&!$('find').value)location.reload();else sync()}});
 window.addEventListener('pageshow',e=>{if(e.persisted)sync()});
}else{$('offline').textContent='Abre la versión HTTPS para activar el modo sin conexión.';$('update').hidden=true}
