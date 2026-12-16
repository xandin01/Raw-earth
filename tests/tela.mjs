// Teste visual em navegador: node tests/tela.mjs [roteiro]
import {createRequire} from 'node:module';const rq=createRequire('/home/claude/.npm-global/lib/node_modules/');const {chromium}=rq('playwright');
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const pg=await b.newPage({viewport:{width:+(process.env.W||844),height:+(process.env.H||390)},deviceScaleFactor:1,hasTouch:true});const erros=[];pg.on('pageerror',e=>erros.push(e.message));pg.on('console',m=>{if(['error','warning'].includes(m.type()))erros.push(m.text().slice(0,400));});
await pg.addInitScript(()=>{window.__teste=true;});await pg.goto('file://'+process.cwd()+'/dist/index.html');
try{await pg.waitForFunction('window.__pronto',null,{timeout:90000});}catch(e){console.log('não iniciou',erros,await pg.textContent('#carga p'));await b.close();process.exit(1);}
export const foto=n=>pg.screenshot({path:`/tmp/sh/${n}.png`});export const anda=(s,r=1)=>pg.evaluate(([s,r])=>{const j=window.__jogo;for(let i=0;i<s*20;i++)j.atualizar(.05);if(r){j.render();}},[s,r]);
const rot=await import(process.argv[2]);const t=Date.now();await rot.default({pg,foto,anda,b});console.log('erros:',[...new Set(erros)],((Date.now()-t)/1000).toFixed(0)+'s');await b.close();
