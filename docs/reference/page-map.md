# Referans sayfa haritası

Referans `docs/reference/html/` altındaki dört dosyadır: `index.html`, `app.js`, `app.css`, `tokens.css`. Her sayfa `index.html` içinde bir `data-view` bölümüdür; davranışı ve durumları `app.js` içindedir. Kural [ADR-030](../decisions/ADR-030-reference-fidelity.md): sayfa gövdesi referansla birebir aynıdır, yalnız yan panel farklıdır.

Bu tablo her referans sayfasını bir kez listeler ve uygulamadaki adresini verir. Referans sayfasının sekmeleri o adresin sekmeleridir. Bir referans sayfasının birden çok adrese bölünmesi ya da birkaç sayfanın bir adreste birleşmesi sapmadır; Erkin'in kararını bekleyenler [`proposals.md`](proposals.md) dosyasındadır.

**Durum sütunu:** "Var" = adres ve sayfa kodu var, referansa karşı var/yok denetimi yapılacak. "Yok" = çizilmedi. "Karar" = `proposals.md` satırı bekleniyor.

## Yönetim kabuğu

| `data-view`     | Referans başlığı     | Referans sekmeleri                                                                                | Adres                                                                                       | Durum      |
| --------------- | -------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ---------- |
| `genel-bakis`   | Bugünün programı     | –                                                                                                 | `/management/center/today/today`                                                            | Var        |
| `program`       | Ders programı        | –                                                                                                 | `/management/center/program/calendar`                                                       | Var        |
| `seans`         | Seans detayı         | Katılımcılar, Yoklama, Bekleme listesi                                                            | `/management/center/program/sessions/$sessionId`                                            | Var        |
| `talepler`      | Özel ders talepleri  | –                                                                                                 | `/management/center/program/privateRequests`                                                | Var        |
| `etkinlikler`   | Etkinlikler          | –                                                                                                 | –                                                                                           | Yok        |
| `etkinlik`      | Etkinlik detayı      | Katılımcılar, Yoklama                                                                             | –                                                                                           | Yok        |
| `uyeler`        | Üyeler               | –                                                                                                 | `/management/center/people/members`                                                         | Var        |
| `uye`           | Üye profili          | Haklar, Rezervasyon ve yoklama, Ödemeler                                                          | `/management/center/people/members/$personId`                                               | Var        |
| `uye-hesaplar`  | Davetler ve hesaplar | Davetler, Hesap bağlantıları                                                                      | –                                                                                           | Karar (S4) |
| `uye-birlestir` | Kişileri birleştir   | –                                                                                                 | –                                                                                           | Yok        |
| `adaylar`       | Adaylar              | Pano, Takipler, Başvurular, Liste                                                                 | `/management/center/people/leads`                                                           | Yok        |
| `gelen-kutusu`  | Gelen kutusu         | Merkezler (süzgeç)                                                                                | `/management/center/people/inbox`                                                           | Var        |
| `paketler`      | Paketler             | –                                                                                                 | `/management/organization/definitions/packages` ve `/management/center/sales/packagePrices` | Karar (S3) |
| `finans`        | Finans               | Hareketler, Açık borçlar, Alacaklar                                                               | `/management/center/sales/*`                                                                | Karar (S3) |
| `hakedis`       | Hakediş              | Eğitmenler, Satırlar, Ödemeler                                                                    | `/management/center/sales/payroll`                                                          | Yok        |
| `merkezler`     | Merkezler            | Merkezler, Yöneticiler, Politikalar, Disiplinler, Kişiler, Başvurular, Hesaplaşma, Birleşik rapor | `/management/organization/organizations/centers` ve Organizasyon grubunun diğer sayfaları   | Karar (S3) |
| `studyo`        | Stüdyo               | Eğitmenler, Dersler ve salonlar, Uygunluk, Kapanışlar, Anlaşmalar                                 | `/management/organization/organizations/profile`                                            | Karar (S3) |
| `ayarlar`       | Ayarlar              | Kişiler, İzinler                                                                                  | `/management/center/centers/settings`                                                       | Karar (S3) |
| `otomasyon`     | Otomasyon            | Otomasyonlar, Segmentler, Son işler                                                               | `/management/organization/definitions/automation`                                           | Yok        |
| `raporlar`      | Raporlar             | Özet, Tahsilat ve borç, Eğitmen ve adaylar, Dosyalar                                              | `/management/center/centers/reports`                                                        | Var        |
| `denetim`       | Denetim              | Denetim kaydı, İşlemler                                                                           | `/management/center/centers/audit`                                                          | Var        |
| `belgeler`      | Belgeler             | Belgeler, Kabul durumu, İçerik kataloğu                                                           | `/management/organization/definitions/documents`                                            | Var        |
| `hesap`         | Hesabım              | –                                                                                                 | `/me/account`                                                                               | Var        |
| `yardim`        | Yardım               | –                                                                                                 | `/management/help`, `/me/help`, `/platform/help`                                            | Var        |

## Ben kabuğu

| `data-view`   | Referans başlığı | Referans sekmeleri        | Adres                   | Durum      |
| ------------- | ---------------- | ------------------------- | ----------------------- | ---------- |
| `egt-bugun`   | Bugün (eğitmen)  | –                         | `/me/home`              | Karar (S5) |
| `egt-program` | Programım        | –                         | `/me/program`           | Karar (S5) |
| `egt-seans`   | Seans yoklaması  | –                         | –                       | Yok        |
| `egt-hakedis` | Hakedişim        | Seans satırları, Ödemeler | `/me/wallet`            | Karar (S5) |
| `m-dersler`   | Dersler          | –                         | `/me/home`              | Karar (S5) |
| `m-rez`       | Rezervasyonlarım | –                         | `/me/program`           | Karar (S5) |
| `m-haklarim`  | Haklarım         | –                         | `/me/wallet`            | Karar (S5) |
| `m-ozel`      | Özel ders        | –                         | `/me/requests`          | Karar (S5) |
| `m-bildirim`  | Bildirimler      | –                         | kabuktaki bildirim zili | Karar (S5) |
| `m-hesap`     | Hesabım          | –                         | `/me/account`           | Var        |

## Giriş ve açık yüzey

| `data-view`     | Referans başlığı                 | Adres                           | Durum      |
| --------------- | -------------------------------- | ------------------------------- | ---------- |
| `a-giris`       | Hesabına giriş yap               | `/auth/login`                   | Karar (S6) |
| `a-kayit`       | Stüdyonu oluştur                 | `/auth/signup`                  | Karar (S6) |
| `a-dogrula`     | E-postanı doğrula                | `/auth/verify`                  | Var        |
| `a-parola`      | Parolanı mı unuttun?             | `/auth/forgot`                  | Var        |
| `a-yeni-parola` | Yeni parola belirle              | `/auth/reset`                   | Karar (S6) |
| `a-mfa`         | İki adımlı doğrulama             | `/auth/mfa`, `/auth/step-up`    | Var        |
| `a-kurulum`     | Stüdyonu tanıt                   | –                               | Yok        |
| `a-davet`       | Daveti kabul et                  | `/auth/invite`                  | Karar (S7) |
| `a-davet-bitti` | Davetin süresi dolmuş            | `/auth/invite-expired`          | Karar (S7) |
| `a-alan`        | Hangi stüdyoyla devam edeceksin? | –                               | Karar (S8) |
| `a-alan` içinde | Merkez seç                       | –                               | Karar (S8) |
| `a-alan` içinde | Erişimin yok                     | `/auth/no-access`               | Var        |
| `a-silindi`     | Hesabın silindi                  | `/auth/account-deleted`         | Var        |
| `p-takvim`      | Ders programı (açık sayfa)       | `/s/$slug`                      | Yok        |
| `p-basvuru`     | Başvur                           | `/s/$slug/apply`                | Yok        |
| `p-kapali`      | Bu sayfa şu an yayında değil     | `/s/$slug` yayında değil durumu | Yok        |

## Sayfa olmayan bölümler

| `data-view`                  | Ne                                                                        | Uygulamada                                                                       |
| ---------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `durum`, `durumlar`          | Boş, hata, yavaş, yetkisiz, bulunamadı ekranlarının tek sayfada gösterimi | Her sayfanın kendi durumları; metin ve görünüm bu bölümden alınır (`?scenario=`) |
| `taslak`                     | Referansın içeriksiz "Sayfa" bölümü                                       | Uygulamada karşılığı yok                                                         |
| `#role-sw`, önizleme notları | Referansın rol değiştiricisi ve önizleme hesapları notu                   | Gerçek oturum ve bağlar ([ADR-030](../decisions/ADR-030-reference-fidelity.md))  |

## Referansta olmayan sayfalar

Aşağıdaki sayfalar uygulamada var ama referansta karşılıkları yoktur. Hepsi [`proposals.md`](proposals.md) S1 ve S2 satırlarında Erkin'in kararını bekler.

- **Platform kabuğu:** `/platform/*` sayfalarının tamamı (genel bakış, kiracılar, abonelik, destek, sistem).
- **Organizasyon grubu:** genel bakış, güvenlik, abonelik ve faturalar, sahiplik ve kapatma; tanımlarda çalışma takvimi, şablonlar ve hatırlatmalar; gözetim sayfalarının tamamı. Başvurular, Disiplinler, Politikalar ve Yöneticiler referansta `merkezler` sayfasının sekmeleridir (S3).
- **Merkez grubu:** bekleme listeleri sayfası.

## Ortak varlıklar

- **Tokenlar:** `tokens.css` → `packages/ui/src/styles/globals.css`. Adlar, OKLCH değerleri, açık, koyu ve yüksek kontrast temalar ve `--now` aynıdır.
- **Metinler:** Arayüz metinleri `apps/web/locales/tr/*` dosyalarına referanstan kelimesi kelimesine alınır.
- **Mock içerik:** Kişi, organizasyon ve seans adları referanstaki adlardan `packages/mocks` seed'ine alınır.
