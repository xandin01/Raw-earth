// Máquina jogável: motor, transmissão, hidráulica, ferramentas e carga
import {clamp,lerp,approach,smooth,add,sub,mul,mad,dot,cross,len,norm,qrot,qaxis,fromQP,mmul,trs,tp,td,itp,ident,rad} from '../motor/math.js';
import {Corpo,resolver,G} from '../fisica/corpo.js';
import {montar,CORES,ACESS} from './modelos.js';
export const DENS=1650;
let seq=1;
export class Maquina extends Corpo{
 constructor(tipo,o={}){const d=montar(tipo,o.acess);super(d.massa,d.box.hx*2,2.4,d.box.hz*2);this.id=o.id??seq++;this.tipo=tipo;this.cor=o.cor||CORES[0][1];this.acess={cacamba:'padrao',giro:true,luz:false,peso:false,...o.acess};this.motor=false;this.rpm=0;this.temp=32;this.comb=.85;this.horas=120+Math.floor(Math.random()*900);this.dano=0;this.marcha=1;this.lento=false;this.modo=0;this.farol=false;this.buzina=false;this.vibra=false;this.vt=[0,0];this.st=0;this.partida=0;this.hid=0;this.carr=0;this.acordada=true;this.parada=0;this.entr={ace:0,freio:0,dir:0,esq:0,dirE:0,acts:{}};this.trilha=[0,0];this.montarDef(d);}
 montarDef(d){this.d=d;const ant=this.acts||{};this.acts={};for(const a of d.acts)this.acts[a.id]={v:clamp(ant[a.id]?.v??a.v0,a.min,a.max),vel:0,cmd:0,def:a};this.nos=d.nodes.map(n=>({p:[...n.p],rx:n.rx,ry:n.ry,rz:n.rz,m:ident()}));this.ct=d.contacts.map(c=>({x:0,spin:0,off:0,ant:null}));this.k=d.contacts.map(c=>d.massa*G/(d.contacts.filter(e=>e.drv!=='P').length*c.d));
  this.cargas=d.tools.map((t,i)=>t.tipo==='cacamba'?{vol:Math.min(this.cargas?.[i]?.vol||0,t.cap),tint:this.cargas?.[i]?.tint||40,ant:null}:{ant:null});
  if(d.leito&&(!this.leito||this.leito.cap!==d.leito.cap)){const L=d.leito;this.leito={h:new Float32Array(L.nx*L.nz),tint:40,vol:0,cap:L.cap,ver:1};}this.atualizarNos();}
 reconfigurar(ac){this.acess={...this.acess,...ac};this.montarDef(montar(this.tipo,this.acess));this.setMass(this.d.massa);}
 colocar(x,z,ry,T){this.tele=this.teleR=true;const n=T?T.normal(x,z):[0,1,0],y=T?T.height(x,z):0;const ax=cross([0,1,0],n),l=len(ax),q1=l>1e-4?qaxis(mul(ax,1/l),Math.asin(clamp(l,-1,1))):[0,0,0,1],q2=qaxis([0,1,0],ry);const a=q1,b=q2;this.q=[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];this.pos=add([x,y+.03,z],qrot(this.q,this.d.com));this.v=[0,0,0];this.w=[0,0,0];this.acordada=true;this.parada=0;this.vt=[0,0];this.atualizarNos();for(const c of this.cargas)c.ant=null;return this;}
 no(n){return this.nos[this.d.idx[n]].m;}
 get frente(){return qrot(this.q,[0,0,1]);}
 get vLong(){return dot(this.v,this.frente);}
 get kmh(){return Math.abs(this.vLong)*3.6;}
 get massaCarga(){let v=0;for(const c of this.cargas)v+=c.vol||0;if(this.leito)v+=this.leito.vol;return v*DENS;}
 ponto(no,p){return tp(this.no(no),p);}
 ang(id){const a=this.acts[id];let v=a.v;if(a.def.comp)v-=this.acts[a.def.comp].v;return v;}
 atualizarNos(){const d=this.d,B=fromQP(this.q,sub(this.pos,qrot(this.q,d.com)));
  for(const id in this.acts){const a=this.acts[id],e=a.def;for(const nn of[e.node,e.node2]){if(!nn)continue;const n=this.nos[d.idx[nn]];if(e.ax==='y')n.p[1]=d.nodes[d.idx[nn]].p[1]+a.v;else n[e.ax]=(e.off||0)+e.sg*this.ang(id);}}
  if(d.drive.artic){this.nos[d.idx.frente].ry=this.st/2;this.nos[d.idx.tras].ry=-this.st/2;}
  if(d.idx.tampa!==undefined)this.nos[d.idx.tampa].rx=Math.min(this.acts.bascula.v*1.5,rad(70));
  d.contacts.forEach((c,i)=>{if(!c.node)return;const n=this.nos[d.idx[c.node]];n.p[1]=d.nodes[d.idx[c.node]].p[1]+this.ct[i].off;n.rx=this.ct[i].spin;if(c.st)n.ry=this.st*c.st;});
  for(const t of d.tracks){const s=this.trilha[t.lado==='E'?0:1]/(t.h/2);for(const r of t.rodas)this.nos[d.idx[r]].rx=s;}
  {const A=this.entr.acts,e=this.entr,N=n=>this.nos[d.idx[n]],mv=(n,x,z)=>{const q=d.idx[n]===undefined?null:N(n);if(q){q.rx=lerp(q.rx,x*.3,.25);q.rz=lerp(q.rz,z*.3,.25);}};
   if(d.modos){const r=this.modo===1;mv('alavE',r?-(A.tbraco||0):0,r?-(A.tgiro||0):0);mv('alavD',r?(A.tlanca||0):0,r?(A.tcacamba||0):0);mv('alavF',r?0:-(A.elev||0),r?0:(A.frontal||0));const k=smooth(0,1,this.banK??=this.modo),b=N('banco');b.ry=Math.PI*k;b.p[2]=d.nodes[d.idx.banco].p[2]-.2*k;}
   else{const f=e.esq||e.dirE?(e.esq+e.dirE)/2:0;mv('alavE',(A.braco||0)+f,(A.giro||0)+(e.dirE-e.esq)*.5);mv('alavD',-(A.lanca||A.elev||A.barra||A.bascula||0),(A.cacamba||A.inclina||A.circulo||0));}
   if(d.idx.guidao!==undefined)N('guidao').ry=this.st;if(d.idx.volante!==undefined)N('volante').rz=-this.st*1.7;}
  for(let i=0;i<d.nodes.length;i++){const n=this.nos[i],p=d.nodes[i].par;const l=trs(n.p,n.rx,n.ry,n.rz);mmul(p===null?B:this.nos[d.idx[p]].m,l,n.m);}}
 // --- motor e hidráulica a 60 Hz ---
 tick(dt,W){const d=this.d,e=this.entr,M=d.motor;
  if(this.partida>0){this.partida-=dt;this.rpm=220+Math.random()*60;if(this.partida<=0){this.motor=true;}}
  const on=this.motor,pf=on?(1-.45*this.dano)*(this.temp>108?.6:1):0;this.pf=pf;
  let dem=0;for(const id in this.acts)dem+=Math.abs(e.acts[id]||0);dem=Math.min(1,dem*.55);const tra=Math.min(1,Math.max(Math.abs(e.ace),Math.abs(e.esq),Math.abs(e.dirE)));
  const cargaAlvo=clamp(Math.max(dem*.55+(this.resist||0)*.5,tra*(.3+Math.min(.7,(this.esforco||0)))),0,1);this.carr=approach(this.carr,on?cargaAlvo:0,dt*2);
  if(on){let alvo=lerp(M.lenta,M.max,Math.max(dem*.85,tra))*(1-.12*this.carr);if(d.leve){const x=clamp(Math.abs(this.vLong)/d.drive.v[1],0,.999)*5,g=Math.floor(x);alvo=lerp(M.lenta,M.max,clamp(e.ace*.22+(g?.36:0)+(x-g)*(g?.42:.6),0,1));}this.rpm=lerp(this.rpm,alvo,1-Math.exp(-dt*(alvo>this.rpm?2.6:1.9)));const cons=(.12+.88*this.carr)*(this.rpm/M.max);if(!W.cfg.infinito)this.comb-=cons*dt*(M.kw*.25/M.tanque)/3600*9;if(this.comb<=0){this.comb=0;this.desligar(W);}this.horas+=dt/3600*6;}
  else if(this.partida<=0)this.rpm=approach(this.rpm,0,dt*900);
  if(d.modos)this.banK=approach(this.banK??0,this.modo,dt*1.9);
  const tAlvo=on?78+this.carr*34+(this.dano*14):28;this.temp+=(tAlvo-this.temp)*dt*(on?.012+.02*(this.temp<75):.006);
  const amp=clamp((this.rpm-M.lenta*.6)/(M.max-M.lenta*.6),0,1)*pf;
  // atuadores com aceleração, amortecimento no fim de curso e divisão de vazão
  const ant={};let tot=0,mov=0;for(const id in this.acts)tot+=Math.abs(e.acts[id]||0);const div=tot>2?2/tot:1,freia=1/(1+(this.resist||0)*1.7);
  for(const id in this.acts){const a=this.acts[id],f=a.def;ant[id]=a.v;let c=this.nivel&&(id==='lanca'||id==='barra')?0:clamp(e.acts[id]||0,-1,1);const peso=f.ax==='rx'&&c>0?1/(1+this.massaCarga/d.massa*1.1):1;let al=c*f.sp*(.35+.65*amp)*(amp>0?1:0)*div*peso*freia;if(f.ax==='rx'&&c<0&&!f.comp)al*=1.12;
   const dist=al>0?f.max-a.v:a.v-f.min,vm=Math.sqrt(2*f.ac*Math.max(0,dist));al=clamp(al,-vm,vm);const acc=f.ac*(id==='giro'?1/(1+this.massaCarga/d.massa):1);const v0=a.vel;a.vel=approach(a.vel,al,acc*dt);a.v+=a.vel*dt;if(a.v<=f.min){a.v=f.min;a.vel=Math.max(0,a.vel);}if(a.v>=f.max){a.v=f.max;a.vel=Math.min(0,a.vel);}
   if(id==='giro'&&this.acordada){const dv=a.vel-v0;this.w=mad(this.w,qrot(this.q,[0,1,0]),-dv*.32);if(Math.abs(a.v)>6.2832)a.v-=Math.sign(a.v)*6.2832;}
   mov=Math.max(mov,Math.abs(a.vel)/f.sp);}
  this.movH=mov;if(mov>.01)this.acordar();this.hid=lerp(this.hid,on?clamp(.12+mov*.45+(this.resist||0)*.6,0,1):0,dt*6);
  const st=d.drive.st;if(st){const vv=this.vLong**2,mx=Math.min(st,(d.drive.lat||2.6)*(d.box.hz*1.35)/Math.max(vv,.5));this.st=approach(this.st,clamp(e.dir,-1,1)*mx,dt*(d.leve?2.4:on?.95:.35));}
  if(this.nivel)this.nivelar(dt,W,amp);
  this.atualizarNos();this.ferramentas(dt,W,ant);if(this.leito)this.moverLeito(dt,W);}
 // lâmina automática: 1 mantém o corte reto; 2 procura o degrau à frente e abre uma rampa de 15% no meio dele (vale nos dois sentidos)
 bordaLam(){const t=this.d.tools.find(x=>x.tipo==='lamina'),m=this.no(t.node);return mul(add(tp(m,t.A),tp(m,t.Bb)),.5);}
 porNivel(n,T){const C=this.bordaLam(),f=this.frente,l=Math.hypot(f[0],f[2])||1,fx=f[0]/l,fz=f[2]/l,h=d=>T.height(C[0]+fx*d,C[2]+fz*d),y=h(.6);this.nivel=n;this.ref={x:C[0],z:C[2],y,fx,fz};if(n!==2)return true;
  for(let d=1;d<45;d+=.4){if(Math.abs(h(d)-y)<.6)continue;const y1=h(d+5),meio=(y+y1)/2,s=Math.sign(y1-y);if(Math.abs(y1-y)<.6)continue;let q=0;while(q<d+5&&(h(q)-meio)*s<0)q+=.2;Object.assign(this.ref,{meio,q,s,lo:Math.min(y,y1),hi:Math.max(y,y1)});return true;}
  this.nivel=1;return false;}
 nivelar(dt,W,amp){const id=this.acts.lanca?'lanca':'barra',a=this.acts[id],R=this.ref,T=W.T;if(!R)return;this.atualizarNos();const C=this.bordaLam(),v=a.v,f=this.frente;a.v=v+.01;this.atualizarNos();const g=(this.bordaLam()[1]-C[1])/.01;a.v=v;this.atualizarNos();if(Math.abs(g)<.2)return;
  const c=clamp(this.entr.acts[id]||0,-1,1);if(c){const o=c*Math.sign(g)*.3*dt;R.y+=o;if(R.s){R.meio+=o;R.lo+=o;R.hi+=o;}}
  const d=(C[0]-R.x)*R.fx+(C[2]-R.z)*R.fz,ch=T.height(C[0]+f[0]*.5,C[2]+f[2]*.5);let y=R.s?clamp(R.meio+(d-R.q)*R.s*.15,R.lo,R.hi):R.y;y=Math.max(y,ch-.4);if(this.vLong<-.12)y=Math.max(y,ch)+.35;
  a.vel=0;a.v=clamp(v+clamp((y-C[1])/g,-a.def.sp*2.2*dt*amp,a.def.sp*2.2*dt*amp),a.def.min,a.def.max);}
 ligar(W){if(this.motor||this.partida>0)return true;if(this.comb<=0){W.aviso('Sem combustível. Abasteça no posto ou nas opções.');return false;}this.partida=1.15;W.som('partida',this);this.acordar();return true;}
 desligar(W){if(this.motor)W.som('desliga',this);this.motor=false;this.partida=0;this.vibra=false;this.nivel=0;}
 acordar(){this.acordada=true;this.parada=0;}
 voltar(ant){for(const id in this.acts){this.acts[id].v=ant[id];this.acts[id].vel=0;}this.atualizarNos();}
 ferramentas(dt,W,ant){const d=this.d,T=W.T;let resist=0;const vivo=this.acordada;
  d.tools.forEach((t,ix)=>{const c=this.cargas[ix],m=this.no(t.node);
   if(t.tipo==='cacamba'){const P=tp(m,t.T),K=tp(m,t.K),Wd=td(m,[1,0,0]),open=td(m,t.abre),dente=td(m,t.dente),gh=T.height(P[0],P[2]),sob=P[1]<gh+.03||K[1]<T.height(K[0],K[2])+.03;
    const mv=c.ant?sub(P,c.ant):[0,0,0],ml=len(mv),cap=t.cap*1.1-c.vol;if(vivo&&sob&&!W.semSolo&&!(cap<t.cap*.12&&(mv[1]>ml*.3||(this.entr.acts.lanca||this.entr.acts.tlanca||this.entr.acts.elev||0)>.1))){const cava=dot(mv,dente)*1.2+dot(mv,open)>-ml*.15;const press=ml<.0006||(!cava&&mv[1]<-ml*.75);const r=T.cut(P,K,Wd,t.w,{cava:cava&&ml>.0006,cap,rate:t.rate*(dt*60)*clamp(ml*60/.5,.1,1.4),mv:cava?dente:mv,ahead:cava?.5:.75,press});
     if(r.vol>0){c.tint=(c.tint*c.vol+r.tint*r.vol)/(c.vol+r.vol);c.vol+=r.vol;}if(r.total>.002)W.terraMexida(P,r.total,r.tint);this.reacao(r.res,P,dt,ant,W,r.n);resist=Math.max(resist,clamp(r.res*2+(r.total>0?r.total*6:0),0,1));c.sob=true;}else c.sob=false;c.ant=P;
    // retenção conforme a inclinação
    if(c.vol>0){const ret=t.cap*1.1*t.ret(open[1]),ex=c.vol-ret;if(ex>.0005&&!(sob&&open[1]>-.5)){let q=Math.min(c.vol,Math.max(ex*dt*4.5,Math.min(ex,dt*t.cap*.4)));c.vol-=q;if(c.vol<.002){q+=c.vol;c.vol=0;}const n=q>.02?3:q>.008?2:1;for(let i=0;i<n;i++){const L=tp(m,[(Math.random()-.5)*t.w*.85,t.lab[1],t.lab[2]]);W.soltar(L,add(this.vel(L),[(Math.random()-.5)*.5,-.4,(Math.random()-.5)*.5]),q/n,c.tint);}this.despejando=.2;}}}
   else if(t.tipo==='lamina'&&vivo&&!W.semSolo){const A=tp(m,t.A),B=tp(m,t.Bb),C=mul(add(A,B),.5),w=len(sub(B,A)),Wd=mul(sub(B,A),1/w);const fw=norm([td(m,[0,0,1])[0],0,td(m,[0,0,1])[2]]),v=this.vel(C),vf=dot(v,fw);let res=0;
    const r=T.cut(C,mad(C,fw,-.1),Wd,w,{cava:false,cap:0,rate:t.rate*(dt*60)*clamp(vf/.4,0,1.3),mv:fw,ahead:.5,side:-Wd[1]*0,press:vf<.02});res=r.res;
    if(r.total>.002)W.terraMexida(C,r.total,r.tint);if(r.n)this.reacao(res,C,dt,ant,W,r.n);
    // arrasto da leira na frente da lâmina
    let vol=0;const q=Math.ceil(w/.5);for(let i=0;i<q;i++){const s=((i+.5)/q-.5)*w;for(const a of[.35,.85,1.35]){const x=C[0]+Wd[0]*s+fw[0]*a,z=C[2]+Wd[2]*s+fw[2]*a;vol+=clamp(T.height(x,z)-(C[1]+Wd[1]*s),0,t.alt*1.2)*.25;}}
    if(vf>.02){const F=Math.min(vol*DENS*G*.58+res*3e4,this.m*9);this.impulso(mul(fw,-F*dt),[C[0],this.pos[1]-.3,C[2]]);resist=Math.max(resist,clamp(vol/(w*t.alt*.9),0,1));}c.frente=vol;}
   else if(t.tipo==='rompedor'){const P=tp(m,t.T),gh=T.height(P[0],P[2]),cont=P[1]<gh+.06;this.golpe=false;if(vivo&&cont&&!W.semSolo){this.reacao(Math.max(0,gh-P[1]-.25),P,dt,ant,W,1);if(this.vibra&&this.motor){this.golpe=true;T.break(P[0],P[2],t.r,.0065);resist=.7;if(Math.random()<.4)W.poeira(P,[0,1,0],T.mat(P[0],P[2],2),.6);}}}
   else if(t.tipo==='escar'&&vivo&&!W.semSolo){for(const p of t.pts){const P=tp(m,p),gh=T.height(P[0],P[2]),dp=gh-P[1];if(dp>.05&&Math.abs(this.vLong)>.05){T.break(P[0],P[2],.25,.02*Math.min(1,Math.abs(this.vLong)));const F=Math.min(dp,.6)*26e3*(T.mat(P[0],P[2],2)/255+.6);this.impulso(mul(this.frente,-Math.sign(this.vLong)*F*dt),[P[0],this.pos[1]-.2,P[2]]);resist=Math.max(resist,.75);if(Math.random()<.1)W.poeira(P,[0,.5,0],T.mat(P[0],P[2],2),.5);}}}
   else if(t.tipo==='rolo'&&vivo&&Math.abs(this.vLong)>.05&&!W.semSolo){const P=tp(m,t.p);T.compact(P[0],P[2],norm(td(m,[1,0,0])),t.w,(this.vibra&&this.motor?.035:.008)*(t.pe?1.5:1));}});
  this.resist=lerp(this.resist||0,resist,.25);
  if(mov(this)&&vivo)this.bloqueioBraco(W,ant);}
 // solo reage contra a ferramenta: pode erguer a máquina ou travar o cilindro
 reacao(res,P,dt,ant,W,n){if(res<.02)return;const F=Math.min((res-.02)*1.6e6*(this.m/22000),this.m*G*.5);const v=this.vel(P);this.impulso([0,Math.max(0,F-v[1]*this.m*4)*dt,0],P);if(res>.09)this.voltar(ant);}
 bloqueioBraco(W,ant){const pts=()=>{const ps=[];for(const t of this.d.tools)if(t.tipo==='cacamba')ps.push(this.ponto(t.node,t.T),this.ponto(t.node,[t.w/2,t.K[1],t.K[2]]),this.ponto(t.node,[-t.w/2,t.K[1],t.K[2]]),this.ponto(t.node,[0,0,0]));return ps;};const ps=pts();if(!ps.length)return;const h=W.bateBraco(this,ps);if(!h){this.hd=0;return;}
  // volta tudo e libera só as juntas que não aprofundam o contato
  const nv={},vl={};for(const id in this.acts){nv[id]=this.acts[id].v;vl[id]=this.acts[id].vel;}this.voltar(ant);const h0=W.bateBraco(this,pts());let d0=h0?h0.d:0;for(const id in nv){if(nv[id]===ant[id])continue;this.acts[id].v=nv[id];this.atualizarNos();const t=W.bateBraco(this,pts()),d=t?t.d:0;if(d>d0-(d0>0?1e-5:0)&&t)this.acts[id].v=ant[id];else{this.acts[id].vel=vl[id];d0=d;}}this.atualizarNos();this.resist=Math.max(this.resist,.6);
  if(!this.bateu)W.som('metal',this,.5);this.bateu=.3;if(h.d>.12)this.v=mad(this.v,h.n,.12);}
 // --- dinâmica do veículo (subpassos) ---
 passo(dt,W){const d=this.d,e=this.entr,T=W.T;if(!this.acordada){return;}
  const mc=this.massaCarga,M=d.massa+mc+(this.extra||0);if(Math.abs(M-this.m)>1)this.setMass(M);
  this.v[1]-=G*dt;let tq=[0,0,0];const pes=(no,m,p)=>{const r=sub(this.ponto(no,p),this.pos);tq[0]+=r[2]*m*G;tq[2]-=r[0]*m*G;};for(const n in d.pesos)pes(n,...d.pesos[n]);if(d.tipo==='escavadeira')pes('giro',8200,[0,.8,-1.35]);if(d.tipo==='escavrodas')pes('giro',6800,[0,.75,-1.25]);if(d.tipo==='mini')pes('giro',1250,[0,.45,-.75]);
  this.cargas.forEach((c,i)=>{if(c.vol>.01)pes(d.tools[i].node,c.vol*DENS,d.tools[i].lab);});if(this.leito&&this.leito.vol>.05)pes('bascula',this.leito.vol*DENS,[0,.4,d.leito.l/2]);if(this.amarrada)pes('base',this.extra,[0,1.2,-1.4]);
  this.w=add(this.w,this.iinv([-tq[0]*-1*dt,0,tq[2]*dt]));
  if(d.moto){// equilíbrio: inclina para dentro da curva e apoia no pezinho quando parada
   const f=this.frente,L=qrot(this.q,[1,0,0]),v=this.vLong,sol=this!==W.ativa||W.pe,al=sol?-.09:-clamp(Math.atan(v*v*Math.tan(this.st)/(1.4*G)),-.62,.62),er=al-Math.asin(clamp(L[1],-1,1)),wf=dot(this.w,f);this.w=mad(this.w,f,(er*90-wf*17)*dt);if(!this.noChao)this.w=mad(this.w,L,-dot(this.w,L)*dt*1.5);}
  if(d.leve&&!d.moto&&up1(this.q)>.1){// peso do piloto ajuda a segurar em saltos e rampas
   const f=this.frente,L=qrot(this.q,[1,0,0]),k=this.noChao>1?9:22;this.w=mad(this.w,f,(-Math.asin(clamp(L[1],-1,1))*k-dot(this.w,f)*3)*dt);if(this.noChao<2)this.w=mad(this.w,L,(Math.asin(clamp(f[1],-1,1))*8-dot(this.w,L)*2.5)*dt);}
  const up=qrot(this.q,[0,1,0]),fb=this.frente,vl=this.vLong,DR=d.drive,pf=this.pf||0,nd=d.contacts.filter(c=>c.drv&&c.drv!=='P').length;
  // alvo de velocidade da transmissão
  const vmax=this.lento?DR.v[0]:DR.v[1];let alvo=[0,0],Fm=0,freio=e.freio,livre=false;
  if(DR.t==='esteira'){alvo=[clamp(e.esq,-1,1)*vmax*(pf>0),clamp(e.dirE,-1,1)*vmax*(pf>0)];for(const i of[0,1])this.vt[i]=approach(this.vt[i],alvo[i],dt*2.2);Fm=DR.F*Math.max(pf,.0);if(pf===0)Fm=0;}
  else{const s=this.marcha;const lim=vmax*(s<0?DR.re||.45:1);if(e.ace>.02&&s!==0&&pf>0&&!(freio>.1)){alvo=[s*lim,s*lim];Fm=DR.F*e.ace*pf;this.vt=[vl,vl];}else if(freio>.05||Math.abs(vl)<.35||s===0&&Math.abs(vl)<.1){alvo=[0,0];this.freando=1;}else livre=true;}
  if(up[1]<.35){alvo=[0,0];this.vt=[0,0];Fm=0;}const Pot=DR.P*pf,Fp=Math.min(Fm,Pot/Math.max(Math.abs(vl),.6));const cs=[];let som=0;this.noChao=0;
  d.contacts.forEach((c,i)=>{const s=this.ct[i];let p=c.p;if(c.act){p=[p[0],p[1]+this.acts[c.act].v-.14,p[2]];}if(c.art){const a=c.art*this.st/2,z=p[2]-d.artZ;p=[p[0]*Math.cos(a)+z*Math.sin(a),p[1],d.artZ-p[0]*Math.sin(a)+z*Math.cos(a)];}
   const P=add(this.pos,qrot(this.q,sub(p,d.com)));let a=DR.t==='esteira'?0:c.st?this.st*c.st:c.art?c.art*this.st/2:0;const f0=qrot(this.q,[Math.sin(a),0,Math.cos(a)]);let best=-1e9,sf=null,bx=0;const r=c.r;for(const t of r>.2?[-.72,-.36,0,.36,.72]:[0]){const x=P[0]+f0[0]*t*r,z=P[2]+f0[2]*t*r,S=W.superficie(x,z,P[1]-r*.2,this),h=S.h+Math.sqrt(r*r-t*t*r*r)-r;if(h>best){best=h;sf=S;bx=t*r;}}
   const x=best-(P[1]-r-c.d*(c.drv==='P'?0:1));if(x>0&&sf.m)sf.m.acordar();if(x<=0){s.x=0;s.off=-c.d*.8;s.vis=lerp(s.vis||0,s.off,.1);s.off=s.vis;return;}this.noChao++;
   const C=[P[0]+f0[0]*bx,best,P[2]+f0[2]*bx],vP=sf.m?sub(this.vel(C),sf.m.vel(C)):this.vel(C),n=sf.n;const k=this.k[i]*(c.drv==='P'?2.5:1),vn=dot(vP,n),mi=this.m/d.contacts.length;let F=k*Math.min(x,c.d*3)+Math.max(0,x-c.d*3)*k*3-vn*Math.sqrt(k*mi)*1.1;F=clamp(F,0,this.m*G*2.2);s.off=clamp(x-c.d,-c.d,c.d*2.5);s.vis=s.off;
   const f=norm(mad(f0,n,-dot(f0,n))),sd=cross(n,f);const lz=sf.m?0:T.loose(C[0],C[2]),vlo=dot(vP,f);const lado=c.drv==='E'?0:c.drv==='D'?1:vl>=0?0:1;let vt=0,lim=1e9,lv=false,res=0;
   if(c.drv==='P'){vt=0;}else if(DR.t==='esteira'){vt=this.vt[c.drv==='E'?0:1];lim=(Math.abs(vt)>.01||Math.abs(vlo)>.02&&pf>0?Math.max(Fp,this.m*G*.25)/nd*2:this.m*G)*dt;}
   else if(freio>.05){lim=this.m*G*.75*Math.max(freio,.0)/d.contacts.length*dt;}else if(livre){lv=true;}else if(alvo[0]!==0){if(c.drv){vt=alvo[0];lim=Fp/nd*dt;if(Math.sign(vt)===Math.sign(vlo)&&Math.abs(vlo)>Math.abs(vt))lim*=.15;}else lv=true;}
   const jn=F*dt;const rr=.018+Math.min(lz,.5)*.3+(sf.m?0:(T.mat(C[0],C[2],3)/255)*.018);res=jn*rr*(DR.t==='esteira'?.6:1);if(Math.abs(vlo)>.05&&!sf.m)this.impulso(mul(f,-Math.sign(vlo)*Math.min(res,Math.abs(vlo)*this.m/d.contacts.length*.5)),C);
   cs.push({P:C,n,f,s:sd,jn,mu:c.mu*(lz>.15?.82:1),lat:c.lat,vt,lim,livre:lv,res:res*1.2,out:sf.m||null});
   const giro=DR.t==='esteira'?vt:(Math.abs(alvo[0])>0&&c.drv&&Math.abs(vlo)<.3?vlo:vlo);s.spin+=giro/r*dt;if(s.spin>6.2832||s.spin<-6.2832)s.spin%=6.2832;
   if(!sf.m&&Math.abs(vlo)>.15&&(W.quadro+i)%4===0){for(const q of c.w>.5?[-.3,.1,.3]:[-.12,.12])T.rut(C[0]+sd[0]*q,C[2]+sd[2]*q,Math.min(1,jn/dt/30000));if(Math.random()<Math.abs(vlo)*.02)W.poeira([C[0],C[1]+.1,C[2]],[-f[0]*.6,.5,-f[2]*.6],T.mat(C[0],C[2],2),.35+Math.abs(vlo)*.06);}});
  // carroceria encostando no terreno
  const b=d.box;for(const x of[-b.hx,b.hx])for(const z of[b.zc-b.hz,b.zc+b.hz])for(const y of[b.y0,b.y1]){const P=add(this.pos,qrot(this.q,sub([x,y,z],d.com)));const S=W.superficie(P[0],P[2],P[1],this),pen=S.h-(S.m?0:Math.min(T.loose(P[0],P[2]),1)*.9)-P[1];if(pen>0&&pen<1.5){const v=this.vel(P);cs.push({P,n:S.n,f:norm(mad(fb,S.n,-dot(fb,S.n))),s:norm(cross(S.n,fb)),jn:clamp(this.m*G*(pen*7)-dot(v,S.n)*this.m*1.6,0,this.m*G*1.5)*dt,mu:.35,lat:.35,vt:0,lim:1e9});}}
  resolver(this,cs,dt);this.esforco=clamp(cs.reduce((a,k)=>a+Math.abs(k.af||0),0)/dt/(DR.F*.8),0,1);
  for(const i of[0,1])this.trilha[i]+=this.vt[i]*dt;
  const am=Math.exp(-dt*.25);this.w=mul(this.w,am);this.integrar(dt);
  const mx=T.H?HLIM:0;for(const i of[0,2])if(Math.abs(this.pos[i])>mx){this.pos[i]=Math.sign(this.pos[i])*mx;this.v[i]=0;}
  const gy=T.height(this.pos[0],this.pos[2]);if(this.pos[1]<gy-.6){this.pos[1]=gy+d.com[1];this.v=[0,0,0];}
  const cal=len(this.v)<.03&&len(this.w)<.03&&!e.ace&&!e.esq&&!e.dirE;this.parada=cal?this.parada+dt:0;if(this.parada>1.2&&(this!==W.ativa||W.pe)&&!this.amarrada){this.acordada=false;this.v=[0,0,0];this.w=[0,0,0];this.hRef=gy;}}
 // --- carga do leito: grade de alturas que escoa conforme a inclinação ---
 noLeito(P){if(!this.leito)return null;const L=this.d.leito,p=itp(this.no(L.node),P);const x=p[0],z=p[2]-L.z;if(Math.abs(x)>L.w/2||z<0||z>L.l)return null;const i=clamp((x/L.w+.5)*L.nx|0,0,L.nx-1),j=clamp(z/L.l*L.nz|0,0,L.nz-1),h=this.leito.h[j*L.nx+i]+L.y;return p[1]<h+.08&&p[1]>-.6?[i,j]:null;}
 addLeito(i,j,v,t){const L=this.d.leito,S=this.leito,A=L.w*L.l/L.nx/L.nz;S.h[j*L.nx+i]+=v/A;S.tint=(S.tint*S.vol+t*v)/(S.vol+v);S.vol+=v;S.ver++;S.mexe=60;this.acordar();}
 moverLeito(dt,W){const L=this.d.leito,S=this.leito,phi=this.acts.bascula.v;if(S.vol<=0||(!(S.mexe>0)&&phi<.02))return;S.mexe--;const{nx,nz,w,l}=L,dx=w/nx,dz=l/nz,A=dx*dz,s=Math.sin(phi),c=Math.cos(phi),h=S.h,lim=.62;let mv=0;const m=this.no(L.node);
  for(let it=0;it<2;it++)for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*nx+i;if(h[k]<=0)continue;for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,b=j+dj;if(a<0||a>=nx||b>=nz)continue;const dd=di?dx:dz;if(b<0){if(phi<.08)continue;const df=h[k]*c+dz*s+.25-lim*dz*.9;if(df>0&&s>.35){const q=Math.min(h[k],df*.16);h[k]-=q;S.vol-=q*A;W.soltar(tp(m,[(i+.5)*dx-w/2,L.y+.1,-.12]),add(this.v,[0,-.3,0]),q*A,S.tint);this.despejando=.2;mv=1;}continue;}
    const o=b*nx+a,df=(h[k]-h[o])*c-dj*dz*s-lim*dd*Math.max(.15,c);if(df>.002){const q=Math.min(h[k],df*.22);h[k]-=q;h[o]+=q;mv=1;}}
   const ex=h[k]-(L.h+(L.sob??.62));if(ex>0){h[k]-=ex;S.vol-=ex*A;const sd=i<nx/2?-1:1;W.soltar(tp(m,[sd*(w/2+.2),L.y+L.h+.1,(j+.5)*dz]),td(m,[sd*.8,0,0]),ex*A,S.tint);mv=1;}}
  if(S.vol<.0005){h.fill(0);S.vol=0;}if(mv){S.mexe=30;S.ver++;}}
 salvar(){const a={};for(const k in this.acts)a[k]=this.acts[k].v;return{id:this.id,tipo:this.tipo,cor:this.cor,acess:this.acess,pos:this.pos,q:this.q,acts:a,comb:this.comb,temp:this.temp,horas:this.horas,dano:this.dano,cargas:this.cargas.map(c=>c.vol?[c.vol,c.tint]:0),leito:this.leito?{h:[...this.leito.h].map(x=>+x.toFixed(3)),tint:this.leito.tint,vol:this.leito.vol}:null,marcha:this.marcha};}
 static carregar(s){const m=new Maquina(s.tipo,{id:s.id,cor:s.cor,acess:s.acess});m.pos=[...s.pos];m.q=[...s.q];for(const k in s.acts)if(m.acts[k])m.acts[k].v=s.acts[k];Object.assign(m,{comb:s.comb,temp:s.temp,horas:s.horas,dano:s.dano});s.cargas?.forEach((c,i)=>{if(c&&m.cargas[i]){m.cargas[i].vol=c[0];m.cargas[i].tint=c[1];}});if(s.leito&&m.leito){m.leito.h.set(s.leito.h);m.leito.tint=s.leito.tint;m.leito.vol=s.leito.vol;m.leito.ver++;}m.atualizarNos();return m;}
}
const HLIM=300,up1=q=>qrot(q,[0,1,0])[1];
const mov=m=>m.movH>.005;
