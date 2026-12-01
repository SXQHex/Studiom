# ADR-002: Yan panel ve menüler

## Durum

Kabul edildi (Erkin, 2026-11-28). Yeniden yazıldı: 2026-11-30 ([ADR-030](ADR-030-target-fidelity.md) ile), 2026-12-01 (Erkin'in S1, S2, S3, S4, S5 ve S14 kararları, [proposals](../target/proposals.md)). ADR-030'un istisnasıdır: bu ADR yan paneli, menüyü ve menü öğelerinin hangi sayfayı açtığını belirler; sayfa gövdesini belirlemez.

## Bağlam

Hedefin yan paneli tek bir yönetici menüsüdür. Erkin yan paneli kabuk, modül ve sayfa düzenine göre kurmaya karar verdi. Menü hedefle karşılaştırılmadığı için bir hedef sayfasının sekmeleri menüde ayrı sayfalar olabilir; her sayfanın gövdesi hedefteki karşılığıdır.

## Karar

1. **Modül = yetki birimi.** Modülü gören bütün sayfalarını görür. İçerideki kısıtlar eylem (düğme) düzeyindedir.
2. **Menü öğesi bir adrestir.** Her menü öğesi bir sayfa açar ve sayfa tek veri kümesi gösterir.
3. **Sekmeli hedef sayfaları menüde ayrı sayfalardır.** Hedefteki `finans`, `merkezler`, `studyo` ve `paketler` sayfalarının her sekmesi uygulamada ayrı bir menü sayfasıdır. Sayfanın gövdesi o sekmenin içeriğidir; hedefin sekme çubuğu uygulamada yoktur. Sekme → sayfa eşlemesi [page-map](../target/page-map.md)'tedir.
4. **Ben kabuğu birleşik sayfalardan oluşur.** Hedefin üye sayfaları (Dersler, Rezervasyonlarım, Haklarım, Özel ders, Bildirimler, Hesabım) ve eğitmen sayfaları (Bugün, Programım, Seans yoklaması, Hakedişim) aşağıdaki Ben menüsünde birleşir. Hedefteki her işlev bu sayfalarda hedefin bileşenleriyle bulunur; işlev → sayfa eşlemesi [page-map](../target/page-map.md)'tedir.
5. **Alt menü tek seviyedir.**
6. **Merkez grubu tek merkezin verisini gösterir;** merkezler arası işler Organizasyon grubundadır ([ADR-003](ADR-003-permission-model.md)).
7. **Organizasyon sayfalarında merkez bir süzgeçtir** (`?center=`). Önbellek anahtarı `org + sayfa + merkez`.
8. **Plan dışı modüller gizlenir**, kilitli gösterilmez.
9. **Masaüstünde** modül şeridi ve modülün sayfa paneli vardır. **Telefonda** Ben kabuğunda modüller alt çubukta, sayfalar üstte yatay listededir; Yönetim kabuğu [ADR-027](ADR-027-management-shell-phone.md)'dedir.

### Menüler

Erkin'in kabul ettiği menüler aşağıdadır. Her öğenin açtığı hedef sayfası ya da sekmesi [page-map](../target/page-map.md)'tedir.

- **Yönetim › Merkez grubu:**
  - Bugün
  - Program: Takvim, Etkinlikler, Özel seans talepleri, Bekleme listeleri
  - Kişiler: Üyeler, Davetler ve hesaplar, Adaylar, Başvurular, Gelen kutusu
  - Satış: Paket fiyatları, Satışlar ve tahsilat, Borçlar, Hakediş
  - Merkez: Ekip, Salonlar, Kapanışlar, Raporlar, Denetim, Ayarlar
- **Yönetim › Organizasyon grubu:**
  - Tanımlar: Disiplinler, Paketler, Çalışma takvimi, Şablonlar ve hatırlatmalar, Belgeler, Politikalar, Otomasyon
  - Gözetim: İstisnalar, Kişiler, Takvim, Rezervasyonlar, Finans, Raporlar, Denetim; salt okunur ve merkez süzgeçli; tek merkezli organizasyonda merkez bağı olan kişiye gizlenir
  - Organizasyon: Genel bakış, Profil ve marka, Merkezler, Başvurular ([ADR-029](ADR-029-organization-applications.md)), Ekip, Güvenlik, Abonelik ve faturalar, Sahiplik ve kapatma
  - Merkezler arası sayfalar (Merkezler, Hesaplaşma, Birleşik rapor) yalnız Business planında görünür ([ADR-010](ADR-010-plan-capabilities-as-data.md))
- **Ben:** Ana sayfa, Program (Benimkiler / Verdiklerim / Tümü), Talepler (yalnız eğitmen), Cüzdan, Hesabım

### Hedefte karşılığı olmayan sayfalar

Organizasyon genel bakış, Güvenlik, Abonelik ve faturalar, Sahiplik ve kapatma, Çalışma takvimi, Şablonlar ve hatırlatmalar, Gözetim sayfaları ve Merkez grubundaki Bekleme listeleri menüde kalır. Bu sayfalar Ayarlar ile birlikte çizimin en sonunda, hedefin bileşenleri ve görünümüyle çizilir ve hedef uyum testinin dışındadır ([`fidelity.md`](../target/fidelity.md)). Ayarlar'da organizasyon ve merkez ayarlarının nasıl ayrılacağı Ayarlar'ın sırası geldiğinde Erkin'le konuşulur.

## Sonuçlar

- Menü ile [page-map](../target/page-map.md) aynı adresleri taşır.
- Menüye hedefte karşılığı olmayan yeni bir sayfa eklenmeden önce Erkin'e sorulur ([ADR-030](ADR-030-target-fidelity.md)).
