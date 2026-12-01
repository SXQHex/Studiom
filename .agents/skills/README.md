# Studiom ajan becerileri

Bu klasör Studiom'da kullanılan ajan becerilerinin tek kaynağıdır: birbirinin muadili olmayan 14 beceri. Çıkarılan beceriler `~/.agents-archive/studiom-skills/` altındadır.

## Öncelik

1. Erkin'in açık kararları.
2. [ADR-030](../../docs/decisions/ADR-030-target-fidelity.md): hedef birebir uygulanır; yan panel ve Erkin'in karara bağladığı sapmalar ([`proposals.md`](../../docs/target/proposals.md)) istisnadır.
3. [`AGENTS.md`](../../AGENTS.md), diğer ADR'ler ve [`tasks/plan.md`](../../tasks/plan.md).
4. Beceriler.

Beceriler genel çalışma rehberidir. Bir becerinin önerisi hedeften sapma, kalite kapısını esnetme ya da hedefte olmayan sayfa ekleme gerekçesi değildir. `frontend-ui-engineering` ve `shadcn` becerilerinin tasarım önerileri hedefin yerine geçmez; yalnız hedefi üretme yöntemi olarak kullanılır.

## Tutulan beceriler

| Beceri | Ne zaman |
|---|---|
| `interview-me` | İstek belirsizken, plan yazılmadan önce |
| `planning-and-task-breakdown` | İşi görevlere bölerken (`tasks/todo.md`) |
| `documentation-and-adrs` | Kalıcı bir karar alındığında (ADR) |
| `incremental-implementation` | Her görevi ince, doğrulanabilir dilimlerle yaparken |
| `git-workflow-and-versioning` | Dal, commit ve PR düzeni |
| `frontend-ui-engineering` | Sayfa ve bileşen yazarken |
| `shadcn` | shadcn bileşen ekleme, arama, düzenleme (resmî, `shadcn-ui/ui`) |
| `api-and-interface-design` | `packages/contracts` şemaları ve uç noktaları |
| `source-driven-development` | Çerçeve kararlarını resmî belgeyle doğrulama (React, TanStack, react-aria, i18next…) |
| `modern-web-guidance` | **Sayfa kapanış kontrolü** (aşağıda), resmî (`GoogleChrome/modern-web-guidance`) |
| `test-driven-development` | Mantık yazarken ve hata düzeltirken |
| `debugging-and-error-recovery` | Test ya da build kırıldığında |
| `performance-optimization` | Boyut bütçesi ve açılış hızı |
| `github-actions-workflow-pro` | CI hattı (T04) ve iş akışı denetimi |

### `github-actions-workflow-pro` için proje kuralı

Araç seçimi [ADR-015](../../docs/decisions/ADR-015-workflow-security-tooling.md)'tedir ve becerinin önerilerinden önce gelir: eylemler SHA yorumu yerine `actions.lock` ile sabitlenir (pinact kullanılmaz), poutine kullanılmaz. `validate.sh` bu ikisini "absent" diye bildirir, bu beklenen durumdur.

Kod incelemesi, sadeleştirme ve güvenlik incelemesi için Claude'un yerleşik `/code-review`, `/simplify` ve `/security-review` komutları kullanılır. Cloudflare becerileri `cloudflare@cloudflare` eklentisinden gelir.

## Sayfa kapanış kontrolü

Bir sayfa bitmeden önce iki kontrolden geçer ([ADR-013](../../docs/decisions/ADR-013-page-closing-check-wcag22.md)):

1. **Hedef denetimi:** hedefin öğe listesi çıkarılır ve PR'da var/yok tablosu olarak verilir. Dört profilde hedef ve uygulama ekran görüntüleri yan yana konur. Her satır "Var" olmalıdır.
2. **mwg ve WCAG 2.2 AA:** sayfanın kullandığı her platform özelliği için `modern-web-guidance` araması yapılır: dialog/popover, form ve doğrulama, tablo, koyu tema, RTL ve mantıksal CSS, tarih ve saat dilimi, Core Web Vitals. Bulgu hedefle çelişmiyorsa uygulanır; çelişiyorsa [`proposals.md`](../../docs/target/proposals.md) dosyasına öneri olarak yazılır.

**Kanıt:** PR açıklamasında var/yok tablosu ve sayfa başına "mwg kontrolü" bölümü bulunur.

## Kaynak ve lisanslar

- **`shadcn`:** `shadcn-ui/ui` deposu, revizyon `e62c9435fff729a175f38983dee73b2cb4f6a069`, MIT (`shadcn/LICENSE.md`).
- **`modern-web-guidance`:** `GoogleChrome/modern-web-guidance` deposu, revizyon `4dd968349e54ca45a05dd5c818fb035c9054b022`, Apache-2.0. CLI ve arama verisi depoya kopyalanmadı. Komutlar gerektiğinde `npx` ile çalışır, ağ erişimi ister.
- **Diğerleri:** kişisel koleksiyon, kaynak revizyonu `4d9dfe36ffbf4872dbc8a191fa5f5378a3213d8f`. Lisanslar her klasörde korunur.

Her beceri klasörü (`SKILL.md`, `agents`, `assets`, `references`, `scripts`, `LICENSE`) bir bütündür. Güncellemede sadece `SKILL.md`'yi kopyalamak yetmez.
