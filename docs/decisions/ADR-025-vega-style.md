# ADR-025: Bileşen stili

## Durum

Kabul edildi (Erkin, 2026-11-29). 2026-11-30'da [ADR-030](ADR-030-target-fidelity.md) ile birlikte yeniden yazıldı.

## Bağlam

Hedef hazır bir stille yazılmamıştır; ölçüleri shadcn `vega` stiliyle örtüşür: 36 px yükseklik, 8 px köşe, kenarlıklı ve saydam giriş alanı.

## Karar

- **Bileşen stili `vega`'dır.** `components.json` dosyalarında `aria-vega` yazar; yeni bileşen ve bloklar bu stille eklenir.
- **Görünüm hedeftir.** Yazı tipi, renk değişkenleri, `--radius`, boşluk, ölçü ve durum renkleri hedefin `tokens.css` ve `app.css` dosyalarındakiyle aynıdır. `vega` varsayılanı hedeften farklıysa hedef uygulanır.
- **Bütün bileşenler react-aria üzerinde shadcn'dir; tek istisna FullCalendar'dır.** Base UI, Radix ve başka hiçbir bileşen kütüphanesi kullanılmaz. Tarayıcının yerli kutuları (`input type="date"`, `time`, `number`, `search`, `select`, `details`, shadcn `native-select`) da kullanılmaz; yerine `DatePicker`, `TimeField`, `NumberField`, `SearchField`, `Select` ve `Accordion` gelir. Tarih, saat ve sayı biçimi böylece uygulamanın dilini izler. shadcn react-aria kaydında olmayan bileşen, gerektiğinde `packages/ui` içinde shadcn react-aria bileşenlerinden üretilir (2026-12-02).
- **Kural izin listesiyle denetlenir, yasak adlarla değil.** `pnpm controls` (`scripts/ui-boundary.ts`) şunları denetler. `apps/web` yalnız davranışı olmayan HTML öğelerini çizer (metin, liste, bölüm, resim); form, alan, düğme, bağlantı, etiket, `fieldset` ve `output` `@workspace/ui`'den gelir. `apps/web` yalnız listedeki modülleri içe aktarır; `react-aria-components` listede değildir. `packages/ui` bileşenlerini yalnız `react-aria-components` ve listedeki stil yardımcıları üzerine kurar. İki paketin `package.json` bağımlılıkları da bu listelerin dışına çıkamaz (2026-12-02).
- Hedefin HTML ve JavaScript'i kopyalanmaz; sayfa shadcn bileşenleriyle yeniden yazılır ([ADR-030](ADR-030-target-fidelity.md)).

## Sonuçlar

- Stil değişikliği bütün görsel tabanları yeniler.
