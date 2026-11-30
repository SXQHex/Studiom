## Ne değişti

<!-- Bir iki cümle. Hangi referans sayfası ya da hangi belge. -->

## Referans öğe listesi

Referans: `docs/reference/html/index.html` → `data-view="…"`, `app.js` satırları: …

| #   | Referanstaki öğe | Uygulamada | Not |
| --- | ---------------- | ---------- | --- |
| 1   |                  | Var / Yok  |     |

Her satır "Var" olmalıdır. "Yok" satırı ya bu PR'da düzeltilir ya da Erkin'in kararıyla `docs/reference/proposals.md` satırına bağlanır.

## Referansta olmayan şeyler

<!-- Bu PR referansta olmayan bir sayfa, öğe ya da metin ekliyorsa: Erkin'in kararının bağlantısı. Yoksa "Yok". -->

## Öneriler

<!-- Eksik ya da geliştirme önerisi varsa uygulanmaz, `docs/reference/proposals.md` dosyasına eklenir ve burada listelenir. -->

## Ekran görüntüleri

| Profil           | Referans | Uygulama |
| ---------------- | -------- | -------- |
| desktop-chromium |          |          |
| pixel-7          |          |          |
| desktop-webkit   |          |          |
| iphone-15        |          |          |

## Testler

- [ ] `pnpm check` (oxlint, oxfmt, knip, dependency-cruiser, tsc, i18next-cli) kural esnetmeden temiz
- [ ] e2e dört profilde ayrı ayrı: desktop-chromium, pixel-7, desktop-webkit, iphone-15
- [ ] visual ve a11y

## mwg kontrolü

<!-- ADR-013: aranan konular, uygulanan bulgular, kalan uyarılar. -->
