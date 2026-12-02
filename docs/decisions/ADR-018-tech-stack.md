# ADR-018: Teknoloji yığını

## Durum

Kabul edildi (Erkin, 2026-11-28). Yeniden yazıldı: 2026-11-30 ([ADR-030](ADR-030-target-fidelity.md) ile), 2026-12-01 (Erkin'in S9 kararı, [proposals](../target/proposals.md)).

## Bağlam

[ADR-017](ADR-017-use-proven-solutions.md) her işte kanıtlanmış çözümü ister. Bu ADR büyük kütüphaneleri seçer ve [ADR-005](ADR-005-frontend-stack-and-hosting.md)'i tamamlar. Sürümler seçim günündeki kararlı sürümlerdir; güncel sürümün kaynağı `package.json`'dır. "İndirme" npm'in haftalık sayısıdır.

## Karar

İskelet resmî komuttan gelir: `pnpm dlx shadcn@latest init --base aria --template vite --monorepo --rtl --name studiom`; stil `vega`'dır ([ADR-025](ADR-025-vega-style.md)). Lint ve biçim oxlint ve oxfmt'tir.

### Uygulama

| İş                          | Seçim (sürüm)                                                                                         | İndirme       | Resmî kurulum                                                            | Alternatif                                |
| --------------------------- | ----------------------------------------------------------------------------------------------------- | ------------- | ------------------------------------------------------------------------ | ----------------------------------------- |
| Monorepo                    | pnpm 12.23.0, Turborepo 2.11.13                                                                       | 46 Mn (turbo) | iskeletle gelir                                                          | Nx                                        |
| Derleme                     | Vite 8.4.0, React 19.3.1, TypeScript 7.0.2                                                            | 275 Mn (vite) | iskeletle gelir                                                          | Next.js (ADR-005'te elendi)               |
| Bileşenler                  | shadcn 4.23.1 (React Aria), react-aria-components 1.22.1                                              | 8 Mn (RAC)    | `shadcn add <ad> -c apps/web`                                            | Radix ya da Base UI tabanı                |
| Stil ve ikon                | Tailwind 4.3.5, lucide-react 1.82.0, Geist (`@fontsource-variable/geist`)                             | 179 Mn        | iskelet; `pnpm add`                                                      | –                                         |
| Tema                        | next-themes 0.4.6 (shadcn Sonner ile gelir)                                                           | 33 Mn         | `pnpm add next-themes`                                                   | shadcn belgesindeki ThemeProvider kopyası |
| Bildirim, boş ve yükleniyor | shadcn `sonner`, `empty`, `skeleton`                                                                  | –             | `shadcn add`                                                             | –                                         |
| Yönlendirme                 | TanStack Router 1.170.46                                                                              | 28 Mn         | `pnpm add @tanstack/react-router`, `pnpm add -D @tanstack/router-plugin` | React Router                              |
| Sunucu durumu               | TanStack Query 5.108.4                                                                                | 87 Mn         | `pnpm add @tanstack/react-query`                                         | SWR                                       |
| Form ve şema                | TanStack Form 1.33.6, Zod 4.6.7, shadcn `field`                                                       | 6 Mn / 450 Mn | `pnpm add @tanstack/react-form zod`                                      | React Hook Form                           |
| Tablo                       | shadcn `table` (React Aria); gerektiğinde TanStack Table 9.3.1                                        | 36 Mn         | `shadcn add table`                                                       | AG Grid                                   |
| Haftalık takvim             | **FullCalendar 7.1.5** (MIT, ücretsiz sürüm), kendi teması                                            | 2,8 Mn        | `pnpm add`                                                               | react-big-calendar, Syncfusion            |
| Sürükle bırak               | React Aria içindeki DnD                                                                               | –             | ek paket yok                                                             | dnd-kit                                   |
| Grafik                      | shadcn `chart` (Recharts 3.11.2)                                                                      | 66 Mn         | `shadcn add chart`                                                       | ECharts                                   |
| Tarih                       | `@internationalized/date`, `Intl`; FullCalendar için `temporal-polyfill`                              | 25 Mn         | bileşenlerle gelir                                                       | date-fns                                  |
| i18n                        | i18next 27.2.10, react-i18next 18.0.3, i18next-cli 1.95.7, dil algılama ve tembel yükleme eklentileri | 36 Mn         | `pnpm add i18next react-i18next`, `i18next-cli init`                     | Lingui, Paraglide                         |
| Mock                        | MSW 3.0.8, `@msw/data` 1.1.9, Faker 10.6.0                                                            | 34 Mn (msw)   | `msw init public --save`                                                 | Mirage                                    |

Formlar `useAppForm` ile yazılır (`apps/web/src/components/forms/app-form.ts`): değerler TanStack Form'da durur, şema Zod'dur, alanlar shadcn `Field` ve `@workspace/ui` kutularına bağlıdır, form öğesi `@workspace/ui` `Form`'dur. Kişinin değer girmediği formlar (yalnız onay düğmesi olanlar) doğrudan `Form` kullanır (2026-12-02).

### Kalite, test ve yayın

| İş                     | Seçim (sürüm)                                                                  | Resmî kurulum                                  | Not                                              |
| ---------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------- | ------------------------------------------------ |
| E2E ve erişilebilirlik | Playwright 1.65.1, `@axe-core/playwright`                                      | `pnpm create playwright`                       | ADR-009                                          |
| Birim testi            | Vitest 5.1.2, Testing Library                                                  | `pnpm add -D vitest`                           | –                                                |
| Lint ve biçim          | oxlint 1.95.0 (+tsgolint), oxfmt 0.80.0                                        | `oxlint --init`, `oxfmt --init`                | –                                                |
| Kullanılmayan kod      | knip 6.49.0                                                                    | `pnpm create @knip/config`                     | –                                                |
| Katman sınırları       | dependency-cruiser 18.9.0                                                      | `depcruise --init`                             | ADR-006                                          |
| RTL sınıf denetimi     | eslint-plugin-better-tailwindcss (oxlint eklentisi olarak)                     | oxlint `jsPlugins`                             | `enforce-logical-properties`, ADR-008            |
| Boyut bütçesi          | size-limit 14.3.0                                                              | `pnpm add -D size-limit @size-limit/file`      | elle yazılan betiğin yerine                      |
| CI                     | GitHub Actions; `re-actors/alls-green`, `stefanzweifel/git-auto-commit-action` | `gh actions-lock`                              | elle yazılan adımların yerine; ADR-014, 015, 016 |
| Güvenlik               | actionlint, zizmor, CodeQL, secret scanning, Dependabot                        | kurulu                                         | ADR-015                                          |
| Yayın                  | Cloudflare Workers Builds, wrangler, `@cloudflare/vite-plugin`                 | `pnpm add -D @cloudflare/vite-plugin wrangler` | ADR-011                                          |

### Mock verisi

Ağ katmanı MSW, depo `@msw/data`, veri üretimi tohumlu Faker'dır ([ADR-007](ADR-007-mock-layer.md)). Mirage JS, json-server, TanStack DB, Dexie, Prism ve `zod-schema-faker` incelendi; ya bakımı durmuş, ya ayrı süreç ya da OpenAPI belgesi istiyor, ya da ekranlar arası tutarlı veri üretmiyor.

## Bilinen sınırlar

- **Takvim:** hedefteki takvim davranışı hedeftir. FullCalendar sürükleme, boyutlandırma, sürükleyerek oluşturma, `Europe/Berlin` dilimi ve Türkçe yerel ayarı karşılar.
- **Klavyeyle taşıma:** FullCalendar'da hazır klavye taşıması yoktur ([açık talep](https://github.com/fullcalendar/fullcalendar/issues/2535)). Hedefteki Shift+ok ile taşıma FullCalendar üzerine bir tuş işleyicisiyle yazılır; her taşıma ekran okuyucuya duyurulur. Seans düzenleme formu da taşımanın erişilebilir yolu olarak kalır.
- **Izgaranın rolleri:** FullCalendar ızgarayı tablo semantiğiyle yazar; hedefin ızgarası rolsüzdür. Erkin, 2026-12-01: FC kendi semantiğiyle kalır, hedef uyum testinin yapı kapısı ızgaranın rollerini saymaz; ızgara piksel kapısında hedefle karşılaştırılır ([proposals](../target/proposals.md) S15).
- **Syncfusion Scheduler denemesi:** bütün ekranlar bittikten sonra ayrı bir iş olarak, takvim sayfasının yanında `/calendar1` adresindeki paralel bir sayfada denenir. FullCalendar'dan geçiş kararı denemeden sonra Erkin'le verilir.
- FullCalendar'ın shadcn kaydı React Aria tabanıyla uyumsuz çıktı; kendi teması tokenlara bağlanır (`apps/web/src/app/calendar.css`).
- Ek durum kütüphanesi (Redux, Zustand) yoktur; sunucu durumu Query'de, adres durumu Router'dadır.

## Sonuçlar

- Listede olmayan büyük bağımlılık önce Erkin'e sorulur.
- Uyumsuz araç çıkarsa [ADR-012](ADR-012-version-policy.md) istisna yolu işler.
