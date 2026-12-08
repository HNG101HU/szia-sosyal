// Bugünün gönderisini açık platformlara paylaşır: node scripts/paylas.mjs [YYYY-AA-GG]
// Varsayılan DENEME modudur: hiçbir şey göndermez, ne göndereceğini yazar. Gerçek paylaşım için YAYIN=evet.
// Bir platformun gizli anahtarları yoksa o platform atlanır. Aynı gün aynı platforma iki kez paylaşılmaz (yayin-kaydi.json).
// Bir platform hata verirse diğerleri devam eder; sonunda hata koduyla çıkar (GitHub sana e-posta atar).
import fs from 'node:fs';

const env = process.env;
const GERCEK = env.YAYIN === 'evet';
const tarih = process.argv[2] ?? new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });
const GRAPH = `https://graph.facebook.com/${env.GRAPH_SURUM || 'v23.0'}`;
const THREADS = 'https://graph.threads.net/v1.0';
const GORSEL_KOK = (env.GORSEL_KOK || 'https://raw.githubusercontent.com/HNG101HU/szia-sosyal/main').replace(/\/$/, '');

if (fs.existsSync('DURDUR')) {
  console.log('DURDUR dosyası var, paylaşım yapılmadı.');
  process.exit(0);
}

const gunler = fs.readdirSync('kuyruk').filter((f) => f.endsWith('.json')).flatMap((f) => JSON.parse(fs.readFileSync(`kuyruk/${f}`, 'utf8')));
const g = gunler.find((x) => x.tarih === tarih);
if (!g) {
  console.log(`${tarih} için kuyrukta gönderi yok.`);
  process.exit(0);
}
if (g.atla) {
  console.log(`${tarih} atlanacak olarak işaretli.`);
  process.exit(0);
}
if (!g.gorseller?.length) throw new Error(`${tarih} için görsel yok: önce npm run gorsel`);

const kayitYolu = 'yayin-kaydi.json';
const kayit = fs.existsSync(kayitYolu) ? JSON.parse(fs.readFileSync(kayitYolu, 'utf8')) : {};
kayit[tarih] ??= {};
const url = (d) => `${GORSEL_KOK}/${d}`;
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

async function istek(adres, params, yontem = 'POST') {
  const govde = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
  const r = yontem === 'GET' ? await fetch(`${adres}?${govde}`) : await fetch(adres, { method: 'POST', body: govde });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(`${adres.replace(/access_token=[^&]+/, '')}: ${JSON.stringify(j.error ?? j)}`);
  return j;
}

// Meta konteynerleri hazır olana kadar bekle (görselde genelde hemen hazırdır).
async function hazirBekle(kok, id, token, alan = 'status_code') {
  for (let i = 0; i < 20; i++) {
    const j = await istek(`${kok}/${id}`, { fields: alan, access_token: token }, 'GET');
    const d = j[alan] ?? j.status;
    if (!d || d === 'FINISHED' || d === 'PUBLISHED') return;
    if (d === 'ERROR' || d === 'EXPIRED') throw new Error(`Konteyner ${id}: ${d}`);
    await bekle(3000);
  }
}

const platformlar = {
  // Instagram: Facebook Sayfasına bağlı profesyonel hesap, Sayfa jetonu (süresiz) ile.
  instagram: {
    gerekli: ['IG_KULLANICI_ID', 'META_SAYFA_JETONU'],
    async paylas() {
      const id = env.IG_KULLANICI_ID, t = env.META_SAYFA_JETONU;
      let kapsayici;
      if (g.gorseller.length === 1) {
        kapsayici = (await istek(`${GRAPH}/${id}/media`, { image_url: url(g.gorseller[0]), caption: g.metin, access_token: t })).id;
      } else {
        const cocuklar = [];
        for (const d of g.gorseller) cocuklar.push((await istek(`${GRAPH}/${id}/media`, { image_url: url(d), is_carousel_item: 'true', access_token: t })).id);
        for (const c of cocuklar) await hazirBekle(GRAPH, c, t);
        kapsayici = (await istek(`${GRAPH}/${id}/media`, { media_type: 'CAROUSEL', children: cocuklar.join(','), caption: g.metin, access_token: t })).id;
      }
      await hazirBekle(GRAPH, kapsayici, t);
      return (await istek(`${GRAPH}/${id}/media_publish`, { creation_id: kapsayici, access_token: t })).id;
    },
  },
  // Facebook Sayfası: görselleri yayınlanmamış yükle, sonra tek gönderide birleştir.
  facebook: {
    gerekli: ['META_SAYFA_ID', 'META_SAYFA_JETONU'],
    async paylas() {
      const id = env.META_SAYFA_ID, t = env.META_SAYFA_JETONU;
      const medya = [];
      for (const d of g.gorseller) medya.push((await istek(`${GRAPH}/${id}/photos`, { url: url(d), published: 'false', access_token: t })).id);
      const params = { message: g.metin, access_token: t };
      medya.forEach((m, i) => (params[`attached_media[${i}]`] = { media_fbid: m }));
      return (await istek(`${GRAPH}/${id}/feed`, params)).id;
    },
  },
  // Threads: kendi hesabın Threads Tester olarak eklenince App Review gerekmez. Jeton 60 günlük, jeton-yenile iş akışı yeniler.
  threads: {
    gerekli: ['THREADS_KULLANICI_ID', 'THREADS_JETONU'],
    async paylas() {
      const id = env.THREADS_KULLANICI_ID, t = env.THREADS_JETONU;
      const metin = g.kisa.slice(0, 500);
      let kapsayici;
      if (g.gorseller.length === 1) {
        kapsayici = (await istek(`${THREADS}/${id}/threads`, { media_type: 'IMAGE', image_url: url(g.gorseller[0]), text: metin, access_token: t })).id;
      } else {
        const cocuklar = [];
        for (const d of g.gorseller) cocuklar.push((await istek(`${THREADS}/${id}/threads`, { media_type: 'IMAGE', image_url: url(d), is_carousel_item: 'true', access_token: t })).id);
        kapsayici = (await istek(`${THREADS}/${id}/threads`, { media_type: 'CAROUSEL', children: cocuklar.join(','), text: metin, access_token: t })).id;
      }
      await bekle(30000); // Meta yayından önce yaklaşık 30 sn beklemeyi öneriyor
      return (await istek(`${THREADS}/${id}/threads_publish`, { creation_id: kapsayici, access_token: t })).id;
    },
  },
  // Bluesky: uygulama şifresiyle; görseller doğrudan yüklenir (herkese açık URL gerekmez). En çok 4 görsel, 300 karakter.
  bluesky: {
    gerekli: ['BLUESKY_KULLANICI', 'BLUESKY_UYGULAMA_SIFRESI'],
    async paylas() {
      const pds = 'https://bsky.social/xrpc';
      const json = async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(`Bluesky: ${JSON.stringify(j)}`);
        return j;
      };
      const oturum = await json(await fetch(`${pds}/com.atproto.server.createSession`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier: env.BLUESKY_KULLANICI, password: env.BLUESKY_UYGULAMA_SIFRESI }),
      }));
      const yetki = { authorization: `Bearer ${oturum.accessJwt}` };
      const images = [];
      for (const d of g.gorseller.slice(0, 4)) {
        const blob = await json(await fetch(`${pds}/com.atproto.repo.uploadBlob`, { method: 'POST', headers: { ...yetki, 'content-type': 'image/jpeg' }, body: fs.readFileSync(d) }));
        images.push({ alt: g.kisa.slice(0, 1000), image: blob.blob, aspectRatio: { width: 1080, height: 1350 } });
      }
      const metin = [...new Intl.Segmenter().segment(g.kisa)].length > 300 ? `${[...g.kisa].slice(0, 296).join('')}…` : g.kisa;
      const etiketler = [...metin.matchAll(/#[\p{L}\p{N}_]+/gu)].map((m) => {
        const bas = Buffer.byteLength(metin.slice(0, m.index));
        return { index: { byteStart: bas, byteEnd: bas + Buffer.byteLength(m[0]) }, features: [{ $type: 'app.bsky.richtext.facet#tag', tag: m[0].slice(1) }] };
      });
      const r = await json(await fetch(`${pds}/com.atproto.repo.createRecord`, {
        method: 'POST', headers: { ...yetki, 'content-type': 'application/json' },
        body: JSON.stringify({
          repo: oturum.did, collection: 'app.bsky.feed.post',
          record: { $type: 'app.bsky.feed.post', text: metin, facets: etiketler, langs: ['tr', 'hu'], createdAt: new Date().toISOString(), embed: { $type: 'app.bsky.embed.images', images } },
        }),
      }));
      return r.uri;
    },
  },
};

let hata = 0;
console.log(`${tarih} · ${g.tur} · ${g.gorseller.length} görsel · ${GERCEK ? 'GERÇEK PAYLAŞIM' : 'DENEME (gönderilmez)'}`);
for (const [ad, p] of Object.entries(platformlar)) {
  if (kayit[tarih][ad]) {
    console.log(`- ${ad}: zaten paylaşıldı (${kayit[tarih][ad]})`);
    continue;
  }
  const eksik = p.gerekli.filter((k) => !env[k]);
  if (eksik.length) {
    console.log(`- ${ad}: kapalı (eksik: ${eksik.join(', ')})`);
    continue;
  }
  if (!GERCEK) {
    console.log(`- ${ad}: hazır, deneme modunda gönderilmedi`);
    continue;
  }
  try {
    kayit[tarih][ad] = await p.paylas();
    console.log(`- ${ad}: paylaşıldı (${kayit[tarih][ad]})`);
  } catch (e) {
    hata++;
    console.error(`- ${ad}: HATA ${e.message}`);
  }
}
if (GERCEK) fs.writeFileSync(kayitYolu, JSON.stringify(kayit, null, 2) + '\n');
if (!GERCEK) console.log(`\nMetin (Instagram/Facebook):\n${g.metin}\n\nKısa metin (Threads/Bluesky):\n${g.kisa}\n\nGörseller:\n${g.gorseller.map(url).join('\n')}`);
process.exit(hata ? 1 : 0);
