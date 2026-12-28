import { sahneKur } from './sahne.js';

const $ = s => document.querySelector(s), D = (t, s, m) => { const e = document.createElement(t); if (s) e.className = s; if (m != null) e.textContent = m; return e; };
const bayt = b => Uint8Array.from(atob(b), c => c.charCodeAt(0)), metin = b => btoa(String.fromCharCode(...b));
const uzak = location.hostname.endsWith('.github.io'), deneme = !uzak && new URLSearchParams(location.search).has('sifreli'), kilitli = uzak || deneme;
const repo = uzak ? `${location.hostname.split('.')[0]}/${location.pathname.split('/')[1]}` : null;
const ANAHTAR = 'ilan-ofisi-anahtar';

async function getir(ad) {
  // İnternette önce sınırsıza yakın ham dosya adresi, olmazsa saatte 60 istek veren API.
  const yollar = uzak ? [[`https://raw.githubusercontent.com/${repo}/${ad}/${ad}.json`, {}], [`https://api.github.com/repos/${repo}/contents/${ad}.json?ref=${ad}`, { Accept: 'application/vnd.github.raw+json' }]]
    : [[`${deneme ? '/sifreli/' : '/veri/'}${ad}`, {}]];
  let kod;
  for (const [url, headers] of yollar) {
    const y = await fetch(url, { cache: 'no-cache', headers }).catch(() => null);
    if (y?.ok) return y.json();
    kod = y?.status;
  }
  throw Object.assign(new Error('ulasilamadi'), { kod });
}
let ham = null; // { tuz, bayt } parola bir kez türetilir
async function turet(parola, z) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(parola.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bayt(z.tuz), iterations: z.tur }, k, 256));
}
async function coz(z, b) {
  const k = await crypto.subtle.importKey('raw', b, 'AES-GCM', false, ['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bayt(z.iv) }, k, bayt(z.veri))));
}
const al = async ad => { const v = await getir(ad); return kilitli ? coz(v, ham) : v; };

/* ---------- ekran ---------- */
let sahne = null, sonRapor = null, son = null, raporNo, dokumEski = '', yavas = false;
function kisiSatiri(k, secili) {
  const li = D('li'), b = D('button', k.calisiyor ? 'calisiyor' : ''), i = D('i'); i.style.background = k.renk ?? '#8a979d';
  b.append(i, D('b', '', k.ad), D('span', '', k.metin)); b.dataset.id = k.id; b.setAttribute('aria-pressed', k.id === secili);
  b.onclick = () => sahne?.sec(k.id === seciliId ? null : k.id); li.append(b); return li;
}
let seciliId = null;
const kimNerede = () => sahne ? sahne.dokum() : son.kisiler.map(k => ({ ...k, metin: k.calisiyor ? k.metin ?? 'Çalışıyor' : 'Molada' }));

/* ---------- resepsiyon: cevaplar ofisin durumundan gelir, yapay zekâ çağırmaz ---------- */
function cevapla(soru) {
  if (!son) return 'Henüz kimseyi göremiyorum. Birazdan tekrar sorar mısınız?';
  const q = soru.toLocaleLowerCase('tr'), l = kimNerede(), c = l.filter(k => k.calisiyor), m = l.filter(k => !k.calisiyor), dok = a => a.map(k => `${k.ad}: ${k.metin}`).join('\n'), var_ = (...a) => a.some(x => q.includes(x));
  const bayat = Date.now() - son.t > 25 * 60e3 ? 'Bilgisayardan bir süredir haber alamıyorum, bu yüzden herkesi molada görüyorum.\n' : '';
  const calisan = c.length ? `Şu an ${c.length} kişi çalışıyor:\n${dok(c)}` : 'Şu an çalışan yok, herkes molada.', molada = m.length ? `Şu an ${m.length} kişi molada:\n${dok(m)}` : 'Molada kimse yok, herkes masasında.';
  const kisi = l.filter(k => k.ad.toLocaleLowerCase('tr').split(/[ ,]+/).some(a => a.length > 4 && a !== 'analisti' && q.includes(a))); if (!kisi.length && q.includes('ilan analist')) kisi.push(...l.filter(k => k.id === 'analist'));
  if (kisi.length) return bayat + kisi.map(k => `${k.ad} ${k.calisiyor ? 'çalışıyor' : 'molada'}: ${k.metin}`).join('\n');
  if (var_('ilan', 'liste', 'başvur', 'cv', 'rapor', 'bugün')) {
    if (!sonRapor?.jobs?.length) return 'Bugünün listesi henüz gelmedi.';
    return `${sonRapor.heading}\nListede ${sonRapor.jobs.length} ilan var. En uygun üçü:\n${sonRapor.jobs.slice(0, 3).map(j => `${j.rank}. ${j.company}, ${j.title}`).join('\n')}`;
  }
  const w = var_('çalış', 'calis', 'meşgul', 'masa'), b = var_('mola', 'boş', 'dinlen', 'uyu', 'yemek', 'sigara');
  if (w && !b) return bayat + calisan; if (b && !w) return bayat + molada;
  if (w || var_('kim', 'herkes', 'durum', 'ekip', 'ofis', 'ne yap', 'nerede')) return bayat + (c.length && m.length ? `${calisan}\n${molada}` : c.length ? calisan : molada);
  return 'Bunu bilmiyorum. Kimin çalıştığını, kimin molada olduğunu ve bugünkü ilanları sorabilirsiniz.';
}
function sor(soru) { const c = cevapla(soru); $('#cevap').textContent = c; sahne?.konus(c); }
document.querySelectorAll('#sorular button').forEach(b => { b.onclick = () => sor(b.textContent); });
$('#sor').onsubmit = e => { e.preventDefault(); const s = $('#soru').value.trim(); if (s) { sor(s); $('#soru').value = ''; } };

function listele() {
  if (!son) return;
  const l = kimNerede(), imza = JSON.stringify([l, seciliId]);
  const dk = Math.round((Date.now() - son.t) / 60000);
  $('#haber').textContent = yavas ? 'Bağlantı yok, tekrar deneniyor' : dk < 1 ? 'Şu anki durum' : dk < 60 ? `${dk} dakika önceki durum` : 'Bilgisayar kapalı, son bilinen durum';
  if (imza === dokumEski) return; dokumEski = imza;
  const odak = document.activeElement?.dataset?.id, c = l.filter(k => k.calisiyor).length;
  $('#ozet').textContent = c ? `${c} kişi çalışıyor, ${l.length - c} kişi molada` : 'Herkes molada';
  $('#ekip').replaceChildren(...l.map(k => kisiSatiri(k, seciliId)));
  if (odak) document.querySelector(`[data-id="${CSS.escape(odak)}"]`)?.focus({ preventScroll: true });
}
const bellek = [];
const pdf = b64 => { const u = URL.createObjectURL(new Blob([bayt(b64)], { type: 'application/pdf' })); bellek.push(u); return u; };
const baglanti = (yazi, href, ad) => { const a = D('a', '', yazi); a.href = href; if (ad) a.download = ad; else { a.target = '_blank'; a.rel = 'noopener noreferrer'; } return a; };
function ilanlar(r) {
  const p = $('#p-ilan'); p.replaceChildren(); bellek.splice(0).forEach(u => URL.revokeObjectURL(u));
  if (!r) return p.append(D('p', 'not', 'Bugünün listesi henüz hazır değil.'));
  p.append(D('h2', '', r.heading), D('p', 'not', r.intro)); p.lastChild.style.marginTop = '4px';
  const ana = D('div', 'isler ana');
  if (r.cv['ana-tr']) ana.append(baglanti('Türkçe CV', pdf(r.cv['ana-tr']), r.adlar['ana-tr'])); if (r.cv['ana-en']) ana.append(baglanti('İngilizce CV', pdf(r.cv['ana-en']), r.adlar['ana-en'])); p.append(ana);
  for (const j of r.jobs) {
    const d = D('details', 'ilan'), s = D('summary'), o = D('div'); o.append(D('strong', '', j.title), document.createElement('br'), D('span', '', `${j.company}, ${j.location}`));
    s.append(D('b', '', j.rank), o, D('span', 'puan', j.score)); s.lastChild.title = '100 üzerinden uygunluk'; d.append(s);
    const sat = (b, m, c) => { if (!m) return; const q = D('p', c); q.append(D('strong', '', b + ' '), m); d.append(q); };
    sat('Önerim:', j.rec); sat('Neden:', j.why); sat('Eksik:', j.gaps); sat('Firma:', j.firm); sat('Maaş:', j.salary || 'belirtilmemiş'); sat('Dikkat:', j.warning, 'dikkat');
    const i = D('div', 'isler'); if (/^https:\/\//.test(j.url)) i.append(baglanti('İlanı aç', j.url)); if (j.cv && r.cv[j.cv]) i.append(baglanti('Özel CV', pdf(r.cv[j.cv]), j.cv.split('/').pop())); d.append(i); p.append(d);
  }
}
async function yenile() {
  try {
    const d = await al('durum'); yavas = false; son = d;
    // bilgisayar uzun süredir haber vermiyorsa kimse çalışıyor görünmesin
    if (Date.now() - d.t > 25 * 60e3) d.kisiler = d.kisiler.map(k => ({ ...k, calisiyor: false, is: null, bosta: 200 }));
    sahne?.guncelle(d.kisiler);
    if (d.rapor !== raporNo) { ilanlar(d.rapor ? sonRapor = await al('rapor') : (sonRapor = null)); raporNo = d.rapor; }
  } catch (h) { console.warn(h.message); yavas = true; }
  listele();
}
function sekme(ad) { for (const s of ['ofis', 'ilan']) { const a = s === ad; $('#s-' + s).setAttribute('aria-selected', a); $('#s-' + s).tabIndex = a ? 0 : -1; $('#p-' + s).hidden = !a; } }
for (const s of ['ofis', 'ilan']) { $('#s-' + s).onclick = () => sekme(s); $('#s-' + s).onkeydown = e => { if (/Arrow(Left|Right)/.test(e.key)) { const o = s === 'ofis' ? 'ilan' : 'ofis'; sekme(o); $('#s-' + o).focus(); } }; }

async function basla() {
  $('#giris').hidden = true; $('#uygulama').hidden = false;
  try { sahne = sahneKur($('#sahne'), $('#etiketler'), id => { seciliId = id; if (id === 'resepsiyon') { sekme('ofis'); const m = 'Buyurun, kimi sormuştunuz?'; $('#cevap').textContent = m; sahne.konus(m); $('#p-ofis').scrollTop = 0; } listele(); }); window.ofis = sahne; }
  catch (h) { console.error(h); $('#sahne').append(D('p', 'yok', 'Bu tarayıcı 3D sahneyi açamadı. Kimin ne yaptığını listeden görebilirsiniz.')); }
  const dugme = $('#dur'), az = matchMedia('(prefers-reduced-motion: reduce)');
  const ayarla = d => { dugme.setAttribute('aria-pressed', d); dugme.textContent = d ? 'Hareketi başlat' : 'Hareketi durdur'; sahne?.hareket(!d); listele(); };
  if (!sahne) dugme.hidden = true; dugme.onclick = () => ayarla(dugme.getAttribute('aria-pressed') !== 'true'); if (az.matches) ayarla(true);
  await yenile(); setInterval(() => { if (!document.hidden) yenile(); }, uzak ? 180000 : 5000); setInterval(listele, 1000);
  if (uzak) document.addEventListener('visibilitychange', () => { if (!document.hidden && son && Date.now() - son.t > 180000) yenile(); });
}
async function girisYap() {
  document.documentElement.toggleAttribute('data-gece', new Date().getHours() < 7 || new Date().getHours() >= 18);
  for (const d of [localStorage, sessionStorage]) {
    const k = d.getItem(ANAHTAR); if (!k) continue;
    try { ham = bayt(k); await al('durum'); return basla(); } catch (h) { ham = null; if (h.name === 'OperationError') d.removeItem(ANAHTAR); }
  }
  $('#giris').hidden = false; $('#parola').focus();
  $('#giris').onsubmit = async e => {
    e.preventDefault(); const g = $('#gir'); g.disabled = true; g.textContent = 'Kontrol ediliyor'; $('#hata').textContent = '';
    try {
      const z = await getir('durum'), b = await turet($('#parola').value, z); await coz(z, b); ham = b;
      ($('#hatirla').checked ? localStorage : sessionStorage).setItem(ANAHTAR, metin(b)); $('#parola').value = ''; await basla();
    } catch (h) { $('#hata').textContent = h.name === 'OperationError' ? 'Parola yanlış.' : h.kod === 403 || h.kod === 429 ? 'GitHub şu an çok istek aldı. Birkaç dakika sonra tekrar deneyin.' : 'Ofise ulaşılamadı. Biraz sonra tekrar deneyin.'; }
    g.disabled = false; g.textContent = 'Ofise gir';
  };
}
kilitli ? girisYap() : basla();
