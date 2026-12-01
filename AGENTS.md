# Ajan talimatları

Bu dosya depoda çalışan her ajanın ve kişinin uyduğu kurallardır. Kurallar [ADR-030](docs/decisions/ADR-030-target-fidelity.md) ve [`tasks/plan.md`](tasks/plan.md) ile aynıdır; çelişki görülürse ADR-030 geçerlidir ve çelişki depo sahibine (Erkin) bildirilir.

## 1. Hedef

Hedef, `docs/target/html/` altındaki HTML, CSS ve JavaScript'tir. Hedef nihaidir ve Vite, React, TanStack Router ve TanStack Query ile birebir yazılır. Bir sayfa açıldığında, yan panel ve Erkin'in karara bağladığı sapmalar dışında, hedefin HTML'indeki sayfanın aynısı görünür: yerleşim, sütunlar, düğmeler, metinler, durumlar ve davranış.

## 2. Hedef kuralları

1. **Yan panel istisnadır.** Kabuk, menü ve gezinme düzeni Erkin'in kararıdır ([ADR-001](docs/decisions/ADR-001-shell-and-binding-model.md), [ADR-002](docs/decisions/ADR-002-navigation-rules.md), [ADR-027](docs/decisions/ADR-027-management-shell-phone.md)). Erkin'in karara bağladığı diğer sapmalar [`docs/target/proposals.md`](docs/target/proposals.md) dosyasında ve ilgili ADR'lerdedir. Bunlar dışında sayfa gövdesi hedeftir.
2. **Çatışmada hedef kazanır.** Bir ADR, görev, blok ya da kütüphane hedeften farklı bir şey söylüyorsa hedef uygulanır ve çatışma [`docs/target/proposals.md`](docs/target/proposals.md) dosyasına yazılır.
3. **Sapma yalnız Erkin'in açık kararıyla olur.** Karar tarihiyle ilgili ADR'ye yazılır. Ajanın kendi yargısı, bir becerinin önerisi ya da önceki bir PR sapma gerekçesi değildir.
4. **Eksik ve geliştirme önerileri uygulanmaz.** `docs/target/proposals.md` dosyasındaki öneri listesine yazılır ve Erkin'e sunulur. Erkin kabul ederse görev olur.
5. **Hedefte olmayan sayfa çizilmeden önce Erkin'e sorulur.** Soru, sayfanın ne göstereceğini ve neden gerektiğini söyler. Cevap gelmeden kod yazılmaz.
6. **Hazır bloklar araçtır.** shadcn ve react-aria bileşenleri hedefi birebir üretmek için kullanılır. Bloğun varsayılan yerleşimi, metni ya da alanı hedefin yerine geçmez.
7. **Terim:** Belgelerde `docs/target/html/` için yalnız "hedef" yazılır.

## 3. Bir çizim PR'ının adımları

1. Hedefte sayfanın `data-view` bölümü, `app.js` içindeki işleyicileri, durumları ve diyalogları okunur. Sayfa bir hedef sekmesinin karşılığıysa yalnız o sekmenin içeriği, Ben kabuğundaysa sayfanın taşıdığı hedef işlevleri okunur ([page-map](docs/target/page-map.md)).
2. Öğe listesi çıkarılır: başlık, açıklama, düğmeler, sekmeler, araç çubuğu, sütunlar, hücre biçimleri, satır davranışı, yan paneller, diyaloglar, boş, yükleniyor ve hata durumları, metinler.
3. Sayfa bu listeye göre yazılır. Metinler hedeften kelimesi kelimesine alınır.
4. PR açıklamasında öğe listesi **var/yok tablosu** olarak yer alır ([PR şablonu](.github/pull_request_template.md)). Her satır "Var" olmadan sayfa bitmiş sayılmaz. "Yok" satırı ya düzeltilir ya da Erkin'in kararıyla `proposals.md`'ye bağlanır.
5. Hedef ve uygulama ekran görüntüleri dört profilde yan yana konur.
6. Sayfa kapanış kontrolü yapılır ([ADR-013](docs/decisions/ADR-013-page-closing-check-wcag22.md)).

## 4. Değişmeyen kurallar

- **Platform konsolu bu uygulamada çizilmez;** ayrı `apps/admin` işidir ([ADR-001](docs/decisions/ADR-001-shell-and-binding-model.md)).
- **Backend ile ilgilenilmez.** Çizim tutarlı mock veriyle biter ([ADR-007](docs/decisions/ADR-007-mock-layer.md), [ADR-024](docs/decisions/ADR-024-mock-scope.md)).
- **oxlint, oxfmt, knip ve dependency-cruiser esnetilmez.** Kural kapatılmaz, istisna eklenmez, eşik gevşetilmez. TypeScript tam strict; `any` yok.
- **Testler dört profilde ayrı ayrı hazırlanır:** `desktop-chromium`, `pixel-7`, `desktop-webkit`, `iphone-15` ([ADR-009](docs/decisions/ADR-009-testing-and-quality-gates.md)). Bir profilde geçen test diğerinin yerine sayılmaz.
- **Arayüz:** react-aria üzerinde shadcn, `vega` stili ([ADR-025](docs/decisions/ADR-025-vega-style.md)).
- **Ajanlar PR birleştirmez**, otomatik birleştirmeyi açmaz ve görsel onay vermez ([ADR-020](docs/decisions/ADR-020-merge-is-visual-approval.md)).
- **Dil:** Belgeler ve kullanıcıya yazılan mesajlar Türkçedir. Kod, tanımlayıcılar ve yollar İngilizcedir. İngilizce sözcükler terim olarak kullanılır.
- **Erkin soru sorduğunda** soru cevaplanır; soru iş emri sayılmaz.

## 5. Belge haritası

Hangi bilginin nerede durduğu [`docs/README.md`](docs/README.md) dosyasındadır. Ajan becerilerinin kullanımı [`.agents/skills/README.md`](.agents/skills/README.md) dosyasındadır.
