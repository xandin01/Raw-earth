// Estilo "Desenho": cores chapadas e luz por vértice, no mesmo espírito da Corrida na Orla. Feito para rodar liso.
export const D_COM=`precision highp float;precision highp int;precision highp sampler2DShadow;
uniform mat4 uVP;uniform vec3 uCam;uniform vec3 uSol;uniform vec3 uAmb;uniform vec3 uDir;uniform vec3 uHor;uniform vec3 uTopo;uniform vec2 uNev;uniform float uTempo;uniform vec4 uFarP[2];uniform vec4 uFarD[2];uniform mat4 uSomM;
`;
const LUZV=`vec3 farois(vec3 p,vec3 n){vec3 o=vec3(0);if(uFarP[0].w<=0.)return o;for(int i=0;i<2;i++){if(uFarP[i].w<=0.)continue;vec3 L=uFarP[i].xyz-p;float d=length(L);L/=d;o+=vec3(1.,.93,.75)*uFarP[i].w*.42*smoothstep(uFarD[i].w,uFarD[i].w+.3,dot(-L,uFarD[i].xyz))*(max(dot(n,L),0.)*.7+.3)/(1.+d*d*.006);}return o;}
float nev(vec3 p){return clamp((length(p-uCam)-uNev.x)/(uNev.y-uNev.x),0.,1.);}
`;
const SOMB=`
#if DSOM>0
uniform sampler2DShadow uSom;float sombra(vec3 q){vec2 e=abs(q.xy*2.-1.);if(max(e.x,e.y)>.98||q.z>1.)return 1.;return texture(uSom,q);}
#endif
`;
const VSOM=`
#if DSOM>0
{vec4 q=uSomM*vec4(P_+N_*.08,1.);vS=q.xyz*.5+.5;}
#endif
`;
export const D_TERRA_VS=`layout(location=0)in vec3 aG;layout(location=1)in vec3 aI;uniform highp sampler2D uH;uniform highp sampler2D uM;const int N=1537;out vec3 vA;out vec3 vB;out float vF;out vec3 vS;out vec2 vT;
float H(ivec2 c){return texelFetch(uH,clamp(c,ivec2(0),ivec2(N-1)),0).r;}`+LUZV+`float hs(ivec2 c){uint h=uint(c.x)*374761393u+uint(c.y)*668265263u;h=(h^(h>>13))*1274126177u;return float((h^(h>>16))&255u)/255.;}
void main(){ivec2 c=ivec2(aI.xy+aG.xy*aI.z);int e=max(1,int(aI.z)/2);float k=float(e);float h=H(c);vec3 N_=normalize(vec3(H(c-ivec2(e,0))-H(c+ivec2(e,0)),.8*k,H(c-ivec2(0,e))-H(c+ivec2(0,e))));vec3 P_=vec3(float(c.x)*.4-307.2,h-aG.z*(.6+aI.z*.5),float(c.y)*.4-307.2);
 vec4 m=texelFetch(uM,clamp(c,ivec2(0),ivec2(N-1)),0);float r=hs(c/3),q=hs(c);
 vec3 solo=mix(vec3(.74,.40,.23),vec3(.87,.56,.31),smoothstep(.04,.42,m.b));solo=mix(solo,vec3(.60,.57,.54),smoothstep(.5,.82,m.b));solo=mix(vec3(.96,.85,.58),solo,smoothstep(.02,.1,m.b));solo=mix(solo,vec3(.80,.69,.54),smoothstep(.2,.7,m.g)*.95);
 vec3 cor=mix(solo,mix(vec3(.43,.64,.26),vec3(.52,.71,.30),r),smoothstep(.4,.62,m.a));cor*=.96+.07*q*step(aI.z,2.);
 vA=cor*(uAmb+farois(P_,N_));vB=cor*uDir*max(dot(N_,uSol),0.);vF=nev(P_);vT=P_.xz;vS=vec3(0.);`+VSOM+`gl_Position=uVP*vec4(P_,1.);}`;
export const D_TERRA_FS=`in vec3 vA;in vec3 vB;in float vF;in vec3 vS;in vec2 vT;out vec4 o;uniform mediump sampler2D uRui;`+SOMB+`void main(){vec3 c=vA;
#if DSOM>0
 c+=vB*sombra(vS);
#else
 c+=vB;
#endif
#if TEX>1
 c*=.86+.28*texture(uRui,vT*.22).g;
#endif
 o=vec4(mix(c,uHor,vF*vF),1.);}`;
export const D_OBJ_VS=`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aC;layout(location=3)in vec4 aQ;layout(location=4)in vec2 aU;layout(location=5)in mat4 aM;layout(location=9)in vec4 aT;uniform float uVento;out vec3 vA;out vec3 vB;out float vF;out vec3 vS;out vec2 vU;out float vL;`+LUZV+`
void main(){vec4 p=aM*vec4(aP,1.);if(uVento>0.&&aC.a>.5)p.x+=sin(uTempo*1.3+p.x*.3+p.z*.2)*aP.y*.015;vec3 P_=p.xyz,N_=normalize(mat3(aM)*aN);vec3 c=aC.rgb*mix(vec3(1.),aT.rgb,aC.a);float l=max(dot(N_,uSol),0.);vec3 v=normalize(uCam-P_);float s=pow(max(dot(N_,normalize(v+uSol)),0.),28.)*aQ.x*.55;float em=floor(aQ.z*4.25+.5);vec3 e=vec3(0.);if(em>.5)e=aT.a>1.5||em<1.5?c*.8:c*.25;if(em>2.5)e=c*pow(max(0.,sin(uTempo*8.)),4.)*1.2;
 vA=c*(uAmb*(.9+.14*N_.y)+farois(P_,N_))+e;vB=uDir*(c*l+s);vF=nev(P_);vU=aU;vL=aT.a;vS=vec3(0.);`+VSOM+`gl_Position=uVP*p;}`;
export const D_OBJ_FS=`in vec3 vA;in vec3 vB;in float vF;in vec3 vS;in vec2 vU;in float vL;out vec4 o;uniform float uAlfa;`+SOMB+`
#ifdef DECAL
uniform sampler2D uAtl;
#endif
void main(){vec3 c=vA;
#if DSOM>0
 c+=vB*sombra(vS);
#else
 c+=vB;
#endif
#ifdef DECAL
 vec4 t=texture(uAtl,vU);if(t.a<.5)discard;c=vU.x>.5&&vU.y>.75?t.rgb:t.rgb*c;
#endif
 o=vec4(mix(c,uHor,vF*vF),uAlfa);}`;
export const D_GRAMA_FS=`in vec3 vC;in vec3 vP;in vec3 vN;out vec4 o;void main(){float f=clamp((length(vP-uCam)-uNev.x)/(uNev.y-uNev.x),0.,1.);o=vec4(mix(vC*(uAmb+uDir*.6),uHor,f),1.);}`;
export const D_PART_FS=`in vec4 vC;in float vS;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;vec3 c=vC.r>vC.b*1.12?mix(sqrt(vC.rgb),vec3(.95,.80,.62),.6):sqrt(vC.rgb)+.12;o=vec4(c*(uAmb+uDir*.5),vC.a*(1.-r)*.65);}`;
export const D_CEU_FS=`in vec2 vU;out vec4 o;uniform mat4 uInv;uniform float uEst;uniform vec4 uAstro;void main(){if(uEst>.5){o=vec4(mix(vec3(.20,.55,.80),vec3(.12,.36,.60),length(vU-.5)),1.);return;}vec4 p=uInv*vec4(vU*2.-1.,1.,1.);vec3 d=normalize(p.xyz/p.w-uCam);vec3 c=mix(uHor,uTopo,pow(clamp(d.y*1.7,0.,1.),.75));float s=dot(d,uSol);c=mix(c,uAstro.rgb,smoothstep(.9885,.9893,s)*.25+smoothstep(.9972,.9976,s));o=vec4(c,1.);}`;
// sombra falsa: mancha escura que acompanha o chão
export const D_MANCHA_VS=`layout(location=0)in vec2 aP;layout(location=1)in vec4 aA;layout(location=2)in vec4 aB;uniform highp sampler2D uH;out vec2 vP;out float vK;float H(ivec2 c){return texelFetch(uH,clamp(c,ivec2(0),ivec2(1536)),0).r;}
void main(){vP=aP;vK=aB.y;vec2 q=aA.xy+aP.x*aA.z*vec2(cos(aB.x),-sin(aB.x))+aP.y*aA.w*vec2(sin(aB.x),cos(aB.x));vec2 g=clamp((q+307.2)/.4,0.,1535.9);ivec2 c=ivec2(g);vec2 f=g-vec2(c);float h=mix(mix(H(c),H(c+ivec2(1,0)),f.x),mix(H(c+ivec2(0,1)),H(c+ivec2(1,1)),f.x),f.y);vec3 p=vec3(q.x,h+.05,q.y);p+=normalize(uCam-p)*.12;gl_Position=uVP*vec4(p,1.);}`;
export const D_MANCHA_FS=`in vec2 vP;in float vK;out vec4 o;uniform float uForca;void main(){vec2 q=vP*vP;float r=vK>.5?1.-smoothstep(.55,1.,dot(q*vP,q*vP)*1.+.0):1.-smoothstep(.5,1.,dot(vP,vP));o=vec4(.08,.07,.10,r*uForca);}`;
