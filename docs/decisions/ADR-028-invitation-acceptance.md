# ADR-028: Davet kabulü

## Durum

Kabul edildi (Erkin, 2026-11-29). 2026-11-30'da [ADR-030](ADR-030-reference-fidelity.md) ile birlikte yeniden yazıldı. Referanstaki `a-davet` ve `a-davet-bitti` ekranlarından farklıdır; fark [proposals](../reference/proposals.md) S7 satırında Erkin'in kararını bekler. Karar gelene kadar bu ADR kodun bugünkü davranışını anlatır.

## Bağlam

Davet bağlantısını açan ekran, adresin hesabı olup olmadığını, davetin kime gittiğini ya da süresini bağlantıyı bulan herkese açabilir. Referans ise stüdyo adını, rolü ve adresi gösterir ve parolayla kabul eder.

## Karar

- **Kabul için hesap şarttır.** Davet ekranı parola ya da ad istemez.
- **Ekran davetin içeriğini okumaz.** Oturum yoksa **Giriş yap** ve **Hesap oluştur** görünür.
- **Oturum açıksa** kişi kendi e-postasını ve adını görür; **Daveti kabul et** ve **Başka hesapla giriş yap** vardır.
- **Kabul sonucu tek tiptir.** Süresi dolmuş, kullanılmış, bilinmeyen ya da başka adrese gitmiş davet aynı **Davet kullanılamıyor** uyarısını ve **Bağlantı hakkında yardım** bağlantısını gösterir (`/auth/invite-expired`).
- **Giriş ve kayıttan davete dönülür** (`?invite=` jetonu).
- **Bir kişi bir hesaptır;** davetli adresle kayıt bekleyen kişi kaydını devralır.
- **Kullanım şartları kayıt ekranında kabul edilir** (Erkin, 2026-11-29).

## Sonuçlar

- S7 kararı referans yönünde çıkarsa ekran ve `auth_invitation_accept_v1` işlemi referanstaki forma göre yeniden yazılır.
