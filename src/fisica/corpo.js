// Corpo rígido 3D com contatos por impulso (rodas, esteiras, sapatas e carroceria)
import {add,sub,mul,mad,dot,cross,qrot,qinvrot,qmul,qnorm,clamp} from '../motor/math.js';
export const G=9.81;
export class Corpo{
 constructor(m,dx,dy,dz){this.pos=[0,0,0];this.q=[0,0,0,1];this.v=[0,0,0];this.w=[0,0,0];this.dim=[dx,dy,dz];this.setMass(m);}
 setMass(m){this.m=m;const[x,y,z]=this.dim,k=m/12*1.15;this.I=[k*(y*y+z*z),k*(x*x+z*z),k*(x*x+y*y)];}
 iinv(t){const l=qinvrot(this.q,t);return qrot(this.q,[l[0]/this.I[0],l[1]/this.I[1],l[2]/this.I[2]]);}
 vel(P){return add(this.v,cross(this.w,sub(P,this.pos)));}
 impulso(J,P){this.v=mad(this.v,J,1/this.m);this.w=add(this.w,this.iinv(cross(sub(P,this.pos),J)));}
 meff(P,n){const r=sub(P,this.pos),a=cross(r,n);return 1/(1/this.m+dot(cross(this.iinv(a),r),n));}
 integrar(dt){this.pos=mad(this.pos,this.v,dt);const w=this.w,wl=Math.hypot(...w);if(wl>4)this.w=mul(w,4/wl);const dq=qmul([this.w[0]*dt/2,this.w[1]*dt/2,this.w[2]*dt/2,0],this.q);this.q=qnorm([this.q[0]+dq[0],this.q[1]+dq[1],this.q[2]+dq[2],this.q[3]+dq[3]]);}
}
// resolve contatos: cada um {P,n,f,s,jn,mu,lat,vt,lim,res,out?}
export function resolver(c,cs,dt,it=4){
 for(const k of cs){c.impulso(mul(k.n,k.jn),k.P);if(k.out)k.out.impulso(mul(k.n,-k.jn),k.P);k.mf=c.meff(k.P,k.f);k.ms=c.meff(k.P,k.s);k.af=0;k.as=0;}
 const n=Math.max(1,cs.length);
 for(let i=0;i<it;i++)for(const k of cs){let v=c.vel(k.P);if(k.out)v=sub(v,k.out.vel(k.P));const w=1.6/Math.sqrt(n);
  const ms=k.lat*k.jn;let as=clamp(k.as-dot(v,k.s)*k.ms*w/1.6,-ms,ms);let d=as-k.as;k.as=as;let J=mul(k.s,d);
  const lf=Math.min(k.lim,Math.sqrt(Math.max(0,(k.mu*k.jn)**2-(as*.6)**2)));let af=clamp(k.af+(k.vt-dot(v,k.f))*k.mf*w/1.6,-lf,lf);if(k.livre)af=clamp(af,-k.res,k.res);d=af-k.af;k.af=af;J=mad(J,k.f,d);
  c.impulso(J,k.P);if(k.out)k.out.impulso(mul(J,-1),k.P);}
}
// caixas orientadas no plano (colisão entre máquinas e construções)
export function sat(a,b){const ax=[[Math.cos(a.ry),-Math.sin(a.ry)],[Math.sin(a.ry),Math.cos(a.ry)],[Math.cos(b.ry),-Math.sin(b.ry)],[Math.sin(b.ry),Math.cos(b.ry)]];const dx=a.x-b.x,dz=a.z-b.z;let best=1e9,n=null;
 const pr=(o,u,i)=>Math.abs((ax[i][0]*u[0]+ax[i][1]*u[1]))*o.hx+Math.abs(ax[i+1][0]*u[0]+ax[i+1][1]*u[1])*o.hz;
 for(const u of ax){const d=dx*u[0]+dz*u[1],o=pr(a,u,0)+pr(b,u,2)-Math.abs(d);if(o<=0)return null;if(o<best){best=o;n=d<0?[-u[0],-u[1]]:u;}}
 const vs=(o,i,m)=>{let p=[0,0],c=0,mn=1e9;const L=[];for(const s of[-1,1])for(const t of[-1,1]){const x=o.x+ax[i][0]*s*o.hx+ax[i+1][0]*t*o.hz,z=o.z+ax[i][1]*s*o.hx+ax[i+1][1]*t*o.hz,d=(x*n[0]+z*n[1])*m;L.push([x,z,d]);mn=Math.min(mn,d);}for(const[x,z,d]of L)if(d<mn+.12){p[0]+=x;p[1]+=z;c++;}return[p[0]/c,p[1]/c,c];};
 const A=vs(a,0,1),B=vs(b,2,-1);const p=A[2]<=B[2]?A:B;return{n,d:best,p};}
export function dentro(b,x,z,m=0){const dx=x-b.x,dz=z-b.z,c=Math.cos(b.ry),s=Math.sin(b.ry),X=dx*c-dz*s,Z=dx*s+dz*c;return Math.abs(X)<b.hx+m&&Math.abs(Z)<b.hz+m?[X,Z]:null;}
