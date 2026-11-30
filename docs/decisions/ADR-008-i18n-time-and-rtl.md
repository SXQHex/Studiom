# ADR-008: i18n, saat dilimi ve RTL

## Durum

Kabul edildi (Erkin, 2026-11-28). 2026-11-30'da [ADR-030](ADR-030-reference-fidelity.md) ile birlikte yeniden yazıldı.

## Bağlam

Arayüz tr ve en ile çıkar. tr metinleri referanstan kelimesi kelimesine alınır. Merkezler farklı saat dilimlerinde olabilir. RTL hazır olmalıdır.

## Karar

- **i18next + react-i18next.** Tipli kaynaklar; bilinmeyen anahtar `tsc`'yi kırar. i18next-cli eksik anahtar denetimi CI kapısıdır. Her modül tembel yüklenen bir ad alanıdır.
- **tr metni referanstır.** en metni tr'nin çevirisidir.
- Role göre değişen metinler i18next context ile çözülür.
- **Yerel ayar ≠ saat dilimi.** Biçimlendirme `Intl` ve react-aria ile (`I18nProvider`, `@internationalized/date`). Seans saatleri UTC tutulur, `formatSessionTime(utc, center.timeZone)` ile merkezin IANA diliminde gösterilir. Sabit ofset kullanılmaz.
- **RTL:** `<html dir lang>` `i18n.dir(lng)`'den gelir; yalnız mantıksal CSS (`ms-/me-/ps-/pe-/start-/end-`), fiziksel sınıflar oxlint ile yasak; yönlü ikonlar aynalanır.

## Sonuçlar

- Yeni dil `locales/<dil>/` eklemektir.
- RTL smoke ve visual testleriyle kapsanır.
