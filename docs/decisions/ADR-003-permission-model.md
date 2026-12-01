# ADR-003: Yetki modeli

## Durum

Kabul edildi (Erkin, 2026-11-28). Yeniden yazıldı: 2026-11-30 ([ADR-030](ADR-030-target-fidelity.md) ile), 2026-12-01 (Erkin'in S1, S2 ve S14 kararları, [proposals](../target/proposals.md)).

## Bağlam

Roller platform, organizasyon ve merkez kapsamlarındadır. Üye organizasyonun müşterisidir. Organizasyon, toplamlarda kaybolabilecek kayırmaları görebilmelidir. Yetkiler arayüzde düğme ve menü görünürlüğünü belirler; hedefteki düğme ve öğeler yetkisi olan kullanıcıya birebir görünür.

## Karar

### Platform

Platform rolleri yalnız ayrı Platform konsolunda (`apps/admin`) geçerlidir ([ADR-001](ADR-001-shell-and-binding-model.md)).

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

- **Merkez yöneticisi:** kendi merkezinin bütün modülleri. Başka merkezlerin menüsünü ve verisini görmez; merkezler arası işler (Hesaplaşma, Birleşik rapor, merkez listesi) sahip ve org. yöneticisindedir.
- **Personel:** yönetici kişi başına modülün tamamını açar (Program, Kişiler, Satış, Merkez). Hazır kalıplar: "Resepsiyon", "Satış danışmanı". Para işlemleri [ADR-023](ADR-023-sales-rules.md)'tedir.
- **Eğitmen:** Ben kabuğunda çalışır. Katılımcı adını ve kalan hakkı görür, borç ve ödemeyi görmez.
- **Asistan:** yalnız atandığı seansları görür; katılımcıları görür, yoklama alır, not yazar. Seansı iptal edemez, taşıyamaz, kapasite değiştiremez. Hakediş yalnız ücret tanımlıysa görünür.
- Yoklama alanı kaydeder ("X aldı").

Hedefteki `ayarlar` sayfasının "İzinler" sekmesi bu modelin arayüzüdür; sekmenin içeriği hedeftedir. Ayarlar çizimin en sonunda çizilir ([ADR-002](ADR-002-navigation-rules.md)).

## Sonuçlar

- İstisna sınıfındaki her işlem gerekçe alanı ister.
- Eşikli onaylar kapsam dışıdır.
