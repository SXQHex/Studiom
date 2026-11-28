# ADR-024: Mock kapsamı

## Durum

Kabul edildi. [ADR-007](ADR-007-mock-layer.md)'yi daraltır.

## Tarih

2026-11-28

## Bağlam

Amaç çizimi tutarlı mock veriyle bitirmektir. Mock katmanı backend yazmaya doğru büyüdü. Depo sahibi küçültülmesini istedi.

## Karar

- **Kalır:** tohumlu veri, ekranların okuduğu listeler ve detaylar, ekranların sonuç ya da red gösterdiği işlemler: rezervasyon, iptal, bekleme listesi, kur kaydı, yoklama, seans düzenleme ve iptali (çakışma uyarıları dahil), satış, tahsilat, dondurma ve davet.
- **Mock'ta yoktur, backend'e aittir:** yetki denetimi, istisna ve denetim kaydı yazımı, yoklama onayı, iade, paket değişikliği ve alacak hesabı, borç, hak ve fiyat düzeltme.
  - İstisna listesi hazır örnek veriden okunur.
  - Yetkisiz durumlar `?scenario=forbidden` ile açılır. Menü ve eylem görünürlüğü arayüzde bağlardan ve yeteneklerden türetilir.
- Yeni bir mock kuralı, onsuz çizilemeyen bir ekran gösterilebiliyorsa eklenir.

## Sonuçlar

- [ADR-021](ADR-021-booking-and-attendance-rules.md) ve [ADR-023](ADR-023-sales-rules.md) geçerli ürün kararlarıdır. Yetki, para hesabı ve kayıtla ilgili maddeleri backend yazılırken uygulanır.
