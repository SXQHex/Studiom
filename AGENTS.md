# Ajan talimatları

Bu dosya depoda çalışan her ajanın ve kişinin uyduğu kurallardır. Kurallar [ADR-030](docs/decisions/ADR-030-reference-fidelity.md) ve [`tasks/plan.md`](tasks/plan.md) ile aynıdır; çelişki görülürse ADR-030 geçerlidir ve çelişki depo sahibine (Erkin) bildirilir.

## 1. Hedef

Hedef, `docs/reference/html/` altındaki **referansın** frontend'idir. Referans nihaidir ve birebir uygulanır. Bir sayfa açıldığında, yan panel dışında, referansın HTML'indeki sayfanın aynısı görünür: yerleşim, sütunlar, düğmeler, metinler, durumlar ve davranış.

## 2. Referans kuralları

1. **Tek istisna yan paneldir.** Kabuk, menü ve gezinme düzeni Erkin'in kararıdır ([ADR-001](docs/decisions/ADR-001-shell-and-binding-model.md), [ADR-002](docs/decisions/ADR-002-navigation-rules.md), [ADR-027](docs/decisions/ADR-027-management-shell-phone.md)). Sayfa gövdesi referanstır.
2. **Çatışmada referans kazanır.** Bir ADR, görev, blok ya da kütüphane referanstan farklı bir şey söylüyorsa referans uygulanır ve çatışma [`docs/reference/proposals.md`](docs/reference/proposals.md) dosyasına yazılır.
3. **Sapma yalnız Erkin'in açık kararıyla olur.** Karar tarihiyle ilgili ADR'ye yazılır. Ajanın kendi yargısı, bir becerinin önerisi ya da önceki bir PR sapma gerekçesi değildir.
4. **Eksik ve geliştirme önerileri uygulanmaz.** `docs/reference/proposals.md` dosyasındaki öneri listesine yazılır ve Erkin'e sunulur. Erkin kabul ederse görev olur.
5. **Referansta olmayan sayfa çizilmeden önce Erkin'e sorulur.** Soru, sayfanın ne göstereceğini ve neden gerektiğini söyler. Cevap gelmeden kod yazılmaz.
6. **Hazır bloklar araçtır.** shadcn ve react-aria bileşenleri referansı birebir üretmek için kullanılır. Bloğun varsayılan yerleşimi, metni ya da alanı referansın yerine geçmez.
7. **Terim:** Belgelerde `docs/reference/html/` için yalnız "referans" yazılır.

## 3. Bir çizim PR'ının adımları

1. Referansta sayfanın `data-view` bölümü, `app.js` içindeki işleyicileri, durumları ve diyalogları okunur.
2. Öğe listesi çıkarılır: başlık, açıklama, düğmeler, sekmeler, araç çubuğu, sütunlar, hücre biçimleri, satır davranışı, yan paneller, diyaloglar, boş, yükleniyor ve hata durumları, metinler.
3. Sayfa bu listeye göre yazılır. Metinler referanstan kelimesi kelimesine alınır.
4. PR açıklamasında öğe listesi **var/yok tablosu** olarak yer alır ([PR şablonu](.github/pull_request_template.md)). Her satır "Var" olmadan sayfa bitmiş sayılmaz. "Yok" satırı ya düzeltilir ya da Erkin'in kararıyla `proposals.md`'ye bağlanır.
5. Referans ve uygulama ekran görüntüleri dört profilde yan yana konur.
6. Sayfa kapanış kontrolü yapılır ([ADR-013](docs/decisions/ADR-013-page-closing-check-wcag22.md)).

## 4. Değişmeyen kurallar

- **Backend ile ilgilenilmez.** Çizim tutarlı mock veriyle biter ([ADR-007](docs/decisions/ADR-007-mock-layer.md), [ADR-024](docs/decisions/ADR-024-mock-scope.md)).
- **oxlint, oxfmt, knip ve dependency-cruiser esnetilmez.** Kural kapatılmaz, istisna eklenmez, eşik gevşetilmez. TypeScript tam strict; `any` yok.
- **Testler dört profilde ayrı ayrı hazırlanır:** `desktop-chromium`, `pixel-7`, `desktop-webkit`, `iphone-15` ([ADR-009](docs/decisions/ADR-009-testing-and-quality-gates.md)). Bir profilde geçen test diğerinin yerine sayılmaz.
- **Arayüz:** react-aria üzerinde shadcn, `vega` stili ([ADR-025](docs/decisions/ADR-025-vega-style.md)).
- **Ajanlar PR birleştirmez**, otomatik birleştirmeyi açmaz ve görsel onay vermez ([ADR-020](docs/decisions/ADR-020-merge-is-visual-approval.md)).
- **Dil:** Belgeler ve kullanıcıya yazılan mesajlar Türkçedir. Kod, tanımlayıcılar ve yollar İngilizcedir. İngilizce sözcükler terim olarak kullanılır.
- **Erkin soru sorduğunda** soru cevaplanır; soru iş emri sayılmaz.

## 5. Belge haritası

Hangi bilginin nerede durduğu [`docs/README.md`](docs/README.md) dosyasındadır. Ajan becerilerinin kullanımı [`.agents/skills/README.md`](.agents/skills/README.md) dosyasındadır.
