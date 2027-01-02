// HDR bloom, ACES tone map, colour grade, optional depth of field, letterbox is CSS.
import * as THREE from 'three';

const vs = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';

export class Post {
  constructor(renderer) {
    this.R = renderer;
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.s = new THREE.Scene(); this.s.add(this.q);
    const f = (fr, u) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fr, depthTest: false, depthWrite: false });
    this.bright = f(`uniform sampler2D t; uniform float th; varying vec2 u; void main(){ vec3 c=texture2D(t,u).rgb; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(th,th*2.4,l),1.); }`, { t: { value: null }, th: { value: 1.15 } });
    this.blur = f(`uniform sampler2D t; uniform vec2 px; varying vec2 u; void main(){ vec3 c=texture2D(t,u).rgb*0.3; c+=texture2D(t,u+px).rgb*0.18; c+=texture2D(t,u-px).rgb*0.18; c+=texture2D(t,u+vec2(px.x,-px.y)).rgb*0.17; c+=texture2D(t,u-vec2(px.x,-px.y)).rgb*0.17; gl_FragColor=vec4(c,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.fin = f(`uniform sampler2D t,b,d; uniform float ex,bl,dof,focus,near,far,letter; varying vec2 u;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.,1.); }
      void main(){
        vec3 c=texture2D(t,u).rgb;
        if(dof>0.5){ float z=texture2D(d,u).r; float dist=near*far/(far-z*(far-near)); float coc=clamp(abs(dist-focus)/focus,0.,1.);
          vec3 bokeh=texture2D(t,u+vec2(0.002,0.)).rgb+texture2D(t,u-vec2(0.002,0.)).rgb+texture2D(t,u+vec2(0.,0.003)).rgb+texture2D(t,u-vec2(0.,0.003)).rgb; c=mix(c,bokeh*0.25,coc*0.85); }
        c+=texture2D(b,u).rgb*bl; c*=ex; c=aces(c);
        float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.06); c=mix(c,c*vec3(1.04,1.0,0.94),0.18);
        vec2 v=u-0.5; c*=1.-dot(v,v)*0.45;
        if(letter>0.5 && (u.y<0.09||u.y>0.91)) c=vec3(0.);
        c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055, step(vec3(.0031308),c));
        gl_FragColor=vec4(c,1.);
      }`, { t: { value: null }, b: { value: null }, d: { value: null }, ex: { value: 1.05 }, bl: { value: 0.55 }, dof: { value: 0 }, focus: { value: 40 }, near: { value: 0.5 }, far: { value: 8000 }, letter: { value: 0 } });
  }
  size(w, h) {
    this.rt?.dispose(); this.b0?.dispose(); this.b1?.dispose();
    const opt = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.rt = new THREE.WebGLRenderTarget(w, h, { ...opt, depthBuffer: true });
    this.rt.depthTexture = new THREE.DepthTexture(w, h);
    this.b0 = new THREE.WebGLRenderTarget(Math.max(2, w >> 1), Math.max(2, h >> 1), opt);
    this.b1 = new THREE.WebGLRenderTarget(Math.max(2, w >> 2), Math.max(2, h >> 2), opt);
  }
  pass(mat, target) { this.q.material = mat; this.R.setRenderTarget(target); this.R.render(this.s, this.cam); }
  draw(scene, camera, bloom, dof, letter) {
    this.R.setRenderTarget(this.rt); this.R.clear(); this.R.render(scene, camera);
    if (bloom) {
      this.bright.uniforms.t.value = this.rt.texture; this.pass(this.bright, this.b0);
      this.blur.uniforms.t.value = this.b0.texture; this.blur.uniforms.px.value.set(1 / this.b0.width, 0); this.pass(this.blur, this.b1);
      this.blur.uniforms.t.value = this.b1.texture; this.blur.uniforms.px.value.set(0, 1 / this.b1.height); this.pass(this.blur, this.b0);
    }
    const F = this.fin.uniforms;
    F.t.value = this.rt.texture; F.b.value = bloom ? this.b0.texture : this.rt.texture; F.d.value = this.rt.depthTexture;
    F.bl.value = bloom ? 0.42 : 0; F.ex.value = 1.38; F.dof.value = dof ? 1 : 0; F.letter.value = letter ? 1 : 0;
    F.near.value = camera.near; F.far.value = camera.far;
    this.pass(this.fin, null);
  }
}
