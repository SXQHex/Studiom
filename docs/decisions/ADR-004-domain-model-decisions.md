# ADR-004: Alan modeli: seans, paket, aday, eğitmen, kurulum

## Durum

Kabul edildi (Erkin, 2026-11-28). Yeniden yazıldı: 2026-11-30 ([ADR-030](ADR-030-target-fidelity.md) ile), 2026-12-01 (Erkin'in S12, S13, Ö1, Ö3 ve Ö4 kararları, [proposals](../target/proposals.md)).

## Bağlam

Dans, yoga ve pilates rezervasyon biçimleri farklıdır: serbest katılım, aletli yer seçimi, lider/takipçi dengeli dönemlik kurlar. Paketler merkezler arasında tutarlı olmalıdır. Bu ADR verinin anlamını belirler; ekranlar hedeftir.

## Karar

### Seans

- Veri modelindeki tek kavram **seans**tır. Tekrar seansın özelliğidir; düzenleme kapsamı "Yalnız bu / Bu ve sonrakiler / Tümü".
- Seçenekler: kayıt birimi (tek seans ya da "Kura katıl"), rol dengesi, seviye ön koşulu, yer seçimi (salonda alet varsa). Disiplinler varsayılanları önerir.
- Saatler UTC tutulur, merkezin IANA saat diliminde gösterilir ([ADR-008](ADR-008-i18n-time-and-rtl.md)).
- **Haftalık seri** bir bitiş tarihiyle ya da süresiz açılır. Bitişli seri en fazla 26 hafta sürer ve seanslarının hepsi baştan oluşur; seans son günü (`seriesEndsOn`) taşır. Süresiz seri ileriye doğru kayan 12 haftalık bir pencerede seans üretir ve `seriesEndsOn` boştur. "Bu ve sonrakiler" düzenlemesi seriyi böler; önceki parça son seansının gününde biter.
- **Etkinlik** (pratik gecesi, atölye) seans değildir ama programda seanslarla birlikte, "Etkinlik" rozetiyle görünür; aynı salondaki seansla çakışması işaretlenir. Merkez dışındaki etkinlik "Dışarıda" yazar. Etkinlik Etkinlikler sayfasında yönetilir; programdaki blok o sayfa çizilene kadar tıklanmaz.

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

### Eğitmen

- Eğitmenin durumu **aktif** ya da **pasif**tir. Stüdyodan ayrılan eğitmen pasif olur; geçmiş seansları ve hakedişi korunur.
- Arayüzde durum bir rozet ve listelerde bir süzgeçtir; görünümü hedeftekidir.
- Eğitmen kaydı merkez başına **verdiği dersleri**, gün gün **haftalık uygunluğunu** (saat aralığı ya da uygun değil) ve **izinlerini** (tarih aralığı, neden) taşır.
- Eğitmen değiştirilirken yeni eğitmen o dersi vermiyorsa, o gün izinliyse ya da seans uygunluğunun dışındaysa değişiklik reddedilir (`not_teaching_class`, `instructor_on_leave`, `instructor_unavailable`). Programın eğitmen süzgeci haftalık yükü ve uygun olmayan saatleri gösterir.

### Ders türü ve özel ders

Erkin, 2026-12-01: Seans, hedefin ders türlerinden birinin adını taşır ("Arjantin tango teknik", "Salsa başlangıç", "Özel ders"); ad yoksa disiplinin adı gösterilir. Özel ders, kabul edilen talepten doğan 1 kişilik bir seanstır ve programda diğer derslerle birlikte görünür. Ders türlerinin kendi kaydı (salon, eğitmen, süre, kontenjan) Stüdyo › Dersler ve salonlar sayfasıyla gelir.

### Kurulum

- Kurulumu bitmemiş sahip girişten sonra hedefteki `a-kurulum` sayfasını görür: giriş kabuğunda "Stüdyonu tanıt" başlıklı üç adımlı bir sayfa.
- Adım adresin parçasıdır; geri tuşu önceki adıma döner, sayfa yenilenince aynı adımda kalınır.
- Düğmeler hedeftekidir: **Geri**, **Sonra yaparım**, **Devam**. Düğmelerin davranışı hedefin `app.js` dosyasındakidir.

## Sonuçlar

- Tek seans formu, tek seans detayı ve tek rezervasyon akışı olur; farklar koşullu alanlarla gelir.
- Starter'da yalnız temel aday takibi vardır; deneme teklifi Pro ve üzerindedir.
