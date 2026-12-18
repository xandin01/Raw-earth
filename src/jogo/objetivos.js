// Objetivos opcionais do mundo. Só observam o que acontece; nada aqui bloqueia o modo livre.
import {CS,NV,AREA} from '../mundo/terreno.js';
import {AREAL,BAIA,RANCHO,AGUA,distRio,distAreal} from '../mundo/regioes.js';
export const META=40;
export const OBJ=[['Abrir estrada até a areia','Saia do canteiro dirigindo o caminhão basculante e chegue ao areal, ao sul. O caminho tem mata e pedras, e a areia fica sobre um barranco: derrube e empurre. O trator de esteiras sobe o barranco: com "Lâmina: rampa" ligado, vá e volte no mesmo lugar e ele abre a passagem.'],['Transportar 40 t de areia','Carregue areia no areal e descarregue na baia de concreto do canteiro. Só conta areia dentro da baia.'],['Achar o veículo secreto','Tem um rancho velho escondido no mapa, com uma máquina parada dentro. Explore.'],['Atravessar o rio sem molhar','O rio corta o norte do mapa. Salte de uma margem à outra com uma rampa, ou aterre uma passagem.']];
export class Objetivos{
 constructor(){this.zerar();}
 zerar(){this.v=[false,false,false,false];this.areia=0;this.saiu=false;this.lado=0;this.molhou=false;this.maq=null;this.q=0;}
 salvar(){return{v:[...this.v],areia:this.areia,saiu:this.saiu};}
 carregar(s){this.zerar();if(s){this.v=s.v.map(Boolean);this.areia=s.areia||0;this.saiu=!!s.saiu;}}
 fim(i,W){if(this.v[i])return;this.v[i]=true;W.som('objetivo',null,1);W.aviso(i===2?'Você achou a Fera! Ela entrou na sua frota':'Objetivo concluído: '+OBJ[i][0]);W.aoConcluir?.(i);}
 passo(W){const m=W.ativa,c=W.maquinas.find(k=>k.tipo==='basculante');
  // 1. o caminhão precisa sair do canteiro e chegar rodando
  if(!this.v[0]&&c){if(c.tele)this.saiu=false;const d=Math.hypot(c.pos[0],c.pos[2]);if(d<50)this.saiu=true;if(this.saiu&&distAreal(c.pos[0],c.pos[2])<AREAL.r-5)this.fim(0,W);}if(c)c.tele=false;
  // 3. rancho escondido
  const f=W.foco;if(!this.v[2]&&f&&Math.hypot(f.pos[0]-RANCHO.x,f.pos[2]-RANCHO.z)<9)this.fim(2,W);
  // 4. travessia do rio
  if(m&&!W.pe&&!m.presa){if(this.maq!==m||m.tele&&m!==c||m.teleR){this.maq=m;this.lado=0;}m.teleR=false;m.tele=false;const d=distRio(m.pos[0],m.pos[2]);if(Math.abs(d)>11.5){const l=Math.sign(d);if(this.lado&&l!==this.lado&&!this.v[3]){if(this.molhou)W.aviso('Atravessou, mas molhou. Tente por cima da água');else this.fim(3,W);}this.lado=l;this.molhou=false;}else if(m.pos[1]-m.d.com[1]<AGUA-.15)this.molhou=true;}else this.lado=0;
  // 2. pesa a areia solta que está dentro da baia
  if(++this.q%30===0&&!this.v[1]){const t=this.pesar(W.T);if(t>this.areia)this.areia=t;if(this.areia>=META)this.fim(1,W);}}
 pesar(T){const i0=T.ci(BAIA.x-BAIA.hx),i1=T.ci(BAIA.x+BAIA.hx),j0=T.ci(BAIA.z-BAIA.hz),j1=T.ci(BAIA.z+BAIA.hz);let v=0;for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*NV+i;v+=T.L[k]*Math.max(0,Math.min(1,(30-T.M[k*4+2])/18));}return v*AREA*1.65;}
 texto(i,W){if(this.v[i])return'Concluído';if(i===0){const a=W.arv.filter(a=>a.fall>0&&a.z<-45&&a.z>-160&&Math.abs(a.x-12)<50).length,p=W.pedras.filter(p=>p.z<-60&&Math.hypot(p.x-p.x0,p.z-p.z0)>2.5).length;return a+(a===1?' árvore derrubada, ':' árvores derrubadas, ')+p+(p===1?' pedra movida':' pedras movidas');}if(i===1)return this.areia.toFixed(1).replace('.',',')+' de '+META+' t';if(i===2){const f=W.foco.pos,d=Math.hypot(f[0]-RANCHO.x,f[2]-RANCHO.z);return d<60?'Está muito quente':d<130?'Está quente':d<230?'Está morno':'Está frio';}return'Ainda não atravessou';}
 atual(){return this.v.indexOf(false);}
}
