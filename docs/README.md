# Belge haritası

Bu dosya depodaki belgelerin tek girişidir. Her bilgi tek bir yerde durur; diğer belgeler oraya bağlantı verir.

## Önce okunacaklar

1. [`AGENTS.md`](../AGENTS.md): çalışma kuralları.
2. [ADR-030](decisions/ADR-030-target-fidelity.md): hedef birebir uygulanır.
3. [`target/page-map.md`](target/page-map.md): her hedef sayfasının adresi.
4. [`target/proposals.md`](target/proposals.md): sapma kararları, karar bekleyen sapmalar ve öneriler.

## Hangi bilgi nerede

| Konu                                    | Tek kaynak                                                                |
| --------------------------------------- | ------------------------------------------------------------------------- |
| Hak ve kullanım bildirimi, yayın        | [`README.md`](../README.md)                                               |
| Ajan ve kişi çalışma kuralları          | [`AGENTS.md`](../AGENTS.md)                                               |
| Hedef, kapsam, "bitti" tanımı, fazlar   | [`tasks/plan.md`](../tasks/plan.md)                                       |
| Görevler ve kabul ölçütleri             | [`tasks/todo.md`](../tasks/todo.md)                                       |
| Kararlar                                | [`docs/decisions/`](decisions/) (ADR)                                     |
| Terimler                                | [`glossary.md`](glossary.md)                                              |
| Hedefin kendisi                         | `docs/target/html/` (salt okunur)                                         |
| Hedef sayfası → adres                   | [`target/page-map.md`](target/page-map.md)                                |
| Sapma kararları ve öneriler             | [`target/proposals.md`](target/proposals.md)                              |
| Hedef uyum testi                        | [`target/fidelity.md`](target/fidelity.md)                                |
| PR açıklaması                           | [`.github/pull_request_template.md`](../.github/pull_request_template.md) |
| Ajan becerileri, sayfa kapanış kontrolü | [`.agents/skills/README.md`](../.agents/skills/README.md)                 |

## ADR dizini

| No                                                         | Konu                                              |
| ---------------------------------------------------------- | ------------------------------------------------- |
| [001](decisions/ADR-001-shell-and-binding-model.md)        | Kabuklar ve bağ modeli                            |
| [002](decisions/ADR-002-navigation-rules.md)               | Yan panel ve menüler                              |
| [003](decisions/ADR-003-permission-model.md)               | Yetki modeli                                      |
| [004](decisions/ADR-004-domain-model-decisions.md)         | Alan modeli: seans, paket, aday, eğitmen, kurulum |
| [005](decisions/ADR-005-frontend-stack-and-hosting.md)     | Frontend yığını                                   |
| [006](decisions/ADR-006-code-architecture.md)              | Paketler ve paket sınırları                       |
| [007](decisions/ADR-007-mock-layer.md)                     | Mock katmanı                                      |
| [008](decisions/ADR-008-i18n-time-and-rtl.md)              | i18n, saat dilimi ve RTL                          |
| [009](decisions/ADR-009-testing-and-quality-gates.md)      | Test takımları ve kalite kapıları                 |
| [010](decisions/ADR-010-plan-capabilities-as-data.md)      | Veri olarak plan yetenekleri                      |
| [011](decisions/ADR-011-preview-and-hosting-cloudflare.md) | Önizleme ve yayın: Cloudflare                     |
| [012](decisions/ADR-012-version-policy.md)                 | Sürüm politikası                                  |
| [013](decisions/ADR-013-page-closing-check-wcag22.md)      | Sayfa kapanış kontrolü ve WCAG 2.2 AA             |
| [014](decisions/ADR-014-visual-baseline-approval.md)       | Görsel tabanların üretimi                         |
| [015](decisions/ADR-015-workflow-security-tooling.md)      | İş akışı güvenliği                                |
| [016](decisions/ADR-016-merge-and-release-gates.md)        | Birleştirme ve yayın engelleri                    |
| [017](decisions/ADR-017-use-proven-solutions.md)           | Hazır çözüm önceliği                              |
| [018](decisions/ADR-018-tech-stack.md)                     | Teknoloji yığını                                  |
| [019](decisions/ADR-019-baseline-ci-run.md)                | Taban commit'inden sonra CI koşusu                |
| [020](decisions/ADR-020-merge-is-visual-approval.md)       | Görsel onay birleştirmedir                        |
| [021](decisions/ADR-021-booking-and-attendance-rules.md)   | Rezervasyon ve yoklama kuralları                  |
| [022](decisions/ADR-022-self-sign-up.md)                   | Kayıt ve giriş                                    |
| [023](decisions/ADR-023-sales-rules.md)                    | Paket satışı ve para kuralları                    |
| [024](decisions/ADR-024-mock-scope.md)                     | Mock kapsamı                                      |
| [025](decisions/ADR-025-vega-style.md)                     | Bileşen stili                                     |
| [026](decisions/ADR-026-frontend-folder-structure.md)      | `apps/web` klasör yapısı                          |
| [027](decisions/ADR-027-management-shell-phone.md)         | Yönetim kabuğunun telefon görünümü                |
| [028](decisions/ADR-028-invitation-acceptance.md)          | Davet kabulü                                      |
| [029](decisions/ADR-029-organization-applications.md)      | Organizasyon başvuruları                          |
| [030](decisions/ADR-030-target-fidelity.md)                | Hedef birebir uygulanır                           |

## Belge kuralları

1. **Tekrar yok, bağlantı var.** Bağlam için tek cümlelik özet serbesttir.
2. **Yeni dosya yalnız yeni konu için açılır** ve yukarıdaki tabloya eklenir.
3. **Boyut:** Bir belge 300 satırı geçmez; geçecekse konuya göre bölünür. Bir ADR tek karar taşır.
4. **ADR güncel kararı yazar.** Karar değişince ADR yeniden yazılır, değişiklik tarihi ve Erkin'in kararı "Durum" bölümüne eklenir. Eski metin git geçmişinde kalır.
5. **`tasks/todo.md` yalnız açık işleri taşır.** Biten görev tek satıra iner: görev, tarih, PR.
6. **Dil:** Belgeler Türkçedir. Kod, tanımlayıcılar ve yollar İngilizcedir.
7. **Hedef terimi:** `docs/target/html/` için yalnız "hedef" yazılır; başka ad kullanılmaz.
