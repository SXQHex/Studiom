# ADR-021: Rezervasyon ve yoklama kuralları

## Durum

Kabul edildi (Erkin, 2026-11-28). 2026-11-30'da [ADR-030](ADR-030-target-fidelity.md) ile birlikte, 2026-12-01'de Erkin'in Ö2 kararıyla ([proposals](../target/proposals.md)) yeniden yazıldı. [ADR-003](ADR-003-permission-model.md) ve [ADR-004](ADR-004-domain-model-decisions.md)'ü tamamlar.

## Bağlam

Rezervasyon, iptal ve yoklamada hangi kuralın işleyeceği Erkin tarafından belirlendi. Ekranlar bu kuralların sonucunu hedefteki metin ve durumlarla gösterir.

## Karar

- **Geç iptal:** şablondaki ücretsiz iptal süresinden sonra iptalde hak düşer.
- **Rol dengesi:** her rolün kontenjanı seansta elle girilir; kapasiteyi aşamaz, alınmış yerin altına inemez. Telafi rol kontenjanına sayılmaz.
- **Yoklama:** seans süresince eğitmen, atanmış asistan ve Program yetkili merkez ekibi işaretler. Bitişten sonra eğitmen ve asistan değiştiremez; merkez yöneticisi onaylar ya da gerekçeyle değiştirir. İkisi de denetim kaydına, gerekçeli değişiklik ayrıca istisnaya yazılır.
- **Kur kaydı ("Kura katıl")** dönemlik serinin gelecekteki bütün seanslarına tek paketle öncelikli yazar. Dolu seanslar uyarıdır; merkez yöneticisi onaylarsa kayıt yazılır ve denetime düşer. Kontenjanı aşan seansta kapasite aşımı uyarısı durur; öncelikli olmayan katılımcı iptal edince ya da kapasite değişince kalkar.
- **Sabit grup** seri kaydıdır: gruptaki üye serinin her haftasına öncelikli ve otomatik yazılır. Grup çekmecede gösterilir, üye eklenir ya da çıkarılır. Moda Merkez'in haftalık ders türleri seri kaydıyla tanımlıdır; özel ders tek seans kaydıdır.
- **Tek seans:** kur serisinin tek seansı kontenjan varsa alınır. Kapalı seansı kimse alamaz; yalnız merkez yöneticisi gerekçeyle yazar.
- **Para bilgisi:** üyenin kendisi, merkez yöneticisi, o merkezde Satış yetkili personel ve organizasyon rolleri (salt okunur) görür.
- **Seans düzenleme ve iptal** merkez bağı ister; eğitmen yapamaz.
- **Borç ve hak:** açık borç rezervasyonu engellemez, uyarı gösterilir. Hakkı biten paketle rezervasyon yapılamaz.

## Sonuçlar

- Yetki ve kayıt maddeleri backend'de uygulanır ([ADR-024](ADR-024-mock-scope.md)).
