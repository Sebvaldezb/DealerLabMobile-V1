/* DealerLab V5.4. All monetary amounts use integer half-pesos. */
(function(root){'use strict';
const C=typeof module!=='undefined'?require('./core.js'):root.DL;
const modes={stacks:'Lectura de stacks',audit:'Auditoría de mesa',insurance:'Seguros 2:1',chipeo:'Chipeo físico'};
const optimal=C.optimal;
function stackQuestion(level){let max=level==='basic'?2:level==='advanced'?4:3,number=1+C.rand(max),a=[];let pool=level==='basic'?[3,4,5,6,7,8]:[0,1,2,3,4,5,6,7,8];for(let i=0;i<number;i++){let index=C.pick(pool);a.push({index,count:1+C.rand(level==='basic'?5:level==='advanced'?12:8)})}return {mode:'stacks',stacks:a,expected:a.reduce((sum,s)=>sum+s.count*C.denominations[s.index].u,0)}}
function insuranceQuestion(){let bet=10*(1+C.rand(400)),insurance=5*(1+C.rand(bet/10)),win=C.rand(2)===0,rank=C.pick(win?['10','J','Q','K']:['A','2','3','4','5','6','7','8','9']);return {mode:'insurance',bet,insurance,d:[{r:'A',s:'♠'},{r:rank,s:'♥'}],decision:win?'Pagar':'Cobrar',expected:win?insurance*2:0}}
function auditQuestion(){let cfg={seats:1,max:2000,splits:true,doubles:true,das:true,resplitAces:false,h17:false,complex:C.rand(4)===0?'pair':''};let r=C.finishRound(C.round(cfg),cfg),h=C.pick(r.seats[0].hands),decision=C.result(h,r.d),pay=C.profit(h,r.d),shown=decision,shownPay=pay,kind=C.rand(3);if(kind===1){shown=C.pick(['Cobrar','Empate','Pagar'].filter(x=>x!==decision));shownPay=shown==='Pagar'?h.bet:0}else if(kind===2&&decision==='Pagar'){shownPay=pay+5*(1+C.rand(4))}else if(kind===2){shown=C.pick(['Cobrar','Empate','Pagar'].filter(x=>x!==decision));shownPay=shown==='Pagar'?h.bet:0}return {mode:'audit',h,d:r.d,decision,expected:pay,shown,shownPay,valid:shown===decision&&shownPay===pay}}
const api={modes,optimal,stackQuestion,insuranceQuestion,auditQuestion};if(typeof module!=='undefined')module.exports=api;else root.DLPro=api;
})(typeof window!=='undefined'?window:globalThis);
