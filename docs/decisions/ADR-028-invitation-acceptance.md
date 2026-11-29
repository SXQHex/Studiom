# ADR-028: Davet kabulü

## Durum

Kabul edildi. [ADR-004](ADR-004-domain-model-decisions.md)'ün "Google ile giriş davetle oluşmuş bir hesaba bağlanır" ve [ADR-022](ADR-022-self-sign-up.md)'nin "Organizasyon bağı yalnız davetle oluşur, davet hesabı açar" varsayımlarının davet ekranı kısmının yerine geçer. Referans çizimdeki `a-davet` formu (ad, parola, şartlar) artık yok.

## Tarih

2026-11-29

## Bağlam

Davet bağlantısını açan kişi hakkında ekran bir şey söylememeli: adresin hesabı olup olmadığı, davetin kime gittiği ya da süresinin dolup dolmadığı bağlantıyı bulan herkese açılmış olur. Supabase Auth'ta da böyle: `inviteUserByEmail` hesap daveti gönderir ve adresin hesabı varsa `email_exists` ile reddeder; organizasyon üyeliğini uygulama kendi davet kaydıyla taşır.

## Karar

- **Kabul için hesap şarttır.** Davet ekranı parola ya da ad istemez. Hesap, giriş ve kayıt ekranlarında açılır; davet yalnız o hesaba erişim bağlar.
- **Ekran davetin içeriğini okumaz.** Oturum yoksa yalnız **Giriş yap** ve **Hesap oluştur** görünür. Davetin organizasyonu, rolü, adresi ya da süresi ekranda yoktur.
- **Oturum açıksa** kişi kendi e-postasını ve adını görür. **Daveti kabul et** ve **Başka hesapla giriş yap** (çıkış yapıp girişe döner) seçenekleri vardır.
- **Kabul sonucu tek tiptir.** Süresi dolmuş, kullanılmış, bilinmeyen ya da başka adrese gönderilmiş davetin hepsi aynı **Davet kullanılamıyor** uyarısını ve **Bağlantı hakkında yardım** bağlantısını (`auth/invite-expired`) gösterir. Başarıda aynı ekranda **Davet kabul edildi** ve **Hesabıma git** görünür.
- **Giriş ve kayıttan davete dönülür.** `auth/login?invite=` ve `auth/signup?invite=` jetonu taşır; parola, ikinci doğrulama, Google ve kayıt sonrası e-posta doğrulaması aynı sekmede davete döner. Başka sekmede devam eden kişi davet bağlantısını yeniden açar.
- **Bir kişi bir hesaptır** ([ADR-001](ADR-001-shell-and-binding-model.md)). Davetli adresle kayıt, o adres için bekleyen kişi kaydını devralır; ikinci kayıt açılmaz.
- **Süre:** davet 7 gün geçerlidir (ADR-022).
- **Kullanım şartları kayıt ekranında kabul edilir** (depo sahibi, 2026-11-29). Parola formunda zorunlu bir onay kutusu vardır; "Google ile kayıt ol" aynı kutuyu denetler, işaretsiz kalırsa hesap açılmaz. Bu, `signup-02` bloğuna eklenen tek alandır (ADR-022: bloktan sapma sahibin onayıyla). Davetle gelen de buradan geçer. Şartlar bağlantısı `/terms` adresine yeni sekmede gider ve sayfa yazılana kadar 404 verir.

## Mock kipi

`auth/invite?token=ornek-davet` (Yaren Acar, hesabı yok, Ritim), `hesapli-davet` (Ece Şahin, hesabı var, Nefes Yoga) ve `suresi-dolmus-davet`. Kabul `auth_invitation_accept_v1` ile yapılır, yanıt oturumu ve açılan bağı taşır.

## Sonuçlar

- `invitationGet` ve parolalı `invitationAccept` kaldırıldı; kabul oturumlu ve parolasızdır, `signOut` işlemi eklendi.
- Backend geldiğinde davet e-postasını Supabase'in hesap daveti değil, uygulamanın davet kaydı gönderir; Supabase yalnız hesabı doğrular.
