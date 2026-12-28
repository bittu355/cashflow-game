#version 300 es
precision highp float;uniform vec2 R;uniform float blue;out vec4 o;
float H(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
const float S=3.4,HW=1.25;
// Towers on a grid, with an avenue left open down the middle.
float tall(vec2 id){float k=H(id+3.1);float a=abs(id.x+.5);return (2.2+k*k*9.+(H(id*1.7)>.8?4.:0.))*(a<1.?.8:1.)*(1.+.02*id.y);}
bool hit(vec3 ro,vec3 rd,out float T,out vec3 n,out vec2 ID,out vec3 q){vec2 p=ro.xz/S;vec2 id=floor(p);vec2 st=sign(rd.xz);vec2 dl=S/abs(rd.xz);vec2 sd=(st*(id-p)+(st*.5)+.5)*dl;
 T=1e9;for(int i=0;i<70;i++){float h=tall(id);vec3 c=vec3((id.x+.5)*S,h*.5,(id.y+.5)*S);vec3 b=vec3(HW,h*.5,HW);if(abs(id.x+.5)<1.)c.x+=sign(id.x+.5)*.35;
  vec3 m=1./rd,k=abs(m)*b,nn=m*(ro-c);vec3 t1=-nn-k,t2=-nn+k;float tN=max(max(t1.x,t1.y),t1.z),tF=min(min(t2.x,t2.y),t2.z);
  if(tN<tF&&tF>0.&&tN>0.){T=tN;n=-sign(rd)*step(t1.yzx,t1.xyz)*step(t1.zxy,t1.xyz);ID=id;q=ro+rd*tN-c;q.y+=h*.5;return true;}
  if(sd.x<sd.y){sd.x+=dl.x;id.x+=st.x;}else{sd.y+=dl.y;id.y+=st.y;}}
 return false;}
vec3 sky(vec3 d){float y=max(d.y,0.);vec3 c=mix(vec3(.20,.36,.26),vec3(.006,.024,.017),pow(smoothstep(-.02,.62,y),.55));c+=vec3(.8,1.,.82)*1.0*exp(-(abs(d.x)*6.5+y*7.));return c;}
vec3 face(vec3 q,vec3 n,vec2 id,float T){if(n.y>.5)return vec3(.012,.02,.017);
 float u=(abs(n.x)>.5?q.z:q.x);float k=H(id+7.);vec2 g=vec2(u*(9.+floor(k*7.)),q.y*(8.5+floor(k*4.)));vec2 c=floor(g),f=fract(g);
 float w=smoothstep(.10,.16,f.x)*smoothstep(.92,.86,f.x)*smoothstep(.16,.24,f.y)*smoothstep(.86,.78,f.y);
 float floor_=H(vec2(c.y,id.x*9.+id.y));float on=step(.80-.42*step(.84,floor_),H(c+id*13.+n.xz*5.));
 vec3 wall=mix(vec3(.006,.012,.009),vec3(.018,.03,.024),k)*(.55+.45*abs(n.z));
 vec3 light=mix(vec3(.62,.95,.70),vec3(.95,1.,.82),H(c+3.))*(.35+.9*H(c*1.3+id));
 vec3 glass=vec3(.010,.028,.020);return mix(wall,mix(glass,light*.62,on),w);}
vec3 shade(vec3 ro,vec3 rd,bool second);
vec3 trace(vec3 ro,vec3 rd,out float D){float T;vec3 n,q;vec2 id;float g=rd.y<0.?-ro.y/rd.y:1e9;bool h=hit(ro,rd,T,n,id,q);vec3 c;D=min(h?T:1e9,g);
 if(h&&T<g)c=face(q,n,id,T);else if(g<1e8)c=vec3(-1.);else{c=sky(rd);return c;}
 float fog=1.-exp(-D*.021);if(c.x>=0.)c=mix(c,sky(vec3(rd.x,.03,rd.z))*vec3(.62,.72,.64),fog);return c;}
void main(){vec3 acc=vec3(0);const int N=4;for(int i=0;i<N;i++)for(int j=0;j<N;j++){vec2 uv=(gl_FragCoord.xy+(vec2(i,j)+.5)/float(N)-R*vec2(.5,.30))/R.y;
 vec3 ro=vec3(.0,.62,1.),rd=normalize(vec3(uv.x*1.08,uv.y*1.08,1.));float D;vec3 c=trace(ro,rd,D);
 if(c.x<0.){vec3 p=ro+rd*D;vec2 w=p.xz*vec2(5.,1.4);float a=H(floor(p.xz*60.))-.5;float puddle=smoothstep(.2,.7,.5+.5*sin(w.x*.8+sin(w.y))*sin(w.y*.9+cos(w.x*.6)));
  vec3 n=normalize(vec3(a*.05*(1.-puddle)+.006*sin(p.z*40.),1.,(H(floor(p.zx*47.))-.5)*.22*(1.-puddle*.8)));vec3 r=reflect(rd,n);r.y=abs(r.y);float D2;vec3 m=trace(p+vec3(0,.002,0),r,D2);
  float f=.10+.9*pow(1.-max(-rd.y,0.),4.);c=vec3(.010,.017,.014)+max(m,0.)*f*(.45+.5*puddle);
  float x=abs(p.x);float dash=smoothstep(.035,.02,x)*step(.45,fract(p.z*.55));c+=vec3(.16,.2,.17)*dash*exp(-D*.05);
  float curb=smoothstep(.03,.0,abs(x-1.02));c+=vec3(.05,.08,.065)*curb;
  float fog=1.-exp(-D*.021);c=mix(c,sky(vec3(rd.x,.03,rd.z))*vec3(.62,.72,.64),fog);}
 acc+=c;}
 vec3 c=acc/float(N*N);vec2 v=gl_FragCoord.xy/R-.5;c*=1.12-.9*dot(v,v);
 c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.05));c+=(H(gl_FragCoord.xy)-.5)*.02;o=vec4(c,1.);}
