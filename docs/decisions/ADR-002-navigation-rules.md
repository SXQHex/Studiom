# ADR-002: Yan panel ve menüler

## Durum

Kabul edildi (Erkin, 2026-11-28). 2026-11-30'da [ADR-030](ADR-030-reference-fidelity.md) ile birlikte yeniden yazıldı. ADR-030'un tek istisnasıdır: bu ADR yalnız yan paneli ve menüyü belirler, sayfa gövdesini belirlemez.

## Bağlam

Referansın yan paneli tek bir yönetici menüsüdür. Erkin yan paneli kabuk, modül ve sayfa düzenine göre kurmaya karar verdi. Sayfanın kendisi referanstır.

## Karar

1. **Modül = yetki birimi.** Modülü gören bütün sayfalarını görür. İçerideki kısıtlar eylem (düğme) düzeyindedir.
2. **Menü öğesi bir adrestir.** Menü bir referans sayfasını açar. Referans sayfası sekmeleriyle birlikte tek adrestir. Bir referans sayfasını birden çok menü öğesine bölmek ya da birkaç sayfayı tek öğede birleştirmek sapmadır ([proposals](../reference/proposals.md) S3, S4, S5).
3. **Alt menü tek seviyedir.**
4. **Organizasyon sayfalarında merkez bir süzgeçtir** (`?center=`). Önbellek anahtarı `org + sayfa + merkez`.
5. **Plan dışı modüller gizlenir**, kilitli gösterilmez.
6. **Masaüstünde** modül şeridi ve modülün sayfa paneli vardır. **Telefonda** Platform ve Ben kabuklarında modüller alt çubukta, sayfalar üstte yatay listededir; Yönetim kabuğu [ADR-027](ADR-027-management-shell-phone.md)'dedir.

### Menüler

Erkin'in kabul ettiği menüler aşağıdadır. Her öğenin açtığı referans sayfası [page-map](../reference/page-map.md)'tedir.

- **Yönetim › Merkez grubu:**
  - Bugün
  - Program: Takvim, Etkinlikler, Özel seans talepleri, Bekleme listeleri
  - Kişiler: Üyeler, Adaylar, Başvurular, Gelen kutusu
  - Satış: Paket fiyatları, Satışlar ve tahsilat, Borçlar, Hakediş; Business'ta ayrıca Mutabakat
  - Merkez: Ekip, Salonlar, Kapanışlar, Raporlar, Denetim, Ayarlar
- **Yönetim › Organizasyon grubu:**
  - Tanımlar: Disiplinler, Paketler, Çalışma takvimi, Şablonlar ve hatırlatmalar, Belgeler, Politikalar, Otomasyon
  - Gözetim: İstisnalar, Kişiler, Takvim, Rezervasyonlar, Finans, Raporlar, Denetim; salt okunur ve merkez süzgeçli; tek merkezli organizasyonda merkez bağı olan kişiye gizlenir
  - Organizasyon: Genel bakış, Profil ve marka, Merkezler, Başvurular ([ADR-029](ADR-029-organization-applications.md)), Ekip, Güvenlik, Abonelik ve faturalar, Sahiplik ve kapatma
- **Ben:** Ana sayfa, Program (Benimkiler / Verdiklerim / Tümü), Talepler (yalnız eğitmen), Cüzdan, Hesabım
- **Platform:** Genel bakış; Kiracılar (Organizasyonlar, Denemeler, Askıdakiler); Abonelik (Planlar ve fiyatlar, Abonelikler, Faturalar ve iadeler); Destek (Talepler, Destek oturumları kaydı, Duyurular); Sistem (Platform ekibi, Platform denetim kaydı, Ayarlar)

Bir menü öğesinin açtığı sayfa referansta yoksa ya da bir referans sayfasının yalnız bir kısmını gösteriyorsa bu fark [proposals](../reference/proposals.md) S1–S5 satırlarındadır. Karar gelene kadar menü değişmez; öğenin açtığı sayfa gövdesi referanstır.

## Sonuçlar

- Menü ile [page-map](../reference/page-map.md) aynı adresleri taşır.
- Menünün bir öğesi referansta yoksa öğe S2 satırına yazılır.
