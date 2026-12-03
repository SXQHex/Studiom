# Hedef sayfa haritası

Hedef `docs/target/html/` altındaki dört dosyadır: `index.html`, `app.js`, `app.css`, `tokens.css`. Her sayfa `index.html` içinde bir `data-view` bölümüdür; davranışı ve durumları `app.js` içindedir. Kural [ADR-030](../decisions/ADR-030-target-fidelity.md): sayfa gövdesi hedefle birebir aynıdır, yalnız yan panel farklıdır.

Bu tablo her hedef sayfasını bir kez listeler ve uygulamadaki adresini verir. Hedef sayfasının sekmeleri o adresin sekmeleridir; iki istisna Erkin'in kararıdır ([`proposals.md`](proposals.md)):

- `finans`, `merkezler`, `studyo` ve `paketler`in sekmeleri menüde ayrı sayfalardır. Her sekme [Sekme → sayfa](#sekme--sayfa) tablosunda bir satırdır (S3).
- Ben kabuğu birleşik sayfalardan oluşur. Hedefin üye ve eğitmen sayfaları [Ben kabuğu](#ben-kabuğu) tablosunda işlev → sayfa olarak eşlenir (S5).

**Hedef satırları sütunu:** `html` = `index.html`, `js` = `app.js` satır aralığı. Sayfanın çekmeceleri, diyalogları ve CSS bölümleri aşağıdaki [Hedefte satır aralıkları](#hedefte-satır-aralıkları) bölümündedir. Hedef dosyaları değişirse aralıklar yeniden çıkarılır.

**Durum sütunu:** "Var" = adres ve sayfa kodu var, hedefe karşı var/yok denetimi yapılacak. "Yok" = çizilmedi. "Son" = çizimin en sonunda çizilir ve hedef uyum testinin dışındadır (S2).

## Yönetim kabuğu

| `data-view`     | Hedef başlığı        | Hedef sekmeleri                                                                                                                      | Adres                                             | Durum | Hedef satırları                       |
| --------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------- | ----- | ------------------------------------- |
| `genel-bakis`   | Bugünün programı     | –                                                                                                                                    | `/management/center/today/today`                  | Var   | html 10–69; js –                      |
| `program`       | Ders programı        | –                                                                                                                                    | `/management/center/program/calendar`             | Var   | html 291–324; js 921–1626             |
| `seans`         | Seans detayı         | Katılımcılar, Yoklama, Bekleme listesi                                                                                               | `/management/center/program/sessions/$sessionId`  | Var   | html 327–450; js 184–499              |
| `talepler`      | Özel ders talepleri  | –                                                                                                                                    | `/management/center/program/privateRequests`      | Var   | html 1204–1229; js 6472–6591          |
| `etkinlikler`   | Etkinlikler          | –                                                                                                                                    | `/management/center/program/events`               | Var   | html 495–516; js 5729–6043            |
| `etkinlik`      | Etkinlik detayı      | Katılımcılar, Yoklama                                                                                                                | `/management/center/program/events/$eventId`      | Var   | html 519–569; js 5729–6043            |
| `uyeler`        | Üyeler               | –                                                                                                                                    | `/management/center/people/members`               | Var   | html 169–200; js 500–574, 651–657     |
| `uye`           | Üye profili          | Haklar, Rezervasyon ve yoklama, Ödemeler                                                                                             | `/management/center/people/members/$personId`     | Var   | html 203–222; js 575–650, 658–920     |
| `uye-hesaplar`  | Davetler ve hesaplar | Davetler, Hesap bağlantıları                                                                                                         | –                                                 | Yok   | html 1256–1307; js 6592–7322          |
| `uye-birlestir` | Kişileri birleştir   | –                                                                                                                                    | –                                                 | Yok   | html 1232–1253; js 6592–7322          |
| `adaylar`       | Adaylar              | Pano, Takipler, Başvurular, Liste                                                                                                    | `/management/center/people/leads`                 | Yok   | html 1310–1368; js 6592–7322          |
| `gelen-kutusu`  | Gelen kutusu         | Merkezler (süzgeç)                                                                                                                   | `/management/center/people/inbox`                 | Var   | html 664–691; js 2104–2237            |
| `paketler`      | Paketler             | –                                                                                                                                    | [Sekme → sayfa](#sekme--sayfa)                    | Var   | html 460–490; js 1627–1835            |
| `finans`        | Finans               | Hareketler, Açık borçlar, Alacaklar                                                                                                  | [Sekme → sayfa](#sekme--sayfa)                    | Var   | html 600–660; js 1836–2103            |
| `hakedis`       | Hakediş              | Eğitmenler, Satırlar, Ödemeler                                                                                                       | `/management/center/sales/payroll`                | Yok   | html 572–598; js 6044–6266            |
| `merkezler`     | Merkezler            | Merkezler, Yöneticiler, Politikalar, Disiplinler, Kişiler, Başvurular, Hesaplaşma, Birleşik rapor                                    | [Sekme → sayfa](#sekme--sayfa)                    | Var   | html 695–740; js 2889–3315            |
| `studyo`        | Stüdyo               | Eğitmenler, Dersler ve salonlar, Uygunluk, Kapanışlar, Anlaşmalar                                                                    | [Sekme → sayfa](#sekme--sayfa)                    | Var   | html 1371–1457; js 5300–5728          |
| `ayarlar`       | Ayarlar              | Genel, Rezervasyon, Politikalar, Salonlar, Bildirimler, Şablonlar, Yayın, Ekip (içinde Kişiler, İzinler), Plan, Organizasyon, Geçmiş | `/management/center/centers/settings`             | Son   | html 784–999; js 2238–2888, 3316–3393 |
| `otomasyon`     | Otomasyon            | Otomasyonlar, Segmentler, Son işler                                                                                                  | `/management/organization/definitions/automation` | Yok   | html 743–781; js 3541–3825            |
| `raporlar`      | Raporlar             | Özet, Tahsilat ve borç, Eğitmen ve adaylar, Dosyalar                                                                                 | `/management/center/centers/reports`              | Var   | html 1003–1070; js 4600–4818          |
| `denetim`       | Denetim              | Denetim kaydı, İşlemler                                                                                                              | `/management/center/centers/audit`                | Var   | html 1074–1099; js 5007–5118          |
| `belgeler`      | Belgeler             | Belgeler, Kabul durumu, İçerik kataloğu                                                                                              | `/management/organization/definitions/documents`  | Var   | html 1152–1201; js 6267–6471          |
| `hesap`         | Hesabım              | Profil, Güvenlik, Oturumlar                                                                                                          | `/me/account`                                     | Var   | html 72–166; js 145–183, 7323–7354    |
| `yardim`        | Yardım               | –                                                                                                                                    | `/management/help`, `/me/help`                    | Var   | html 1102–1141; js 5234–5299          |

### Sekme → sayfa

Hedefin bu sayfalarında test hedefte sekmeye tıklar ve yalnız sekme içeriğini uygulama sayfasıyla karşılaştırır; sekme çubuğu ölçülmez (S3). Sayfası "–" olan sekmenin adresi, sekmenin görevi başında [ADR-026](../decisions/ADR-026-frontend-folder-structure.md) adlandırmasıyla verilir ve bu tabloya yazılır. "(doğrulanmadı)" yazan eşleme tahmindir; sayfanın ilk görevinde hedef açılıp sekme sekme doğrulanır.

| `data-view` | Hedef sekmesi       | Uygulama sayfası                                                    |
| ----------- | ------------------- | ------------------------------------------------------------------- |
| `finans`    | Hareketler          | `/management/center/sales/sales` (doğrulanmadı)                     |
| `finans`    | Açık borçlar        | `/management/center/sales/debts`                                    |
| `finans`    | Alacaklar           | –                                                                   |
| `merkezler` | Merkezler           | `/management/organization/organizations/centers`                    |
| `merkezler` | Yöneticiler         | –                                                                   |
| `merkezler` | Politikalar         | `/management/organization/definitions/policies`                     |
| `merkezler` | Disiplinler         | `/management/organization/definitions/disciplines`                  |
| `merkezler` | Kişiler             | –                                                                   |
| `merkezler` | Başvurular          | `/management/organization/organizations/applications`               |
| `merkezler` | Hesaplaşma          | – (Organizasyon menüsü, yalnız Business)                            |
| `merkezler` | Birleşik rapor      | – (Organizasyon menüsü, yalnız Business)                            |
| `studyo`    | Eğitmenler          | –                                                                   |
| `studyo`    | Dersler ve salonlar | `/management/center/centers/rooms`                                  |
| `studyo`    | Uygunluk            | –                                                                   |
| `studyo`    | Kapanışlar          | `/management/center/centers/closures`                               |
| `studyo`    | Anlaşmalar          | –                                                                   |
| `paketler`  | – (sekmesiz)        | `/management/organization/definitions/packages` (paket şablonları)  |
| `paketler`  | – (sekmesiz)        | `/management/center/sales/packagePrices` (merkezin satış fiyatları) |

## Ben kabuğu

Ben kabuğu işlev bazında değerlendirilir (S5): hedefin her sayfası bir işlevdir ve aşağıdaki birleşik sayfada hedefin bileşenleriyle bulunur. Bu işlevlerin bileşenleri bölge bölge karşılaştırılır; sayfa düzeyinde yapı kapısı yoktur ([`fidelity.md`](fidelity.md)).

| `data-view`   | Hedef işlevi     | Hedef sekmeleri           | Adres                   | Durum | Hedef satırları              |
| ------------- | ---------------- | ------------------------- | ----------------------- | ----- | ---------------------------- |
| `egt-bugun`   | Bugün (eğitmen)  | –                         | `/me/home`              | Var   | html 226–236; js 3826–4123   |
| `egt-program` | Programım        | –                         | `/me/program`           | Var   | html 239–250; js 3826–4123   |
| `egt-seans`   | Seans yoklaması  | –                         | –                       | Yok   | html 253–276; js 3826–4123   |
| `egt-hakedis` | Hakedişim        | Seans satırları, Ödemeler | `/me/wallet`            | Var   | html 279–289; js 3826–4123   |
| `m-dersler`   | Dersler          | –                         | `/me/home`              | Var   | html 1482–1489; js 4124–4494 |
| `m-rez`       | Rezervasyonlarım | –                         | `/me/program`           | Var   | html 1491–1496; js 4124–4494 |
| `m-haklarim`  | Haklarım         | –                         | `/me/wallet`            | Var   | html 1498–1501; js 4124–4494 |
| `m-ozel`      | Özel ders        | –                         | `/me/requests`          | Var   | html 1503–1506; js 4124–4494 |
| `m-bildirim`  | Bildirimler      | –                         | kabuktaki bildirim zili | Var   | html 1508–1511; js 4124–4494 |
| `m-hesap`     | Hesabım          | –                         | `/me/account`           | Var   | html 1512–1528; js 4124–4494 |

## Giriş ve açık yüzey

| `data-view`     | Hedef başlığı                    | Adres                           | Durum      | Hedef satırları              |
| --------------- | -------------------------------- | ------------------------------- | ---------- | ---------------------------- |
| `a-giris`       | Hesabına giriş yap               | `/auth/login`                   | Var (blok) | html 1564–1577; js 4819–5006 |
| `a-kayit`       | Stüdyonu oluştur                 | `/auth/signup`                  | Var (blok) | html 1578–1590; js 4819–5006 |
| `a-dogrula`     | E-postanı doğrula                | `/auth/verify`                  | Var        | html 1591–1596; js 4819–5006 |
| `a-parola`      | Parolanı mı unuttun?             | `/auth/forgot`                  | Var        | html 1597–1603; js 4819–5006 |
| `a-yeni-parola` | Yeni parola belirle              | `/auth/reset`                   | Var        | html 1604–1611; js 4819–5006 |
| `a-mfa`         | İki adımlı doğrulama             | `/auth/mfa`                     | Var        | html 1612–1619; js 4819–5006 |
| `a-kurulum`     | Stüdyonu tanıt                   | –                               | Yok        | html 1620–1637; js 4819–5006 |
| `a-davet`       | Daveti kabul et                  | `/auth/invite`                  | Var        | html 1638–1647; js 4819–5006 |
| `a-davet-bitti` | Davetin süresi dolmuş            | `/auth/invite-expired`          | Var        | html 1648–1651; js 4819–5006 |
| `a-alan`        | Hangi stüdyoyla devam edeceksin? | –                               | Yok        | html 1652–1661; js 4819–5006 |
| `a-alan` içinde | Merkez seç                       | –                               | Yok        | html 1652–1661; js 4819–5006 |
| `a-alan` içinde | Erişimin yok                     | `/auth/no-access`               | Var        | html 1652–1661; js 4819–5006 |
| `a-silindi`     | Hesabın silindi                  | `/auth/account-deleted`         | Var        | html 1662–1665; js 4819–5006 |
| `p-takvim`      | Ders programı (açık sayfa)       | `/s/$slug`                      | Yok        | html 1709–1715; js 4495–4599 |
| `p-basvuru`     | Başvur                           | `/s/$slug/apply`                | Yok        | html 1716–1733; js 4495–4599 |
| `p-kapali`      | Bu sayfa şu an yayında değil     | `/s/$slug` yayında değil durumu | Yok        | html 1734–1736; js 4495–4599 |

## Sayfa olmayan bölümler

| `data-view`                  | Ne                                                                        | Uygulamada                                                                       | Hedef satırları                      |
| ---------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------ |
| `durum`, `durumlar`          | Boş, hata, yavaş, yetkisiz, bulunamadı ekranlarının tek sayfada gösterimi | Her sayfanın kendi durumları; metin ve görünüm bu bölümden alınır (`?scenario=`) | html 1145 ve 1146–1149; js 5119–5180 |
| `taslak`                     | Hedefin içeriksiz "Sayfa" bölümü                                          | Uygulamada karşılığı yok                                                         | html 453–456; js –                   |
| `#role-sw`, önizleme notları | Hedefin rol değiştiricisi ve önizleme hesapları notu                      | Gerçek oturum ve bağlar ([ADR-030](../decisions/ADR-030-target-fidelity.md))     | –                                    |

## Hedefte olmayan sayfalar

- **Platform:** hedefin Platform operatörü konsolu (`#opshell`) stüdyo uygulamasında çizilmez. Platform konsolu ileride ayrı `apps/admin` uygulamasıdır; uygulamadaki `/platform/*` sayfaları kaldırılır (S1, [ADR-001](../decisions/ADR-001-shell-and-binding-model.md)).
- **Organizasyon grubu:** genel bakış, güvenlik, abonelik ve faturalar, sahiplik ve kapatma; tanımlarda çalışma takvimi, şablonlar ve hatırlatmalar; gözetim sayfalarının tamamı.
- **Merkez grubu:** bekleme listeleri sayfası.

Organizasyon ve Merkez grubundaki bu sayfalar kalır; Ayarlar ile birlikte çizimin en sonunda, hedefin bileşenleri ve görünümüyle çizilir ve hedef uyum testinin dışındadır (S2, [ADR-002](../decisions/ADR-002-navigation-rules.md)).

## Ortak varlıklar

- **Tokenlar:** `tokens.css` → `packages/ui/src/styles/globals.css`. Adlar, OKLCH değerleri, açık, koyu ve yüksek kontrast temalar ve `--now` aynıdır.
- **Metinler:** Arayüz metinleri `apps/web/locales/tr/*` dosyalarına hedeften kelimesi kelimesine alınır.
- **Mock içerik:** Kişi, organizasyon ve seans adları hedefteki adlardan `packages/mocks` seed'ine alınır.

## Hedefte satır aralıkları

Aralıklar `docs/target/html/` dosyalarının bu committeki hâlidir.

### Ortak parçalar

| Parça                      | Dosya ve satırlar                                                                                                                                                                          |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Tokenlar                   | `tokens.css` 1–97. `app.css` 1–93 aynı tokenların kopyasıdır; yüksek kontrast teması (`tokens.css` 95–97) yalnız `tokens.css` içindedir ve `index.html` yalnız `app.css` dosyasını yükler. |
| Kabuk ve bileşen stilleri  | `app.css` 95–120 (temel), 121–173 (kabuk), 174–232 (bileşenler), 328–331 (çekmece), 492–495 (taşma düzeltmeleri)                                                                           |
| Yönetim kabuğu             | `index.html` 3–1461 (`.app`; kenar çubuğu 4, üst çubuk 6, `main` 7–1459)                                                                                                                   |
| Ben kabuğu                 | `index.html` 1463–1537 (`#mshell`); `app.css` 332–388                                                                                                                                      |
| Giriş kabuğu               | `index.html` 1558–1673 (`#authshell`, sağ panel 1668–1671); `app.css` 389–491 (giriş ve açık sayfa kabukları birlikte)                                                                     |
| Açık sayfa kabuğu          | `index.html` 1702–1739 (`#pubshell`)                                                                                                                                                       |
| Platform operatörü konsolu | `index.html` 1557 (`#opshell`); `app.js` 3394–3540 (sekmeler Organizasyonlar, Ödemeler, Platform sahipleri); stüdyo uygulamasında çizilmez (S1)                                            |
| İkonlar ve yardımcılar     | `app.js` 1–47 (ikon yolları), 48–98 ("filtre sonucu yok" satırı)                                                                                                                           |
| Gezinme, menü, tema        | `app.js` 99–118 (gezinme), 119–126 (menü daralt), 127–144 (tema), 145–155 (görünüm tercihleri)                                                                                             |
| Rol değiştirici (önizleme) | `app.js` 4065–4072                                                                                                                                                                         |
| Ara ve git (Ctrl K)        | `index.html` 1674–1679 (`#cp`); `app.js` 5181–5233                                                                                                                                         |
| Ortak durumlar             | `index.html` 1145–1149 (`durum`, `durumlar`), 1680–1685 (`#st-dlg` çakışma), 1686–1688 (işlem, salt okunur, çevrimdışı şeritleri); `app.js` 5119–5180                                      |

### Sayfaların çekmeceleri, diyalogları ve stilleri

| `data-view`                                | Çekmece ve diyalog (`index.html`)                                                                                | `app.css` |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- | --------- |
| `genel-bakis`                              | –                                                                                                                | 233–259   |
| `program`                                  | `#sa-sheet` 2380–2408, `#sc-sheet` 2410–2436, `#oc-sheet` 2438–2506, `#mv-dlg` 1810–1816                         | 585–648   |
| `seans`                                    | `#sheet` 1743–1776 (düzenle), `#ap-sheet` 2081–2095 (katılımcı ekle), `#wl-sheet` 2166–2176, `#wl-dlg` 2178–2182 | 288–327   |
| `talepler`                                 | `#tl-sheet` 2052–2079                                                                                            | –         |
| `etkinlikler`, `etkinlik`                  | `#ev-sheet` 2097–2124, `#er-sheet` 2126–2145, `#ed-dlg` 2156–2164                                                | –         |
| `uyeler`                                   | `#sheet2` 1778–1791 (davet)                                                                                      | 496–584   |
| `uye`                                      | `#sheet3` 1793–1800 (işlem), `#dlg` 1802–1808 (pasifleştir)                                                      | 496–584   |
| `uye-hesaplar`, `uye-birlestir`, `adaylar` | `#ld-sheet` 2286–2336, `#tk-sheet` 2338–2362, `#ba-sheet` 2364–2378, `#uh-dlg` 2184–2191                         | 788–823   |
| `gelen-kutusu`                             | –                                                                                                                | 669–707   |
| `paketler`                                 | `#pk-sheet` 1818–1866, `#pk-dlg` 1868–1871                                                                       | 649–662   |
| `finans`                                   | `#fn-sheet` 1873–1885, `#fx-sheet` 1887–1894, `#fn-dlg` 1896–1902                                                | 663–668   |
| `hakedis`                                  | `#hp-sheet` 1957–1980, `#ag-sheet` 1982–1998                                                                     | –         |
| `merkezler`                                | `#mc-sheet` 728–739 (sayfanın içinde)                                                                            | –         |
| `studyo`                                   | `#sd-sheet` 2000–2013, `#ty-sheet` 1904–1917, `#rm-sheet` 1919–1931, `#cl-sheet` 1933–1955                       | –         |
| `ayarlar`                                  | `#pl-sheet` 1546–1550, `#tm-sheet` 2233–2251, `#tm-dlg` 2253–2257, `#po-sheet` 2259–2270, `#tp-sheet` 2272–2284  | 708–710   |
| `otomasyon`                                | `#sg-sheet` 2193–2205, `#au-sheet` 2207–2225, `#od-dlg` 2227–2231                                                | –         |
| `raporlar`                                 | `#io-sheet` 1540–1544                                                                                            | 711–729   |
| `denetim`                                  | `#dn-sheet` 1690–1694                                                                                            | –         |
| `belgeler`                                 | `#bd-sheet` 2015–2050                                                                                            | 749–787   |
| `hesap`                                    | –                                                                                                                | 260–287   |
| `yardim`                                   | –                                                                                                                | 730–748   |
| `egt-*`                                    | `#egt-dlg` 2148–2155                                                                                             | –         |
| `m-*`                                      | `#m-sheet` 1551–1555                                                                                             | 332–388   |
| `a-*`                                      | `#ax-sheet` 1696–1700                                                                                            | 389–491   |
| `p-*`                                      | –                                                                                                                | 389–491   |
