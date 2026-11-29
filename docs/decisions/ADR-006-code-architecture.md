# ADR-006: Kod mimarisi ve sınırlar

## Durum

`apps/web/src` düzeni [ADR-026](ADR-026-frontend-folder-structure.md) ile geçersiz. `packages/*` kararları geçerlidir.

## Tarih

2026-11-28

## Bağlam

Aynı veri birden çok kabukta görünüyor. Merkez sayfaları ile organizasyon gözetimindeki salt okunur kopyaları buna örnek. Seans listesi de hem Yönetim'de, hem Ben'de, hem de açık sayfada kullanılıyor. Modüller bağımsız kalmalı. Ama testleri ve çevirileri modül başına bölmek bakımı zorlaştırıyor.

## Karar

- **Katmanlar** (Feature-Sliced Design'ın sadeleştirilmiş hâli): `packages/*` → `apps/web/src/domain/<varlık>` → `apps/web/src/shells/<kabuk>/<modül>`.
  - `packages/contracts`: **sözleşmenin tek kaynağı.** Varlıkların Zod şemaları ve türetilmiş tipleri, API uç noktası tanımları (yol, istek, yanıt), plan özellik adları ve limit anahtarları burada durur. React'e ve uygulamaya bağımlı değildir. Backend geldiğinde API sözleşmesi de buradan beslenir.
  - `packages/ui`: shadcn + react-aria ilkel bileşenleri, tokenlar, durum bileşenleri (boş, hata, yükleniyor, yetkisiz, bulunamadı).
  - `packages/mocks`: seed, depo ve MSW işleyicileri. Şemaları ve uç noktaları `packages/contracts`'tan alır, kendisi şema tanımlamaz.
  - `domain/<varlık>`: people, sessions, bookings, packages, finance… Şemaları `packages/contracts`'tan alır, kendisi şema tanımlamaz. Her varlık şunları içerir: `queryOptions`, `readOnly` gibi kipleri olan ortak görünümler, ortak eylemler (yoklama, iptal) ve sadece arayüze ait form şemaları.
  - `shells/`: `platform`, `management/{center,organization}`, `me/{home,program,requests,wallet,account}`, `public`. Bir modül sayfaları ve o modüle özgü formları ve akışları taşır.
- **Modül klasöründe sadece kod bulunur.**
  - Çeviriler merkezdedir: `apps/web/locales/{tr,en}/<kabuk>-<modül>.json`. Her modül bir i18next ad alanıdır.
  - E2E testleri merkezdedir: `apps/web/e2e/<kabuk>/<modül>.spec.ts`.
  - Mock veri `packages/mocks` içinde kalır.
  - Dosya adları modül adlarını yansıtır.
- Kodda tanımlayıcılar ve yollar **İngilizcedir**, örneğin `shells/management/center`, `merkez` değil. Markdown belgeleri Türkçedir.
- **Kabuklar** Platform, Yönetim ve Ben'dir; koddaki adları `platform`, `management` ve `me`.
- **Bir kayıt türünü anlatan modülün adı çoğuldur** (`organizations`, `centers`, `subscriptions`), tek kaydın sayfası tekildir.
- **Sınırları CI'da dependency-cruiser zorlar:**
  - domain ↛ shells
  - bir kabuk ↛ başka bir kabuk (`management/center` ↔ `management/organization` dahil)
  - modül ↛ kardeş modül
  - döngü yok
  - packages ↛ apps
  - paketler arası yön: `contracts` hiçbir pakete bağımlı değildir; `mocks` → `contracts`; `ui` → `contracts` yasak (ui iş verisini bilmez)

  Bu denetim oxlint, oxfmt ve knip ile aynı "esnetilmez" sınıftadır.

## Değerlendirilen alternatifler

- **Test ve çevirileri modülün yanında tutmak:** Bakım nedeniyle reddedildi. Çevirmen ve Playwright yapılandırması tek yerde çalışıyor.
- **Sadece oxlint `no-restricted-imports`:** Katman ve kardeş modül kurallarını genel olarak ifade edemiyor.
- **Her kabuk için ayrı workspace paketi:** Sadece paket düzeyinde çalışıyor ve ağır.
- **`me/{user,instructor}` ayrımı:** Reddedildi, Ben kabuğunun sayfaları iki rolü birlikte taşıyor.

## Sonuçlar

- Bir modülü kaldırmak üç yerde aynı adı silmek demektir: kod, locales ve e2e.
- Domain görünümleri sayesinde tahminen 15-20 ekranlık çift iş önlenir.
