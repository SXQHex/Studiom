# ADR-001: Kabuklar ve bağ modeli

## Durum

Kabul edildi (Erkin, 2026-11-28). Yeniden yazıldı: 2026-11-30 ([ADR-030](ADR-030-target-fidelity.md) ile), 2026-12-01 (Erkin'in S1 ve S8 kararları, [proposals](../target/proposals.md)). Yan panel ve kabuk düzeni ADR-030'un istisnasıdır.

## Bağlam

Aynı kişi organizasyon sahibi, merkez yöneticisi ve eğitmen olabilir. Birden çok organizasyona üye olan ve birden çok merkezde seans veren kişiler tek bir hesapla çalışmalıdır. Kabuk ve gezinme düzeni Erkin'in kararıdır; sayfa gövdeleri hedeftir. Platform ekibinin konsolu kiracıların kullandığı uygulamadan ayrı tutulur.

## Karar

- **Bir kişi = bir hesap.** Her rol bir **bağ**dır: kapsam + rol. Stüdyo uygulamasındaki kapsamlar: organizasyon, merkez, eğitmen/asistan, üye.
- **Stüdyo uygulamasında (`apps/web`) oturum açılmış iki kabuk vardır:**
  - **Yönetim** (`management`): tek kiracının kabuğu, organizasyonun adıyla görünür. **Merkez grubu** merkez bağı, **Organizasyon grubu** sahip ya da org. yöneticisi bağı ister. Kişi yalnız bağlarının açtığı grupları görür. Merkez seçici yalnız Merkez grubunu etkiler.
  - **Ben** (`me`): bütün organizasyonları kapsayan kişisel kabuk. Hedefin üye ve eğitmen işlevleri buradadır ([ADR-002](ADR-002-navigation-rules.md)).
- **Oturumsuz yüzey** kabuk değildir: açık sayfa, başvuru formu, giriş, kayıt, kurulum ([ADR-004](ADR-004-domain-model-decisions.md)), davet ve parola ekranları.
- **Platform konsolu ayrı bir SPA'dır** (`apps/admin`), `admin.` alt alan adında çalışır. Çerezi ve oturumu stüdyo uygulamasından ayrıdır; bileşenler, tokenlar, i18n ve mock katmanı `packages/` altından paylaşılır. Platform Sahibi ve Platform Yöneticisi bağları yalnız bu konsolda geçerlidir. Hedefteki Platform operatörü konsolu (`#opshell`) stüdyo uygulamasında çizilmez; konsol, stüdyo uygulamasının çizimi bittikten sonra ayrı iş olarak yapılır.
- **Girişten sonra seçim ekranları** hedefteki `a-alan` bölümüdür. Birden çok organizasyonda bağı olan kişi "Hangi stüdyoyla devam edeceksin?" ekranını, seçtiği organizasyonda birden çok merkez bağı olan kişi "Merkez seç" ekranını görür. Tek organizasyon ya da tek merkez bağı olan kişi ilgili ekranı görmeden devam eder.
- **Çalışma alanı seçici** oturum içinde Yönetim · Ben sırasıyla listeler ve organizasyonlar arasında geçişi sağlar. Tek bağı olan kişi seçiciyi görmez.
- Bir modül içinde yetkiler birleşmez; her modül kendi bağına bakar. İlke "tek kiracı = tek kabuk"tur.
- **Destek kipi:** Platform ekibi Platform konsolundan gerekçe yazarak bir kiracının Yönetim kabuğunu 30 dakika salt okunur açar. Yazma yetkisi ikinci gerekçe ister ve yalnız Platform Sahibi verir. Oturum kiracının denetim kaydına yazılır. Ben kabuğuna destek girişi yoktur. O kiracıda bağı olan kişi destek kipini kullanmaz.

## Değerlendirilen seçenekler

- **Ayrı Organizasyon, Merkez ve Eğitmen kabukları:** Tek merkezli sahip paket tanımlamak için kabuk değiştirmek zorunda kalıyordu. Reddedildi.
- **Ayrı platform kimlikleri:** Tek kişiye iki hesap, yeniden doğrulamaya göre güvenlik kazancı sağlamıyor. Reddedildi.
- **Platform konsolunu stüdyo uygulamasında üçüncü kabuk yapmak:** Platform kodu ve rotaları kiracıların indirdiği pakete girer, platform girişine özel oturum kuralları stüdyo kullanıcılarını da etkiler ve iki uygulama birlikte yayınlanmak zorunda kalır. Reddedildi (Erkin, 2026-12-01).

## Sonuçlar

- Ortak varlık görünümleri feature'larda durur ([ADR-026](ADR-026-frontend-folder-structure.md)).
- Denetim kaydı her işlemi "kişi + bağ" olarak yazar.
- Stüdyo uygulamasındaki `/platform/*` sayfaları ve Platform kabuğu kaldırılır ([`tasks/todo.md`](../../tasks/todo.md)).
