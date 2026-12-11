// Fixed-parameter daily research experiment. No optimization or order routing.
// Chronological split at 480 bars, with 240 subsequent bars reserved for evaluation.
// Model: 20/60 EMA regime, directional paper exposure of 50% of equity.
export const CONFIG=Object.freeze({warmup:480,fast:20,slow:60,allocation:.5,fee:.001,slip:.0004,shortCarry:.0003,halt:.20,interval:86400});
const ema=(a,v,n)=>a+(v-a)*2/(n+1);
export function validateDaily(rows){
 if(!Array.isArray(rows)||rows.length<=CONFIG.warmup)throw Error("Insufficient daily data");
 rows.forEach((r,i)=>{if(r.length!==6||!r.every(Number.isFinite)||r[1]<=0||r[3]<=0||r[2]<Math.max(r[1],r[4])||r[3]>Math.min(r[1],r[4])||r[5]<0||(i&&r[0]-rows[i-1][0]!==86400))throw Error("Invalid daily candle "+i)});
 return rows;
}
export class RegimeDesk{
 constructor(rows){
  this.rows=validateDaily(rows);this.i=CONFIG.warmup-1;this.fast=rows[0][4];this.slow=this.fast;
  for(let j=1;j<=this.i;j++){this.fast=ema(this.fast,rows[j][4],CONFIG.fast);this.slow=ema(this.slow,rows[j][4],CONFIG.slow)}
  this.balance=10000;this.qty=0;this.entry=0;this.entryFee=0;this.entryCarry=0;this.equity=10000;this.peak=10000;this.dd=0;this.fees=0;this.carry=0;this.realized=0;this.closed=0;this.wins=0;this.halted=false;this.orders=[];this.events=[];this.history=[{i:this.i,equity:10000,benchmark:10000,drawdown:0,fast:this.fast,slow:this.slow,exposure:0}];this.base=rows[this.i][4];this.decide();
 }
 decide(){const side=this.fast>this.slow?1:-1;this.target=this.halted?0:side;this.reason=this.halted?"Risk halt — target flat":side===1?"EMA 20 above EMA 60 — bullish regime":"EMA 20 below EMA 60 — bearish regime";this.pending={target:this.target,index:this.i,reason:this.reason}}
 value(price){return this.balance+(this.qty?this.qty*(price-this.entry):0)}
 fill(target,open,signal){
  const sign=Math.sign(this.qty);if(sign===target)return;
  if(this.qty){
   const price=open*(1-sign*CONFIG.slip),fee=Math.abs(this.qty)*price*CONFIG.fee,gross=this.qty*(price-this.entry),pnl=gross-fee-this.entryFee-this.entryCarry;
   this.balance+=gross-fee;this.fees+=fee;this.realized+=pnl;this.closed++;if(pnl>0)this.wins++;
   this.orders.push({i:this.i,signalIndex:signal.index,t:this.rows[this.i][0],side:sign>0?"CLOSE LONG":"CLOSE SHORT",price,quantity:Math.abs(this.qty),fee,pnl,reason:signal.reason});this.qty=0;this.entry=0;this.entryFee=0;this.entryCarry=0;
  }
  if(target&&this.balance>0&&!this.halted){
   const price=open*(1+target*CONFIG.slip),qty=Math.max(0,this.balance*CONFIG.allocation/(price*(1+CONFIG.fee))),fee=qty*price*CONFIG.fee;
   this.balance-=fee;this.qty=target*qty;this.entry=price;this.entryFee=fee;this.fees+=fee;
   this.orders.push({i:this.i,signalIndex:signal.index,t:this.rows[this.i][0],side:target>0?"OPEN LONG":"OPEN SHORT",price,quantity:qty,fee,pnl:null,reason:signal.reason});
  }
 }
 step(){
  if(this.done)return false;this.i++;const r=this.rows[this.i];this.fill(this.pending.target,r[1],this.pending);
  if(this.qty<0){const fee=Math.abs(this.qty)*r[4]*CONFIG.shortCarry;this.balance-=fee;this.carry+=fee;this.entryCarry+=fee}
  this.equity=this.value(r[4]);this.peak=Math.max(this.peak,this.equity);this.dd=Math.max(this.dd,(this.peak-this.equity)/this.peak);
  if((this.peak-this.equity)/this.peak>=CONFIG.halt&&!this.halted){this.halted=true;this.events.push({i:this.i,t:r[0]+86400,type:"HALT",reason:"20% close-based drawdown threshold"});}
  this.fast=ema(this.fast,r[4],CONFIG.fast);this.slow=ema(this.slow,r[4],CONFIG.slow);this.decide();
  this.history.push({i:this.i,equity:this.equity,benchmark:10000*r[4]/this.base,drawdown:(this.peak-this.equity)/this.peak,fast:this.fast,slow:this.slow,exposure:Math.abs(this.qty*r[4])/Math.max(this.equity,1)});
  return true;
 }
 get done(){return this.i>=this.rows.length-1}
}
