# ADR-015: İş akışı güvenliği

## Durum

Kabul edildi (Erkin, 2026-11-28). 2026-11-30'da [ADR-030](ADR-030-reference-fidelity.md) ile birlikte yeniden yazıldı.

## Bağlam

İş akışları depo token'ıyla kod çalıştırır; etikete göre çözülen eylemler sonradan değişebilir. Her iş için tek araç kullanılır.

## Karar

- **Sabitleme:** `.github/workflows/actions.lock`. `uses:` tam sürüm etiketi taşır; commit ve alt bağımlılıkları kilit dosyası sabitler. Dosya elle düzenlenmez, `gh actions-lock` ile üretilir.
- **Sözdizimi:** actionlint (shellcheck ile), digest'le sabit resmî imaj.
- **Güvenlik denetimi:** zizmor (`zizmor-action`).
- **Tarama:** CodeQL default setup ve secret scanning.
- **Yeni sürüm:** yayımından 7 gün geçmemiş eylem sürümü alınmaz.
- **Yerel komutlar:** `actionlint`, `zizmor .github`, `gh actions-lock --no-fix`.

## Değerlendirilen seçenekler

- pinact, Frizbee, ratchet; poutine, ghalint, octoscan: kilit dosyası, zizmor ve CodeQL ile örtüşüyor. Reddedildi.

## Sonuçlar

- Playwright konteyner imajı `@playwright/test` sürümünü izler; kilit dosyası onu uyarı olarak yazar.
