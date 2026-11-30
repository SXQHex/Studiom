# Plan: Studiom frontend

## Hedef

`docs/reference/html/` altındaki referansın frontend'ini Vite, React, TanStack Router ve TanStack Query ile birebir yazmak. Bir sayfa açıldığında, yan panel dışında, referanstaki sayfanın aynısı görünür ([ADR-030](../docs/decisions/ADR-030-reference-fidelity.md)). Çizim tutarlı mock veriyle tamamen bitmeden backend işine geçilmez.

## Kurallar

- Referans nihaidir; çatışmada referans kazanır.
- Tek istisna yan paneldir ([ADR-001](../docs/decisions/ADR-001-shell-and-binding-model.md), [ADR-002](../docs/decisions/ADR-002-navigation-rules.md), [ADR-027](../docs/decisions/ADR-027-management-shell-phone.md)).
- Sapma yalnız Erkin'in açık kararıyla olur. Karar bekleyenler [`proposals.md`](../docs/reference/proposals.md) dosyasındadır.
- Eksik ve geliştirme önerileri ayrı listede Erkin'e sunulur, uygulanmaz.
- Referansta olmayan sayfa çizilmeden önce Erkin'e sorulur.
- shadcn ve react-aria bileşenleri referansı üretmenin aracıdır.
- oxlint, oxfmt, knip ve dependency-cruiser esnetilmez. TypeScript tam strict.
- Testler `desktop-chromium`, `pixel-7`, `desktop-webkit` ve `iphone-15` profillerinde ayrı ayrı hazırlanır.

## Kapsam

- **İçinde:** referanstaki her sayfa, her sekme, diyalog, yan panel ve durum; kabuklar ve menüler; tr ve en; koyu, açık ve yüksek kontrast temalar; RTL hazırlığı; mock veri ve tıklanabilir akışlar.
- **Dışında:** backend, gerçek API ve kimlik doğrulama, online ödeme, açık sayfa SEO ve SSR, tr ve en dışındaki diller.

## "Bitti" tanımı

Bir sayfa şu koşulların hepsi sağlanınca biter:

1. Referansın öğe listesindeki her satır "Var"dır (PR'daki var/yok tablosu).
2. Metinler referansla kelimesi kelimesine aynıdır.
3. Boş, yükleniyor, hata ve gerektiğinde yetkisiz durumları referanstaki gibidir.
4. Dört profilde ekran görüntüsü referansla yan yana incelenmiştir.
5. e2e, visual ve a11y dört profilde ayrı ayrı geçer ([ADR-009](../docs/decisions/ADR-009-testing-and-quality-gates.md)).
6. Sayfa kapanış kontrolü ve WCAG 2.2 AA ([ADR-013](../docs/decisions/ADR-013-page-closing-check-wcag22.md)).
7. `pnpm check` kural esnetmeden temizdir.
8. Erkin PR'ı birleştirmiştir.

Proje, [`page-map.md`](../docs/reference/page-map.md) tablosundaki her sayfa bitince ve [`proposals.md`](../docs/reference/proposals.md) dosyasında kararsız satır kalmayınca biter.

## Fazlar

Görevler ve kabul ölçütleri [`tasks/todo.md`](todo.md) içindedir.

| Faz                           | Hedef                                                                                  |
| ----------------------------- | -------------------------------------------------------------------------------------- |
| 1. Temel                      | Depo, araçlar, CI, tokenlar, i18n, mock, bağlar, kabuklar. Tamamlandı.                 |
| 2. Sapma kararları            | `proposals.md` satırları Erkin'e sunulur ve karara bağlanır.                           |
| 3. Mevcut sayfaların denetimi | Çizilmiş her referans sayfası var/yok tablosuyla denetlenir ve referansa getirilir.    |
| 4. Çizilmemiş sayfalar        | Referansta olup uygulamada olmayan sayfalar çizilir.                                   |
| 5. Akışlar ve tam matris      | Uçtan uca akışlar, dört profilde tam e2e, visual ve a11y; elle Safari ve iOS kontrolü. |

Faz 2 kararları Faz 3 ve 4'ü yönlendirir; karar beklenen bir sayfada referans uygulanır ve sayfa kararla çelişen kısımda bekletilir.

## Riskler

| Risk                                                       | Önlem                                                                           |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Hazır bloğun varsayılanları referansın yerine geçer        | Var/yok tablosu her PR'da; bloğun metni ve yerleşimi referansla değiştirilir.   |
| Takvimde FullCalendar ile referans davranışı arasında fark | Farklar `proposals.md` S9 satırında; çözüm Erkin'in kararıyla.                  |
| WebKit görsel yanlış alarmları                             | Tabanlar yalnız CI Docker'ında üretilir; yazı tipleri kendi sunucumuzdan gelir. |
| Referansta olmayan sayfaların soru sorulmadan çizilmesi    | `AGENTS.md` kuralı; PR şablonundaki "Referansta olmayan şeyler" bölümü.         |

## Açık sorular

[`proposals.md`](../docs/reference/proposals.md) dosyasındaki karar bekleyen sapmalar.
