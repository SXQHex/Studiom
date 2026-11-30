# Sözlük

Belgelerde kullanılan terimler. Koddaki tanımlayıcılar İngilizcedir. Arayüz metinleri hedeften alınır ([ADR-030](decisions/ADR-030-target-fidelity.md)); sözlük arayüz metnini değiştirmez.

**Yeni terim üretilmez.** Gerekirse terim Erkin ile birlikte adlandırılır.

| Terim         | Anlamı                                                                               | Koddaki adı                    | Karar                                                        |
| ------------- | ------------------------------------------------------------------------------------ | ------------------------------ | ------------------------------------------------------------ |
| Hedef         | `docs/target/html/` altındaki HTML, CSS ve JavaScript; yazılacak frontend'in kendisi | –                              | [ADR-030](decisions/ADR-030-target-fidelity.md)              |
| Sapma         | Hedeften farklı olan ve Erkin'in kararını isteyen her şey                            | –                              | [proposals](target/proposals.md)                             |
| Yan panel     | Kabuğun menü ve gezinme alanı; hedeften tek istisna                                  | `sidebar`                      | [ADR-002](decisions/ADR-002-navigation-rules.md)             |
| Kabuk         | Platform, Yönetim ya da Ben                                                          | `platform`, `management`, `me` | [ADR-001](decisions/ADR-001-shell-and-binding-model.md)      |
| Platform      | Organizasyonların yönetildiği üst kapsam                                             | `platform`                     | [ADR-001](decisions/ADR-001-shell-and-binding-model.md)      |
| Organizasyon  | Kiracı                                                                               | `organization`                 | [ADR-001](decisions/ADR-001-shell-and-binding-model.md)      |
| Merkez        | Organizasyonun bir şubesi; saat dilimi merkezindir                                   | `center`                       | [ADR-008](decisions/ADR-008-i18n-time-and-rtl.md)            |
| Salon         | Merkezdeki seans mekânı                                                              | `room`                         | [ADR-004](decisions/ADR-004-domain-model-decisions.md)       |
| Plan          | Organizasyonun aboneliği; limit ve özellikleri belirler                              | `plan`                         | [ADR-010](decisions/ADR-010-plan-capabilities-as-data.md)    |
| Kullanıcı     | Hesabı olan kişi                                                                     | `person`                       | [ADR-001](decisions/ADR-001-shell-and-binding-model.md)      |
| Bağ           | Bir kişinin kapsamı ve rolü                                                          | `binding`                      | [ADR-001](decisions/ADR-001-shell-and-binding-model.md)      |
| Üye           | Organizasyonun müşterisi                                                             | `member`, `activeStudents`     | [ADR-003](decisions/ADR-003-permission-model.md)             |
| Seans         | Takvimdeki tek zaman dilimi                                                          | `session`                      | [ADR-004](decisions/ADR-004-domain-model-decisions.md)       |
| Kur serisi    | Dönemlik seans serisi; "Kura katıl" ile bütününe yazılınır                           | `seriesId`, `enrollment`       | [ADR-021](decisions/ADR-021-booking-and-attendance-rules.md) |
| Kapalı seans  | Rezervasyon almayan seans                                                            | `sales: "closed"`              | [ADR-021](decisions/ADR-021-booking-and-attendance-rules.md) |
| Paket         | Organizasyonun şablonu ve üyeye satılan hâli                                         | `packageTemplate`, `package`   | [ADR-004](decisions/ADR-004-domain-model-decisions.md)       |
| Hak           | Paketle alınabilen seans sayısı                                                      | `credits`                      | [ADR-004](decisions/ADR-004-domain-model-decisions.md)       |
| İstisna       | Gerekçe isteyen ve organizasyona görünen işlem                                       | `exceptionEvent`               | [ADR-003](decisions/ADR-003-permission-model.md)             |
| Denetim kaydı | Kimin, hangi bağla, ne yaptığı                                                       | `auditEvent`                   | [ADR-001](decisions/ADR-001-shell-and-binding-model.md)      |

Hedef metinlerinde geçen "stüdyo" ve "ders" sözcükleri arayüzde aynen kalır. Belgelerdeki terim tercihi ile hedef metni arasındaki fark [proposals](target/proposals.md) S11 satırında Erkin'in kararını bekler.
