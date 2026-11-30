# ADR-011: Önizleme ve yayın: Cloudflare

## Durum

Kabul edildi (Erkin, 2026-11-28). 2026-11-30'da [ADR-030](ADR-030-reference-fidelity.md) ile birlikte yeniden yazıldı.

## Bağlam

Her dal ve PR için bir inceleme adresi gerekir. Studiom ticari bir üründür.

## Karar

- **Cloudflare Workers statik varlıkları.** Yapılandırma `apps/web/wrangler.jsonc`; SPA yönlendirmesi `not_found_handling: single-page-application`.
- **Adres:** `studiom.fethiyetango.com`, Cloudflare özel alan adı.
- **Önizleme:** her dal ve PR için `workers.dev` adresi; GitHub bağlantısı Cloudflare Workers Builds ile.
- **Bot engeli:** bütün yanıtlarda `X-Robots-Tag: noindex, nofollow, noai…` (`_headers`); `robots.txt` her şeyi engeller. Gerçek erişim kısıtı istenirse Cloudflare Access eklenir.

## Değerlendirilen seçenekler

- **Vercel:** Hobby planı ticari kullanıma kapalı, Pro planı kullanıcı başına ücretli. Reddedildi.

## Sonuçlar

- Statik trafik maliyeti sıfıra yakındır.
- Cloudflare oturumu ve GitHub bağlantısı hesap sahibince bir kez yetkilendirilir.
