# Szia sosyal medya

Szia: Macarca Öğren için günlük otomatik paylaşımlar. Ücretsiz: GitHub Actions + platformların kendi API'leri.

## Nasıl çalışır

1. **Kuyruk:** Claude iki haftada bir `kuyruk/<başlangıç-tarihi>.json` dosyasını uygulamanın doğrulanmış içeriğinden üretir (`npm run kuyruk -- 2026-12-28`) ve PR açar.
2. **Görseller:** `gorsel-uret` iş akışı (ya da `npm run gorsel -- kuyruk/<dosya>.json`) her gün için 1080×1350 JPEG'leri `gorseller/<tarih>/` altına koyar.
3. **Onay:** Sercan PR'daki görsellere bakar, birleştirir. `main`'deki her şey onaylı sayılır. Bir günü atlamak için o günün kaydına `"atla": true` ekle.
4. **Paylaşım:** `gunluk-paylasim` her gün 20:00 (Türkiye) o günün gönderisini Instagram, Facebook Sayfası, Threads ve Bluesky'a atar. Sonuç `yayin-kaydi.json`'a yazılır, aynı gün iki kez paylaşılmaz.

## Haftalık ritim

Pzt günün kelimesi · Sal ortak kelime · Çar kalıp cümle · Per mini quiz · Cum ortak kelime · Cmt okunuş ipucu · Paz haftanın tekrarı

## Açma, kapama

- **Deneme modu (varsayılan):** Hiçbir şey gönderilmez, Actions günlüğünde ne gönderileceği yazar.
- **Gerçek paylaşım:** Settings → Secrets and variables → Actions → Variables → `YAYIN` = `evet`.
- **Acil durdurma:** Depoya `DURDUR` adlı boş bir dosya ekle ya da `YAYIN` değişkenini sil.
- Bir platformun gizli anahtarı yoksa o platform kendiliğinden atlanır.

## Gizli anahtarlar (Settings → Secrets → Actions)

| Ad | Ne |
|---|---|
| `META_SAYFA_ID` | Facebook Sayfasının kimliği |
| `META_SAYFA_JETONU` | Süresiz Sayfa erişim jetonu (Instagram ve Facebook için) |
| `IG_KULLANICI_ID` | Sayfaya bağlı Instagram profesyonel hesabın kimliği |
| `THREADS_KULLANICI_ID` | Threads kullanıcı kimliği |
| `THREADS_JETONU` | Threads uzun ömürlü jeton (ayda bir otomatik yenilenir) |
| `SECRET_YAZMA_JETONU` | Jeton yenileme için: bu depoya "Secrets: read and write" izinli ince ayarlı GitHub jetonu |
| `BLUESKY_KULLANICI` | Bluesky kullanıcı adı (ör. sziamacarca.bsky.social) |
| `BLUESKY_UYGULAMA_SIFRESI` | Bluesky → Ayarlar → Uygulama şifreleri |

## Notlar

- Instagram ve Threads görselleri herkese açık bir adresten çeker, bu yüzden depo **herkese açık** olmalı (görseller `raw.githubusercontent.com` üzerinden okunur). Depoda gizli bilgi yoktur, anahtarlar GitHub Secrets'tadır.
- İçerik kaynağı: `data/icerik.json`, `HNG101HU/szia` deposundan `scripts/icerik-aktar.ts` ile alınır (dosyayı szia/scripts altına kopyalayıp `npx tsx scripts/icerik-aktar.ts <bu-depo>` ile çalıştır).
- TikTok ve YouTube Shorts: API ile atılan gönderiler denetim olmadan gizli kalıyor; bu görseller oralara elle paylaşılır.
- X: ücretsiz paylaşım katmanı yok, dahil değil.
