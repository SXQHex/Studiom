# ADR-028: Davet kabulü

## Durum

Kabul edildi (Erkin, 2026-11-29). Yeniden yazıldı: 2026-11-30 ([ADR-030](ADR-030-target-fidelity.md) ile), 2026-12-01 (Erkin'in S7 kararı, [proposals](../target/proposals.md)).

## Bağlam

Organizasyon bir kişiyi eğitmen, personel ya da üye olarak davet eder. Davet bağlantısını açan kişi kimin, hangi rolle ve hangi adrese davet edildiğini görmeli ve daveti tek ekranda kabul edebilmelidir. Ekranlar hedefteki `a-davet` ve `a-davet-bitti` bölümleridir.

## Karar

- **Davet ekranı davetin içeriğini gösterir** (`/auth/invite`): stüdyonun adı, rol ve davetin gittiği e-posta adresi. Yerleşim ve metinler hedefteki `a-davet` bölümündendir.
- **Kabul formu hedeftekidir:** Ad soyad, Parola ve kullanım şartları kutusu; düğme **Daveti kabul et**. E-posta davetten gelir ve değiştirilemez. Parola kuralı [ADR-022](ADR-022-self-sign-up.md)'dedir.
- **Süresi dolmuş davet ayrı ekrandır** (`/auth/invite-expired`): hedefteki `a-davet-bitti`, "Davetin süresi dolmuş" başlığı, **Stüdyoya haber ver** ve **Girişe dön** düğmeleriyle.
- **Kullanılmış davet** "Bu davet zaten kabul edildi, giriş yap" der ve giriş bağlantısı verir. **Bilinmeyen jeton** "Davet kullanılamıyor" der.
- **Davet adresinin hesabı varsa** kişi giriş yapar ve davete döner (`?invite=` jetonu).
- **Bir kişi bir hesaptır;** davetli adresle kayıt bekleyen kişi kaydını devralır.
- **Kullanım şartları** kayıt ve davet ekranlarında kabul edilir.

## Sonuçlar

- Kabul işlemi (`auth_invitation_accept_v1`) ad, parola ve şart onayını alır.
