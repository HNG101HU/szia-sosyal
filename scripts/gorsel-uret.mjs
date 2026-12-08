// Kuyruktaki her gün için 1080x1350 PNG görseller üretir: node scripts/gorsel-uret.mjs kuyruk/2026-12-14.json
// Çıktı: gorseller/<tarih>/1.jpg, 2.jpg (Instagram yalnızca JPEG kabul eder) … ve kuyruk dosyasına "gorseller" alanı.
// Chrome yolu: CHROME_PATH ortam değişkeni ya da playwright-core'un kendi Chromium'u.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const kuyrukYolu = process.argv[2];
if (!kuyrukYolu) throw new Error('Kullanım: node scripts/gorsel-uret.mjs kuyruk/<tarih>.json');
const gunler = JSON.parse(fs.readFileSync(kuyrukYolu, 'utf8'));
const kok = path.resolve('.');
const siluet = fs.readFileSync('marka/turul-siluet.svg', 'utf8').replace(/width="1024" height="1024"/, 'width="100%" height="100%"');

const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const font = (dosya, agirlik) => `@font-face{font-family:N;font-weight:${agirlik};src:url(file://${kok}/sablon/fonts/${dosya})}`;

const CSS = `
${font('Nunito_400Regular.ttf', 400)}${font('Nunito_700Bold.ttf', 700)}${font('Nunito_800ExtraBold.ttf', 800)}${font('Nunito_900Black.ttf', 900)}
*{box-sizing:border-box;margin:0}
body{width:1080px;height:1350px;font-family:N;background:#A3212C;color:#1E1A17;position:relative;overflow:hidden}
.desen{position:absolute;right:-180px;bottom:-120px;width:760px;height:760px;opacity:.08}
.ust{position:absolute;top:64px;left:80px;right:80px;display:flex;align-items:center;gap:22px;color:#F3EFE8}
.ust .logo{width:92px;height:92px}
.ust b{font-size:44px;font-weight:900;display:block;line-height:1}
.ust span{font-size:28px;font-weight:700;opacity:.85}
.kart{position:absolute;left:80px;right:80px;top:220px;bottom:200px;background:#F3EFE8;border-radius:48px;padding:72px 72px;display:flex;flex-direction:column;justify-content:center}
.etiket{align-self:flex-start;background:#D9A63A;color:#1E1A17;font-weight:900;font-size:30px;letter-spacing:3px;text-transform:uppercase;padding:12px 28px;border-radius:999px;margin-bottom:48px}
.hu{font-size:132px;font-weight:900;color:#A3212C;line-height:1.05;word-break:break-word}
.hu.orta{font-size:84px}.hu.kucuk{font-size:64px}
.okunus{font-size:44px;font-weight:700;color:#5E5750;margin-top:20px}
.cizgi{height:6px;width:120px;background:#2D5A40;border-radius:3px;margin:48px 0}
.tr{font-size:60px;font-weight:800;color:#2D5A40;line-height:1.2}
.not{font-size:52px;font-weight:700;line-height:1.4;color:#1E1A17}
.ince{font-size:40px;color:#5E5750;font-weight:700;margin-top:28px;line-height:1.4}
.esit{display:flex;flex-direction:column;gap:12px}
.esit .ok{font-size:72px;color:#D9A63A;font-weight:900;line-height:1}
.secenek{font-size:56px;font-weight:800;padding:26px 36px;border:5px solid #E2DACD;border-radius:28px;margin-top:24px;background:#fff}
.secenek.dogru{border-color:#2D5A40;background:#DCE6DF}
.liste div{font-size:50px;font-weight:800;padding:18px 0;border-bottom:3px solid #E2DACD}
.liste div:last-child{border:0}.liste i{font-style:normal;color:#A3212C}.liste em{font-style:normal;color:#2D5A40;font-weight:700}
.alt{position:absolute;bottom:72px;left:80px;right:80px;display:flex;justify-content:space-between;color:#F3EFE8;font-size:32px;font-weight:800}
.alt span{opacity:.85}
.cta .hu{font-size:96px}
`;

const sayfa = (etiket, govde, altSag = 'App Store\'da ücretsiz') => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>
<div class="desen">${siluet}</div>
<div class="ust"><div class="logo">${siluet}</div><div><b>Szia!</b><span>Macarca Öğren</span></div></div>
<div class="kart">${etiket ? `<div class="etiket">${esc(etiket)}</div>` : ''}${govde}</div>
<div class="alt"><span>@sziamacarca</span><span>${esc(altSag)}</span></div></body></html>`;

const boy = (s) => (s.length > 22 ? 'kucuk' : s.length > 10 ? 'orta' : '');
const kapanis = () => sayfa('', `<div class="cta"><div class="hu">Her gün 5 dakika.</div><div class="cizgi"></div><div class="tr">Szia: Macarca Öğren</div><div class="ince">Türkçe konuşanlar için Macarca. A1'den B2'ye dersler, ortak kelimeler, oyunlar ve sesli telaffuz. App Store'da ücretsiz.</div></div>`, 'Link profilde');

function slaytlar(g) {
  switch (g.tur) {
    case 'gunun_kelimesi': {
      const k = g.kelime;
      return [
        sayfa('Günün kelimesi', `<div class="hu ${boy(k.hu)}">${esc(k.hu)}</div><div class="okunus">[${esc(k.okunus)}]</div><div class="cizgi"></div><div class="tr">${esc(k.tr)}</div>`),
        sayfa('Örnek cümle', `<div class="hu kucuk">${esc(k.ornek_hu)}</div><div class="cizgi"></div><div class="tr">${esc(k.ornek_tr)}</div>`),
      ];
    }
    case 'ortak_kelime': {
      const k = g.kelime;
      return [
        sayfa('Ortak kelime', `<div class="esit"><div class="hu ${boy(k.hu)}">${esc(k.hu)}</div><div class="ok">=</div><div class="tr" style="font-size:96px">${esc(k.tr)}</div></div><div class="ince">Macarca · Türkçe</div>`),
        sayfa(g.donem || 'Ortak kelime', `<div class="not">${esc(k.ortak_not ?? '')}</div><div class="ince">Okunuşu: ${esc(k.okunus)}</div>`),
      ];
    }
    case 'kalip_cumle': {
      const c = g.cumle;
      return [sayfa(c.kategori, `<div class="hu ${boy(c.hu)}">${esc(c.hu)}</div><div class="okunus">[${esc(c.okunus)}]</div><div class="cizgi"></div><div class="tr">${esc(c.tr)}</div>`), kapanis()];
    }
    case 'quiz': {
      const k = g.kelime;
      const s = (dogruGoster) => g.secenekler.map((x, i) => `<div class="secenek${dogruGoster && 'ABC'[i] === g.dogru ? ' dogru' : ''}">${'ABC'[i]}) ${esc(x)}</div>`).join('');
      return [
        sayfa('Mini quiz', `<div class="ince" style="margin:0 0 12px">Ne demek?</div><div class="hu ${boy(k.hu)}">${esc(k.hu)}</div>${s(false)}`, 'Cevap 👉'),
        sayfa('Cevap', `<div class="hu ${boy(k.hu)}">${esc(k.hu)}</div><div class="okunus">[${esc(k.okunus)}]</div>${s(true)}`),
      ];
    }
    case 'okunus': {
      const t = g.tuzak;
      return [
        sayfa('Okunuş ipucu', `<div class="hu orta">${esc(t.title_tr)}</div><div class="cizgi"></div><div class="not">${esc(t.body_tr)}</div>`),
        sayfa('Örnekler', `<div class="liste">${t.ornekler.map((o) => `<div><i>${esc(o.hu)}</i> [${esc(o.okunus)}] <em>${esc(o.tr)}</em></div>`).join('')}</div>`),
      ];
    }
    case 'haftalik':
      return [sayfa('Haftanın tekrarı', `<div class="liste">${g.kelimeler.map((k) => `<div><i>${esc(k.hu)}</i> · <em>${esc(k.tr)}</em></div>`).join('')}</div>`), kapanis()];
    default:
      throw new Error(`Bilinmeyen tür: ${g.tur}`);
  }
}

const tarayici = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const s = await tarayici.newPage({ viewport: { width: 1080, height: 1350 } });
for (const g of gunler) {
  const klasor = `gorseller/${g.tarih}`;
  fs.mkdirSync(klasor, { recursive: true });
  g.gorseller = [];
  for (const [i, html] of slaytlar(g).entries()) {
    const gecici = path.join(kok, klasor, `_${i}.html`);
    fs.writeFileSync(gecici, html);
    await s.goto(`file://${gecici}`);
    await s.evaluate(() => document.fonts.ready);
    const dosya = `${klasor}/${i + 1}.jpg`;
    await s.screenshot({ path: dosya, type: 'jpeg', quality: 90 });
    fs.unlinkSync(gecici);
    g.gorseller.push(dosya);
  }
}
await tarayici.close();
fs.writeFileSync(kuyrukYolu, JSON.stringify(gunler, null, 2) + '\n');
console.log(`${gunler.length} gün için görseller hazır.`);
