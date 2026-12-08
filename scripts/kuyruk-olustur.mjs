// 14 günlük paylaşım kuyruğu üretir: node scripts/kuyruk-olustur.mjs 2026-12-14 [gun=14]
// Kaynak: data/icerik.json (uygulamanın doğrulanmış içeriği). Daha önce kullanılan kelimeler data/kullanilanlar.json'da tutulur.
// Çıktı: kuyruk/<tarih>.json (her gün bir gönderi). Claude metinleri sonradan elle iyileştirebilir; Sercan PR'da onaylar.
import fs from 'node:fs';

const [baslangic, gunSayisi = '14'] = process.argv.slice(2);
if (!/^\d{4}-\d{2}-\d{2}$/.test(baslangic ?? '')) throw new Error('Kullanım: node scripts/kuyruk-olustur.mjs YYYY-MM-DD [gün]');

const icerik = JSON.parse(fs.readFileSync('data/icerik.json', 'utf8'));
const kullanilanYolu = 'data/kullanilanlar.json';
const kullanilan = new Set(fs.existsSync(kullanilanYolu) ? JSON.parse(fs.readFileSync(kullanilanYolu, 'utf8')) : []);

// Tohumlu rastgele: aynı başlangıç tarihi aynı kuyruğu verir.
let tohum = [...baslangic].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const rnd = () => ((tohum = (tohum * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const sec = (dizi) => dizi[Math.floor(rnd() * dizi.length)];
const karistir = (d) => d.map((x) => [rnd(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

const tekKelime = (k) => !/\s/.test(k.hu) && k.hu.length <= 14;
const kolay = icerik.kelimeler.filter((k) => ['A1', 'A2'].includes(k.seviye));
const al = (havuz, anahtar) => {
  const aday = havuz.filter((x) => !kullanilan.has(anahtar(x)));
  const x = sec(aday.length ? aday : havuz);
  kullanilan.add(anahtar(x));
  return x;
};

const DONEM = { eski_turkce: 'Eski Türkçeden', osmanli: 'Osmanlı döneminden', diger: 'Ortak bir kaynaktan' };
const ETIKET = '#macarca #macarcaöğren #macaristan #budapeşte #dilöğren #yabancıdil #magyar';
const CTA = 'Szia: Macarca Öğren uygulamasıyla her gün 5 dakika. App Store\'da ücretsiz, link profilde.';

const uret = {
  gunun_kelimesi() {
    const k = al(kolay.filter((x) => tekKelime(x) && x.ornek_hu), (x) => `k:${x.id}`);
    return {
      tur: 'gunun_kelimesi', baslik: 'Günün kelimesi', kelime: k,
      metin: `Günün kelimesi: ${k.hu}\nOkunuşu: ${k.okunus}\nAnlamı: ${k.tr}\n\nÖrnek: ${k.ornek_hu}\n${k.ornek_tr}\n\n${CTA}\n\n${ETIKET}`,
      kisa: `Günün kelimesi: ${k.hu} [${k.okunus}] = ${k.tr}\n\n${k.ornek_hu}\n${k.ornek_tr}\n\n#macarca #dilöğren`,
    };
  },
  ortak_kelime() {
    // Önce gerçekten Türkçe kökenli olanlar (eski Türkçe, Osmanlı); bitince ortak kaynaklılar (Latince, Fransızca…).
    const turkce = icerik.kelimeler.filter((x) => x.ortak && x.donem !== 'diger' && !kullanilan.has(`o:${x.id}`));
    const k = al(turkce.length ? turkce : icerik.kelimeler.filter((x) => x.ortak), (x) => `o:${x.id}`);
    const not = k.ortak_not ?? '';
    return {
      tur: 'ortak_kelime', baslik: 'Ortak kelime', kelime: k, donem: DONEM[k.donem] ?? '',
      metin: `Macarca ${k.hu}, Türkçe ${k.tr} 🤝\n\n${not}\n\nMacarcada Türkçeyle bağı olan pek çok kelime var. Hangisini biliyordun? Yorumlara yaz.\n\n${CTA}\n\n${ETIKET} #ortakkelimeler`,
      kisa: `Macarca ${k.hu} = Türkçe ${k.tr} 🤝\n\n${not}\n\n#macarca #türkçe`,
    };
  },
  kalip_cumle() {
    const c = al(icerik.cumleler, (x) => `c:${x.hu}`);
    return {
      tur: 'kalip_cumle', baslik: c.kategori, cumle: c,
      metin: `${c.kategori}: işine yarayacak bir cümle\n\n🇭🇺 ${c.hu}\n🗣️ ${c.okunus}\n🇹🇷 ${c.tr}\n\nKaydet, Macaristan'da lazım olur.\n\n${CTA}\n\n${ETIKET}`,
      kisa: `🇭🇺 ${c.hu}\n🗣️ ${c.okunus}\n🇹🇷 ${c.tr}\n\n#macarca #macaristan`,
    };
  },
  quiz() {
    const kisaAnlam = (x) => tekKelime(x) && x.tr.length <= 20 && !/[()]/.test(x.tr);
    const k = al(kolay.filter(kisaAnlam), (x) => `q:${x.id}`);
    const yanlis = karistir(kolay.filter((x) => kisaAnlam(x) && x.tr !== k.tr && x.seviye === k.seviye)).slice(0, 2);
    const secenekler = karistir([k.tr, ...yanlis.map((x) => x.tr)]);
    const dogru = 'ABC'[secenekler.indexOf(k.tr)];
    return {
      tur: 'quiz', baslik: 'Mini quiz', kelime: k, secenekler, dogru,
      metin: `Mini quiz: "${k.hu}" ne demek?\n\nA) ${secenekler[0]}\nB) ${secenekler[1]}\nC) ${secenekler[2]}\n\nCevabını yorumlara yaz, doğru cevap ikinci görselde 👉\n\n${CTA}\n\n${ETIKET} #quiz`,
      kisa: `Mini quiz: "${k.hu}" ne demek?\n\nA) ${secenekler[0]}\nB) ${secenekler[1]}\nC) ${secenekler[2]}\n\nCevabı yaz, doğrusu görselde 👇`,
    };
  },
  okunus() {
    const t = al(icerik.tuzaklar, (x) => `t:${x.id}`);
    return {
      tur: 'okunus', baslik: 'Okunuş ipucu', tuzak: t,
      metin: `Okunuş ipucu: ${t.title_tr}\n\n${t.body_tr}\n\n${t.ornekler.map((o) => `${o.hu} [${o.okunus}] = ${o.tr}`).join('\n')}\n\n${CTA}\n\n${ETIKET} #telaffuz`,
      kisa: `Okunuş ipucu: ${t.title_tr}\n\n${t.body_tr}`.slice(0, 280),
    };
  },
};

// Haftalık ritim (0 = pazar).
const RITIM = { 1: 'gunun_kelimesi', 2: 'ortak_kelime', 3: 'kalip_cumle', 4: 'quiz', 5: 'ortak_kelime', 6: 'okunus', 0: 'haftalik' };

const gunler = [];
const hafta = [];
for (let i = 0; i < Number(gunSayisi); i++) {
  const t = new Date(`${baslangic}T12:00:00Z`);
  t.setUTCDate(t.getUTCDate() + i);
  const tarih = t.toISOString().slice(0, 10);
  const tur = RITIM[t.getUTCDay()];
  let g;
  if (tur === 'haftalik') {
    const kelimeler = hafta.splice(0).slice(0, 5);
    g = {
      tur: 'haftalik', baslik: 'Haftanın tekrarı', kelimeler,
      metin: `Bu haftanın kelimeleri, hepsini hatırlıyor musun?\n\n${kelimeler.map((k) => `${k.hu} = ${k.tr}`).join('\n')}\n\nHer gün yeni bir kelime için takip et.\n${CTA}\n\n${ETIKET}`,
      kisa: `Haftanın tekrarı 🇭🇺\n\n${kelimeler.map((k) => `${k.hu} = ${k.tr}`).join('\n')}\n\n#macarca`,
    };
  } else {
    g = uret[tur]();
    if (g.kelime) hafta.push({ hu: g.kelime.hu, tr: g.kelime.tr });
    if (g.cumle) hafta.push({ hu: g.cumle.hu, tr: g.cumle.tr });
  }
  gunler.push({ tarih, ...g });
}

fs.mkdirSync('kuyruk', { recursive: true });
fs.writeFileSync(`kuyruk/${baslangic}.json`, JSON.stringify(gunler, null, 2) + '\n');
fs.writeFileSync(kullanilanYolu, JSON.stringify([...kullanilan].sort(), null, 1) + '\n');
console.log(`kuyruk/${baslangic}.json: ${gunler.length} gün`);
