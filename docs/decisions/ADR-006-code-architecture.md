# ADR-006: Paketler ve paket sınırları

## Durum

Kabul edildi (Erkin, 2026-11-28). 2026-11-30'da [ADR-030](ADR-030-reference-fidelity.md) ile birlikte yeniden yazıldı. `apps/web` içi [ADR-026](ADR-026-frontend-folder-structure.md)'dadır.

## Bağlam

Aynı veri birden çok kabukta görünür ve backend geldiğinde sözleşme değişmemelidir.

## Karar

- `packages/contracts`: sözleşmenin tek kaynağı. Zod şemaları ve onlardan çıkan tipler, işlem tanımları, plan özellik adları ve limit anahtarları. React'e ve uygulamaya bağımlı değildir.
- `packages/ui`: shadcn + react-aria bileşenleri, tokenlar, durum bileşenleri.
- `packages/mocks`: seed, depo ve MSW işleyicileri; şemaları `contracts`'tan alır.
- **Sınırları dependency-cruiser zorlar:** packages ↛ apps; `contracts` hiçbir pakete bağlı değil; `mocks` → yalnız `contracts`; `ui` ↛ `contracts` ve `mocks`; döngü yok.
- Bu denetim oxlint, oxfmt ve knip ile aynı sınıftadır: esnetilmez.
- Kodda tanımlayıcılar ve yollar İngilizcedir; belgeler Türkçedir.

## Sonuçlar

- Backend geldiğinde API sözleşmesi `contracts`'tan beslenir.
