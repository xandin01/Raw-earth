// Matemática: vetores [x,y,z], quatérnios [x,y,z,w] e matrizes 4x4 (coluna-maior)
export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export const approach=(v,t,d)=>v<t?Math.min(v+d,t):Math.max(v-d,t);
export const rad=d=>d*Math.PI/180,deg=r=>r*180/Math.PI;
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
export const mad=(a,b,s)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s];
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const len=a=>Math.hypot(a[0],a[1],a[2]);
export const norm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l];};
export const vlerp=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
export const qaxis=(ax,a)=>{const s=Math.sin(a/2);return[ax[0]*s,ax[1]*s,ax[2]*s,Math.cos(a/2)];};
export const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
export const qnorm=q=>{const l=Math.hypot(q[0],q[1],q[2],q[3])||1;return[q[0]/l,q[1]/l,q[2]/l,q[3]/l];};
export const qrot=(q,v)=>{const x=q[0],y=q[1],z=q[2],w=q[3],tx=2*(y*v[2]-z*v[1]),ty=2*(z*v[0]-x*v[2]),tz=2*(x*v[1]-y*v[0]);return[v[0]+w*tx+y*tz-z*ty,v[1]+w*ty+z*tx-x*tz,v[2]+w*tz+x*ty-y*tx];};
export const qinvrot=(q,v)=>qrot([-q[0],-q[1],-q[2],q[3]],v);
export const ident=()=>{const m=new Float32Array(16);m[0]=m[5]=m[10]=m[15]=1;return m;};
export function mmul(a,b,o=new Float32Array(16)){for(let c=0;c<4;c++){const x=b[c*4],y=b[c*4+1],z=b[c*4+2],w=b[c*4+3];for(let r=0;r<4;r++)o[c*4+r]=a[r]*x+a[r+4]*y+a[r+8]*z+a[r+12]*w;}return o;}
export function fromQP(q,p,o=new Float32Array(16)){const[x,y,z,w]=q;o[0]=1-2*(y*y+z*z);o[1]=2*(x*y+z*w);o[2]=2*(x*z-y*w);o[3]=0;o[4]=2*(x*y-z*w);o[5]=1-2*(x*x+z*z);o[6]=2*(y*z+x*w);o[7]=0;o[8]=2*(x*z+y*w);o[9]=2*(y*z-x*w);o[10]=1-2*(x*x+y*y);o[11]=0;o[12]=p[0];o[13]=p[1];o[14]=p[2];o[15]=1;return o;}
// rotação Y*X*Z com translação (e escala opcional)
export function trs(p,rx=0,ry=0,rz=0,s=1,o=new Float32Array(16)){const a=Math.cos(rx),b=Math.sin(rx),c=Math.cos(ry),d=Math.sin(ry),e=Math.cos(rz),f=Math.sin(rz);const sx=s[0]??s,sy=s[1]??s,sz=s[2]??s;
o[0]=(c*e+d*b*f)*sx;o[1]=a*f*sx;o[2]=(-d*e+c*b*f)*sx;o[3]=0;o[4]=(-c*f+d*b*e)*sy;o[5]=a*e*sy;o[6]=(d*f+c*b*e)*sy;o[7]=0;o[8]=d*a*sz;o[9]=-b*sz;o[10]=c*a*sz;o[11]=0;o[12]=p[0];o[13]=p[1];o[14]=p[2];o[15]=1;return o;}
export const tp=(m,v)=>[m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12],m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13],m[2]*v[0]+m[6]*v[1]+m[10]*v[2]+m[14]];
export const td=(m,v)=>[m[0]*v[0]+m[4]*v[1]+m[8]*v[2],m[1]*v[0]+m[5]*v[1]+m[9]*v[2],m[2]*v[0]+m[6]*v[1]+m[10]*v[2]];
// inverso de matriz rígida aplicado a um ponto
export const itp=(m,p)=>{const x=p[0]-m[12],y=p[1]-m[13],z=p[2]-m[14];return[m[0]*x+m[1]*y+m[2]*z,m[4]*x+m[5]*y+m[6]*z,m[8]*x+m[9]*y+m[10]*z];};
export function persp(fov,asp,n,f){const m=new Float32Array(16),t=1/Math.tan(fov/2);m[0]=t/asp;m[5]=t;m[10]=(f+n)/(n-f);m[11]=-1;m[14]=2*f*n/(n-f);return m;}
export function ortho(r,t,n,f){const m=ident();m[0]=1/r;m[5]=1/t;m[10]=-2/(f-n);m[14]=-(f+n)/(f-n);return m;}
export function lookAt(e,c,u=[0,1,0]){const z=norm(sub(e,c)),x=norm(cross(u,z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1]);}
// matriz que estica uma peça unitária (eixo z 0..1) entre dois pontos
export function between(a,b,r,rx=r,refUp=[0,1,0],o=new Float32Array(16)){const d=sub(b,a),l=len(d)||1e-4,z=mul(d,1/l);let x=cross(refUp,z);if(len(x)<1e-3)x=[1,0,0];x=norm(x);const y=cross(z,x);o[0]=x[0]*rx;o[1]=x[1]*rx;o[2]=x[2]*rx;o[3]=0;o[4]=y[0]*r;o[5]=y[1]*r;o[6]=y[2]*r;o[7]=0;o[8]=d[0];o[9]=d[1];o[10]=d[2];o[11]=0;o[12]=a[0];o[13]=a[1];o[14]=a[2];o[15]=1;return o;}
export function frustum(m){const p=[];for(const[i,s]of[[0,1],[0,-1],[1,1],[1,-1],[2,-1]]){const a=m[3]+s*m[i],b=m[7]+s*m[4+i],c=m[11]+s*m[8+i],d=m[15]+s*m[12+i],l=Math.hypot(a,b,c);p.push([a/l,b/l,c/l,d/l]);}return p;}
export const sphereIn=(fr,x,y,z,r)=>{for(const p of fr)if(p[0]*x+p[1]*y+p[2]*z+p[3]<-r)return false;return true;};
export function rng(seed){let s=seed>>>0||1;return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
export function hash2(x,y){let h=Math.imul(x,374761393)+Math.imul(y,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296;}
export function vnoise(x,y){const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const a=hash2(i,j),b=hash2(i+1,j),c=hash2(i,j+1),d=hash2(i+1,j+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
export function fbm(x,y,o=4){let s=0,a=.5;for(let i=0;i<o;i++){s+=a*vnoise(x,y);x=x*2.03+17.1;y=y*2.03+9.7;a*=.5;}return s;}
