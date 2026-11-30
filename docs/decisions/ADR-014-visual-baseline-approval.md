# ADR-014: Görsel tabanların üretimi

## Durum

Kabul edildi (Erkin, 2026-11-28). 2026-11-30'da [ADR-030](ADR-030-reference-fidelity.md) ile birlikte yeniden yazıldı. Onay [ADR-020](ADR-020-merge-is-visual-approval.md)'dedir.

## Bağlam

Görsel değişiklik insan görmeden `main`'e girmemelidir. Eksik tabanları CI'ın sessizce yazması hiçbir şeyi korumaz.

## Karar

- **visual takımı her PR'da koşar.** Eksik ya da farklı taban koşuyu kırar. Beklenen, gerçekleşen ve fark görüntüleri `playwright-report` çıktısındadır.
- **Tabanları yalnız "Update Visual Baselines" iş akışı yazar;** PR'a `update-visual-baselines` etiketi eklenince çalışır. İş akışı görüntüleri PR dalına commit eder.
- **Güvenlik:** dal kodunu çalıştıran işin yazma yetkisi yoktur; ayrı bir iş yalnız PNG dosyalarını commit eder. Fork PR'larında ve varsayılan dalda çalışmaz.
- **Depolama:** `apps/web/e2e/__screenshots__/` altında düz git. Depo belirgin büyürse Git LFS ayrı karar olur.

## Sonuçlar

- Taban commit'inden sonraki CI koşusu [ADR-019](ADR-019-baseline-ci-run.md)'dadır.
