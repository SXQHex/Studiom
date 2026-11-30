# Görevler

Bu dosya yalnız açık işleri taşır ([`docs/README.md`](../docs/README.md), kural 5). Her çizim görevi [`AGENTS.md`](../AGENTS.md) bölüm 3'teki adımlarla yapılır ve [ADR-030](../docs/decisions/ADR-030-reference-fidelity.md)'a uyar.

**Her görevin doğrulaması:**

- `pnpm check`: oxlint + oxfmt --check + knip + dependency-cruiser + `tsc --noEmit` + i18next-cli; kural esnetilmez.
- `pnpm test` ve `pnpm build`.
- e2e dört profilde ayrı ayrı: `--project=desktop-chromium`, `--project=pixel-7`, `--project=desktop-webkit`, `--project=iphone-15`.
- PR açıklamasında var/yok tablosu ve dört profilde referans–uygulama ekran görüntüleri.

## Faz 1: Temel

Tamamlandı (2026-11-29): monorepo, strict TypeScript, lint ve format kapıları, dependency-cruiser, CI, Playwright dört profil, `packages/ui` tokenları, durum bileşenleri, mock çekirdeği, i18n, seed, bağlar ve yetenekler, kabuklar, çalışma alanı seçici, giriş yüzeyi. Kontrol noktası açık: tüm kapıların CI'da yeşil olması ve Erkin'in incelemesi.

## Faz 2: Sapma kararları

### R01: `proposals.md` satırlarını Erkin'e sun

- [ ] S1–S12 her biri için Erkin'e referans, mevcut durum ve sonucu gösteren tek bir soru sorulur.
- [ ] Karar tarihiyle `proposals.md` ve ilgili ADR'ye yazılır.
- [ ] Reddedilen sapmanın kodu Faz 3 görevine eklenir.

### R02: CI'ı dört profile hizala

- [ ] PR'da e2e ve visual dört profilde ayrı işler olarak koşar ([ADR-009](../docs/decisions/ADR-009-testing-and-quality-gates.md)). Bugün PR'da e2e iki profilde, visual iki profilde koşuyor.
- [ ] Dört profilin görsel tabanları üretilir ([ADR-014](../docs/decisions/ADR-014-visual-baseline-approval.md)).

## Faz 3: Mevcut sayfaların denetimi

Her görev: referans öğe listesi çıkarılır, mevcut sayfa satır satır karşılaştırılır, "Yok" satırları referansa göre düzeltilir. Karar bekleyen satır `proposals.md`'ye bağlanır.

| Görev | Referans                                                                                                               | Adres                                            |
| ----- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| R10   | `genel-bakis`                                                                                                          | `/management/center/today/today`                 |
| R11   | `program`                                                                                                              | `/management/center/program/calendar`            |
| R12   | `seans`                                                                                                                | `/management/center/program/sessions/$sessionId` |
| R13   | `talepler`                                                                                                             | `/management/center/program/privateRequests`     |
| R14   | `uyeler`                                                                                                               | `/management/center/people/members`              |
| R15   | `uye`                                                                                                                  | `/management/center/people/members/$personId`    |
| R16   | `gelen-kutusu`                                                                                                         | `/management/center/people/inbox`                |
| R17   | `raporlar`                                                                                                             | `/management/center/centers/reports`             |
| R18   | `denetim`                                                                                                              | `/management/center/centers/audit`               |
| R19   | `belgeler`                                                                                                             | `/management/organization/definitions/documents` |
| R20   | `merkezler`                                                                                                            | `/management/organization/organizations/centers` |
| R21   | `studyo`                                                                                                               | `/management/organization/organizations/profile` |
| R22   | `paketler`                                                                                                             | `/management/organization/definitions/packages`  |
| R23   | `hesap`, `m-hesap`                                                                                                     | `/me/account`                                    |
| R24   | `yardim`                                                                                                               | kabukların yardım sayfası                        |
| R25   | `a-giris`, `a-kayit`, `a-dogrula`, `a-parola`, `a-yeni-parola`, `a-mfa`, `a-silindi`, `a-alan` içindeki "Erişimin yok" | `/auth/*`                                        |
| R26   | `a-davet`, `a-davet-bitti`                                                                                             | `/auth/invite`, `/auth/invite-expired`           |
| R27   | `durum`, `durumlar`                                                                                                    | `packages/ui` durum bileşenleri ve `?scenario=`  |

## Faz 4: Çizilmemiş sayfalar

Her görev: öğe listesi, sayfa, dört profil e2e ve visual. Adresler `page-map.md`'dedir; adresi olmayanın adresi görev başında ADR-026 adlandırmasıyla verilir.

| Görev | Referans                                                                         |
| ----- | -------------------------------------------------------------------------------- |
| R30   | `etkinlikler`, `etkinlik`                                                        |
| R31   | `uye-hesaplar` (S4 kararından sonra)                                             |
| R32   | `uye-birlestir`                                                                  |
| R33   | `adaylar`                                                                        |
| R34   | `finans` (S3 kararından sonra)                                                   |
| R35   | `hakedis`                                                                        |
| R36   | `ayarlar` (S3 kararından sonra)                                                  |
| R37   | `otomasyon`                                                                      |
| R38   | `egt-bugun`, `egt-program`, `egt-seans`, `egt-hakedis` (S5 kararından sonra)     |
| R39   | `m-dersler`, `m-rez`, `m-haklarim`, `m-ozel`, `m-bildirim` (S5 kararından sonra) |
| R40   | `a-kurulum` (S12 kararından sonra)                                               |
| R41   | `a-alan`, "Merkez seç" (S8 kararından sonra)                                     |
| R42   | `p-takvim`, `p-basvuru`, `p-kapali`                                              |

## Faz 5: Akışlar ve tam matris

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
