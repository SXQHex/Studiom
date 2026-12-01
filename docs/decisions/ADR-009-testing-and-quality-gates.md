# ADR-009: Test takımları ve kalite kapıları

## Durum

Kabul edildi (Erkin, 2026-11-28; dört profil kuralı 2026-11-30). Yeniden yazıldı: 2026-11-30 ([ADR-030](ADR-030-target-fidelity.md) ile), 2026-12-01 (Erkin'in S2, S3, S5, S6 ve S10 kararları, [proposals](../target/proposals.md)).

## Bağlam

Testler dört profilde ayrı ayrı hazırlanır: Desktop Chromium, Pixel 7, Desktop WebKit, iPhone 15. Her sayfanın hedefle aynı olduğu dört profilde gösterilmelidir.

## Karar

| Takım         | Ne                                                                                                                                | Profil                                     | Dil / tema                              |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | --------------------------------------- |
| **e2e**       | Her sayfa ve eylem; `?scenario=` ile dört durum; yetki ve plan kapıları                                                           | 4 profil, her biri ayrı Playwright projesi | tr, koyu                                |
| **visual**    | Her sayfa × dört durum; saat dondurulur; yalnız mock                                                                              | 4 profil, her biri ayrı taban              | tr, koyu; temsilci sayfalar açık ve RTL |
| **e2e-smoke** | Kabuk başına bir akış                                                                                                             | Desktop Chromium                           | en, açık, RTL klavye                    |
| **fidelity**  | Hedefte karşılığı olan her sayfa ve sekme hedefle: yapı ve bölge pikselleri; kapsamı [`fidelity.md`](../target/fidelity.md)'dedir | 4 profil, her biri ayrı Playwright projesi | tr, koyu                                |
| **a11y**      | Her sayfada `@axe-core/playwright`                                                                                                | Desktop Chromium                           | tr, koyu ve açık                        |

- Testler oturumu giriş ekranından geçmeden mock oturum yardımcısıyla açar ([ADR-007](ADR-007-mock-layer.md)).
- Bir profilde geçen test başka profilin yerine sayılmaz. Profile özgü fark (dokunma, klavye, ekran genişliği) o profilin testinde yazılır.
- Görsel tabanlar yalnız CI'da, resmî Playwright Docker imajında üretilir ([ADR-014](ADR-014-visual-baseline-approval.md)).
- **CI kapıları (esnetilmez):** oxlint, oxfmt, knip, dependency-cruiser, `tsc --noEmit`, i18next-cli, RTL sınıf denetimi, boyut bütçesi, yukarıdaki takımlar.
- Sürümden önce gerçek Safari (macOS) ve iOS Simulator'da elle kontrol listesi çalışır.

## Sonuçlar

- PR'da dört profil koşar; CI'ın buna hizalanması [`tasks/todo.md`](../../tasks/todo.md) R02 görevidir.
- e2e takımları ileride gerçek backend üzerinde de kullanılır.
