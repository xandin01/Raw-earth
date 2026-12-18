// Terreno deformável: campo de alturas H com camada de terra solta L.
// O solo firme empola ao ser escavado e a terra solta desmorona no ângulo de repouso. O volume é conservado.
import {clamp,norm} from '../motor/math.js';
export const CS=.4,NC=1536,NV=NC+1,HALF=NC*CS/2,AREA=CS*CS,SWELL=1.15,BLK=16,NB=NC/BLK,TILE=64,NT=NC/TILE;
const REPOSE=CS*.68,FIRM=CS*3.4;
export class Terreno{
 constructor(){const n=NV*NV;this.H=new Float32Array(n);this.L=new Float32Array(n);this.B=new Float32Array(n);this.M=new Uint8Array(n*4);this.BM=new Uint8Array(n*4);this.touched=new Uint8Array(n);this.act=new Uint8Array(NB*NB);this.queue=[];this.dirty=new Set();this.hard=1;this.flip=0;this.moved=0;}
 finalize(){this.B.set(this.H);this.BM.set(this.M);this.reset();}
 reset(){this.H.set(this.B);this.M.set(this.BM);this.L.fill(0);this.touched.fill(0);this.act.fill(0);this.queue.length=0;this.moved=0;this.allDirty();}
 allDirty(){for(let i=0;i<NT*NT;i++)this.dirty.add(i);}
 ci(x){return clamp(Math.round((x+HALF)/CS),1,NC-1);}
 height(x,z){const fx=clamp((x+HALF)/CS,0,NC-.001),fz=clamp((z+HALF)/CS,0,NC-.001),i=fx|0,j=fz|0,u=fx-i,v=fz-j,k=j*NV+i,H=this.H;return(H[k]*(1-u)+H[k+1]*u)*(1-v)+(H[k+NV]*(1-u)+H[k+NV+1]*u)*v;}
 normal(x,z){const e=.35;return norm([this.height(x-e,z)-this.height(x+e,z),2*e,this.height(x,z-e)-this.height(x,z+e)]);}
 loose(x,z){return this.L[this.ci(z)*NV+this.ci(x)];}
 mat(x,z,c){return this.M[(this.ci(z)*NV+this.ci(x))*4+c];}
 mark(i,j){const k=j*NV+i;this.touched[k]=1;const a=Math.min(NT-1,i/TILE|0),b=Math.min(NT-1,j/TILE|0);this.dirty.add(b*NT+a);if(i%TILE===0&&a>0)this.dirty.add(b*NT+a-1);if(j%TILE===0&&b>0){this.dirty.add((b-1)*NT+a);if(i%TILE===0&&a>0)this.dirty.add((b-1)*NT+a-1);}}
 wake(i,j){const a=clamp(i/BLK|0,0,NB-1),b=clamp(j/BLK|0,0,NB-1),q=b*NB+a;if(!this.act[q]){this.act[q]=1;this.queue.push(q);}}
 wakeAt(i,j){this.wake(i,j);const a=i%BLK,b=j%BLK;if(a===0)this.wake(i-1,j);if(a===BLK-1)this.wake(i+1,j);if(b===0)this.wake(i,j-1);if(b===BLK-1)this.wake(i,j+1);}
 // retira até dh de altura; devolve volume solto equivalente
 take(i,j,dh,firmMax=dh){const k=j*NV+i;let v=0,l=Math.min(this.L[k],dh);this.L[k]-=l;this.H[k]-=l;v+=l*AREA;const f=Math.min(dh-l,firmMax);if(f>0){this.H[k]-=f;v+=f*AREA*SWELL;const m=k*4,M=this.M,dep=clamp((this.B[k]-this.H[k])/5,0,1)*200;M[m]=255;M[m+3]=0;M[m+1]*=.4;/* areia continua areia; sob material solto volta o tom de terra */if(this.BM[m+2]>=30||M[m+2]>=18){const q=Math.max(30,dep);if(M[m+2]<q)M[m+2]=q;}}
  this.mark(i,j);this.wakeAt(i,j);return v;}
 // deposita volume solto em uma célula
 put(i,j,v,tint=40){const k=j*NV+i,h=v/AREA,m=k*4,M=this.M;this.H[k]+=h;const t=clamp(h/Math.max(.01,Math.min(this.L[k]+h,.15)),0,1);this.L[k]+=h;M[m]=Math.max(M[m],Math.min(255,M[m]+h*4000));M[m+3]*=1-t;M[m+1]*=1-t;M[m+2]+=(tint-M[m+2])*t;this.mark(i,j);this.wakeAt(i,j);}
 deposit(x,z,v,tint,r=.45){const n=Math.max(1,Math.round(r/CS)),ci=this.ci(x),cj=this.ci(z);let s=0;const W=[];for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){const X=(ci+i)*CS-HALF-x,Z=(cj+j)*CS-HALF-z,w=Math.max(0,1-Math.hypot(X,Z)/(r+CS*.6));if(w>0&&ci+i>0&&cj+j>0&&ci+i<NC&&cj+j<NC){W.push([i,j,w]);s+=w;}}if(!s){this.put(ci,cj,v,tint);return;}for(const[i,j,w]of W)this.put(ci+i,cj+j,v*w/s,tint);}
 // desmoronamento por blocos ativos
 relax(budget=90){const H=this.H,L=this.L,M=this.M;let n=Math.min(budget,this.queue.length);this.flip^=1;const f=this.flip;
  while(n-->0){const q=this.queue.shift();this.act[q]=0;const a=q%NB,b=q/NB|0;let mv=0;
   for(let jj=0;jj<BLK;jj++)for(let ii=0;ii<BLK;ii++){const i=a*BLK+(f?ii:BLK-1-ii),j=b*BLK+(f?jj:BLK-1-jj);if(i<1||j<1||i>=NC||j>=NC)continue;const k=j*NV+i;
    for(let d=0;d<4;d++){const dx=d===0?1:d===1?-1:0,dz=d===2?1:d===3?-1:0,o=k+dx+dz*NV,df=H[k]-H[o];if(df<=REPOSE)continue;
     if(df>FIRM&&L[k]<.02){const c=Math.min(.06,(df-FIRM)*.3);if(c>.002&&this.touched[k]|this.touched[o]){H[k]+=c*(SWELL-1);L[k]+=c*SWELL;M[k*4]=255;M[k*4+3]=0;}}
     if(L[k]<=0)continue;const m=Math.min(L[k],(df-REPOSE)*.24);if(m<.0012)continue;H[k]-=m;L[k]-=m;H[o]+=m;L[o]+=m;
     const t=clamp(m/Math.max(.004,Math.min(L[o],.12)),0,1),K=k*4,O=o*4;M[O]=Math.max(M[O],Math.min(255,M[O]+m*5000));M[O+3]*=1-t;M[O+1]*=1-t;M[O+2]+=(M[K+2]-M[O+2])*t;
     const x=i+dx,z=j+dz;this.mark(i,j);this.mark(x,z);if((x/BLK|0)!==a||(z/BLK|0)!==b||m>.004)this.wakeAt(x,z);mv=Math.max(mv,m);}}
   if(mv>.0015){this.wake(a*BLK,b*BLK);}}}
 bounds(ps,m){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const p of ps){a=Math.min(a,p[0]);c=Math.max(c,p[0]);b=Math.min(b,p[2]);d=Math.max(d,p[2]);}return[this.ci(a-m),this.ci(b-m),this.ci(c+m),this.ci(d+m)];}
 hardness(k){return(1+Math.max(0,this.M[k*4+2]-30)/225*5)*this.hard;}
 // Lâmina de corte definida pela ponta T, calcanhar K, eixo de largura W
 // modo 'cava': recolhe até cap; modo 'empurra': desloca terra na direção mv
 cut(T,K,W,w,o){let vx=K[0]-T[0],vz=K[2]-T[2];const pw=vx*W[0]+vz*W[2];vx-=W[0]*pw;vz-=W[2]*pw;let Lh=Math.hypot(vx,vz);if(Lh<.12){vx=-W[2];vz=W[0];Lh=0;}else{vx/=Lh;vz/=Lh;}
  const h=w/2,ps=[];for(const s of[-h,h])for(const P of[T,K])ps.push([P[0]+W[0]*s,0,P[2]+W[2]*s]);const[i0,j0,i1,j1]=this.bounds(ps,.25);let vol=0,tint=0,res=0,sp=0,n=0,cap=o.cap;const cells=[];
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=i*CS-HALF-T[0],z=j*CS-HALF-T[2],u=x*W[0]+z*W[2];if(Math.abs(u)>h+.07)continue;const v=x*vx+z*vz;if(v<-.22||v>Lh+.22)continue;const t=Lh?clamp(v/Lh,0,1):0,k=j*NV+i;const yb=T[1]+(K[1]-T[1])*t+u*(W[1]||0),pen=this.H[k]-yb;if(pen<=0)continue;n++;
   if(o.press){const l=Math.min(this.L[k],pen);if(l>0){const c=Math.min(l,.01);this.L[k]-=c;this.H[k]-=c*(1-1/SWELL);this.mark(i,j);}res=Math.max(res,pen);continue;}
   const hd=this.hardness(k),mx=Math.min(pen,this.L[k]+o.rate/hd);if(cap<=0&&o.cava){sp+=pen;}const tt=this.M[k*4+2],dv=this.take(i,j,mx);vol+=dv;tint+=dv*tt;res=Math.max(res,pen-mx);cells.push(k);}
  if(vol>0)tint/=vol;let got=0;if(o.cava){got=Math.min(vol,Math.max(0,cap));}const rest=vol-got;
  if(rest>1e-6){const m=o.mv||[vx,0,vz],l=Math.hypot(m[0],m[2])||1,dx=m[0]/l,dz=m[2]/l,q=Math.max(1,Math.ceil(w/CS)),D=o.ahead??.55;for(let a=0;a<q;a++){const u=((a+.5)/q-.5)*w;this.deposit(T[0]+W[0]*u+dx*D+(o.side||0)*W[0],T[2]+W[2]*u+dz*D+(o.side||0)*W[2],rest/q,tint,.3);}}
  this.moved+=vol;return{vol:got,total:vol,tint,res,n};}
 // quebra o solo firme (rompedor / escarificador)
 break(x,z,r,d){const[i0,j0,i1,j1]=this.bounds([[x,0,z]],r);let n=0;for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){if(Math.hypot(i*CS-HALF-x,j*CS-HALF-z)>r+.1)continue;const k=j*NV+i;if(this.L[k]>.7)continue;const c=d/this.hardness(k)*3;this.L[k]+=c*SWELL;this.H[k]+=c*(SWELL-1);const m=k*4;this.M[m]=255;this.M[m+3]=0;this.M[m+1]*=.5;this.mark(i,j);this.wakeAt(i,j);n++;}return n;}
 // compactação sob rolo: solta vira firme e a superfície alisa
 compact(x,z,ax,w,k0){const h=w/2,n=Math.ceil(w/CS)+1;let d=0;for(let a=0;a<n;a++){const u=(a/(n-1)-.5)*w,i=this.ci(x+ax[0]*u),j=this.ci(z+ax[2]*u),k=j*NV+i,H=this.H;const l=Math.min(this.L[k],k0);if(l>0){this.L[k]-=l;H[k]-=l*(1-1/SWELL);d+=l;}
   for(const o of[1,NV]){const df=H[k]-(H[k-o]+H[k+o])/2;if(df>.004){const m=Math.min(df*.25,.01);const g=m/2;for(const t of[k-o,k+o]){H[t]+=g;}H[k]-=m;}}
   const m=k*4;if(this.M[m+3]>0)this.M[m+3]=Math.max(0,this.M[m+3]-12);this.M[m]=255;if(l<.002&&this.M[m+1]<110)this.M[m+1]+=2;this.mark(i,j);}return d;}
 // sulco deixado por pneus e esteiras
 rut(x,z,p){const i=this.ci(x),j=this.ci(z),k=j*NV+i,m=k*4,M=this.M;let ch=false;if(M[m+3]>4){M[m+3]=Math.max(0,M[m+3]-p*9);M[m]=Math.min(255,M[m]+p*7);ch=true;}const l=Math.min(this.L[k],.006*p);if(l>.0005&&this.L[k]>.02){this.L[k]-=l;this.H[k]-=l*(1-1/SWELL);ch=true;}if(ch)this.mark(i,j);}
 serialize(){const t=this.touched;let n=0;for(let i=0;i<t.length;i++)n+=t[i];const I=new Int32Array(n),H=new Float32Array(n),L=new Float32Array(n),M=new Uint8Array(n*4);let a=0;for(let i=0;i<t.length;i++)if(t[i]){I[a]=i;H[a]=this.H[i];L[a]=this.L[i];M.set(this.M.subarray(i*4,i*4+4),a*4);a++;}return{I,H,L,M,moved:this.moved};}
 restore(s){this.reset();const{I,H,L,M}=s;for(let a=0;a<I.length;a++){const i=I[a];this.H[i]=H[a];this.L[i]=L[a];this.touched[i]=1;this.M.set(M.subarray(a*4,a*4+4),i*4);}this.moved=s.moved||0;this.allDirty();}
 mass(){let s=0;for(let i=0;i<this.H.length;i++)s+=(this.H[i]-this.L[i])-this.B[i]+this.L[i]/SWELL;return s*AREA;}
}
