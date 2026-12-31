// kiểm tra va chạm 3D trên toàn mâm (tọa độ thật), trong contour, trong sàn
export function check(U,E){/* va chạm 3D toàn mâm */
 const X=318,Y=U.Y,errs=[],B=[];
 const upX=(t,A,Bb)=>t.rot!==undefined?(t.rot?t.W:t.L):(t.L<=A+2&&t.W<=Bb+2?t.L:t.W);
 for(const q of U.pos){const A=q.a||(q.x1-q.x0),Bb=q.b||(q.y1-q.y0),cx=q.x0+A/2,cy=q.y0+Bb/2;let z=q.stack[0]?.sk||0;
  const nm=`${q.j+1}-${q.i+1}`;
  q.stack.forEach((t,k)=>{let w=A,d=Bb;if(k){w=upX(t,A,Bb);d=w===t.L?t.W:t.L}B.push({n:nm+' S'+t.hb,x:cx+(t.sx||0),y:cy+(t.sy||0),w,d,z0:z,z1:z+t.H});z+=t.H});
  for(const c of q.side||[]){let cl=c.L,cw=c.W,na=Math.floor(c.w/cl+1e-9),nb=Math.floor(c.d/cw+1e-9);if(Math.floor(c.w/c.W+1e-9)*Math.floor(c.d/c.L+1e-9)>na*nb){cl=c.W;cw=c.L;na=Math.floor(c.w/cl+1e-9);nb=Math.floor(c.d/cw+1e-9)}
   const per=Math.max(1,na*nb),lay=Math.ceil(c.n/per);B.push({n:nm+(c.pal?' P':' R')+c.hb,x:cx+c.dx,y:cy+c.dy,w:Math.min(c.w,Math.max(1,na)*cl),d:Math.min(c.d,Math.max(1,nb)*cw),z0:c.z,z1:c.z+lay*c.H})}
  for(const c of q.cart){z+=(c.off||0)+(c.sk||0);const FA=c.fw??A,FB=c.fd??Bb;let w=FA,d=FB,h=c.h;if(!c.volOnly){let cl=c.L,cw=c.W,na=Math.floor(FA/cl),nb=Math.floor(FB/cw);if(Math.floor(FA/c.W)*Math.floor(FB/c.L)>na*nb){cl=c.W;cw=c.L;na=Math.floor(FA/cl);nb=Math.floor(FB/cw)}w=Math.max(1,na)*cl;d=Math.max(1,nb)*cw;h=Math.ceil(c.n/Math.max(1,na*nb))*c.H}
   B.push({n:nm+' C'+c.hb,x:cx+(c.fx||0),y:cy+(c.fy||0),w,d,z0:z,z1:z+h});z+=h}}
 for(const dk of U.decks||[])dk.slots.forEach((t,k)=>{let z=dk.z;for(const q of t){B.push({n:'D'+q.hb,x:dk.x0+k*dk.a+dk.a/2,y:dk.y0+dk.b/2,w:dk.a,d:dk.b,z0:z,z1:z+q.H});z+=q.H}});
 for(const b of B){const x0=b.x-b.w/2,x1=b.x+b.w/2,y0=b.y-b.d/2,y1=b.y+b.d/2;
  if(x0<-1||x1>X+1||y0<-1||y1>Y+1)errs.push(`${b.n} ra ngoài sàn`);
  const c=E.minCeil(U.T,Math.max(0,x0),Math.min(X,x1),Math.max(0,y0),Math.min(Y,y1))-(U.clr||0);if(b.z1>c+0.6)errs.push(`${b.n} chạm trần ${b.z1.toFixed(1)}>${c}`)}
 for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const a=B[i],b=B[j];const ox=Math.min(a.x+a.w/2,b.x+b.w/2)-Math.max(a.x-a.w/2,b.x-b.w/2),oy=Math.min(a.y+a.d/2,b.y+b.d/2)-Math.max(a.y-a.d/2,b.y-b.d/2),oz=Math.min(a.z1,b.z1)-Math.max(a.z0,b.z0);if(ox>0.5&&oy>0.5&&oz>0.5)errs.push(`đè ${a.n}/${b.n} ${ox.toFixed(1)}x${oy.toFixed(1)}x${oz.toFixed(1)} [${a.w}x${a.d}@${a.x},${a.y}|${b.w}x${b.d}@${b.x},${b.y}]`)}
 // tầng trên: mỗi kiện phải có hàng đỡ bên dưới (≥70% đáy, khe hẹp giữa hai chồng bắc qua được) và không đè lên kiện NST
 const tops=B.filter(b=>!b.n.includes(' R')&&!b.n.includes(' C'));
 for(const dk of U.decks||[])dk.slots.forEach((t,k)=>{const x0=dk.x0+k*dk.a,x1=x0+dk.a,y0=dk.y0,y1=y0+dk.b;let s=0;
  for(const b of tops)if(Math.abs(b.z1-dk.z)<=1.51)s+=Math.max(0,Math.min(x1,b.x+b.w/2)-Math.max(x0,b.x-b.w/2))*Math.max(0,Math.min(y1,b.y+b.d/2)-Math.max(y0,b.y-b.d/2));
  if(s<0.7*dk.a*dk.b)errs.push(`D${t[0].hb} thiếu mặt đỡ ${Math.round(s/dk.a/dk.b*100)}%`);
  for(const q of U.pos){const n=q.stack[q.stack.length-1];if(n&&n.ns&&q.x0<x1-0.5&&q.x1>x0+0.5&&q.y0<y1-0.5&&q.y1>y0+0.5&&Math.abs(q.stack.reduce((a,z)=>a+z.H,q.stack[0].sk||0)-dk.z)<1.6)errs.push(`D${t[0].hb} đè lên NST ${n.hb}`)}});
 return errs}
