// Construtor de malhas 3D próprias (todas as peças do jogo são modeladas por código)
import {ident,mmul,trs,tp,td,norm,cross,sub,dot} from './math.js';
// cor, mistura com a pintura, brilho, metal, emissivo (1=farol,2=lanterna,3=giroflex), decal
export const MAT={
 paint:['#ffffff',1,.62,.1],trim:['#2b2b2a',0,.4,.2],black:['#151515',0,.3,0],steel:['#8d8f90',0,.6,.8],worn:['#77716a',0,.55,.7],
 rubber:['#1d1c1b',0,.12,0],chrome:['#e6e8ea',0,.95,1],seat:['#33302d',0,.15,0],inner:['#57544f',0,.2,0],lampW:['#fff6df',0,.8,0,1],lampR:['#c4200f',0,.7,0,2],beacon:['#ff8a12',0,.8,0,3],
 glass:['#20313a',0,.95,.3],white:['#e9e6df',0,.45,0],red:['#c0301c',0,.5,0],yellow:['#f2b90f',0,.5,0],orange:['#e8641b',0,.4,0],concrete:['#a9a59c',0,.1,0],concrete2:['#8b877f',0,.1,0],
 wood:['#8a5e36',0,.1,0],wood2:['#a97a48',0,.1,0],bark:['#5b4430',0,.05,0],leaf:['#3f6b25',1,.1,0],zinc:['#a8b1b3',0,.55,.5],roof:['#7f2f1f',0,.2,0],wall:['#d9cfb9',0,.1,0],wallB:['#2d5c54',0,.2,0],floor:['#8f8b82',0,.15,0],
 blue:['#1f5f8b',0,.5,0],green:['#2f7a3f',0,.4,0],rock:['#8a7766',0,.1,0],soil:['#ffffff',1,.05,0],hose:['#1b1b1c',0,.35,0],decal:['#ffffff',0,.4,0,0,1],agua:['#49b3d6',0,.9,0],ramp:['#6d6459',0,.4,.6],pele:['#b0764e',0,.12,0],jeans:['#33506f',0,.08,0],camisa:['#27466b',0,.08,0],colete:['#f2661c',0,.12,0],faixa:['#e8f23c',0,.4,0],luva:['#c9a15f',0,.1,0],bota:['#4a3423',0,.15,0],capacete:['#f7c51e',0,.7,0]};
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
export const STRIDE=32;
export class Geo{
 constructor(){this.v=[];this.g=[];this.m=ident();this.st=[];this.mat('paint');}
 mat(n){const a=MAT[n];if(!a)throw Error('material '+n);this.c=hex(a[0]);this.q=a;this.glassy=n==='glass';return this;}
 push(p,rx=0,ry=0,rz=0,s=1){this.st.push(this.m);this.m=mmul(this.m,trs(p,rx,ry,rz,s));return this;}
 pop(){this.m=this.st.pop();return this;}
 tri(a,b,c,na,nb=na,nc=na,ua,ub,uc){const o=this.glassy?this.g:this.v,q=this.q;for(const[p,n,u]of[[a,na,ua],[b,nb,ub],[c,nc,uc]]){const P=tp(this.m,p),N=norm(td(this.m,n));o.push([P[0],P[1],P[2],N[0],N[1],N[2],this.c[0],this.c[1],this.c[2],q[1]*255,q[2]*255,q[3]*255,(q[4]||0)*60,(q[5]||0)*255,u?u[0]:0,u?u[1]:0]);}}
 quad(a,b,c,d,n){n=n||norm(cross(sub(b,a),sub(c,a)));this.tri(a,b,c,n);this.tri(a,c,d,n);}
 // face convexa orientada para fora do centro
 out(ps,c=[0,0,0]){let n=norm(cross(sub(ps[1],ps[0]),sub(ps[2],ps[0])));if(dot(n,sub(ps[0],c))<0){n=[-n[0],-n[1],-n[2]];ps=[...ps].reverse();}for(let i=2;i<ps.length;i++)this.tri(ps[0],ps[i-1],ps[i],n);}
 box(w,h,d,x=0,y=0,z=0,o={}){const b=Math.min(o.b??.02,w/2.01,h/2.01,d/2.01),X=w/2,Y=h/2,Z=d/2;this.push([x,y,z],o.rx,o.ry,o.rz);const S=[-1,1];
  if(b<.004){for(const s of S){this.out([[s*X,-Y,-Z],[s*X,Y,-Z],[s*X,Y,Z],[s*X,-Y,Z]]);this.out([[-X,s*Y,-Z],[X,s*Y,-Z],[X,s*Y,Z],[-X,s*Y,Z]]);this.out([[-X,-Y,s*Z],[X,-Y,s*Z],[X,Y,s*Z],[-X,Y,s*Z]]);}this.pop();return this;}
  const i=X-b,j=Y-b,k=Z-b;
  for(const s of S){this.out([[s*X,-j,-k],[s*X,j,-k],[s*X,j,k],[s*X,-j,k]]);this.out([[-i,s*Y,-k],[i,s*Y,-k],[i,s*Y,k],[-i,s*Y,k]]);this.out([[-i,-j,s*Z],[i,-j,s*Z],[i,j,s*Z],[-i,j,s*Z]]);
   for(const t of S){this.out([[s*X,t*j,-k],[s*X,t*j,k],[s*i,t*Y,k],[s*i,t*Y,-k]]);this.out([[s*X,-j,t*k],[s*X,j,t*k],[s*i,j,t*Z],[s*i,-j,t*Z]]);this.out([[-i,s*Y,t*k],[i,s*Y,t*k],[i,s*j,t*Z],[-i,s*j,t*Z]]);
    for(const u of S)this.out([[s*X,t*j,u*k],[s*i,t*Y,u*k],[s*i,t*j,u*Z]]);}}
  this.pop();return this;}
 // cilindro no eixo 'x','y' ou 'z', com raio final opcional e chanfro
 cyl(r,l,ax,x=0,y=0,z=0,o={}){const n=o.n||16,r2=o.r2??r,b=Math.min(o.b??.012,l/2.1,r*.5);const rot=ax==='x'?[0,Math.PI/2]:ax==='y'?[-Math.PI/2,0]:[0,0];this.push([x,y,z],rot[0]+(o.rx||0),rot[1],o.rz||0);const h=l/2,A=i=>{const a=i/n*Math.PI*2;return[Math.cos(a),Math.sin(a)];},sl=(r-r2)/l;
  for(let i=0;i<n;i++){const[a,c]=A(i),[d,e]=A(i+1);const P=(q,s,R,z)=>[q*R,s*R,z],n1=[a,c,sl],n2=[d,e,sl];
   this.tri(P(a,c,r,-h+b),P(d,e,r,-h+b),P(d,e,r2,h-b),n1,n2,n2);this.tri(P(a,c,r,-h+b),P(d,e,r2,h-b),P(a,c,r2,h-b),n1,n2,n1);
   if(!o.open){const nb=[a*.7,c*.7,.7],nc=[d*.7,e*.7,.7];this.tri(P(a,c,r2,h-b),P(d,e,r2,h-b),P(d,e,r2-b,h),nb,nc,nc);this.tri(P(a,c,r2,h-b),P(d,e,r2-b,h),P(a,c,r2-b,h),nb,nc,nb);this.tri([0,0,h],P(a,c,r2-b,h),P(d,e,r2-b,h),[0,0,1]);
    const m1=[a*.7,c*.7,-.7],m2=[d*.7,e*.7,-.7];this.tri(P(d,e,r,-h+b),P(a,c,r,-h+b),P(a,c,r-b,-h),m2,m1,m1);this.tri(P(d,e,r,-h+b),P(a,c,r-b,-h),P(d,e,r-b,-h),m2,m1,m2);this.tri([0,0,-h],P(d,e,r-b,-h),P(a,c,r-b,-h),[0,0,-1]);}}
  this.pop();return this;}
 // perfil [z,y] extrudado na largura (eixo x), aceita formas côncavas
 ext(pts,w,x=0,b=.02){let ar=0;const n=pts.length;for(let i=0;i<n;i++){const p=pts[i],q=pts[(i+1)%n];ar+=p[0]*q[1]-q[0]*p[1];}const P=ar<0?[...pts].reverse():pts,h=w/2;b=Math.min(b,w/3);
  const nr=P.map((p,i)=>{const q=P[(i+1)%n],dz=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dz,dy)||1;return[dy/l,-dz/l];});
  const ins=P.map((p,i)=>{const a=nr[(i+n-1)%n],c=nr[i],k=1/Math.max(.35,1+a[0]*c[0]+a[1]*c[1]);return[p[0]-(a[0]+c[0])*k*b,p[1]-(a[1]+c[1])*k*b];});
  for(let i=0;i<n;i++){const j=(i+1)%n,p=P[i],q=P[j],N=[0,nr[i][1],nr[i][0]];this.quad([x-h+b,p[1],p[0]],[x-h+b,q[1],q[0]],[x+h-b,q[1],q[0]],[x+h-b,p[1],p[0]],N);this.fix();
   for(const s of[-1,1]){const M=norm([s,nr[i][1],nr[i][0]]);const a=[x+s*(h-b),p[1],p[0]],c=[x+s*(h-b),q[1],q[0]],d=[x+s*h,ins[j][1],ins[j][0]],e=[x+s*h,ins[i][1],ins[i][0]];this.quad(a,c,d,e,M);this.fix();}}
  for(const t of ears(ins))for(const s of[-1,1]){this.tri(...t.map(i=>[x+s*h,ins[i][1],ins[i][0]]),[s,0,0]);this.fix(1);}
  return this;}
 // corrige a ordem dos vértices conforme a normal
 fix(k=2){const o=this.glassy?this.g:this.v;for(let t=0;t<k;t++){const i=o.length-3*(t+1),a=o[i],b=o[i+1],c=o[i+2],n=cross(sub(b,a),sub(c,a));if(n[0]*a[3]+n[1]*a[4]+n[2]*a[5]<0){o[i+1]=c;o[i+2]=b;}}}
 tyre(r,w,x,y,z,o={}){const n=o.n||22,prof=[[r*.56,-w*.42],[r*.8,-w*.5],[r*.95,-w*.46],[r,-w*.3],[r,w*.3],[r*.95,w*.46],[r*.8,w*.5],[r*.56,w*.42]];this.mat('rubber').push([x,y,z]);
  for(let i=0;i<n;i++){const a=i/n*6.28318,b=(i+1)/n*6.28318;for(let k=0;k<prof.length-1;k++){const[p,u]=prof[k],[q,v]=prof[k+1],dn=[v-u,-(q-p)],l=Math.hypot(...dn),R=dn[0]/l,U=dn[1]/l,f=(t,r,x)=>[x,Math.sin(t)*r,Math.cos(t)*r],N=t=>[U,Math.sin(t)*R,Math.cos(t)*R];
    this.tri(f(a,p,u),f(b,p,u),f(b,q,v),N(a),N(b),N(b));this.fix(1);this.tri(f(a,p,u),f(b,q,v),f(a,q,v),N(a),N(b),N(a));this.fix(1);}}
  const tn=o.lugs??16;for(let i=0;i<tn;i++)for(const s of[-1,1]){const a=(i+(s>0?.5:0))/tn*6.28318;this.push([0,0,0],-a).box(w*.5,r*.07,r*.13,s*w*.24,0,r*.995,{b:.01,ry:s*.45,rx:Math.PI/2}).pop();}
  this.mat(o.rim||'paint').cyl(r*.57,w*.7,'x',0,0,0,{n:18,b:.02});this.mat('trim').cyl(r*.34,w*.78,'x',0,0,0,{n:14});this.mat('steel');for(let i=0;i<8;i++){const a=i/8*6.28318;this.cyl(r*.035,w*.82,'x',0,Math.sin(a)*r*.25,Math.cos(a)*r*.25,{n:6,b:.004});}
  return this.pop();}
 // tubo por pontos (mangueiras, guarda-corpos)
 tube(ps,r,n=6){for(let i=1;i<ps.length;i++){const a=ps[i-1],b=ps[i],z=sub(b,a),l=Math.hypot(...z);if(l<1e-4)continue;const d=norm(z),yaw=Math.atan2(d[0],d[2]),pit=-Math.asin(d[1]);this.push(a,pit,yaw).cyl(r,l+r*.6,'z',0,0,l/2,{n,b:r*.3}).pop();}return this;}
 blob(r,x,y,z,seed=1,sy=1,sub2=1,jit=.22){const t=1.618;let V=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(norm),F=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
  for(let s=0;s<sub2;s++){const G=[],mid={};const m=(a,b)=>{const k=a<b?a+'_'+b:b+'_'+a;return mid[k]??=(V.push(norm([V[a][0]+V[b][0],V[a][1]+V[b][1],V[a][2]+V[b][2]])),V.length-1);};for(const[a,b,c]of F){const d=m(a,b),e=m(b,c),f=m(c,a);G.push([a,d,f],[b,e,d],[c,f,e],[d,e,f]);}F=G;}
  const R=V.map((v,i)=>{const h=Math.sin((i+1)*12.9898+seed*78.233)*43758.5453;return 1+((h-Math.floor(h))-.5)*2*jit;}),W=V.map((v,i)=>[x+v[0]*r*R[i],y+v[1]*r*R[i]*sy,z+v[2]*r*R[i]]);
  for(const[a,b,c]of F){this.smoothBlob?this.tri(W[a],W[b],W[c],V[a],V[b],V[c]):this.tri(W[a],W[b],W[c],norm(cross(sub(W[b],W[a]),sub(W[c],W[a]))));}return this;}
 // retângulo com textura do atlas (u0,v0,u1,v1), normal +z local
 label(w,h,uv,p,ry=0,rx=0){const q=this.q,c=this.c;this.mat('decal').push(p,rx,ry);const[a,b,d,e]=uv,X=w/2,Y=h/2,n=[0,0,1];this.tri([-X,-Y,0],[X,-Y,0],[X,Y,0],n,n,n,[a,e],[d,e],[d,b]);this.tri([-X,-Y,0],[X,Y,0],[-X,Y,0],n,n,n,[a,e],[d,b],[a,b]);this.pop();this.q=q;this.c=c;return this;}
 static pack(v){const n=v.length,b=new ArrayBuffer(n*STRIDE),f=new Float32Array(b),i8=new Int8Array(b),u8=new Uint8Array(b);v.forEach((a,i)=>{const o=i*8,p=i*32;f[o]=a[0];f[o+1]=a[1];f[o+2]=a[2];i8[p+12]=a[3]*127;i8[p+13]=a[4]*127;i8[p+14]=a[5]*127;for(let k=0;k<8;k++)u8[p+16+k]=a[6+k];f[o+6]=a[14];f[o+7]=a[15];});return{buf:b,n};}
 data(){let r=0;for(const L of[this.v,this.g])for(const a of L)r=Math.max(r,Math.hypot(a[0],a[1],a[2]));const S=this.v.filter(a=>!a[13]),D=this.v.filter(a=>a[13]),lo=[];/* versão distante: descarta triângulos minúsculos */for(let i=0;i<S.length;i+=3){const a=S[i],b=S[i+1],c=S[i+2],n=cross(sub(b,a),sub(c,a));if(Math.hypot(n[0],n[1],n[2])>.022)lo.push(a,b,c);}return{solid:Geo.pack(S),lo:lo.length?Geo.pack(lo):null,decal:D.length?Geo.pack(D):null,glass:this.g.length?Geo.pack(this.g):null,r};}
}
function ears(P){const ix=P.map((_,i)=>i),T=[];const cr=(a,b,c)=>(P[b][0]-P[a][0])*(P[c][1]-P[a][1])-(P[b][1]-P[a][1])*(P[c][0]-P[a][0]);let g=0;while(ix.length>3&&g++<500){let ok=false;for(let i=0;i<ix.length;i++){const a=ix[(i+ix.length-1)%ix.length],b=ix[i],c=ix[(i+1)%ix.length];if(cr(a,b,c)<=1e-9)continue;if(ix.some(k=>k!==a&&k!==b&&k!==c&&cr(a,b,k)>=0&&cr(b,c,k)>=0&&cr(c,a,k)>=0))continue;T.push([a,b,c]);ix.splice(i,1);ok=true;break;}if(!ok){T.push([ix[0],ix[1],ix[2]]);ix.splice(1,1);}}T.push(ix.slice(0,3));return T;}
