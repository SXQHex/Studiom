# ADR-004: Alan modeli: seans, paket, aday, kurulum

## Durum

Kabul edildi (Erkin, 2026-11-28). 2026-11-30'da [ADR-030](ADR-030-reference-fidelity.md) ile birlikte yeniden yazıldı.

## Bağlam

Dans, yoga ve pilates rezervasyon biçimleri farklıdır: serbest katılım, aletli yer seçimi, lider/takipçi dengeli dönemlik kurlar. Paketler merkezler arasında tutarlı olmalıdır. Bu ADR verinin anlamını belirler; ekranlar referanstır.

## Karar

### Seans

- Veri modelindeki tek kavram **seans**tır. Tekrar seansın özelliğidir; düzenleme kapsamı "Yalnız bu / Bu ve sonrakiler / Tümü".
- Seçenekler: kayıt birimi (tek seans ya da "Kura katıl"), rol dengesi, seviye ön koşulu, yer seçimi (salonda alet varsa). Disiplinler varsayılanları önerir.
- Saatler UTC tutulur, merkezin IANA saat diliminde gösterilir ([ADR-008](ADR-008-i18n-time-and-rtl.md)).

### Paket

- **Şablonu organizasyon tanımlar:** ad, disiplinler, hak sayısı ya da sınırsız, geçerlilik, dondurma, seans türleri, iptal kuralı, satılabileceği merkezler, önerilen fiyat, telafi (yok / en fazla N).
- **Merkez satış fiyatını girer** ve satar. %15'ten fazla sapma istisna olur.
- **Kur paketi** bir tekrara bağlanır; sonradan katılımda kıstelyevm fiyat önerilir; telafi kur tarihleri içinde, aynı disiplin ve seviyede yapılır ve rol dengesine sayılmaz.
- Şablon değişikliği yalnız yeni satışlara uygulanır.
- Business'ta paketin başka merkezde kullanılması hesaplaşma hareketi doğurur.

### Aday akışı

1. Ziyaretçi açık sayfadaki başvuru formunu doldurur; hesap açılmaz.
2. Başvuru organizasyona düşer ve merkeze yönlendirilir ([ADR-029](ADR-029-organization-applications.md)).
3. Merkez Adaylar'da başvuruyu eşleştirir ya da aday açar.
4. Merkez deneme teklifi yapar; deneme hakkı tanımlanır, yer ayrılır, davet gönderilir.
5. Kişi daveti kabul eder ([ADR-028](ADR-028-invitation-acceptance.md)).
6. Aday "dönüştü" ya da gerekçeli "kaybedildi" kapanır.

### Kurulum

Kurulumu bitmemiş sahip "Stüdyonu tanıt" adımlarını görür. Referansta bu adımlar giriş yüzeyinde üç adımlı bir sayfadır (`a-kurulum`); yeri [proposals](../reference/proposals.md) S12 satırındadır.

## Sonuçlar

- Tek seans formu, tek seans detayı ve tek rezervasyon akışı olur; farklar koşullu alanlarla gelir.
- Starter'da yalnız temel aday takibi vardır; deneme teklifi Pro ve üzerindedir.
