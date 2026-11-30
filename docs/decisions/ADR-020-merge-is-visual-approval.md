# ADR-020: Görsel onay birleştirmedir

## Durum

Kabul edildi (Erkin, 2026-11-28). 2026-11-30'da [ADR-030](ADR-030-reference-fidelity.md) ile birlikte yeniden yazıldı.

## Bağlam

Görsel değişikliği onaylayan Erkin'dir. CI'ı her görsel commit'te durduran ayrı onay adımı istenmedi.

## Karar

- CI onay beklemeden tamamlanır.
- **Görsel onay PR'ı birleştirmektir.** Erkin görüntüleri birleştirmeden önce "Files changed" sekmesinde ve PR'daki referans–uygulama karşılaştırmasında inceler.
- **Ajanlar PR birleştirmez, otomatik birleştirmeyi açmaz, görsel onay vermez.**

## Sonuçlar

- Görüntülere bakmadan birleştirmeyi durduran teknik adım yoktur; inceleme Erkin'dedir.
