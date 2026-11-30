# ADR-029: Organizasyon başvuruları

## Durum

Kabul edildi (Erkin, 2026-11-29). 2026-11-30'da [ADR-030](ADR-030-reference-fidelity.md) ile birlikte yeniden yazıldı. Referansta başvurular `merkezler` sayfasının "Başvurular" sekmesidir; ayrı menü sayfası olması [proposals](../reference/proposals.md) S3 satırındadır.

## Bağlam

Açık sayfadan gelen başvuru önce organizasyona düşer, çünkü ziyaretçi henüz bir merkeze ait değildir. Organizasyon başvuruyu görür, merkeze yönlendirir ya da kapatır.

## Karar

- Ekran referanstaki `merkezler` › "Başvurular" sekmesidir: içeriği, sütunları ve eylemleri oradan alınır.
- Sahip ve organizasyon yöneticisi görür; plan kapısı yoktur.
- **Durumlar:** yeni, yönlendirildi, kapatıldı. Ziyaretçi seans seçtiyse başvuru o seansın merkezine otomatik yönlendirilmiş gelir.
- **Yönlendirme** etkin bir merkeze yapılır. **Kapatma** gerekçe ister.
- Ele alınmış başvuru yeniden ele alınmaz; kim ve ne zaman ele aldığı görünür.
- Bugünkü kod başvuruları `/management/organization/organizations/applications` adresinde ayrı sayfa olarak gösterir.

## Mock kipi

Business'ta beş, Pro'da iki, Starter'da bir başvuru; biri otomatik yönlendirilmiş, biri kapatılmış. İşlemler: `applications_list_v1`, `application_route_v1`, `application_close_v1`.

## Sonuçlar

- Merkez tarafı (Adaylar › Başvurular sekmesi) yalnız yönlendirilmiş başvuruları okur.
