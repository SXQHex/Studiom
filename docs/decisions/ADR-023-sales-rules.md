# ADR-023: Paket satışı ve para kuralları

## Durum

Kabul edildi. [ADR-003](ADR-003-permission-model.md) ve [ADR-004](ADR-004-domain-model-decisions.md) kararlarını tamamlar.

## Tarih

2026-11-28

## Bağlam

ADR-003 personele modülün tamamını açar. Para işlemlerinde bu fazla geniştir. Satış, fiyat, borç ve dondurma kuralları da yazılı değildi.

## Karar

- **Satış, tahsilat ve iade ayrı yetkilerdir.** Satış modülünü görmek bu işlemleri yapmaya yetmez; her biri personele ayrıca verilir. Merkez yöneticisinde hepsi vardır.
  - Ödeme alınarak yapılan satış hem satış hem tahsilat yetkisi ister.
- **Fiyat farkı:** Satış fiyatı merkez fiyatından farklıysa gerekçe gerekir ve istisna olur. İndirim Pro ve üzerindedir; ücretsiz hak her plandadır.
- **Merkez fiyatı** önerilen fiyattan %15'ten fazla saparsa gerekçeyle istisna olur. O fiyattan yapılan satış yeniden istisna sayılmaz.
- **Borç:** Ödenmeyen kısım borç olur. Vade verilmezse başlangıçtan 14 gün sonradır.
- **Yenileme** eski paketin bittiği gün başlar.
- **Dondurma** süreyi dondurulan gün kadar uzatır, aralıktaki rezervasyonları iptal eder ve hakkı iade eder.

## Sonuçlar

- Merkez bağında modüllerin yanında satış yetkileri tutulur. Merkez › Ekip sayfası bunları tek tek açar.
