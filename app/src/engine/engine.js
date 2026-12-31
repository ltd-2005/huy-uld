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
// mọi contour chỉ đổi theo một chiều và không có chỗ trũng ở giữa (Q7 hạ dần, MDNH/Q5 lên dần, A1/A2 lên dần vào giữa),
// nên trần thấp nhất trên một hình chữ nhật nằm ở một trong bốn góc: tính đúng, không cần lấy mẫu
function minCeil(T,x0,x1,y0,y1){return Math.min(T.c(x0,y0),T.c(x1,y0),T.c(x0,y1),T.c(x1,y1))}
function contourVol(T,clr){let v=0;for(let x=1;x<X;x+=2)for(let y=1;y<T.Y;y+=2)v+=Math.max(0,T.c(x,y)-clr)*4;return v/1e6}
// ===== Mặt sàn tự do (thay cho lưới ô cố định) =====
// Gốc rễ lỗi cũ: mâm bị chia sẵn thành 6 ô 120×100, mọi pallet phải nằm trong ô. Chỗ trống ngoài ô
// (cạnh kiện quá khổ, dải dư của dãy, phần ô thừa khi kiện nhỏ) thì pallet không nhìn thấy, chỉ carton dùng được.
// Giờ mỗi chồng (cột) có đúng đế của kiện dưới cùng, đặt vào bất kỳ chỗ sàn còn trống nào (hình chữ nhật trống
// lớn nhất, kiểu maximal rectangles), trần tính theo đúng chỗ đặt trên contour.
const gy=()=>0;
function mkPos(U,x0,y0,a,b){
 let hm=Math.floor((minCeil(U.T,x0,x0+a,y0,y0+b)-U.clr)*10)/10;
 // dưới phần chìa của tầng trên: chỉ cao tới đáy tầng đó
 for(const d of U.decks)if(d.x0<x0+a-0.5&&d.x0+d.a*d.slots.length>x0+0.5&&d.y0<y0+b-0.5&&d.y0+d.b>y0+0.5)hm=Math.min(hm,d.z);
 return {i:0,j:0,n:1,m:1,x0,x1:x0+a,y0,y1:y0+b,a,b,hmax:hm,stack:[],ex:0,ey:0,cart:[],side:[],cartH:0,std:0}}
function mkULD(def,slot,clr){
 const T=CT[def.type],Y=T.Y;
 return {decks:[],tall:0,tcap:def.type==='Q7'||def.type==='Q7T'?3:1e9,id:def.id,type:def.type,T,max:def.max,Y,clr,kg:0,groups:new Set(),excl:null,pos:[],rows:[]}}
function cloneU(U){return {...U,groups:new Set(U.groups),pos:U.pos.map(p=>({...p,stack:[...p.stack],cart:p.cart.map(c=>({...c})),side:(p.side||[]).map(c=>({...c})),...(p.rooms?{rooms:p.rooms.map(r=>({...r}))}:{})})),decks:(U.decks||[]).map(d=>({...d,slots:d.slots.map(t=>[...t])})),rows:(U.rows||[]).map(r=>({...r}))}}
const fitsOn=(u,l,t=2)=>(u.L<=l.L+t&&u.W<=l.W+t)||(u.W<=l.L+t&&u.L<=l.W+t);
const occupied=q=>q.stack.length>0||q.cart.length>0||(q.side&&q.side.length>0);
const inside=(f,g)=>g.x0<=f.x0+1e-6&&g.x1>=f.x1-1e-6&&g.y0<=f.y0+1e-6&&g.y1>=f.y1-1e-6;
/** bớt hình r khỏi danh sách hình trống F (giữ các hình trống lớn nhất, bỏ hình nằm gọn trong hình khác) */
function cutRects(F,r){const out=[];
 for(const f of F){if(r.x0>=f.x1-1e-6||r.x1<=f.x0+1e-6||r.y0>=f.y1-1e-6||r.y1<=f.y0+1e-6){out.push(f);continue}
  if(r.x0>f.x0+1e-6)out.push({x0:f.x0,x1:r.x0,y0:f.y0,y1:f.y1});if(r.x1<f.x1-1e-6)out.push({x0:r.x1,x1:f.x1,y0:f.y0,y1:f.y1});
  if(r.y0>f.y0+1e-6)out.push({x0:f.x0,x1:f.x1,y0:f.y0,y1:r.y0});if(r.y1<f.y1-1e-6)out.push({x0:f.x0,x1:f.x1,y0:r.y1,y1:f.y1})}
 return out.filter((f,i)=>f.x1-f.x0>=1&&f.y1-f.y0>=1&&!out.some((g,k)=>k!==i&&inside(f,g)&&(k<i?true:!inside(g,f))))}
function freeRects(U){let F=[{x0:0,x1:X,y0:0,y1:U.Y}];for(const q of U.pos)if(occupied(q))F=cutRects(F,q);return F}
let CAPOFF=false;const isTall=p=>p.H>=120;const nTall=a=>{let n=0;for(const p of a)if(isTall(p))n++;return n};
const baseFits=(p,pos)=>(p.L<=pos.a+1e-6&&p.W<=pos.b+1e-6)||(p.W<=pos.a+1e-6&&p.L<=pos.b+1e-6);
function arrange(arr,pos,U,addKg){
 if(U.kg+addKg>U.max+1e-6)return null;
 if(!CAPOFF&&U.tall-nTall(pos.stack)+nTall(arr)>U.tcap)return null;
 const ns=arr.filter(p=>p.ns);if(ns.length>1)return null;
 const s=arr.filter(p=>!p.ns).sort((a,b)=>b.L*b.W-a.L*a.W||b.kg-a.kg||b.H-a.H).concat(ns);
 let h=s[0].sk||0;for(const p of s)h+=p.H;if(h>pos.hmax+1e-6)return null;
 for(let k=1;k<s.length;k++)if(!fitsOn(s[k],s[k-1]))return null;
 // mọi kiện trong chồng nằm gọn trong đế của chồng (không chìa sang chồng bên cạnh)
 for(const p of s)if(!baseFits(p,pos))return null;
 return {s,h}}
function commit(pos,U,r,addKg){U.tall+=nTall(r.s)-nTall(pos.stack);
 // chiều đặt của từng kiện bên trên: nằm gọn trong đế chồng (ghi rõ để hình vẽ đặt đúng chiều)
 pos.stack=r.s.map((p,k)=>{if(!k)return p;const rot=!(p.L<=pos.a+1e-6&&p.W<=pos.b+1e-6);return p.rot===rot?p:{...p,rot}});U.kg+=addKg;delete pos.rooms}
const stackH=p=>p.stack.reduce((s,q)=>s+q.H,p.stack.length?(p.stack[0].sk||0):0);
/** cách chồng thêm tốt nhất lên chồng st (cao nhất, ít kiện nhất); cnt0/kg0: phần đã lấy sẵn */
function bestFill(U,pos,kinds,deep,st,cnt0,kg0){
 // kiện NST (không chồng) được nằm trên cùng chồng khác: thử chúng trước để làm "nắp" chồng, kiện thường vẫn chen được bên dưới
 const ks=kinds.filter(k=>k.list.length).sort((a,b)=>(b.rep.ns?1:0)-(a.rep.ns?1:0));if(!ks.length)return null;
 const left=(k,cnt)=>k.list.length-(cnt.get(k)||0);
 let best=null;
 const greedy=(cur,cnt,kg)=>{let again=true;
  while(again){again=false;for(const k of ks){if(left(k,cnt)<=0)continue;
   if(arrange([...cur,k.rep],pos,U,kg+k.rep.kg)){cur=[...cur,k.rep];cnt.set(k,(cnt.get(k)||0)+1);kg+=k.rep.kg;again=true;break}}}
  return {cur,cnt,kg}};
 const consider=res=>{let h=0;for(const p of res.cur)h+=p.H;const n=res.cur.length;
  if(!best||h>best.h+1e-6||(Math.abs(h-best.h)<1e-6&&n<best.n))best={...res,h,n}};
 for(const a of ks){if(left(a,cnt0)<=0)continue;
  if(!arrange([...st,a.rep],pos,U,kg0+a.rep.kg))continue;
  const c1=new Map(cnt0);c1.set(a,(c1.get(a)||0)+1);
  if(deep)for(const b of ks){if(left(b,c1)<=0)continue;
   if(!arrange([...st,a.rep,b.rep],pos,U,kg0+a.rep.kg+b.rep.kg))continue;
   const c2=new Map(c1);c2.set(b,(c2.get(b)||0)+1);consider(greedy([...st,a.rep,b.rep],c2,kg0+a.rep.kg+b.rep.kg))}
  consider(greedy([...st,a.rep],new Map(c1),kg0+a.rep.kg))}
 return best}
function takeFill(U,pos,kinds,st,cnt){
 const real=[...st];let kg=0;
 for(const [k,c] of cnt)for(let t=0;t<c;t++){const p=k.list.pop();real.push(p);kg+=p.kg}
 const r=arrange(real,pos,U,kg);if(r){commit(pos,U,r,kg);return true}
 for(const p of real.slice(st.length))kinds.find(k=>k.rep.kind===p.kind).list.push(p);return false}
function fillPos(U,pos,kinds,deep){
 if(pos.deck)return;const st=pos.stack;if(!st.length||st[st.length-1].ns)return;
 const best=bestFill(U,pos,kinds,deep,st,new Map(),0);if(best)takeFill(U,pos,kinds,st,best.cnt)}
// thứ tự chọn kiện làm đế chồng mới: kiện to (thể tích) trước, kiện nhỏ lấp sau
// kiện NST làm đế sau cùng: trước hết để chúng nằm trên các chồng kiện thường (không gì đè lên chúng là đủ)
// JIT: lượt thử ngẫu nhiên (đảo thứ tự kiện làm đế quanh thứ tự chuẩn) để thoát khỏi cách xếp tham lam bị kẹt
let JIT=null;
const jitOrder=kinds=>{const m=new Map(kinds.map(k=>[k,k.rep.L*k.rep.W*(k.rep.H+(k.rep.sk||0))*(0.35+JIT())]));
 return kinds.filter(k=>k.list.length).sort((a,b)=>(a.rep.ns?1:0)-(b.rep.ns?1:0)||m.get(b)-m.get(a))};
const baseOrder=kinds=>JIT?jitOrder(kinds):[...kinds].filter(k=>k.list.length).sort((a,b)=>(a.rep.ns?1:0)-(b.rep.ns?1:0)||b.rep.L*b.rep.W*(b.rep.H+(b.rep.sk||0))-a.rep.L*a.rep.W*(a.rep.H+(a.rep.sk||0))||b.list.length-a.list.length);
/** chu vi chạm vách mâm hoặc chồng khác (đặt sát nhau, không để khe lẻ) */
function contact(U,x0,y0,a,b){const x1=x0+a,y1=y0+b;let c=0;
 if(x0<0.5)c+=b;if(x1>X-0.5)c+=b;if(y0<0.5)c+=a;if(y1>U.Y-0.5)c+=a;
 const ov=(p,q,r,s)=>Math.max(0,Math.min(q,s)-Math.max(p,r));
 for(const q of U.pos){if(!occupied(q))continue;
  if(Math.abs(q.x1-x0)<0.5||Math.abs(q.x0-x1)<0.5)c+=ov(y0,y1,q.y0,q.y1);
  if(Math.abs(q.y1-y0)<0.5||Math.abs(q.y0-y1)<0.5)c+=ov(x0,x1,q.x0,q.x1)}
 return c}
/** mở một chồng mới trên mâm U ở chỗ sàn trống tốt nhất. tight: ưu tiên chỗ vừa trần trước số chỗ còn lại */
// đế của mọi pallet trong bài (để lượt xếp một lô lẻ vẫn chừa sàn cho các lô sau)
let REF=[],RND=()=>0.5,FREE=false,HEAVY=false,LEG=false;const CV=new Map();const contourV=(T,clr)=>{const k=T.name+clr;if(!CV.has(k))CV.set(k,contourVol(T,clr));return CV.get(k)};
function lookahead(U,F,t,kinds,cnt,vol){
 let G=cutRects(F,t);const fp=[];
 for(const k of kinds){const n=Math.min(12,k.list.length-(cnt.get(k)||0));for(let i=0;i<n;i++)fp.push(k.rep)}
 for(const r of REF){if(fp.length>=12)break;fp.push(r)}
 fp.sort((p,q)=>q.L*q.W-p.L*p.W);let area=0,m=0;
 for(const p of fp){if(m>=12||!G.length)break;let bs=null;
  // best short side fit (MaxRects): chỗ trống mà kiện vừa khít nhất theo cạnh ngắn
  for(const [a,b] of [[p.L,p.W],[p.W,p.L]])for(const g of G){const dw=g.x1-g.x0-a,dd=g.y1-g.y0-b;if(dw<-1e-6||dd<-1e-6)continue;
   const s=[Math.min(dw,dd),Math.max(dw,dd)];if(!bs||s[0]<bs.s[0]-1e-6||(Math.abs(s[0]-bs.s[0])<1e-6&&s[1]<bs.s[1]))bs={s,r:{x0:g.x0,x1:g.x0+a,y0:g.y0,y1:g.y0+b}}}
  if(!bs)continue;G=cutRects(G,bs.r);
  // tính theo số tầng chồng được dưới trần chỗ đó (sàn sát vách vát thì ít tầng hơn)
  const r=bs.r,hc=minCeil(U.T,r.x0,r.x1,r.y0,r.y1)-U.clr-(p.sk||0);area+=p.L*p.W*(vol?Math.max(0,Math.min(3,Math.floor(hc/p.H+1e-9))):1);m++}
 return Math.round(area/(vol?20000:500))}
/** chỗ đặt thử trong một hình trống: 4 góc, và (theo chiều contour thay đổi) dời vào trong vừa đủ để trần đủ cho kiện,
 *  và dời tới chỗ trần cao nhất. Vd A1/A2 vát hai đầu: kiện 158 phải cách vách 4 cm mới đủ trần. */
function anchors(U,f,a,b,need,step){const out=[[f.x0,f.y0],[f.x1-a,f.y0],[f.x0,f.y1-b],[f.x1-a,f.y1-b]];
 // chỉ với contour vát theo chiều 318 (A1, A2); Q7/MDNH/Q5 dời theo chiều 244 làm hở khe giữa hai dãy
 const T=U.T,ax=T.ax==='x',slack=f.x1-f.x0-a;if(!ax||slack<2||!T.z.length)return out;
 const hm=(x0,y0)=>minCeil(T,x0,x0+a,y0,y0+b)-U.clr;
 // mốc trần: đủ cho kiện, đủ thêm 1 tầng, 2 tầng... (dời vào vừa đủ để được thêm tầng, không dời thừa)
 const lv=[];for(let h=need;h<=T.top+1e-6&&lv.length<6;h+=Math.max(step,10))lv.push(h);
 for(const [x0,y0] of out.slice()){const dir=ax?(x0<=f.x0+1e-6?1:-1):(y0<=f.y0+1e-6?1:-1);
  let i=0;const h0=hm(x0,y0);while(i<lv.length&&h0+1e-6>=lv[i])i++;
  for(let s=2;s<=slack+1e-6&&i<lv.length;s+=2){const xs=ax?x0+dir*s:x0,ys=ax?y0:y0+dir*s,h=hm(xs,ys);
   if(h+1e-6>=lv[i]){out.push([xs,ys]);while(i<lv.length&&h+1e-6>=lv[i])i++}}}
 return out}
function bestSpot(U,F,k,kinds,deep,fillFirst,look){const q=k.rep,need=q.H+(q.sk||0);
 if(U.kg+q.kg>U.max+1e-6)return null;
 let best=null;const cache=new Map();
 for(const [a,b] of q.L===q.W?[[q.L,q.W]]:[[q.L,q.W],[q.W,q.L]]){
  for(const f of F){const fw=f.x1-f.x0,fd=f.y1-f.y0;if(a>fw+1e-6||b>fd+1e-6)continue;
   // còn đặt được bao nhiêu kiện cùng loại, cùng chiều trong chỗ trống này (chọn chiều xoay cho kín sàn)
   const cap=Math.min(k.list.length,Math.floor(fw/a+1e-9)*Math.floor(fd/b+1e-9));
   for(const [x0,y0] of anchors(U,f,a,b,need,q.H)){
    const t=mkPos(U,x0,y0,a,b);if(need>t.hmax+1e-6)continue;
    const key=a+'x'+b+'@'+t.hmax;let col=cache.get(key);
    if(col===undefined){col=null;if(arrange([q],t,U,q.kg)){const bf=bestFill(U,t,kinds,deep,[q],new Map([[k,1]]),q.kg);col=bf?{h:bf.h,cnt:bf.cnt}:{h:q.H,cnt:new Map([[k,1]])}}cache.set(key,col)}
    if(!col)continue;
    const fill=Math.round((col.h+(q.sk||0))/t.hmax*50)/50,ct=contact(U,x0,y0,a,b);
    // nhìn trước: sàn còn lại sau chỗ đặt này còn chứa được bao nhiêu đế của các kiện còn lại
    if(best&&(fillFirst?fill:cap)<best.sc[0]-1e-9)continue; // không thể thắng: khỏi tính phần nhìn trước (tốn thời gian)
    const la=lookahead(U,F,t,kinds,col.cnt,look);
    const sc=fillFirst?[fill,la,cap,ct,-y0,-x0]:[cap,la,fill,ct,-y0,-x0];
    let better=!best;if(best)for(let i=0;i<sc.length;i++){if(sc[i]>best.sc[i]+1e-9){better=true;break}if(sc[i]<best.sc[i]-1e-9)break}
    if(better){let v=0;for(const [kk,c] of col.cnt)v+=c*kk.rep.L*kk.rep.W*kk.rep.H;best={sc,t,col,dens:v/(a*b)}}}}}
 return best}
/** mở một chồng mới trên mâm U ở chỗ sàn trống tốt nhất.
 *  mode 0/1: đế là kiện to nhất còn lại; mode 2/3: chọn loại đế cho chồng "đặc" nhất (thể tích / diện tích sàn),
 *  để kiện chồng được (kể cả carton sau này) không bị kiện không chồng chiếm sàn. mode lẻ: ưu tiên vừa trần. */
function newColumn(U,kinds,deep,mode){
 const F=freeRects(U);if(!F.length)return false;
 const ord=baseOrder(kinds),fillFirst=mode===1||mode===3;
 const commitSpot=(k,s)=>{const {t,col}=s;U.pos.push(t);
  const cnt=new Map(col.cnt);cnt.set(k,cnt.get(k)-1);const base=k.list.pop();
  if(!takeFill(U,t,kinds,[base],cnt)){k.list.push(base);U.pos.pop();return false}return true};
 if(mode>=2){const C=[];for(const k of ord.slice(0,8)){const s=bestSpot(U,F,k,kinds,deep,fillFirst,true);if(s)C.push([k,s])}
  C.sort((A,B)=>B[1].dens-A[1].dens);for(const [k,s] of C)if(commitSpot(k,s))return true;
  if(ord.length<=8)return false}
 for(const k of ord){const s=bestSpot(U,F,k,kinds,deep,fillFirst,mode>=2);if(s&&commitSpot(k,s))return true}
 return false}
// ---- tầng xoay: xoay ngang tầng trên của một dãy để chui phần vát/bậc ----
// Một dãy chồng đã kín, mặt trên phẳng: đặt thêm một hàng pallet xoay ngang lên trên, dời về phía trần cao hơn
// (không đụng chồng khác cao hơn). Chỉ dùng cho kiện còn dư sau khi xếp chồng thẳng.
// dãy (để vẽ hình chiếu và tầng xoay): các chồng cùng khoảng theo chiều 244. So với khoảng của chồng mở dãy
// (không nới dần, kẻo một ô dài nối hai dãy làm một); ô sàn trống vào dãy chung nhiều nhất
function stackRows(cols){const rows=[];const ov=(r,p)=>Math.min(r.c1,p.y1)-Math.max(r.c0,p.y0);
 const full=cols.filter(p=>p.stack.length),empty=cols.filter(p=>!p.stack.length);
 for(const p of [...full].sort((a,b)=>a.y0-b.y0||a.x0-b.x0)){
  const r=rows.find(r=>ov(r,p)>=0.5*Math.min(r.c1-r.c0,p.y1-p.y0));
  if(r){r.cols.push(p);r.y0=Math.min(r.y0,p.y0);r.y1=Math.max(r.y1,p.y1)}else rows.push({c0:p.y0,c1:p.y1,y0:p.y0,y1:p.y1,cols:[p]})}
 for(const p of [...empty].sort((a,b)=>a.y0-b.y0||a.x0-b.x0)){let br=null,bo=0;for(const r of rows){const o=ov(r,p);if(o>bo+1e-6){bo=o;br=r}}
  if(br&&bo>=0.3*(p.y1-p.y0))br.cols.push(p);else rows.push({c0:p.y0,c1:p.y1,y0:p.y0,y1:p.y1,cols:[p]})}
 return rows.sort((a,b)=>a.y0-b.y0)}
const colTop=q=>stackH(q)+(q.cartH||0)+Math.max(0,...(q.side||[]).map(c=>c.z+c.H));
function deckFill(U,kinds,over){
 if(!kinds.some(k=>k.list.length))return;
 const T=U.T;
 for(const R of stackRows(U.pos.filter(q=>q.stack.length))){
  if(!kinds.some(k=>k.list.length))return;
  const ps=R.cols;
  if(ps.some(p=>p.deck||p.cart.length||(p.side||[]).length||p.stack[p.stack.length-1].ns))continue;
  const hs=ps.map(stackH);const z=Math.max(...hs);if(z-Math.min(...hs)>1.5)continue;
  // đoạn dài nhất theo chiều 318 mà các chồng đỡ được (khe giữa hai chồng tới 25 cm vẫn đỡ được pallet bắc qua,
  // như dải dư 18 cm của dãy 3 pallet; Đạt: Q7 120×100×120 giá 8 xếp được 11 kiện)
  const iv=ps.map(p=>[p.x0,p.x1]).sort((a,b)=>a[0]-b[0]);const seg=[];for(const v of iv){const l=seg[seg.length-1];if(l&&v[0]<=l[1]+25)l[1]=Math.max(l[1],v[1]);else seg.push([...v])}
  const S=seg.sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]))[0],cover=S[1]-S[0]+4;
  const sy0=Math.max(...ps.map(p=>p.y0)),sy1=Math.min(...ps.map(p=>p.y1));if(sy1-sy0<20)continue;
  const others=U.pos.filter(q=>!ps.includes(q)&&occupied(q));
  let best=null;
  for(const k of kinds){if(!k.list.length)continue;const q=k.rep;
   for(const [a,b] of [[q.L,q.W],[q.W,q.L]]){
    const n=Math.min(Math.floor(cover/a+1e-9),Math.floor(X/a+1e-9));if(n<1)continue;
    const bx0=Math.max(0,Math.min(X-n*a,(S[0]+S[1])/2-n*a/2)),bx1=bx0+n*a;
    const lo=Math.max(0,sy0-8),hi=Math.min(U.Y,sy1+8)-b;if(hi<lo-1e-9)continue;
    let bc=null;const ys=[];for(let y0=lo;y0<=hi+1e-9;y0+=2)ys.push(y0);if(hi-lo>1e-9&&(hi-lo)%2)ys.push(hi);for(const v of [sy0,sy1-b])if(v>=lo-1e-9&&v<=hi+1e-9)ys.push(v);
    for(const y0 of ys){
     if(others.some(o=>o.x0<bx1-0.5&&o.x1>bx0+0.5&&o.y0<y0+b-0.5&&o.y1>y0+0.5&&colTop(o)>z-0.5))continue;
     const c=minCeil(T,bx0,bx1,y0,y0+b)-U.clr;if(!bc||c>bc.c+1e-9)bc={c,y0}}
    if(!bc)continue;
    const layers=Math.floor((bc.c-z)/q.H+1e-9);if(layers<1)continue;
    if(layers>1&&!fitsOn(q,q))continue;
    const cand=Math.min(k.list.length,n*layers);
    if(!best||cand>best.cand||(cand===best.cand&&bc.c>best.c))best={k,a,b,n,layers,y0:bc.y0,c:bc.c,cand,S}}}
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
  const n2=used.length,bx0=Math.max(0,Math.min(X-n2*a,(best.S[0]+best.S[1])/2-n2*a/2));
  U.decks.push({j:0,y0:best.y0,b,a,z,c:Math.floor(best.c*10)/10,x0:bx0,slots:used});
  // chồng khác nằm dưới phần chìa của tầng xoay: không được cao quá đáy tầng xoay (carton sau này cũng vậy)
  for(const o of U.pos)if(!ps.includes(o)&&o.x0<bx0+n2*a-0.5&&o.x1>bx0+0.5&&o.y0<best.y0+b-0.5&&o.y1>best.y0+0.5)o.hmax=Math.min(o.hmax,z);
  for(const p of ps)if(used.some((t,i)=>p.x0<bx0+(i+1)*a-0.5&&p.x1>bx0+i*a+0.5))p.deck=1}}
// ---- tầng trên tự do ----
// Mặt trên của các chồng cao bằng nhau (và của kiện đã đặt ở tầng trên) ghép thành một mặt phẳng lớn. Kiện dư đặt tự do
// lên đó: bắc qua nhiều chồng, qua cả hai dãy, trộn nhiều loại dim/HB, mỗi kiện một chiều xoay, trần tính đúng chỗ đặt.
// (Đạt 2026-12-31: 6 kiện 120×100×150 + 4 kiện 130×73×105 + 1 kiện 130×73×70 phải lên đủ 1 Q7.)
/** mọi kiện trên mâm thành hình hộp: mặt đỡ và vật cản cho tầng trên */
function boxesOf(U){const B=[];
 for(const p of U.pos){if(p.cart.length||(p.side&&p.side.length)){B.push({x0:p.x0,x1:p.x1,y0:p.y0,y1:p.y1,top:Math.max(stackH(p)+p.cartH,...(p.side||[]).map(c=>c.z+Math.ceil(c.n/(c.per||1))*c.H)),ns:true});continue}
  let z=p.stack.length?p.stack[0].sk||0:0;const cx=p.x0+p.a/2,cy=p.y0+p.b/2;
  p.stack.forEach((q,k)=>{let w=p.a,d=p.b;if(k){w=q.rot?q.W:q.L;d=q.rot?q.L:q.W}z+=q.H;const x=cx+(q.sx||0),y=cy+(q.sy||0);
   B.push({x0:x-w/2,x1:x+w/2,y0:y-d/2,y1:y+d/2,top:z,ns:!!q.ns,p})})}
 for(const d of U.decks)d.slots.forEach((t,k)=>{let z=d.z;for(const q of t)z+=q.H;B.push({x0:d.x0+k*d.a,x1:d.x0+(k+1)*d.a,y0:d.y0,y1:d.y0+d.b,top:z,ns:!!t[t.length-1].ns})});
 return B}
const HANG=8; // kiện tầng trên chìa khỏi mặt đỡ tối đa 8 cm mỗi bên
/** khoảng dọc theo chiều contour thay đổi mà trần đủ cao h (contour không trũng giữa nên là một khoảng liền) */
const BAND=new Map();
function band(T,h){const k=T.name+'|'+h;let v=BAND.get(k);if(v!==undefined)return v;
 const ax=T.ax==='x',n=ax?X:T.Y,c=t=>ax?T.c(t,0):T.c(0,t);let lo=-1,hi=-1;
 for(let t=0;t<=n;t++)if(c(t)+1e-6>=h){if(lo<0)lo=t;hi=t}
 v=lo<0?null:[lo,hi];if(BAND.size>4000)BAND.clear();BAND.set(k,v);return v}
/** mặt phẳng ở độ cao z: mặt đỡ (thấp hơn không quá 1,5 cm) và các hình trống */
function mkLevel(U,B,z){const S=B.filter(b=>!b.ns&&b.top<=z+0.01&&b.top>=z-1.5);if(!S.length)return null;
 const bb={x0:Math.min(...S.map(b=>b.x0)),x1:Math.max(...S.map(b=>b.x1)),y0:Math.min(...S.map(b=>b.y0)),y1:Math.max(...S.map(b=>b.y1))};
 let F=[{x0:Math.max(0,bb.x0-HANG),x1:Math.min(X,bb.x1+HANG),y0:Math.max(0,bb.y0-HANG),y1:Math.min(U.Y,bb.y1+HANG)}];
 const O=B.filter(b=>b.top>z+0.01||(b.ns&&b.top>=z-1.5));for(const o of O)F=cutRects(F,o);
 return {z,S,F,O,bb}}
/** đỡ đủ: ≥75% đáy, mỗi nửa ≥60%, mép chìa không quá HANG (khe hẹp giữa hai chồng bắc qua được) */
function supported(S,x0,y0,a,b){const x1=x0+a,y1=y0+b,mx=x0+a/2,my=y0+b/2;let t=0,l=0,f=0,ex0=1e9,ex1=-1e9,ey0=1e9,ey1=-1e9;
 for(const s of S){const p=Math.max(x0,s.x0),q=Math.min(x1,s.x1),u=Math.max(y0,s.y0),v=Math.min(y1,s.y1);if(q-p<=0.01||v-u<=0.01)continue;
  t+=(q-p)*(v-u);l+=Math.max(0,Math.min(q,mx)-p)*(v-u);f+=(q-p)*Math.max(0,Math.min(v,my)-u);
  if(p<ex0)ex0=p;if(q>ex1)ex1=q;if(u<ey0)ey0=u;if(v>ey1)ey1=v}
 const A=a*b;return t>=0.75*A&&l>=0.3*A&&t-l>=0.3*A&&f>=0.3*A&&t-f>=0.3*A&&ex0<=x0+HANG+0.01&&ex1>=x1-HANG-0.01&&ey0<=y0+HANG+0.01&&ey1>=y1-HANG-0.01}
/** một lượt xếp tham lam lên các mặt phẳng: ord = thứ tự loại kiện, sm = cách chấm điểm chỗ đặt */
function planeRun(U,B0,kinds,ord,sm,over){
 const B=[...B0],L=new Map(),cnt=new Map(),put=[];let kg=U.kg,tall=U.tall,vol=0;
 const addLv=z=>{for(const k of L.keys())if(Math.abs(k-z)<0.01)return;const l=mkLevel(U,B,z);if(l)L.set(z,l)};
 for(const b of B0)if(!b.ns)addLv(b.top);
 const T=U.T,ax=T.ax==='x';
 for(const k of ord){const q=k.rep;let n=k.list.length;
  while(n-->0){if(kg+q.kg>U.max+1e-6)break;if(!CAPOFF&&!over&&isTall(q)&&tall+1>U.tcap)break;
   let bs=null;
   for(const l of L.values()){const bd=band(T,l.z+q.H+U.clr);if(!bd)continue;
    for(const [a,b] of q.L===q.W?[[q.L,q.W]]:[[q.L,q.W],[q.W,q.L]])for(const f of l.F){
     const fx0=ax?Math.max(f.x0,bd[0]):f.x0,fx1=ax?Math.min(f.x1,bd[1]):f.x1,fy0=ax?f.y0:Math.max(f.y0,bd[0]),fy1=ax?f.y1:Math.min(f.y1,bd[1]);
     const sx=fx1-fx0-a,sy=fy1-fy0-b;if(sx<-1e-6||sy<-1e-6)continue;
     const xs=new Set([fx0,fx1-a]),ys=new Set([fy0,fy1-b]);
     for(const v of [l.bb.x0,l.bb.x1-a])if(v>=fx0&&v<=fx1-a)xs.add(v);for(const v of [l.bb.y0,l.bb.y1-b])if(v>=fy0&&v<=fy1-b)ys.add(v);
     for(const x0 of xs)for(const y0 of ys){
      if(!supported(l.S,x0,y0,a,b))continue;
      const c=minCeil(T,x0,x0+a,y0,y0+b)-U.clr;if(l.z+q.H>c+1e-6)continue;
      let ct=0;const x1=x0+a,y1=y0+b;if(x0<=l.bb.x0+0.5)ct+=b;if(x1>=l.bb.x1-0.5)ct+=b;if(y0<=l.bb.y0+0.5)ct+=a;if(y1>=l.bb.y1-0.5)ct+=a;
      for(const o of l.O){const oy=Math.min(y1,o.y1)-Math.max(y0,o.y0),ox=Math.min(x1,o.x1)-Math.max(x0,o.x0);
       if(oy>0&&(Math.abs(o.x1-x0)<0.5||Math.abs(o.x0-x1)<0.5))ct+=oy;if(ox>0&&(Math.abs(o.y1-y0)<0.5||Math.abs(o.y0-y1)<0.5))ct+=ox}
      ct/=2*(a+b);const slack=(c-l.z-q.H)/100,ss=Math.min(sx,sy)/100,far=(x0+y0)/600;
      const sc=sm===0?ct-0.3*slack:sm===1?-ss+0.2*ct-0.1*slack:sm===2?-far+0.1*ct:sm===3?-slack+0.5*ct:sm[0]*ct-sm[1]*slack-sm[2]*ss-sm[3]*far-sm[4]*(a>b?1:0);
      if(!bs||sc>bs.sc+1e-9)bs={sc,x0,y0,a,b,c,l}}}}
   if(!bs)break;
   const {x0,y0,a,b,c,l}=bs,bx={x0,x1:x0+a,y0,y1:y0+b,top:l.z+q.H,ns:!!q.ns};
   put.push({k,x0,y0,a,b,z:l.z,c:Math.floor(c*10)/10});cnt.set(k,(cnt.get(k)||0)+1);kg+=q.kg;if(isTall(q))tall++;vol+=q.L*q.W*q.H;
   B.push(bx);for(const m of L.values())if(bx.top>m.z+0.01||(bx.ns&&bx.top>=m.z-1.5)){m.F=cutRects(m.F,bx);m.O.push(bx)}
   if(!bx.ns){for(const [z] of [...L])if(bx.top<=z+0.01&&bx.top>=z-1.5)L.delete(z),addLv(z);addLv(bx.top)}
  }}
 return {put,vol}}
/** Tìm kiếm có quay lui trên một mặt phẳng: xếp ĐỦ các kiện trong items (đường chân trời, luôn lấp chỗ thấp nhất trước).
 *  Trả về cách đặt, hoặc null nếu không thấy trong giới hạn số bước. flip: lấp từ mép y lớn về (contour thấp ở mép y=0). */
function planeSolve(U,l,items,cap,flip){
 const T=U.T,ax=T.ax==='x',x0=Math.max(0,l.bb.x0-HANG),x1=Math.min(X,l.bb.x1+HANG),Y0=Math.max(0,l.bb.y0-HANG),Y1=Math.min(U.Y,l.bb.y1+HANG),D=Y1-Y0;
 const ks=[];for(const k of items){let e=ks.find(e=>e.k===k);if(!e)ks.push(e={k,n:0,q:k.rep,bd:band(T,l.z+k.rep.H+U.clr)});if(!e.bd)return null;e.n++}
 let need=0;for(const e of ks)need+=e.n*e.q.L*e.q.W;
 const slack0=(x1-x0)*D-need;if(slack0<0)return null;
 let nodes=0;const put=[];let left=items.length;
 const real=(v,b)=>flip?Y1-v-b:Y0+v;
 const rec=(sky,slack)=>{if(!left)return true;if(++nodes>cap)return false;
  let m=0;for(let i=1;i<sky.length;i++)if(sky[i].y<sky[m].y-1e-9)m=i;
  const s=sky[m],w=s.x1-s.x0;if(s.y>=D-1)return false;
  const hl=m?sky[m-1].y:D,hr=m<sky.length-1?sky[m+1].y:D;
  const C=[];
  for(const e of ks){if(!e.n)continue;const q=e.q;for(const [a,b] of q.L===q.W?[[q.L,q.W]]:[[q.L,q.W],[q.W,q.L]]){
   if(a>w+1e-6||s.y+b>D+1e-6)continue;const y=real(s.y,b);if(!ax&&(y<e.bd[0]-1e-6||y+b>e.bd[1]+1e-6))continue;
   for(const x of w-a>1?[s.x0,s.x1-a]:[s.x0]){if(ax&&(x<e.bd[0]-1e-6||x+a>e.bd[1]+1e-6))continue;
    if(l.O.some(o=>o.x0<x+a-0.01&&o.x1>x+0.01&&o.y0<y+b-0.01&&o.y1>y+0.01))continue;if(!supported(l.S,x,y,a,b))continue;
    // khít bề ngang trước, rồi bằng mặt với hàng xóm, rồi kiện to
    const g=w-a,al=Math.min(Math.abs(s.y+b-hl),Math.abs(s.y+b-hr));
    C.push({e,a,b,x,y,sc:Math.min(g,60)/60+Math.min(al,60)/120-a*b/4e4+0.5*RND()})}}}
  C.sort((p,q)=>p.sc-q.sc);
  for(const c of C){const {e,a,b,x,y}=c;const N=[];
   for(let i=0;i<sky.length;i++){if(i!==m){N.push(sky[i]);continue}
    if(x>s.x0+0.01)N.push({x0:s.x0,x1:x,y:s.y});N.push({x0:x,x1:x+a,y:s.y+b});if(x+a<s.x1-0.01)N.push({x0:x+a,x1:s.x1,y:s.y})}
   const M=[];for(const t of N){const u=M[M.length-1];if(u&&Math.abs(u.y-t.y)<0.01)M[M.length-1]={x0:u.x0,x1:t.x1,y:u.y};else M.push(t)}
   e.n--;left--;put.push({k:e.k,x0:x,y0:y,a,b});if(rec(M,slack))return true;put.pop();e.n++;left++;if(nodes>cap)return false}
  // bỏ trống khúc này, nâng lên bằng hàng xóm thấp hơn (hoặc qua vật cản)
  let up=Math.min(hl,hr);for(const o of l.O)if(o.x0<s.x1-0.01&&o.x1>s.x0+0.01){const v=flip?Y1-o.y0:o.y1-Y0,u=flip?Y1-o.y1:o.y0-Y0;for(const h of [u,v])if(h>s.y+0.01&&h<up)up=h}
  const lose=(up-s.y)*w;if(up<=s.y||lose>slack+1e-6)return false;
  const M=[];sky.forEach((t,i)=>{const y=i===m?up:t.y,u=M[M.length-1];if(u&&Math.abs(u.y-y)<0.01)M[M.length-1]={x0:u.x0,x1:t.x1,y:u.y};else M.push({x0:t.x0,x1:t.x1,y})});
  return rec(M,slack-lose)};
 if(!rec([{x0,x1,y:0}],slack0))return null;
 return put.map(p=>({...p,z:l.z,c:Math.floor((minCeil(T,p.x0,p.x0+p.a,p.y0,p.y0+p.b)-U.clr)*10)/10}))}
/** xếp đủ kiện lên mặt phẳng lớn nhất; không đủ thì thử bỏ bớt từng kiện nhỏ, miễn vẫn hơn cách đang có (volMin) */
function planeExact(U,B,ks,volMin,over){
 let l=null,ar=0;for(const z of new Set(B.filter(b=>!b.ns).map(b=>b.top))){const v=mkLevel(U,B,z);if(!v)continue;let a=0;for(const s of v.S)a+=(s.x1-s.x0)*(s.y1-s.y0);if(a>ar){ar=a;l=v}}
 if(!l)return null;let all=ks.flatMap(k=>Array(k.list.length).fill(k)).filter(k=>band(U.T,l.z+k.rep.H+U.clr));if(!all.length||all.length>18)return null;
 const vol=a=>a.reduce((s,k)=>s+k.rep.L*k.rep.W*k.rep.H,0);all.sort((a,b)=>a.rep.L*a.rep.W*a.rep.H-b.rep.L*b.rep.W*b.rep.H);
 const okKg=a=>U.kg+a.reduce((s,k)=>s+k.rep.kg,0)<=U.max+1e-6&&(CAPOFF||over||U.tall+a.filter(k=>isTall(k.rep)).length<=U.tcap);
 const S=[all];for(let i=0;i<all.length;i++)if(!i||all[i]!==all[i-1])S.push(all.filter((_,j)=>j!==i));
 let tries=0;for(const s of S.sort((a,b)=>vol(b)-vol(a))){const v=vol(s);if(v<=volMin+1)break;if(!s.length||!okKg(s))continue;
  if(++tries>5)break;
  for(const f of RND()<.5?[false,true]:[true,false]){const r=planeSolve(U,l,s,1500,f);if(r)return {put:r,vol:v}}}
 return null}
let STD=null;
function stdPlane(U,sp){const B=boxesOf(U),k={rep:{...sp,kg:0,H:sp.H},list:Array(12)};let best=[];
 for(const sm of [0,1,2]){const r=planeRun({...U,max:1e12,tcap:1e9},B,[k],[k],sm,true);if(r.put.length>best.length)best=r.put}return best}
/** đặt kiện dư lên tầng trên: thử nhiều thứ tự và cách chấm điểm, giữ cách được nhiều thể tích nhất */
function planeFill(U,kinds,over){
 const ks=kinds.filter(k=>k.list.length);if(!ks.length||!U.pos.length)return;
 const B=boxesOf(U);let minH=1e9,all=0;for(const k of ks){minH=Math.min(minH,k.rep.H);all+=k.list.length*k.rep.L*k.rep.W*k.rep.H}
 if(!B.some(b=>!b.ns&&b.top+minH<=U.T.top-U.clr+1e-6))return;
 const by=f=>[...ks].sort((a,b)=>f(b.rep)-f(a.rep)),V=by(p=>p.L*p.W*p.H),H=by(p=>p.H*1e6+p.L*p.W),A=by(p=>p.L*p.W*1e3+p.H);
 // bằng nhau về thể tích: cách nào còn chừa được nhiều chỗ kiện chuẩn hơn
 const room=r=>r.room??(r.room=STD&&HEAVY?stdPlane({...U,kg:0,decks:[...U.decks,...r.put.map(p=>({x0:p.x0,y0:p.y0,a:p.a,b:p.b,z:p.z,slots:[[p.k.rep]]}))]},STD).length:0);
 let best=null;const go=(o,s)=>{const r=planeRun(U,B,kinds,o,s,over);if(!r.put.length&&best)return false;if(!best||r.vol>best.vol+1||(Math.abs(r.vol-best.vol)<=1&&r.vol>=all-1&&room(r)>room(best)))best=r;return best.vol>=all-1};
 let done=false;for(const o of HEAVY?[V,H,A]:[V,H]){for(const s of HEAVY?[0,1,2,3]:[0,3])if(go(o,s))done=true;if(done||!best.put.length||ks.length===1)break}
 // còn sót và đang ở lượt tìm kỹ: thử ngẫu nhiên thứ tự kiện và trọng số
 if(best.put.length&&HEAVY)for(let t=0;t<(done?6:16);t++){
  const w=new Map(ks.map(k=>[k,k.rep.L*k.rep.W*k.rep.H*(0.4+RND())]));
  if(go([...ks].sort((a,b)=>w.get(b)-w.get(a)),[RND(),RND(),RND(),RND(),RND()-0.5])&&!done)break}
 if(HEAVY&&best.vol<all-1){const x=planeExact(U,B,ks,best.vol,over);if(x)best=x}
 for(const {k,x0,y0,a,b,z,c} of best.put){const q=k.list.pop();U.kg+=q.kg;if(isTall(q))U.tall++;
  U.decks.push({j:0,y0,b,a,z,c,x0,slots:[[q]],free:1});
  for(const o of U.pos)if(o.x0<x0+a-0.5&&o.x1>x0+0.5&&o.y0<y0+b-0.5&&o.y1>y0+0.5){if(stackH(o)>=z-1.6)o.deck=1;o.hmax=Math.min(o.hmax,Math.max(z,stackH(o)))}}}
/** tầng xoay theo dãy (cách cũ) và tầng trên tự do: lấy cách xếp được nhiều hơn */
function upperFill(Us,ix,kinds,over){
 if(LEG){deckFill(Us[ix],kinds,over);return}
 const left=()=>{let v=0;for(const k of kinds)for(const p of k.list)v+=p.L*p.W*p.H;return v};
 const keep=kinds.map(k=>[...k.list]),v0=left(),A=cloneU(Us[ix]);
 planeFill(A,kinds,over);const la=kinds.map(k=>k.list),va=left();
 kinds.forEach((k,i)=>{k.list=[...keep[i]]});
 const C=cloneU(Us[ix]);deckFill(C,kinds,over);if(left()<v0)planeFill(C,kinds,over);const vb=left();
 if(vb<=va+1){Us[ix]=C}else{Us[ix]=A;kinds.forEach((k,i)=>{k.list=la[i]})}}
function packInto(Us,pieces,mode,over,free){
 const asc=mode===1||mode===3;
 const un=[];
 const km=new Map();for(const p of pieces){p.kind=LEG?p.row:p.k1;if(!km.has(p.kind))km.set(p.kind,{rep:p,list:[]});km.get(p.kind).list.push(p)}
 const kinds=[...km.values()].sort((a,b)=>b.rep.H-a.rep.H||b.list.length-a.list.length);
 const deep=kinds.length<=14;const any=()=>kinds.some(k=>k.list.length);
 const run=()=>{for(const U of Us){if(!any())return;
  // chồng thêm lên các chồng đã có trước, rồi mới mở chồng mới trên sàn trống
  const P=U.pos.filter(q=>q.stack.length).sort((A,B)=>{const fa=A.hmax-stackH(A),fb=B.hmax-stackH(B);return asc?fa-fb:fb-fa});
  for(const q of P)fillPos(U,q,kinds,deep);
  while(any()&&newColumn(U,kinds,deep,mode|0));}};
 // free: bỏ ưu tiên '≤3 kiện cao' ngay từ đầu (kiện cao lót sàn trước, kiện thấp lên trên)
 if(free){CAPOFF=true;try{run()}finally{CAPOFF=false}}else run();
 if(over&&any()){CAPOFF=true;try{run()}finally{CAPOFF=false}}
 if(any())for(let i=0;i<Us.length;i++){if(!any())break;upperFill(Us,i,kinds,over)}
 for(const k of kinds)un.push(...k.list);
 return un}
/** phần mặt phẳng còn hở quanh các kiện tầng trên: thành chỗ cho carton (gắn vào chồng nằm dưới) */
function deckRooms(U){if(!U.decks.length)return;for(const p of U.pos)delete p.floor;
 const B=boxesOf(U),own=U.pos.filter(p=>p.deck&&p.stack.length);if(!own.length)return;
 for(const s of B){if(s.ns)continue;if(s.p&&!s.p.deck)continue;
  let F=[{x0:Math.max(0,s.x0),x1:Math.min(X,s.x1),y0:Math.max(0,s.y0),y1:Math.min(U.Y,s.y1)}];for(const o of B)if(o!==s&&o.top>s.top+0.01)F=cutRects(F,o);
  for(let it=0;it<6&&F.length;it++){const f=F.reduce((m,g)=>(g.x1-g.x0)*(g.y1-g.y0)>(m.x1-m.x0)*(m.y1-m.y0)?g:m),w=f.x1-f.x0,d=f.y1-f.y0;if(w<5||d<5)break;F=cutRects(F,f);
   const h=minCeil(U.T,f.x0,f.x1,f.y0,f.y1)-U.clr-s.top;if(h<5)continue;
   const ov=q=>Math.max(0,Math.min(q.x1,f.x1)-Math.max(q.x0,f.x0))*Math.max(0,Math.min(q.y1,f.y1)-Math.max(q.y0,f.y0));
   const p=s.p||own.reduce((m,q)=>ov(q)>ov(m)?q:m);(p.floor||(p.floor=[])).push({x:f.x0-(p.x0+p.a/2),y:f.y0-(p.y0+p.b/2),w,d,z:s.top,h,side:1})}}}
/** sau khi xếp pallet: sàn còn trống thành các ô trống (cho carton, kiện chuẩn, hình vẽ), đánh số dãy/vị trí */
function finalize(U){
 U.pos=U.pos.filter(occupied);
 let F=freeRects(U);for(const d of U.decks)F=cutRects(F,{x0:d.x0,x1:d.x0+d.a*d.slots.length,y0:d.y0,y1:d.y0+d.b});
 for(let it=0;it<12&&F.length;it++){
  const f=F.reduce((m,g)=>(g.x1-g.x0)*(g.y1-g.y0)>(m.x1-m.x0)*(m.y1-m.y0)?g:m);
  if(f.x1-f.x0<20||f.y1-f.y0<20)break;
  const t=mkPos(U,f.x0,f.y0,f.x1-f.x0,f.y1-f.y0);if(t.hmax>5)U.pos.push(t);F=cutRects(F,f)}
 deckRooms(U);
 const rows=stackRows(U.pos);
 rows.forEach((r,j)=>r.cols.sort((a,b)=>a.x0-b.x0).forEach((p,i)=>{p.j=j;p.i=i}));
 U.rows=rows.map(r=>({y0:r.y0,y1:r.y1}));
 for(const d of U.decks){let bj=0,bo=-1;U.rows.forEach((r,j)=>{const o=Math.min(r.y1,d.y0+d.b)-Math.max(r.y0,d.y0);if(o>bo){bo=o;bj=j}});d.j=bj}}
function bestPack(Us,pieces,over){
 let best=null;
 for(const m of over&&FREE?[0,1,2,3,4,5,6,7]:[0,1,2,3]){if(best&&!best.un.length&&m>3)break;const mode=m&3,C=Us.map(cloneU);const un=packInto(C,pieces,mode,over,m>3);
  // ít thể tích bị bỏ lại nhất, rồi ít kiện, rồi chiếm ít sàn nhất (để dành sàn cho lô sau)
  const uv=un.reduce((s,p)=>s+p.L*p.W*p.H,0),used=C.reduce((s,U)=>s+U.pos.reduce((a,p)=>a+(p.stack.length?p.a*p.b:0),0),0);
  if(!best||uv<best.uv-1||(Math.abs(uv-best.uv)<=1&&(un.length<best.un.length||(un.length===best.un.length&&used<best.used))))best={Us:C,un,used,uv}}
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
  const ua=q.rot!==undefined?(q.rot?q.W:q.L):(q.L<=A0+2&&q.W<=B0+2?q.L:q.W),ub=ua===q.L?q.W:q.L;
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
  const ua=q.rot!==undefined?(q.rot?q.W:q.L):(q.L<=A0+2&&q.W<=B0+2?q.L:q.W),ub=ua===q.L?q.W:q.L,low=pos.stack[k-1];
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
const roomOK=(pos,g)=>(!pos.deck||!!pos.floor)&&pos.stack.length>0&&!pos.cart.length&&!g.volOnly&&!g.fluid;
function rooms(pos){
 if(pos.rooms)return pos.rooms;if(pos.deck)return pos.rooms=(pos.floor||[]).map(f=>({...f}));const out=[];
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
 if(pos.deck)return 0;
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
 for(const U of Us){U.std=0;for(const q of U.pos){q.std=0;q.stdL=0;q.stdPer=0;if(q.cart.length||q.deck||q.shx)continue;
  if(q.stack.length){const t=q.stack[q.stack.length-1];if(t.ns||!fitsOn(sp,t))continue;q.std=Math.floor((q.hmax-stackH(q))/H+1e-9);q.stdL=q.std;q.stdPer=1}
  else{const per=cartPer(q.x1-q.x0,q.y1-q.y0,L,W),lay=Math.floor((q.hmax-(opt.stdSk??8))/H+1e-9);if(per<1||lay<1)continue;q.stdPer=per;q.stdL=lay;q.std=per*lay}
  U.std+=q.std}
  // có tầng trên: đếm lại trên cả mặt phẳng (chỗ trống bắc qua nhiều chồng), lấy cách được nhiều hơn
  U.stdBox=[];if(U.decks.length){const r=stdPlane(U,sp);let a=0;for(const q of U.pos)if(q.stack.length)a+=q.std;
   if(r.length>a){for(const q of U.pos)if(q.stack.length){q.std=0;q.stdL=0}U.stdBox=r.map(({x0,y0,a,b,z})=>({x0,y0,a,b,z}));U.std+=r.length-a}}
  tot+=U.std}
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
   for(let k=0;k<pcs;k++)pal.push({id:id++,row:ri,hb,mb,L,W,H,kg,sk,ns:!!r.ns,kind:ri,grp:'HB:'+hb});}
  else{if(!dims&&!(v>0)){bad.push({row:ri,hb,n:pcs,why:cbmOnly?'Carton theo CBM nhưng chưa nhập Vol':'Thiếu cả kích thước và Vol'});return}
   ctn.push({row:ri,hb,mb,n:pcs,L,W,H,kg,v,sk,volOnly:!dims,fluid})}});
 const keep=new Set();input.rows.forEach((r,ri)=>{if(!r.split&&(+r.pcs>0||(r.type==='cbm'&&+r.vol>0)))keep.add((r.hb||'').trim()||('Dòng '+(ri+1)))});
 for(const x of pal)x.keep=keep.has(x.hb);for(const x of ctn)x.keep=keep.has(x.hb);
 return {pal,ctn,bad,keep}}
function plan(input){
 const t0=Date.now();const opt=input.opt;MC.clear();
 const {pal,ctn,bad}=prepare(input);
 {const m=new Map();for(const p of pal){const k=Math.max(p.L,p.W)+'x'+Math.min(p.L,p.W);if(!m.has(k))m.set(k,{L:p.L,W:p.W,H:p.H,sk:p.sk||0,n:0});m.get(k).n++}
  REF=[...m.values()].sort((a,b)=>b.n*b.L*b.W-a.n*a.L*a.W).flatMap(r=>Array(Math.min(r.n,6)).fill(r)).slice(0,12)}
 // không còn lưới ô: mỗi chồng đặt theo đúng đế kiện vào chỗ sàn trống (slot giữ lại cho tương thích)
 let slot=[120,100];const slots=[slot];
 const defs=[];let n=0;for(const u of input.ulds){const q=Math.max(0,Math.round(+u.qty||0));for(let k=0;k<q;k++)defs.push({id:n++,type:u.type,max:+u.max||CT[u.type].kg,lbl:CT[u.type].name+' '+(k+1)})}
 const cvol={};const vt={};for(const d of defs){vt[d.type]=vt[d.type]??contourVol(CT[d.type],opt.clr);cvol[d.id]=vt[d.type]}
 const isW2=t=>t==='W2'||t==='W2S';const hasW2=defs.some(d=>isW2(d.type));
 // ưu tiên W2: pallet cao >=120 (không chồng đôi được) và kiện "Không chồng" (Đạt 2026-12-13), nếu vừa chiều cao W2
 for(const p of pal)p.w2=hasW2&&(p.H>=120||!!p.ns)&&p.H+(p.sk||0)<=163-(opt.clr||0)+1e-9;
 // kiện giống hệt nhau (dim, giá, NST, kg) ở các HB/dòng khác nhau là cùng một loại: thuật toán nhìn thấy đủ số lượng
 for(const p of pal)p.k1=[Math.max(p.L,p.W),Math.min(p.L,p.W),p.H,p.sk||0,p.ns?1:0,r1(p.kg),p.w2?1:0].join('|');
 const gm=new Map();for(const p of pal){if(!gm.has(p.grp))gm.set(p.grp,{key:p.grp,keep:p.keep,pieces:[],vol:0,first:p.row});const g=gm.get(p.grp);g.pieces.push(p);g.vol+=p.L*p.W*p.H}
 const groups=[...gm.values()];
 // lô "Không tách" không vừa một mâm trống nào trong số mâm đã chọn: buộc phải tách
 {const types=[...new Set(defs.map(d=>d.type))];CAPOFF=true;try{for(const g of groups){if(!g.keep||g.pieces.length<2)continue;
   g.must=!types.some(t=>{const U=mkULD({id:-1,type:t,max:1e12},slot,opt.clr);return !bestPack([U],g.pieces,true).un.length})}}finally{CAPOFF=false}}
 const cgs=ctn.map(c=>({...c})).sort((a,b)=>b.n*b.v-a.n*a.v);
 const R=rng(7);RND=rng(11);FREE=HEAVY=LEG=false;STD=opt.std?{L:opt.std[0],W:opt.std[1],H:opt.std[2],kg:0}:null;JIT=null;
 // kiện to/cao trước: lô có kiện lớn nhất xếp trước, kiện nhỏ lấp sau (Đạt: ưu tiên hết pallet cao, phần thừa là kiện nhỏ)
 const big=g=>Math.max(...g.pieces.map(p=>p.L*p.W*p.H));
 const gOrders=[[...groups].sort((a,b)=>big(b)-big(a)||b.vol-a.vol),groups,[...groups].sort((a,b)=>b.vol-a.vol)];
 const uOrders=[defs,[...defs].sort((a,b)=>CT[b.type].top-CT[a.type].top),[...defs].sort((a,b)=>CT[a.type].top-CT[b.type].top)];
 let best=null,it=0,kL=0,kF=0;const budget=opt.budget||1200;
 // phương án khác: giữ các cách xếp khác nhau (khác kiện thừa, hoặc khác cách chồng)
 const alts=new Map();
 const keepAlt=res=>{const k=altKey(res);const o=alts.get(k);if(o&&o.score<=res.score)return;alts.set(k,res);
  if(alts.size>40){const w=[...alts].sort((a,b)=>b[1].score-a[1].score)[0];alts.delete(w[0])}};
 while(true){
  // mỗi thứ tự lô chạy hai kiểu: LEG (chỉ tầng xoay theo dãy, nhanh) và tầng trên tự do; giữ kiểu tốt hơn
  // (sau 9 thứ tự đầu: 5 lượt LEG xen 1 lượt tầng trên tự do, vì LEG nhanh hơn nhiều)
  const si=0;LEG=it<18?!(it&1):it%6!==0;const k=LEG?kL++:kF++,Q=LEG?R:RND;
  const go=k<gOrders.length*uOrders.length?gOrders[k%gOrders.length]:shuffle(groups,Q);
  const uo=k<gOrders.length*uOrders.length?uOrders[Math.floor(k/gOrders.length)]:(Q()<.5?uOrders[Math.floor(Q()*3)]:shuffle(defs,Q));
  JIT=!LEG&&k>=gOrders.length&&k%2?RND:null;FREE=groups.length<=1||k%3===1;
  let res;try{res=runOnce(uo,go,cgs,opt,slots[si],cvol)}finally{JIT=null;LEG=false}res.slot=slots[si];it++;
  if(!best||res.score<best.score)best=res;
  keepAlt(res);
  // opt.iters: số lượt cố định (bài kiểm tra chạy như nhau trên mọi máy); không có thì theo thời gian
  if((opt.iters?it>=opt.iters:Date.now()-t0>budget*(best.unP.length||best.unC.length||best.brk.length?0.6:0.25))||(!groups.length&&it>2*slots.length)||(groups.length<=1&&it>=12*slots.length))break}
 best=refine(best,[...alts.values()],cgs,opt,cvol,t0+budget,keepAlt);
 const fin=r=>{r.Us.sort((a,b)=>a.id-b.id);
  r.defs=defs;r.slot=r.slot||slot;r.bad=bad;r.iters=it;r.ms=Date.now()-t0;r.cvol=cvol;r.palTotal=pal.length;r.ctnTotal=ctn.reduce((s,c)=>s+(c.fluid?1:c.n),0);r.fluidN=ctn.filter(c=>c.fluid).length;
  delete r.pre;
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
 // chỗ trên đầu chồng và trên tầng xoay (sàn trống xét riêng bằng freeRects)
 const freeTop=need=>{let b=null;const put=(f,U,q)=>{if(!b||f>b.f)b={f:Math.round(f*10)/10,U,q}};
  for(const U of Us){for(const q of U.pos){if(q.cart.length||q.deck||!q.stack.length)continue;const t=q.stack[q.stack.length-1];if(t.ns)continue;put(q.hmax-stackH(q),U,q)}
   for(const d of U.decks||[])d.slots.forEach((s,k)=>{if(s[s.length-1].ns)return;put(d.c-s.reduce((a,x)=>a+x.H,d.z),U,{j:d.j,i:k})})}
  return b};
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
    // sàn còn trống thật (không phải ô lưới): chỗ lớn nhất, và chỗ đủ cao lớn nhất
    const fl=[];for(const U of Us)for(const g of freeRects(U)){const w=r1(g.x1-g.x0),d=r1(g.y1-g.y0);if(w<5||d<5)continue;
     fl.push({U,w,d,h:Math.floor((minCeil(U.T,g.x0,g.x1,g.y0,g.y1)-U.clr)*10)/10})}
    const baseOK=g=>(p.L<=g.w+1e-6&&p.W<=g.d+1e-6)||(p.W<=g.w+1e-6&&p.L<=g.d+1e-6);
    const tall=fl.filter(g=>g.h+1e-6>=need).sort((x,y)=>y.w*y.d-x.w*x.d),wide=fl.filter(baseOK).sort((x,y)=>y.h-x.h);
    let why=' Không còn chỗ sàn trống nào, mặt trên các chồng cũng không đặt thêm được.';
    const topTxt=f?(f.f+1e-6<need?` Trên đầu các chồng (kể cả tầng xoay) chỗ cao nhất chỉ còn ${f.f} cm (${nm(f.U)} vị trí ${f.q.j+1}-${f.q.i+1}).`:` Trên đầu các chồng (kể cả tầng xoay) không còn mặt nào đỡ được đế ${p.L}×${p.W}.`):` Trên đầu các chồng (kể cả tầng xoay) cũng hết chỗ.`;
    if(tall.length){const g=tall[0];why=` Sàn còn trống đủ cao lớn nhất chỉ ${g.w}×${g.d} cm (${nm(g.U)}, trần ${g.h}), không đủ đế ${p.L}×${p.W}.`+topTxt}
    else if(wide.length){const g=wide[0];why=` Chỗ sàn đủ đế ${p.L}×${p.W} (${nm(g.U)}, ${g.w}×${g.d}) thì trần chỉ ${g.h} cm, kiện cần ${r1(need)} cm${p.sk?` gồm giá ${p.sk}`:''}.`+topTxt}
    else if(f&&f.f+1e-6<need)why=` Trên đầu các chồng, chỗ cao nhất chỉ còn ${f.f} cm (${nm(f.U)} vị trí ${f.q.j+1}-${f.q.i+1}), kiện cần ${r1(need)} cm${p.sk?` gồm giá ${p.sk}`:''}; sàn không còn chỗ đủ đế.`;
    else if(f)why=` Sàn không còn chỗ đủ đế ${p.L}×${p.W}; trên đầu các chồng (cao nhất ${f.f} cm) mặt trên không đỡ được đế này hoặc kiện bên dưới không cho chồng.`;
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
  // lô Không tách toàn kiện hợp W2 lên trước (phần còn lại sau lượt W2 thì giữ thứ tự: kiện to trước)
  const w2all=g=>!done.has(g.key)&&g.keep&&nW2(g)===g.pieces.length;
  rest=[...rest.filter(w2all),...rest.filter(g=>!w2all(g))]}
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
 // NST chỉ cần không có gì đè lên, vẫn được nằm trên chồng khác (Đạt 2026-12-17). Các lô xếp lần lượt nên lô trước
 // có thể đã tự chồng kín, kiện NST lô sau phải nằm sàn hoặc bị thừa: xếp lại cả mâm cùng kiện thừa, chỉ nhận khi xếp thêm được.
 if(unP.length)for(let ix=0;ix<Us.length;ix++){const U=Us[ix];if(U.decks.length)continue;
  const own=U.pos.flatMap(q=>q.stack);if(!own.length)continue;
  const add=unP.filter(p=>!p.keep||U.groups.has(p.grp)||!Us.some(V=>V!==U&&V.groups.has(p.grp)));
  if(!add.length||(!own.some(p=>p.ns)&&!add.some(p=>p.ns)))continue;
  const E={...cloneU(U),pos:[],decks:[],kg:0,tall:0};const r=bestPack([E],[...own,...add]);
  const un=new Set(r.un.map(p=>p.id));if(own.some(p=>un.has(p.id)))continue;
  const got=add.filter(p=>!un.has(p.id));if(!got.length)continue;
  const N=r.Us[0];for(const p of got)N.groups.add(p.grp);Us[ix]=N;
  const gi=new Set(got.map(p=>p.id));const rest=unP.filter(p=>!gi.has(p.id));unP.length=0;unP.push(...rest)}
 const pre={Us:Us.map(cloneU),unP:[...unP]};
 const res=finish(Us,unP,cgs,opt,cvol);res.pre=pre;return res}
// ---- tinh chỉnh ----
// Các lô xếp lần lượt nên lô trước có thể đã chiếm chỗ theo cách lô sau không xếp được (nhất là khi tách nhỏ thành nhiều HB).
// Từ các phương án tốt nhất: bốc 1 hoặc 2 mâm ra, xếp lại từ đầu CÙNG kiện còn thừa theo thứ tự khác, chỉ giữ khi điểm tốt hơn.
// Vì vậy kết quả không bao giờ kém phương án ban đầu.
function refine(best,pool,cgs,opt,cvol,tEnd,keepAlt){
 if(!best.pre||!best.pre.Us.some(U=>U.pos.length))return best;
 const P=[best,...pool.filter(x=>x!==best&&x.pre).sort((a,b)=>a.score-b.score).slice(0,2)];while(P.length<3)P.push(best);
 const own=U=>[...U.pos.flatMap(q=>q.stack),...U.decks.flatMap(d=>d.slots.flat())];
 // số lô Không tách bị xé (ở nhiều mâm, hoặc xếp dở): không được tăng
 const broken=(Us,un)=>{const m=new Map();const a=(p,i)=>{if(!p.keep)return;if(!m.has(p.grp))m.set(p.grp,new Set());m.get(p.grp).add(i)};
  Us.forEach((U,i)=>own(U).forEach(p=>a(p,i)));un.forEach(p=>a(p,-1));let n=0;for(const v of m.values())n+=v.size-1;return n};
 const pv=un=>un.reduce((s,p)=>s+p.L*p.W*p.H/1e6*2e6+3e5,0);
 let it=0,quiet=0,walk=0;const t1=Date.now(),tq=opt.iters?0:Math.min(1200,(tEnd-t1)/2);const more=()=>opt.iters?it<opt.iters*8:Date.now()<tEnd;
 HEAVY=true;try{while(more()){it++;
  const full=!best.unP.length&&!best.unC.length;
  if(full&&quiet>=(best.pre.Us.length>4?12:150)&&Date.now()-t1>=tq)break;
  const w=RND(),pi=w<.45?0:w<.6?1:2,cur=P[pi],{Us,unP}=cur.pre;
  const act=Us.map((U,i)=>i).filter(i=>Us[i].pos.length);if(!act.length)break;
  const ix=[act[Math.floor(RND()*act.length)]];
  if(act.length>1&&RND()<.35){const j=act[Math.floor(RND()*act.length)];if(j!==ix[0])ix.push(j)}
  const mine=ix.flatMap(i=>own(Us[i])),other=new Set();Us.forEach((U,i)=>{if(!ix.includes(i))for(const g of U.groups)other.add(g)});
  const ok=p=>!p.keep||!other.has(p.grp),add=unP.filter(ok),rest=unP.filter(p=>!ok(p));
  const E=ix.map(i=>({...cloneU(Us[i]),pos:[],decks:[],kg:0,tall:0,groups:new Set()}));
  JIT=RND()<.8?RND:null;let un;const f=RND()<.6;
  try{
   // 40%: giữ nguyên các chồng dưới, chỉ dỡ tầng trên ra xếp lại cùng kiện thừa; còn lại: xếp lại từ sàn
   if(ix.length===1&&RND()<.4&&add.length+Us[ix[0]].decks.length>0){const U=Us[ix[0]],e=E[0];const up=U.decks.flatMap(d=>d.slots.flat());
    e.pos=U.pos.map(p=>{const {rooms:_r,floor:_f,...q}=p;return {...q,stack:[...p.stack],cart:[],side:[],deck:0,hmax:Math.floor((minCeil(U.T,p.x0,p.x1,p.y0,p.y1)-U.clr)*10)/10}}).filter(p=>p.stack.length);
    const low=e.pos.flatMap(q=>q.stack);
    // đôi khi dỡ luôn kiện trên cùng của các chồng (≥2 tầng) để ghép mặt phẳng rộng hơn
    if(RND()<.4)for(const q of e.pos)if(q.stack.length>1&&RND()<.7){const t=q.stack[q.stack.length-1];q.stack=q.stack.slice(0,-1);low.splice(low.indexOf(t),1);up.push(t)}
    e.kg=low.reduce((s,p)=>s+p.kg,0);e.tall=nTall(low);
    const km=new Map();for(const p of [...up,...add]){p.kind=p.k1;if(!km.has(p.kind))km.set(p.kind,{rep:p,list:[]});km.get(p.kind).list.push(p)}
    const kinds=[...km.values()];upperFill(E,0,kinds,true);un=kinds.flatMap(k=>k.list)}
   else un=packInto(E,[...mine,...add],Math.floor(RND()*4),true,f)}finally{JIT=null}
  quiet++;
  const un2=[...rest,...un],d=pv(un2)-pv(unP);
  // còn carton thừa thì cách xếp ngang pallet vẫn đáng thử (có thể hở chỗ cho carton)
  // P[2] là bản đi dạo: nhận cả bước hơi kém để thoát chỗ kẹt, lâu không khá hơn thì quay về bản tốt nhất
  const slackV=pi===2?4e6*RND()*RND():0;if(pi===2&&++walk>60){walk=0;P[2]=best;continue}
  if(d>1+slackV&&!(cur.unC.length&&d<=6e5))continue;
  const N=Us.map(cloneU);ix.forEach((i,k)=>{for(const p of own(E[k]))E[k].groups.add(p.grp);N[i]=E[k]});
  if(broken(N,un2)>broken(Us,unP))continue;
  const pre={Us:N.map(cloneU),unP:[...un2]},res=finish(N,un2,cgs,opt,cvol);res.pre=pre;res.slot=cur.slot;
  if(res.score<cur.score+slackV+(pi===2?2000:-1e-6)){P[pi]=res;keepAlt(res);
   if(res.score<best.score-1e-6){best=res;quiet=0;walk=0;P[0]=res;if(pi===1)P[1]=cur}}
 }}finally{HEAVY=false;JIT=null}
 return best}
/** từ cách xếp pallet: đặt kiện nhỏ vào cạnh, carton, đếm chỗ trống và chấm điểm */
function finish(Us,unP,cgs,opt,cvol){const isW2=U=>U.type==='W2'||U.type==='W2S';
 if(unP.length){const left=sidePallets(Us,unP);unP.length=0;unP.push(...left)}
 for(const U of Us)finalize(U);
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
