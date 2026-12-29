/** A full-screen triangle. */
export const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;

// Frosted glass over the blurred app surface. The specular rim, ripple
// and moving highlight use the same bead coordinates as the native renderer.
export const FS = `#version 300 es
precision highp float;
uniform vec2 uRes;uniform float uDpr;uniform vec3 uView,uB,uAcc,uTap;uniform float uSw;
out vec4 o;

float sq(float x){return x*x;}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s;}
float sdBox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
vec2 bead(){return vec2(uB.x,572.-uB.y*46.);}
float shape(vec2 p){
 float bar=sdBox(p-vec2(540.,600.),vec2(404.,62.),46.);
 vec2 q=p-bead();float sx=uB.z;q.x/=sx;q.y*=mix(1.,sx,.35);
 float bd=(length(q)-46.)*min(1.,1./mix(1.,sx,.35));
 return smin(bar,bd,38.);}
vec3 bg(vec2 p){
 float v=smoothstep(526.,671.,p.y);
 vec3 sky=mix(vec3(.99,1.,1.),vec3(.765,.869,.993),v);
 return sky + .028*(fbm(p/170.)-.5);
}
void main(){
 vec2 p=(vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uDpr-uView.xy)/uView.z+vec2(540.);
 float d=shape(p);float e=1.5;
 vec2 g=vec2(shape(p+vec2(e,0.))-d,shape(p+vec2(0.,e))-d)/e;
  if(d>1.2){o=vec4(0.);return;}
  float edge=exp(min(0.,d)/15.);
  vec2 off=-g*edge*46.;
  vec3 fr=vec3(0.);
  for(int i=0;i<4;i++){float an=float(i)*1.5708+.6;fr+=bg(p+off+vec2(cos(an),sin(an))*40.);}
  fr*=.25;
  vec3 glass=mix(bg(p),fr,.48);
  vec2 b=bead(),q=p-b;
  float l=length(q*vec2(1./uB.z,1.08));
  glass=mix(glass,uAcc,.5*exp(-sq(l/100.)));
  glass+=vec3(.09,.08,.05)*edge;
  // tap ripple
  float r=length(p-vec2(uTap.x,600.));
  glass-=vec3(.65,.39,.14)*exp(-sq((r-20.-uTap.y*90.)/3.))*max(0.,1.-uTap.y/.45)*.22*step(0.,uTap.y);
  // rim
  float rim=exp(-sq((d+1.9)/2.));
  float lit=clamp(.62-.57*g.y-.1*g.x,0.,1.);
  glass=mix(glass,mix(vec3(.5,.7,.89),vec3(1.),lit),rim*.9);
  // one soft light sweep across the glass after each landing
  float sx=136.+808.*uSw+(p.y-600.)*.7;
  glass+=vec3(1.)*exp(-sq((p.x-sx)/46.))*sin(3.14159*uSw)*.16;
  glass+=vec3(1.)*.05*smoothstep(-30.,-4.,d)*clamp((600.-p.y)/62.,0.,1.);
  // small specular on the bead cap
  vec2 s=p-(b+vec2(-14.,-20.)*uB.y);
  glass+=vec3(1.)*exp(-dot(s*vec2(.6,1.4),s*vec2(.6,1.4))/60.)*.22*uB.y;
  glass+=(h21(p)-.5)*.012;
  float alpha=(1.-smoothstep(-1.2,1.2,d))*(.77+.2*edge);
  o=vec4(glass*alpha,alpha);}`;
