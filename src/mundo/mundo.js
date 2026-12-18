// Mundo: terreno, máquinas, obstáculos, torrões de terra, árvores e colisões
import {clamp,add,sub,mul,mad,dot,len,norm,cross,qrot,tp,td,itp,smooth} from '../motor/math.js';
import {Terreno,HALF} from './terreno.js';
import {gerarMapa,construirObjetos,gerarArvores,LOCAIS,ZONAS} from './mapa.js';
import {BAIA,RANCHO,AREAL,AGUA,distRio,distAreal,gerarPedras} from './regioes.js';
import {Objetivos} from '../jogo/objetivos.js';
import {sat,dentro} from '../fisica/corpo.js';
import {Maquina} from '../maquinas/maquina.js';
import {CORES} from '../maquinas/modelos.js';
export const DT=1/60,MAXT=520;
export const PECAS={bloco:{nome:'Bloco de concreto',hx:.8,hy:.4,hz:.4},muro:{nome:'Placa de muro',hx:1.5,hy:1.1,hz:.1},cone:{nome:'Cone',hx:.2,hy:.38,hz:.2,leve:1},barreira:{nome:'Barreira',hx:1.3,hy:.43,hz:.3},tubo:{nome:'Tubo de concreto',hx:.7,hy:.68,hz:1.8},viga:{nome:'Pilar de concreto',hx:.25,hy:1.6,hz:.25},laje:{nome:'Laje',hx:2,hy:.12,hz:2},conteiner:{nome:'Contêiner',hx:3,hy:1.3,hz:1.22},cerca:{nome:'Cerca',hx:1.5,hy:.6,hz:.06},poste:{nome:'Poste de luz',hx:.15,hy:3,hz:.15}};
export class Mundo{
 constructor(){this.T=new Terreno();this.maquinas=[];this.fixos=[];this.pecas=[];this.tor=[];this.arv=[];this.cfg={infinito:false,dureza:1};this.quadro=0;this.ativa=null;this.efeitos=null;this.ouvir=null;this.avisar=null;this.britado=0;this.hora=9.5;this.objVer=0;this.O=new Objetivos();this.pedras=[];}
 async gerar(p){await gerarMapa(this.T,p);const o=construirObjetos(this.T);this.estr=o.E;this.fixos=o.C;this.arv=gerarArvores(this.T);this.arvBase=this.arv.map(a=>({...a}));this.pedraBase=gerarPedras();this.porPedras();const[bx,bz]=LOCAIS.britador;this.brit={x:bx,z:bz,ry:.6,hx:2.5,hz:2.5,y:this.T.height(bx,bz)+3.4};}
 porPedras(L){this.pedras=this.pedraBase.map((p,i)=>{const q=L?.[i],x=q?q[0]:p.x,z=q?q[1]:p.z;return{x,z,y:this.T.height(x,z),r:p.r,s:p.s,x0:p.x,z0:p.z,vx:0,vz:0,rol:q?q[2]:0,dir:q?q[3]:p.s*6,m:p.r**3*6800};});}
 // nível da água no ponto, ou null fora do rio
 agua(x,z){return Math.abs(distRio(x,z))<13&&this.T.height(x,z)<AGUA?AGUA:null;}
 // pedras soltas: empurradas por carroceria, lâmina ou caçamba, com atrito e peso próprios
 moverPedras(dt){for(const p of this.pedras){let perto=false;for(const m of this.maquinas){if(!m.acordada||Math.abs(m.pos[0]-p.x)+Math.abs(m.pos[2]-p.z)>15)continue;perto=true;for(const o of this.formas(m)){if(o.y0>p.y+p.r*1.55||o.y1<p.y)continue;const c=Math.cos(o.ry),s=Math.sin(o.ry),dx=p.x-o.x,dz=p.z-o.z,X=dx*c-dz*s,Z=dx*s+dz*c,cx=clamp(X,-o.hx,o.hx),cz=clamp(Z,-o.hz,o.hz);let nx=X-cx,nz=Z-cz,d=Math.hypot(nx,nz),pen;if(d>p.r)continue;if(d<1e-4){const ax=o.hx-Math.abs(X),az=o.hz-Math.abs(Z);if(ax<az){nx=Math.sign(X)||1;nz=0;pen=ax+p.r;}else{nx=0;nz=Math.sign(Z)||1;pen=az+p.r;}}else{nx/=d;nz/=d;pen=p.r-d;}
     const n=[nx*c+nz*s,0,-nx*s+nz*c],P=[o.x+cx*c+cz*s,m.pos[1],o.z-cx*s+cz*c],v=o.v||m.vel(P),vn=(v[0]-p.vx)*n[0]+(v[2]-p.vz)*n[2],lim=.55*p.m*9.81*dt;
     const parado=Math.hypot(p.vx,p.vz)<.02,j=Math.max(0,vn)/(1/m.m+1/p.m);const forte=m.m*9.81*.8*dt+m.m*Math.hypot(m.v[0],m.v[2])*.25;if(parado&&forte<lim){if(vn>0)m.v=mad(m.v,n,-vn);m.pos=mad(m.pos,n,-Math.min(pen,.08)*.6);continue;}
     p.vx+=n[0]*j/p.m;p.vz+=n[2]*j/p.m;m.v=mad(m.v,n,-j/m.m);p.x+=n[0]*Math.min(pen,.2)*.7;p.z+=n[2]*Math.min(pen,.2)*.7;if(vn>.5)this.som('pedra',m,clamp(vn/3,.3,1));}}
   const v=Math.hypot(p.vx,p.vz);if(v<1e-4&&!perto){if((this.quadro+(p.s*60|0))%60===0)p.y=this.T.height(p.x,p.z);continue;}
   const N=this.T.normal(p.x,p.z),sl=Math.hypot(N[0],N[2])/N[1];if(sl>.6){p.vx+=N[0]*9.81*dt*.8;p.vz+=N[2]*9.81*dt*.8;}const a=Math.max(0,1-.5*9.81*dt/Math.max(v,1e-4));p.vx*=a;p.vz*=a;p.x=clamp(p.x+p.vx*dt,-HALF+6,HALF-6);p.z=clamp(p.z+p.vz*dt,-HALF+6,HALF-6);if(v>.05){p.rol+=v*dt/p.r;p.dir=Math.atan2(p.vx,p.vz);}
   for(const q of this.pedras){if(q===p)continue;const dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz),r=(p.r+q.r)*.9;if(d<r&&d>.01){const e=(r-d)/2;p.x+=dx/d*e;p.z+=dz/d*e;q.x-=dx/d*e;q.z-=dz/d*e;q.y=this.T.height(q.x,q.z);}}
   p.y=this.T.height(p.x,p.z);}}
 // carroceria mais ferramentas em contato
 formas(m){const r=this.caixas(m);for(const t of m.d.tools){if(t.tipo!=='lamina'&&t.tipo!=='cacamba')continue;const M=m.no(t.node),a=t.tipo==='lamina'?tp(M,t.A):tp(M,[t.w/2,t.T[1],t.T[2]]),b=t.tipo==='lamina'?tp(M,t.Bb):tp(M,[-t.w/2,t.T[1],t.T[2]]),k=t.tipo==='lamina'?mul(add(a,b),.5):tp(M,t.K),c=mul(add(mul(add(a,b),.5),k),.5),y=Math.min(a[1],k[1]),an=m['pf'+t.node],v=an?mul(sub(c,an),1/(this.dt||1/60)):[0,0,0];m['pf_'+t.node]=c;r.push({x:c[0],z:c[2],ry:Math.atan2(-(a[2]-b[2]),a[0]-b[0]),hx:Math.hypot(a[0]-b[0],a[2]-b[2])/2,hz:t.tipo==='lamina'?.22:Math.max(.25,Math.hypot(a[0]-k[0],a[2]-k[2])*.3),y0:y,y1:Math.max(a[1],k[1])+(t.alt||.7),v:len(v)<8?v:[0,0,0]});}return r;}
 molhar(dt){for(const m of this.maquinas){if(!m.acordada||m.presa)continue;const n=this.agua(m.pos[0],m.pos[2]);if(n===null){m.afogou=false;continue;}const f=n-(m.pos[1]-m.d.com[1]);if(f<.12)continue;const k=Math.exp(-dt*Math.min(f,2)*1.1);m.v[0]*=k;m.v[2]*=k;if(f>(m.d.leve?.85:1.35)&&m.motor){m.desligar(this);if(!m.afogou)this.aviso('O motor afogou. Use Pausa, Mapa e locais para tirar a máquina');m.afogou=true;}}}
 som(n,m,v=1){this.ouvir?.(n,m,v);}
 aviso(t){this.avisar?.(t);}
 poeira(p,v,tint,s){this.efeitos?.poeira(p,v,tint,s);}
 terraMexida(P,v,tint){this.mexeu=Math.min(1,(this.mexeu||0)+v*4);if(Math.random()<v*6)this.poeira([P[0],this.T.height(P[0],P[2])+.1,P[2]],[(Math.random()-.5),.6,(Math.random()-.5)],tint,.5);}
 frota(){this.maquinas=[];const add=(t,x,z,r,c,o)=>{const m=new Maquina(t,{cor:CORES[c][1],...o});m.colocar(x,z,r,this.T);this.maquinas.push(m);return m;};
  add('escavadeira',2,-14,0,0);const c=add('basculante',-4.6,-10.4,-1.5708,5);c.marcha=1;
  add('escavrodas',-101,44.2,0,0);add('retro',-96.3,44.2,0,0);add('trator',-91.3,44.2,0,0);add('carregadeira',-86.3,44.2,0,0);add('rolo',-81.3,44.2,0,1);add('motoniveladora',-76.3,44.2,0,0);add('mini',-71.4,44.2,0,1);add('prancha',-66.3,43.5,0,4);
  this.leves();for(const m of this.maquinas)m.atualizarNos();this.ativa=this.maquinas[0];}
 // veículos leves: também entram em jogos salvos antes de eles existirem
 leves(){if(!this.maquinas.some(m=>m.tipo==='fera')){const m=new Maquina('fera',{id:Math.max(0,...this.maquinas.map(m=>m.id))+1,cor:CORES[7][1]});m.colocar(RANCHO.x,RANCHO.z,.78,this.T);this.maquinas.push(m);}
  [['moto',7.5,1],['quadriciclo',9.8,2],['utv',12.8,3]].forEach(([t,x,c])=>{if(this.maquinas.some(m=>m.tipo===t))return;let z=-22;while(z>-60&&this.maquinas.some(m=>Math.hypot(m.pos[0]-x,m.pos[2]-z)<(m.d.leve?1.8:6)))z-=4;const m=new Maquina(t,{id:Math.max(0,...this.maquinas.map(m=>m.id))+1,cor:CORES[c][1]});m.colocar(x,z,0,this.T);this.maquinas.push(m);});}
 reiniciar(){this.T.reset();this.tor.length=0;this.pecas.length=0;this.objVer++;this.arv.forEach((a,i)=>Object.assign(a,this.arvBase[i],{fall:0,caindo:0}));this.britado=0;this.pe=null;this.O.zerar();this.porPedras();this.frota();}
 decks(self){return this.maquinas.filter(m=>m!==self&&m.d.deck);}
 superficie(x,z,y,self){const T=this.T;let h=T.height(x,z),n=null,dm=null;
  for(const m of this.maquinas){if(m===self||!m.d.deck||Math.abs(m.pos[0]-x)+Math.abs(m.pos[2]-z)>14)continue;const D=m.d.deck,b=m.no('base'),p=itp(b,[x,y,z]);if(Math.abs(p[0])<D.x+.1&&p[2]>D.z0&&p[2]<D.z1&&p[1]>D.y-.75){const H=tp(b,[p[0],D.y,p[2]])[1];if(H>h){h=H;n=td(b,[0,1,0]);dm=m;}}
   const R=m.d.rampa;if(m.acts.rampa.v<.5){const r=m.no(R.node),q=itp(r,[x,y,z]);if(Math.abs(q[0])<R.x+.1&&q[2]>-R.l&&q[2]<=.05&&q[1]>-.6){const H=tp(r,[q[0],.05,q[2]])[1];if(H>h){h=H;n=td(r,[0,1,0]);dm=m;}}}}
  for(const p of this.pecas){if(p.tipo!=='laje'&&p.tipo!=='bloco')continue;const t=p.col.y1;if(t>h&&y>t-.45&&dentro(p.col,x,z)){h=t;n=[0,1,0];dm=null;}}
  return{h,n:n||T.normal(x,z),m:dm};}
 caixas(m){const b=m.d.box,f=m.frente,ry=Math.atan2(f[0],f[2]),base=m.pos[1]-m.d.com[1],mk=(hx,z0,z1,y0,y1)=>{const c=m.ponto('base',[0,0,(z0+z1)/2]);return{x:c[0],z:c[2],ry,hx,hz:(z1-z0)/2,y0:base+y0,y1:base+y1};};const r=[mk(b.hx,b.zc-b.hz,b.zc+b.hz,b.y0,b.y1)];if(b.cab)r.push(mk(b.cab[0],b.cab[1],b.cab[2],b.y0,b.cab[3]));return r;}
 obst(){return this.pecas.length?this.fixos.concat(this.pecas.filter(p=>!PECAS[p.tipo].leve).map(p=>p.col)):this.fixos;}
 bateBraco(m,ps){for(const p of ps){const g=o=>{if(p[1]<o.y0||p[1]>o.y1)return null;const l=dentro(o,p[0],p[2]);if(!l)return null;const dx=o.hx-Math.abs(l[0]),dz=o.hz-Math.abs(l[1]),c=Math.cos(o.ry),s=Math.sin(o.ry);const n=dx<dz?[Math.sign(l[0])*c,0,-Math.sign(l[0])*s]:[Math.sign(l[1])*s,0,Math.sign(l[1])*c];return{n,d:Math.min(dx,dz)};};
   for(const o of this.obst()){const r=g(o);if(r)return r;}for(const k of this.maquinas){if(k===m||Math.abs(k.pos[0]-p[0])+Math.abs(k.pos[2]-p[2])>12)continue;for(const o of this.caixas(k)){const r=g(o);if(r){k.acordar();return r;}}}}return null;}
 colidir(m){const cx=this.caixas(m);
  const resp=(h,o,k)=>{const n=[h.n[0],0,h.n[1]],P=[h.p[0],m.pos[1],h.p[1]];let v=m.vel(P);if(k)v=sub(v,k.vel([P[0],k.pos[1],P[2]]));const vn=dot(v,n);const corr=Math.min(h.d,.25)*.35,f=k?k.m/(m.m+k.m):1;m.pos=mad(m.pos,n,corr*f);if(k){k.acordar();k.pos=mad(k.pos,n,-corr*(1-f));}if(vn<0){let me=m.meff(P,n);if(k){const K=[P[0],k.pos[1],P[2]];me=1/(1/me+1/k.meff(K,n));}const j=-vn*1.08*me,vt=mad(v,n,-vn),lt=len(vt);let J=mul(n,j);if(lt>.01)J=mad(J,vt,-Math.min(j*.3,lt*me*.5)/lt);m.impulso(J,P);if(k)k.impulso(mul(J,-1),[P[0],k.pos[1],P[2]]);const dv=-vn;if(dv>.35){this.som('batida',m,clamp(dv/4,.15,1));if(dv>1.2)m.dano=clamp(m.dano+(dv-1)*.03,0,1);}}};
  for(const a of cx){for(const o of this.obst()){if(Math.abs(o.x-a.x)+Math.abs(o.z-a.z)>a.hz+a.hx+o.hx+o.hz+1||o.y0>a.y1||o.y1<a.y0)continue;const h=sat(a,o);if(h)resp(h,o);}
   for(const k of this.maquinas){if(k===m||k.presa===m||m.presa===k)continue;if(Math.hypot(k.pos[0]-m.pos[0],k.pos[2]-m.pos[2])>14)continue;const ks=this.caixas(k),sobe=(p,c)=>{if(!p.d.deck||p.acts.rampa.v>.3&&c.pos[1]-c.d.com[1]<p.pos[1]-.2)return false;const l=itp(p.no('base'),c.pos);return Math.abs(l[0])<1.1&&l[2]<2.6;};if(sobe(k,m))ks.shift();if(sobe(m,k)&&a===cx[0])continue;for(const o of ks){if(o.y0>a.y1||o.y1<a.y0+.12)continue;const h=sat(a,o);if(h)resp(h,o,k);}}
   for(const t of this.arv){if(t.fall>0||Math.abs(t.x-a.x)>6||Math.abs(t.z-a.z)>6)continue;const l=dentro(a,t.x,t.z,.22*t.s);if(!l)continue;const v=Math.hypot(m.v[0],m.v[2]);if(m.m*Math.max(v,m.esforco*.8)>5200*t.s){t.caindo=1;t.fall=.01;const f=norm([t.x-m.pos[0],0,t.z-m.pos[2]]);t.fx=f[0];t.fz=f[2];m.v=mul(m.v,.8);this.som('arvore',m,1);this.objVer++;}else{const n=norm([m.pos[0]-t.x,0,m.pos[2]-t.z]),vn=dot(m.v,n);if(vn<0)m.v=mad(m.v,n,-vn);m.pos=mad(m.pos,n,.02);}}}
  for(const p of this.pecas)if(PECAS[p.tipo].leve&&!p.tomb){for(const a of cx)if(dentro(a,p.x,p.z,.15)&&p.y<a.y1){p.tomb=1;const f=norm([p.x-m.pos[0],0,p.z-m.pos[2]]);p.x+=f[0]*.6;p.z+=f[2]*.6;p.y=this.T.height(p.x,p.z);this.objVer++;}}}
 // torrões carregam volume real até o chão, o leito de um caminhão ou o britador
 soltar(p,v,vol,tint){if(vol<=0)return;if(this.tor.length>=MAXT){this.pousar(p,vol,tint);return;}this.tor.push({p:[...p],v:[...v],vol,tint,r:clamp(Math.cbrt(vol)*.62,.05,.26),a:Math.random()*6,k:Math.random()});}
 pousar(p,vol,tint){for(const m of this.maquinas)if(m.leito&&Math.abs(m.pos[0]-p[0])+Math.abs(m.pos[2]-p[2])<9){const L=m.d.leito,q=itp(m.no(L.node),p);if(Math.abs(q[0])<L.w/2&&q[2]>L.z&&q[2]<L.z+L.l&&q[1]>0){m.addLeito(clamp((q[0]/L.w+.5)*L.nx|0,0,L.nx-1),clamp((q[2]-L.z)/L.l*L.nz|0,0,L.nz-1),vol,tint);return;}}this.T.deposit(p[0],p[2],vol,tint,.4);}
 moverTor(dt){const T=this.T;for(let i=this.tor.length-1;i>=0;i--){const c=this.tor[i];c.v[1]-=9.81*dt;c.p=mad(c.p,c.v,dt);c.a+=dt*5;let fim=false;
   for(const m of this.maquinas){if(!m.leito||Math.abs(m.pos[0]-c.p[0])+Math.abs(m.pos[2]-c.p[2])>9)continue;const g=m.noLeito(c.p);if(g){m.addLeito(g[0],g[1],c.vol,c.tint);m.impulso([0,c.v[1]*c.vol*1650*.5,0],c.p);this.som('terra',m,.4);if(Math.random()<.25)this.poeira(c.p,[0,.4,0],c.tint,.6);fim=true;break;}}
   const B=this.brit;if(!fim&&c.p[1]<B.y&&c.p[1]>B.y-1.5&&dentro(B,c.p[0],c.p[2])){this.britado+=c.vol*1.65;fim=true;this.som('pedra',null,.5);if(Math.random()<.4)this.poeira(c.p,[0,.8,0],c.tint,.9);}
   if(!fim){const h=T.height(c.p[0],c.p[2]);if(c.p[1]<h+.02){T.deposit(c.p[0],c.p[2],c.vol,c.tint,.38);this.som('terra',null,.4);if(Math.random()<.22)this.poeira([c.p[0],h+.1,c.p[2]],[c.v[0]*.2,.5,c.v[2]*.2],c.tint,.7);fim=true;}}
   if(fim){this.tor[i]=this.tor[this.tor.length-1];this.tor.pop();}}}
 amarrar(p){if(p.presaM){const m=p.presaM;p.presaM=null;p.extra=0;p.amarrada=false;m.presa=null;m.rel=null;m.v=[...p.v];m.acordar();this.som('metal',p,.6);return'Carga liberada';}
  for(const m of this.maquinas){if(m===p||m.d.deck)continue;const l=itp(p.no('base'),m.pos);if(Math.abs(l[0])<1.1&&l[2]>-5.2&&l[2]<2.2&&l[1]>1&&l[1]<3.6){const f=m.frente,b=p.no('base');p.presaM=m;m.presa=p;p.extra=m.m;p.amarrada=true;m.rel={p:l,q:relQ(p.q,m.q)};m.desligar(this);for(const k in m.entr)if(k!=='acts')m.entr[k]=0;m.entr.acts={};this.som('metal',p,.8);return m.d.nome+' amarrada na prancha';}}return'Nenhuma máquina sobre a prancha';}
 passo(dt=DT){this.quadro++;this.dt=dt;const W=this;
  for(const m of this.maquinas){const at=m===this.ativa&&!this.pe;if(!at&&!m.automat){m.entr.ace=m.entr.esq=m.entr.dirE=0;m.entr.freio=1;m.entr.dir=0;m.entr.acts={};}
   if(!m.acordada&&(this.quadro+m.id*7)%40===0&&Math.abs(this.T.height(m.pos[0],m.pos[2])-m.hRef)>.04)m.acordar();
   if(m.bateu)m.bateu=Math.max(0,m.bateu-dt);if(m.despejando)m.despejando=Math.max(0,m.despejando-dt);if(at||m.motor||m.acordada||m.partida>0||m.rpm>0)m.tick(dt,W);}
  for(let s=0;s<2;s++)for(const m of this.maquinas)if(!m.presa)m.passo(dt/2,W);
  for(const m of this.maquinas){if(m.presa){const p=m.presa;m.pos=tp(p.no('base'),m.rel.p);m.q=mulQ(p.q,m.rel.q);m.v=[...p.v];m.atualizarNos();}else if(m.acordada&&len(m.v)>.01)this.colidir(m);}
  this.moverPedras(dt);for(const m of this.maquinas)for(const t of m.d.tools)m['pf'+t.node]=m['pf_'+t.node]||null,m['pf_'+t.node]=null;this.molhar(dt);this.O.passo(this);
  this.moverTor(dt);this.T.relax(this.orc||70);this.mexeu=(this.mexeu||0)*.93;
  for(const a of this.arv){if(a.fall>0&&a.fall<1){a.fall=Math.min(1,a.fall+dt*(.12+a.fall*1.5));this.objVer++;}}
  if(this.quadro%45===0)for(const a of this.arv)if(!a.fall&&Math.abs(this.T.height(a.x,a.z)-a.y-.1)>.7){a.fall=.01;a.fx=Math.random()-.5;a.fz=Math.random()-.5;const l=Math.hypot(a.fx,a.fz)||1;a.fx/=l;a.fz/=l;}}
 pecaCol(p){const d=PECAS[p.tipo];p.col={x:p.x,z:p.z,ry:p.ry,hx:d.hx,hz:d.hz,y0:p.y,y1:p.y+d.hy*2};return p;}
 porPeca(tipo,x,z,ry){const d=PECAS[tipo];let y=this.T.height(x,z);for(const p of this.pecas)if(dentro(p.col,x,z,-.02)&&p.col.y1>y)y=p.col.y1;const p=this.pecaCol({tipo,x,z,y,ry});this.pecas.push(p);this.objVer++;return p;}
 tirarPeca(x,z){let b=null,bd=9;for(const p of this.pecas){const d=Math.hypot(p.x-x,p.z-z)-p.y*.01;if(d<bd){bd=d;b=p;}}if(b){this.pecas.splice(this.pecas.indexOf(b),1);this.objVer++;}return b;}
 // ponto livre ao lado da máquina para o operador descer
 saida(m){const b=m.d.box,f=m.frente,ry=Math.atan2(f[0],f[2]),c=m.ponto(...m.d.cab),l=itp(m.no('base'),c),cz=clamp(l[2],b.zc-b.hz+.4,b.zc+b.hz-.4),L=b.hx+.75,o=[[L,cz],[-L,cz],[L,b.zc-b.hz],[-L,b.zc-b.hz],[0,b.zc-b.hz-.9],[0,b.zc+b.hz+.9],[L+1.5,cz],[-L-1.5,cz]];for(const[x,z]of o){const X=m.pos[0]+Math.cos(ry)*x+Math.sin(ry)*(z-m.d.com[2]),Z=m.pos[2]-Math.sin(ry)*x+Math.cos(ry)*(z-m.d.com[2]),h=this.superficie(X,Z,m.pos[1],m).h;if(this.livre(X,Z,h))return[X,h,Z,ry+(x>0?Math.PI/2:x<0?-Math.PI/2:0)];}return null;}
 solidos(x,z,y){const r=[];for(const o of this.obst())if(Math.abs(o.x-x)+Math.abs(o.z-z)<o.hx+o.hz+2&&o.y0<y+1.75&&o.y1>y+.35)r.push(o);for(const m of this.maquinas)if(Math.abs(m.pos[0]-x)+Math.abs(m.pos[2]-z)<14)for(const o of this.caixas(m))if(o.y0<y+1.75&&o.y1>y+.35)r.push(o);return r;}
 livre(x,z,y){return!this.solidos(x,z,y).some(o=>dentro(o,x,z,.3))&&!this.pedras.some(p=>Math.hypot(p.x-x,p.z-z)<p.r+.3)&&!this.arv.some(a=>!a.fall&&Math.hypot(a.x-x,a.z-z)<.5);}
 // máquina ao alcance de quem está a pé
 proxima(P){let b=null,bd=2.3;for(const m of this.maquinas){if(Math.hypot(m.pos[0]-P[0],m.pos[2]-P[2])>11)continue;for(const o of this.caixas(m)){const dx=P[0]-o.x,dz=P[2]-o.z,c=Math.cos(o.ry),s=Math.sin(o.ry),d=Math.hypot(Math.max(0,Math.abs(dx*c-dz*s)-o.hx),Math.max(0,Math.abs(dx*s+dz*c)-o.hz));if(d<bd&&Math.abs(m.pos[1]-P[1])<3.5){bd=d;b=m;}}}return b;}
 perto(m,loc,r){const[x,z]=LOCAIS[loc];return Math.hypot(m.pos[0]-x,m.pos[2]-z)<r;}
 desvirar(m){const f=m.frente;m.colocar(m.pos[0],m.pos[2],Math.atan2(f[0],f[2]),this.T);m.pos[1]+=.25;}
 get foco(){return this.pe||this.ativa;}
 salvar(){return{v:2,obj:this.O.salvar(),pedras:this.pedras.map(p=>[p.x,p.z,p.rol,p.dir]),pe:this.pe?[...this.pe.pos,this.pe.ry]:null,t:Date.now(),terra:this.T.serialize(),maq:this.maquinas.map(m=>m.salvar()),ativa:this.ativa?.id,pecas:this.pecas.map(p=>[p.tipo,p.x,p.y,p.z,p.ry,p.tomb||0]),arv:this.arv.map((a,i)=>a.fall>0?[i,a.fx,a.fz]:null).filter(Boolean),cfg:this.cfg,britado:this.britado,hora:this.hora};}
 carregar(s){this.pe=null;if(s.v<2)s={...s,arv:[],terra:converter(s.terra)};this.T.restore(s.terra);this.O.carregar(s.obj);this.porPedras(s.pedras);this.tor.length=0;this.maquinas=s.maq.map(Maquina.carregar);this.leves();this.ativa=this.maquinas.find(m=>m.id===s.ativa)||this.maquinas[0];this.pecas=s.pecas.map(([tipo,x,y,z,ry,tomb])=>this.pecaCol({tipo,x,y,z,ry,tomb}));this.arv.forEach((a,i)=>Object.assign(a,this.arvBase[i]));for(const[i,x,z]of s.arv)Object.assign(this.arv[i],{fall:1,fx:x,fz:z});this.cfg=s.cfg;this.T.hard=s.cfg.dureza;this.britado=s.britado;this.hora=s.hora;this.objVer++;}
}
// jogos salvos antes do rio e do areal: descarta células dessas regiões e ajusta o tom da terra
const converter=t=>{const{I,H,L,M}=t,o={I:[],H:[],L:[],M:[]};for(let a=0;a<I.length;a++){const x=I[a]%1537*.4-HALF,z=(I[a]/1537|0)*.4-HALF;if(Math.abs(distRio(x,z))<48||distAreal(x,z)<97||Math.hypot(x-RANCHO.x,z-RANCHO.z)<35)continue;o.I.push(I[a]);o.H.push(H[a]);o.L.push(L[a]);o.M.push(M[a*4],M[a*4+1],Math.max(30,M[a*4+2]),M[a*4+3]);}return{I:Int32Array.from(o.I),H:Float32Array.from(o.H),L:Float32Array.from(o.L),M:Uint8Array.from(o.M),moved:t.moved};};
const mulQ=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const relQ=(a,b)=>mulQ([-a[0],-a[1],-a[2],a[3]],b);
