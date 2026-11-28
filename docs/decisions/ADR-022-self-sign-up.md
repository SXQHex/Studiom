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
- **Dış sağlayıcı Google'dır.** Bloklardaki GitHub düğmesinin yerine [Google markalama kurallarına](https://developers.google.com/identity/branding-guidelines) uyan düğme gelir (depo sahibi, 2026-11-28).

## Açık sorular

Depo sahibinin kararını bekler:

- E-posta doğrulama adımı (`auth/verify`).
- Bağı olmayan yeni hesabın ne göreceği.
- Google ile kayıt ol düğmesinin yeni hesap açıp açmayacağı. ADR-004, Google ile girişin davetle oluşmuş bir hesaba bağlanacağını ve yeni hesap açmayacağını söyler.

## Sonuçlar

- Giriş yüzeyine kayıt ekranı eklenir.
- Backend geldiğinde kayıt için hız sınırı ve bot koruması gerekir.
