#version 300 es
precision highp float;uniform vec2 R;uniform float id;out vec4 o;
float H(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+1.),f.x),f.y);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float B(vec3 p,vec3 b,float r){vec3 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.)-r;}
float S(vec3 p,float r){return length(p)-r;}
float C(vec3 p,float r,float h){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h);return min(max(d.x,d.y),0.)+length(max(d,0.));}
float K(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,s=b-a;return length(q-s*clamp(dot(q,s)/dot(s,s),0.,1.))-r;}
// A cone from radius a at the ground to radius b at the top.
float Q(vec3 p,float a,float b,float h){float t=clamp(p.y/h,0.,1.);float d=length(p.xz)-mix(a,b,t);return max(d*.9,max(-p.y,p.y-h));}
// A pitched roof: half width w, height h, half length l, ridge along z.
float roof(vec3 p,float w,float h,float l){vec2 n=normalize(vec2(h,w));float d=max(dot(vec2(abs(p.x),p.y)-vec2(w,0.),n),-p.y);return max(d,abs(p.z)-l);}
float gam(vec2 p){p.x=abs(p.x);vec2 a=vec2(1.02,0),b=vec2(.74,.64),c=vec2(0,1.0);vec2 n=normalize(vec2(b.y-a.y,a.x-b.x)),m=normalize(vec2(c.y-b.y,b.x-c.x));return max(max(dot(p-a,n),dot(p-b,m)),-p.y-.05);}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
#define ADD(d,m) r=U(r,vec2(d,m))
float who(vec3 p){float d=Q(p,.108,.058,.43);d=min(d,S((p-vec3(0,.40,0))*vec3(1.,1.1,1.),.066)-.0);d=min(d,S(p-vec3(0,.525,0),.052));return d;}
float tree(vec3 p,float s){p/=s;float d=Q(p,.10,.06,1.1);float n=N(p.xz*3.+p.y*2.)*.10;
 float l=S(p-vec3(0,1.62,0),.62);l=min(l,S(p-vec3(.46,1.34,.12),.44));l=min(l,S(p-vec3(-.46,1.36,.1),.46));l=min(l,S(p-vec3(.05,1.4,.42),.44));l=min(l,S(p-vec3(-.06,1.98,-.05),.4));
 l+=.035*sin(p.x*17.)*sin(p.y*16.)*sin(p.z*18.)-n*.5;return min(d,l*.8)*s;}
float pine(vec3 p,float h){float d=Q(p,.03,.03,.2);for(float i=0.;i<4.;i++){d=min(d,Q(p-vec3(0,.10*h+i*.20*h,0),(.235-.045*i)*h,.02,.34*h));}return d;}
float ground(vec2 p){
 if(id==1.){float d=length(p-vec2(-.6,-5.));float m=0.;m=max(m,2.9-abs(p.x+2.6)*1.25-abs(p.y+5.2)*1.1);m=max(m,3.7-abs(p.x-.5)*1.35-abs(p.y+6.4)*1.);m=max(m,2.5-abs(p.x-3.4)*1.2-abs(p.y+5.)*1.1);m=max(m,2.-abs(p.x+5.4)*1.-abs(p.y+5.4));
  return max(m,0.)*.95+.10*N(p*1.1)*smoothstep(-1.,-3.,p.y)+max(m,0.)*.10*N(p*5.);}
 if(id==6.)return .55*sin(p.x*.55+.6)*smoothstep(1.6,-3.,p.y)+smoothstep(.5,-6.,p.y)*1.5+.12*sin(p.y*1.1+p.x*.4);
 if(id==5.)return .16*smoothstep(-2.,-6.,p.y)*(1.+sin(p.x*.8));
 return 0.;}
vec2 map(vec3 p){vec2 r=vec2((p.y-ground(p.xz))*.62,3.);vec3 q=p;
 if(id==0.){q=p-vec3(-1.1,0,-.5);q.xz=rot(.42)*q.xz;
  ADD(B(q-vec3(0,.62,0),vec3(1.05,.62,.8),.01),0.);{vec3 g=q-vec3(0,1.2,0);ADD(roof(g.zyx,.98,.78,1.2),0.);}ADD(B(q-vec3(.55,1.75,-.25),vec3(.13,.4,.13),.01),0.);
  ADD(B(q-vec3(0,.42,.80),vec3(.2,.42,.03),.01),1.);{vec3 w=q;w.x=abs(w.x)-.64;ADD(B(w-vec3(0,.66,.80),vec3(.2,.24,.015),.005),2.);ADD(B(w-vec3(0,.66,.81),vec3(.012,.24,.02),.0),0.);ADD(B(w-vec3(0,.38,.83),vec3(.25,.03,.06),.01),0.);}
  ADD(B(q-vec3(0,.05,1.1),vec3(1.15,.05,.34),.01),0.);{vec3 w=q;w.x=abs(w.x)-1.05;ADD(C(w-vec3(0,.5,1.36),.035,.5),0.);}ADD(B(q-vec3(0,1.02,1.14),vec3(1.2,.035,.38),.01),0.);
  ADD(tree(p-vec3(2.0,0,-1.1),1.15),0.);q=p-vec3(1.15,0,.95);q.xz=rot(-.25)*q.xz;ADD(B(q-vec3(0,.25,0),vec3(.52,.02,.13),.008),0.);ADD(B(q-vec3(0,.43,-.14),vec3(.52,.10,.015),.008),0.);{vec3 w=q;w.x=abs(w.x)-.44;ADD(B(w-vec3(0,.12,0),vec3(.02,.12,.12),.004),0.);}
  ADD(who(q-vec3(-.17,.12,.02)),4.);ADD(who(q-vec3(.17,.11,.02)),4.);
  for(float i=0.;i<9.;i++){vec3 w=p-vec3(-2.9+i*.5,0,2.0+.08*sin(i*3.));ADD(B(w-vec3(0,.16,0),vec3(.035,.17,.012),.004),0.);}ADD(B(p-vec3(-.9,.22,2.02),vec3(2.1,.018,.01),.002),0.);}
 if(id==1.){q=p-vec3(.15,ground(p.xz)*0.,.55);q.xz=rot(-.62)*q.xz;q*=1.15;float b=B(q-vec3(0,.36,0),vec3(.82,.24,.33),.09);ADD(b/1.15,1.);ADD(B(q-vec3(-.02,.76,0),vec3(.76,.22,.30),.11)/1.15,0.);
  {vec3 w=q-vec3(-.03,.77,0);w.x=mod(w.x+.22,.44)-.22;float win=B(w,vec3(.17,.12,.315),.03);win=max(win,abs(q.x+.03)-.62);ADD(win/1.15,2.);}ADD(B(q-vec3(.72,.77,0),vec3(.055,.12,.24),.03)/1.15,2.);
  {vec3 w=q;w.x=abs(w.x)-.5;w.z=abs(w.z)-.30;ADD(C(w.xzy-vec3(0,0,.155),.155,.06)/1.15,2.);ADD(C(w.xzy-vec3(0,.03,.155),.07,.05)/1.15,0.);}
  ADD(B(q-vec3(-.1,1.06,0),vec3(.46,.05,.2),.02)/1.15,0.);ADD(B(q-vec3(-.25,1.15,0),vec3(.2,.05,.15),.02)/1.15,0.);
  ADD(who(p-vec3(1.55,0,1.15)),4.);ADD(who(p-vec3(1.78,0,1.02)),4.);
  for(float i=0.;i<7.;i++){vec3 w=p-vec3(-4.+i*1.35,0,-1.6-1.1*H(vec2(i,2.)));if(abs(i-3.)>.4)ADD(pine(w,.8+.5*H(vec2(i))),0.);}}
 if(id==2.){q=p-vec3(-.75,0,-.4);q.xz=rot(.36)*q.xz;ADD(B(q-vec3(0,.8,0),vec3(.95,.8,.85),.01),0.);{vec3 g=q-vec3(0,1.58,0);ADD(roof(g,1.16,1.25,1.0),0.);}ADD(B(q-vec3(.62,2.45,-.3),vec3(.13,.5,.13),.01),0.);
  {vec3 w=q-vec3(0,2.04,.98);ADD(C(w.xzy,.27,.03),0.);ADD(C(w.xzy-vec3(0,.02,0),.21,.025),2.);ADD(B(w-vec3(0,0,.04),vec3(.21,.014,.014),0.),0.);ADD(B(w-vec3(0,0,.04),vec3(.014,.21,.014),0.),0.);}
  ADD(B(q-vec3(0,.52,.85),vec3(.23,.5,.035),.012),1.);ADD(S(q-vec3(.15,.5,.90),.026),0.);{vec3 w=q;w.x=abs(w.x)-.6;ADD(B(w-vec3(0,.88,.85),vec3(.19,.25,.015),.005),2.);ADD(B(w-vec3(0,.88,.865),vec3(.012,.25,.02),.0),0.);ADD(B(w-vec3(0,.88,.865),vec3(.19,.012,.02),.0),0.);}ADD(B(q-vec3(0,.04,1.05),vec3(.4,.04,.22),.01),0.);
  ADD(tree(p-vec3(2.0,0,-.75),1.62),0.);ADD(K(p,vec3(2.,1.45,-.7),vec3(1.32,1.72,.35),.05),0.);{vec3 w=p-vec3(1.36,0,.32);float a=.22;w.y-=1.68;w.zy=rot(a)*w.zy;vec3 v=w;v.x=abs(v.x)-.13;ADD(K(v,vec3(0),vec3(0,-1.2,0),.009),0.);ADD(B(w-vec3(0,-1.2,0),vec3(.17,.016,.06),.004),0.);ADD(who(w-vec3(0,-1.27,0)),4.);}
  ADD(who(p-vec3(.72,0,1.45)),4.);}
 if(id==3.){ADD(B(p-vec3(0,.12,-.3),vec3(2.6,.12,1.7),.01),0.);{float f=p.z+1.75+.10*sin(p.x*9.)*smoothstep(1.,2.6,abs(p.x))+.03*sin(p.x*21.);ADD(max(max(f*.55,-f-.2),max(abs(p.x)-3.1,p.y-3.6)),abs(p.x)>1.55?1.:0.);}
  q=p-vec3(-.45,.24,-.2);q.xz=rot(-.35)*q.xz;{float w=length(q.xz*vec2(.8,1.)-vec2(0.,-.05));float shape=max(B(q-vec3(0,.72,0),vec3(.95,.13,.62),.02),-(dot(q.xz-vec2(.42,-.12),normalize(vec2(.62,-.72)))*-1.+.52)*-1.-9.);
   float cut=dot(q.xz-vec2(.55,-.3),normalize(vec2(.55,-.75)));shape=max(shape,cut-.18);ADD(shape,2.);
   vec3 l=q-vec3(-.1,.86,-.6);l.zy=rot(-.72)*l.zy;ADD(B(l-vec3(-.1,0,.52),vec3(.74,.016,.52),.006),2.);ADD(K(q,vec3(.45,.85,.1),vec3(.45,1.42,.05),.012),2.);
   ADD(B(q-vec3(-.2,.70,.70),vec3(.72,.035,.13),.008),0.);{vec3 k=q-vec3(-.2,.745,.67);k.x=mod(k.x,.11)-.055;ADD(max(B(k,vec3(.02,.018,.07),.002),abs(q.x+.2)-.7),2.);}
   ADD(C(q-vec3(-.8,.3,.45),.045,.3),2.);ADD(C(q-vec3(.55,.3,.45),.045,.3),2.);ADD(C(q-vec3(-.3,.3,-.4),.045,.3),2.);ADD(B(q-vec3(-.2,.34,1.12),vec3(.34,.035,.13),.02),0.);{vec3 w=q-vec3(-.2,.16,1.12);w.x=abs(w.x)-.28;ADD(C(w,.02,.16),0.);}ADD(who(q-vec3(-.2,.27,1.1)),4.);}
  q=p-vec3(1.55,.24,.1);ADD(C((q-vec3(0,.36,0)).xzy,.32,.17),0.);ADD(C((q-vec3(0,.36,.01)).xzy,.27,.18),1.);{vec3 w=q;w.x=abs(w.x)-.36;ADD(C(w-vec3(0,.66,.02),.16,.09),0.);ADD(C(w-vec3(.22,.98,-.05),.24,.008),0.);ADD(C(w-vec3(.22,.5,-.05),.01,.5),2.);}ADD(who(q-vec3(0,.26,-.42)),4.);
  for(float i=0.;i<7.;i++){vec3 w=p-vec3(-1.9+i*.62,0,2.35+.1*sin(i*4.));ADD(who(w),4.);}}
 if(id==4.){q=p-vec3(0,0,-1.7);ADD(B(q-vec3(0,1.75,0),vec3(2.25,1.12,.07),.01),0.);ADD(B(q-vec3(0,1.75,.06),vec3(2.12,1.0,.03),.0),5.);{vec3 w=q;w.x=abs(w.x)-1.8;ADD(C(w-vec3(0,.4,0),.06,.4),0.);}
  for(float j=0.;j<3.;j++){float n=6.;vec3 w=p-vec3(0,.0,.35+j*.78);float st=.09*j;w.y-=st;ADD(B(p-vec3(0,st*.5,.35+j*.78),vec3(2.9,st*.5+.001,.39),0.),0.);float i=clamp(floor((w.x+ .25*mod(j,2.))/.52+.5),-5.,5.);w.x-=i*.52-.25*mod(j,2.);
   bool me=j==1.&&i==0.;float s=B(w-vec3(0,.38,.2),vec3(.205,.26,.05),.05);s=min(s,B(w-vec3(0,.2,.02),vec3(.205,.06,.18),.04));ADD(s,me?1.:0.);if(H(vec2(i,j))>.32||me)ADD(who(w-vec3(0,.17,.06)),me?1.:4.);}}
 if(id==5.){q=p-vec3(1.25,0,-1.1);q.xz=rot(-.38)*q.xz;ADD(B(q-vec3(0,.72,0),vec3(1.0,.72,1.1),.01),1.);{vec3 g=q-vec3(0,1.42,0);ADD(max(gam(g.xy),abs(g.z)-1.1),1.);float sh=max(max(gam(g.xy)-.075,-(gam(g.xy)-.0)),-g.y-.10);ADD(max(sh,abs(g.z)-1.22),0.);}
  ADD(B(q-vec3(0,.52,1.1),vec3(.46,.5,.02),.004),2.);{vec3 w=q-vec3(0,.52,1.13);w.x=abs(w.x);ADD(B(w-vec3(.46,0,0),vec3(.03,.5,.02),.004),0.);ADD(B(q-vec3(0,1.02,1.13),vec3(.49,.03,.02),.004),0.);vec3 v=q-vec3(0,.52,1.13);v.xy=rot(.83)*v.xy;ADD(B(v,vec3(.028,.66,.014),.002),0.);v=q-vec3(0,.52,1.13);v.xy=rot(-.83)*v.xy;ADD(B(v,vec3(.028,.66,.014),.002),0.);}ADD(C((q-vec3(0,1.78,1.1)).xzy,.15,.02),2.);
  q=p-vec3(-1.15,0,.75);q.xz=rot(.30)*q.xz;q/=1.12;float d=S((q-vec3(0,.74,0))*vec3(.62,1.,1.08),.30)*.95;{vec3 w=q;w.x=abs(w.x)-.29;w.z=abs(w.z)-.10;d=min(d,K(w,vec3(0,.62,0),vec3(.01,.05,0),.052));}d=min(d,K(q,vec3(.36,.82,0),vec3(.62,1.16,0),.125));d=min(d,K(q,vec3(.62,1.18,0),vec3(.9,1.02,0),.105));{vec3 w=q;w.z=abs(w.z)-.055;d=min(d,K(w,vec3(.55,1.26,0),vec3(.47,1.56,.03),.035));}d=min(d,K(q,vec3(-.47,.8,0),vec3(-.56,.42,0),.022));ADD(d*1.0,0.);ADD(K(q,vec3(.33,.98,0),vec3(.56,1.29,0),.036)*1.,2.);
  ADD(who(p-vec3(.05,0,1.25)),4.);for(float i=0.;i<12.;i++){vec3 w=p-vec3(-3.4+i*.62,0,-.35-.25*step(6.,i)*0.);if(i<5.)ADD(B(w-vec3(0,.22,0),vec3(.035,.24,.03),.006),0.);}{ADD(B(p-vec3(-2.2,.20,-.33),vec3(1.4,.028,.012),.002),0.);ADD(B(p-vec3(-2.2,.37,-.33),vec3(1.4,.028,.012),.002),0.);}
  for(float i=0.;i<4.;i++){vec3 w=p-vec3(.55+i*.42,0,1.75+.3*sin(i*5.));float h=S((w-vec3(0,.15,0))*vec3(.8,1.,1.1),.095);h=min(h,K(w,vec3(.07,.18,0),vec3(.11,.28,0),.036));ADD(h,0.);}ADD(tree(p-vec3(-3.2,0,-2.2),1.1),0.);}
 if(id==6.){vec2 c=floor(p.xz/.62);float g=1e9;for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){vec2 k=c+vec2(a,b);vec2 f=(k+.5+(vec2(H(k),H(k+9.))-.5)*.5)*.62;if(f.y>1.4||f.y<-7.||length(f-vec2(.35,1.05))<.62)continue;float gy=ground(f);float s=mix(.42,1.15,smoothstep(1.2,-2.5,f.y))*(.75+.5*H(k+4.));g=min(g,pine(p-vec3(f.x,gy-.02,f.y),s));}ADD(g*.8,0.);
  vec2 f=vec2(.35,1.05);q=p-vec3(f.x,ground(f),f.y);ADD(who(q-vec3(-.16,0,0)),4.);ADD(pine(q-vec3(.17,0,.02),.46),1.);}
 if(id==7.){q=p-vec3(0,0,-1.3);for(float i=0.;i<4.;i++)ADD(B(q-vec3(0,.05+i*.1,1.05-i*.13),vec3(1.5,.05,.55),.004),0.);ADD(B(q-vec3(0,1.15,-.1),vec3(1.0,.85,.6),.01),0.);{vec3 w=q;w.x=abs(w.x)-1.95;ADD(B(w-vec3(0,.85,-.25),vec3(1.05,.85,.55),.01),0.);ADD(B(w-vec3(0,1.74,-.25),vec3(1.12,.05,.62),.01),0.);vec3 v=w-vec3(0,.95,.30);v.x=mod(v.x+.24,.48)-.24;float n=max(B(v,vec3(.13,.36,.02),.004),abs(w.x)-.92);ADD(n,2.);}
  {vec3 w=q-vec3(0,0,.78);w.x=w.x-clamp(floor(w.x/.5+.5-.0)*.5,-1.,1.);if(abs(q.x)>.2)ADD(C(w-vec3(0,1.15,0),.07,.76),0.);}ADD(B(q-vec3(0,1.98,.35),vec3(1.22,.09,.62),.01),0.);{vec3 g=q-vec3(0,2.06,.35);ADD(roof(g,1.25,.52,.6),0.);}ADD(B(q-vec3(0,.84,.51),vec3(.22,.46,.03),.006),1.);ADD(C((q-vec3(0,2.24,.95)).xzy,.12,.02),2.);
  for(float i=0.;i<7.;i++){float x=-1.75+i*.58;float z=.75+.32*sin(i*2.4);vec3 w=p-vec3(x,0,z);w.y-=.0;ADD(who(w),i==3.?1.:4.);vec3 h=p-vec3(x+.12*sin(i*5.),.98+.42*H(vec2(i,4.)),z);h.xy=rot(.34*sin(i*7.))*h.xy;h.zy=rot(.55)*h.zy;ADD(B(h,vec3(.115,.008,.115),.002),i==3.?1.:2.);ADD(C(h+vec3(0,.04,0),.062,.034),i==3.?1.:2.);}
  ADD(tree(p-vec3(-3.5,0,-.2),.95),0.);ADD(tree(p-vec3(3.5,0,-.2),1.0),0.);}
 return r;}
vec3 nor(vec3 p){vec2 e=vec2(.0012,-.0012);return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}
void main(){vec3 acc=vec3(0);const int A=3;vec3 L=normalize(vec3(-.74,.52,.42));vec3 ta=vec3(-.15,1.05,-.3),ro=vec3(1.0,2.0,9.4);float zoom=2.72;
 if(id==1.){ta=vec3(0,1.12,-.5);ro=vec3(.8,1.5,9.4);zoom=2.7;}if(id==2.){ta=vec3(.35,1.35,-.3);zoom=2.55;}if(id==3.){ta=vec3(.05,1.15,-.2);ro=vec3(.6,2.4,9.4);zoom=2.85;}if(id==4.){ta=vec3(0,1.25,0);ro=vec3(1.3,2.9,9.4);zoom=2.65;}if(id==5.){ta=vec3(-.1,.95,-.3);zoom=2.85;}if(id==6.){ta=vec3(.1,1.35,-1.);ro=vec3(.4,2.5,9.4);zoom=2.7;}if(id==7.){ta=vec3(0,1.18,-.4);ro=vec3(.9,1.7,9.6);zoom=2.55;}
 vec3 f=normalize(ta-ro),rt=normalize(cross(f,vec3(0,1,0))),up=cross(rt,f);
 for(int i=0;i<A;i++)for(int j=0;j<A;j++){vec2 uv=(gl_FragCoord.xy+(vec2(i,j)+.5)/float(A)-R*.5)/R.y;vec3 rd=normalize(uv.x*rt+uv.y*up+zoom*f);
 vec3 bg=mix(vec3(.90,.90,.885),vec3(.66,.71,.75),smoothstep(-.05,.42,rd.y+.12));bg+=vec3(.12,.075,.02)*exp(-length(uv-vec2(-.72,.18))*2.2);
 float t=4.;vec2 h=vec2(0);bool ok=false;for(int k=0;k<190;k++){h=map(ro+rd*t);if(h.x<.0007*t){ok=true;break;}t+=h.x*.86;if(t>34.)break;}
 vec3 c=bg;if(ok){vec3 p=ro+rd*t,n=nor(p);float m=h.y;float dif=max(dot(n,L),0.);float sh=1.,s=.02;for(int k=0;k<48;k++){float d=map(p+n*.004+L*s).x;sh=min(sh,11.*d/s);s+=clamp(d,.02,.35);if(sh<.003||s>9.)break;}sh=clamp(sh,0.,1.);sh=sh*sh*(3.-2.*sh);
  float ao=0.,w=1.;for(int k=1;k<6;k++){float e=.05*float(k*k)*.5;ao+=(e-map(p+n*e).x)*w;w*=.62;}ao=clamp(1.-1.5*ao,0.,1.);
  vec3 al=vec3(.84,.83,.80);if(m==1.)al=vec3(.72,.022,.028);if(m==2.)al=vec3(.055,.065,.072);if(m==4.)al=vec3(.15,.16,.17);if(m==5.){vec2 q=p.xy-vec2(0,1.75);float hz=smoothstep(.0,.012,q.y+.32+.10*sin(q.x*2.1));al=mix(vec3(.10,.03,.03),mix(vec3(1.4,.75,.42),vec3(.55,.62,.78),smoothstep(-.2,1.,q.y)),hz);al=mix(al,vec3(2.2,1.7,1.1),smoothstep(.30,.29,length(q-vec2(.55,-.02)))*hz);vec3 g=vec3(q.x+.5,q.y+.62,0.)*.8;if(who(g*.75)<.012)al=vec3(.02);g.x-=.2;if(who(g*.75)<.012)al=vec3(.02);}
  if(m==3.&&id==1.){float path=abs(p.x-.35-(p.z-.6)*-.35-.55*sin(p.z*.7+.3));float ro_=smoothstep(.62,.58,path)*smoothstep(-3.6,-2.6,p.z);al=mix(al,vec3(.36,.37,.38),ro_);al=mix(al,vec3(.86),smoothstep(.028,.02,path)*step(.5,fract(p.z*1.4))*ro_);}
  if(m==5.)c=al*.9;else{c=al*(vec3(1.62,1.40,1.12)*dif*sh+vec3(.40,.47,.56)*(.55+.45*n.y)*ao+vec3(.24,.21,.18)*max(-n.y*.5+.5,0.)*ao*.7);float fr=pow(1.-max(dot(n,-rd),0.),5.);c+=(m==2.?.42:.05)*fr*vec3(.9,.95,1.);if(m==1.||m==2.)c+=pow(max(dot(reflect(rd,n),L),0.),42.)*sh*(m==2.?.7:.25);}
  float fog=1.-exp(-pow(max(t-9.,0.)*.105,2.));if(m!=5.)c=mix(c,bg,fog);}
 acc+=c;}
 vec3 c=acc/float(A*A);vec2 v=gl_FragCoord.xy/R-.5;c*=1.04-.34*dot(v,v);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c*1.04,0.,1.),vec3(1./2.2));c+=(H(gl_FragCoord.xy)-.5)*.014;o=vec4(c,1.);}
