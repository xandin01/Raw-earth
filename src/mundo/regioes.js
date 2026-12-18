// Regiões dos objetivos: rio, areal, baia de entrega e rancho escondido
import {smooth,lerp,vnoise,rng} from '../motor/math.js';
export const AREAL={id:'areal',nome:'Areal',x:15,z:-185,r:34,alt:1.8,spawn:[15,-178,0]};
export const BAIA={x:42,z:2,hx:6,hz:5,ry:0};
export const RANCHO={x:-232,z:-226,r:13};
export const AGUA=1.5;
export const eixoRio=x=>184+10*Math.sin(x/55);
// distância com sinal até o eixo do rio (positivo = margem norte)
export const distRio=(x,z)=>{const s=10/55*Math.cos(x/55);return(z-eixoRio(x))/Math.sqrt(1+s*s);};
export const distAreal=(x,z)=>Math.hypot(x-AREAL.x,z-AREAL.z);
const margem=(x,z)=>distAreal(x,z)+(vnoise(x*.16,z*.16)-.5)*4;
export function relevoRegioes(x,z,h,y){
 const a=distAreal(x,z);if(a<96){h=lerp(h,y.areal,1-smooth(60,95,a));h+=AREAL.alt*(1-smooth(AREAL.r,AREAL.r+3,margem(x,z)));}
 const q=Math.hypot(x-RANCHO.x,z-RANCHO.z);if(q<34)h=lerp(h,y.rancho,1-smooth(RANCHO.r,33,q));
 const d=Math.abs(distRio(x,z)+(vnoise(x*.12,z*.12)-.5)*1.6);if(d<46){h=lerp(h,3,1-smooth(10,45,d));h=Math.min(h,lerp(-.3,Math.max(h,3),smooth(4,9,d)));}
 return h;}
// devolve [terra,cascalho,rocha,grama] ou null
export function materialRegioes(x,z){if(margem(x,z)<AREAL.r-.4)return[255,0,0,0];const d=Math.abs(distRio(x,z));if(d<10)return[255,0,62,0];return null;}
export function gerarPedras(){const R=rng(41),P=[],p=(x,z,r)=>P.push({x,z,r,s:R()});
 for(let i=0;i<13;i++){const a=-1.15+i*.19+R()*.08,d=40+R()*7;p(AREAL.x+Math.sin(a)*d,AREAL.z+Math.cos(a)*d,.75+R()*.75);}
 for(const[x,z,r]of[[-3,-72,1.3],[2,-76,.9],[7,-73,1.15],[13,-88,1.4],[19,-92,.95],[4,-101,1.2],[11,-112,1.5],[17,-116,1],[24,-108,.85],[-9,-95,1.1],[-40,160,1.2],[38,162,1.1],[-120,168,1.4]])p(x,z,r);return P;}
