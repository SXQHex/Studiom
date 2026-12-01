# ADR-022: Kayıt ve giriş

## Durum

Kabul edildi (Erkin, 2026-11-28). Yeniden yazıldı: 2026-11-30 ([ADR-030](ADR-030-target-fidelity.md) ile), 2026-12-01 (Erkin'in S1 ve S6 kararları, [proposals](../target/proposals.md)).

## Bağlam

Kişi davet beklemeden hesap açabilmelidir. Giriş yüzeyinin ekranları hedefteki `a-giris`, `a-kayit`, `a-dogrula`, `a-parola`, `a-yeni-parola`, `a-mfa`, `a-silindi` ve "Erişimin yok" bölümleridir. Giriş ve kayıt için shadcn'in `login-02` ve `signup-02` blokları kullanılır; hedefin bu iki ekrandaki eksikleri uygulamaya taşınmaz.

## Karar

- **Giriş ve kayıt ekranları shadcn bloklarıdır.** Giriş `login-02`, kayıt `signup-02` bloğuyla çizilir. Bloğun yerleşimi korunur; boşluklar hedefin giriş kabuğundaki kadar daraltılır. Hedefin bu iki ekrandaki eksikleri (ör. kayıtta parola tekrarı alanının olmaması) kopyalanmaz. Bu iki ekran hedef uyum testinin dışındadır ([`fidelity.md`](../target/fidelity.md)).
- **Diğer giriş yüzeyi ekranları hedeftir:** `a-dogrula`, `a-parola`, `a-yeni-parola`, `a-mfa`, `a-silindi` ve "Erişimin yok". Yerleşim, alanlar, metinler ve bağlantılar hedeftekiyle aynıdır; parola kuralı satırları aşağıdaki kuralı yazar.
- **Kişi kendi hesabını açar** (`/auth/signup`). E-postayla açılan hesap adres doğrulanınca oluşur (`/auth/verify`).
- **Deneme seansı hesap istemez** ([ADR-004](ADR-004-domain-model-decisions.md) aday akışı).
- **Parola kuralı:** en az 8 karakter, büyük harf, küçük harf ve rakam. Kayıt, yeni parola ve davette aynıdır; girişte denetlenmez.
- **Dış sağlayıcı Google'dır:** "Google ile devam et". Google markalama kurallarına uyar.
- **Bağı olmayan hesap** hedefteki "Erişimin yok" ekranına düşer (`/auth/no-access`).
- **Girişten sonra** kurulumu bitmemiş sahip kurulum sayfasına ([ADR-004](ADR-004-domain-model-decisions.md)), birden çok organizasyon ya da merkez bağı olan kişi seçim ekranlarına ([ADR-001](ADR-001-shell-and-binding-model.md)) geçer.
- **İkinci doğrulama:** organizasyonun güvenlik kuralı ikinci doğrulamayı istiyorsa giriş kod ister (`/auth/mfa`). Beş hatalı kod denemeyi bitirir. Platform hesaplarının ikinci doğrulaması Platform konsolundadır (`apps/admin`).
- **Parola bağlantısı** 30 dakika geçerli ve tek kullanımlıktır; parola değişince diğer oturumlar kapanır. **Davet** 7 gün geçerlidir.

## Mock kipi

İkinci doğrulama isteyen hesapların kodu `123456`'dır. Davet jetonları `packages/mocks` içindedir.

## Sonuçlar

- Backend geldiğinde kayıt, giriş, kod ve parola bağlantısı için hız sınırı ve bot koruması gerekir; Google girişi OAuth ile gelir.
