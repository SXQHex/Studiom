# ADR-026: `apps/web` klasör yapısı

## Durum

Kabul edildi (Erkin, 2026-11-29). Yeniden yazıldı: 2026-11-30 ([ADR-030](ADR-030-target-fidelity.md) ile), 2026-12-01 (Erkin'in S1 kararı, [proposals](../target/proposals.md)).

## Bağlam

Bir modülün kodu tek klasörde okunmalıdır. Monorepo düzeni [ADR-006](ADR-006-code-architecture.md)'dadır.

## Karar

- **`apps/web/src`:**
  - `app/`: giriş noktası, router (`app/routes`), provider'lar.
  - `components/layouts/`: kabuk düzenleri `management`, `me`.
  - `features/<modül>/`: `api/` (sorgular, şemalar, tipler), `components/`, `pages/`.
  - `lib/`: modülden bağımsız yardımcılar.
- `apps/web/locales/{tr,en}` ve `apps/web/e2e` `src` dışındadır.
- **Feature'lar arası yalnız dışa açılan parçalar** (`api`, `pages`) kullanılır; `components` feature'ın içinde kalır; `pages` yalnız router'dan girilir; feature'lar `app`'i bilmez; `lib` uygulama koduna bağlanmaz. Bunu dependency-cruiser zorlar.
- **Adlandırma:** modül adları çoğul, tek kaydın sayfası tekil; tanımlayıcı ve yollar İngilizce; terimler [sözlükte](../glossary.md).
- Hedef sayfası kodda bir `pages/` dosyasıdır; dosya adı sayfanın İngilizce adıdır, `data-view` adı [page-map](../target/page-map.md)'te durur.

## Değerlendirilen seçenekler

- **`domain` + `shells` iki katmanı:** modülün kodu iki ağaca bölünüyordu. Reddedildi.
- **Çeviri ve testi modülün yanında tutmak:** çevirmen ve Playwright yapılandırması tek yerde çalışıyor. Reddedildi.

## Sonuçlar

- Bir modülü kaldırmak `features/<modül>`, çevirisi ve e2e testini silmektir.
