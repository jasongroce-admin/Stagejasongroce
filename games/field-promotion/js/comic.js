// Comic look post pass: ink lines from depth, halftone dots in the shadows, warm dusty colours and paper grain.
import * as THREE from 'three';

export class Comic {
  constructor(renderer) {
    this.r = renderer; const s = renderer.getDrawingBufferSize(new THREE.Vector2());
    this.rt = new THREE.WebGLRenderTarget(s.x, s.y, { depthTexture: new THREE.DepthTexture(s.x, s.y), type: THREE.HalfFloatType });
    this.rt.depthTexture.type = THREE.UnsignedIntType;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { tColor: { value: this.rt.texture }, tDepth: { value: this.rt.depthTexture }, res: { value: new THREE.Vector2(s.x, s.y) }, near: { value: 1 }, far: { value: 1400 }, px: { value: Math.max(1, renderer.getPixelRatio()) }, time: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `
        uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 res; uniform float near; uniform float far; uniform float px; uniform float time; varying vec2 vUv;
        float lin(float d){ float z = d * 2.0 - 1.0; return (2.0 * near * far) / (far + near - z * (far - near)); }
        float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main(){
          vec2 o = 1.4 * px / res; vec3 c = texture2D(tColor, vUv).rgb;
          float d0 = lin(texture2D(tDepth, vUv).r);
          float d1 = lin(texture2D(tDepth, vUv + vec2(o.x, 0.0)).r), d2 = lin(texture2D(tDepth, vUv - vec2(o.x, 0.0)).r);
          float d3 = lin(texture2D(tDepth, vUv + vec2(0.0, o.y)).r), d4 = lin(texture2D(tDepth, vUv - vec2(0.0, o.y)).r);
          float lap = abs(d1 + d2 + d3 + d4 - 4.0 * d0) / max(d0, 1.0);
          float edge = smoothstep(0.012, 0.04, lap);
          // colour edges catch the lines inside a silhouette (turret against hull, roofs against walls)
          vec3 c1 = texture2D(tColor, vUv + vec2(o.x, 0.0)).rgb, c3 = texture2D(tColor, vUv + vec2(0.0, o.y)).rgb;
          float ce = smoothstep(0.16, 0.32, length(c - c1) + length(c - c3)) * smoothstep(400.0, 80.0, d0);
          edge = max(edge, ce * 0.65) * smoothstep(900.0, 300.0, d0);
          // warm, dusty grade
          float l = dot(c, vec3(0.299, 0.587, 0.114));
          c = mix(vec3(l), c, 0.82); c *= vec3(1.07, 1.0, 0.86); c = pow(c, vec3(0.95));
          // halftone dots in the shadows
          vec2 g = gl_FragCoord.xy / (5.0 * px); float a = 0.785; g = mat2(cos(a), -sin(a), sin(a), cos(a)) * g;
          float dd = length(fract(g) - 0.5); float shade = smoothstep(0.22, 0.04, l);
          c *= 1.0 - shade * 0.38 * smoothstep(0.32 * shade + 0.08, 0.3 * shade, dd);
          // paper grain and a soft vignette
          c *= 0.95 + 0.07 * hash(floor(gl_FragCoord.xy / px));
          vec2 v = vUv - 0.5; c *= 1.0 - dot(v, v) * 0.55;
          c = mix(c, vec3(0.03, 0.025, 0.02), edge * 0.95);
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.scene = new THREE.Scene(); this.scene.add(this.quad); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad.frustumCulled = false;
  }
  resize() { const s = this.r.getDrawingBufferSize(new THREE.Vector2()); this.rt.setSize(s.x, s.y); this.mat.uniforms.res.value.set(s.x, s.y); this.mat.uniforms.px.value = Math.max(1, this.r.getPixelRatio()); }
  render(scene, camera) { const u = this.mat.uniforms; u.near.value = camera.near; u.far.value = camera.far; this.r.setRenderTarget(this.rt); this.r.render(scene, camera); this.r.setRenderTarget(null); this.r.render(this.scene, this.cam); }
  dispose() { this.rt.dispose(); this.mat.dispose(); }
}
