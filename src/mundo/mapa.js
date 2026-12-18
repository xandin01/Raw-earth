// Geração do mapa: relevo, zonas planas, estradas, construções, árvores
import {fbm,vnoise,smooth,clamp,lerp,rng} from '../motor/math.js';
import {NV,NC,CS,HALF} from './terreno.js';
import {Geo} from '../motor/geo.js';
import {AREAL,BAIA,RANCHO,relevoRegioes,materialRegioes,distRio,distAreal} from './regioes.js';
export const ZONAS=[
 {id:'obra',nome:'Canteiro de obras',x:0,z:0,r:48,y:2,g:120,spawn:[0,-6,0]},
 {id:'base',nome:'Base e estacionamento',x:-86,z:62,r:54,y:3,g:200,spawn:[-70,40,2.4]},
 {id:'mina',nome:'Mineração',x:168,z:-140,r:62,y:6,g:60,spawn:[128,-118,2.2]},
 {id:'escavacao',nome:'Área de escavação',x:112,z:92,r:48,y:2.5,g:0,spawn:[84,74,1]},
 {id:'livre',nome:'Construção livre',x:-142,z:-128,r:58,y:3.5,g:0,spawn:[-118,-104,-2.4]}];
export const ESTRADAS=[[[0,-2],[-28,18],[-52,34],[-78,42],[-96,46]],[[20,-10],[60,-38],[92,-78],[128,-112],[150,-128]],[[22,14],[54,40],[84,70],[104,86]],[[-24,-16],[-60,-52],[-92,-92],[-122,-112]],[[104,86],[150,60],[186,0],[190,-60],[170,-112]],[[-96,46],[-168,30],[-192,-40],[-172,-96],[-140,-118]]];
export const LOCAIS={posto:[-112,40],oficina:[-118,78],galpao:[-74,94],britador:[134,-146]};
export function relevo(x,z){let h=fbm(x*.0085+40,z*.0085+12,4)*22-8+(fbm(x*.05,z*.05,2)-.4)*1.6;const d=Math.max(Math.abs(x),Math.abs(z))/HALF;const m=smooth(.72,1,d);return Math.max(h,.5)+m*m*(46+60*fbm(x*.02+7,z*.02+3,4));}
export async function gerarMapa(T,prog=()=>{}){const H=T.H,M=T.M;
 for(let j=0;j<NV;j++){const z=j*CS-HALF;for(let i=0;i<NV;i++){const x=i*CS-HALF,k=j*NV+i;let h;
   // ruído avaliado a cada 2 células e interpolado
   if((i&1)===0&&(j&1)===0)h=relevo(x,z);else{H[k]=0;continue;}
   let g=0;for(const a of ZONAS){const d=Math.hypot(x-a.x,z-a.z)+(vnoise(x*.08,z*.08)-.5)*9;const w=1-smooth(a.r,a.r+34,d);if(w>0){h=lerp(h,a.y,w);}}
   H[k]=h;}
  if(j%128===0){prog(j/NV*.55);await 0;if(typeof requestAnimationFrame==='function')await new Promise(r=>setTimeout(r));}}
 // interpolação das células ímpares
 for(let j=0;j<NV;j+=2)for(let i=1;i<NV;i+=2){const k=j*NV+i;H[k]=(H[k-1]+H[Math.min(k+1,H.length-1)])/2;}
 for(let j=1;j<NV-1;j+=2)for(let i=0;i<NV;i++){const k=j*NV+i;H[k]=(H[k-NV]+H[k+NV])/2;}
 prog(.65);
 // cava da mineração em bancadas e monte de terra
 const mina=ZONAS[2];for(let j=0;j<NV;j++)for(let i=0;i<NV;i++){const x=i*CS-HALF,z=j*CS-HALF,k=j*NV+i;let d=Math.hypot(x-mina.x-16,(z-mina.z+10)*1.15)+(vnoise(x*.12,z*.12)-.5)*5;if(d<46){const ang=Math.atan2(z-mina.z+10,x-mina.x-16);let dep=0;for(const r of[42,31,20])dep+=4*(1-smooth(r-4.6,r,d));
   const da=Math.abs(((ang-2.5)+9.4248)%6.28318-3.14159);const rampa=clamp((44-d)/30,0,1)*12,w=1-smooth(.16,.34,da);dep=lerp(dep,rampa,w);H[k]-=dep;}
  const e=Math.hypot(x-138,z-104);if(e<20)H[k]+=5.5*(1-smooth(2,19,e+vnoise(x*.3,z*.3)*3));}
 {const y={areal:Math.max(3,relevo(AREAL.x,AREAL.z+45)),rancho:relevo(RANCHO.x,RANCHO.z)};for(let j=0;j<NV;j++)for(let i=0;i<NV;i++){const k=j*NV+i;H[k]=relevoRegioes(i*CS-HALF,j*CS-HALF,H[k],y);}}
 prog(.75);
 // materiais de superfície: R terra exposta, G cascalho/estrada, B rocha, A grama
 for(let j=0;j<NV;j++)for(let i=0;i<NV;i++){const k=j*NV+i,x=i*CS-HALF,z=j*CS-HALF,m=k*4;const n=fbm(x*.06+3,z*.06+8,2);const gx=H[k]-H[k+(i<NC?1:-1)],gz=H[k]-H[k+(j<NC?NV:-NV)],sl=Math.hypot(gx,gz)/CS;let a=clamp(1.25-sl*1.1,0,1)*(n>.25?1:smooth(.1,.25,n)),r=1-a,b=clamp(sl-.75,0,1)*.9+(H[k]>34?smooth(34,50,H[k])*.8:0),g=0;
  for(const q of ZONAS){const d=Math.hypot(x-q.x,z-q.z)+(vnoise(x*.15,z*.15)-.5)*14;const w=1-smooth(q.r-12,q.r+4,d);if(w<=0)continue;if(q.id==='livre'){a=lerp(a,1,w);r=1-a;b*=1-w;}else{a*=1-w;r=Math.max(r,w);g=Math.max(g,w*q.g/255);b=q.id==='mina'?Math.max(b,w*(.45+.35*vnoise(x*.09,z*.09))):b*(1-w);if(q.id==='escavacao')b=w*.06;}}
  M[m]=r*255;M[m+1]=g*255;M[m+2]=clamp(b,0,1)*255;M[m+3]=a*255;}
 prog(.85);
 for(const e of ESTRADAS){const P=[];for(let s=0;s<e.length-1;s++){const p0=e[Math.max(0,s-1)],p1=e[s],p2=e[s+1],p3=e[Math.min(e.length-1,s+2)],n=Math.ceil(Math.hypot(p2[0]-p1[0],p2[1]-p1[1])/1.2);for(let q=0;q<n;q++){const t=q/n,c=a=>.5*(2*p1[a]+(p2[a]-p0[a])*t+(2*p0[a]-5*p1[a]+4*p2[a]-p3[a])*t*t+(3*p1[a]-p0[a]-3*p2[a]+p3[a])*t*t*t);P.push([c(0),c(1)]);}}
  let Y=P.map(p=>T.height(p[0],p[1]));for(let it=0;it<60;it++)Y=Y.map((y,i)=>i===0||i===Y.length-1?y:(Y[i-1]+Y[i]*2+Y[i+1])/4);
  const best=new Map();P.forEach((p,q)=>{const R=10,i0=T.ci(p[0]-R),i1=T.ci(p[0]+R),j0=T.ci(p[1]-R),j1=T.ci(p[1]+R);for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const d=Math.hypot(i*CS-HALF-p[0],j*CS-HALF-p[1]);if(d>R)continue;const k=j*NV+i,o=best.get(k);if(!o||d<o[0])best.set(k,[d,Y[q]]);}});
  for(const[k,[d,y]]of best){const w=1-smooth(4.2,10,d);H[k]=lerp(H[k],y+.04*Math.cos(clamp(d,0,4)*.8),w);const i=k%NV,j=k/NV|0,wn=d+(vnoise(i*.2,j*.2)-.5)*2.2,c=1-smooth(3.4,4.8,wn);if(c>0){const m=k*4;M[m]=Math.max(M[m],c*255);M[m+1]=Math.max(M[m+1],c*(170+50*vnoise(i*.5,j*.5)));M[m+3]*=1-c;M[m+2]*=1-c;}}}
 // tom de terra mínimo em todo o mapa: abaixo dele o material é areia
 for(let j=0;j<NV;j++)for(let i=0;i<NV;i++){const m=(j*NV+i)*4;if(M[m+2]<30)M[m+2]=30;const q=materialRegioes(i*CS-HALF,j*CS-HALF);if(q)for(let c=0;c<4;c++)M[m+c]=q[c];}
 T.finalize();prog(1);}
// --- construções e objetos fixos --------------------------------------------------
const col=(x,z,hx,hz,y0,y1,ry=0)=>({x,z,hx,hz,y0,y1,ry});
export function construirObjetos(T){const E=[],C=[];
 const novo=(x,z,ry,f,y)=>{const g=new Geo();g.smoothBlob=0;const Y=y??T.height(x,z);f(g);const c=Math.cos(ry),s=Math.sin(ry);E.push({pos:[x,Y,z],ry,geo:g});return(lx,lz,hx,hz,y0,y1)=>C.push(col(x+lx*c+lz*s,z-lx*s+lz*c,hx,hz,Y+y0,Y+y1,ry));};
 // Galpão de máquinas (aberto na frente)
 {const a=novo(...LOCAIS.galpao,Math.PI,g=>{g.mat('floor').box(30,.3,22,0,0,0,{b:.05});g.mat('wallB').box(.25,7,22,-15,3.5,0).box(.25,7,22,15,3.5,0).box(30,7,.25,0,3.5,-11);g.mat('zinc');for(let i=-14;i<=14;i+=1)g.box(.08,6.6,.08,i,3.6,-11.2,{b:0});for(let z=-10;z<=10;z+=1)for(const s of[-1,1])g.box(.08,6.6,.08,s*15.2,3.6,z,{b:0});
   g.mat('steel');for(const z of[-10.6,-3.6,3.6,10.6]){for(const s of[-1,1])g.box(.35,7,.35,s*14.6,3.5,z);g.box(29.4,.35,.25,0,7.1,z);for(const s of[-1,1])g.box(15.1,.22,.22,s*7.3,8.1,z,{rz:-s*.14});for(let i=-12;i<=12;i+=4)g.box(.12,1.9-Math.abs(i)*.14,.12,i,7.95-Math.abs(i)*.05,z,{b:0});}
   g.mat('zinc');for(const s of[-1,1])g.box(15.7,.12,23,s*7.7,8.35,0,{rz:-s*.14});g.mat('yellow').box(30.4,1.3,.2,0,7.6,11.1);g.label(12,1.1,[0,0,.5,.125],[0,7.6,11.22]);g.mat('wood');for(let i=0;i<4;i++)g.box(2.4,.1,.7,-11+i*3.2,1.1,-10.2).box(2.2,.9,.5,-11+i*3.2,.6,-10.2);g.mat('red').box(1.2,1.5,.6,8,.9,-10.2).box(1.2,1.5,.6,9.5,.9,-10.2);g.mat('blue').cyl(.35,1,'y',11,.65,-9.8).cyl(.35,1,'y',11.9,.65,-9.8);g.mat('lampW');for(const x of[-8,0,8])for(const z of[-5,5])g.box(1.8,.12,.35,x,7,z);});a(-15,0,.25,11,0,8);a(15,0,.25,11,0,8);a(0,-11,15,.5,0,8);a(0,11.4,0,0,0,0);}
 // Oficina
 {const a=novo(...LOCAIS.oficina,Math.PI/2,g=>{g.mat('floor').box(18,.3,16,0,0,0,{b:.05});g.mat('wall').box(.3,5.5,12,-9,2.75,-2).box(.3,5.5,12,9,2.75,-2).box(18,5.5,.3,0,2.75,-8);g.mat('roof').box(19,.25,17,0,5.6,0);g.mat('steel').box(.3,5.4,.3,-8.8,2.7,7.6).box(.3,5.4,.3,8.8,2.7,7.6).box(.3,5.4,.3,0,2.7,7.6);g.mat('red').box(18.4,1,.2,0,5.2,8.55);g.label(8,.85,[0,.125,.5,.25],[0,5.2,8.67]);g.mat('yellow').box(.18,4.2,.18,-5,2.1,-6).box(.18,.18,3,-5,4.2,-4.6);g.mat('steel').box(4,1,.8,4,.65,-7.2);g.mat('rubber');for(let i=0;i<4;i++)g.cyl(.6,.38,'y',-7.4,.35+i*.4,-6.6,{n:14});g.mat('lampW').box(2,.1,.3,-4,5.4,0).box(2,.1,.3,4,5.4,0);});a(-9,-2,.3,6,0,6);a(9,-2,.3,6,0,6);a(0,-8,9,.4,0,6);}
 // Posto de combustível
 {const a=novo(...LOCAIS.posto,0,g=>{g.mat('concrete').box(16,.24,12,0,0,0,{b:.08});g.mat('white').box(14,.7,9,0,6,0,{b:.1});g.mat('green').box(14.2,.35,9.2,0,6,0,{b:.05});g.label(6,.62,[0,.25,.5,.375],[0,6,4.63]);g.label(6,.62,[0,.25,.5,.375],[0,6,-4.63],Math.PI);g.mat('zinc');for(const x of[-5,5])g.cyl(.22,6,'y',x,3,0);for(const x of[-5,5]){g.mat('concrete2').box(1.6,.3,4,x,.2,0);for(const z of[-1.2,1.2]){g.mat('green').box(.7,1.7,.55,x,1.15,z,{b:.06});g.mat('black').box(.5,.4,.58,x,1.6,z);g.mat('hose').tube([[x+.36,1.4,z],[x+.6,.7,z],[x+.45,.5,z+.2],[x+.38,1.2,z+.25]],.035);}}g.mat('lampW').box(3,.05,.5,-3.5,5.63,0).box(3,.05,.5,3.5,5.63,0);
   g.mat('white').cyl(1.4,7,'z',0,2,-9,{n:20});g.mat('steel').box(.3,1.2,2.4,0,.4,-11).box(.3,1.2,2.4,0,.4,-7);});a(-5,0,.9,2.1,0,2.2);a(5,0,.9,2.1,0,2.2);a(0,-9,1.5,3.6,0,3.5);}
 // Estacionamento: meio-fio e placa
 {novo(-84,44,0,g=>{g.mat('yellow');for(let i=0;i<=10;i++)g.box(.14,.05,8,-22+i*5,.02,0,{b:0});},3.02);}
 // Escritório em contêineres
 for(const[x,z,r,c,n]of[[-34,30,.5,'blue',0],[-29,27.2,.5,'white',0],[26,-36,0,'orange',0],[34,-36,0,'green',0]]){const a=novo(x,z,r,g=>{g.mat(c).box(6,2.6,2.44,0,1.42,0,{b:.04});for(let i=0;i<22;i++)g.box(.1,2.2,.05,-2.8+i*.267,1.42,1.23,{b:0}).box(.1,2.2,.05,-2.8+i*.267,1.42,-1.23,{b:0});g.mat('steel');for(const X of[-2.95,2.95])for(const Z of[-1.17,1.17])g.box(.16,2.66,.16,X,1.42,Z);g.mat('glass').box(1.3,.9,.06,1.4,1.7,1.27);g.mat('white').box(.85,2,.06,-1.2,1.2,1.27);g.mat('wood').box(1.2,.12,.8,-1.2,.1,1.7);});a(0,0,3,1.22,0,2.8);}
 // Edifício em construção
 {const a=novo(-6,24,.06,g=>{g.mat('concrete').box(20,.35,12,0,.1,0,{b:.03});for(let f=0;f<3;f++){const y=.2+f*3.2;if(f<2)g.mat('concrete').box(20,.28,12,0,y+3.15,0,{b:.03});g.mat('concrete2');for(const x of[-9.4,-3.1,3.1,9.4])for(const z of[-5.4,0,5.4]){const h=f<2?3.1:(x<0?2.6:.5);g.box(.5,h,.5,x,y+h/2,z,{b:.03});if(f===2){g.mat('ramp');for(const q of[-.15,.15])for(const w of[-.15,.15])g.cyl(.02,1,'y',x+q,y+h+.4,z+w,{n:5,b:.002});g.mat('concrete2');}}}
   g.mat('roof');for(let r=0;r<7;r++)for(let i=0;i<12;i++)g.box(.48,.2,.16,-9+i*.5+(r%2)*.24,.42+r*.21,-5.8,{b:0});g.mat('wood2');for(let i=0;i<6;i++)g.box(.08,3,.08,4+i,1.8,3,{b:0});g.mat('yellow');for(const y of[2,4,6.2])for(const z of[-6.8,-7.8])g.tube([[-10,y,z],[10,y,z]],.03,5);for(let i=0;i<=8;i++)for(const z of[-6.8,-7.8])g.tube([[-10+i*2.5,0,z],[-10+i*2.5,7,z]],.03,5);g.mat('wood');for(const y of[2,4])g.box(20,.06,.95,0,y-.05,-7.3,{b:0});});a(0,-1,10,7,0,8);}
 // Materiais do canteiro
 {let a=novo(20,16,.3,g=>{g.mat('concrete');for(let r=0;r<3;r++)for(let i=0;i<4-r;i++){const x=-2.1+i*1.4+r*.7,y=.7+r*1.2;g.cyl(.68,3.6,'z',x,y,0,{n:18,b:.02});g.mat('black').cyl(.5,3.62,'z',x,y,0,{n:16,b:.01}).mat('concrete');}});a(0,0,2.9,1.8,0,3);
  a=novo(-22,-8,0,g=>{g.mat('wood2');for(let l=0;l<5;l++)for(let i=0;i<6;i++)g.box(4.4,.12,.28,0,.2+l*.16,-.9+i*.36,{b:.01});g.mat('wood').box(.15,.14,2.2,-1.4,.07,0).box(.15,.14,2.2,1.4,.07,0);});a(0,0,2.3,1.1,0,1);
  a=novo(-22,-13,.1,g=>{g.mat('roof');for(let l=0;l<6;l++)g.box(1.1,.18,1.1,0,.25+l*.19,0,{b:.01}).box(1.1,.18,1.1,1.5,.25+l*.19,.1,{b:.01});g.mat('wood').box(1.2,.14,1.2,0,.07,0).box(1.2,.14,1.2,1.5,.07,.1);});a(.75,0,1.4,.6,0,1.4);
  a=novo(22,6,-.2,g=>{g.mat('ramp');for(let i=0;i<14;i++)g.cyl(.03,8,'z',-.5+i*.08,.15+(i%3)*.06,0,{n:5,b:.004});});}
 // Britador (recebe material da mina)
 {const a=novo(...LOCAIS.britador,.6,g=>{g.mat('steel');for(const x of[-2.2,2.2])for(const z of[-2.2,2.2])g.box(.3,3,.3,x,1.4,z);g.mat('orange');for(const s of[-1,1]){g.box(.15,1.9,5.2,s*2.35,3.35,0,{rz:-s*.35});g.box(5.2,1.9,.15,0,3.35,s*2.35,{rx:s*.35});}g.mat('trim').box(2.6,1.8,2.6,0,1.9,0,{b:.08});g.mat('steel').cyl(.8,.4,'x',1.6,1.9,0,{n:20});g.mat('black').box(1.1,.14,9,0,3.1,-6,{rx:.32});g.mat('yellow').box(.12,.3,9,.62,3.1,-6,{rx:.32}).box(.12,.3,9,-.62,3.1,-6,{rx:.32});g.mat('steel').box(.2,4,.2,.6,1.9,-9).box(.2,4,.2,-.6,1.9,-9);g.label(2.6,.65,[0,.375,.5,.5],[2.62,3.6,0],Math.PI/2);});a(0,0,2.3,2.3,0,2.6);a(0,-6,.7,4,0,4);}
 // Placas das zonas
 ZONAS.forEach((z,i)=>{const[sx,sz,sr]=z.spawn,x=sx+Math.cos(sr)*6.5,w=sz-Math.sin(sr)*6.5;const a=novo(x,w,sr+Math.PI,g=>{g.mat('steel').cyl(.07,3,'y',-1.3,1.5,0,{n:8}).cyl(.07,3,'y',1.3,1.5,0,{n:8});g.mat('yellow').box(3.6,1,.08,0,2.6,0);g.label(3.4,.85,[.5,i*.125,1,(i+1)*.125],[0,2.6,.05]);g.label(3.4,.85,[.5,i*.125,1,(i+1)*.125],[0,2.6,-.05],Math.PI);});a(0,0,1.5,.12,0,3.1);});
 // Barreiras na entrada e torres de luz
 for(const[x,z,r]of[[-15,8,.6],[-12.4,9.8,.6],[14,2,-.4],[16.6,3.1,-.4]]){const a=novo(x,z,r,g=>{g.mat('concrete').ext([[-.3,0],[.3,0],[.3,.12],[.12,.4],[.08,.85],[-.08,.85],[-.12,.4],[-.3,.12]],2.6);});a(0,0,1.3,.3,0,.85);}
 for(const[x,z]of[[16,-18],[-18,-20],[-60,70],[118,-128]]){const a=novo(x,z,.4,g=>{g.mat('yellow').box(1.6,1.1,1,0,.8,0,{b:.06});g.mat('rubber').cyl(.35,1.3,'x',0,.35,0);g.mat('steel').cyl(.06,6,'y',0,4.2,0,{n:8}).box(1.8,.1,.1,0,7.1,0);g.mat('lampW');for(const q of[-.7,-.25,.25,.7])g.box(.36,.28,.12,q,7.1,.1);});a(0,0,.8,.6,0,2);}
 // Baia de areia do canteiro (aberta para o sul)
 {const a=novo(BAIA.x,BAIA.z,0,g=>{g.mat('concrete').box(13,1.5,.35,0,.75,5.4).box(.35,1.5,11,-6.5,.75,0).box(.35,1.5,11,6.5,.75,0);g.mat('yellow').box(13.05,.14,.37,0,1.46,5.4).box(.37,.14,11,-6.5,1.46,0).box(.37,.14,11,6.5,1.46,0);g.mat('steel').cyl(.07,3.4,'y',-1.6,1.7,5.7,{n:8}).cyl(.07,3.4,'y',1.6,1.7,5.7,{n:8});g.mat('yellow').box(3.9,1.3,.08,0,2.9,5.6);g.label(1.7,1.13,[.25,.875,.375,.9583],[0,2.9,5.55],Math.PI);g.label(1.7,1.13,[.25,.875,.375,.9583],[0,2.9,5.65]);});a(0,5.4,6.6,.2,0,1.5);a(-6.5,0,.2,5.5,0,1.5);a(6.5,0,.2,5.5,0,1.5);}
 // Rancho velho escondido
 {const a=novo(RANCHO.x,RANCHO.z,.78,g=>{g.mat('wood');for(let i=0;i<16;i++)if(i!==6&&i!==11)g.box(.5,3.4+((i*7)%3)*.08,.08,-4.1+i*.55,1.7,-4.4,{b:0});for(const s of[-1,1])for(let i=0;i<15;i++)if((i+s)%7)g.box(.08,3.4,.5,s*4.4,1.7,-4+i*.56,{b:0,rz:i===4?.06:0});g.mat('bark');for(const x of[-4.4,4.4])for(const z of[-4.4,0,4.3])g.box(.25,3.7,.25,x,1.85,z);g.box(9.2,.25,.25,0,3.6,4.3);g.mat('roof');for(const s of[-1,1])g.box(5.2,.1,10,s*2.45,4.2,0,{rz:-s*.28});g.mat('wood2').box(1.2,1,1.2,-3.2,.5,-3.4).box(1,.8,1,-3.2,1.4,-3.3,{ry:.4});g.mat('rubber').cyl(.5,.3,'y',3.4,.15,-3.5).cyl(.5,.3,'y',3.4,.46,-3.4);});a(0,-4.4,4.5,.15,0,4);a(-4.4,0,.15,4.4,0,4);a(4.4,0,.15,4.4,0,4);}
 return{E,C};}
export function gerarArvores(T){const R=rng(77),A=[];let t=0;while(A.length<900&&t++<14000){const x=(R()*2-1)*(HALF-8),z=(R()*2-1)*(HALF-8);if(T.mat(x,z,3)<150||T.mat(x,z,1)>20)continue;if(fbm(x*.02+50,z*.02+9,2)<.36)continue;if(ZONAS.some(q=>Math.hypot(x-q.x,z-q.z)<q.r+5)||Math.abs(distRio(x,z))<13||distAreal(x,z)<40||Math.hypot(x-RANCHO.x,z-RANCHO.z)<16)continue;if(ESTRADAS.some(e=>e.some((p,i)=>{const q=e[i+1];if(!q)return false;const dx=q[0]-p[0],dz=q[1]-p[1],s=clamp(((x-p[0])*dx+(z-p[1])*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(x-p[0]-dx*s,z-p[1]-dz*s)<11;})))continue;A.push({x,z,y:T.height(x,z)-.1,s:.7+R()*.8,ry:R()*6.28,t:R()<.2?1:0,c:R(),fall:0,fx:0,fz:0});}
 // mata fechada entre o canteiro e o areal e em volta do rancho
 const mais=(n,f)=>{let k=0,g=0;while(k<n&&g++<n*30){const[x,z]=f();if(Math.hypot(x,z)<57||distAreal(x,z)<41||Math.hypot(x-RANCHO.x,z-RANCHO.z)<15||T.mat(x,z,1)>20||A.some(a=>Math.abs(a.x-x)<2.6&&Math.abs(a.z-z)<2.6))continue;k++;A.push({x,z,y:T.height(x,z)-.1,s:.8+R()*.8,ry:R()*6.28,t:0,c:R(),fall:0,fx:0,fz:0});}};
 mais(170,()=>[-38+R()*104,-58-R()*86]);mais(75,()=>{const a=R()*6.28,d=16+R()*28;return[RANCHO.x+Math.cos(a)*d,RANCHO.z+Math.sin(a)*d];});return A;}
