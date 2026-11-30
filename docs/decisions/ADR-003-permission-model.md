# ADR-003: Yetki modeli

## Durum

Kabul edildi (Erkin, 2026-11-28). 2026-11-30'da [ADR-030](ADR-030-reference-fidelity.md) ile birlikte yeniden yazıldı.

## Bağlam

Roller platform, organizasyon ve merkez kapsamlarındadır. Üye organizasyonun müşterisidir. Organizasyon, toplamlarda kaybolabilecek kayırmaları görebilmelidir. Yetkiler arayüzde düğme ve menü görünürlüğünü belirler; referanstaki düğme ve öğeler yetkisi olan kullanıcıya birebir görünür.

## Karar

### Platform

- **Platform Sahibi** her şeyi yapar. Yalnız o: plan kataloğu ve fiyatları, iade, kiracıyı kalıcı silme, platform ekibi, platform ayarları, kiracının planını değiştirme, destek kipinde yazma yetkisi.
- **Platform Yöneticisi:** kiracıları görme, askıya alma ve geri açma, deneme süresini uzatma, salt okunur destek kipi, destek talepleri, duyurular.

### Organizasyon

- **Sahip** (`owner`) bütün **org. yöneticisi** (`org_manager`) haklarını içerir.
- **Yalnız sahip:** organizasyonu kapatma ve yeniden açma, veri silme talebi, abonelik ve faturalar, güvenlik kuralları (ikinci doğrulama, oturum süresi, giriş yöntemleri), org. yöneticisi atama ve kaldırma, sahiplik devri (sahip başlatır → devralan kabul eder → platform onaylar), başkasını merkez yöneticisi atama.
- Org. yöneticisi kendini merkeze atayamaz; sahibe atama talebi açar. Sahibin kendini ataması denetimde "kendi ataması" görünür.
- **İkisi de:** profil ve marka, kota içinde merkez açma, kullanım ve limitleri görme (org. yöneticisine salt okunur), politikalar, disiplinler, takvim, şablonlar, belgeler, paket şablonları, segment ve otomasyon (plan kapsamında), başvuruları görme, yönlendirme ve kapatma.
- **Gözetim:** iki rol de merkezlerin kişi düzeyindeki verisini salt okunur görür. Bir kişi kaydının her açılışı erişim kaydına yazılır.
- **İstisnalar** kim yaptı ve zorunlu gerekçeyle listelenir: indirim, ücretsiz hak, elle hak ve kredi düzeltmesi, borç silme, iade, geriye dönük yoklama, önerilen fiyattan %15'ten fazla sapan satış fiyatı.
- Merkezdeki her yazma işlemi merkez bağı ister.

### Merkez

- **Merkez yöneticisi:** bütün merkez modülleri.
- **Personel:** yönetici kişi başına modülün tamamını açar (Program, Kişiler, Satış, Merkez). Hazır kalıplar: "Resepsiyon", "Satış danışmanı". Para işlemleri [ADR-023](ADR-023-sales-rules.md)'tedir.
- **Eğitmen:** Ben kabuğunda çalışır. Katılımcı adını ve kalan hakkı görür, borç ve ödemeyi görmez.
- **Asistan:** yalnız atandığı seansları görür; katılımcıları görür, yoklama alır, not yazar. Seansı iptal edemez, taşıyamaz, kapasite değiştiremez. Hakediş yalnız ücret tanımlıysa görünür.
- Yoklama alanı kaydeder ("X aldı").

Referanstaki `ayarlar` sayfasının "İzinler" sekmesi bu modelin arayüzüdür; sekmenin içeriği referanstadır, kapsam farkı [proposals](../reference/proposals.md) S3 satırındadır.

## Sonuçlar

- İstisna sınıfındaki her işlem gerekçe alanı ister.
- Eşikli onaylar kapsam dışıdır.
