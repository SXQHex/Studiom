# ADR-021: Rezervasyon ve yoklama kuralları

## Durum

Kabul edildi (Erkin, 2026-11-28). 2026-11-30'da [ADR-030](ADR-030-target-fidelity.md) ile birlikte, 2026-12-01'de Erkin'in Ö2 kararıyla ([proposals](../target/proposals.md)) yeniden yazıldı; yoklama ve borç maddeleri aynı gün S18 ve S19 kararlarıyla, borç maddesi 2026-12-02'de S23 ve S24 kararlarıyla güncellendi. [ADR-003](ADR-003-permission-model.md) ve [ADR-004](ADR-004-domain-model-decisions.md)'ü tamamlar.

## Bağlam

Rezervasyon, iptal ve yoklamada hangi kuralın işleyeceği Erkin tarafından belirlendi. Ekranlar bu kuralların sonucunu hedefteki metin ve durumlarla gösterir.

## Karar

- **Geç iptal:** şablondaki ücretsiz iptal süresinden sonra iptalde hak düşer.
- **Rol dengesi:** her rolün kontenjanı seansta elle girilir; kapasiteyi aşamaz, alınmış yerin altına inemez. Telafi rol kontenjanına sayılmaz.
- **Yoklama:** seans saatinde kendiliğinden açılır; eğitmen ya da Program yetkili merkez ekibi "Yoklamayı başlat" ile daha önce açabilir. Açıkken eğitmen, atanmış asistan ve merkez ekibi işaretler. "Yoklamayı kapat" bütün katılımcılar işaretlenince çalışır, işaretleri kilitler ve hakları tüketir. Kapalı yoklama yalnız merkez yöneticisinin gerekçeli düzeltmesiyle ("Yoklamayı düzenle") değişir; düzeltme denetim kaydına ve istisnaya yazılır (Erkin, 2026-12-01, S19). Kapanışın eğitmen hakedişine etkisi ("Hakediş: … oluşur") Hakediş sayfasıyla birlikte gelir (Erkin, 2026-12-01, S22).
- **Kontenjan aşımı:** merkez yöneticisi toplam ya da kategori kontenjanını yazılı gerekçeyle aşarak rezervasyon yapabilir; satır "Kontenjan aşımı" olarak işaretlenir. Üyeler bu yolu görmez.
- **Kur kaydı ("Kura katıl")** dönemlik serinin gelecekteki bütün seanslarına tek paketle öncelikli yazar. Dolu seanslar uyarıdır; merkez yöneticisi onaylarsa kayıt yazılır ve denetime düşer. Kontenjanı aşan seansta kapasite aşımı uyarısı durur; öncelikli olmayan katılımcı iptal edince ya da kapasite değişince kalkar.
- **Sabit grup** seri kaydıdır: gruptaki üye serinin her haftasına öncelikli ve otomatik yazılır. Grup çekmecede gösterilir, üye eklenir ya da çıkarılır. Moda Merkez'in haftalık ders türleri seri kaydıyla tanımlıdır; özel ders tek seans kaydıdır.
- **Tek seans:** kur serisinin tek seansı kontenjan varsa alınır. Kapalı seansı kimse alamaz; yalnız merkez yöneticisi gerekçeyle yazar.
- **Para bilgisi:** üyenin kendisi, merkez yöneticisi, o merkezde Satış yetkili personel ve organizasyon rolleri (salt okunur) görür.
- **Seans düzenleme ve iptal** merkez bağı ister; eğitmen yapamaz.
- **Borç ve hak:** açık borç rezervasyonu, bekleme listesi teklifini, özel ders talebinin onayını ve etkinlik kaydını engellemez, uyarı gösterilir (Erkin, 2026-12-01, S18; özel ders talebi 2026-12-02, S23; etkinlik kaydı 2026-12-02, S24). Hakkı biten paketle rezervasyon yapılamaz; süresi dolan paketle bekleme listesine girilir ama teklif verilmez.

## Sonuçlar

- Yetki ve kayıt maddeleri backend'de uygulanır ([ADR-024](ADR-024-mock-scope.md)).
