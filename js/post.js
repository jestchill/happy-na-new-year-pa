/* Magaang na "liwanag" (bloom), pampakinis ng gilid, at kulay. Isang bagsak lang sa screen para kaya ng mahinang GPU. */
(function () {
  var VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  function mat(fs, u, extra) {
    var m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false });
    for (var k in extra) m[k] = extra[k];
    return m;
  }

  var PRE = [
    'uniform sampler2D t; uniform vec2 px; uniform float th; varying vec2 vUv;',
    'vec3 s(vec2 o){ vec3 c = min(texture2D(t, vUv+o*px).rgb, 4.0); return c*smoothstep(th, th+0.12, max(c.r,max(c.g,c.b))); }',
    'void main(){ gl_FragColor = vec4((s(vec2(-1.0))+s(vec2(1.0))+s(vec2(-1.0,1.0))+s(vec2(1.0,-1.0)))*0.25, 1.0); }'
  ].join('\n');
  var DOWN = [
    'uniform sampler2D t; uniform vec2 px; varying vec2 vUv;',
    'void main(){ vec3 c = texture2D(t,vUv).rgb*4.0;',
    '  c += texture2D(t,vUv+px).rgb + texture2D(t,vUv-px).rgb + texture2D(t,vUv+vec2(px.x,-px.y)).rgb + texture2D(t,vUv+vec2(-px.x,px.y)).rgb;',
    '  gl_FragColor = vec4(c/8.0,1.0); }'
  ].join('\n');
  var UP = [
    'uniform sampler2D t; uniform vec2 px; uniform float k; varying vec2 vUv;',
    'void main(){ vec2 x = vec2(px.x*2.0,0.0), y = vec2(0.0,px.y*2.0), e = vec2(px.x,-px.y);',
    '  vec3 c = texture2D(t,vUv+x).rgb + texture2D(t,vUv-x).rgb + texture2D(t,vUv+y).rgb + texture2D(t,vUv-y).rgb;',
    '  c += 2.0*(texture2D(t,vUv+px).rgb + texture2D(t,vUv-px).rgb + texture2D(t,vUv+e).rgb + texture2D(t,vUv-e).rgb);',
    '  gl_FragColor = vec4(c/12.0*k,1.0); }'
  ].join('\n');
  var END = [
    'uniform sampler2D t, b; uniform vec2 px; uniform float k, fade, vig, time, fxaa; varying vec2 vUv;',
    'vec3 tone(vec3 c){ vec3 x = max(c-0.8,0.0); return min(c,0.8) + 0.2*(1.0-exp(-x*3.0)); }',
    'vec3 S(vec2 u){ return tone(texture2D(t,u).rgb); }',
    'float L(vec3 c){ return dot(c, vec3(0.299,0.587,0.114)); }',
    'void main(){',
    '  vec3 c = S(vUv);',
    '  if (fxaa > 0.5) {',
    '    float nw=L(S(vUv-px)), ne=L(S(vUv+vec2(px.x,-px.y))), sw=L(S(vUv+vec2(-px.x,px.y))), se=L(S(vUv+px)), m=L(c);',
    '    float mn=min(m,min(min(nw,ne),min(sw,se))), mx=max(m,max(max(nw,ne),max(sw,se)));',
    '    if (mx-mn > max(0.04, mx*0.10)) {',
    '      vec2 d = vec2(-((nw+ne)-(sw+se)), (nw+sw)-(ne+se)); float r = max((nw+ne+sw+se)*0.03125, 0.0078);',
    '      d = clamp(d/(min(abs(d.x),abs(d.y))+r), -8.0, 8.0)*px;',
    '      vec3 A = 0.5*(S(vUv+d*(1.0/3.0-0.5))+S(vUv+d*(2.0/3.0-0.5))), B = A*0.5+0.25*(S(vUv-d*0.5)+S(vUv+d*0.5));',
    '      float l = L(B); c = (l<mn||l>mx) ? A : B;',
    '    }',
    '  }',
    '  vec3 g = texture2D(b,vUv).rgb*k; c = tone(c + g*(1.0 - 0.55*c));',
    '  c *= (1.0 - vig*smoothstep(0.35,0.85,length(vUv-0.5)))*fade;',
    '  c += (fract(sin(dot(gl_FragCoord.xy+time, vec2(12.9898,78.233)))*43758.5453)-0.5)*0.012;',
    '  gl_FragColor = vec4(c,1.0);',
    '}'
  ].join('\n');

  function Post(renderer) {
    this.r = renderer; this.msaa = 0; this.fade = 1; this.vig = 0.35; this.threshold = 0.9; this.strength = 0.5; this.time = 0;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    this.sc = new THREE.Scene(); this.sc.add(this.quad);
    var V = function () { return { value: new THREE.Vector2() }; }, N = function (x) { return { value: x }; };
    this.mPre = mat(PRE, { t: N(null), px: V(), th: N(0.9) });
    this.mDown = mat(DOWN, { t: N(null), px: V() });
    this.mUp = mat(UP, { t: N(null), px: V(), k: N(0.85) }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
    this.mEnd = mat(END, { t: N(null), b: N(null), px: V(), k: N(0.5), fade: N(1), vig: N(0.35), time: N(0), fxaa: N(1) });
    this.rt = null; this.mips = [];
  }

  Post.prototype.setSize = function (w, h, msaa) {
    w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
    if (this.rt && this.w === w && this.h === h && this.msaa === msaa) return;
    this.w = w; this.h = h; this.msaa = msaa;
    if (this.rt) { this.rt.dispose(); this.mips.forEach(function (m) { m.dispose(); }); }
    var o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.rt = new THREE.WebGLRenderTarget(w, h, o); this.rt.samples = msaa;
    o.depthBuffer = false; this.mips = [];
    for (var i = 0; i < 6; i++) {
      w = Math.max(2, Math.ceil(w / 2)); h = Math.max(2, Math.ceil(h / 2));
      this.mips.push(new THREE.WebGLRenderTarget(w, h, o));
    }
  };

  Post.prototype.pass = function (m, target) { this.quad.material = m; this.r.setRenderTarget(target); this.r.render(this.sc, this.cam); };

  Post.prototype.render = function (scene, camera) {
    var r = this.r, M = this.mips, i, u;
    r.autoClear = true; r.setRenderTarget(this.rt); r.render(scene, camera);
    r.autoClear = false;
    u = this.mPre.uniforms; u.t.value = this.rt.texture; u.px.value.set(1 / this.w, 1 / this.h); u.th.value = this.threshold;
    this.pass(this.mPre, M[0]);
    u = this.mDown.uniforms;
    for (i = 1; i < M.length; i++) { u.t.value = M[i - 1].texture; u.px.value.set(0.5 / M[i].width, 0.5 / M[i].height); this.pass(this.mDown, M[i]); }
    u = this.mUp.uniforms;
    for (i = M.length - 2; i >= 0; i--) { u.t.value = M[i + 1].texture; u.px.value.set(0.5 / M[i + 1].width, 0.5 / M[i + 1].height); this.pass(this.mUp, M[i]); }
    u = this.mEnd.uniforms; u.t.value = this.rt.texture; u.b.value = M[0].texture; u.px.value.set(1 / this.w, 1 / this.h);
    u.k.value = this.strength; u.fade.value = this.fade; u.vig.value = this.vig; u.time.value = this.time; u.fxaa.value = this.msaa ? 0 : 1;
    this.pass(this.mEnd, null);
  };

  window.Post = Post;
})();
