export function engineFactory(){
'use strict';
// ===== ULD load planning engine (pure, no DOM) =====
const X=318;
const CT={
 MDNH:{name:'MDNH',Y:244,top:244,kg:2100,desc:'Cao 244. Thẳng đứng tới 192, vát một bên rộng 122 theo cạnh 244.',ax:'y',c:(x,y)=>y<122?192+52*y/122:244,z:[[0,318,0,122]]},
 Q6:{name:'Q6',Y:244,top:244,kg:2700,desc:'Hộp chữ nhật, cao 244.',ax:'y',c:()=>244,z:[]},
 Q7:{name:'Q7',Y:244,top:300,kg:3000,desc:'Phần cao 300 rộng 180 (theo cạnh 244), rồi bậc 10×10 hạ dần xuống 244 ở mép.',ax:'y',c:(x,y)=>y<=180?300:Math.max(244,300-10*Math.ceil((y-180)/10)),z:[[0,318,180,244]]},
 Q7T:{name:'Q7-T',Y:244,top:300,kg:1800,desc:'Hình dạng như Q7, tải tối đa 1800 kg. Phần cao 300 rộng 180 (theo cạnh 244), rồi bậc 10×10 hạ dần xuống 244 ở mép.',ax:'y',c:(x,y)=>y<=180?300:Math.max(244,300-10*Math.ceil((y-180)/10)),z:[[0,318,180,244]]},
 A1:{name:'A1',Y:244,top:244,kg:1650,desc:'Thẳng đứng 155, vát cao 89 vào 122 mỗi bên theo cạnh 318, mặt trên 74.',ax:'x',c:x=>{const d=Math.min(x,X-x);return d<122?155+89*d/122:244},z:[[0,122,0,244],[196,318,0,244]]},
 A2:{name:'A2',Y:244,top:244,kg:2500,desc:'Thẳng đứng 170, vát cao 74 vào 40 mỗi bên theo cạnh 318, mặt trên 238.',ax:'x',c:x=>{const d=Math.min(x,X-x);return d<40?170+74*d/40:244},z:[[0,40,0,244],[278,318,0,244]]},
 Q5:{name:'Q5',Y:244,top:300,kg:2600,desc:'Cao 300, phía thấp 193, mặt trên phẳng 117, dốc ở giữa. Chỉ máy bay chở hàng.',ax:'y',c:(x,y)=>y<127?193+107*y/127:300,z:[[0,318,0,127]]},
 W2:{name:'W2',Y:244,top:163,kg:1650,desc:'Cao 163 trên đế 318×244. Phần cánh (rộng 470, từ độ cao 76) không tính cho pallet.',ax:'y',c:()=>163,z:[]},
 W2S:{name:'W2 đế 224',Y:224,top:163,kg:1650,desc:'Như W2 nhưng cạnh đáy 224.',ax:'y',c:()=>163,z:[]}
};
const r1=v=>Math.round(v*10)/10;
const MC=new Map();
function minCeil(T,x0,x1,y0,y1){
 const key=T.name+'|'+[x0,x1,y0,y1].join(',');if(MC.has(key))return MC.get(key);
 let m=1e9;const sx=Math.max(1,(x1-x0)/40),sy=Math.max(1,(y1-y0)/40);
 for(let x=x0;;x+=sx){const xx=Math.min(x,x1);for(let y=y0;;y+=sy){const yy=Math.min(y,y1);const v=T.c(xx,yy);if(v<m)m=v;if(yy>=y1)break}if(xx>=x1)break}
 MC.set(key,m);return m}
function contourVol(T,clr){let v=0;for(let x=1;x<X;x+=2)for(let y=1;y<T.Y;y+=2)v+=Math.max(0,T.c(x,y)-clr)*4;return v/1e6}
const gx=(U,i)=>i<Math.ceil(U.nx/2)?i*U.sx:X-(U.nx-i)*U.sx;
const gy=(U,j)=>j<Math.ceil(U.ny/2)?j*U.sy:U.Y-(U.ny-j)*U.sy;
function mkPos(U,i,j,n,m){
 const x0=gx(U,i),x1=gx(U,i+n-1)+U.sx,y0=gy(U,j),y1=gy(U,j+m-1)+U.sy;
 return {i,j,n,m,x0,x1,y0,y1,hmax:Math.floor((minCeil(U.T,x0,x1,y0,y1)-U.clr)*10)/10,stack:[],ex:0,ey:0,a:0,b:0,cart:[],side:[],cartH:0,std:0}}
function mkULD(def,slot,clr){
 const T=CT[def.type],Y=T.Y;let b=null;
 for(const [sx,sy] of [[slot[0],slot[1]],[slot[1],slot[0]]]){const nx=Math.floor(X/sx),ny=Math.floor(Y/sy);
  if(!b||nx*ny>b.nx*b.ny||(nx*ny===b.nx*b.ny&&ny>b.ny))b={sx,sy,nx,ny}}
 if(!b.nx||!b.ny)b={sx:X,sy:Y,nx:1,ny:1};
 const U={decks:[],tall:0,tcap:def.type==='Q7'||def.type==='Q7T'?3:1e9,id:def.id,type:def.type,T,max:def.max,...b,Y,clr,kg:0,groups:new Set(),excl:null,pos:[],
  lane:Array(b.ny).fill(X-b.nx*b.sx),col:Array(b.nx).fill(Y-b.ny*b.sy)};
 for(let j=0;j<b.ny;j++)for(let i=0;i<b.nx;i++)U.pos.push(mkPos(U,i,j,1,1));
 return U}
function cloneU(U){return {...U,groups:new Set(U.groups),lane:[...U.lane],col:[...U.col],pos:U.pos.map(p=>({...p,stack:[...p.stack],cart:p.cart.map(c=>({...c})),side:(p.side||[]).map(c=>({...c})),...(p.rooms?{rooms:p.rooms.map(r=>({...r}))}:{})})),decks:(U.decks||[]).map(d=>({...d,slots:d.slots.map(t=>[...t])}))}}
const fitsOn=(u,l,t=2)=>(u.L<=l.L+t&&u.W<=l.W+t)||(u.W<=l.L+t&&u.L<=l.W+t);
function orient(p,pos,U){
 const w=pos.x1-pos.x0,d=pos.y1-pos.y0;let best=null;
 for(const [a,b] of [[p.L,p.W],[p.W,p.L]]){
  const ex=Math.max(0,a-w),ey=Math.max(0,b-d);let ok=true;
  if(ex>0)for(let j=pos.j;j<pos.j+pos.m;j++)if(U.lane[j]+pos.ex<ex-1e-9)ok=false;
  if(ey>0)for(let i=pos.i;i<pos.i+pos.n;i++)if(U.col[i]+pos.ey<ey-1e-9)ok=false;
  if(ok&&(!best||ex+ey<best.ex+best.ey))best={a,b,ex,ey}}
 return best}
let CAPOFF=false;const isTall=p=>p.H>=120;const nTall=a=>{let n=0;for(const p of a)if(isTall(p))n++;return n};
function arrange(arr,pos,U,addKg){
 if(U.kg+addKg>U.max+1e-6)return null;
 if(!CAPOFF&&U.tall-nTall(pos.stack)+nTall(arr)>U.tcap)return null;
 const ns=arr.filter(p=>p.ns);if(ns.length>1)return null;
 const s=arr.filter(p=>!p.ns).sort((a,b)=>b.L*b.W-a.L*a.W||b.kg-a.kg||b.H-a.H).concat(ns);
 let h=s[0].sk||0;for(const p of s)h+=p.H;if(h>pos.hmax+1e-6)return null;
 for(let k=1;k<s.length;k++)if(!fitsOn(s[k],s[k-1]))return null;
 const o=orient(s[0],pos,U);if(!o)return null;
 return {s,o,h}}
function commit(pos,U,r,addKg){
 U.tall+=nTall(r.s)-nTall(pos.stack);
 for(let j=pos.j;j<pos.j+pos.m;j++)U.lane[j]+=pos.ex-r.o.ex;
 for(let i=pos.i;i<pos.i+pos.n;i++)U.col[i]+=pos.ey-r.o.ey;
 pos.ex=r.o.ex;pos.ey=r.o.ey;pos.a=r.o.a;pos.b=r.o.b;pos.stack=r.s;U.kg+=addKg}
const stackH=p=>p.stack.reduce((s,q)=>s+q.H,p.stack.length?(p.stack[0].sk||0):0);
function fillPos(U,pos,kinds,deep){
 if(pos.deck)return;const st=pos.stack;if(st.length&&st[st.length-1].ns)return;
 const ks=kinds.filter(k=>k.list.length);if(!ks.length)return;
 let best=null;
 const greedy=(cur,cnt,kg)=>{let again=true;
  while(again){again=false;for(const k of ks){if(k.list.length-(cnt.get(k)||0)<=0)continue;
   if(arrange([...cur,k.rep],pos,U,kg+k.rep.kg)){cur=[...cur,k.rep];cnt.set(k,(cnt.get(k)||0)+1);kg+=k.rep.kg;again=true;break}}}
  return {cur,cnt,kg}};
 const consider=res=>{let h=0;for(const p of res.cur)h+=p.H;const n=res.cur.length;
  if(!best||h>best.h+1e-6||(Math.abs(h-best.h)<1e-6&&n<best.n))best={...res,h,n}};
 for(const a of ks){
  if(!arrange([...st,a.rep],pos,U,a.rep.kg))continue;
  if(deep)for(const b of ks){if(b.list.length-(b===a?1:0)<=0)continue;
   if(!arrange([...st,a.rep,b.rep],pos,U,a.rep.kg+b.rep.kg))continue;
   const c2=new Map([[a,1]]);c2.set(b,(c2.get(b)||0)+1);consider(greedy([...st,a.rep,b.rep],c2,a.rep.kg+b.rep.kg))}
  consider(greedy([...st,a.rep],new Map([[a,1]]),a.rep.kg))}
 if(!best)return;
 const real=[...st];let kg=0;
 for(const [k,c] of best.cnt)for(let t=0;t<c;t++){const p=k.list.pop();real.push(p);kg+=p.kg}
 const r=arrange(real,pos,U,kg);if(r)commit(pos,U,r,kg);
 else{for(const p of real.slice(st.length))kinds.find(k=>k.rep.kind===p.kind).list.push(p)}}
function cellFits(p,U){const ex=X-U.nx*U.sx,ey=U.Y-U.ny*U.sy;
 return (p.L<=U.sx+ex&&p.W<=U.sy+ey)||(p.W<=U.sx+ex&&p.L<=U.sy+ey)}
function placeBlock(Us,p){
 let best=null;
 for(const U of Us){if(U.kg+p.kg>U.max)continue;
  for(let n=1;n<=U.nx;n++)for(let m=1;m<=U.ny;m++)for(let i=0;i+n<=U.nx;i++)for(let j=0;j+m<=U.ny;j++){
   if(best&&n*m>best.n*best.m)continue;
   const cells=U.pos.filter(q=>q.n===1&&q.m===1&&q.i>=i&&q.i<i+n&&q.j>=j&&q.j<j+m&&!q.stack.length&&!q.cart.length);
   if(cells.length!==n*m)continue;
   const t=mkPos(U,i,j,n,m);
   // kiện quá khổ chiếm nhiều ô: trần tính theo đúng chỗ kiện nằm (sát mép ô phía ngoài như khi vẽ), không theo cả khối ô
   // (vd 240×150×255 trên Q7: nằm trong phần cao 300 dù khối 2 dãy chạm mép thấp 244)
   if(n*m>1){const o=orient(p,t,U);if(o){const fx0=i<Math.ceil(U.nx/2)?t.x0:t.x1-o.a,fy0=j<Math.ceil(U.ny/2)?t.y0:t.y1-o.b;
     const hf=Math.floor((minCeil(U.T,Math.max(0,fx0),Math.min(X,fx0+o.a),Math.max(0,fy0),Math.min(U.Y,fy0+o.b))-U.clr)*10)/10;if(hf>t.hmax)t.hmax=hf}}
   if(p.H+(p.sk||0)>t.hmax)continue;
   const r=arrange([p],t,U,p.kg);if(!r)continue;
   if(!best||n*m<best.n*best.m||t.hmax<best.t.hmax)best={U,t,r,n,m,cells}}}
 if(!best)return false;
 const {U,t,r,cells}=best;U.pos=U.pos.filter(q=>!cells.includes(q));U.pos.push(t);commit(t,U,r,p.kg);
 // phần sàn còn trống trong khối ô (cạnh kiện quá khổ) để dành cho carton; chỉ với khối phủ hết chiều 318 (hình không dời ngang)
 if(t.n*t.m>1&&t.n===U.nx){const a=t.a,b=t.b,fx0=t.i<Math.ceil(U.nx/2)?t.x0:t.x1-a,fy0=t.j<Math.ceil(U.ny/2)?t.y0:t.y1-b,cx=fx0+a/2,cy=fy0+b/2,fl=[];
  const xr=fx0>t.x0+1?[t.x0,fx0]:[fx0+a,t.x1],yr=fy0>t.y0+1?[t.y0,fy0]:[fy0+b,t.y1];
  const add=(x0,x1,y0,y1)=>{if(x1-x0<5||y1-y0<5)return;const h=Math.floor((minCeil(U.T,x0,x1,y0,y1)-U.clr)*10)/10;if(h>5)fl.push({x:x0-cx,y:y0-cy,w:x1-x0,d:y1-y0,z:0,h,side:1,floor:1})};
  add(xr[0],xr[1],t.y0,t.y1);add(fx0,fx0+a,yr[0],yr[1]);t.floor=fl}
 return true}

// ---- tầng xoay: xoay ngang tầng trên của một dãy để chui phần vát/bậc ----
// Một dãy đã kín, mặt trên phẳng: đặt thêm một hàng pallet xoay ngang lên trên, dời về phía trần cao hơn
// (không lấn sang ô dãy bên cạnh). Chỉ dùng cho kiện còn dư sau khi xếp chồng thẳng.
function deckFill(U,kinds,over){
 if(!kinds.some(k=>k.list.length))return;
 const T=U.T;
 for(let j=0;j<U.ny;j++){
  if(!kinds.some(k=>k.list.length))return;
  if(U.decks.some(d=>d.j===j))continue;
  const ps=U.pos.filter(p=>p.j<=j&&j<p.j+p.m);
  if(ps.length<U.nx||ps.some(p=>p.m>1||p.n>1||!p.stack.length||p.cart.length||p.stack[p.stack.length-1].ns||p.ey>0))continue;
  const hs=ps.map(stackH);const z=Math.max(...hs);if(z-Math.min(...hs)>1.5)continue;
  const cover=ps.reduce((t,p)=>t+(p.a||p.x1-p.x0),0)+4;
  const cy0=gy(U,j),cy1=cy0+U.sy;
  const prevY1=j>0?gy(U,j-1)+U.sy:0,nextY0=j<U.ny-1?gy(U,j+1):U.Y;
  if(U.pos.some(p=>(p.j===j-1||p.j===j+1)&&p.ey>0))continue;
  let best=null;
  for(const k of kinds){if(!k.list.length)continue;const q=k.rep;
   for(const [a,b] of [[q.L,q.W],[q.W,q.L]]){
    if(b>nextY0-prevY1+1e-9)continue;
    const n=Math.min(Math.floor(cover/a+1e-9),Math.floor(X/a+1e-9));if(n<1)continue;
    const bx0=(X-n*a)/2,bx1=bx0+n*a;
    const lo=Math.max(prevY1,cy0-8),hi=Math.min(nextY0,cy1+8)-b;if(hi<lo-1e-9)continue;
    let bc=null;for(let y0=lo;y0<=hi+1e-9;y0+=1){const c=minCeil(T,bx0,bx1,y0,y0+b)-U.clr;if(!bc||c>bc.c+1e-9)bc={c,y0}}
    if(hi-lo>1e-9&&hi%1){const c=minCeil(T,bx0,bx1,hi,hi+b)-U.clr;if(c>bc.c+1e-9)bc={c,y0:hi}}
    const layers=Math.floor((bc.c-z)/q.H+1e-9);if(layers<1)continue;
    if(layers>1&&!fitsOn(q,q))continue;
    const cand=Math.min(k.list.length,n*layers);
    if(!best||cand>best.cand||(cand===best.cand&&bc.c>best.c))best={k,a,b,n,layers,y0:bc.y0,c:bc.c,cand,bx0}}}
  if(!best)continue;
  const {k,a,b,n,layers}=best;const slots=Array.from({length:n},()=>[]);let put=0;
  for(let L=0;L<layers;L++)for(let s2=0;s2<n;s2++){
   if(!k.list.length)break;const q=k.list[k.list.length-1];
   if(U.kg+q.kg>U.max+1e-6)break;
   if(!CAPOFF&&!over&&isTall(q)&&U.tall+1>U.tcap)break;
   if(L>0&&slots[s2].length&&slots[s2][slots[s2].length-1].ns)continue;
   k.list.pop();slots[s2].push(q);U.kg+=q.kg;if(isTall(q))U.tall++;put++}
  if(!put)continue;
  const used=slots.filter(t=>t.length);
  const n2=used.length,bx0=(X-n2*a)/2;
  U.decks.push({j,y0:best.y0,b,a,z,c:Math.floor(best.c*10)/10,x0:bx0,slots:used});
  for(const p of ps)p.deck=1}}
function packInto(Us,pieces,asc,over){
 const un=[],normal=[],big=[];
 for(const p of pieces)(Us.some(U=>cellFits(p,U))?normal:big).push(p);
 big.sort((a,b)=>b.L*b.W-a.L*a.W);
 for(const p of big)if(!placeBlock(Us,p))un.push(p);
 const km=new Map();for(const p of normal){if(!km.has(p.kind))km.set(p.kind,{rep:p,list:[]});km.get(p.kind).list.push(p)}
 const kinds=[...km.values()].sort((a,b)=>b.rep.H-a.rep.H||b.list.length-a.list.length);
 const P=[];Us.forEach((U,ui)=>U.pos.forEach((pos,pi)=>P.push([U,pos,ui,pi])));
 P.sort((A,B)=>{const fa=A[1].hmax-stackH(A[1]),fb=B[1].hmax-stackH(B[1]);return (asc?fa-fb:fb-fa)||A[2]-B[2]||A[3]-B[3]});
 const deep=kinds.length<=14;
 for(const [U,pos] of P)fillPos(U,pos,kinds,deep);
 if(over&&kinds.some(k=>k.list.length)){CAPOFF=true;try{for(const [U,pos] of P)fillPos(U,pos,kinds,deep)}finally{CAPOFF=false}}
 if(kinds.some(k=>k.list.length))for(const U of Us)deckFill(U,kinds,over);
 for(const k of kinds)un.push(...k.list);
 return un}
function bestPack(Us,pieces,over){
 let best=null;
 for(const asc of [false,true]){const C=Us.map(cloneU);const un=packInto(C,pieces,asc,over);
  const used=C.reduce((s,U)=>s+U.pos.filter(p=>p.stack.length).length,0);
  if(!best||un.length<best.un.length||(un.length===best.un.length&&used<best.used))best={Us:C,un,used}}
 return best}
// ---- pallet nhỏ đặt cạnh: kiện nhỏ trên một kiện to thì dồn sát một bên, kiện nhỏ khác đứng vào phần còn lại ----
// (vd 2 kiện 86×55 cạnh nhau trên mặt 120×100). Chỉ chạy sau khi đã chồng xong, cho kiện còn thừa.
function palStrips(pos){
 if(pos.deck||pos.stack.length<2)return [];
 const A0=pos.a||(pos.x1-pos.x0),B0=pos.b||(pos.y1-pos.y0),out=[];
 let SA=A0,SB=B0,z=pos.stack[0].sk||0;
 for(let k=0;k<pos.stack.length;k++){const q=pos.stack[k];
  if(q.sx||q.sy)break;
  if(k>0&&!pos.stack[k-1].ns){
   const h=pos.hmax-z;
   for(const [ua,ub] of [[q.L,q.W],[q.W,q.L]]){if(ua>SA+2||ub>SB+2)continue;
    if(SA-ua>=20)out.push({k,ua,ub,w:SA-ua,d:SB,dx:(SA-(SA-ua))/2,dy:0,sx:-(SA-ua)/2,sy:0,z,h});
    if(SB-ub>=20)out.push({k,ua,ub,w:SA,d:SB-ub,dx:0,dy:(SB-(SB-ub))/2,sx:0,sy:-(SB-ub)/2,z,h})}}
  const ua=q.L<=A0+2&&q.W<=B0+2?q.L:q.W,ub=ua===q.L?q.W:q.L;
  if(k>0){SA=Math.min(ua,SA);SB=Math.min(ub,SB)}else{SA=Math.min(SA,pos.a||SA);SB=Math.min(SB,pos.b||SB)}
  z+=q.H}
 return out}
function sidePallets(Us,unP){
 const left=[...unP].sort((a,b)=>b.L*b.W*b.H-a.L*a.W*a.H);const rest=[];
 for(const p of left){let best=null;
  for(const U of Us){if(U.kg+p.kg>U.max+1e-6)continue;
   if(p.keep&&U.groups.size&&!U.groups.has(p.grp)&&Us.some(V=>V.groups.has(p.grp)))continue;
   for(const pos of U.pos)for(const t of palStrips(pos)){
    if(p.H>t.h+1e-6)continue;
    const fit=(p.L<=t.w+1e-6&&p.W<=t.d+1e-6)||(p.W<=t.w+1e-6&&p.L<=t.d+1e-6);if(!fit)continue;
    const waste=t.w*t.d*t.h-p.L*p.W*p.H;
    if(!best||waste<best.waste)best={U,pos,t,waste}}}
  if(!best){rest.push(p);continue}
  const {U,pos,t}=best;
  // dồn kiện ở tầng k (và mọi kiện phía trên nó, vốn nằm gọn trong mặt kiện k) sát một bên
  pos.stack=pos.stack.map((q,k)=>k<t.k?q:{...q,sx:t.sx,sy:t.sy,...(k===t.k?{rot:t.ua!==q.L}:{})});
  const L=p.L<=t.w+1e-6&&p.W<=t.d+1e-6?p.L:p.W,W=L===p.L?p.W:p.L;
  (pos.side||(pos.side=[])).push({sid:'p'+t.k,pal:1,hb:p.hb,mb:p.mb,keep:p.keep,n:1,L,W,H:p.H,kg:p.kg,per:1,dx:t.dx,dy:t.dy,w:t.w,d:t.d,z:t.z,cbm:p.L*p.W*p.H/1e6,id:p.id,grp:p.grp});
  U.kg+=p.kg;U.groups.add(p.grp)}
 return rest}
// ---- cartons ----
function topDims(pos){if(pos.stack.length){const t=pos.stack[pos.stack.length-1];return [Math.min(t.L,pos.a||t.L),Math.min(t.W,pos.b||t.W),t]}return [pos.x1-pos.x0,pos.y1-pos.y0,null]}
// cartons may be turned any way up (pallets never are): try each side as the height
// Đạt (2026-12-13): carton cũng không lật, giữ H là chiều cao; chỉ xoay dài/rộng (cartPer thử cả hai)
function cartOri(g){return [[g.L,g.W,g.H]]}
function cartPer(A,B,a,b){return Math.max(Math.floor(A/a)*Math.floor(B/b),Math.floor(A/b)*Math.floor(B/a))}
function cartFree(pos,g){const empty=!pos.stack.length&&!pos.cart.length;return pos.hmax-stackH(pos)-pos.cartH-(pos.cart.length?0:pos.shH||0)-(empty?g.sk||0:0)}
// Gaps beside a smaller piece on top of a bigger one: the strips of the lower piece's top that the upper
// piece (centred, as drawn) leaves free. Up to 4 per level; a top-level strip reaches the ceiling.
function sideStrips(pos){
 if(pos.deck||pos.stack.length<2)return [];
 const A0=pos.a||(pos.x1-pos.x0),B0=pos.b||(pos.y1-pos.y0),out=[];
 let SA=A0,SB=B0,z=pos.stack[0].sk||0;
 let off=false;
 pos.stack.forEach((q,k)=>{
  if(off||q.sx||q.sy){off=true;return}
  if(k===0){z+=q.H;return}
  const ua=q.L<=A0+2&&q.W<=B0+2?q.L:q.W,ub=ua===q.L?q.W:q.L,low=pos.stack[k-1];
  const h=k===pos.stack.length-1?pos.hmax-z:q.H;
  if(!low.ns&&h>0){const w=(SA-ua)/2,d=(SB-ub)/2;
   if(w>=1)for(const sg of [-1,1])out.push({id:k+':x'+sg,dx:sg*(SA/2-w/2),dy:0,w,d:SB,z,h});
   if(d>=1)for(const sg of [-1,1])out.push({id:k+':y'+sg,dx:0,dy:sg*(SB/2-d/2),w:Math.min(ua,SA),d,z,h})}
  SA=Math.min(ua,SA);SB=Math.min(ub,SB);z+=q.H});
 const used=new Set((pos.side||[]).map(c=>c.sid));
 return out.filter(t=>!used.has(t.id))}
function stripFit(t,g){let best=null;for(const o of cartOri(g)){const per=cartPer(t.w,t.d,o[0],o[1]),lay=Math.floor(t.h/o[2]+1e-9),c=per*lay;if(c>0&&(!best||c>best.c||(c===best.c&&o[2]<best.o[2])))best={c,per,o}}return best}
function sideCap(pos,g){if(g.volOnly||g.fluid)return 0;let c=0;for(const t of sideStrips(pos)){const f=stripFit(t,g);if(f)c+=f.c}return c}
function topCap(pos,g,eff){
 if(pos.deck)return 0;
 const R=pos.stack.length?topRect(pos):null,A=R?R.A:pos.x1-pos.x0,B=R?R.B:pos.y1-pos.y0,t=R&&R.t;if(t&&t.ns)return 0;
 const free=cartFree(pos,g);if(free<=0)return 0;
 if(g.volOnly)return Math.floor(A*B*free*eff/1e6/g.v+1e-9);
 let best=0;for(const [a,b,h] of cartOri(g))best=Math.max(best,cartPer(A,B,a,b)*Math.floor(free/h+1e-9));return best}
// ---- chỗ trống cho carton (đầu chồng + khe cạnh): mỗi lô carton chiếm khối nhỏ nhất đủ chứa nó, phần còn lại
// (bên cạnh, phía trước, phía trên) tách thành chỗ trống mới cho lô sau (Đạt 2026-12-13: carton bé không được chiếm chỗ rộng)
function topRect(pos){const t=pos.stack[pos.stack.length-1],a=pos.a||(pos.x1-pos.x0),b=pos.b||(pos.y1-pos.y0);
 if(pos.stack.length===1)return {A:a,B:b,ox:t.sx||0,oy:t.sy||0,t};
 const ua=t.rot!==undefined?(t.rot?t.W:t.L):(t.L<=a+2&&t.W<=b+2?t.L:t.W),ub=ua===t.L?t.W:t.L;
 return {A:Math.min(ua,a),B:Math.min(ub,b),ox:t.sx||0,oy:t.sy||0,t}}
const roomOK=(pos,g)=>!pos.deck&&pos.stack.length>0&&!pos.cart.length&&!g.volOnly&&!g.fluid;
function rooms(pos){
 if(pos.rooms)return pos.rooms;const out=[];
 for(const t of sideStrips(pos))if(t.h>0)out.push({x:t.dx-t.w/2,y:t.dy-t.d/2,w:t.w,d:t.d,z:t.z,h:t.h,side:1});
 for(const f of pos.floor||[])out.push({...f});
 const R=topRect(pos),z=stackH(pos);
 if(!R.t.ns&&pos.hmax-z>0)out.push({x:R.ox-R.A/2,y:R.oy-R.B/2,w:R.A,d:R.B,z,h:pos.hmax-z,top:1});
 return pos.rooms=out}
// khối nhỏ nhất (diện tích đáy, rồi chiều cao) chứa k carton trong chỗ r; không đủ thì khối lớn nhất
function blockFit(r,g,k){let best=null,max=null;const Lm=Math.floor(r.h/g.H+1e-9);if(Lm<1)return null;
 for(const [cl,cw] of [[g.L,g.W],[g.W,g.L]]){const na=Math.floor(r.w/cl+1e-9),nb=Math.floor(r.d/cw+1e-9);if(!na||!nb)continue;
  const c=na*nb*Lm;if(!max||c>max.c)max={c,cl,cw,na,nb,l:Lm};
  for(let l=1;l<=Lm;l++)for(let a=1;a<=na;a++){const b2=Math.ceil(k/(a*l));if(b2>nb)continue;
   const A=a*cl*b2*cw,hh=l*g.H;if(!best||A<best.A-1e-6||(Math.abs(A-best.A)<1e-6&&hh<best.hh))best={c:k,cl,cw,na:a,nb:b2,l,A,hh}}}
 return best||max}
function roomCap(r,g){const f=blockFit(r,g,1e9);return f?f.c:0}
function placeInRoom(pos,ri,g,k){const r=pos.rooms[ri],f=blockFit(r,g,k);if(!f)return 0;const n=Math.min(k,f.c);
 const per=f.na*f.nb,l=Math.ceil(n/per),bw=f.na*f.cl,bd=f.nb*f.cw;
 (pos.side||(pos.side=[])).push({sid:'r'+(pos.side||[]).length,hb:g.hb,mb:g.mb,keep:g.keep,n,L:f.cl,W:f.cw,H:g.H,per,dx:r.x+bw/2,dy:r.y+bd/2,w:bw,d:bd,z:r.z,cbm:n*g.v,top:r.top?1:0});
 if(r.top){pos.shx=1;pos.shH=Math.max(pos.shH||0,r.z+l*g.H-stackH(pos))}
 const rest=[];const W=r.w-bw,D=r.d-bd;
 const A1=[{x:r.x+bw,y:r.y,w:W,d:r.d},{x:r.x,y:r.y+bd,w:bw,d:D}],B1=[{x:r.x,y:r.y+bd,w:r.w,d:D},{x:r.x+bw,y:r.y,w:W,d:bd}];
 const big=L=>Math.max(...L.map(q=>q.w>=1&&q.d>=1?q.w*q.d:0));
 for(const q of big(A1)>=big(B1)?A1:B1)if(q.w>=1&&q.d>=1)rest.push({...q,z:r.z,h:r.h,top:r.top,side:r.side});
 if(r.h-l*g.H>=1)rest.push({x:r.x,y:r.y,w:bw,d:bd,z:r.z+l*g.H,h:r.h-l*g.H,top:r.top,side:r.side});
 pos.rooms.splice(ri,1,...rest);return n}
function cartCap(pos,g,eff){if(roomOK(pos,g)){let c=0;for(const r of rooms(pos))c+=roomCap(r,g);return c}return topCap(pos,g,eff)}
/** put n cartons on a position: into the free rooms (best fit first), the rest as a full layer */
function cartPutAll(pos,g,n,eff){
 let left=n;
 if(roomOK(pos,g)){rooms(pos);
  while(left>0){let bi=-1,bs=null;
   pos.rooms.forEach((r,i)=>{const f=blockFit(r,g,left);if(!f)return;const all=f.c>=left;
    // ưu tiên chỗ chứa đủ cả lô với khối nhỏ nhất, chỗ hẹp nhất; không chỗ nào đủ thì chỗ chứa nhiều nhất
    const sc=all?[0,f.A||f.na*f.cl*f.nb*f.cw,r.w*r.d]:[1,-f.c,0];
    if(!bs||sc[0]<bs[0]||(sc[0]===bs[0]&&(sc[1]<bs[1]-1e-6||(Math.abs(sc[1]-bs[1])<1e-6&&sc[2]<bs[2]))))bs=sc,bi=i});
   if(bi<0)break;const k=placeInRoom(pos,bi,g,left);if(!k)break;left-=k}}
 // phần còn lại thành tầng carton phủ cả mặt, đặt trên các khối carton đã có (không đè lên chúng); chỉ đặt số vừa chiều cao
 if(left>0){const k=cartPut(pos,g,left,eff);if(k)pos.cart[pos.cart.length-1].cbm=k*g.v;left-=k}
 return n-left}
function cartPut(pos,g,n,eff){
 // mặt đỡ: đầu kiện trên cùng (có thể đã dồn sang một bên khi có pallet đặt cạnh), hoặc cả ô khi ô trống
 const R=pos.stack.length?topRect(pos):{A:pos.x1-pos.x0,B:pos.y1-pos.y0,ox:0,oy:0},A=R.A,B=R.B;let h;const sk=!pos.stack.length&&!pos.cart.length?(g.sk||0):0;let ori=[g.L,g.W,g.H];
 const off=!pos.cart.length&&pos.shH?pos.shH:0; // tầng đầu tiên nằm trên các khối carton của "chỗ trống"
 const free=cartFree(pos,g);if(free<=1e-6)return 0;
 if(g.volOnly){h=n*g.v*1e6/(A*B*eff);if(h>free+1e-6){n=Math.floor(n*free/h+1e-9);h=n*g.v*1e6/(A*B*eff)}if(n<=0)return 0}
 else{let bh=1e9;
  // the way up that holds n cartons in the least height, within the free height
  for(const o of cartOri(g)){const per=cartPer(A,B,o[0],o[1]);if(!per)continue;const hh=Math.ceil(n/per)*o[2];if(hh<=free+1e-6&&hh<bh){bh=hh;ori=o}}
  if(bh===1e9){const per=cartPer(A,B,g.L,g.W);const m=per*Math.floor(free/g.H+1e-9);if(m<=0)return 0;n=Math.min(n,m);bh=Math.ceil(n/per)*g.H}h=bh}
 pos.cart.push({hb:g.hb,mb:g.mb,keep:g.keep,fluid:g.fluid,n,h:r1(h),sk,off,fw:A,fd:B,fx:R.ox,fy:R.oy,L:ori[0],W:ori[1],H:ori[2],volOnly:g.volOnly});pos.cartH=r1(pos.cartH+off+h+sk);return n}
function freeCBM(U,cv){let used=0;for(const q of U.pos){for(const s of q.stack)used+=s.L*s.W*s.H/1e6;for(const k of q.cart)used+=k.cbm;for(const k of q.side||[])used+=k.cbm}return cv-used}
function placeCartons(Us,cgs,opt,cvol){
 const eff=opt.eff/100,un=[];let mix=0;
 for(const g of cgs){
  let left=g.n;
  const has=U=>U.pos.some(q=>q.stack.some(s=>s.hb===g.hb)||q.cart.some(c=>c.hb===g.hb)||(q.side||[]).some(c=>c.hb===g.hb));
  const ok=U=>true;
  const fr=U=>freeCBM(U,cvol[U.id]);
  const tiers=[Us.filter(U=>has(U)&&ok(U)),Us.filter(U=>!has(U)&&U.groups.size&&ok(U)).sort((a,b)=>fr(b)-fr(a)),Us.filter(U=>!U.groups.size),Us.filter(U=>!ok(U))];
  const order=[...new Set(tiers.flat())];
  const posOrder=U=>U.pos.filter(q=>q.stack.length).sort((a,b)=>(a.hmax-stackH(a)-a.cartH)-(b.hmax-stackH(b)-b.cartH)).concat(U.pos.filter(q=>!q.stack.length));
  const capU=U=>{let c=0;for(const q of U.pos)c+=cartCap(q,g,eff);const w=g.kg>0?Math.floor((U.max-U.kg)/g.kg+1e-9):1e9;return Math.min(c,w)};
  const fill=(U,want)=>{let put=0;for(const q of posOrder(U)){if(put>=want)break;const w=g.kg>0?Math.floor((U.max-U.kg)/g.kg+1e-9):1e9;const c=Math.min(cartCap(q,g,eff),want-put,w);if(c>0){const k=cartPutAll(q,g,c,eff);U.kg+=k*g.kg;put+=k}}
   if(put)U.groups.add('C:'+g.hb);return put};
  const near=[...new Set([...tiers[0],...tiers[1]])];
  const nearCap=near.reduce((s,U)=>s+capU(U),0);
  if(g.keep){const own=tiers[0];const pick=own.length?own:[...tiers[1],...tiers[2]];const w1=pick.find(U=>capU(U)>=left);
   if(w1)left-=fill(w1,left);else for(const U of [...new Set([...own,...order])]){if(left<=0)break;left-=fill(U,left)}
   if(left>0)un.push({...g,n:left});continue}
  const whole=near.find(U=>capU(U)>=left);
  if(whole)left-=fill(whole,left);
  else if(nearCap>=left)for(const U of near){if(left<=0)break;left-=fill(U,left)}
  else{const f=tiers[2].find(U=>capU(U)>=left);
   if(f&&!near.length)left-=fill(f,left);
   else for(const U of order){if(left<=0)break;left-=fill(U,left)}}
  if(left>0)un.push({...g,n:left})}
 return {un,mix}}
function countStd(Us,opt){
 const [L,W,H]=opt.std;const sp={L,W,H,kg:0};let tot=0;
 for(const U of Us){U.std=0;for(const q of U.pos){q.std=0;if(q.cart.length||q.deck||q.shx)continue;
  if(q.stack.length){const t=q.stack[q.stack.length-1];if(t.ns||!fitsOn(sp,t))continue;q.std=Math.floor((q.hmax-stackH(q))/H+1e-9)}
  else{const o=orient(sp,q,U);if(!o)continue;q.std=Math.floor((q.hmax-(opt.stdSk??8))/H+1e-9)}
  U.std+=q.std}tot+=U.std}
 return tot}
// ---- RNG ----
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuffle(a,R){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
// ---- main ----
function prepare(input){
 const pal=[],ctn=[],bad=[];let id=0;
 input.rows.forEach((r,ri)=>{
  const cbmOnly=r.type==='cbm';
  let pcs=Math.max(0,Math.round(+r.pcs||0));let fluid=false;const hb0=(r.hb||'').trim()||('Dòng '+(ri+1));
  if(!pcs&&cbmOnly){if(+r.vol>0){fluid=true;pcs=Math.max(1,Math.round(+r.vol*100))}else{if((r.hb||'').trim())bad.push({row:ri,hb:hb0,n:0,why:'Carton theo CBM nhưng chưa nhập Vol'});return}}if(!pcs)return;
  const L=cbmOnly?0:+r.L||0,W=cbmOnly?0:+r.W||0,H=cbmOnly?0:+r.H||0,hb=(r.hb||'').trim()||('Dòng '+(ri+1)),mb=(r.mb||'').trim();
  const dims=L>0&&W>0&&H>0;const kg=(+r.kg||0)/pcs;const sk=r.skid===undefined||r.skid===''?8:Math.max(0,+r.skid||0);
  const v=dims?L*W*H/1e6:(+r.vol||0)/pcs;
  let type=r.type||'auto';if(type==='auto')type=dims&&Math.max(L,W)>=80?'pal':'ctn';if(type==='cbm')type='ctn';
  if(type==='pal'){if(!dims){bad.push({row:ri,hb,n:pcs,why:'Pallet thiếu kích thước L×W×H'});return}
   for(let k=0;k<pcs;k++)pal.push({id:id++,row:ri,hb,mb,L,W,H,kg,sk,ns:!!r.ns,kind:ri,grp:'HB:'+hb})}
  else{if(!dims&&!(v>0)){bad.push({row:ri,hb,n:pcs,why:cbmOnly?'Carton theo CBM nhưng chưa nhập Vol':'Thiếu cả kích thước và Vol'});return}
   ctn.push({row:ri,hb,mb,n:pcs,L,W,H,kg,v,sk,volOnly:!dims,fluid})}});
 const keep=new Set();input.rows.forEach((r,ri)=>{if(!r.split&&(+r.pcs>0||(r.type==='cbm'&&+r.vol>0)))keep.add((r.hb||'').trim()||('Dòng '+(ri+1)))});
 for(const x of pal)x.keep=keep.has(x.hb);for(const x of ctn)x.keep=keep.has(x.hb);
 return {pal,ctn,bad,keep}}
function plan(input){
 const t0=Date.now();const opt=input.opt;MC.clear();
 const {pal,ctn,bad}=prepare(input);
 // slot from dominant footprint
 const fc=new Map();for(const p of pal){const k=Math.max(p.L,p.W)+'x'+Math.min(p.L,p.W);fc.set(k,(fc.get(k)||0)+1)}
 let slot=[120,100];let slots=[slot];
 if(fc.size){const cands=[[120,100],...[...fc.keys()].map(k=>k.split('x').map(Number))];const rk=[];
  const base=input.ulds.find(u=>+u.qty>0);const bt=base?base.type:'Q6';
  for(const c of cands){const U=mkULD({id:-1,type:bt,max:1e9},c,opt.clr);const ex=X-U.nx*U.sx,ey=U.Y-U.ny*U.sy;
   const need=(a,b)=>{let n=1;while(n<=U.nx&&n*U.sx+ex<a)n++;let m=1;while(m<=U.ny&&m*U.sy+ey<b)m++;return (n>U.nx||m>U.ny)?99:n*m};
   let cells=0;for(const p of pal)cells+=Math.min(need(p.L,p.W),need(p.W,p.L));
   const sc=cells/(U.nx*U.ny);rk.push({sc,c})}
  rk.sort((a,b)=>a.sc-b.sc);slot=rk[0].c;slots=[slot];
  // ô thứ hai: thử thêm lưới theo đúng đế pallet phổ biến nhất (phần dư ngang của dãy chỉ dùng được một lần)
  for(const o of rk.slice(1))if(!slots.some(t=>t[0]===o.c[0]&&t[1]===o.c[1])){slots.push(o.c);break}
  // luôn thử lưới 120×100 (đế pallet chuẩn): khi kiện nhỏ đông hơn, lưới theo kiện nhỏ làm pallet to bị bỏ lại
  if(!slots.some(t=>t[0]===120&&t[1]===100))slots.push([120,100])}
 const defs=[];let n=0;for(const u of input.ulds){const q=Math.max(0,Math.round(+u.qty||0));for(let k=0;k<q;k++)defs.push({id:n++,type:u.type,max:+u.max||CT[u.type].kg,lbl:CT[u.type].name+' '+(k+1)})}
 const cvol={};const vt={};for(const d of defs){vt[d.type]=vt[d.type]??contourVol(CT[d.type],opt.clr);cvol[d.id]=vt[d.type]}
 const isW2=t=>t==='W2'||t==='W2S';const hasW2=defs.some(d=>isW2(d.type));
 // ưu tiên W2: pallet cao >=120 (không chồng đôi được) và kiện "Không chồng" (Đạt 2026-12-13), nếu vừa chiều cao W2
 for(const p of pal)p.w2=hasW2&&(p.H>=120||!!p.ns)&&p.H+(p.sk||0)<=163-(opt.clr||0)+1e-9;
 const gm=new Map();for(const p of pal){if(!gm.has(p.grp))gm.set(p.grp,{key:p.grp,keep:p.keep,pieces:[],vol:0,first:p.row});const g=gm.get(p.grp);g.pieces.push(p);g.vol+=p.L*p.W*p.H}
 const groups=[...gm.values()];
 // lô "Không tách" không vừa một mâm trống nào trong số mâm đã chọn: buộc phải tách
 {const types=[...new Set(defs.map(d=>d.type))];CAPOFF=true;try{for(const g of groups){if(!g.keep||g.pieces.length<2)continue;
   g.must=!types.some(t=>{const U=mkULD({id:-1,type:t,max:1e12},slot,opt.clr);return !bestPack([U],g.pieces,true).un.length})}}finally{CAPOFF=false}}
 const cgs=ctn.map(c=>({...c})).sort((a,b)=>b.n*b.v-a.n*a.v);
 const R=rng(7);
 // kiện to/cao trước: lô có kiện lớn nhất xếp trước, kiện nhỏ lấp sau (Đạt: ưu tiên hết pallet cao, phần thừa là kiện nhỏ)
 const big=g=>Math.max(...g.pieces.map(p=>p.L*p.W*p.H));
 const gOrders=[[...groups].sort((a,b)=>big(b)-big(a)||b.vol-a.vol),groups,[...groups].sort((a,b)=>b.vol-a.vol)];
 const uOrders=[defs,[...defs].sort((a,b)=>CT[b.type].top-CT[a.type].top),[...defs].sort((a,b)=>CT[a.type].top-CT[b.type].top)];
 let best=null,it=0;const budget=opt.budget||1200;
 // phương án khác: giữ các cách xếp khác nhau (khác kiện thừa, hoặc khác cách chồng)
 const alts=new Map();
 const keepAlt=res=>{const k=altKey(res);const o=alts.get(k);if(o&&o.score<=res.score)return;alts.set(k,res);
  if(alts.size>40){const w=[...alts].sort((a,b)=>b[1].score-a[1].score)[0];alts.delete(w[0])}};
 while(true){
  const S=slots.length,si=it%S,k=Math.floor(it/S);
  const go=k<gOrders.length*uOrders.length?gOrders[k%gOrders.length]:shuffle(groups,R);
  const uo=k<gOrders.length*uOrders.length?uOrders[Math.floor(k/gOrders.length)]:(R()<.5?uOrders[Math.floor(R()*3)]:shuffle(defs,R));
  const res=runOnce(uo,go,cgs,opt,slots[si],cvol);res.slot=slots[si];it++;
  if(!best||res.score<best.score)best=res;
  keepAlt(res);
  if(Date.now()-t0>budget||(!groups.length&&it>2*slots.length)||(groups.length<=1&&it>=6*slots.length))break}
 const fin=r=>{r.Us.sort((a,b)=>a.id-b.id);
  r.defs=defs;r.slot=r.slot||slot;r.bad=bad;r.iters=it;r.ms=Date.now()-t0;r.cvol=cvol;r.palTotal=pal.length;r.ctnTotal=ctn.reduce((s,c)=>s+(c.fluid?1:c.n),0);r.fluidN=ctn.filter(c=>c.fluid).length;
  try{r.why=diagnose(r,defs,opt)}catch(e){r.why=[]}return r};
 fin(best);
 // tối đa 3 phương án nữa, CHỈ lấy phương án tốt ngang phương án 1 (không thừa thêm pallet/carton nào, Đạt 2026-12-13:
 // phương án bỏ lại kiện trong khi phương án 1 xếp đủ là sai logic), khác cách chồng càng nhiều càng tốt
 const bk=altKey(best),ok=x=>x.unP.length<=best.unP.length&&unCn(x)<=unCn(best)&&leftKey(x)===leftKey(best)&&x.used<=best.used&&(x.std||0)>=(best.std||0);
 const stacks=x=>{const m=new Map();for(const U of x.Us)for(const q of U.pos)if(q.stack.length){const k=U.type+':'+q.stack.map(z=>z.hb+':'+z.H).join('+');m.set(k,(m.get(k)||0)+1)}return m};
 const diff=(x,y)=>{const A=stacks(x),B=stacks(y);let d=0;for(const [k,n] of A)d+=Math.max(0,n-(B.get(k)||0));return d};
 const cand=[...alts.values()].filter(x=>x!==best&&altKey(x)!==bk&&ok(x));
 const pick=[];
 while(pick.length<3&&cand.length){let bi=-1,bs=null;
  cand.forEach((x,i)=>{const d=Math.min(...[best,...pick].map(y=>diff(x,y)));if(d<2)return;const sc=[d,-x.score];if(!bs||sc[0]>bs[0]||(sc[0]===bs[0]&&sc[1]>bs[1]))bs=sc,bi=i});
  if(bi<0)break;pick.push(cand.splice(bi,1)[0])}
 best.alts=pick.map(fin);
 return best}
const unCn=r=>r.unC.reduce((s,c)=>s+c.n,0);
function leftKey(r){return r.unP.map(p=>p.hb+':'+p.L+'x'+p.W+'x'+p.H).sort().join(',')+'|'+r.unC.map(c=>c.hb+':'+c.n).sort().join(',')}
function altKey(r){return leftKey(r)+'#'+r.Us.map(U=>U.type+'['+U.pos.filter(q=>q.stack.length).map(q=>q.stack.map(x=>x.hb+':'+x.H).join('+')).sort().join(';')+']').sort().join('/')}

// ---- vì sao chưa xếp được: thiếu tải hay thiếu chỗ ----
function diagnose(best,defs,opt){
 const Us=best.Us,out=[];const cnt={},NM=new Map();for(const U of Us){cnt[U.type]=(cnt[U.type]||0)+1;NM.set(U,CT[U.type].name+' '+cnt[U.type])}const nm=U=>NM.get(U)||CT[U.type].name;const kgf=v=>Math.round(v).toLocaleString('vi-VN');
 const room=U=>Math.max(0,U.max-U.kg);
 const maxTop=Math.max(0,...defs.map(d=>CT[d.type].top))-(opt.clr||0);
 const maxKg=Math.max(0,...Us.map(U=>U.max));
 const freeTop=need=>{let b=null;for(const U of Us)for(const q of U.pos){if(q.cart.length)continue;let f;
   if(q.deck)continue;if(q.stack.length){const t=q.stack[q.stack.length-1];if(t.ns)continue;f=q.hmax-stackH(q)}else f=q.hmax;
   if(!b||f>b.f)b={f:Math.round(f*10)/10,U,q}}return b};
 const roomList=()=>{const a=[...Us].sort((x,y)=>room(y)-room(x));return a.slice(0,4).map(U=>nm(U)+' còn '+kgf(room(U))+' kg').join(', ')+(a.length>4?` và ${a.length-4} mâm khác`:'')};
 // pallet
 const gm=new Map();for(const p of best.unP){const k=p.hb+'|'+p.L+'|'+p.W+'|'+p.H+'|'+(p.sk||0);if(!gm.has(k))gm.set(k,[]);gm.get(k).push(p)}
 for(const [,ps] of gm){const p=ps[0],n=ps.length,need=p.H+(p.sk||0),R=[];
  const title=`Chưa xếp được ${n} pallet ${p.hb} ${p.L}×${p.W}×${p.H}`+(p.kg?` (${kgf(p.kg)} kg/kiện)`:'');
  const bigBase=!((p.L<=X&&p.W<=244)||(p.W<=X&&p.L<=244));
  if(bigBase)R.push({k:'space',t:`Quá khổ: đế ${p.L}×${p.W} lớn hơn mặt mâm 318×244.`});
  if(need>maxTop+1e-6)R.push({k:'space',t:`Quá cao: kiện cần ${r1(need)} cm${p.sk?` (gồm giá ${p.sk})`:''}, trong khi chỗ cao nhất của các mâm đã chọn chỉ ${r1(maxTop)} cm.`});
  if(p.kg>maxKg+1e-6)R.push({k:'kg',t:`Quá nặng: 1 kiện ${kgf(p.kg)} kg, vượt tải tối đa của mâm (${kgf(maxKg)} kg).`});
  if(!R.length){
   const C=Us.map(U=>({...cloneU(U),max:1e12}));CAPOFF=true;let un;try{un=packInto(C,ps,false,false).length}finally{CAPOFF=false}
   const spaceN=n-un;const kgN=p.kg>0?Us.reduce((s,U)=>s+Math.floor(room(U)/p.kg+1e-9),0):n;
   if(kgN<n)R.push({k:'kg',t:`Thiếu tải: ${n} kiện còn lại nặng ${kgf(n*p.kg)} kg, nhưng tải dư chỉ có ${roomList()} (đủ cho ${Math.min(kgN,n)} kiện).`});
   if(spaceN<n){const f=freeTop(need);
    let why=' Không còn ô trống nào.';
    if(f&&f.f+1e-6<need)why=` Chỗ trống cao nhất chỉ còn ${f.f} cm (${nm(f.U)} vị trí ${f.q.j+1}-${f.q.i+1}), kiện cần ${r1(need)} cm${p.sk?` gồm giá ${p.sk}`:''}.`;
    else if(f){const e=Us.flatMap(U=>U.pos.filter(q=>!q.stack.length&&!q.cart.length&&q.hmax+1e-6>=need).map(q=>[U,q]));
     if(e.length){const [U,q]=e[0],w=Math.round(q.x1-q.x0),d=Math.round(q.y1-q.y0);
      why=` Còn ${e.length} ô trống đủ cao nhưng mỗi ô chỉ ${w}×${d} cm (${nm(U)}), không đủ cho đế ${p.L}×${p.W}: phần dư ngang/dọc của mâm đã bị kiện khác dùng.`}
     else why=` Chỉ còn chỗ trên đầu các chồng (cao nhất ${f.f} cm) nhưng mặt trên không đỡ được đế ${p.L}×${p.W} hoặc kiện bên dưới không cho chồng.`}
    R.push({k:'space',t:`Thiếu chỗ: dù không tính tải, chỉ còn chỗ cho ${spaceN}/${n} kiện.`+why})}
   if(!R.length)R.push({k:'mix',t:`Còn chỗ và còn tải nhưng không cùng một mâm: mâm còn chỗ thì không đủ tải, mâm còn tải thì hết chỗ (${roomList()}).`})}
  out.push({kind:'pal',hb:p.hb,n,title,R})}
 // carton
 const eff=opt.eff/100;
 for(const g of best.unC){const n=g.n,R=[];
  const amt=g.fluid?r1(n*g.v*100)/100+' CBM':n+' carton'+(g.volOnly?'':` ${g.L}×${g.W}×${g.H}`);
  const title=`Chưa xếp được ${amt} ${g.hb}`+(g.kg?` (tổng ${kgf(n*g.kg)} kg)`:'');
  let cap=0;for(const U of Us)for(const q of U.pos)cap+=cartCap(q,g,eff);
  const kgN=g.kg>0?Us.reduce((s,U)=>s+Math.floor(room(U)/g.kg+1e-9),0):n;
  const unit=x=>g.fluid?r1(x*g.v*100)/100+' CBM':x+' carton';
  if(kgN<n)R.push({k:'kg',t:`Thiếu tải: phần còn lại nặng ${kgf(n*g.kg)} kg, nhưng tải dư chỉ có ${roomList()} (đủ cho ${unit(Math.min(kgN,n))}).`});
  if(cap<n)R.push({k:'space',t:`Thiếu chỗ: dù không tính tải, chỉ còn chỗ cho ${unit(cap)}`+(g.volOnly?` (đã tính hệ số xếp ${opt.eff}%)`:` (carton giữ chiều cao, đã thử xoay dài/rộng)`)+`, cần ${unit(n)}.`});
  if(!R.length)R.push({k:'mix',t:`Còn chỗ và còn tải nhưng không cùng một mâm (${roomList()}).`});
  out.push({kind:'ctn',hb:g.hb,n,title,R})}
 return out}
function runOnce(defs,groups,cgs,opt,slot,cvol){
 let Us=defs.map(d=>mkULD(d,slot,opt.clr));let mix=0;const unP=[];
 const isW2=U=>U.type==='W2'||U.type==='W2S';const nW2=g=>g.pieces.filter(p=>p.w2).length;
 const merge=(r,key)=>{for(const C of r.Us){const ix=Us.findIndex(U=>U.id===C.id);if(C.pos.some(p=>p.stack.some(q=>q.grp===key))||C.decks.some(d=>d.slots.some(t=>t.some(q=>q.grp===key))))C.groups.add(key);Us[ix]=C}};
 // W2 first: lô cao >=120 không chồng đôi được -> ưu tiên W2
 const W2s=Us.filter(isW2);let rest=groups;
 if(W2s.length){const pre=[];
  // HB "Không tách" nhưng không vừa 1 mâm nào (vd 50 kiện, 12 kiện Không chồng) thì đằng nào cũng phải tách:
  // phần kiện hợp W2 vào W2 trước. Thứ tự: lô Không chồng trước, rồi kiện cao hơn trước (Đạt 2026-12-13)
  const w2Order=[...groups].sort((a,b)=>(b.pieces.some(p=>p.ns)?1:0)-(a.pieces.some(p=>p.ns)?1:0)||Math.max(...b.pieces.map(p=>p.H+(p.sk||0)))-Math.max(...a.pieces.map(p=>p.H+(p.sk||0))));
  for(const g of w2Order){if((g.keep&&!g.must)||!nW2(g))continue;
   const w=g.pieces.filter(p=>p.w2);const r=bestPack(Us.filter(isW2),w);merge(r,g.key);
   const left=new Set(r.un.map(p=>p.id));pre.push({...g,pieces:g.pieces.filter(p=>!p.w2||left.has(p.id))})}
  const done=new Map(pre.map(g=>[g.key,g]));
  rest=groups.map(g=>done.get(g.key)||g).filter(g=>g.pieces.length);
  rest=[...rest.filter(g=>g.keep&&nW2(g)===g.pieces.length),...rest.filter(g=>!(g.keep&&nW2(g)===g.pieces.length))]}
 for(const g of rest){
  let done=null;const fresh=Us.filter(U=>!U.groups.size).sort((a,b)=>(isW2(a)?1:0)-(isW2(b)?1:0));
  const shared=Us.filter(U=>U.groups.size);
  if(g.keep){const ft=[];const seen=new Set();for(const U of fresh)if(!seen.has(U.type)){seen.add(U.type);ft.push(U)}
   const occ=U=>U.pos.filter(q=>q.stack.length).length;let bs=null;
   for(const U of [...shared,...ft]){let r=bestPack([U],g.pieces),pen=0;if(r.un.length){r=bestPack([U],g.pieces,true);pen=500}if(r.un.length)continue;
    const sc=pen+(U.groups.size?0:1000)+occ(r.Us[0])-occ(U)+(isW2(U)?(nW2(g)?-400*nW2(g):(U.groups.size?0:300)):0);if(!bs||sc<bs.sc){bs={sc};done=r}}}
  if(!done)for(let n=shared.length?0:1;n<=fresh.length;n++){const C=[...shared,...fresh.slice(0,n)];let r=bestPack(C,g.pieces);if(r.un.length)r=bestPack(C,g.pieces,true);if(!r.un.length){done=r;break}}
  if(!done)done=bestPack(Us,g.pieces,true);
  merge(done,g.key);
  unP.push(...done.un)}
 if(unP.length){const left=sidePallets(Us,unP);unP.length=0;unP.push(...left)}
 const cr=placeCartons(Us,cgs.map(c=>({...c})),opt,cvol);
 const std=countStd(Us,opt);
 const used=Us.filter(U=>U.pos.some(q=>q.stack.length||q.cart.length)||U.decks.length).length;
 const unC=cr.un.reduce((s,c)=>s+c.n,0);
 const split=new Map();const add=(x,id)=>{if(!x.keep)return;if(!split.has(x.hb))split.set(x.hb,new Set());split.get(x.hb).add(id)};
 for(const U of Us){for(const q of U.pos){for(const s of q.stack)add(s,U.id);for(const c of q.cart)add(c,U.id)}for(const d of U.decks)for(const t of d.slots)for(const s of t)add(s,U.id)}
 let sp=0;const brk=[];for(const [hb,s] of split)if(s.size>1){sp+=s.size-1;brk.push(hb)}
 let inW2=0;for(const U of Us)if(isW2(U))for(const q of U.pos)for(const s of q.stack)if(s.w2)inW2++;
 let tOver=0;for(const U of Us)if(U.tall>U.tcap)tOver+=U.tall-U.tcap;
 // thà bỏ lại kiện nhỏ còn hơn kiện to: phạt theo thể tích (m³) cộng số kiện
 let unV=0;for(const p of unP)unV+=p.L*p.W*p.H/1e6;
 const score=unV*2e6+unP.length*3e5+unC*2e4+sp*5e4+used*1000-std*120-inW2*400+tOver*150;
 return {Us,unP,unC:cr.un,mix:0,brk,std,used,inW2,score}}


return {plan,CT,X,minCeil,stackH,fitsOn,gy,contourVol};
}
