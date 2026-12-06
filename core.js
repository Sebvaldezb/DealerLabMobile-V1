/* DealerLab V6.0:  engine for new table, chip and simulation modules. Money in half pesos. */
(function(root){'use strict';
const denominations=[{v:5000,n:'Rosa',c:'#e98bb4'},{v:1000,n:'Amarilla',c:'#f5d44c'},{v:500,n:'Morada',c:'#9455cd'},{v:100,n:'Negra',c:'#27252c'},{v:50,n:'Azul',c:'#388bd8'},{v:25,n:'Verde',c:'#329759'},{v:10,n:'Café',c:'#96613e'},{v:5,n:'Naranja',c:'#ed8a32'},{v:2.5,n:'Roja',c:'#cf4249'}].map((d,i)=>({...d,u:d.v*2,i}));
const ranks=['A','2','3','4','5','6','7','8','9','10','J','Q','K'],suits=['♠','♥','♣','♦'];
const rand=n=>Math.floor(Math.random()*n), pick=a=>a[rand(a.length)];
function shoe(){let a=[];for(let d=0;d<6;d++)for(const r of ranks)for(const s of suits)a.push({r,s});for(let i=a.length-1;i>0;i--){let j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function value(c){return c.r==='A'?1:'JQK'.includes(c.r)?10:+c.r}
function total(cards,split=false){const base=cards.reduce((n,c)=>n+value(c),0);const soft=cards.some(c=>c.r==='A')&&base+10<=21;const t=base+(soft?10:0);return {t,soft,bust:t>21,natural:!split&&cards.length===2&&t===21}}
function result(h,d){const p=total(h.cards,h.split),b=total(d);if(p.bust)return 'Cobrar';if(p.natural)return b.natural?'Empate':'Pagar';if(b.natural)return 'Cobrar';if(b.bust)return 'Pagar';return p.t>b.t?'Pagar':p.t===b.t?'Empate':'Cobrar'}
function blackjackProfit(bet){return bet*3/2}
function profit(h,d){return result(h,d)==='Pagar'?(total(h.cards,h.split).natural?blackjackProfit(h.bet):h.bet):0}
const money=u=>'$'+(u/2).toLocaleString('en-US',{maximumFractionDigits:1});
function chipTotal(counts){return counts.reduce((s,n,i)=>s+n*denominations[i].u,0)}
function suggest(u){let a=[];for(const d of denominations){let n=Math.floor(u/d.u);a.push(n);u-=n*d.u}return a}
function optimal(u){if(!Number.isSafeInteger(u)||u<0||u%5!==0||u>2000000)throw Error('Importe no representable');const n=u/5,dp=new Int32Array(n+1),prev=new Int8Array(n+1),coins=denominations.map(d=>d.u/5);for(let j=1;j<=n;j++){let best=Infinity,k=-1;for(let i=0;i<coins.length;i++)if(coins[i]<=j&&dp[j-coins[i]]+1<best){best=dp[j-coins[i]]+1;k=i}dp[j]=best;prev[j]=k}let a=Array(9).fill(0);for(let j=n;j>0;){let i=prev[j];a[i]++;j-=coins[i]}return {count:dp[n],counts:a}}
function canSplit(h,seat,c){return c.splits&&h.cards.length===2&&h.cards[0].r===h.cards[1].r&&seat.hands.length<4&&(!h.splitAce||c.resplitAces)}
function canDouble(h,c){return h.cards.length===2&&!total(h.cards,h.split).natural&&!h.splitAce&&(!h.split||c.das)&&c.doubles}
function makeHand(cards,bet,split=false,splitAce=false){return {cards,bet,split,splitAce,double:false,played:false,settled:false}}
function takeRank(deck,r){const i=deck.findIndex(c=>c.r===r);return i<0?deck.pop():deck.splice(i,1)[0]}
function round(cfg, suppliedDeck){const deck=suppliedDeck ? [...suppliedDeck] : shoe(),seats=Array.from({length:cfg.seats},(_,i)=>({id:i+1,hands:[makeHand([],10*(1+rand(cfg.max/5)))]}));const d=[];for(let pass=0;pass<2;pass++){for(const s of seats)s.hands[0].cards.push(deck.pop());d.push(deck.pop())}if(cfg.splits&&cfg.complex){const h=seats[0].hands[0];const r=pick(cfg.complex==='four'?['8','7','6','9']:['8','7','6','9','A']);deck.unshift(...h.cards);h.cards=[takeRank(deck,r),takeRank(deck,r)];if(cfg.complex==='four'){/* exercise fixture: next three draws produce matching rank, preserving shoe counts */for(let i=0;i<3;i++){const c=takeRank(deck,r);deck.splice(deck.length-i,0,c)}}}return {deck,seats,d,seat:0,hand:0,dealDirection:1}}
// Optional insurance drill: swap cards from the shoe without adding copies.
function forceInsurance(r,win){function swap(i,predicate){if(predicate(r.d[i]))return;const j=r.deck.findIndex(predicate);if(j<0)throw Error('No hay carta disponible');[r.d[i],r.deck[j]]=[r.deck[j],r.d[i]]}swap(0,c=>c.r==='A');swap(1,c=>(value(c)===10)===win);return r}
function insuranceQueue(r,mode){if(!['mixed','ace'].includes(mode)||r.d[0]?.r!=='A')return [];return [...r.seats].reverse().flatMap(s=>{const original=s.hands[0].bet,max=Math.floor(original/10)*5;if(max<5||(mode==='mixed'&&Math.random()<.35))return [];const bet=mode==='ace'||Math.random()<.65?max:5*(1+rand(max/5));return [{seat:s.id-1,bet,original}]})}
function insuranceResult(q,natural){return {decision:natural?'Pagar':'Cobrar',gain:natural?2*q.bet:0}}
function playerAction(r,c){const s=r.seats[r.seat],h=s.hands[r.hand];if(h.cards.length===1)return 'Repartir';const x=total(h.cards,h.split);if(x.bust||x.t===21||h.double)return 'Terminar';if(canSplit(h,s,c)&&(c.complex||Math.random()<.8))return 'Split';if(h.splitAce)return 'Terminar';if(canDouble(h,c)&&[9,10,11].includes(x.t)&&!x.soft&&Math.random()<.65)return 'Doblar';if(x.t<17&&(x.t<12||Math.random()<.82))return 'Pedir';return 'Plantarse'}
function apply(r,c,a){const s=r.seats[r.seat],h=s.hands[r.hand];if(a==='Repartir'||a==='Pedir')h.cards.push(r.deck.pop());else if(a==='Doblar'){if(!canDouble(h,c))throw Error('Doble no permitido');h.bet*=2;h.double=true;h.cards.push(r.deck.pop());h.played=true}else if(a==='Split'){if(!canSplit(h,s,c))throw Error('Split no permitido');const [x,y]=h.cards;const ace=x.r==='A';s.hands.splice(r.hand,1,makeHand([x],h.bet,true,ace),makeHand([y],h.bet,true,ace))}else if(a==='Plantarse'||a==='Terminar')h.played=true;else throw Error('Acción no válida')}
// New rounds play left-to-right; pre-V6 saved rounds retain their original cursor.
function advancePlayer(r){let s=r.seats[r.seat];if(++r.hand<s.hands.length)return true;r.hand=0;r.seat+=r.dealDirection===1?1:-1;return r.seat>=0&&r.seat<r.seats.length}
function advanceResolution(r,seat,hand){if(hand+1<r.seats[seat].hands.length)return {seat,hand:hand+1};return seat>0?{seat:seat-1,hand:0}:null}
function dealTarget(r,index){const n=r.seats.length,slot=index%(n+1);return slot===n?null:r.dealDirection===1?slot:n-1-slot}
function dealtCount(r,index,seat){const n=r.seats.length,slot=seat===null?n:r.dealDirection===1?seat:n-1-seat;return Number(index>slot)+Number(index>n+1+slot)}
function finishDealer(r,c){while(total(r.d).t<17||(c.h17&&total(r.d).t===17&&total(r.d).soft))r.d.push(r.deck.pop())}
function finishRound(r,c){if(total(r.d).natural){r.seats.forEach(s=>s.hands.forEach(h=>h.played=true));return r}let guard=0;while(r.seat>=0&&r.seat<r.seats.length&&guard++<1000){const h=r.seats[r.seat].hands[r.hand];if(h.played){advancePlayer(r);continue}apply(r,c,playerAction(r,c))}if(guard>=1000)throw Error('Ronda sin terminar');finishDealer(r,c);return r}
const api={denominations,rand,pick,shoe,value,total,result,profit,blackjackProfit,money,chipTotal,suggest,optimal,canSplit,canDouble,makeHand,round,playerAction,apply,advancePlayer,advanceResolution,dealTarget,dealtCount,finishDealer,finishRound,forceInsurance,insuranceQueue,insuranceResult};if(typeof module!=='undefined')module.exports=api;else root.DL=api;
})(typeof window!=='undefined'?window:globalThis);
