/* DealerLab Ultimate Texas Hold'em — pure evaluation and realistic one-deck deals. */
(function(root){
'use strict';
const ranks='23456789TJQKA', suits='cdhs', rankNames=['','','2','3','4','5','6','7','8','9','10','J','Q','K','A'];
const names=['Carta alta','Par','Doble par','Tercia','Escalera','Color','Full house','Póquer','Escalera de color','Escalera real'];
const plural={2:'doses',3:'treses',4:'cuatros',5:'cincos',6:'seises',7:'sietes',8:'ochos',9:'nueves',10:'dieces',11:'J',12:'Q',13:'K',14:'ases'};
const deck=()=>[...ranks].flatMap(r=>[...suits].map(s=>r+s));
const rank=c=>ranks.indexOf(c[0])+2;
const valid=cards=>Array.isArray(cards)&&cards.every(c=>typeof c==='string'&&c.length===2&&ranks.includes(c[0])&&suits.includes(c[1]))&&new Set(cards).size===cards.length;
const cmp=(a,b)=>{for(let i=0;i<Math.max(a.length,b.length);i++){let d=(a[i]||0)-(b[i]||0);if(d)return Math.sign(d)}return 0};
function eval5(cards){
 if(cards.length!==5||!valid(cards))throw new Error('Se requieren cinco cartas distintas.');
 const values=cards.map(rank).sort((a,b)=>b-a), uniq=[...new Set(values)], counts=uniq.map(v=>[v,values.filter(n=>n===v).length]).sort((a,b)=>b[1]-a[1]||b[0]-a[0]);
 const flush=cards.every(c=>c[1]===cards[0][1]), straight=uniq.length===5?(uniq[0]-uniq[4]===4?uniq[0]:uniq.join(',')==='14,5,4,3,2'?5:0):0;
 let vector;
 if(flush&&straight)vector=[straight===14?9:8,straight];
 else if(counts[0][1]===4)vector=[7,counts[0][0],counts[1][0]];
 else if(counts[0][1]===3&&counts[1][1]===2)vector=[6,counts[0][0],counts[1][0]];
 else if(flush)vector=[5,...values];
 else if(straight)vector=[4,straight];
 else if(counts[0][1]===3)vector=[3,counts[0][0],...counts.slice(1).map(x=>x[0])];
 else if(counts[0][1]===2&&counts[1][1]===2)vector=[2,counts[0][0],counts[1][0],counts[2][0]];
 else if(counts[0][1]===2)vector=[1,counts[0][0],...counts.slice(1).map(x=>x[0])];
 else vector=[0,...values];
 return {category:vector[0],vector,cards:[...cards]};
}
function best(cards){
 if(cards.length!==7||!valid(cards))throw new Error('Se requieren siete cartas distintas.');
 let result=null;
 for(let a=0;a<7;a++)for(let b=a+1;b<7;b++){
  let taken=cards.filter((_,i)=>i!==a&&i!==b),h=eval5(taken);
  if(!result||cmp(h.vector,result.vector)>0)result=h;
 }
 return result;
}
const label=h=>{const [c,...v]=h.vector,fmt=n=>rankNames[n];switch(c){
 case 9:return names[c];case 8:case 4:return names[c]+' al '+fmt(v[0]);case 7:case 3:case 1:return names[c]+' de '+plural[v[0]];case 6:return 'Full de '+plural[v[0]]+' sobre '+plural[v[1]];case 2:return 'Doble par: '+fmt(v[0])+' y '+fmt(v[1]);default:return names[c]+' al '+fmt(v[0]);}};
const details=h=>{const [c,...v]=h.vector, val=v.map(x=>rankNames[x]).join(' · ');return c===9?'10 · J · Q · K · A':c===8||c===4?'Extremo alto: '+rankNames[v[0]]:c===0||c===5?'Orden de comparación: '+val:c===1?'Par y kickers: '+val:c===2?'Par alto, par bajo y kicker: '+val:c===3?'Tercia y kickers: '+val:c===6?'Tercia y par: '+val:'Póquer y kicker: '+val;};
const reasons={category:'Jerarquía de jugadas',high:'Carta alta',pair:'Par más alto',twoHigh:'Par alto del doble par',twoLow:'Segundo par',trips:'Tercia más alta',quads:'Póquer más alto',fullTrips:'Tercia del full house',fullPair:'Par del full house',straight:'Escalera más alta',flush:'Carta de color más alta',kicker1:'Primer kicker',kicker2:'Segundo kicker',kicker3:'Tercer kicker',tie:'Empate: mismas cinco cartas en valor',board:'Empate: juega la mesa'};
function showdown(board,p,d){
 if(board.length!==5||p.length!==2||d.length!==2||!valid([...board,...p,...d]))throw new Error('Reparto no válido.');
 const ph=best([...board,...p]), dh=best([...board,...d]), bh=eval5(board), order=cmp(ph.vector,dh.vector), winner=order>0?'player':order<0?'dealer':'tie';
 const playerBoard=cmp(ph.vector,bh.vector)===0,dealerBoard=cmp(dh.vector,bh.vector)===0;
 let reason, explanation;
 if(!order){reason=playerBoard&&dealerBoard?'board':'tie';explanation=reason==='board'?'Las cinco comunitarias forman la mejor jugada de ambos. Las cartas privadas no mejoran la mesa.':'Las mejores cinco cartas tienen el mismo valor. Los palos y las cartas sobrantes no desempatan.';}
 else {let i=ph.vector.findIndex((v,j)=>v!==dh.vector[j]),c=ph.category;
  if(i===0){reason='category';explanation=label(order>0?ph:dh)+' supera a '+label(order>0?dh:ph)+'.';}
  else {
   const rule={0:['high','high','high','high','high'],1:['pair','kicker1','kicker2','kicker3'],2:['twoHigh','twoLow','kicker1'],3:['trips','kicker1','kicker2'],4:['straight'],5:['flush','flush','flush','flush','flush'],6:['fullTrips','fullPair'],7:['quads','kicker1'],8:['straight'],9:[]};
   reason=rule[c][i-1];const hi=order>0?ph:dh,lo=order>0?dh:ph;explanation=reasons[reason]+(c===0||c===5?' (posición '+i+' de las cinco)':'')+': '+rankNames[hi.vector[i]]+' supera a '+rankNames[lo.vector[i]]+'.';
  }
 }
 return {ph,dh,bh,winner,reason,explanation,playerBoard,dealerBoard,qualifies:dh.category>=1};
}
const raw=[
 ['high','2c 5d 8h Js Kc','Ad 3s','Qh 4s','player','high'],
 ['high','Kc 9d 6h 3s 2c','Ac Qd','Ah Td','player','high'],
 ['high','Kc 9d 6h 3s 2c','Ac Qd','Ah Qs','tie','tie'],
 ['pair','2c 5d 8h Js Kc','Kd 3s','Jd 4s','player','pair'],
 ['category','2c 5d 8h Js Kc','Kd 3s','Qd 4s','player','category'],
 ['kicker','8c 8d As Jh 3s','Kc 2d','Qh 4c','player','kicker2'],
 ['kicker','8c 8d 6s 4h 2c','Kc Qd','Kh Jd','player','kicker2'],
 ['kicker','8c 8d As Kh 2c','Qc 3d','Jh 4c','player','kicker3'],
 ['kicker','8c 8d 4s 3h 2c','Kc 7d','Qh 6c','player','kicker1'],
 ['board','8c 8d As Kh Qs','7c 2d','Jd 4c','tie','board'],
 ['tie','8c 8d As 4h 2c','Kc Qd','Kh Qs','tie','tie'],
 ['two','Ac Kd 4h 7s 2c','Ad 4d','Kh 7h','player','twoHigh'],
 ['two','Ac Ad 8h 4s 2c','8d 3s','4d 6h','player','twoLow'],
 ['kicker','Ac Ad 8h 8s 2c','Kd 3s','Qd 6h','player','kicker1'],
 ['counterfeit','Kc Kd Qh Qs 9c','9d 2s','Ah 3d','dealer','kicker1'],
 ['category','Ac 8d 4h 7s 2c','Ad 4d','Ah 3h','player','category'],
 ['trips','2c 8d 5h Js Kc','2h 2s','8h 8s','dealer','trips'],
 ['kicker','8c 8d 8h 3s 2c','Ad Js','Ah Qs','dealer','kicker2'],
 ['board','8c 8d 8h As Ks','7c 2d','Jd 4c','tie','board'],
 ['straight','5c 6d 7h 8s Kc','9d 3s','4h 2s','player','straight'],
 ['wheel','Ac 2d 3h 4s Kc','5d 8s','5h 6s','dealer','straight'],
 ['board','5c 6d 7h 8s 9c','Kd 2s','Qh 3s','tie','board'],
 ['category','2c 3d 4h 5s 9c','Ad 8s','9h 2s','player','category'],
 ['flush','Ah Jh 8h 3h 2c','Kh 7d','Qh 4s','player','flush'],
 ['flush','Ah Kh 9h 5h 2c','Qh 3d','Jh 4s','player','flush'],
 ['board','Ah Kh Jh 8h 5h','3h 2s','4h 9c','tie','board'],
 ['category','Ah Jh 8h 3h 2c','Kh 7d','Ad Jd','player','category'],
 ['full','8c 8d Kh Kd 2c','8h 3s','Ks 4s','dealer','fullTrips'],
 ['full','8c 8d 8h Ks 2c','Kd 3s','2d 4s','player','fullPair'],
 ['category','8c 8d Kh Kd 2c','8h 3s','As 4s','player','category'],
 ['quads','8c 8d Kc Kd 2h','8h 8s','Kh Ks','dealer','quads'],
 ['kicker','8c 8d 8h 8s 2c','Ad 3s','Qh 4s','player','kicker1'],
 ['board','8c 8d 8h 8s Ac','Kd 3s','Qh 4s','tie','board'],
 ['straight','5h 6h 7h 8h Kc','9h 3s','4h 2s','player','straight'],
 ['board','Th Jh Qh Kh Ah','Kd 3s','Qd 4s','tie','board'],
 ['category','Th Jh Qh Kh 2c','Ah 3d','9h 4s','player','category'],
 ['category','2c 5d 8h Js Kc','2d 2h','Jd 4s','player','category'],
 ['board','Ac Kd Qh Js 9c','2d 3s','4h 5s','tie','board'],
 ['wheel','Ac 2d 3h 4s Kc','5d 8s','5h Qs','tie','tie'],
 ['flush','Ah Kh Qh Jh 9h','8h 7d','Th 4s','dealer','category'],
 ['counterfeit','Ac Ad 8h 8s Kc','2d 2h','Qh 4s','tie','board'],
 ['noKicker','8c 8d As Kh 3s','Qc 2d','Qh 4c','tie','tie'],
 ['noKicker','Ac Ad 8h 8s 3c','Kd 2d','Kh 7s','tie','tie'],
 ['noKicker','4c 5d 6h 7s Kc','8d As','8h Qs','tie','tie'],
 ['noKicker','8c 8d 8h As 2c','Ks 3d','Kh 4s','tie','tie'],
 
 ['high','Ac Kd Qh Js 8c','9d 3s','7h 5s','player','high'],
 ['flush','Ah Kh Qh Jh 2c','9h 7d','8h 4s','player','flush'],
 ['straight','5c 6d 7h 8s 9c','Td 3s','Ah Qs','player','straight'],
 ['full','8c 8d 8h Ks Kc','Kd As','2d 4s','player','fullTrips'],
 ['sf','5h 6h 7h 8h Kc','9h 3s','4h 2s','player','straight'],
 ['royal','Th Jh Qh Kh 2c','Ah 3d','9h 4s','player','category'],
 ['royal','Th Jh Qh Kh Ah','Kd 3s','Qd 4s','tie','board']
];
const fixtures=raw.map(([topic,b,p,d,winner,reason],i)=>({id:i,topic,board:b.split(' '),players:[p.split(' ')],dealer:d.split(' '),winner,reason}));
const topics={all:'Todos los casos',high:'Carta alta',pair:'Par más alto',two:'Doble par',trips:'Tercia',kicker:'Kickers',board:'Juega la mesa',noKicker:'Kicker no entra',tie:'Empate de valor',counterfeit:'Doble par desplazado',straight:'Escalera',wheel:'As bajo (A–5)',flush:'Color',full:'Full house',quads:'Póquer',sf:'Escalera de color',royal:'Escalera real',category:'Diferente jerarquía'};
function shuffle(a,rng=Math.random){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function natural(seats=1,rng=Math.random){const d=shuffle(deck(),rng);const players=Array.from({length:seats},()=>d.splice(0,2));return {board:d.splice(0,5),players,dealer:d.splice(0,2),topic:'natural'};}
function focused(topic='all',seats=1,rng=Math.random,exclude=-1){
 let pool=fixtures.filter(f=>topic==='all'||f.topic===topic);if(!pool.length)pool=fixtures;
 const alternatives=pool.filter(f=>f.id!==exclude);if(alternatives.length)pool=alternatives;
 const f=pool[Math.floor(rng()*pool.length)], perm=shuffle([...suits],rng),cvt=arr=>arr.map(c=>c[0]+perm[suits.indexOf(c[1])]);
 let board=shuffle(cvt(f.board),rng),player=shuffle(cvt(f.players[0]),rng),dealer=shuffle(cvt(f.dealer),rng);
 // Vary ranks in selected non-sequence cases, retaining the exact categories, outcome and decisive criterion.
 const before=showdown(board,player,dealer);
 if(!['straight','wheel','sf','royal'].includes(f.topic)&&![4,8,9].includes(before.ph.category)&&![4,8,9].includes(before.dh.category)){
  const old=[...new Set([...board,...player,...dealer].map(c=>c[0]))].sort((a,b)=>ranks.indexOf(a)-ranks.indexOf(b));
  const fresh=shuffle([...ranks],rng).slice(0,old.length).sort((a,b)=>ranks.indexOf(a)-ranks.indexOf(b));
  const transform=cs=>cs.map(c=>fresh[old.indexOf(c[0])]+c[1]);
  const nb=transform(board),np=transform(player),nd=transform(dealer),after=showdown(nb,np,nd);
  if(after.winner===before.winner&&after.reason===before.reason&&after.ph.category===before.ph.category&&after.dh.category===before.dh.category&&after.playerBoard===before.playerBoard&&after.dealerBoard===before.dealerBoard){board=nb;player=np;dealer=nd;}
 }
 if(rng()<.5)[player,dealer]=[dealer,player];
 const used=new Set([...board,...player,...dealer]), rest=shuffle(deck().filter(c=>!used.has(c)),rng), players=Array.from({length:seats-1},()=>rest.splice(0,2));players.splice(Math.floor(rng()*seats),0,player);
 return {board,players,dealer,topic:f.topic,id:f.id};
}
function deal(kind,topic,seats=1,rng=Math.random,exclude=-1){return kind==='natural'?natural(seats,rng):kind==='focus'||topic!=='all'||rng()<.62?focused(topic,seats,rng,exclude):natural(seats,rng)}
function validDeal(d){return !!d&&Array.isArray(d.board)&&d.board.length===5&&Array.isArray(d.dealer)&&d.dealer.length===2&&Array.isArray(d.players)&&d.players.length>=1&&d.players.length<=7&&d.players.every(p=>Array.isArray(p)&&p.length===2)&&valid([...d.board,...d.dealer,...d.players.flat()])}
const api={ranks,suits,names,rankNames,deck,rank,valid,cmp,eval5,best,label,details,reasons,showdown,fixtures,topics,shuffle,natural,focused,deal,validDeal};
if(typeof module!=='undefined')module.exports=api;else root.DLT=api;
})(typeof window!=='undefined'?window:globalThis);
