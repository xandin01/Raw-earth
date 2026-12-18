// Shaders GLSL ES 3.0
export const COMUM=`precision highp float;precision highp int;precision highp sampler2DShadow;
uniform mat4 uVP;uniform vec3 uCam;uniform vec3 uSol;uniform vec3 uSolCor;uniform vec3 uCeu;uniform vec3 uHor;uniform vec3 uChao;uniform vec4 uNevoa;uniform mat4 uSomM;uniform float uTempo;uniform vec4 uFarP[2];uniform vec4 uFarD[2];uniform float uEst;
`;
export const LUZ=`
uniform sampler2DShadow uSom;uniform sampler2D uRui;
vec3 ceu(vec3 d){float h=max(d.y,0.);vec3 c=mix(uHor,uCeu,1.-exp(-h*3.6));float s=max(dot(d,uSol),0.);c+=uSolCor*(pow(s,900.)*14.+pow(s,24.)*.16+pow(s,5.)*.05);return c;}
float sombra(vec3 p,vec3 n){
#if SOMBRA>0
 vec4 q=uSomM*vec4(p+n*.06,1.);vec3 s=q.xyz*.5+.5;vec2 e=abs(q.xy);float m=max(e.x,e.y);if(m>.99||s.z>1.)return 1.;float r=0.;
#if SOMBRA==1
 r=texture(uSom,s);
#elif SOMBRA==2
 float t=SOMT;r=(texture(uSom,s+vec3(-t,-t*.4,0))+texture(uSom,s+vec3(t*.4,-t,0))+texture(uSom,s+vec3(t,t*.4,0))+texture(uSom,s+vec3(-t*.4,t,0)))*.25;
#else
 float t=SOMT*1.15;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)r+=texture(uSom,s+vec3(float(i)*t,float(j)*t,0.));r/=9.;
#endif
 return mix(r,1.,smoothstep(.85,.99,m));
#else
 return 1.;
#endif
}
vec3 farois(vec3 p,vec3 n){vec3 o=vec3(0);for(int i=0;i<2;i++){if(uFarP[i].w<=0.)continue;vec3 L=uFarP[i].xyz-p;float d=length(L);L/=d;float c=dot(-L,uFarD[i].xyz);o+=vec3(1.,.93,.78)*uFarP[i].w*smoothstep(uFarD[i].w,uFarD[i].w+.3,c)*max(dot(n,L)*.8+.2,0.)/(1.+d*d*.012);}return o;}
vec3 iluminar(vec3 alb,vec3 n,vec3 p,float gl,float me,float ao){vec3 v=normalize(uCam-p);float nl=max(dot(n,uSol),0.);float sh=nl>0.?sombra(p,n):0.;vec3 amb=mix(uChao,mix(uHor,uCeu,.55),n.y*.5+.5)*ao;vec3 c=alb*(1.-me*.75)*(uSolCor*nl*sh+amb+farois(p,n));
 vec3 h=normalize(v+uSol);float sp=exp2(1.+gl*9.);float f=.04+.96*pow(1.-max(dot(n,v),0.),5.);vec3 f0=mix(vec3(.04),alb,me);c+=uSolCor*sh*nl*f0*pow(max(dot(n,h),0.),sp)*(sp+2.)*.11*gl;
 if(gl>.35){vec3 r=reflect(-v,n);vec3 e=uEst>.5?vec3(.05)+vec3(1.6,1.55,1.45)*smoothstep(.9,.97,max(abs(sin(r.x*3.)),0.))*step(.35,r.y)*.6:(r.y>0.?ceu(r):mix(uHor,uChao,min(1.,-r.y*3.))*.7);c+=e*mix(f*.5,.75,me)*mix(vec3(1),alb*1.6,me)*(gl-.3)*ao;}return c;}
vec3 final(vec3 c,vec3 p){float d=length(p-uCam);vec3 V=(p-uCam)/max(d,.01);float f=1.-exp(-pow(d*uNevoa.x,uNevoa.y));f=max(f,smoothstep(uNevoa.z*.82,uNevoa.z,d));if(uEst<.5)c=mix(c,ceu(normalize(vec3(V.x,max(V.y,.015),V.z))),clamp(f,0.,1.));return c;}
vec3 tom(vec3 c){c*=uNevoa.w;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
`;
export const TERRA_VS=`layout(location=0)in vec3 aG;layout(location=1)in vec3 aI;uniform highp sampler2D uH;const int N=1537;const float CS=.4;const float HALF=307.2;out vec3 vP;out vec3 vN;out vec2 vUV;
float H(ivec2 c){return texelFetch(uH,clamp(c,ivec2(0),ivec2(N-1)),0).r;}
void main(){ivec2 c=ivec2(aI.xy+aG.xy*aI.z);float h=H(c);int e=max(1,int(aI.z)/2);float k=float(e);vN=normalize(vec3(H(c-ivec2(e,0))-H(c+ivec2(e,0)),2.*CS*k,H(c-ivec2(0,e))-H(c+ivec2(0,e))));vP=vec3(float(c.x)*CS-HALF,h-aG.z*(.6+aI.z*.5),float(c.y)*CS-HALF);vUV=(vec2(c)+.5)/float(N);gl_Position=uVP*vec4(vP,1.);}`;
export const TERRA_FS=`in vec3 vP;in vec3 vN;in vec2 vUV;out vec4 o;uniform sampler2D uM;
void main(){vec4 m=texture(uM,vUV);vec3 n=normalize(vN);float d=length(vP-uCam);vec4 a=texture(uRui,vP.xz*.021);vec4 b=texture(uRui,vP.xz*.13+.3);
#if TEX>0
 vec3 w=abs(n);vec4 c=w.y>.62?texture(uRui,vP.xz*.55):(w.x>w.z?texture(uRui,vP.zy*.55):texture(uRui,vP.xy*.55));float pe=1.-smoothstep(18.,70.,d);
#else
 vec4 c=vec4(.5);float pe=0.;
#endif
 float mac=a.r;float det=mix(.5,c.g,pe);
 vec3 topo=mix(vec3(.17,.07,.035),vec3(.30,.125,.055),b.r*.7+mac*.4),barro=mix(vec3(.34,.14,.06),vec3(.45,.215,.1),b.r),pedra=mix(vec3(.13,.115,.1),vec3(.33,.29,.235),c.r*.6+b.r*.45),casc=mix(vec3(.20,.15,.11),vec3(.44,.36,.275),det*.75+b.r*.3),gram=mix(vec3(.055,.095,.02),vec3(.17,.19,.05),b.r*.55+mac*.55);
 float h=c.r-.5;vec3 solo=mix(topo,barro,smoothstep(.04,.42,m.b+h*.16));float rk=smoothstep(.5,.8,m.b+h*.3);solo=mix(solo,pedra*mix(vec3(1.),vec3(1.12,.95,.8),mac),rk);solo=mix(mix(vec3(.50,.37,.19),vec3(.66,.51,.29),b.r),solo,smoothstep(.02,.1,m.b));solo=mix(solo,casc,smoothstep(.2,.75,m.g+(det-.5)*.6)*.9);float g=smoothstep(.35,.62,m.a+(b.r-.5)*.5+h*.35*pe);vec3 alb=mix(solo,gram,g);
 alb*=mix(1.,.62+det*.76,pe*.9+.1);
#if TEX>1
 vec2 dn=(c.ba-.5)*2.;float fo=pe*(1.1-g*.5);vec3 pn=w.y>.62?vec3(dn.x,0.,dn.y):(w.x>w.z?vec3(0.,dn.y,dn.x):vec3(dn.x,dn.y,0.));n=normalize(n-pn*fo);vec2 db=(b.ba-.5)*2.;n=normalize(n-vec3(db.x,0.,db.y)*.35);
#endif
 float ao=.78+.22*b.r;vec3 col=iluminar(alb,n,vP,.06+m.g*.1,0.,ao);o=vec4(tom(final(col,vP)),1.);}`;
export const OBJ_VS=`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aC;layout(location=3)in vec4 aQ;layout(location=4)in vec2 aU;layout(location=5)in mat4 aM;layout(location=9)in vec4 aT;out vec3 vP;out vec3 vN;out vec4 vC;out vec4 vQ;out vec2 vU;out vec4 vT;out vec3 vL;uniform float uVento;
void main(){vec4 p=aM*vec4(aP,1.);if(uVento>0.&&aC.a>.5){float f=sin(uTempo*1.3+p.x*.3+p.z*.2)*.06+sin(uTempo*2.7+p.x)*.025;p.x+=f*aP.y*.22;p.z+=f*aP.y*.14;}vP=p.xyz;vN=mat3(aM)*aN;vC=aC;vQ=aQ;vU=aU;vT=aT;vL=aP;gl_Position=uVP*p;}`;
export const OBJ_FS=`in vec3 vP;in vec3 vN;in vec4 vC;in vec4 vQ;in vec2 vU;in vec4 vT;in vec3 vL;out vec4 o;uniform sampler2D uAtl;uniform float uAlfa;uniform float uNoite;
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 alb=lin(vC.rgb)*mix(vec3(1.),lin(vT.rgb),vC.a);float gl=vQ.x,me=vQ.y;int em=int(vQ.z*255./60.+.5);
 if(vQ.w>.5){vec4 t=texture(uAtl,vU);if(t.a<.5)discard;alb=lin(t.rgb);if(vU.x>.5&&vU.y>.75){o=vec4(tom(final(alb*(vT.a>1.5?2.2:.5),vP)),1.);return;}}
#if TEX>0
 else if(em==0){float s=min(vT.a,1.);vec4 r=texture(uRui,vL.zy*.31+vL.x*.17),q=texture(uRui,vL.xz*.43+.5);float su=smoothstep(.25,.95,r.r*.6+q.r*.4+clamp(.5-vL.y*.22,-.2,.45))*s;alb=mix(alb,vec3(.26,.12,.06),su*.62);gl*=1.-su*.8;me*=1.-su*.7;alb*=.9+.2*r.g;}
#endif
 float ao=.72+.28*smoothstep(-1.,.6,n.y);vec3 c=iluminar(alb,n,vP,gl,me,ao);if(em==1)c+=vec3(1.,.9,.7)*(vT.a>1.5?5.:.15);if(em==2)c+=vec3(1.,.08,.03)*(vT.a>1.5?1.6:.1);if(em==3)c+=vec3(1.,.4,.02)*(vT.a>1.5?4.*pow(max(0.,sin(uTempo*8.)),6.):.2);
 o=vec4(tom(final(c,vP)),uAlfa);}`;
export const PROF_FS=`void main(){}`;
export const GRAMA_VS=`layout(location=0)in vec3 aP;layout(location=1)in vec4 aI;uniform highp sampler2D uH;uniform highp sampler2D uM;uniform vec2 uR;uniform vec4 uTipo;out vec3 vC;out vec3 vP;out vec3 vN;
float H(ivec2 c){return texelFetch(uH,clamp(c,ivec2(0),ivec2(1536)),0).r;}
void main(){float T=uR.x*2.;vec2 w=mod(aI.xy*T-uCam.xz,T)-uR.x;float d=length(w);vec2 q=w+uCam.xz;vec2 g=(q+307.2)/.4;ivec2 c=ivec2(floor(g));vec2 f=g-vec2(c);float h=mix(mix(H(c),H(c+ivec2(1,0)),f.x),mix(H(c+ivec2(0,1)),H(c+ivec2(1,1)),f.x),f.y);vec4 m=texelFetch(uM,clamp(ivec2(g+.5),ivec2(0),ivec2(1536)),0);
 float k=uTipo.x>.5?smoothstep(.1,.3,m.r)*(1.-smoothstep(.55,.8,m.g))*.8+m.b*.5:smoothstep(.55,.85,m.a);k*=1.-smoothstep(uR.x*.75,uR.x,d);float s=(.55+aI.w*.8)*k;if(k<.08)s=0.;float a=aI.z*6.283;vec3 p=aP*s;p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;
 if(uTipo.x<.5){float v=sin(uTempo*1.7+q.x*.35+q.y*.2)*.12+sin(uTempo*3.1+q.x*1.3)*.04;p.x+=v*p.y*p.y*2.;p.z+=v*p.y*p.y;vC=mix(vec3(.05,.085,.02),mix(vec3(.19,.22,.055),vec3(.30,.26,.09),aI.w*aI.w),aP.y*2.1);vN=normalize(vec3(p.x*.4,1.,p.z*.4));}
 else{vC=mix(vec3(.2,.09,.045),vec3(.36,.27,.2),aI.w)*(.7+m.b*.5);vN=normalize(aP+vec3(0.,.02,0.));}
 vP=vec3(q.x,h,q.y)+p;gl_Position=s>0.?uVP*vec4(vP,1.):vec4(2.,2.,2.,1.);}`;
export const GRAMA_FS=`in vec3 vC;in vec3 vP;in vec3 vN;out vec4 o;void main(){vec3 n=normalize(vN);float s=sombra(vP,n);vec3 c=vC*(uSolCor*s*(.35+.65*max(dot(n,uSol),0.))+mix(uHor,uCeu,.5)*.95+farois(vP,n));o=vec4(tom(final(c,vP)),1.);}`;
export const PART_VS=`layout(location=0)in vec4 aP;layout(location=1)in vec4 aC;uniform float uAlt;out vec4 vC;out float vS;void main(){gl_Position=uVP*vec4(aP.xyz,1.);gl_PointSize=clamp(aP.w*uAlt/gl_Position.w,1.,420.);vC=aC;vS=aP.w*7.+aP.x;}`;
export const PART_FS=`in vec4 vC;in float vS;out vec4 o;uniform sampler2D uRui;vec3 tomx(vec3 c,float e){c*=e;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float n=texture(uRui,gl_PointCoord*.23+vS).r;float a=vC.a*(1.-r)*smoothstep(.15,.7,n+.35*(1.-r));vec3 c=vC.rgb*(uSolCor*.55+mix(uHor,uCeu,.5));o=vec4(tomx(c,uNevoa.w),a);}`;
export const TELA_VS=`out vec2 vU;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));vU=p;gl_Position=vec4(p*2.-1.,.99999,1.);}`;
export const CEU_FS=`in vec2 vU;out vec4 o;uniform mat4 uInv;void main(){if(uEst>.5){vec2 q=vU-vec2(.5,.45);o=vec4(tom(mix(vec3(.16,.13,.11),vec3(.018,.016,.016),smoothstep(0.,.75,length(q)))),1.);return;}vec4 p=uInv*vec4(vU*2.-1.,1.,1.);vec3 d=normalize(p.xyz/p.w-uCam);vec3 c=ceu(d);
#if FX>0
 if(d.y>.02){vec2 u=d.xz/(d.y+.12)*.045+uTempo*.0006;float n=texture(uRui,u).r*.62+texture(uRui,u*2.7+.2).r*.28+texture(uRui,u*7.1).r*.1;float k=smoothstep(.5,.78,n)*smoothstep(.02,.2,d.y);vec3 nv=mix(uHor*1.15+uSolCor*.22,uHor*.75,smoothstep(.6,.9,n));c=mix(c,nv,k*.8);}
#endif
 o=vec4(tom(c),1.);}`;
export const POS_FS=`precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;uniform float uFxaa;uniform float uEf;
float L(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){vec3 c=texture(uT,vU).rgb;if(uFxaa>.5){float a=L(texture(uT,vU+vec2(-1,-1)*uPx).rgb),b=L(texture(uT,vU+vec2(1,-1)*uPx).rgb),d=L(texture(uT,vU+vec2(-1,1)*uPx).rgb),e=L(texture(uT,vU+vec2(1,1)*uPx).rgb),m=L(c);float mn=min(m,min(min(a,b),min(d,e))),mx=max(m,max(max(a,b),max(d,e)));if(mx-mn>.04){vec2 r=vec2(-((a+b)-(d+e)),((a+d)-(b+e)));float q=max((a+b+d+e)*.03,.008);r=clamp(r/(min(abs(r.x),abs(r.y))+q),-6.,6.)*uPx;vec3 A=.5*(texture(uT,vU+r*-.1667).rgb+texture(uT,vU+r*.1667).rgb),B=A*.5+.25*(texture(uT,vU-r*.5).rgb+texture(uT,vU+r*.5).rgb);float l=L(B);c=l<mn||l>mx?A:B;}}
 if(uEf>.5){vec3 g=vec3(0);for(int i=0;i<8;i++){float t=float(i)*.785;g+=max(texture(uT,vU+vec2(cos(t),sin(t)*1.6)*(i%2==0?.006:.013)).rgb-.82,0.);}c+=g*.22;vec2 q=vU-.5;c*=1.-dot(q,q)*.42;c=mix(vec3(L(c)),c,1.07);}
 o=vec4(c,1.);}`;
