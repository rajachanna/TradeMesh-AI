// Deterministic, causal paper replay. No order API, no account credentials.
export const CAPITAL=10000,FEE=.001,SLIP=.0004,WARMUP=120,ALLOCATION=.65,MAX_DD=.12;
export const AGENTS=[
 {id:"neural",name:"Neural Edge",type:"Online logistic ML",color:"#66e6d6"},
 {id:"trend",name:"Momentum X",type:"EMA trend follower",color:"#9ca8ff"},
 {id:"revert",name:"Reversion Lab",type:"Mean reversion",color:"#ffbd75"}
];
const mean=x=>x.reduce((a,b)=>a+b,0)/x.length;
const sigmoid=x=>1/(1+Math.exp(-Math.max(-30,Math.min(30,x))));
const ema=(x,n)=>x.reduce((a,b,i)=>i===0?b:a+(b-a)*2/(n+1),x[0]);
const clip=x=>Math.max(-3,Math.min(3,x));
function features(rows,i){
 const c=rows[i][4],p=rows[i-1][4],p6=rows[i-6][4],cl=rows.slice(i-23,i+1).map(r=>r[4]);
 return [1,clip((c/p-1)*100),clip((c/p6-1)*40),clip((c/mean(cl)-1)*50),clip((ema(cl,8)/ema(cl,24)-1)*100)];
}
export function validate(rows){
 if(!Array.isArray(rows)||rows.length<=WARMUP)throw Error("Insufficient historical data");
 for(let i=0;i<rows.length;i++){
  const r=rows[i];if(!Array.isArray(r)||r.length!==6||!r.every(Number.isFinite)||r[1]<=0||r[2]<Math.max(r[1],r[4])||r[3]>Math.min(r[1],r[4])||r[3]<=0||r[5]<0||(i&&r[0]-rows[i-1][0]!==3600))throw Error("Invalid or non-contiguous hourly candle: "+i);
 }
 return rows;
}
export class Arena {
 constructor(rows){
  this.rows=validate(rows);this.i=WARMUP-1;this.events=[];this.orders=[];this.model=[0,0,0,0,0];this.modelUpdates=0;this.lastFeature=null;
  this.agents=AGENTS.map(a=>({...a,cash:CAPITAL,qty:0,entry:0,entryCost:0,peak:CAPITAL,equity:CAPITAL,maxDD:0,pending:null,halt:false,fees:0,closed:0,wins:0,realized:0,curve:[CAPITAL],signal:"HOLD",reason:"Awaiting replay",confidence:null}));
  for(let j=24;j<=this.i;j++)this.learn(j);
  this.benchmark=[CAPITAL];this.base=rows[this.i][4];this.decide();
 }
 learn(i){
  // The outcome for features at i-1 becomes known only when candle i closes.
  const x=features(this.rows,i-1),y=Number(this.rows[i][4]>this.rows[i-1][4]),p=sigmoid(this.model.reduce((s,w,k)=>s+w*x[k],0));
  this.model=this.model.map((w,k)=>w+.08*((y-p)*x[k]-.003*w));this.modelUpdates++;
 }
 mark(a,price){
  a.equity=a.cash+a.qty*price;a.peak=Math.max(a.peak,a.equity);a.maxDD=Math.max(a.maxDD,(a.peak-a.equity)/a.peak);
 }
 log(a,kind,reason,details={}){
  this.events.push({t:this.rows[this.i][0],i:this.i,agent:a.id,name:a.name,kind,reason,...details});
 }
 execute(a,open){
  const o=a.pending;a.pending=null;if(!o)return;
  if(o.action==="BUY"&&!a.qty&&!a.halt){
   const fill=open*(1+SLIP),cost=Math.min(a.cash,a.equity*ALLOCATION),qty=cost/(fill*(1+FEE)),fee=qty*fill*FEE;
   a.cash-=cost;a.qty=qty;a.entry=fill;a.entryCost=cost;a.fees+=fee;
   const trade={agent:a.id,time:this.rows[this.i][0],signalIndex:o.index,fillIndex:this.i,side:"BUY",price:fill,qty,fee,pnl:null};
   this.orders.push(trade);this.log(a,"BUY",o.reason,trade);
  }else if(o.action==="SELL"&&a.qty){
   const fill=open*(1-SLIP),qty=a.qty,fee=qty*fill*FEE,proceeds=qty*fill-fee,pnl=proceeds-a.entryCost;
   a.cash+=proceeds;a.qty=0;a.entry=0;a.entryCost=0;a.fees+=fee;a.closed++;a.realized+=pnl;if(pnl>0)a.wins++;
   const trade={agent:a.id,time:this.rows[this.i][0],signalIndex:o.index,fillIndex:this.i,side:"SELL",price:fill,qty,fee,pnl};
   this.orders.push(trade);this.log(a,"SELL",o.reason,trade);
  }
 }
 decide(){
  const i=this.i,c=this.rows[i][4],cl=this.rows.slice(i-29,i+1).map(r=>r[4]),fast=ema(cl,8),slow=ema(cl,26),m=mean(cl.slice(-20)),sd=Math.sqrt(mean(cl.slice(-20).map(x=>(x-m)**2))),z=sd?(c-m)/sd:0;
  const x=features(this.rows,i),p=sigmoid(this.model.reduce((s,w,k)=>s+w*x[k],0));
  for(const a of this.agents){
   let action="HOLD",reason="",confidence=null;
   if(a.id==="neural"){
    confidence=p;action=!a.qty&&p>.56?"BUY":a.qty&&p<.46?"SELL":"HOLD";
    reason="Online ML · estimated next-bar up probability "+(100*p).toFixed(1)+"%";
   }else if(a.id==="trend"){
    action=!a.qty&&fast>slow*1.0015?"BUY":a.qty&&fast<slow*.999?"SELL":"HOLD";
    reason="EMA 8/26 spread "+((fast/slow-1)*100).toFixed(2)+"%";
   }else{
    action=!a.qty&&z<-1.3?"BUY":a.qty&&z>-.05?"SELL":"HOLD";reason="20-bar price z-score "+z.toFixed(2);
   }
   if(a.qty&&(c/a.entry-1)<-.045){action="SELL";reason="4.5% close-based stop threshold";}
   if((a.peak-a.equity)/a.peak>=MAX_DD&&!a.halt){a.halt=true;this.log(a,"RISK","12% drawdown threshold breached; new entries disabled");}
   if(a.halt){action=a.qty?"SELL":"HOLD";reason="Risk halt — no new entries";}
   a.signal=action;a.reason=reason;a.confidence=confidence;
   if(action!=="HOLD"){a.pending={action,reason,index:i};this.log(a,"SIGNAL",action+" queued for next candle open · "+reason)}
  }
 }
 step(){
  if(this.i>=this.rows.length-1)return false;
  this.i++;const r=this.rows[this.i];
  for(const a of this.agents){this.execute(a,r[1]);this.mark(a,r[4]);a.curve.push(a.equity)}
  this.learn(this.i);this.benchmark.push(CAPITAL*r[4]/this.base);this.decide();
  return true;
 }
 get done(){return this.i>=this.rows.length-1}
}
