# Studiom frontend: görev listesi

Bu dosya sadece etkin işleri taşır. Biten fazlar tek satıra iner (bkz. [`docs/README.md`](../docs/README.md), kural 5).

**Standart doğrulama.** Aksi yazılmadıkça her görev için geçerlidir:

- `pnpm check`: oxlint (RTL sınıf kuralı dahil) + oxfmt --check + knip + dependency-cruiser + `tsc --noEmit` + i18next-cli
- `pnpm test`: Vitest birim testleri
- `pnpm build`
- dokunulan modüller için `pnpm e2e --project=desktop-chromium --project=iphone-15`

**Boyut:** S = 1–2 dosya · M = 3–5 dosya. Daha büyük görevler bölünür.

---

## Faz 1: Temel

**Temel kurulum yenilendi (2026-11-28, [ADR-018](../docs/decisions/ADR-018-tech-stack.md) sırası).** T01–T05 aşağıdaki ölçütlerle yeni iskelet üzerinde yeniden sağlandı. Kullanılmayan bağımlılık knip'i kırdığı için paketler ilk kullanıldıkları görevde resmî komutla eklenir. Vitest, `@msw/data`, Faker ve Geist eklendi; TanStack Form (seans formu, T19; [ADR-022](../docs/decisions/ADR-022-self-sign-up.md)) ve FullCalendar (ilk takvim görevi) bekliyor.

### T01: Monorepo iskeleti; referans çizimin `docs/reference` klasörüne taşınması

- [x] pnpm workspaces + Turborepo; `apps/web`. `packages/contracts`, `packages/ui` ve `packages/mocks` boş yer tutucu bırakılmaz, ilk kullanıldıkları görevde açılır (T10, T06, T08). `.nvmrc` ve kök komutları: `dev`, `build`, `check`, `e2e` (T05'te eklendi).
- [x] Referans çizim `docs/reference/prototype-v2/` altına taşınır, lint, format ve knip dışında tutulur.
- [x] `pnpm build` boş bir Vite + React uygulaması üretir. Cloudflare yapılandırması `apps/web/wrangler.jsonc` dosyasındadır.

**Bağımlılık:** yok · **Boyut:** M

### T02: Strict TypeScript; lint ve format kapıları

- [x] Temel `tsconfig` tam strict olur: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`. oxlint `any`, `as any` ve örtülü any'yi yasaklar.
- [x] oxlint ve oxfmt en az FtkSaaS sıkılığında olur. knip'te sadece üretilen dosyalar için istisna tanımlanır.
- [x] `pnpm check`, bilerek eklenen bir `any` ile kırılır ve kaldırılınca geçer.

**Bağımlılık:** T01 · **Boyut:** M

### T03: dependency-cruiser katman kuralları

- [x] Kurallar uygulanır ([ADR-026](../docs/decisions/ADR-026-frontend-folder-structure.md) ile yeni yapıya uyarlandı): feature'ın `components` klasörü dışarıya kapalı, `pages` yalnız router'dan, `lib` ve feature'lar `app`'e bağlanmaz, döngü yok, packages ↛ apps, paketler arası yön (`mocks` → `contracts`, `contracts` bağımsız, `ui` ↛ `contracts`).
- [x] Örnek bir ihlal `pnpm check`'i kırar. Kabuk ve modül kuralları örnek dosyalarla doğrulandı. Paket kuralları, paketler açıldığında (T06, T08, T10) aynı yöntemle doğrulanır.

**Bağımlılık:** T01 · **Boyut:** S

### T04: CI hattı

- [x] GitHub Actions: kurulum → `check` → `build` → PR'da e2e (Desktop Chromium + iPhone 15). `main` ve gece çalışmalarında Playwright Docker imajıyla 4 profil + visual.
- [x] Boyut bütçesi denetimi: ilk JS ≤ 150 KB gzip.

**Bağımlılık:** T02, T03 · **Boyut:** M

### T05: Playwright altyapısı

- [x] Dört proje: `desktop-chromium`, `pixel-7`, `desktop-webkit`, `iphone-15`. Varsayılan renk şeması koyu. iPhone 15 farklı bir `timezoneId` ile koşar.
- [x] Ayrı `e2e`, `e2e-smoke`, `visual` ve `a11y` yapılandırmaları. visual saati dondurur ve sadece mock ile koşar. a11y `@axe-core/playwright` kullanır.
- [x] Her takımda bir yer tutucu test yeşil.

**Bağımlılık:** T01 · **Boyut:** M

### T06: `packages/ui` temeli, tokenlar ve keşif çalışması

- [x] Referans çizimin renkleri `packages/ui/src/styles/globals.css` dosyasındadır: açık, koyu, yüksek kontrast, `--success` ve `--now`. Açık temada `--destructive`, 4,5:1 için koyulaştırıldı. Yazı tipi Geist'tir.
- [x] İlkel bileşenler `shadcn add` ile eklendi: Button, Badge, Card, Input, Textarea, InputGroup, Select, Toggle, ToggleGroup, Dialog, Sheet, Table, Sonner, Tooltip, Empty. Uygulamada `toast` kullanan ilk görev `sonner` paketini `apps/web`'e ekler.
- [x] Takvim ön denemesi (2026-11-28): `@fullcalendar` shadcn kaydı React Aria tabanıyla uyumsuz (`onClick`, `disabled`, farklı `Tabs` API'si, `as any`). ADR-018 gereği FullCalendar'ın kendi teması kullanılır. Salon sütunu sonuçları T19'dadır. Tailwind'de yalnız mantıksal yardımcılar kuralını T09'daki denetim zorlar.

**Bağımlılık:** T02 · **Boyut:** M (gerekirse bölünür)

### T07: Durum bileşenleri

- [x] `StateView` (boş, hata, yetkisiz, plan dışı, bulunamadı) ve `LoadingState` (400 ms altında görünmez) `packages/ui` içindedir. Yönlendiricinin hata, bekleme ve bulunamadı ekranları bunları kullanır.
- [x] Yetkisiz ve plan dışı metinleri T12 ile eklendi.

**Bağımlılık:** T06, T09 · **Boyut:** S

### T08: Mock çekirdeği

- [x] MSW çalışanı kuruludur (`packages/mocks`). `@msw/data` eklenir ve doğrulanır. `packages/contracts` şemalarını kabul eden genel ve tipli bir depo kurulur (varlık şemaları T10'da eklenir): seed'li faker, "şimdi"ye göre seed, yenilemede sıfırlama.
- [x] Geliştirmede ve Playwright'ta MSW çalışanı. `?scenario=empty|error|slow|forbidden` ara katmanı.

**Bağımlılık:** T01 · **Boyut:** M

### T09: i18n temeli

- [x] i18next + react-i18next, tr ve en. Tipli kaynaklar; bilinmeyen anahtar `tsc`'yi kırar. i18next-cli ile anahtar çıkarma ve eksik anahtar kapısı.
- [x] Tembel ad alanları (`i18next-resources-to-backend`).
- [x] `dir` ve `lang` i18n'den gelir. react-aria `I18nProvider` kurulur. `formatSessionTime(utc, tz)` yardımcısı ve birim testleri yazılır (İstanbul ve Berlin yaz saati geçişi).
- [x] RTL sınıf denetimi: `ml-/mr-/left-/right-` yasak. Betik yerine oxlint'te `better-tailwindcss/enforce-logical-properties` (yalnız satır ekseni). Fiziksel kalması gereken yön mantıksal sınıf ve `rtl:` karşılığıyla yazılır (örnek: `sheet.tsx`).

**Bağımlılık:** T01 · **Boyut:** M

### T10: Domain tabanı ve seed veri kümesi

- [x] `packages/contracts` içinde Zod şemaları ve uç nokta tanımları: organization, center, room, discipline, person, binding, session, booking, package-template, package, payment, debt; plan özellik adları ve limit anahtarları. `features/*/api` bunları içe aktarır, şema tanımlamaz.
- [x] ADR-007'ye göre seed: Starter 97/100, Pro 150/250, Business 3 merkezde (biri Berlin) 300/1.250. Dört bağlı kişi ve adaylar dahil.
- [x] Ekranlar arası tutarlılık testi: varlıklar arasında sayılar birbirini tutar.

**Bağımlılık:** T08 · **Boyut:** M (gerekirse varlık gruplarına bölünür)

### T11: Bağlar ve yetenek kaydı

- [x] `features/bindings`: mevcut kişi, bağları, son kullanılan bağ. `features/capabilities`: MSW'den plan verisi, özellik adları, limit anahtarları. Yardımcılar: `can(feature)`, `limit(key)`, `visibleModules(binding)`.
- [x] Starter, Pro ve Business görünürlüğü için birim testleri.

**Bağımlılık:** T10 · **Boyut:** M

### T12: Uygulama kabuk çerçevesi

- [x] TanStack Router dosya rotaları: `platform`, `management`, `me`, `public`, `auth`. Kabuk başına tembel yükleme, niyetle ön yükleme. Çizilmemiş sayfalar tek bir dinamik rotadır; sayfa çizilince kendi rota dosyası onun önüne geçer.
- [x] Yerleşim: masaüstünde ikon şeridi ve modül paneli (`shadcn add sidebar`), mobilde alt çubuk ve üstte sayfa listesi; Yönetim'de telefonda gizli kenar çubuğu ([ADR-027](../docs/decisions/ADR-027-management-shell-phone.md)). Daraltılabilir. Tema (yüksek kontrast dahil) ve bildirim zili. Adresi açılmayan sayfa yetkisiz, plan dışı ya da bulunamadı gösterir.

**Bağımlılık:** T06, T09, T11 · **Boyut:** M

### T13: Çalışma alanı seçici

- [x] Seçici yalnız kabuk adlarını listeler: Platform · Yönetim · Ben (bağlardan). Organizasyonlar ve merkezler panel başlığındaki menüdedir ([ADR-027](../docs/decisions/ADR-027-management-shell-phone.md): Yönetim'de telefonda da kenar çubuğu). Tek bağı olan kişiye gizlenir. Son bağ hatırlanır. Platform seçilince yeniden doğrulama ekranından geçilir.
- [x] Üst bant ve panel başlığı referans çizime göre `sidebar-07` ve `sidebar-16` bloklarından; "sayfaya git" araması (Ctrl K).

**Bağımlılık:** T12 · **Boyut:** S

### T14: Giriş yüzeyi

- [x] Giriş (e-posta + parola, "Google ile devam et", mock "Örnek kullanıcılar"), kayıt ve e-posta doğrulama ([ADR-022](../docs/decisions/ADR-022-self-sign-up.md); açık sorular orada). Ekranlar `login-02` / `signup-02` bloklarını izler.
- [x] Parolamı unuttum ve yeni parola, MFA, yeniden doğrulama, davet, süresi dolmuş davet, erişim yok, hesap silindi. Metinler referans çizimden alınır.
- [x] e2e: her örnek kullanıcı giriş yapar ve doğru kabuğa düşer.
- [x] Davet kabulü ([ADR-028](../docs/decisions/ADR-028-invitation-acceptance.md)): ekran davetin içeriğini göstermez; oturumsuz **Giriş yap** / **Hesap oluştur**, oturumlu **Daveti kabul et**; hesabı olan da olmayan da giriş ve kayıttan davete döner. Mock: `ornek-davet` (hesabı yok), `hesapli-davet`, `suresi-dolmus-davet`.

**Bağımlılık:** T13 · **Boyut:** M

### Kontrol noktası: Faz 1

- [ ] CI'da tüm kapılar yeşil. Dört profil giriş e2e'sini koşar.
- [ ] Faz 2'ye geçmeden önce insan incelemesi: kabuk çerçevesi, seçici ve tokenlar koyu ve açık temada.

---

## Faz 2: Günlük çekirdek (Yönetim › Merkez + Ben)

**T15–T17 ve T24 için veri (2026-11-28, [ADR-024](../docs/decisions/ADR-024-mock-scope.md)).** Sorgular, örnek veri ve ekranların sonuç ya da red gösterdiği mock işlemler hazırdır. Yetki, kayıt ve para hesabı backend'e bırakılmıştır. Görünümler açıktır. Seans oluşturma işlemi T19'da, bekleme listesinden yer teklifi T21'de.

### T15: `features/sessions`: görünümler ve sorgular

- [x] Seans sorguları: merkeze, kişiye ve eğitmene göre.
- [x] Görünümler: `SessionCard`, `SessionList` ve role göre eylem yuvaları olan seans detayı. Detay sayfası katılımcı bölümlerini rotadan yuva olarak alır; özellik başka özelliğin sayfasını içe aktarmaz (dependency-cruiser).
- [x] Düzenleme kapsamlı tekrar modeli: yalnız bu / bu ve sonrakiler / tümü.

**Bağımlılık:** T10 · **Boyut:** M

### T16: `features/bookings`: rezervasyon, iptal ve yoklama

- [x] Rezervasyon, iptal, bekleme listesine girme (yetenekle açılır), "Kura katıl", yer seçimi, rol dengesi.
- [x] "X aldı" kaydını tutan yoklama bileşeni. Seans bittikten sonra her işaret düzeltmedir ve gerekçe ister.

**Bağımlılık:** T15 · **Boyut:** M

### T17: `features/people`: liste, profil ve arama

- [x] Arama öncelikli ve sayfalı `PersonTable`. `readOnly` kipi olan `PersonProfile`. Davet durumu.

**Bağımlılık:** T10 · **Boyut:** M

### T18: Merkez › Bugün

- [x] Pano: şimdi çizgili zaman akışı, sıradaki seans paneli, bekleyen işler listesi (yoklama, talepler, bekleme listeleri, gelen kutusu). Dört durum.

**Bağımlılık:** T12, T15 · **Boyut:** M

### T19: Merkez › Program › Takvim

- [x] Hafta ve gün takvimi; salon ve eğitmen filtreleri. Sürükleme ve boyutlandırma; klavyeyle taşıma yerine seans düzenleme formu (ADR-018). Taslak ve kaydet çubuğu. Aynı salonda çakışan taslak kaydedilmez. Telefon gün görünümüyle açılır. FullCalendar 7 monarch teması, değişkenleri `src/app/calendar.css` içinde tokenlara bağlı. Gün görünümünde salon başına yan yana sütun yerine salon filtresi kullanıldı (çizimdeki gibi); salonlar arası sürükleme ileride.
- [x] Koşullu seçenekleri olan seans oluşturma ve düzenleme formu (TanStack Form + Zod). Mock `sessions_create_v1`: haftalık seri, salon/eğitmen çakışması, geçmiş tarih reddi.
- Ön deneme bulguları (2026-11-28, Mac, salon başına 8 seans):
  - İlk çizim 3 / 6 / 10 salonda Chromium'da 123 / 146 / 158 ms, 4 kat yavaş işlemcide 393 / 469 / 545 ms, WebKit'te 189 / 179 / 203 ms. Gün değişimi 105 ms altında.
  - Salonlar arası sürükleme Chromium ve WebKit'te çalıştı. Fazla saat ekseni `slotHeaderInnerClass: "invisible !w-0 !min-w-0 !px-0 overflow-hidden"` ile gizlenir. Koyu tema `colorScheme` seçeneğiyle verilir; tema değişkenleri tokenlara bağlanmalıdır.
  - Sütunlar ekrana sığmayınca sürükleme yatayda kendiliğinden kaymıyor. Görünen salonlar çiplerle sınırlanır.
  - Ek paket yükü yaklaşık 83 KB JS + 4 KB CSS (sayfa parçası, gzip).

**Bağımlılık:** T06 keşfi, T15 · **Boyut:** M (gerekirse form T19b olarak ayrılır)

### T20: Merkez › Program › Seans detayı

- [x] Katılımcılar, yoklama, bekleme listesi, kapasite, gerekçeli iptal.

**Bağımlılık:** T16, T19 · **Boyut:** M

### T21: Merkez › Program › Özel seans talepleri ve Bekleme listeleri

- [x] Talep listesi: kabul et, öner, reddet. Mock `private_requests_*` ve `packages/contracts/src/desk.ts`.
- [x] Bekleme listesi sayfası (Pro ve üzeri) ve süreli yer teklifi. Teklif seans başlangıcını geçmez.

**Bağımlılık:** T16 · **Boyut:** M

### T22: Merkez › Kişiler › Üyeler ve üye profili

- [x] Davet eylemleri ve filtresi olan üye listesi.
- [x] Profil: haklar, rezervasyon ve yoklama geçmişi, borç, belgeler. Belgeler mock'ta sabit üç metin; gerçek sürümler T32'de.

**Bağımlılık:** T17 · **Boyut:** M

### T23: Merkez › Kişiler › Gelen kutusu

- [x] İleti listesi, detay ve arşiv. Referans çizimdeki boş durumlar kullanılır. Açılan ileti okundu sayılır; yanıt e-posta istemcisinde açılır.

**Bağımlılık:** T12 · **Boyut:** S

### T24: `features/packages` ve `features/finance`

- [x] Paket sorguları ve işlemleri: liste, merkez fiyatları, satış (yenileme dahil), dondurma ve çözme.
- [x] Finans sorguları ve işlemleri: ödemeler, borçlar, istisna listesi, tahsilat (kısmi ödeme dahil).

Mock kapsamı [ADR-024](../docs/decisions/ADR-024-mock-scope.md)'tedir. İade, paket değişikliği, borç düzeltme ve istisna kaydı yazımı ([ADR-023](../docs/decisions/ADR-023-sales-rules.md)) backend'e bırakılmıştır.

**Bağımlılık:** T10 · **Boyut:** M

### T25: Merkez › Satış › Paket fiyatları

- [ ] Bu merkezde kullanılabilen organizasyon şablonları listelenir. Satış fiyatı girilir. %15'ten fazla sapmada "istisna olarak kaydedilecek" uyarısı gösterilir.

**Bağımlılık:** T24 · **Boyut:** S

### T26: Merkez › Satış › Satışlar ve tahsilat, Borçlar

- [ ] Satış akışı (referans çizimdeki yan panellerden).
- [ ] Nakit, kart ve havale ile tahsilat. Kısmi ödeme. Gerekçeli iade.
- [ ] Düzeltme işlemli borç listesi.

**Bağımlılık:** T24 · **Boyut:** M

### T27: Ben › Ana sayfa

- [ ] Role göre hitap: i18next context ve günün saati.
- [ ] Sıradaki seans kartı.
- [ ] Bekleyenler: bitecek haklar, borç, belgeler, davetler. Eğitmen için ayrıca yoklama ve talepler.
- [ ] Organizasyona göre gruplu "Bu hafta" şeridi.

**Bağımlılık:** T15, T16, T24 · **Boyut:** M

### T28: Ben › Program

- [ ] Organizasyonlar arası Benimkiler / Verdiklerim / Tümü filtreleri. Organizasyon etiketleri ve filtre çipleri.
- [ ] Rezervasyon sadece o organizasyonun haklarıyla yapılır. Özel seans talebi.
- [ ] Eğitmen seans detayı: yoklama ve not. Asistanda kısıtlı.

**Bağımlılık:** T16 · **Boyut:** M

### T29: Ben › Cüzdan ve Ben › Hesabım

- [ ] Organizasyona göre gruplu cüzdan: paketler, telafi, dondurma talebi, borçlar, ödemeler ve eğitmen hakediş bölümü.
- [ ] Hesap: profil, uygunluk (eğitmen), bildirimler, Üyeliklerim (belgeler, onaylar, ayrılma).

**Bağımlılık:** T24 · **Boyut:** M

### Kontrol noktası: Faz 2

- [ ] Dört profilde akış e2e'leri:
  - Üye rezervasyon yapar → eğitmen yoklama alır → üye hakkının düştüğünü görür.
  - Satış → tahsilat → borç kapanır.
- [ ] Faz 2 sayfalarının görsel tabanları alınır. a11y koyu ve açık temada temiz.
- [ ] İnsan incelemesi.

---

## Faz 3: Yönetim (Yönetim › Organizasyon, ekip, açık sayfa, adaylar)

### T30: Org › Tanımlar › Disiplinler, Çalışma takvimi, Şablonlar ve hatırlatmalar

- [x] Ekleme, düzenleme ve silme sayfaları. Disiplin, seans seçeneklerinin varsayılanlarını belirler (örneğin reformer → yer seçimi açık).

**Bağımlılık:** T12 · **Boyut:** M

### T31: Org › Tanımlar › Paketler (şablonlar)

- [x] Şablon formu: ADR-004'teki alanlar, telafi N, merkezler, önerilen fiyat, kur paketi türü.
- [x] Sürümleme notu: değişiklikler sadece yeni satışlara uygulanır. Her kayıt yeni sürüm yazar; satılmış haklar aldıkları sürümü okur.

**Bağımlılık:** T24 · **Boyut:** M

### T32: Org › Tanımlar › Belgeler ve Politikalar

- [x] Belge sürümleri ve yayımlama. Politikalar ve varsayılanlar. Güvenlik kuralları burada değil, T37'de.

**Bağımlılık:** T12 · **Boyut:** M

### T33: Org › Gözetim › İstisnalar

- [x] Filtreli istisna akışı: tür, merkez, kişi, tarih. Her kayıtta kim, ne ve neden görünür.

**Bağımlılık:** T24 · **Boyut:** S

### T34: Org › Gözetim › Kişiler, Takvim, Rezervasyonlar, Finans (salt okunur)

- [x] Ortak görünümler `readOnly` kipinde ve tek merkez filtresiyle açılır, "Tüm merkezler" yok.
- [x] Bir kişiyi açmak erişim kaydına yazılır. Yazımı backend yapar (ADR-024); ekran bunu söyler, erişim kaydı tohum veriden okunur.

**Bağımlılık:** T17, T15, T24 · **Boyut:** M

### T35: Org › Gözetim › Raporlar ve Denetim; Merkez › Merkez › Raporlar ve Denetim

- [x] Plana göre kademeli raporlar: temel, gelişmiş, birleşik.
- [x] Erişim kaydı ve kullanılan bağ dahil denetim kaydı.

**Bağımlılık:** T11 · **Boyut:** M

### T36: Org › Organizasyon › Genel bakış, Profil ve marka, Merkezler

- [x] "Kurulumu tamamla" düğmesi olan genel bakış ve kurulum sihirbazı modalı.
- [x] Marka ve açık sayfa ayarları.
- [x] Arşivliler dahil merkez listesi. Kota içinde yeni merkez açma ve limit diyaloğu.

**Bağımlılık:** T11 · **Boyut:** M

### T37: Org › Organizasyon › Güvenlik, Abonelik ve faturalar, Sahiplik ve kapatma

- [x] Güvenlik (sadece sahip): MFA zorunluluğu, oturum süresi, izinli giriş yöntemleri (e-posta + parola, Google).
- [x] Abonelik: kullanım ve limitler (org. yöneticisine salt okunur), "yükseltince neler açılır", faturalar.
- [x] Sahiplik devrini başlatma. Önizlemeli organizasyon kapatma.

**Bağımlılık:** T11 · **Boyut:** M

### T38: Org › Organizasyon › Ekip ve atama talepleri

- [x] Org. yöneticileri ve merkez yöneticileri. Önizleme ve devirle atama ve kaldırma.
- [x] Org. yöneticisinin kendini ataması sahibe giden bir talebe dönüşür.

**Bağımlılık:** T11 · **Boyut:** M

### T39: Merkez › Merkez › Ekip, Salonlar, Kapanışlar, Ayarlar

- [ ] Ekip: modül anahtarları ve hazır kalıplarla eğitmen, asistan ve personel.
- [ ] Salonlar: yer seçimi için alet tanımlı.
- [ ] Kapanışlar.
- [ ] Ayarlar: IANA saat dilimi dahil.

**Bağımlılık:** T11 · **Boyut:** M

### T40: Merkez › Kişiler › Adaylar, Başvurular ve kişi birleştirme

- [ ] Organizasyondan yönlendirilen başvurular.
- [ ] Adaylar:
  - Starter'da temel takip: elle aday, not, takip tarihi.
  - Pro ve üzerinde: deneme teklifi → deneme hakkı + ayrılmış yer + davet → gerekçeli dönüştü veya kaybedildi.
- [ ] Kişi birleştirme akışı.

**Bağımlılık:** T17, T16 · **Boyut:** M

### T41: Org › Başvurular (yönlendirme)

- [x] Başvuruyu görme, merkeze yönlendirme, kapatma. Seans seçildiyse otomatik yönlendirme.

Menü yeri [ADR-029](../docs/decisions/ADR-029-organization-applications.md). Başvurunun açık sayfadan gelişi T42, merkezdeki karşılığı T40 ile gelir; şimdilik mock tohumu taşır.

**Bağımlılık:** T40 · **Boyut:** S

### T42: Açık yüzey

- [ ] `/s/$slug` sayfasında şunlar bulunur:
  - program
  - paketler (merkez bazında satış fiyatlarıyla)
  - hakkında
  - merkez filtresi
  - onay alanlı "Deneme seansı iste" / "Bilgi al" formu ve başarı durumu
  - yayında değil durumu
  - "Giriş yap" bağlantısı

  Rezervasyon düğmesi yoktur.

- [ ] e2e: ziyaretçi başvurur → organizasyon yönlendirir → merkez deneme teklif eder → davet kabul edilir → seans Ben kabuğunda görünür.

**Bağımlılık:** T41 · **Boyut:** M

### Kontrol noktası: Faz 3

- [ ] Aday akışı e2e'si dört profilde geçer.
- [ ] Her plan için plan kapısı e2e'si geçer.
- [ ] visual ve a11y geçer.
- [ ] İnsan incelemesi.

---

## Faz 4: Platform

### T43: Platform › Genel bakış ve Kiracılar

- [x] Genel bakış göstergeleri: aktif, denemede, askıda, aylık plan geliri; biten denemeler ve limite yaklaşanlar.
- [x] Organizasyon listesi ve detayı: merkezler, plan, kullanım, notlar. Denemeler. Askıdakiler.
- [x] "Organizasyon oluştur ve sahibini davet et" akışı.
- [x] Çizimdeki Platform konsoluna göre: kurulum kuyruğu, gerekçeli askıya alma ve kaldırma (platform ekibi, ADR-003), ek süre verme, daveti yeniden gönderme.

**Bağımlılık:** T11 · **Boyut:** M

### T44: Platform › Abonelik › Planlar ve fiyatlar

- [x] Limit, fiyat ve özellik anahtarlarını düzenleme (sadece Sahip). Etki önizlemeli sürümleme.

**Bağımlılık:** T11 · **Boyut:** M

### T45: Platform › Abonelik › Abonelikler

- [x] Liste ve detay. Plan değişikliği (sadece Sahip). Deneme süresini uzatma.

**Bağımlılık:** T44 · **Boyut:** S

### T46: Destek kipi

- [x] Platform › Destek › Talepler ve Destek oturumları kaydı.
- [x] Gerekçeyle "destek olarak aç" → üst şeritli salt okunur Yönetim kabuğu. Şeritte ad, geri sayım ve çıkış bulunur.
- [x] Yazma yetkisine yükseltme (Sahip).
- [ ] Giriş kiracının denetim kaydında görünür (T35 denetim kaydı gelince bağlanacak).

**Bağımlılık:** T43, T35 · **Boyut:** M

### T47: Platform › Destek › Duyurular; Sistem › Platform ekibi, Denetim, Ayarlar

- [x] Duyurular.
- [x] Platform ekibi (sadece Sahip).
- [x] Platform denetim kaydı.
- [x] Ayarlar: deneme süresi, destek oturumu süresi, destek e-postası (yalnız sahip değiştirir, denetim kaydına yazılır).

**Bağımlılık:** T43 · **Boyut:** M

### T48: Yardım sayfası

- [x] Her kabuğun alt bağlantısından açılan ortak yardım sayfası.

**Bağımlılık:** T12 · **Boyut:** S

### Kontrol noktası: Faz 4

- [ ] Destek kipi ve plan düzenleme e2e'leri geçer.
- [ ] visual ve a11y geçer.
- [ ] İnsan incelemesi.

---

## Faz 5: Ağır ve az kullanılan modüller, sürüm hazırlığı

### T49: Merkez › Program › Etkinlikler

- [ ] Etkinlik ve atölye yaşam döngüsü (Pro ve üzeri). Açık etkinlik akışı.

**Bağımlılık:** T42 · **Boyut:** M

### T50: Merkez › Satış › Hakediş ve Ben hakediş detayı

- [ ] Eğitmen anlaşmaları, dönem hesabı, ödemeler. Ben cüzdanında hakediş.

**Bağımlılık:** T24 · **Boyut:** M

### T51: Merkez › Satış › Mutabakat (Business)

- [ ] Merkezler arası kullanım hareketleri, talepler, kararlar. Yetki devrinin gösterimi.

**Bağımlılık:** T24, T38 · **Boyut:** M

### T52: Org › Tanımlar › Otomasyon ve segmentler (Pro ve üzeri)

- [ ] Segment kurucusu, otomasyon tanımları, kampanya ve indirim tanımları.

**Bağımlılık:** T40 · **Boyut:** M

### T53: Platform › Abonelik › Faturalar ve iadeler

- [ ] Fatura yükleme ve yayımlama. Ödeme doğrulama. Ek süre. İadeler (sadece Sahip).

**Bağımlılık:** T45 · **Boyut:** M

### T54: Tam matris sağlamlaştırma

- [ ] Her senaryo için dört profil yeşil.
- [ ] en, açık tema ve RTL'de smoke testleri. Sağdan sola yazılan bir dil eklenirken Geist'in yanına Noto yedek yazı tipi yeni bir ADR ile değerlendirilir.
- [ ] Her sayfa × 4 durum için görsel kapsam.
- [ ] Koyu ve açık temada a11y.
- [ ] Boyut bütçesi.

**Bağımlılık:** T49–T53 · **Boyut:** M

### T55: Elle sürüm kontrol listesi

- [ ] Ana akışlar gerçek Safari'de (macOS) ve iOS Simulator'da baştan sona elle denenir. Bulgular düzeltilir ya da kayda geçirilir.

**Bağımlılık:** T54 · **Boyut:** S

### Kontrol noktası: Tamamlandı

- [ ] `tasks/plan.md` içindeki "bitti" tanımı karşılandı. İnsan onayı alındı.
