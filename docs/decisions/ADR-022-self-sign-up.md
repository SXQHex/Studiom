# ADR-022: Kendi kendine kayıt

## Durum

Kabul edildi. [ADR-004](ADR-004-domain-model-decisions.md)'ün "Kendi kendine kayıt yoktur" maddesinin ve "Google ile giriş yeni hesap açmaz" cümlesinin kayıt ekranı için yerine geçer.

## Tarih

2026-11-28

## Bağlam

Az kullanılsa da bir kişinin davet beklemeden hesap açabilmesi gerekiyor. Deneme seansı için kayıt zorunluluğu istenmiyor (depo sahibi, 2026-11-28).

## Karar

- **Kişi kendi hesabını açabilir** (`auth/signup`). E-posta ile açılan hesap adres doğrulanınca oluşur (`auth/verify`).
- **Deneme seansı hesap istemez.** Açık sayfadan gelen aday akışı ADR-004'teki gibidir.
- **Kayıt ve giriş ekranları shadcn `signup-02` ve `login-02` bloklarını izler.** Bloktan sapma depo sahibinin onayıyla olur. Alanlar blokla aynıdır.
- **Diğer giriş ekranları bu iki sayfadan türetilir:** aynı iki sütunlu düzen, aynı başlık, alan ve düğme bileşenleri. Alanlar ve metinler taslaktan gelir.
- **Yeni parola kuralı:** en az 8 karakter; büyük harf, küçük harf ve rakam. Kayıt, parola yenileme ve davette aynıdır. Girişte parola kuralı denetlenmez.
- **Dış sağlayıcı Google'dır.** Bloklardaki GitHub düğmesinin yerine [Google markalama kurallarına](https://developers.google.com/identity/branding-guidelines) uyan düğme gelir.
- **"Google ile kayıt ol" yeni hesap açar.** "Google ile giriş yap" yalnız var olan hesaba girer (ADR-004).
- **Bağı olmayan hesap "Erişimin yok" ekranına düşer** (`auth/no-access`). Stüdyo bağı yalnız davetle oluşur.
- **İkinci doğrulama:** Platform hesabı parolayla girerken kod ister (`auth/mfa`). Platform kabuğu her oturumda kodu yeniden ister (`auth/step-up`, ADR-001). Beş hatalı kod denemeyi bitirir.
- **Parola bağlantısı** 30 dakika geçerlidir ve bir kez kullanılır. Parola değişince oturumlar kapanır. **Davet** 7 gün geçerlidir.

## Açık sorular

Depo sahibinin kararını bekler:

- Giriş ekranlarının formları, bloklar gibi tarayıcının kendi form ve doğrulama özelliklerini kullanır. [ADR-018](ADR-018-tech-stack.md) form için TanStack Form seçer ve paket ilk formda eklenecekti. Giriş ekranları böyle mi kalacak, TanStack Form'a mı geçecek? Karar gelene kadar paket eklenmez.

## Mock kipi

- Platform hesapları ikinci doğrulama ister. Kod `123456`, kurtarma kodu `ABCD-1234`'tür.
- Davet `auth/invite?token=ornek-davet`, süresi dolmuş davet `auth/invite?token=suresi-dolmus-davet` ile açılır.
- Google düğmesi tek bir örnek Google hesabının yerine geçer.

## Sonuçlar

- Giriş yüzeyine kayıt, parola, doğrulama, davet ve durum ekranları eklenir.
- Backend geldiğinde kayıt, giriş, kod ve parola bağlantısı için hız sınırı ve bot koruması gerekir. Gerçek Google girişi OAuth ile gelir.
