# Hedef uyum testi

Bu takım, uygulamadaki her sayfanın hedefteki sayfayla aynı olduğunu ölçer ([ADR-030](../decisions/ADR-030-target-fidelity.md)). Hedef her test koşusunda aynı tarayıcıda, aynı profil, tema ve saatle canlı açılır; saklanan bir taban görüntüsü yoktur. Dört profilde ayrı ayrı koşar: `desktop-chromium`, `pixel-7`, `desktop-webkit`, `iphone-15` ([ADR-009](../decisions/ADR-009-testing-and-quality-gates.md)).

Kod `apps/web/e2e/fidelity/` altındadır. Komut: `pnpm e2e:fidelity`.

## Kapsam

Kapsam Erkin'in sapma kararlarından çıkar ([`proposals.md`](proposals.md)):

- **Hedefte karşılığı olan her sayfa** iki kapıyla ölçülür.
- **Sekmeli hedef sayfaları** (`finans`, `merkezler`, `studyo`, `paketler`; S3): test hedefte ilgili sekmeye tıklar ve yalnız sekme içeriğini uygulamadaki sayfayla karşılaştırır. Hedefin sekme çubuğu ölçülmez. Her sekme `fidelityPages` listesinde ayrı bir kayıttır; eşleme [page-map](page-map.md)'teki "Sekme → sayfa" tablosundadır.
- **Ben kabuğu** (S5): sayfa düzeyinde yapı kapısı koşmaz. Hedefteki her işlevin bileşenleri, uygulamada o işlevi taşıyan birleşik sayfadaki karşılıklarıyla bölge bölge piksel kapısında karşılaştırılır.
- **Kapsam dışı:** Platform konsolu (S1), giriş ve kayıt ekranları (S6), hedefte olmayan sayfalar ve Ayarlar (S2). Bu sayfaların kaydı `guard: "none"` kalır.

## İki kapı

1. **Yapı (`structure`).** Hedefin `data-view` bölümü ile uygulamanın sayfa sütunu (`main`) karşılaştırılır:
   - erişilebilirlik ağacındaki rol sayıları (başlık düzeyiyle birlikte, düğme, bağlantı, sekme, tablo, sütun başlığı, satır, alan, liste ve diğerleri),
   - her tablonun sütun sayısı,
   - her bölgenin sayısı ve kutusu (x, y, genişlik, yükseklik; sayfa sütununun sol üst köşesine göre, varsayılan pay 2 px).

   Erkin'in kararıyla rolleri sayılmayan bölüm, sayfa kaydının `unstructured` alanında yazılıdır (şu an yalnız `program` sayfasının takvim ızgarası, S15); kutusu ve pikselleri bölgelerle yine karşılaştırılır. Uygulamanın Erkin'in kararıyla fazladan taşıdığı roller `addedRoles` alanındadır (şu an yalnız `seans` sayfasının `tabpanel` rolü, S20); yapı kapısı bunları hedefin sayılarına ekler.

   Metin içeriği karşılaştırılmaz: uygulama mock veriyle ve birden çok dille çalışır. react-aria tablosunun `grid` rolü hedefin `table` rolüyle aynı sayılır; başka eşitleme yoktur.

2. **Piksel (`pixels`).** Her bölgenin her görünen eşi iki tarafta ayrı ayrı görüntülenir ve karşılaştırılır. Görüntüden önce bütün yazılar saydam yapılır, ikonlar renklerini korur, sayfa gövdesi dışındaki yapışkan ve sabit çubuklar gizlenir; yerleşim değişmez. Varsayılan pay, bölge piksellerinin %1'idir. Başarısız bölgenin hedef, uygulama ve fark görüntüleri raporda yer alır.

Yan panel istisna olduğu için (ADR-030), masaüstünde hedefin yan panel sütunu uygulamanınki kadar geniş çizilir; böylece iki sayfa sütunu aynı genişlikte ölçülür. Telefonda ve yan paneli olmayan kabuklarda bir şey değişmez.

Hedef `Geist` yazı tipini ister ama dosyasını taşımaz; test, uygulamanın kendi Geist kopyasını hedefe aynı adla verir. Hedef dosyalarına dokunulmaz.

## Bölgeler

Ortak bölgeler `pages.ts` içindeki `sharedRegions` listesidir:

| Bölge          | Hedefte                  | Uygulamada                  |
| -------------- | ------------------------ | --------------------------- |
| `page-header`  | `.page-head`             | `[data-slot='page-header']` |
| `tabs`         | `[role='tablist']`       | `[role='tablist']`          |
| `toolbar`      | `.toolbar`               | `[data-slot='toolbar']`     |
| `card`         | `.card`                  | `[data-slot='card']`        |
| `table-header` | `thead`                  | `thead`                     |
| `table-row`    | `tbody > tr:first-child` | `tbody > tr:first-child`    |

Hedefte bu bölgelerden hiçbiri olmayan sayfa (giriş ekranları gibi) kendi `regions` listesini yazar. Hiç bölge bulunamazsa iki kapı da başarısız olur; boş karşılaştırma geçmiş sayılmaz.

## Test fikstürü: hedefin sayıları

Bir tablo hedefte 15 satır, uygulamada 12 satır gösteriyorsa kutular ve pikseller hiçbir zaman eşleşmez. Bu yüzden test, sayfanın mock listelerini hedefin sayısına getirir:

- `pnpm target:counts`, `docs/target/page-map.md` içindeki satır aralıklarını okur ve `apps/web/e2e/fidelity/target-counts.json` dosyasını yazar. Her sayfa için iki sayı kümesi vardır: `arrays` (sayfanın `app.js` satırlarında tanımlanan veri dizilerinin kayıt sayısı, `pnpm target:data` çıktısından) ve `markup` (sayfanın `index.html` satırlarına elle yazılmış satır, kart ve liste öğesi sayısı).
- `pnpm check` bu dosyayı `--check` ile denetler: hedef ya da sayfa haritası değişip dosya yenilenmezse CI kırılır.
- Sayfa kaydındaki `lists` alanı, hangi mock işleminin (`people_list_v1` gibi) hangi sayıyı alacağını söyler: `{ array: "PKS" }`, `{ markup: "rows" }` ya da hedefin betiği diziyi açılışta büyütüyorsa canlı hedefteki görünen eşler, `{ rendered: "tbody > tr" }`.
- Test, uygulamayı açmadan önce sayıları sekmenin `sessionStorage` alanına yazar; mock katmanı (`packages/mocks/src/list-sizes.ts`) yalnız bu durumda listeyi kırpar ya da kayıtları kopyalayarak uzatır. Uygulamanın normal mock verisi değişmez.

## Sayfayı korumaya almak

Her sayfa `pages.ts` içindeki `fidelityPages` listesinde bir kayıttır. `guard` alanı sayfanın ne kadar korunduğunu söyler:

| `guard`     | Ne olur                                      |
| ----------- | -------------------------------------------- |
| `none`      | Testler atlanır; bitmemiş sayfa CI'ı kırmaz. |
| `structure` | Yapı kapısı dört profilde koşar.             |
| `all`       | Yapı ve piksel kapıları dört profilde koşar. |

Bir sayfanın düzeltme işi şu sırayla ilerler:

1. Farkı görmek için sayfa adıyla koşulur: `FIDELITY_PAGES=uyeler pnpm e2e:fidelity --project=desktop-chromium`. Bu, `guard` ne olursa olsun sayfayı çalıştırır. `FIDELITY_PAGES=all` çizilmiş bütün sayfaları çalıştırır.
2. Kayda gerekiyorsa `lists`, `regions` ve uygulama tarafındaki `data-slot` adları eklenir.
3. Sayfa hedefe göre düzeltilir; dört profilde iki kapı da geçince `guard: "all"` yapılır. Bu andan sonra sayfa CI'da korunur.

Pay (`boxTolerance`, `pixelTolerance`) yalnız Erkin'in kararıyla değiştirilir ve karar ilgili ADR'ye yazılır.

## Kalibrasyon

`calibration.fidelity.spec.ts` birkaç hedef sayfasını kendisiyle karşılaştırır. Bu testler her profilde geçmelidir; geçmiyorsa sorun ölçümdedir, sayfada değil.
