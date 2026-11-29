# ADR-026: apps/web klasör yapısı

## Durum

Kabul edildi. [ADR-006](ADR-006-code-architecture.md)'nın `apps/web/src` düzenini geçersiz kılar. ADR-006'nın `packages/*` kararları geçerlidir.

## Tarih

2026-11-29

## Bağlam

ADR-006 `apps/web/src` içini `domain/<varlık>` ve `shells/<kabuk>/<modül>` olarak iki katmana böldü. Aynı modülün parçaları iki yere dağıldı. Depo sahibi `apps/web` içi için daha düz, modül merkezli bir yapı onayladı. Monorepo düzeni değişmez.

## Karar

- **`apps/web/src`:**
  - `app/`: giriş noktası, router ve provider'lar.
  - `components/layouts/`: kabuk düzenleri `platform`, `management` ve `me`.
  - `features/<modül>/`:
    - `api/`: sorgular, Zod şemaları ve tipler.
    - `components/`: modüle ait bileşenler.
    - `pages/`: modülün sayfaları.
  - `lib/`: modülden bağımsız yardımcılar.
- `apps/web/locales/{tr,en}` ve `apps/web/e2e` `src` dışında, ayrı kalır.
- **`shells` ve `domain` katmanları kalkar.** Birden çok kabukta görünen bir varlık görünümü ilgili feature'a girer.
- **Feature'lar arası yalnız dışa açılan parçalar kullanılır.** Bir feature başka bir feature'ın iç dosyasına erişmez. Bunu CI'da dependency-cruiser zorlar.
- **Adlandırma:**
  - Kabukların koddaki adları `platform`, `management` ve `me`.
  - Modül adları çoğuldur (`centers`, `organizations`). Tek kaydın sayfası tekildir.
  - Tanımlayıcılar ve yollar İngilizcedir.
  - Yeni terim türetilmez. Terimler [sözlükte](../glossary.md) durur.
- oxlint, oxfmt, knip ve dependency-cruiser esnetilmez.

## Değerlendirilen alternatifler

- **ADR-006'daki `domain` + `shells` düzeni:** Bir modülün kodu iki ağaca bölünüyordu. Reddedildi.
- **Çeviri ve testleri modülün yanında tutmak:** ADR-006'daki gerekçeyle reddedildi. Çevirmen ve Playwright yapılandırması tek yerde çalışıyor.

## Sonuçlar

- Bir modül tek klasörde okunur. Kaldırmak için `features/<modül>`, çevirisi ve e2e testi silinir.
- **Taşıma bu ADR'la yapılmaz.** Mevcut kod #21 ve #24 birleştikten sonra ayrı bir PR'da yeni yapıya taşınır. `apps/web` için dependency-cruiser kuralları da o PR'da güncellenir. O zamana kadar kod ADR-006 düzenindedir.
