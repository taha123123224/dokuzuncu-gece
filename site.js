'use strict';
{
const $ = i => document.getElementById(i), yap = (e, c, t) => { const x = document.createElement(e); if (c) x.className = c; if (t) x.textContent = t; return x; };
document.querySelectorAll('[data-boyut]').forEach(e => e.textContent = AYAR.boyut);

// ---------- ses: kullanıcı açana kadar susar
const SES = window.SES = (() => {
  let ac = null, cik, olc, dal, acik = false; const kap = {}, sur = {};
  const kur = () => { if (ac) return; ac = new (window.AudioContext || webkitAudioContext)(); cik = ac.createGain(); cik.gain.value = 0; cik.connect(ac.destination); olc = ac.createAnalyser(); olc.fftSize = 512; olc.connect(cik); dal = new Uint8Array(512); };
  const cek = f => kap[f] ??= (async () => { let b; if (AYAR.paket) { await SES.paket(); b = SES.coz('ses/' + f + '.mp3'); } else b = await (await fetch('ses/' + f + '.mp3')).arrayBuffer(); return ac.decodeAudioData(b); })();
  const p = {
    acik: () => acik, coz: null, paket: null,
    async ayar(a) { kur(); acik = a; if (a) await ac.resume(); cik.gain.setTargetAtTime(a ? 1 : 0, ac.currentTime, .3); $('sesD').textContent = a ? 'Sesi kapat' : 'Sesi aç'; $('sesD').setAttribute('aria-pressed', a); if (a) p.ortam(scrollY < innerHeight * .8 ? 'dis' : 'ic'); },
    async cal(f, g = 1, gec = 0, konusma = false) { if (!acik) return; try { const b = await cek(f); const k = ac.createBufferSource(), v = ac.createGain(); v.gain.value = g; k.buffer = b; k.connect(v).connect(konusma ? olc : cik); k.start(ac.currentTime + gec / 1000); return new Promise(r => k.onended = r); } catch {} },
    async ortam(m) { if (!acik) return; for (const [f, g] of [['yagmur', m === 'dis' ? .55 : .12], ['ruzgar', m === 'dis' ? .22 : .30]]) { if (!sur[f]) { const v = sur[f] = ac.createGain(); v.gain.value = 0; v.connect(cik); try { const k = ac.createBufferSource(); k.buffer = await cek(f); k.loop = true; k.connect(v); k.start(); } catch {} } sur[f].gain.setTargetAtTime(g, ac.currentTime, .9); } },
    guc() { if (!ac || !acik) return 0; olc.getByteTimeDomainData(dal); let s = 0; for (const x of dal) s += (x - 128) ** 2; return Math.min(1, Math.sqrt(s / 512) / 26); }
  };
  if (AYAR.paket) { let b = null; p.paket = () => b ??= new Promise((ok, no) => { const s = yap('script'); s.src = 'veri/ses.js'; s.onload = ok; s.onerror = no; document.head.append(s); }); }
  return p;
})();
$('sesD').onclick = () => SES.ayar(!SES.acik());
addEventListener('scroll', () => { $('ust').classList.toggle('dolu', scrollY > innerHeight * .7); }, { passive: true });
new IntersectionObserver(e => SES.ortam(e[0].isIntersecting ? 'dis' : 'ic')).observe($('bas'));
$('film').addEventListener('play', () => { if (SES.acik()) SES.ayar(false); });

// ---------- indirme
{
  const d = $('indirD');
  if (AYAR.onizleme) d.addEventListener('click', e => { e.preventDefault(); $('durum').textContent = 'Bu sayfa sitenin önizlemesi. Kurulum dosyaları sitenin yayın paketinde. Site yayına girince buradan iner.'; });
  else { d.href = AYAR.indir; if (!/^https?:/.test(AYAR.indir)) d.setAttribute('download', ''); d.addEventListener('click', () => { $('durum').textContent = 'İndirme başladı. ' + AYAR.boyut + ' olduğu için biraz sürebilir.'; SES.cal('dugme', .6); }); }
}

// ---------- içerik
const KASET = [["5 Ekim", "Taşınma", "Kutular, dört kamera, durmuş bir saat. Bir de kilitli kapı."], ["5 Ekim gecesi", "Birinci gece", "Kerem yanında uyuyor. Mutfaktan seslenen kim?"], ["6 Ekim", "İkinci gün", "Ev buz gibi. Kazan bodrumda, kuyu da."], ["8 Ekim", "Dördüncü gece", "Kerem uykusunda bodruma iniyor. Orada seni görmeyen, yalnız duyan biri var."], ["10 Ekim", "Altıncı gece", "Çatıda terzi mankenleri. Bakmadığın manken yürür."], ["11 Ekim", "Yedinci gece", "Ev kendini taklit ediyor. Her seferinde tek bir şeyi yanlış koyuyor."], ["6 ile 12 Ekim", "Kasetler", "Kameralardan birinde, orada olmaması gereken bir şey var."], ["13 Ekim", "Sekizinci gece", "Eski kiracının defteri. Dört parça, dört borç."], ["14 Ekim", "Dokuzuncu gece", "Kerem yatağından kalktı. Kapıda üç kilit var."], ["15 Ekim, 02.10", "Olay yeri", "Selim eve tek başına girdi. Kanıtlar hâlâ içeride."], ["Saat belli değil", "Kâbus", "Koridor bitmiyor."], ["15 Ekim, 05.12", "Dosya", "Kanlı ayak izleri bir kitaplığın altına giriyor."], ["Son", "Son kaset", "Dokuzuncu kasetin arka yüzü boş değil."]];
for (const [t, a, s] of KASET) { const l = yap('li'); l.append(yap('time', '', t), yap('h3', '', a), yap('p', '', s)); $('kaset').append(l); }
for (const [t, a] of [['W A S D', 'Yürü'], ['Fare', 'Bak'], ['Shift', 'Koş'], ['C', 'Çömel'], ['E', 'Al, aç, kullan'], ['F', 'Fener'], ['H', 'İpucu iste'], ['Q', 'Mor ışık'], ['Tab', 'Defter'], ['Esc', 'Durdur']]) { const d = yap('div'); d.append(yap('dt', '', t), yap('dd', '', a)); $('tuslar').append(d); }
const KARE = [["kan", "Salon, 15 Ekim"], ["cati", "Çatı katındaki mankenler"], ["bodrum", "Kazan dairesi"], ["dort", "Kâbus: dört Kerem"], ["kaset9", "Dokuzuncu kaset"], ["canavar", "Karşına çıktığında"], ["hol", "Hol"], ["salon", "Salon"], ["selimy", "Başkomiser Selim"], ["dis1", "Kestane Sokak, gece"]];
for (const [f, a] of KARE) { const g = yap('figure'), i = yap('img'); i.src = 'resim/' + f + '.jpg'; i.alt = a; i.loading = 'lazy'; i.width = 1600; i.height = 900; g.append(i, yap('figcaption', '', a)); $('serit').append(g); }
{ const s = $('serit'), kay = y => { const w = s.querySelector('figure').offsetWidth + 10; s.scrollBy({ left: y * w, behavior: 'smooth' }); }; $('geriD').onclick = () => kay(-1); $('ileriD').onclick = () => kay(1); s.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); kay(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); kay(-1); } }); }

const KISI = [
  ['elif', 'Elif', 'Yeni evin her köşesini sevmeye çalışıyor. Duyduğu şeyleri ilk o fark ediyor. Ona kimse inanmıyor.', [['e01', 'Ay Kerem, burası kocaman!'], ['e31', 'Çıkmam lazım. Kapıya gitmem lazım.']], 'konus1'],
  ['kerem', 'Kerem', 'Şakacı, rahat, biraz umursamaz. Kameraları o aldı. Dokuzuncu gece yatağında değildi.', [['k01', 'Eveet... Hoş geldin evine, Elif Hanım.']], 'konus1'],
  ['selim', 'Selim', 'Otuz yıllık polis. Kasetleri uykusuz izliyor. Son kasetin etiketindeki yazı kendisine ait.', [['s05', 'Üç kişilermiş. Bu evde üç kişilermiş.'], ['s64', 'Uykusuzluktan. Uykusuzluktan bunlar.']], 'konus1'],
  ['varlik', 'Üçüncü', 'Adı yok. Ses topluyor, sonra yüz. Mutfaktan Kerem gibi seslenir.', [['v02', 'Elif... Mutfaktayım. Hoş geldin evine.']], 'dinle']];
const ADIM = {}; let kisiS = null;
for (const [k, ad, ac, L, h] of KISI) {
  const d = yap('div'), b = yap('button', '', ad), i = yap('div', 'acik-ad'), sp = yap('span'); i.append(yap('p', '', ac), sp); b.setAttribute('aria-expanded', 'false');
  for (const [f, t] of L) { const q = yap('button', '', t); q.onclick = async () => { if (!SES.acik()) await SES.ayar(true); document.querySelectorAll('.cal').forEach(x => x.classList.remove('cal')); q.classList.add('cal'); (await kisiS)?.konus(h); await SES.cal(f, 1, 0, true); q.classList.remove('cal'); (await kisiS)?.konus('dur'); }; sp.append(q); }
  const y = yap('button', 'yk', 'Yakından bak'); y.onclick = async () => { const a = (await kisiS)?.yakin(); y.textContent = a ? 'Uzaklaş' : 'Yakından bak'; }; sp.append(y);
  b.onclick = () => secKisi(k); d.append(b, i); $('adlar').append(d); ADIM[k] = d;
}
async function secKisi(k) { for (const q in ADIM) { ADIM[q].classList.toggle('sec', q === k); ADIM[q].firstChild.setAttribute('aria-expanded', q === k); } try { (await kisiS)?.sec(k); } catch {} }
secKisi('elif');

// ---------- 3B: kitaplık ayrı gelir, sayfa beklemez
const betik = s => new Promise((ok, no) => { const x = yap('script'); x.src = s; x.onload = ok; x.onerror = no; document.body.append(x); });
const gorunce = (e, f, m = '500px') => new Promise(r => { const g = new IntersectionObserver(k => { if (k[0].isIntersecting) { g.disconnect(); r(f()); } }, { rootMargin: m }); g.observe(e); });
const gl = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
const kit = gl ? betik('three.js').then(() => betik('sahne.js')) : Promise.reject(Error('webgl'));
kit.catch(() => { $('kapida').querySelector('p').textContent = 'Tarayıcın üç boyutlu sahneyi açamıyor. Kareleri ve fragmanı izleyebilirsin.'; $('girD').hidden = true; $('podyum').classList.add('yuk'); $('podyum').querySelector('em').textContent = 'Bu tarayıcıda üç boyutlu görünüm yok'; });
if (AYAR.paket) kit.then(() => { SES.coz = ad => { const b = atob(window.KUTU[ad]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }; });
kit.then(() => SAHNE.cephe($('cephe'), o => { if (o >= 1) setTimeout(() => $('cephe').classList.add('hazir'), 900); })).catch(() => {});
kisiS = kit.then(() => gorunce($('kisiler'), () => SAHNE.kisiler($('kisi'), y => $('podyum').classList.toggle('yuk', y)))).catch(() => null);
kisiS.then(k => { const s = document.querySelector('.adlar .sec'); if (k && s) k.sec(Object.keys(ADIM).find(q => ADIM[q] === s)); });

// ---------- ev turu
let tur = null; const nk = {}, es = new Map();
for (const k of ['hol', 'salon', 'mutfak', 'calisma', 'banyo', 'koridor', 'yatak', 'bos']) { const b = yap('button', '', { hol: 'Hol', salon: 'Salon', mutfak: 'Mutfak', calisma: 'Çalışma odası', banyo: 'Banyo', koridor: 'Üst kat', yatak: 'Yatak odası', bos: 'Boş oda' }[k]); b.dataset.oda = k; b.onclick = async () => { if (!tur) await gir(); tur?.isin({ hol: 'giris', koridor: 'ust', }[k] || k); $('tur').focus({ preventScroll: true }); }; $('odalar').append(b); }
let kartT = 0; const kart = e => { $('kart').querySelector('b').textContent = e.ad; $('kart').querySelector('span').textContent = e.s; $('kart').classList.add('acik'); clearTimeout(kartT); kartT = setTimeout(() => $('kart').classList.remove('acik'), 5200); };
const arayuz = {
  haber: o => { const i = $('perde').querySelector('i'); if (i) i.style.width = o * 100 + '%'; },
  oda: a => { $('yer').textContent = SAHNE.ODA_AD[a]; document.querySelectorAll('.odalar button').forEach(b => b.setAttribute('aria-current', b.dataset.oda === a)); },
  korku: () => true,
  karart: f => { const p = $('perde'); p.style.transitionDuration = '.18s'; p.replaceChildren(); p.classList.remove('acik'); setTimeout(() => { f(); p.classList.add('acik'); }, 220); },
  yol(L, E = []) { for (const k in nk) { nk[k].remove(); delete nk[k]; } es.forEach(b => b.remove()); es.clear(); for (const { n, ad } of L) { const b = yap('button', 'nk', ad); b.setAttribute('aria-label', ad ? ad + ' yönüne git' : 'İlerle'); b.hidden = true; b.onclick = () => tur.git(n, false); $('sahne').append(b); nk[n] = b; } for (const e of E) { const b = yap('button', 'es'); b.setAttribute('aria-label', e.ad); b.hidden = true; b.onclick = () => { kart(e); SES.cal(e.ses, .8, 0, false); }; b.onpointerenter = () => kart(e); $('sahne').append(b); es.set(e, b); } },
  yerles(f, g) { const w = $('sahne').clientWidth, h = $('sahne').clientHeight; const koy = (b, p, uz) => { const y = p && (!uz || p[2] < uz); b.hidden = !y; if (y) b.style.transform = `translate(${p[0] * w}px,${p[1] * h}px) translate(-50%,-50%)`; }; for (const k in nk) koy(nk[k], f(k)); es.forEach((b, e) => koy(b, g(e), 6)); }
};
let girT = null;
const gir = () => girT ??= (async () => {
  const p = $('perde'), k = $('kapida'); k.replaceChildren(yap('h3', '', 'Kapı açılıyor')); const d = yap('div', 'dolum'); d.append(yap('i')); k.append(d); if (!SES.acik()) SES.ayar(true).catch(() => {});
  try { await kit; tur = await SAHNE.tur($('tur'), arayuz); SES.cal('kapi_ac_0', .8); setTimeout(() => p.classList.add('acik'), 500); $('tur').focus({ preventScroll: true }); } catch (e) { console.error(e); k.replaceChildren(yap('h3', '', 'Kapı açılmadı'), yap('p', '', 'Sahne yüklenemedi. Bağlantını kontrol edip sayfayı yenile.')); }
})();
$('girD').onclick = gir;
$('fenerD').onclick = () => tur && $('fenerD').setAttribute('aria-pressed', tur.fener()); $('lambaD').onclick = () => tur && $('lambaD').setAttribute('aria-pressed', tur.lambalar());
$('tamD').onclick = () => { const s = $('sahne'); (document.fullscreenElement ? document.exitFullscreen() : s.requestFullscreen?.())?.catch?.(() => {}); };
document.addEventListener('fullscreenchange', () => $('tamD').textContent = document.fullscreenElement ? 'Küçült' : 'Tam ekran');
$('tur').addEventListener('keydown', e => { if (!tur) return; const k = e.key.toLowerCase(), y = { w: () => tur.ileri(1), arrowup: () => tur.ileri(1), s: () => tur.ileri(-1), arrowdown: () => tur.ileri(-1), a: () => tur.don(.35), arrowleft: () => tur.don(.35), d: () => tur.don(-.35), arrowright: () => tur.don(-.35), f: () => $('fenerD').click() }[k]; if (y) { e.preventDefault(); y(); } });
}
// Sürüm, boyut ve dosya özeti yayın sayfasından okunur: yeni sürüm çıkınca site kendiliğinden güncel kalır.
if (!AYAR.paket) fetch('https://api.github.com/repos/taha123123224/dokuzuncu-gece/releases/latest').then(r => r.ok ? r.json() : Promise.reject()).then(y => {
  const s = /\d+\.\d+(\.\d+)?/.exec(y.name || ''), k = (y.assets || []).find(a => a.name === 'Dokuzuncu_Gece_Kurulum.exe'); if (s) document.getElementById('surum').textContent = s[0];
  if (k) { AYAR.boyut = (k.size / 1073741824).toFixed(1).replace('.', ',') + ' GB'; document.querySelectorAll('[data-boyut]').forEach(e => e.textContent = AYAR.boyut); if (/^sha256:/.test(k.digest || '')) document.getElementById('ozet').textContent = 'SHA-256: ' + k.digest.slice(7); }
}).catch(() => {});
