# ADR-007: Mock katmanı

## Durum

Kabul edildi (Erkin, 2026-11-28). 2026-11-30'da [ADR-030](ADR-030-reference-fidelity.md) ile birlikte yeniden yazıldı.

## Bağlam

Çizim tutarlı mock veri ve tıklanabilir akışlarla biter. Backend geldiğinde ekranlar ve sorgular değişmemelidir. Referanstaki kişi, organizasyon, seans adları ve sayılar mock verinin kaynağıdır.

## Karar

- **MSW** tarayıcıda ve Playwright'ta çalışır. Uygulama gerçek `fetch` yapar.
- **Tipli bellek içi depo** `packages/mocks` içindedir: `@msw/data`, tohumlu Faker, `contracts` şemalarıyla doğrulama. Değişiklikler oturum boyunca kalır, yenilemede seed'e dönülür.
- **Seed "şimdi"ye göre üretilir.** Ekranlarda görünen adlar, metinler ve sayılar referanstakilerle aynıdır.
- **Senaryo parametresi:** `?scenario=empty|error|slow|forbidden`. Durum ekranlarının görünümü ve metni referanstaki `durum` ve `durumlar` bölümlerindendir. Kabuğun kendini çizmek için okuduğu oturum ve yetenek uçları senaryodan etkilenmez.
- **Veri kümesi:** 1 platform; Starter (yoga) 1 merkez 97/100 üye; Pro (dans + reformer) 1 merkez 3 salon 150/250 üye; Business (dans, yoga, pilates) 3 merkez, biri `Europe/Berlin`, 300/1.250 üye; eğitmenler, personel, adaylar; dört bağlı bir kişi.
- **Hızlı giriş listesi:** mock kipinde giriş sayfasında kullanıcı listesi ve aynı listeden Playwright fixture'ı vardır. Liste referansta yoktur; [proposals](../reference/proposals.md) S10 satırında Erkin'in kararını bekler.

## Sonuçlar

- Görsel testler saati yalnız visual takımında dondurur ([ADR-009](ADR-009-testing-and-quality-gates.md)).
- Kapsam sınırı [ADR-024](ADR-024-mock-scope.md)'tedir.
