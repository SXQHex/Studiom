# ADR-023: Paket satışı ve para kuralları

## Durum

Kabul edildi (Erkin, 2026-11-28). 2026-11-30'da [ADR-030](ADR-030-reference-fidelity.md) ile birlikte yeniden yazıldı. [ADR-003](ADR-003-permission-model.md) ve [ADR-004](ADR-004-domain-model-decisions.md)'ü tamamlar.

## Bağlam

Para işlemlerinde modül yetkisi fazla geniştir. Satış, fiyat, borç, dondurma ve iade kuralları Erkin tarafından belirlendi. Ekranlar sonucu referanstaki metin ve durumlarla gösterir.

## Karar

- **Satış, tahsilat ve iade ayrı yetkilerdir.** Satış modülünü görmek bu işlemleri yapmaya yetmez; her biri personele ayrıca verilir. Merkez yöneticisinde hepsi vardır.
  - Ödeme alınarak yapılan satış hem satış hem tahsilat yetkisi ister.
- **Fiyat farkı:** Satış fiyatı merkez fiyatından farklıysa gerekçe gerekir ve istisna olur. İndirim Pro ve üzerindedir; ücretsiz hak her plandadır.
- **Merkez fiyatı** önerilen fiyattan %15'ten fazla saparsa gerekçeyle istisna olur. O fiyattan yapılan satış yeniden istisna sayılmaz.
- **Borç:** Ödenmeyen kısım borç olur. Vade verilmezse başlangıçtan 14 gün sonradır.
- **Yenileme** eski paketin bittiği gün başlar.
- **Dondurma** süreyi dondurulan gün kadar uzatır, aralıktaki rezervasyonları iptal eder ve hakkı iade eder. Satış yetkisi ister.
- **Merkez fiyatı, elle hak düzeltme ve borç düzeltme** yalnız merkez yöneticisindedir.
- **İade:**
  - Paket tanımında iade kapalıysa iade yapılmaz. Satılan paket, satıldığı şablon sürümüne uyar.
  - Kullanılan kısım hakka (sınırsız pakette güne) göre hesaplanır; ileri tarihli rezervasyonlar kullanılmış sayılmaz. Ödenip kullanılmayan tutar önerilir, ödenmemiş kullanım borç kalır.
  - Tutar elle değiştirilebilir ama ödenenden fazla olamaz. İade paketi kapatır ve ileri tarihli rezervasyonları iptal eder.
- **Paket değişikliği** satış yetkisi ister ve Pro ve üzerindedir. Eski paket kapanır, ileri tarihli rezervasyonları iptal olur, yenisi bugün başlar.
  - Eski paketin ödenip kullanılmayan tutarı (iade hesabıyla aynı) yeni fiyattan düşülür. Artan tutar üyenin **alacağı** olarak kalır.
  - Alacak, aynı merkezde üyenin bir borcundan düşülebilir; bu tahsilat yetkisi ister.
  - İadesi kapalı bir paketten tutar artıyorsa kararı **merkez yöneticisi** verir. Varsayılan, artanın alacak olarak kalmasıdır. Yönetici gerekçe yazarak artanı organizasyonda bırakabilir (istisna kaydı) ya da değişikliği yapmaz.
  - Kapanan paketin tüm hakları ve onlardan doğanlar (rezervasyon, bekleme listesi, dondurma) iptal olur.
  - Yöneticinin düzelttiği borç paket kapanırken korunur. Sınırsız pakette dondurulan günler kullanım sayılmaz.
- **Yazabilen okur:** Bir konuda yazma yetkisi olan o konuyu okuyabilir. İstisnaları organizasyon rolleri her merkez için, merkez yöneticisi kendi merkezi için, satış ya da iade yetkili personel kendi merkezinde yazabildiği türler için görür.

## Sonuçlar

- Merkez bağında modüllerin yanında satış yetkileri tutulur. Merkez › Ekip sayfası bunları tek tek açar.
