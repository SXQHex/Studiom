# Görevler

Bu dosya yalnız açık işleri taşır ([`docs/README.md`](../docs/README.md), kural 5). Her çizim görevi [`AGENTS.md`](../AGENTS.md) bölüm 3'teki adımlarla yapılır ve [ADR-030](../docs/decisions/ADR-030-target-fidelity.md)'a uyar.

**Her görevin doğrulaması:**

- `pnpm check`: oxlint + oxfmt --check + knip + dependency-cruiser + `tsc --noEmit` + i18next-cli; kural esnetilmez.
- `pnpm test` ve `pnpm build`.
- e2e dört profilde ayrı ayrı: `--project=desktop-chromium`, `--project=pixel-7`, `--project=desktop-webkit`, `--project=iphone-15`.
- PR açıklamasında var/yok tablosu ve dört profilde hedef–uygulama ekran görüntüleri.

## Faz 1: Temel

Tamamlandı (2026-11-29): monorepo, strict TypeScript, lint ve format kapıları, dependency-cruiser, CI, Playwright dört profil, `packages/ui` tokenları, durum bileşenleri, mock çekirdeği, i18n, seed, bağlar ve yetenekler, kabuklar, çalışma alanı seçici, giriş yüzeyi. Kontrol noktası açık: tüm kapıların CI'da yeşil olması ve Erkin'in incelemesi.

## Faz 2: Sapma kararları

R01: `proposals.md` S1–S13 karara bağlandı ve belgelere işlendi, 2026-12-01, PR #51.

### R02: CI'ı dört profile hizala

- [ ] PR'da e2e ve visual dört profilde ayrı işler olarak koşar ([ADR-009](../docs/decisions/ADR-009-testing-and-quality-gates.md)). Bugün PR'da e2e iki profilde, visual iki profilde koşuyor.
- [ ] Dört profilin görsel tabanları üretilir ([ADR-014](../docs/decisions/ADR-014-visual-baseline-approval.md)).

### R03: Platform kabuğunu stüdyo uygulamasından kaldır (S1)

- [ ] `/platform/*` rotaları, Platform kabuğu, menüsü ve çalışma alanı seçicideki Platform girişi kaldırılır ([ADR-001](../docs/decisions/ADR-001-shell-and-binding-model.md)).
- [ ] `/auth/step-up` ve Platform hesaplarına özel giriş adımları kaldırılır ([ADR-022](../docs/decisions/ADR-022-self-sign-up.md)).
- [ ] Platform'a ait sözleşme ve mock parçaları `apps/admin` için `packages/` altında kalır; kullanılmayan kod knip ile temizlenir.

### R04: Mock ve plan kararları (S10, S13, S14)

- [ ] Örnek Dans Stüdyosu Business planında kalır; plan rozeti "İşletme" görünür ([ADR-007](../docs/decisions/ADR-007-mock-layer.md), [ADR-010](../docs/decisions/ADR-010-plan-capabilities-as-data.md)).
- [ ] Mutabakat sayfası Merkez › Satış menüsünden Organizasyon menüsüne Hesaplaşma olarak taşınır; Birleşik rapor Organizasyon menüsüne eklenir; ikisi yalnız Business'ta görünür ([ADR-002](../docs/decisions/ADR-002-navigation-rules.md)) (S14).
- [ ] Eğitmene aktif/pasif durumu eklenir; Selma Ercan pasif eğitmen olarak seed'e girer ([ADR-004](../docs/decisions/ADR-004-domain-model-decisions.md)).
- [ ] Berlin ve euro merkezi ayrı mock senaryosuna taşınır; geliştirici panelinde "Senaryo: Berlin" ile açılır, testler parametreyle yükler; para birimi, saat dilimi ve yerel ayar testleri bu senaryoyla koşar.
- [ ] Hızlı giriş listesi giriş sayfasından mock kipindeki geliştirici paneline taşınır; Playwright mock oturum yardımcısına geçer ([ADR-009](../docs/decisions/ADR-009-testing-and-quality-gates.md)).

### R05: Arayüz sözcükleri (S11)

- [ ] `apps/web/locales/tr` metinleri hedefin sözcüklerine geçer: kiracı için "stüdyo", seans için "ders", plan adları Başlangıç, Stüdyo, İşletme ([sözlük](../docs/glossary.md)). Hedefte geçen metin hedefteki hâliyle kalır.

## Faz 3: Mevcut sayfaların denetimi

Her görev: hedef öğe listesi çıkarılır, mevcut sayfa satır satır karşılaştırılır, "Yok" satırları hedefe göre düzeltilir. Karar bekleyen satır `proposals.md`'ye bağlanır.

| Görev | Hedef                                                                                                                                 | Adres                                                                                     |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| R10   | `genel-bakis`                                                                                                                         | `/management/center/today/today`                                                          |
| R11   | `program`; Shift+ok ile taşıma ([ADR-018](../docs/decisions/ADR-018-tech-stack.md))                                                   | `/management/center/program/calendar`                                                     |
| R12   | `seans`                                                                                                                               | `/management/center/program/sessions/$sessionId`                                          |
| R13   | `talepler`                                                                                                                            | `/management/center/program/privateRequests`                                              |
| R14   | `uyeler`                                                                                                                              | `/management/center/people/members`                                                       |
| R15   | `uye`                                                                                                                                 | `/management/center/people/members/$personId`                                             |
| R16   | `gelen-kutusu`                                                                                                                        | `/management/center/people/inbox`                                                         |
| R17   | `raporlar`                                                                                                                            | `/management/center/centers/reports`                                                      |
| R18   | `denetim`                                                                                                                             | `/management/center/centers/audit`                                                        |
| R19   | `belgeler`                                                                                                                            | `/management/organization/definitions/documents`                                          |
| R20   | `merkezler` sekmeleri; ilk sekmeli sayfa olarak hedef uyum testine sekme tıklaması eklenir (S3)                                       | [page-map](../docs/target/page-map.md) Sekme → sayfa                                      |
| R21   | `studyo` sekmeleri                                                                                                                    | [page-map](../docs/target/page-map.md) Sekme → sayfa                                      |
| R22   | `paketler`                                                                                                                            | `/management/organization/definitions/packages`, `/management/center/sales/packagePrices` |
| R23   | `hesap`, `m-hesap`                                                                                                                    | `/me/account`                                                                             |
| R24   | `yardim`                                                                                                                              | kabukların yardım sayfası                                                                 |
| R25   | Giriş ve kayıt bloklarının boşlukları daraltılır (S6); `a-dogrula`, `a-parola`, `a-yeni-parola`, `a-mfa`, `a-silindi`, "Erişimin yok" | `/auth/*`                                                                                 |
| R26   | `a-davet`, `a-davet-bitti` ([ADR-028](../docs/decisions/ADR-028-invitation-acceptance.md))                                            | `/auth/invite`, `/auth/invite-expired`                                                    |
| R27   | `durum`, `durumlar`                                                                                                                   | `packages/ui` durum bileşenleri ve `?scenario=`                                           |

## Faz 4: Çizilmemiş sayfalar

Her görev: öğe listesi, sayfa, dört profil e2e ve visual. Adresler `page-map.md`'dedir; adresi olmayanın adresi görev başında ADR-026 adlandırmasıyla verilir.

| Görev | Hedef                                                                                     |
| ----- | ----------------------------------------------------------------------------------------- |
| R30   | `etkinlikler`, `etkinlik`                                                                 |
| R31   | `uye-hesaplar`: Kişiler › Davetler ve hesaplar                                            |
| R32   | `uye-birlestir`                                                                           |
| R33   | `adaylar`                                                                                 |
| R34   | `finans` sekmeleri; önce sekme → sayfa eşlemesi hedefte sekme sekme doğrulanır            |
| R35   | `hakedis`                                                                                 |
| R37   | `otomasyon`                                                                               |
| R38   | Ben kabuğu eğitmen işlevleri: `egt-bugun`, `egt-program`, `egt-seans`, `egt-hakedis` (S5) |
| R39   | Ben kabuğu üye işlevleri: `m-dersler`, `m-rez`, `m-haklarim`, `m-ozel`, `m-bildirim` (S5) |
| R40   | `a-kurulum` ([ADR-004](../docs/decisions/ADR-004-domain-model-decisions.md))              |
| R41   | `a-alan`, "Merkez seç" ([ADR-001](../docs/decisions/ADR-001-shell-and-binding-model.md))  |
| R42   | `p-takvim`, `p-basvuru`, `p-kapali`                                                       |

## Faz 5: Son sayfalar

Hedef uyum testinin dışındadır ([`fidelity.md`](../docs/target/fidelity.md)); sayfalar hedefin bileşenleri ve görünümüyle çizilir.

| Görev | Hedef                                                                                                                                                                             |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R45   | `ayarlar`; önce organizasyon ve merkez ayarlarının ayrımı Erkin'le konuşulur                                                                                                      |
| R46   | Hedefte olmayan sayfalar: Organizasyon genel bakış, Güvenlik, Abonelik ve faturalar, Sahiplik ve kapatma, Çalışma takvimi, Şablonlar ve hatırlatmalar, Gözetim, Bekleme listeleri |

## Faz 6: Akışlar ve tam matris

### R50: Uçtan uca akışlar

- [ ] Üye rezervasyon yapar → eğitmen yoklama alır → üye hakkının düştüğünü görür.
- [ ] Satış → tahsilat → borç kapanır.
- [ ] Ziyaretçi başvurur → aday olur → deneme → davet kabul edilir → seans Ben kabuğunda görünür.
- [ ] Her akış dört profilde ayrı ayrı geçer.

### R51: Tam matris

- [ ] Her sayfa × dört durum için visual; dört profilde e2e; koyu ve açık temada a11y.
- [ ] en, açık tema ve RTL smoke testleri.
- [ ] Boyut bütçesi.

### R52: Elle sürüm kontrolü

- [ ] Ana akışlar gerçek Safari (macOS) ve iOS Simulator'da denenir; bulgular düzeltilir ya da `proposals.md`'ye yazılır.

## Faz 7: Takvim denemesi

### R70: Syncfusion Scheduler

- [ ] Takvim sayfasının yanında `/calendar1` adresinde paralel bir sayfa Syncfusion Scheduler ile kurulur ([ADR-018](../docs/decisions/ADR-018-tech-stack.md)).
- [ ] FullCalendar ile farklar Erkin'e sunulur; geçiş kararı Erkin'indir.
