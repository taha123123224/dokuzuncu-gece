// Dokuzuncu Gece: sitedeki üç canlı sahne (dış cephe, ev turu, karakterler)
'use strict';
const SAHNE = (() => {
  const T = window.T3, AZ = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const MOBIL = matchMedia('(pointer:coarse)').matches || innerWidth < 760;
  // Godot'taki (x, y, z-yukarı) koordinatı three.js'e çevirir
  const P = (x, y, z = 0) => new T.Vector3(x, z, -y);

  // ---------- dosyalar: sunucuda tek tek, pakette veri/*.js içinden
  const kutu = {}, betik = {};
  window.PAKET = o => Object.assign(kutu, o);
  const betikAl = g => betik[g] ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'veri/' + g + '.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
  async function al(ad, grup) {
    if (window.AYAR.paket) {
      await betikAl(grup);
      const b = atob(kutu[ad]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
      return u.buffer;
    }
    const r = await fetch(ad); if (!r.ok) throw Error(ad + ' ' + r.status);
    return r.arrayBuffer();
  }

  // ---------- malzemeler
  let tarif = null; const dokular = {}, mallar = {};
  const veri = async () => tarif ??= JSON.parse(new TextDecoder().decode(await al('sahne.json', 'ortak')));
  function doku(ad, grup, renkli) {
    const k = ad + (renkli ? 'c' : '');
    return dokular[k] ??= (async () => {
      const bm = await createImageBitmap(new Blob([await al('doku/' + ad, grup)], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
      const t = new T.Texture(bm); t.flipY = false; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (renkli) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t;
    })();
  }
  const ilgi = [];                       // doku gelince sahneyi yeniden çizdirmek için
  const uyar = () => ilgi.forEach(f => f());
  function tak(m, yer, ad, grup, olcek) {
    doku(ad, grup, yer === 'map').then(t => { let x = t; if (olcek) { x = t.clone(); x.repeat.set(olcek[0], olcek[1]); x.needsUpdate = true; } m[yer] = x; m.needsUpdate = true; uyar(); }).catch(() => {});
  }
  // oyundaki "eski" gölgelendiricisinin sade hâli: duvarlarda is, alt ve üst kenarda kir
  const kirU = { value: null };
  function kirlet(m) {
    m.onBeforeCompile = s => {
      s.uniforms.kir = kirU;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 dw; varying vec3 dn;').replace('#include <begin_vertex>', '#include <begin_vertex>\ndw=(modelMatrix*vec4(position,1.)).xyz; dn=normalize(mat3(modelMatrix)*normal);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 dw; varying vec3 dn; uniform sampler2D kir;').replace('#include <map_fragment>', `#include <map_fragment>
        { float dv=1.-smoothstep(.4,.8,abs(dn.y)), h=mod(dw.y+.02,3.); vec2 w=abs(dn.y)>.6?dw.xz:vec2(dw.x+dw.z,-dw.y);
          float k1=texture2D(kir,w*.23+vec2(.13,0.)).r, k2=texture2D(kir,w*.71+vec2(.5,.27)).r;
          float l=clamp(k1*1.1*(.5+k2),0.,1.); diffuseColor.rgb*=1.-.45*l; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.02,.88,.66),l);
          float dip=(1.-smoothstep(0.,.55,h))*dv, ust=smoothstep(2.2,2.72,h)*dv; diffuseColor.rgb*=1.-.5*dip*(.4+k2*.7); diffuseColor.rgb*=1.-.4*ust*(.4+k1); }`);
    };
    m.customProgramCacheKey = () => 'kir';
  }
  function mal(ad, grup) {
    const k = ad.replace(/x\d*$/, 'x'); if (mallar[k]) return mallar[k];
    const t = tarif.mal[k] || { r: [.5, .5, .5, 1], p: .8 };
    const m = new T.MeshStandardMaterial({ roughness: Math.max(.12, t.p), metalness: t.m ? .85 : 0, side: T.DoubleSide });
    m.color.setRGB(Math.min(t.r[0], 1.6), Math.min(t.r[1], 1.6), Math.min(t.r[2], 1.6), T.SRGBColorSpace);
    if (t.a) tak(m, 'map', t.a, grup, t.u); if (t.n) tak(m, 'normalMap', t.n, grup, t.u);
    if (t.s === 2 || t.s === 3) m.alphaTest = .35;
    if (t.s === 1 || t.s === 4) { m.transparent = true; m.opacity = t.r[3] ?? 1; m.depthWrite = false; }
    if (t.e) { m.emissive.setRGB(...t.e, T.SRGBColorSpace); m.emissiveIntensity = Math.min(t.eg, 5); m.userData.lamba = m.emissiveIntensity; }
    if (t.g === 'eski') kirlet(m);
    if (t.g === 'ayna') { m.color.set(0x14181a); m.metalness = .9; m.roughness = .12; }
    return mallar[k] = m;
  }
  const yukleyici = new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder);
  const glb = async (ad, grup) => yukleyici.parseAsync(await al('model/' + ad + '.glb', grup), '');
  async function kirHazir() { if (!kirU.value) { kirU.value = new T.Texture(); doku('kir.webp', 'ortak').then(t => { kirU.value = t; uyar(); }); } }

  // ---------- ortak sahne kabuğu: yalnız görünürken çizer
  function kabuk(tuval, { fov = 55, poz = 1.1, golge = true } = {}) {
    const g = new T.WebGLRenderer({ canvas: tuval, antialias: !MOBIL, powerPreference: 'high-performance' });
    g.setPixelRatio(Math.min(devicePixelRatio, MOBIL ? 1.25 : 1.5)); g.toneMapping = T.AgXToneMapping; g.toneMappingExposure = poz; g.shadowMap.enabled = golge; g.shadowMap.type = T.PCFSoftShadowMap;
    const s = new T.Scene(), c = new T.PerspectiveCamera(fov, 1, .03, 160), o = { g, s, c, kare: () => {}, boy: () => {}, son: 0, gor: false, ac: true };
    const boyut = () => { const w = tuval.clientWidth, h = tuval.clientHeight; if (!w || !h) return; g.setSize(w, h, false); c.aspect = w / h; o.boy(w, h); c.updateProjectionMatrix(); };
    const goz = new ResizeObserver(boyut); goz.observe(tuval); boyut();
    const gz = new IntersectionObserver(e => { o.gor = e[0].isIntersecting; if (o.gor) baslat(); }); gz.observe(tuval);
    let calis = false;
    const don = z => { if (!o.gor || document.hidden) { calis = false; return; } const d = Math.min(.05, (z - o.son) / 1000 || .016); o.son = z; o.kare(d, z / 1000); g.render(s, c); requestAnimationFrame(don); };
    const baslat = () => { if (!calis) { calis = true; requestAnimationFrame(don); } };
    document.addEventListener('visibilitychange', baslat); o.baslat = baslat; o.boyut = boyut; return o;
  }
  const yumusak = (a, b, h, d) => a + (b - a) * (1 - Math.exp(-h * d));

  // ---------- karakterler
  const EK = {}; // yüz ifadesi adları
  function kisiMal(ad, tur) {
    const k = 'k_' + ad + tur; if (mallar[k]) return mallar[k];
    const m = new T.MeshStandardMaterial({ roughness: tur === 'kafa' ? .58 : .82, side: T.DoubleSide });
    if (tur === 'sac' && ad === 'varlik') { m.color.setRGB(.012, .011, .012); m.roughness = .34; }
    else if (tur === 'sac') { tak(m, 'map', ad + '_sac.webp', ad); m.alphaTest = .42; m.roughness = .5; m.alphaToCoverage = true; }
    else if (tur === 'bez') { tak(m, 'map', 'varlik_bez_a.webp', ad); m.roughness = .95; }
    else { tak(m, 'map', `${ad}_${tur}_a.webp`, ad); tak(m, 'normalMap', `${ad}_${tur}_n.webp`, ad); }
    if (ad === 'varlik') { if (tur === 'govde') m.color.setRGB(.36, .36, .39, T.SRGBColorSpace); if (tur === 'kafa') m.color.setRGB(.58, .57, .60, T.SRGBColorSpace); }
    return mallar[k] = m;
  }
  async function kisi(ad) {
    const d = await glb(ad, ad), n = d.scene, yuz = [], kemik = {};
    n.traverse(q => {
      if (q.isBone || q.name.startsWith('Bip')) kemik[q.name] = q;
      if (!q.isMesh) return; const o = q.material.name; q.frustumCulled = false; q.castShadow = true; q.receiveShadow = true;
      q.material = kisiMal(ad, /head/.test(o) ? 'kafa' : /opac/.test(o) ? 'sac' : /bez/.test(o) ? 'bez' : 'govde'); if (q.morphTargetDictionary) yuz.push(q);
    });
    const mx = new T.AnimationMixer(n), h = {}; for (const a of d.animations) h[a.name] = mx.clipAction(a);
    let simdi = null, kt = 2, kf = 0; const v = {};
    const o = {
      n, h, kemik, hedef: {}, agiz: 0, kirpar: ad !== 'varlik',
      oyna(a, gec = .6) { const y = h[a] || h.dur; if (y === simdi) return; y.reset(); y.setLoop(a === 'dur' || a === 'dinle' || a.startsWith('konus') ? T.LoopPingPong : T.LoopRepeat).play(); if (simdi) y.crossFadeFrom(simdi, gec, false); simdi = y; },
      kare(d) {
        mx.update(d); if (o.sonra) o.sonra();
        kt -= d; if (kt < 0) { kt = 2 + Math.random() * 3.5; kf = 1; } kf = Math.max(0, kf - d * 7);
        const w = { ...o.hedef, EyeBlink: o.kirpar ? Math.sin(Math.min(1, kf) * Math.PI) : 0, JawOpen: o.agiz * .32, _aa: o.agiz * .6 };
        for (const k in w) v[k] = yumusak(v[k] || 0, w[k], k === 'EyeBlink' ? 60 : 16, d);
        for (const q of yuz) for (const [ek, i] of Object.entries(q.morphTargetDictionary)) { let s = 0; for (const k in v) if (ek.includes(k)) s = v[k]; q.morphTargetInfluences[i] = s; }
      }
    };
    if (ad === 'varlik') { // oyundaki gibi uzatılmış kollar, boyun, gövde
      n.scale.y = 1.05; const U = { 'L UpperArm': 1.30, 'R UpperArm': 1.30, 'L Forearm': 1.36, 'R Forearm': 1.36, 'Neck': 1.45, 'Spine1': 1.10, 'Spine2': 1.08, 'L Thigh': 1.05, 'R Thigh': 1.05 }, L = [];
      for (const k in kemik) for (const u in U) if (k.replace(/[_.]/g, ' ').replace('Bip01 ', '').replace('Bip01', '') === u.replace(' ', k.includes('_') ? ' ' : '')) for (const c of kemik[k].children) if (c.isBone) L.push([c, c.position.clone(), U[u]]);
      o.sonra = () => { for (const [c, p, u] of L) c.position.copy(p).multiplyScalar(u); }; o.uzat = L.length;
    }
    o.oyna('dur', 0); return o;
  }

  // ========== 1) GİRİŞ: gece, yağmur, bahçe kapısı
  async function cephe(tuval, haber) {
    const o = kabuk(tuval, { fov: 50, poz: 1.25, golge: !MOBIL }), { s, c } = o; ilgi.push(o.baslat);
    s.background = new T.Color(0x070c18); s.fog = new T.Fog(0x0a1120, 14, 62);
    const gok = new T.Mesh(new T.SphereGeometry(90, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { sim: { value: 0 } }, vertexShader: 'varying vec3 y;void main(){y=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 y;uniform float sim;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){vec3 d=normalize(y);float u=max(d.y,0.);vec2 p=d.xz/(u+.18)*1.4;float b=n(p)*.55+n(p*2.3)*.3+n(p*5.1)*.15;vec3 a=mix(vec3(.052,.078,.130),vec3(.010,.018,.040),smoothstep(0.,.55,u));a=mix(a,vec3(.085,.112,.165),smoothstep(.45,.85,b)*(1.-u)*.75);a+=vec3(.42,.52,.72)*sim*(.25+b*.8);gl_FragColor=vec4(a,1.);}` }));
    s.add(gok);
    const ay = new T.DirectionalLight(0x7f9be0, 1.1); ay.position.set(-14, 20, 22); ay.target.position.set(5.5, 0, 2);
    if (!MOBIL) { ay.castShadow = true; ay.shadow.mapSize.set(2048, 2048); const k = ay.shadow.camera; k.left = -20; k.right = 20; k.top = 18; k.bottom = -14; k.far = 70; ay.shadow.bias = -.0008; ay.shadow.normalBias = .04; }
    const gokI = new T.HemisphereLight(0x33456e, 0x0b0a0a, .85); s.add(ay, ay.target, gokI);
    const kapiI = new T.PointLight(0xffb566, 16, 11, 1.7); kapiI.position.copy(P(5.4, -.9, 2.2)); s.add(kapiI);
    const fnI = new T.PointLight(0xff9a48, 5, 7, 1.8); fnI.position.copy(P(2.0, -6.62, 2.5)); s.add(fnI);
    const sok = new T.SpotLight(0xffc07a, 150, 17, .95, .8, 1.7); sok.position.copy(P(8.4, -13.4, 4.3)); sok.target.position.copy(P(7.6, -11.2, 0)); s.add(sok, sok.target);
    const sim = new T.DirectionalLight(0xc6d6ff, 0); sim.position.set(12, 18, 16); s.add(sim);
    await veri(); await kirHazir();
    const d = await glb('dis', 'dis'); haber(.6);
    d.scene.traverse(q => { if (q.isMesh) { const cam = tarif.mal[q.material.name.replace(/x\d*$/, 'x')]?.ad === 'pencere'; q.material = mal(q.material.name, 'dis'); q.castShadow = !cam; q.receiveShadow = true; } });
    s.add(d.scene);
    // üst kattaki tek ışıklı pencere ve arkasındaki gölge
    const pen = new T.Mesh(new T.PlaneGeometry(1.5, 1.6), new T.MeshBasicMaterial({ color: 0xc98a3c, fog: false })); pen.position.copy(P(6.55, .34, 4.45)); pen.material.color.multiplyScalar(.85); s.add(pen);
    // yağmur
    const N = AZ ? 0 : MOBIL ? 900 : 2200, yp = new Float32Array(N * 6), yv = new Float32Array(N);
    for (let i = 0; i < N; i++) { const x = -8 + Math.random() * 28, z = 1 + Math.random() * 16, y = Math.random() * 10; yp.set([x, y, z, x + .03, y + .34, z], i * 6); yv[i] = 9 + Math.random() * 5; }
    const yg = new T.BufferGeometry(); yg.setAttribute('position', new T.BufferAttribute(yp, 3)); const yag = new T.LineSegments(yg, new T.LineBasicMaterial({ color: 0x9fb4da, transparent: true, opacity: .20 })); yag.frustumCulled = false; s.add(yag);
    let px = 0, py = 0, fx = 0, fy = 0, simT = 5, simG = 0, siluet = null; addEventListener('pointermove', e => { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; }, { passive: true });
    const taban = P(5.7, -15.6, 1.45), bak = P(5.6, 0, 3.5);
    o.boy = (w, h) => { const dar = w < 760; c.fov = dar ? 62 : 46; dar ? c.setViewOffset(w, h, 0, h * .13, w, h) : c.setViewOffset(w, h, -w * .19, 0, w, h); };
    o.boyut();
    o.kare = (dt, t) => {
      fx = yumusak(fx, px, 2, dt); fy = yumusak(fy, py, 2, dt);
      const kay = Math.min(1, scrollY / innerHeight); c.position.set(taban.x + fx * 1.1, taban.y - fy * .35 + kay * .5, taban.z - kay * 3.2 + Math.sin(t * .25) * .05); c.lookAt(bak.x + fx * .4, bak.y, bak.z);
      kapiI.intensity = 16 * (.9 + .1 * Math.sin(t * 11) * Math.sin(t * 3.7)) * (Math.sin(t * .9) > .985 ? .3 : 1); fnI.intensity = 5 * (.8 + .2 * Math.sin(t * 9 + Math.sin(t * 5)));
      for (let i = 0; i < N; i++) { const k = i * 6; let y = yp[k + 1] - yv[i] * dt; if (y < 0) y += 10; yp[k + 1] = y; yp[k + 4] = y + .34; } if (N) yg.attributes.position.needsUpdate = true;
      simT -= dt; if (simT < 0 && !AZ) { simT = 9 + Math.random() * 9; simG = 1; if (window.SES) SES.cal(Math.random() < .5 ? 'gok_0' : 'gok_1', .7, 700); }
      simG = Math.max(0, simG - dt * 1.5); const p = simG > 0 ? simG * (Math.sin(simG * 38) > -.2 ? 1 : .15) : 0; sim.intensity = p * 5; gok.material.uniforms.sim.value = p; if (siluet) siluet.n.visible = simG > .02 || Math.sin(t * .21) > .72;
      if (siluet) siluet.kare(dt);
    };
    o.baslat(); haber(1);
    // pencere silueti sonradan gelir, sayfayı bekletmez
    setTimeout(() => kisi('varlik').then(v => { siluet = v; v.n.traverse(q => { if (q.isMesh) { q.material = new T.MeshBasicMaterial({ color: 0x050404, fog: false }); q.castShadow = false; } }); v.n.position.copy(P(6.62, .18, 3.05)); s.add(v.n); }).catch(() => {}), 2500);
    return o;
  }

  // ========== 2) EV TURU
  const NOKTA = {
    giris: ['hol', 5.4, .85, 0, 5.4, 7, 1.35], orta: ['hol', 5.35, 3.9, 0, 5.5, 8.5, 1.35], son: ['hol', 5.4, 7.3, 0, 5.5, 1, 1.45],
    salon: ['salon', 3.75, 2.1, 0, .9, 3.7, .95], salon2: ['salon', .95, 3.9, 0, 3.9, 1.3, 1.0], salon3: ['salon', 2.9, 3.3, 0, 3.9, 4.15, 1.0],
    mutfak: ['mutfak', 3.65, 5.75, 0, 1.2, 8.5, .95], mutfak2: ['mutfak', .75, 7.75, 0, 3.7, 5.6, 1.0],
    calisma: ['calisma', 7.2, 1.0, 0, 10.0, 3.9, .85], calisma2: ['calisma', 9.5, 2.55, 0, 9.0, 3.9, 1.0], banyo: ['banyo', 7.0, 8.3, 0, 8.5, 6.0, .75],
    merdiven: ['merdiven', 6.05, 5.03, 0, 10.5, 5.06, 2.2], ust: ['koridor', 11.35, 6.2, 3, 5, 6.1, 4.1], ust2: ['koridor', 7.6, 6.3, 3, 11.5, 5.8, 4.2], ust3: ['koridor', 5.0, 6.0, 3, 11, 5.8, 4.2],
    yatak: ['yatak', 3.6, 6.3, 3, 1.4, 4.4, 3.8], yatak2: ['yatak', .8, 7.6, 3, 3.6, 4.5, 3.9], bos: ['bos', 4.95, 3.4, 3, 8.4, .8, 3.7], bos2: ['bos', 8.5, .8, 3, 4.9, 3.8, 3.7]
  };
  const BAG = [['giris', 'orta'], ['orta', 'son'], ['giris', 'salon'], ['orta', 'salon3'], ['salon', 'salon2'], ['salon', 'salon3'], ['salon2', 'salon3'], ['orta', 'calisma'], ['giris', 'calisma'], ['calisma', 'calisma2'], ['orta', 'merdiven'], ['son', 'merdiven'], ['son', 'mutfak'], ['mutfak', 'mutfak2'], ['son', 'banyo'], ['merdiven', 'ust'], ['ust', 'ust2'], ['ust2', 'ust3'], ['ust3', 'yatak'], ['yatak', 'yatak2'], ['ust3', 'bos'], ['bos', 'bos2']];
  const KOMSU = { hol: ['hol', 'salon', 'mutfak', 'calisma', 'banyo', 'merdiven', 'koridor'], salon: ['salon', 'hol', 'mutfak'], mutfak: ['mutfak', 'hol', 'salon'], calisma: ['calisma', 'hol'], banyo: ['banyo', 'hol'], merdiven: ['merdiven', 'hol', 'koridor'], koridor: ['koridor', 'yatak', 'bos', 'merdiven', 'hol'], yatak: ['yatak', 'koridor'], bos: ['bos', 'koridor'] };
  const LAMBA = { salon: [[1.9, 2.7, 2.1], [3, 5, 2]], hol: [[5.4, 2.4, 2.2], [5.4, 7, 2.3]], mutfak: [[1.95, 6.95, 1.95]], calisma: [[9.2, 2.1, 2.05]], banyo: [[7.9, 7.3, 2.2]], merdiven: [[8, 4.6, 2.9], [5.4, 7, 2.3]], koridor: [[8, 6.3, 5.2], [5.4, 5.7, 5.2]], yatak: [[2, 6.6, 5.1]], bos: [[5.4, 5.7, 5.2]] };
  const ESYA = [
    { oda: 'salon', y: [3.86, 4.1, 1.02], ad: 'Telsiz', s: "Nermin'in üç cümlesi cızırtının arasında kaldı.", ses: 'telsiz' },
    { oda: 'hol', y: [6.2, 3.72, 1.7], ad: 'Saat', s: 'Üçü on yedi geçe durmuş.', ses: 'saat_cal' },
    { oda: 'calisma', y: [8.95, 3.8, 1.1], ad: 'Monitörler', s: 'Dört kameranın kaydı buraya düşüyor.', ses: 'kamera_gec' },
    { oda: 'mutfak', y: [2.1, 8.55, 1.15], ad: 'Musluk', s: 'Kimse açmadı. Yine de akıyordu.', ses: 'hirilti_0' },
    { oda: 'yatak', y: [2.0, 4.9, 3.75], ad: 'Yatak', s: 'Kerem yanında uyuyor. Sesi mutfaktan geliyor.', ses: 'v02' },
    { oda: 'bos', y: [6.75, 2.0, 3.12], ad: 'Daire', s: 'Vakit, yüz, ad, ses. Dördü burada geri verilir.', ses: 'fisilti' },
    { oda: 'hol', y: [5.4, 8.9, 1.2], ad: 'Bodrum kapısı', s: 'Kilitli. Ama arkasından vuruluyor.', ses: 'gicirti_0' }
  ];
  async function tur(tuval, ui) {
    const o = kabuk(tuval, { fov: 68, poz: 1.5 }), { s, c } = o; ilgi.push(o.baslat); s.background = new T.Color(0x020203); s.fog = new T.Fog(0x040506, 5, 17); c.rotation.order = 'YXZ'; s.add(c);
    const ort = new T.HemisphereLight(0x5b6f9c, 0x1a130d, .34); s.add(ort);
    const fen = new T.SpotLight(0xffedcc, 46, 16, .56, .75, 1.25); fen.castShadow = true; fen.shadow.mapSize.set(MOBIL ? 512 : 1024, MOBIL ? 512 : 1024); fen.shadow.camera.near = .25; fen.shadow.bias = -.0015; fen.shadow.normalBias = .02; fen.shadow.radius = 4; const fh = new T.Object3D(); s.add(fen, fh); fen.target = fh;
    const yansi = new T.PointLight(0xffdcae, 1.1, 5, 1.6); s.add(yansi); const lm = [0, 1].map(() => { const l = new T.PointLight(0xffc58a, 0, 8.5, 1.5); s.add(l); return l; });
    await veri(); await kirHazir(); ui.haber(.1);
    const d = await glb('ic', 'ic'); ui.haber(.7); const oda = {};
    for (const n of [...d.scene.children]) { oda[n.name] = n; n.traverse(q => { if (q.isMesh) { const cam = q.material.name; q.material = mal(cam, 'ic'); q.castShadow = !q.material.transparent && !q.material.userData.lamba; q.receiveShadow = true; } }); }
    s.add(d.scene);
    // elde fener
    const el = new T.Group(); c.add(el);
    Promise.all([glb('fener', 'ic'), glb('fp_elif_R', 'ic')]).then(([f, p]) => {
      const R = { fn_govde: [0x1a1a1c, .4, .6], fn_lastik: [0x0c0c0c, .85, 0], fn_halka: [0xb0b0b2, .25, 1], fn_cam: [0xffffff, .2, 0], fn_yansitici: [0xffffff, .2, 0] };
      f.scene.traverse(q => { if (q.isMesh) { const r = R[q.material.name] || R.fn_govde; q.material = new T.MeshStandardMaterial({ color: r[0], roughness: r[1], metalness: r[2] }); } }); f.scene.position.set(.182, -.18, -.415);
      const m = new T.MeshStandardMaterial({ roughness: .7 }); tak(m, 'map', 'elif_govde_a.webp', 'ic'); p.scene.traverse(q => { if (q.isMesh) q.material = m; }); el.add(f.scene, p.scene); uyar();
    }).catch(() => {});
    const elI = new T.PointLight(0xffdcb0, .10, .9, 1.2); elI.position.set(.02, .10, -.30); c.add(elI);
    let isik = true, lamba = false, yaw = 0, pit = 0, hy = 0, hp = 0, simdi = 'giris', yol = null, mx = 0, my = 0, tut = null, gezilen = new Set(['hol']), var_ = null, varT = -1, titre = 0, adimT = 0;
    const goz = n => { const q = NOKTA[n]; return P(q[1], q[2], q[3] + 1.54); };
    const bakis = n => { const q = NOKTA[n], v = P(q[4], q[5], q[6]).sub(goz(n)); return [Math.atan2(-v.x, -v.z), Math.atan2(v.y, Math.hypot(v.x, v.z))]; };
    const odaGor = ad => { const L = new Set(KOMSU[ad]); for (const k in oda) oda[k].visible = L.has(k); const B = LAMBA[ad] || []; lm.forEach((l, i) => { const b = B[i]; l.visible = !!b; if (b) l.position.copy(P(b[0], b[1], b[2])); }); ui.oda(ad); };
    const lambaAyar = () => { for (const k in mallar) { const m = mallar[k]; if (m.userData.lamba) m.emissiveIntensity = lamba ? m.userData.lamba : 0; } };
    c.position.copy(goz('giris')); [yaw, pit] = bakis('giris'); hy = yaw; hp = pit; odaGor('hol'); lambaAyar();
    const git = (n, don = true) => { if (yol) return; const a = c.position.clone(), b = goz(n), y0 = a.distanceTo(b); let ara = null; if (simdi === 'merdiven' && n === 'ust' || simdi === 'ust' && n === 'merdiven') { const A = P(6.9, 5.03, 1.7), B = P(10.75, 5.03, 4.55); ara = n === 'ust' ? [a, A, B, b] : [a, B, A, b]; }
      const e = new T.CatmullRomCurve3(ara || [a, b]); const [ty, tp] = bakis(n); yol = { e, t: 0, s: AZ ? .01 : Math.min(3.4, .7 + (ara ? e.getLength() : y0) * .36), n, ty: don ? ty : null, tp }; const o1 = NOKTA[simdi][0], o2 = NOKTA[n][0]; if (o1 !== o2) { for (const k of KOMSU[o2]) if (oda[k]) oda[k].visible = true; if (window.SES && o2 !== 'merdiven' && o1 !== 'merdiven') SES.cal(Math.random() < .5 ? 'kapi_ac_0' : 'gicirti_0', .35); } ui.yol([]); };
    const isin = n => { if (n === simdi) return; if (BAG.some(b => b.includes(n) && b.includes(simdi))) return git(n); ui.karart(() => { yol = null; simdi = n; c.position.copy(goz(n)); [hy, hp] = bakis(n); yaw = hy; pit = hp; vardi(); }); };
    function vardi() { odaGor(NOKTA[simdi][0]); gezilen.add(NOKTA[simdi][0]); yaz(); if (gezilen.size === 4 && varT < 0 && ui.korku()) varT = 3.2; }
    const komsu = () => BAG.filter(b => b.includes(simdi)).map(b => b[0] === simdi ? b[1] : b[0]);
    const yaz = () => ui.yol(komsu().map(n => ({ n, ad: NOKTA[n][0] === NOKTA[simdi][0] ? '' : ODA_AD[NOKTA[n][0]] })), ESYA.filter(e => e.oda === NOKTA[simdi][0]));
    // sürükleyerek bak
    tuval.addEventListener('pointerdown', e => { tut = [e.clientX, e.clientY, hy, hp]; tuval.setPointerCapture(e.pointerId); });
    tuval.addEventListener('pointermove', e => { const r = tuval.getBoundingClientRect(); mx = ((e.clientX - r.left) / r.width - .5) * 2; my = ((e.clientY - r.top) / r.height - .5) * 2; if (tut) { const k = 2.6 / r.height; hy = tut[2] + (e.clientX - tut[0]) * k; hp = Math.max(-1.1, Math.min(1.0, tut[3] + (e.clientY - tut[1]) * k)); if (yol) yol.ty = null; } });
    for (const x of ['pointerup', 'pointercancel']) tuval.addEventListener(x, () => tut = null);
    const ileri = yon => { if (yol) return; const f = new T.Vector3(-Math.sin(hy) * yon, 0, -Math.cos(hy) * yon); let iyi = null, en = .25; for (const n of komsu()) { const v = goz(n).sub(c.position); v.y = 0; const p = v.normalize().dot(f); if (p > en) { en = p; iyi = n; } } if (iyi) git(iyi, false); };
    const v3 = new T.Vector3(), q4 = new T.Vector3();
    const izdus = p => { v3.copy(p).project(c); q4.copy(p).applyMatrix4(c.matrixWorldInverse); return q4.z < -.2 && Math.abs(v3.x) < .96 && Math.abs(v3.y) < .92 ? [(v3.x + 1) / 2, (1 - v3.y) / 2, -q4.z] : null; };
    o.kare = (dt, t) => {
      if (yol) { yol.t = Math.min(1, yol.t + dt / yol.s); const e = yol.t * yol.t * (3 - 2 * yol.t); yol.e.getPointAt(e, c.position); if (!AZ) c.position.y += Math.sin(t * 9) * .012 * Math.sin(yol.t * Math.PI); if (yol.ty !== null) { const f = Math.atan2(Math.sin(yol.ty - hy), Math.cos(yol.ty - hy)); hy += f * Math.min(1, dt * 2.6 / Math.max(.3, 1.1 - yol.t)); hp = yumusak(hp, yol.tp, 2.4, dt); } adimT -= dt; if (adimT < 0 && window.SES) { adimT = .48; SES.cal('ahsap_' + (Math.random() * 4 | 0), .28); } if (yol.t >= 1) { simdi = yol.n; yol = null; vardi(); } }
      yaw = yumusak(yaw, hy, 14, dt); pit = yumusak(pit, hp, 14, dt); const nf = AZ ? 0 : Math.sin(t * 1.5) * .006; c.rotation.set(pit + nf * .4, yaw, titre ? (Math.random() - .5) * titre * .04 : 0); c.updateMatrixWorld(); titre = Math.max(0, titre - dt);
      const bx = tut ? 0 : mx, by = tut ? 0 : my; el.rotation.set(-by * .09 + nf, -bx * .13, 0); el.position.y = nf * .5;
      fen.position.set(.14, -.12, -.1).applyMatrix4(c.matrixWorld); fh.position.set(.05 + bx * 3.4 * Math.min(1, c.aspect / 1.6), -by * 2.2 - .05, -6).applyMatrix4(c.matrixWorld);
      let g = isik ? 1 : 0;
      if (varT > 0) { varT -= dt; if (varT < 1.4 && varT > .02) { g *= Math.sin(varT * 47) > 0 ? .1 : 1; titre = .4; } if (var_) { if (varT < .9 && !var_.n.visible) { const y = new T.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)); var_.n.position.copy(c.position).addScaledVector(y, 1.55); var_.n.position.y = NOKTA[simdi][3]; var_.n.rotation.y = yaw; var_.n.visible = true; if (window.SES) SES.cal('irkilme', .8); } var_.kare(dt); } if (varT <= .02) { varT = 0; if (var_) var_.n.visible = false; titre = .6; if (window.SES) SES.cal('kalp', .7); } }
      fen.intensity = 46 * g; elI.intensity = .10 * g + .015; yansi.intensity = 1.1 * g; yansi.position.copy(c.position).addScaledVector(v3.set(0, 0, -1).applyQuaternion(c.quaternion), 1.4); lm.forEach(l => l.intensity = yumusak(l.intensity, lamba ? 9 : 0, 6, dt)); ort.intensity = yumusak(ort.intensity, lamba ? .9 : .34, 4, dt);
      ui.yerles(n => { const q = NOKTA[n]; return izdus(P(q[1], q[2], q[3] + .05)); }, e => izdus(P(...e.y)));
    };
    yaz(); ui.haber(1); o.baslat();
    setTimeout(() => kisi('varlik').then(v => { var_ = v; v.n.visible = false; v.hedef = { MouthSmile: 1.2, EyeWide: .8, JawOpen: .5 }; s.add(v.n); }).catch(() => {}), 1500);
    return { git, isin, ileri, don: a => { hy += a; }, fener: () => { isik = !isik; if (window.SES) SES.cal('dugme', .6); return isik; }, lambalar: () => { lamba = !lamba; lambaAyar(); if (window.SES) SES.cal('dugme', .6); return lamba; }, simdi: () => simdi, _: o };
  }
  const ODA_AD = { hol: 'Hol', salon: 'Salon', mutfak: 'Mutfak', calisma: 'Çalışma odası', banyo: 'Banyo', merdiven: 'Merdiven', koridor: 'Üst kat', yatak: 'Yatak odası', bos: 'Boş oda' };

  // ========== 3) KARAKTERLER
  async function kisiler(tuval, haber) {
    const o = kabuk(tuval, { fov: 30, poz: 1.35 }), { s, c } = o; ilgi.push(o.baslat); s.background = new T.Color(0x0c1512); s.fog = new T.Fog(0x0c1512, 4, 9);
    s.add(new T.HemisphereLight(0x6f86a8, 0x20160f, .55)); const a = new T.SpotLight(0xffe2b8, 60, 12, .5, .7, 1.4); a.position.set(1.6, 2.5, 3.0); a.target.position.set(0, 1.25, 0); a.castShadow = true; a.shadow.mapSize.set(1024, 1024); a.shadow.bias = -.0008; a.shadow.normalBias = .015; const b = new T.SpotLight(0x7f9cff, 40, 9, .7, .8, 1.4); b.position.set(-2.2, 2.4, -2.2); b.target.position.set(0, 1.3, 0); s.add(a, a.target, b, b.target);
    await veri(); await kirHazir();
    const duv = new T.MeshStandardMaterial({ roughness: 1 }); tak(duv, 'map', 'dv_salon_a.webp', 'ortak', [2.6, 1.9]); const w = new T.Mesh(new T.PlaneGeometry(9, 4.4), duv); w.position.set(0, 2.2, -1.7); w.receiveShadow = true; const pk = new T.MeshStandardMaterial({ roughness: .75, color: 0xb09a86 }); tak(pk, 'map', 'herringbone_parquet_a.webp', 'ortak', [4, 3]); const z = new T.Mesh(new T.PlaneGeometry(9, 6), pk); z.rotation.x = -Math.PI / 2; z.position.z = 1.2; z.receiveShadow = true; s.add(w, z);
    const L = {}; let sim = null, don = .25, hd = .25, tut = null, yak = 0, yk = 0, no = 0;
    tuval.addEventListener('pointerdown', e => { tut = [e.clientX, hd]; tuval.setPointerCapture(e.pointerId); }); tuval.addEventListener('pointermove', e => { if (tut) hd = tut[1] + (e.clientX - tut[0]) * .009; }); for (const x of ['pointerup', 'pointercancel']) tuval.addEventListener(x, () => tut = null);
    o.kare = (dt, t) => { don = yumusak(don, hd, 8, dt); yk = yumusak(yk, yak, 3, dt); if (sim) { sim.n.rotation.y = don; sim.kare(dt); sim.agiz = window.SES ? SES.guc() : 0; } const dar = c.aspect < .8 ? 1.25 : 1; c.position.set(0, 1.18 + yk * .38, (4.6 - yk * 2.7) * dar); c.lookAt(0, .98 + yk * .60, 0); a.intensity = 60 * (Math.sin(t * 1.1) > .992 ? .3 : 1); };
    const sec = async (ad, hz) => { const k = ++no; haber(true); const v = L[ad] ??= await kisi(ad); if (k !== no) return; if (sim) sim.n.visible = false; sim = v; v.n.visible = true; if (!v.n.parent) s.add(v.n); v.oyna(hz || 'dur', 0); v.hedef = { elif: { BrowInnerUp: .35 }, kerem: { MouthSmile: .4 }, selim: {}, varlik: { MouthSmile: .9, EyeWide: .5 } }[ad]; hd = don = ad === 'varlik' ? -.2 : .3; haber(false); o.baslat(); };
    return { sec, yakin: () => (yak = yak ? 0 : 1), konus: h => sim && sim.oyna(h, .4), _: o };
  }
  return { cephe, tur, kisiler, ODA_AD, NOKTA, P };
})();
