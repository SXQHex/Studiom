# ADR-025: Bileşen stili Vega ve tasarım kaynağı

## Durum

Kabul edildi. [ADR-018](ADR-018-tech-stack.md)'in kurulum komutundaki `rhea` stilinin yerine geçer.

## Tarih

2026-11-29

## Bağlam

Bileşenler `shadcn` `rhea` stiliyle kurulmuştu: 32 px yükseklik, hap biçimli düğmeler, kenarlıksız ve dolgulu giriş alanları. Ekranlar [referans çizimden](../reference/prototype-v2) belirgin biçimde ayrılıyordu. Referans çizim hazır bir stille yazılmamıştır, ama ölçüleri `vega` stiliyle örtüşür: 36 px yükseklik, 8 px köşe, kenarlıklı ve saydam giriş alanı.

## Karar

- **Genel tasarım stili `vega`'dır** (depo sahibi). `components.json` dosyalarında `aria-vega` yazar; yeni bileşen ve bloklar bu stille eklenir.
- **Referans çizim tasarım kaynağıdır.** Referans çizimden yalnız gerekli olan ya da iyileştirilmesi gereken şeyler değiştirilir. Referans çizimin HTML ve JavaScript'i taşınmaz; yerine gerçek shadcn blokları indirilip kullanılır (depo sahibi).
- Yazı tipi, renk değişkenleri ve köşe temel ölçüsü (`--radius`) değişmez; referans çizimden gelirler.

## Geçiş yöntemi

Bileşenler resmî komutla (`shadcn add`) iki stilde ham olarak üretildi. Aradaki fark, depodaki uyarlanmış dosyalara üç yönlü birleştirmeyle uygulandı; böylece mantıksal yönler, kenar çubuğu, alan ve pencere uyarlamaları korundu. `login-02` ve `signup-02` bloklarının dosyaları iki stilde aynıdır.

## Sonuçlar

- Bütün görsel tabanlar yenilenir.
- `rhea`'nın kenarlıksız alanları için yazılan yüksek kontrast kuralı kaldırıldı; `vega` alanları zaten kenarlıklıdır.
