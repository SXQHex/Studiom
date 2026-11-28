# ADR-022: Kendi kendine kayıt

## Durum

Kabul edildi. [ADR-004](ADR-004-domain-model-decisions.md)'ün "Kendi kendine kayıt yoktur" maddesinin ve "Google ile giriş yeni hesap açmaz" cümlesinin yerine geçer.

## Tarih

2026-11-28

## Bağlam

Az kullanılsa da bir kişinin davet beklemeden hesap açabilmesi gerekiyor (depo sahibi, 2026-11-28). Deneme seansı isteyen ziyaretçiye kayıt zorunluluğu getirilmemeli.

## Karar

- **Kişi kendi hesabını açabilir** (`auth/signup`): ad, soyad, e-posta, parola (en az 10 karakter, harf ve rakam), kullanım şartları onayı.
- **E-posta doğrulanmadan oturum açılmaz.** Var olan bir e-postayla kayıt denendiğinde ekran aynı yanıtı verir, hesabın varlığı açığa çıkmaz.
- **"Google ile devam et"** hesabı olmayan kişiye hesap açar.
- **Yeni hesabın bağı yoktur.** Kişi Ben kabuğunu boş görür. Bağ yalnız davetle oluşur; davet edilen e-postanın hesabı varsa bağ o hesaba eklenir.
- **Stüdyo açmak kendi kendine yapılamaz.** Organizasyonu platform oluşturur ve sahibini davet eder (ADR-004 aynen).
- **Deneme seansı ve bilgi talebi hesap istemez.** Açık sayfadan gelen aday akışı ADR-004'teki gibidir. Başvuru formu kayda zorlamaz.

## Değerlendirilen alternatifler

- **Yalnız davetle hesap (önceki karar):** Davet beklemeden hesap açmak isteyen kişiye yol kalmıyordu.
- **Kayıtta stüdyo da açmak:** Satış platform dışında yapıldığı için kapsam dışı.

## Sonuçlar

- Giriş yüzeyine kayıt ve e-posta doğrulama ekranları eklenir.
- Backend geldiğinde kayıt için hız sınırı ve bot koruması gerekir.
