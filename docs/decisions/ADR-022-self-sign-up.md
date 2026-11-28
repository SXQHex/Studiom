# ADR-022: Kendi kendine kayıt

## Durum

Kabul edildi. [ADR-004](ADR-004-domain-model-decisions.md)'ün "Kendi kendine kayıt yoktur" maddesinin yerine geçer.

## Tarih

2026-11-28

## Bağlam

Az kullanılsa da bir kişinin davet beklemeden hesap açabilmesi gerekiyor. Deneme seansı için kayıt zorunluluğu istenmiyor (depo sahibi, 2026-11-28).

## Karar

- **Kişi kendi hesabını açabilir** (`auth/signup`).
- **Deneme seansı hesap istemez.** Açık sayfadan gelen aday akışı ADR-004'teki gibidir.
- **Kayıt ve giriş ekranları shadcn `signup-02` ve `login-02` bloklarını izler.** Bloktan sapma depo sahibinin onayıyla olur. Alanlar blokla aynıdır; parola en az 8 karakterdir.

## Açık sorular

Depo sahibinin kararını bekler:

- E-posta doğrulama adımı (`auth/verify`).
- Bağı olmayan yeni hesabın ne göreceği.
- Bloklardaki dış sağlayıcı düğmesi GitHub'dır; ADR-004 Google ile giriş ister. Hangisinin kalacağı ve yeni hesap açıp açmayacağı.

## Sonuçlar

- Giriş yüzeyine kayıt ekranı eklenir.
- Backend geldiğinde kayıt için hız sınırı ve bot koruması gerekir.
