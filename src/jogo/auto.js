// Operador automático da escavadeira: executa ciclos reais de escavação (menu e testes)
import {clamp,rad} from '../motor/math.js';
const CICLO=[[[null,20,-45,0],2.5],[[null,-2,-45,-30],2],[[null,-4,-112,-72],4],[[null,14,-118,-112],2.2],[[null,48,-95,-128],4],[['d',50,-82,-125],6],[['d',50,-80,-35],1.8],[['d',50,-80,-30],1.6],[['g',42,-60,-10],3.6]];
const s0=m=>m.acts.giro.v*57.2958;
export class Operador{constructor(m,cam,despejo=-58){this.m=m;this.cam=cam;this.i=0;this.t=0;this.n=0;this.desp=despejo;this.g=0;m.automat=true;}
 passo(dt){const m=this.m,[al,tm]=CICLO[this.i],ids=['giro','lanca','braco','cacamba'];this.t+=dt;let ok=true;
  ids.forEach((id,k)=>{let a=al[k];if(a===null)a=this.g;if(a==='d'){a=this.desp;if(this.cam){const c=this.cam.ponto('bascula',[0,0,2.5]),f=m.frente;a=(Math.atan2(c[0]-m.pos[0],c[2]-m.pos[2])-Math.atan2(f[0],f[2]))*57.2958;a-=Math.round((a-s0(m))/360)*360;}}if(a==='g')a=this.g=((this.n*13)%50)-12;const s=m.acts[id],e=rad(a)-s.v;if(Math.abs(e)>rad(2.5))ok=false;if(id==='giro'&&al[0]==='d'&&m.acts.lanca.v<rad(42)&&Math.abs(e)<rad(50)){m.entr.acts[id]=0;return;}m.entr.acts[id]=clamp(e*4-s.vel*.8,-1,1);});
  if(ok&&this.t>.3||this.t>tm){this.t=0;this.i++;if(this.i>=CICLO.length){this.i=0;this.n++;}}}
 fim(){this.m.automat=false;this.m.entr.acts={};}}
