# ADR-001: Kabuklar ve bağ modeli

## Durum

Kabul edildi (Erkin, 2026-11-28). 2026-11-30'da [ADR-030](ADR-030-reference-fidelity.md) ile birlikte yeniden yazıldı. Yan panel ve kabuk düzeni ADR-030'un tek istisnasıdır.

## Bağlam

Aynı kişi platform sahibi, organizasyon sahibi, merkez yöneticisi ve eğitmen olabilir. Birden çok organizasyona üye olan ve birden çok merkezde seans veren kişiler tek bir hesapla çalışmalıdır. Kabuk ve gezinme düzeni Erkin'in kararıdır; sayfa gövdeleri referanstır.

## Karar

- **Bir kişi = bir hesap.** Her rol bir **bağ**dır: kapsam + rol. Kapsamlar: platform, organizasyon, merkez, eğitmen/asistan, üye.
- **Oturum açılmış üç kabuk vardır:**
  - **Platform** (`platform`): Platform Sahibi ve Platform Yöneticisi. Girişte yeniden ikinci doğrulama istenir. Sayfaları referansta yoktur; kapsamı [proposals](../reference/proposals.md) S1 satırında Erkin'in kararını bekler.
  - **Yönetim** (`management`): tek kiracının kabuğu, organizasyonun adıyla görünür. **Merkez grubu** merkez bağı, **Organizasyon grubu** sahip ya da org. yöneticisi bağı ister. Kişi yalnız bağlarının açtığı grupları görür. Merkez seçici yalnız Merkez grubunu etkiler.
  - **Ben** (`me`): bütün organizasyonları kapsayan kişisel kabuk. Referansın üye ve eğitmen sayfaları buradadır.
- **Oturumsuz yüzey** kabuk değildir: açık sayfa, başvuru formu, giriş, davet ve parola ekranları.
- **Çalışma alanı seçici** Platform · Yönetim · Ben sırasıyla listeler. Son kullanılan bağ hatırlanır. Tek bağı olan kişi seçiciyi görmez. Referanstaki "Hangi stüdyoyla devam edeceksin?" ve "Merkez seç" ekranları [proposals](../reference/proposals.md) S8 satırındadır.
- Bir modül içinde yetkiler birleşmez; her modül kendi bağına bakar. İlke "tek kiracı = tek kabuk"tur.
- **Destek kipi:** Platform ekibi gerekçe yazarak bir kiracının Yönetim kabuğunu 30 dakika salt okunur açar. Yazma yetkisi ikinci gerekçe ister ve yalnız Platform Sahibi verir. Oturum kiracının denetim kaydına yazılır. Ben kabuğuna destek girişi yoktur. O kiracıda bağı olan kişi destek kipini kullanmaz.

## Değerlendirilen seçenekler

- **Ayrı Organizasyon, Merkez ve Eğitmen kabukları:** Tek merkezli sahip paket tanımlamak için kabuk değiştirmek zorunda kalıyordu. Reddedildi.
- **Ayrı platform kimlikleri:** Tek kişiye iki hesap, yeniden doğrulamaya göre güvenlik kazancı sağlamıyor. Reddedildi.

## Sonuçlar

- Ortak varlık görünümleri feature'larda durur ([ADR-026](ADR-026-frontend-folder-structure.md)).
- Denetim kaydı her işlemi "kişi + bağ" olarak yazar.
