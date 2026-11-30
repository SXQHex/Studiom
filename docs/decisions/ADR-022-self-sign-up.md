# ADR-022: Kayıt ve giriş

## Durum

Kabul edildi (Erkin, 2026-11-28). 2026-11-30'da [ADR-030](ADR-030-reference-fidelity.md) ile birlikte yeniden yazıldı. Ekran ayrıntıları referanstır; mevcut koddaki farklar [proposals](../reference/proposals.md) S6 satırındadır.

## Bağlam

Kişi davet beklemeden hesap açabilmelidir. Giriş yüzeyinin ekranları referanstaki `a-giris`, `a-kayit`, `a-dogrula`, `a-parola`, `a-yeni-parola`, `a-mfa`, `a-silindi` ve "Erişimin yok" bölümleridir.

## Karar

- **Ekranlar referanstır.** Yerleşim, alanlar, metinler, parola kuralı satırları ve bağlantılar referanstakiyle aynıdır. shadcn `login-02` ve `signup-02` blokları yalnız bileşen kaynağıdır.
- **Kişi kendi hesabını açar** (`/auth/signup`). E-postayla açılan hesap adres doğrulanınca oluşur (`/auth/verify`).
- **Deneme seansı hesap istemez** ([ADR-004](ADR-004-domain-model-decisions.md) aday akışı).
- **Parola kuralı** referanstaki gibidir: "En az 10 karakter", "Harf ve rakam içerir". Kayıt, yeni parola ve davette aynıdır; girişte denetlenmez.
- **Dış sağlayıcı Google'dır:** "Google ile devam et". Google markalama kurallarına uyar.
- **Bağı olmayan hesap** referanstaki "Erişimin yok" ekranına düşer (`/auth/no-access`).
- **İkinci doğrulama:** Platform hesabı girişte kod ister (`/auth/mfa`); Platform kabuğu oturumda kodu yeniden ister (`/auth/step-up`). Beş hatalı kod denemeyi bitirir.
- **Parola bağlantısı** 30 dakika geçerli ve tek kullanımlıktır; parola değişince diğer oturumlar kapanır. **Davet** 7 gün geçerlidir.

## Mock kipi

Platform hesapları ikinci doğrulama ister; kod `123456`. Davet jetonları `packages/mocks` içindedir.

## Sonuçlar

- Backend geldiğinde kayıt, giriş, kod ve parola bağlantısı için hız sınırı ve bot koruması gerekir; Google girişi OAuth ile gelir.
