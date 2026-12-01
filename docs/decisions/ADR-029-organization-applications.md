# ADR-029: Organizasyon başvuruları

## Durum

Kabul edildi (Erkin, 2026-11-29). Yeniden yazıldı: 2026-11-30 ([ADR-030](ADR-030-target-fidelity.md) ile), 2026-12-01 (Erkin'in S3 kararı, [proposals](../target/proposals.md)).

## Bağlam

Açık sayfadan gelen başvuru önce organizasyona düşer, çünkü ziyaretçi henüz bir merkeze ait değildir. Organizasyon başvuruyu görür, merkeze yönlendirir ya da kapatır.

## Karar

- Sayfa Organizasyon menüsündeki **Başvurular**'dır (`/management/organization/organizations/applications`). Gövdesi hedefteki `merkezler` › "Başvurular" sekmesinin içeriğidir: sütunlar ve eylemler oradan alınır ([ADR-002](ADR-002-navigation-rules.md)).
- Sahip ve organizasyon yöneticisi görür; plan kapısı yoktur.
- **Durumlar:** yeni, yönlendirildi, kapatıldı. Ziyaretçi seans seçtiyse başvuru o seansın merkezine otomatik yönlendirilmiş gelir.
- **Yönlendirme** etkin bir merkeze yapılır. **Kapatma** gerekçe ister.
- Ele alınmış başvuru yeniden ele alınmaz; kim ve ne zaman ele aldığı görünür.

## Mock kipi

Business'ta beş, Pro'da iki, Starter'da bir başvuru; biri otomatik yönlendirilmiş, biri kapatılmış. İşlemler: `applications_list_v1`, `application_route_v1`, `application_close_v1`.

## Sonuçlar

- Merkez tarafı (Adaylar › Başvurular sekmesi) yalnız yönlendirilmiş başvuruları okur.
