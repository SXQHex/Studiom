# ADR-008: i18n, saat dilimi ve RTL

## Durum

Kabul edildi (Erkin, 2026-11-28). 2026-11-30'da [ADR-030](ADR-030-target-fidelity.md) ile birlikte, 2026-12-01'de Erkin'in Ö5 kararıyla ([proposals](../target/proposals.md)) yeniden yazıldı.

## Bağlam

Arayüz tr ve en ile çıkar. tr metinleri hedeften kelimesi kelimesine alınır. Merkezler farklı saat dilimlerinde olabilir. RTL hazır olmalıdır.

## Karar

- **i18next + react-i18next.** Tipli kaynaklar; bilinmeyen anahtar `tsc`'yi kırar. i18next-cli eksik anahtar denetimi CI kapısıdır. Her modül tembel yüklenen bir ad alanıdır.
- **tr metni hedeftir.** en metni tr'nin çevirisidir.
- Role göre değişen metinler i18next context ile çözülür.
- **Yerel ayar ≠ saat dilimi.** Biçimlendirme `Intl` ve react-aria ile (`I18nProvider`, `@internationalized/date`). Seans saatleri UTC tutulur, `formatSessionTime(utc, center.timeZone)` ile merkezin IANA diliminde gösterilir. Sabit ofset kullanılmaz.
- **Haftanın ilk günü** arayüz dilinden ve tarayıcının bölgesinden gelir (`navigator.languages`, `@internationalized/date`): tr ve en-GB Pazartesi, en-US Pazar. Program haftası ve takvim ızgarası (FullCalendar `firstDay`) bu günden başlar.
- **RTL:** `<html dir lang>` `i18n.dir(lng)`'den gelir; yalnız mantıksal CSS (`ms-/me-/ps-/pe-/start-/end-`), fiziksel sınıflar oxlint ile yasak; yönlü ikonlar aynalanır.

## Sonuçlar

- Yeni dil `locales/<dil>/` eklemektir.
- RTL smoke ve visual testleriyle kapsanır.
