# ADR-016: Birleştirme ve yayın engelleri

## Durum

Kabul edildi (Erkin, 2026-11-28). 2026-11-30'da [ADR-030](ADR-030-reference-fidelity.md) ile birlikte yeniden yazıldı.

## Bağlam

Testten geçmemiş değişiklik `main`'e ve canlıya çıkmamalıdır.

## Karar

- **`main` dal kuralı:** değişiklik yalnız PR ile girer; `CI Gate` başarılı olmadan ve dal güncel olmadan birleşmez; zorla push ve silme yasak; kuralı atlayan yok.
- **`CI Gate`** tek zorunlu denetimdir: iş akışı denetimi, kontrol ve build, e2e (a11y ve visual dahil).
- **Üretim yayını** yalnız Cloudflare Workers Builds ile, yalnız `main`'den. `scripts/deploy-guard.ts` başka yerden `wrangler deploy` çağrısını reddeder. Diğer dallar önizleme yükler.

## Sonuçlar

- Koruma kazaya karşıdır; yönetici erişimi olan biri ayarları değiştirebilir.
- Dependabot PR'ları da aynı kapıdan geçer.
