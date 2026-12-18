// Operador a pé: caminhada, corrida, pulo, colisão e animação
import {clamp,lerp,approach,trs,tp} from '../motor/math.js';
import {dentro} from '../fisica/corpo.js';
export class Pedestre{
 constructor([x,y,z,ry]){this.pos=[x,y,z];this.ry=ry||0;this.v=[0,0,0];this.fase=0;this.k=0;this.chao=true;this.olho=1.6;}
 get frente(){return[Math.sin(this.ry),0,Math.cos(this.ry)];}
 passo(dt,W,x,y,corre,pula,cam,fp){const ag=W.agua(this.pos[0],this.pos[2]),nada=ag!==null&&ag-this.pos[1]>.7;const l=Math.hypot(x,y),f=l>1?1/l:1,vm=(corre?4.8:2.1)*(nada?.5:1),s=Math.sin(cam),c=Math.cos(cam),tx=(s*y-c*x)*f*vm,tz=(c*y+s*x)*f*vm,ac=dt*(this.chao?16:4);this.v[0]=approach(this.v[0],tx,ac);this.v[2]=approach(this.v[2],tz,ac);
  if(fp||l>.05){let d=(fp?cam:Math.atan2(tx,tz))-this.ry;d-=Math.round(d/6.28318)*6.28318;this.ry+=d*(1-Math.exp(-dt*(fp?30:11)));}
  if(pula&&this.chao){this.v[1]=4.6;this.chao=false;}this.v[1]-=12*dt;
  const vh=Math.hypot(this.v[0],this.v[2]),P=this.pos;let nx=P[0]+this.v[0]*dt,nz=P[2]+this.v[2]*dt;
  // barranco íngreme demais para subir andando
  if(vh>.05&&this.chao){const e=.35,h=W.superficie(P[0]+this.v[0]/vh*e,P[2]+this.v[2]/vh*e,P[1]+.4,this).h;if(h-P[1]>e*1.7){nx=P[0];nz=P[2];this.v[0]=this.v[2]=0;}}
  for(let it=0;it<2;it++)for(const o of W.solidos(nx,nz,P[1])){const q=dentro(o,nx,nz,.3);if(!q)continue;const px=o.hx+.3-Math.abs(q[0]),pz=o.hz+.3-Math.abs(q[1]),C=Math.cos(o.ry),S=Math.sin(o.ry);if(px<pz){const g=Math.sign(q[0])*px;nx+=C*g;nz-=S*g;}else{const g=Math.sign(q[1])*pz;nx+=S*g;nz+=C*g;}}
  for(const a of W.arv){if(a.fall||Math.abs(a.x-nx)>1||Math.abs(a.z-nz)>1)continue;const dx=nx-a.x,dz=nz-a.z,d=Math.hypot(dx,dz)||.01,r=.28+.18*a.s;if(d<r){nx=a.x+dx/d*r;nz=a.z+dz/d*r;}}
  for(const p of W.pedras){const dx=nx-p.x,dz=nz-p.z,d=Math.hypot(dx,dz)||.01,r=p.r*.9+.3;if(d<r&&p.y+p.r*1.5>P[1]+.4&&p.y<P[1]+1.6){nx=p.x+dx/d*r;nz=p.z+dz/d*r;}}
  P[0]=clamp(nx,-300,300);P[2]=clamp(nz,-300,300);P[1]+=this.v[1]*dt;const h=W.superficie(P[0],P[2],P[1]+.4,this).h;if(P[1]<=h||this.chao&&P[1]<h+.32&&this.v[1]<=0){P[1]=P[1]<h-.02?Math.min(h,P[1]+Math.max(.02,dt*9)):h;if(P[1]<h-.5)P[1]=h;this.v[1]=0;this.chao=true;}else this.chao=false;
  if(ag!==null&&ag-P[1]>1.2){P[1]=ag-1.2;this.v[1]=0;this.chao=true;}
  const real=this.chao?vh:0;this.k=lerp(this.k,clamp(real/2.1,0,1.5),1-Math.exp(-dt*10));const a0=Math.floor(this.fase/Math.PI);this.fase+=real*dt*(real>3?2.3:3.1);this.pisou=this.chao&&real>.4&&Math.floor(this.fase/Math.PI)!==a0;this.olho=1.6+Math.abs(Math.sin(this.fase))*.03*Math.min(1,this.k);}
 pose(){const M=trs(this.pos,0,this.ry,0),k=this.k,a=this.fase,H=v=>tp(M,v),am=Math.min(.42,.3*k),ar=!this.chao,q=.87-.03*k+Math.abs(Math.cos(a))*.03*k-(ar?.02:0);
  const pe=s=>{const t=a+(s>0?0:Math.PI);return ar?H([s*.1,.2,s*.12]):H([s*.1,.1+Math.max(0,Math.cos(t))*.16*Math.min(1,k),Math.sin(t)*am]);},mao=s=>{const t=a+(s>0?Math.PI:0),z=Math.sin(t)*am*.85,cor=clamp(k-1,0,.5)*2;return ar?H([s*.42,1.12,.15]):H([s*(.27-cor*.03),.79+Math.abs(z)*.25+cor*.22,.05+z+cor*.1]);};
  return{M,S:1,q:[0,q,0],inc:.05*k,torce:Math.sin(a)*.1*k,maos:[mao(1),mao(-1)],pes:[pe(1),pe(-1)]};}
}
