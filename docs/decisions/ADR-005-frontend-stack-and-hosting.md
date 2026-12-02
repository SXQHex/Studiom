# ADR-005: Frontend yığını

## Durum

Kabul edildi (Erkin, 2026-11-28). 2026-11-30'da [ADR-030](ADR-030-target-fidelity.md) ile birlikte yeniden yazıldı.

## Bağlam

Hedef HTML, CSS ve JavaScript'tir. Hedef aynı sayfaların modüler, tip güvenli ve test edilebilir bir React uygulaması olarak yazılmasıdır.

## Karar

- **Monorepo:** pnpm workspaces + Turborepo.
- **Uygulama** (`apps/web`): Vite + React; **TanStack Router** (tip güvenli, kabuk ve modül başına tembel rotalar, niyetle ön yükleme); **TanStack Query** (sunucu durumu); **TanStack Form** + **Zod**.
- **Arayüz** (`packages/ui`): react-aria-components üzerinde shadcn. Tokenlar hedefin `tokens.css` dosyasındandır.
- **Yayın:** CDN'den statik SPA ([ADR-011](ADR-011-preview-and-hosting-cloudflare.md)).
- **Performans:** kabuk ve modül başına kod bölme, niyetle ön yükleme, modül başına i18n ad alanı, hash'li dosyalar `immutable`, `index.html` taze, kendi sunucumuzdan Geist `woff2`, ilk JS için yaklaşık 150 KB gzip bütçesi. Erkin, 2026-12-02: bütçe 50 KB yükseltilerek 200 KB gzip oldu (`.size-limit.ts`). Gerekçe: her yeni adres ilk pakete yaklaşık 100 B rota kaydı ekliyor ve 150 KB Etkinlikler sayfasıyla aşıldı.
- **TypeScript tam strict:** `any`, `as any` ve örtülü `any` yok.

## Değerlendirilen seçenekler

- **Next.js:** Backend yokken SSR getirisi az. Reddedildi.
- **React Hook Form:** Router ve Query ile aynı ekosistemde kalmak için reddedildi.

## Sonuçlar

- Backend gelince yalnız ağ katmanı değişir ([ADR-007](ADR-007-mock-layer.md)).
