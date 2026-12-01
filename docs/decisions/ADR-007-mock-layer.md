# ADR-007: Mock katmanı

## Durum

Kabul edildi (Erkin, 2026-11-28). Yeniden yazıldı: 2026-11-30 ([ADR-030](ADR-030-target-fidelity.md) ile), 2026-12-01 (Erkin'in S10, S13 ve S14 kararları, [proposals](../target/proposals.md)).

## Bağlam

Çizim tutarlı mock veri ve tıklanabilir akışlarla biter. Backend geldiğinde ekranlar ve sorgular değişmemelidir. Hedefteki kişi, organizasyon, seans adları ve sayılar mock verinin kaynağıdır. Para birimi, saat dilimi ve yerel ayar kuralları da hedefin sayılarını bozmadan denenebilmelidir.

## Karar

- **MSW** tarayıcıda ve Playwright'ta çalışır. Uygulama gerçek `fetch` yapar.
- **Tipli bellek içi depo** `packages/mocks` içindedir: `@msw/data`, tohumlu Faker, `contracts` şemalarıyla doğrulama. Değişiklikler oturum boyunca kalır, yenilemede seed'e dönülür.
- **Seed "şimdi"ye göre üretilir.** Ekranlarda görünen adlar, metinler ve sayılar hedeftekilerle aynıdır.
- **Senaryo parametresi:** `?scenario=empty|error|slow|forbidden`. Durum ekranlarının görünümü ve metni hedefteki `durum` ve `durumlar` bölümlerindendir. Kabuğun kendini çizmek için okuduğu oturum ve yetenek uçları senaryodan etkilenmez.
- **Varsayılan veri kümesi:**
  - Hedefin stüdyosu **Örnek Dans Stüdyosu**: Moda Merkez, Bostancı Şube ve Beşiktaş Şube; üçü de İstanbul'da ve lira ile çalışır. Moda'da 12 adlı üye, Bostancı'da 84, Beşiktaş'ta 61 üye vardır. Altı eğitmenden biri, Selma Ercan, pasiftir ([ADR-004](ADR-004-domain-model-decisions.md)). Değerler hedefin `app.js` dizilerinden `pnpm target:data` ile alınır.
  - Örnek Dans Stüdyosu üç merkezi olduğu için Business planındadır ve arayüzde plan rozeti "İşletme" görünür ([ADR-010](ADR-010-plan-capabilities-as-data.md)).
  - Ayrıca Starter (yoga) 1 merkez 97/100 üye; Pro (dans + reformer) 1 merkez 3 salon 150/250 üye; deneme ve askıdaki birer organizasyon; eğitmenler, personel, adaylar; dört bağlı bir kişi.
- **Berlin senaryosu:** ayrı bir mock senaryosudur. Varsayılan veriye `Europe/Berlin` saat diliminde, euro ile çalışan bir merkez ekler. Geliştirici panelinde "Senaryo: Berlin" seçilerek açılır; testler aynı senaryoyu bir parametreyle yükler. Para birimi, saat dilimi ve yerel ayar testleri bu senaryoyla koşar; varsayılan veri kümesi ve hedef sayıları değişmez.
- **Örnek kullanıcılarla hızlı giriş** yalnız mock kipinde açılan geliştirici panelindedir; giriş sayfasında kullanıcı listesi yoktur. Playwright oturumu giriş ekranından geçmeden bir mock oturum yardımcısıyla açar.

## Sonuçlar

- Görsel testler saati yalnız visual takımında dondurur ([ADR-009](ADR-009-testing-and-quality-gates.md)).
- Kapsam sınırı [ADR-024](ADR-024-mock-scope.md)'tedir.
