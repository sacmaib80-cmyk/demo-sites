import*as s from"./vendor/three.module.min.js";export const GI_MAX=6,U={pA:{value:null},pB:{value:null},pK:{value:1},pOn:{value:0},aPos:{value:new s.Vector3},aMin:{value:new s.Vector3},aMax:{value:new s.Vector3},aBox:{value:0},bPos:{value:new s.Vector3},bMin:{value:new s.Vector3},bMax:{value:new s.Vector3},bBox:{value:0},rZen:{value:new s.Color},rHor:{value:new s.Color},rGnd:{value:new s.Color}};const G=`
varying vec3 vGI, vWP;
uniform samplerCube pA, pB; uniform float pK, pOn, aBox, bBox; uniform vec3 aPos, aMin, aMax, bPos, bMin, bMax, rZen, rHor, rGnd;
uniform float rF, rLod, rMetal, sheen, trans;
vec3 boxR(vec3 p, vec3 r, vec3 c, vec3 lo, vec3 hi, float on){
  if (on < 0.5) return r;
  p = clamp(p, lo + 0.01, hi - 0.01);
  vec3 s = vec3(abs(r.x) < 1e-4 ? 1e-4 : r.x, abs(r.y) < 1e-4 ? 1e-4 : r.y, abs(r.z) < 1e-4 ? 1e-4 : r.z);
  vec3 t = max((hi - p) / s, (lo - p) / s);
  return p + r * min(t.x, min(t.y, t.z)) - c;
}
vec3 skyR(vec3 r){ return r.y > 0.0 ? mix(rHor, rZen, pow(r.y, 0.5)) : mix(rHor * 0.6, rGnd, smoothstep(0.0, -0.25, r.y)); }
vec3 probeAt(vec3 r, float lod){
  if (pOn < 0.5) return skyR(r);
  vec3 b = textureLod(pB, boxR(vWP, r, bPos, bMin, bMax, bBox), lod).rgb;
  if (pK > 0.995) return b;
  return mix(textureLod(pA, boxR(vWP, r, aPos, aMin, aMax, aBox), lod).rgb, b, pK);
}
#ifdef USE_SHADOWMAP
float sunShadow(){
  #if NUM_DIR_LIGHT_SHADOWS > 0
  vec4 q = vDirectionalShadowCoord[0]; vec3 c = q.xyz / q.w; c.z += directionalLightShadows[0].shadowBias;
  if (c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0 || c.z > 1.0) return 1.0;
  float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832;
  vec2 e = vec2(cos(a), sin(a)) * 1.15 / directionalLightShadows[0].shadowMapSize, f = vec2(-e.y, e.x) * 0.55;
  return 0.25 * (textureLod(directionalShadowMap[0], vec3(c.xy + e, c.z), 0.0) + textureLod(directionalShadowMap[0], vec3(c.xy - e, c.z), 0.0) + textureLod(directionalShadowMap[0], vec3(c.xy + f, c.z), 0.0) + textureLod(directionalShadowMap[0], vec3(c.xy - f, c.z), 0.0));
  #else
  return 1.0;
  #endif
}
#endif
`,H=`
  vec3 wN = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
  #if NUM_DIR_LIGHTS > 0
  float nl = dot(normal, directionalLights[0].direction);
  float lit = max(nl, 0.0) + trans * max(-nl, 0.0);
  if (lit > 0.0 && directionalLights[0].color.r > 0.0) {
    #ifdef USE_SHADOWMAP
    lit *= sunShadow();
    #endif
    reflectedLight.directDiffuse = directionalLights[0].color * lit * RECIPROCAL_PI * diffuseColor.rgb;
  }
  #endif
  reflectedLight.indirectDiffuse = vGI * diffuseColor.rgb;
`,O=`
  vec3 wV = normalize(cameraPosition - vWP); float nv = clamp(dot(wN, wV), 0.0, 1.0);
  #ifdef SHINY
  {
    vec3 wR = reflect(-wV, wN);
    float gl = dot(vGI, vec3(0.3, 0.59, 0.11));
    vec3 rc = probeAt(wR, rLod);
    vec3 av = probeAt(wN, 5.0);
    rc *= clamp(gl / max(dot(av, vec3(0.3, 0.59, 0.11)), 1e-4) * 1.6, 0.06, 1.0);
    float F = rF + (1.0 - rF) * pow(1.0 - nv, 5.0) * exp2(-rLod * 0.55);
    outgoingLight = mix(outgoingLight * (1.0 - F) + rc * F, (reflectedLight.directDiffuse * 1.5 + reflectedLight.indirectDiffuse * 0.35) + rc * diffuseColor.rgb * 1.3, rMetal);
  }
  #endif
  outgoingLight += (reflectedLight.indirectDiffuse + reflectedLight.directDiffuse * 0.6) * sheen * pow(1.0 - nv, 3.0);
`;export function houseMat(r){const n=new s.MeshLambertMaterial({vertexColors:!0,map:r.map||null,side:r.two?s.DoubleSide:s.FrontSide});r.color&&n.color.setRGB(r.color[0],r.color[1],r.color[2]);const m={rF:{value:r.f0||.04},rLod:{value:r.lod||0},rMetal:{value:r.metal||0},sheen:{value:r.sheen||0},trans:{value:r.trans||0}},p=r.f0!=null;return n.onBeforeCompile=f=>{Object.assign(f.uniforms,U,m),f.vertexShader=f.vertexShader.replace("#include <common>",`#include <common>
attribute vec4 gi; varying vec3 vGI, vWP;`).replace("#include <fog_vertex>",`#include <fog_vertex>
  vGI = gi.rgb * gi.rgb * `+GI_MAX.toFixed(1)+"; vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;"),f.fragmentShader=(p?`#define SHINY
`:"")+f.fragmentShader.replace("#include <shadowmap_pars_fragment>","#include <shadowmap_pars_fragment>"+G).replace("#include <lights_fragment_begin>",H).replace("#include <lights_fragment_maps>","").replace("#include <lights_fragment_end>","").replace("#include <envmap_fragment>",O)},n.customProgramCacheKey=()=>"house"+(p?1:0),n}export async function loadLight(r){try{const n=await fetch(r);if(!n.ok)return null;const m=await new Response(n.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(),p=new DataView(m),f=p.getUint32(0,!0),i=JSON.parse(new TextDecoder().decode(new Uint8Array(m,4,f))),M=new Uint8Array(m,4+f),d=i.verts*3,c={};return i.fields.forEach((t,e)=>{const a=M.subarray(e*d,(e+1)*d),o=new Float32Array(d);for(let u=0;u<3;u++){let g=0;for(let l=0;l<i.verts;l++){g=g+a[u*i.verts+l]&255;const v=g/255;o[l*3+u]=v*v*t.max}}c[t.name]=o}),{head:i,fields:c}}catch{return null}}export function createLight(r,n){const m=r.reduce((c,t)=>c+t.geo.attributes.position.count,0);let p=0;for(const c of r){const t=c.geo.attributes.position.array;for(let e=0;e<t.length;e+=7)p+=Math.abs(t[e])}const f=!!n&&n.head.verts===m&&Math.abs(n.head.sum-p)<2;for(const c of r){const t=c.geo.attributes.position.count,e=new s.BufferAttribute(new Uint16Array(t*4),4,!0);e.setUsage(s.DynamicDrawUsage),c.geo.setAttribute("gi",e),c.parts.forEach(a=>a.setAttribute("gi",e))}const i=new Float32Array(1025),M=(c,t)=>{for(let e=0;e<=1024;e++){const a=Math.max(1e-4,e/1024*(e/1024)*2);i[e]=1+(t-1)/(1+Math.pow(a/c,1.2))}},d=c=>{const t=Math.sqrt(Math.max(0,c)/GI_MAX);return t>=1?65535:t*65535|0};return{ok:f,total:m,sum:p,apply(c,t,e,a,o,u,g){let l=0;if(M(u,g),!f){for(const R of r){const A=R.geo,w=A.attributes.normal.array,x=A.attributes.gi.array;for(let S=0,y=0;S<w.length;S+=3,y+=4){const b=w[S+1]*.5+.5;x[y]=d(o[0][0]*b+o[1][0]*(1-b)),x[y+1]=d(o[0][1]*b+o[1][1]*(1-b)),x[y+2]=d(o[0][2]*b+o[1][2]*(1-b))}A.attributes.gi.needsUpdate=!0}return}const v=n.head.times;let h=0;for(;h<v.length-2&&c>v[h+1];)h++;const L=Math.min(1,Math.max(0,(c-v[h])/(v[h+1]-v[h]))),_=n.fields.sky,P=n.fields.lamp,C=n.fields["s"+v[h]],B=n.fields["s"+v[h+1]],z=[e[0]*(1-L),e[1]*(1-L),e[2]*(1-L)],D=[e[0]*L,e[1]*L,e[2]*L];for(const R of r){const A=R.geo,w=A.attributes.gi.array;for(let x=0;x<w.length;x+=4,l+=3){const S=_[l]*t[0]+P[l]*a[0]+C[l]*z[0]+B[l]*D[0],y=_[l+1]*t[1]+P[l+1]*a[1]+C[l+1]*z[1]+B[l+1]*D[1],b=_[l+2]*t[2]+P[l+2]*a[2]+C[l+2]*z[2]+B[l+2]*D[2],I=S*.3+y*.59+b*.11,F=I>=2?1:i[Math.sqrt(I*.5)*1024|0];w[x]=d(S*F),w[x+1]=d(y*F),w[x+2]=d(b*F)}A.attributes.gi.needsUpdate=!0}}}}export function createProbes(r,n,m){const p=()=>{const e=new s.WebGLCubeRenderTarget(128,{type:s.HalfFloatType,generateMipmaps:!0,minFilter:s.LinearMipmapLinearFilter});return{t:e,cam:new s.CubeCamera(.05,400,e),room:null}};let f=p(),i=p(),M=0;n.add(f.cam,i.cam);const d=(e,a)=>{U["p"+e.toUpperCase()].value=a.t.texture;const o=a.room;o&&(U[e+"Pos"].value.copy(o.c),U[e+"Min"].value.copy(o.lo),U[e+"Max"].value.copy(o.hi),U[e+"Box"].value=o.ext?0:1)},c=(e,a)=>{const o=U.pOn.value,u=a.map(v=>v.visible);a.forEach(v=>{v.visible=!1}),U.pOn.value=0;const g=U.pA.value,l=U.pB.value;U.pA.value=t,U.pB.value=t,e.cam.position.copy(e.room.c),e.cam.update(r,n),U.pA.value=g,U.pB.value=l,a.forEach((v,h)=>{v.visible=u[h]}),U.pOn.value=o},t=new s.CubeTexture(Array.from({length:6},()=>{const e=document.createElement("canvas");return e.width=e.height=1,e}));return t.needsUpdate=!0,U.pA.value=U.pB.value=t,{find(e,a,o){return m.find(u=>u.level===e&&a>=u.lo.x&&a<=u.hi.x&&o>=u.lo.z&&o<=u.hi.z)||null},enter(e,a,o){if(!e){U.pOn.value=0,i.room=null;return}if(i.room===e)return;const u=!i.room,g=f;f=i,i=g,i.room=e,c(i,o),d("b",i),u||d("a",f),U.pOn.value=1,M=u?-1e9:a,U.pK.value=u?1:0},refresh(e){i.room&&(c(i,e),U.pK.value=1)},fade(e){return U.pK.value>=1?!1:(U.pK.value=Math.min(1,(e-M)/450),U.pK.value<1)}}}
