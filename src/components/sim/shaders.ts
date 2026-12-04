export const quadVertex = /* glsl */ `
void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

// Ray-marched black hole. Units: r_s = 1. Photon paths bent with the
// Schwarzschild "a = -1.5 h^2 r / |r|^5" approximation (simplified, not full Kerr).
export const quadFragment = /* glsl */ `
precision highp float;
#define MAX_STEPS 240
uniform vec2 uRes;
uniform float uTime;     // real seconds (twinkle only)
uniform float uSimT;     // simulation time in r_g/c
uniform vec3 uCamPos;
uniform mat3 uCamRot;
uniform float uFov;
uniform float uHorizon;
uniform float uDiskIn;
uniform float uDiskOut;
uniform float uSpin;
uniform float uLensing;
uniform float uGrid;
uniform int uSteps;

float hash(vec3 p){ p = fract(p*0.3183099 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){
  vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x), mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x), mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p){ float v = 0.0, a = 0.5; for(int i=0;i<5;i++){ v += a*noise(p); p *= 2.03; a *= 0.5; } return v; }

vec3 sky(vec3 d){
  vec3 col = vec3(0.0);
  float n = fbm(d*2.2 + vec3(3.1));
  float n2 = fbm(d*4.3 - vec3(1.7));
  col += vec3(0.03,0.06,0.13)*pow(n,2.2)*1.6;
  col += vec3(0.10,0.04,0.16)*pow(n2,3.0)*1.3;
  float band = exp(-pow(dot(d, normalize(vec3(0.35,1.0,0.25)))*3.2, 2.0));
  col += vec3(0.08,0.09,0.13)*band*n*1.3;
  for(int l=0;l<3;l++){
    float scale = 80.0 + float(l)*120.0;
    vec3 p = d*scale; vec3 id = floor(p); vec3 f = fract(p) - 0.5;
    float h = hash(id + float(l)*13.1);
    if(h > 0.94){
      vec3 off = (vec3(hash(id+1.3), hash(id+2.7), hash(id+5.1)) - 0.5)*0.6;
      float dd = length(f - off);
      float tw = 0.8 + 0.2*sin(uTime*(1.0+3.0*hash(id+7.7)) + h*40.0);
      float b = smoothstep(0.11, 0.0, dd)*(h-0.94)/0.06*tw;
      vec3 tint = mix(vec3(0.7,0.82,1.0), vec3(1.0,0.86,0.68), hash(id+9.0));
      col += tint*b*2.0;
    }
  }
  return col;
}

vec3 blackbody(float t){
  vec3 a = mix(vec3(0.85,0.18,0.03), vec3(1.0,0.55,0.18), smoothstep(0.0,0.45,t));
  return mix(a, vec3(1.0,0.92,0.82), smoothstep(0.45,1.0,t));
}

vec4 disk(vec3 p, vec3 rd){
  float r = length(p.xz);
  if(r < uDiskIn || r > uDiskOut) return vec4(0.0);
  float x = (r - uDiskIn)/(uDiskOut - uDiskIn);
  float rg = 2.0*r;
  float om = 1.0/(pow(rg,1.5) + uSpin);      // Kerr prograde orbital frequency, c/r_g
  float ang = atan(p.z, p.x) - om*uSimT;
  vec2 cs = vec2(cos(ang), sin(ang));
  float turb = fbm(vec3(r*1.6, cs*2.6));
  float streak = fbm(vec3(r*7.0, cs*0.9));
  float dens = 0.35 + 0.75*turb*streak*1.8;
  float edge = smoothstep(0.0, 0.06, x)*smoothstep(1.0, 0.35, x);
  float temp = pow(uDiskIn/r, 0.85);
  vec3 vdir = normalize(vec3(-p.z, 0.0, p.x));
  float beta = clamp(sqrt(1.0/rg), 0.0, 0.8);
  float cosT = dot(vdir, -rd);
  float g = sqrt(1.0 - beta*beta)/(1.0 - beta*cosT);
  float I = dens*edge*temp*temp*pow(g, 3.0)*2.4;
  vec3 c = blackbody(clamp(temp*g*0.9, 0.0, 1.0))*I;
  return vec4(c, clamp(I*0.85, 0.0, 1.0)*edge);
}

void main(){
  vec2 uv = (gl_FragCoord.xy - 0.5*uRes)/uRes.y;
  vec3 rd = normalize(uCamRot*vec3(uv*uFov, 1.0));
  vec3 pos = uCamPos; vec3 vel = rd;
  vec3 hv = cross(pos, vel); float h2 = dot(hv, hv);
  vec3 col = vec3(0.0); float alpha = 0.0; float glow = 0.0; bool captured = false;
  for(int i=0;i<MAX_STEPS;i++){
    if(i >= uSteps) break;
    float r = length(pos);
    if(r < uHorizon){ captured = true; break; }
    float dt = clamp(0.07*r, 0.015, 0.9);
    vec3 acc = -1.5*h2*pos/pow(r, 5.0)*uLensing;
    vel += acc*dt;
    vec3 np = pos + vel*dt;
    glow += exp(-pow((r-1.5)*3.0, 2.0))*dt*0.05;
    if(np.y*pos.y < 0.0){
      float t = pos.y/(pos.y - np.y);
      vec3 hit = mix(pos, np, t);
      vec4 d = disk(hit, normalize(vel));
      col += d.rgb*(1.0 - alpha);
      alpha += d.a*(1.0 - alpha);
      if(uGrid > 0.5){
        float rr = length(hit.xz);
        if(rr > uHorizon*1.05 && rr < 26.0){
          float ring = abs(fract(rr) - 0.5);
          float spoke = abs(fract(atan(hit.z, hit.x)/6.2831853*24.0) - 0.5);
          float fw = 0.02 + 0.004*rr;
          float line = max(1.0 - smoothstep(0.0, fw, 0.5-ring), 1.0 - smoothstep(0.0, fw*1.2, 0.5-spoke));
          col += vec3(0.35,0.75,1.0)*line*0.28*smoothstep(26.0, 6.0, rr)*(1.0 - alpha*0.7);
        }
      }
    }
    pos = np;
    if(alpha > 0.985) break;
    if(r > 45.0 && dot(pos, vel) > 0.0) break;
  }
  vec3 bg = captured ? vec3(0.0) : sky(normalize(vel));
  col += bg*(1.0 - alpha);
  col += vec3(1.0,0.72,0.45)*glow*0.5*uLensing;
  col = 1.0 - exp(-col*1.25);
  col = pow(col, vec3(0.95));
  vec2 q = gl_FragCoord.xy/uRes;
  col *= 0.55 + 0.45*pow(16.0*q.x*q.y*(1.0-q.x)*(1.0-q.y), 0.25);
  gl_FragColor = vec4(col, 1.0);
}
`;

export const pointsVertex = /* glsl */ `
attribute float aR;
attribute float aPhi;
attribute float aY;
attribute float aSize;
uniform float uSimT;
uniform float uSpin;
uniform float uPR;
varying float vA;
varying float vHeat;
void main(){
  float rg = 2.0*aR;
  float ph = aPhi + uSimT/(pow(rg,1.5) + uSpin);
  vec3 wp = vec3(cos(ph)*aR, aY, sin(ph)*aR);
  vec4 mv = modelViewMatrix*vec4(wp, 1.0);
  gl_Position = projectionMatrix*mv;
  gl_PointSize = aSize*uPR*(28.0/-mv.z);
  vec3 d = wp - cameraPosition;
  float tt = clamp(dot(-cameraPosition, d)/dot(d, d), 0.0, 1.0);
  float cl = length(cameraPosition + d*tt);
  vA = tt < 0.999 ? smoothstep(2.4, 3.1, cl) : 1.0;
  vHeat = clamp(1.0 - (aR - 2.0)/14.0, 0.0, 1.0);
}
`;

export const pointsFragment = /* glsl */ `
precision highp float;
varying float vA;
varying float vHeat;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  vec3 c = mix(vec3(0.55,0.8,1.0), vec3(1.0,0.7,0.4), vHeat);
  gl_FragColor = vec4(c*a*vA*0.5, 1.0);
}
`;
