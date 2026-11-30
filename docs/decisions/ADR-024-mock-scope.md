# ADR-024: Mock kapsamı

## Durum

Kabul edildi (Erkin, 2026-11-28). 2026-11-30'da [ADR-030](ADR-030-reference-fidelity.md) ile birlikte yeniden yazıldı. [ADR-007](ADR-007-mock-layer.md)'yi daraltır.

## Bağlam

Amaç çizimi tutarlı mock veriyle bitirmektir; mock katmanı backend'e dönüşmemelidir.

## Karar

- **Mock'ta vardır:** tohumlu veri, ekranların okuduğu listeler ve detaylar, ekranın sonuç ya da red gösterdiği işlemler: rezervasyon, iptal, bekleme listesi, kur kaydı, yoklama, seans düzenleme ve iptali (çakışma uyarılarıyla), satış, tahsilat, dondurma, davet.
- **Backend'e aittir:** yetki denetimi, istisna ve denetim kaydı yazımı, yoklama onayı, iade, paket değişikliği ve alacak hesabı, borç, hak ve fiyat düzeltme. İstisna ve denetim listeleri seed'den okunur.
- Yetkisiz durum `?scenario=forbidden` ile açılır. Menü ve düğme görünürlüğü bağlar ve yeteneklerden çıkar.
- Referanstaki bir ekran mock kuralı olmadan gösterilemiyorsa o kural eklenir.

## Sonuçlar

- [ADR-021](ADR-021-booking-and-attendance-rules.md) ve [ADR-023](ADR-023-sales-rules.md) ürün kararlarıdır; yetki, para hesabı ve kayıt maddeleri backend'de uygulanır.
