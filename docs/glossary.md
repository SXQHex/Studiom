# Sözlük

Belgelerde ve kodda kullanılan terimler ile Türkçe arayüzdeki karşılıkları. Arayüz metinleri hedeften kelimesi kelimesine alınır ([ADR-030](decisions/ADR-030-target-fidelity.md)).

**Yeni terim üretilmez.** Gerekirse terim Erkin ile birlikte adlandırılır.

## Belge ve kod terimleri

Belgeler bu terimleri kullanır. Koddaki tanımlayıcılar İngilizcedir ve değişmez.

| Terim         | Anlamı                                                                               | Koddaki adı                  | Karar                                                        |
| ------------- | ------------------------------------------------------------------------------------ | ---------------------------- | ------------------------------------------------------------ |
| Hedef         | `docs/target/html/` altındaki HTML, CSS ve JavaScript; yazılacak frontend'in kendisi | –                            | [ADR-030](decisions/ADR-030-target-fidelity.md)              |
| Sapma         | Hedeften farklı olan ve Erkin'in kararını isteyen her şey                            | –                            | [proposals](target/proposals.md)                             |
| Yan panel     | Kabuğun menü ve gezinme alanı; hedeften istisna                                      | `sidebar`                    | [ADR-002](decisions/ADR-002-navigation-rules.md)             |
| Kabuk         | Stüdyo uygulamasında Yönetim ya da Ben                                               | `management`, `me`           | [ADR-001](decisions/ADR-001-shell-and-binding-model.md)      |
| Platform      | Organizasyonların yönetildiği üst kapsam; konsolu ayrı uygulamadır                   | `platform`, `apps/admin`     | [ADR-001](decisions/ADR-001-shell-and-binding-model.md)      |
| Organizasyon  | Kiracı                                                                               | `organization`               | [ADR-001](decisions/ADR-001-shell-and-binding-model.md)      |
| Merkez        | Organizasyonun bir şubesi; saat dilimi merkezindir                                   | `center`                     | [ADR-008](decisions/ADR-008-i18n-time-and-rtl.md)            |
| Salon         | Merkezdeki seans mekânı                                                              | `room`                       | [ADR-004](decisions/ADR-004-domain-model-decisions.md)       |
| Plan          | Organizasyonun aboneliği; limit ve özellikleri belirler                              | `starter`, `pro`, `business` | [ADR-010](decisions/ADR-010-plan-capabilities-as-data.md)    |
| Kullanıcı     | Hesabı olan kişi                                                                     | `person`                     | [ADR-001](decisions/ADR-001-shell-and-binding-model.md)      |
| Bağ           | Bir kişinin kapsamı ve rolü                                                          | `binding`                    | [ADR-001](decisions/ADR-001-shell-and-binding-model.md)      |
| Üye           | Organizasyonun müşterisi                                                             | `member`, `activeStudents`   | [ADR-003](decisions/ADR-003-permission-model.md)             |
| Eğitmen       | Seans veren kişi; aktif ya da pasif                                                  | `instructor`                 | [ADR-004](decisions/ADR-004-domain-model-decisions.md)       |
| Seans         | Takvimdeki tek zaman dilimi                                                          | `session`                    | [ADR-004](decisions/ADR-004-domain-model-decisions.md)       |
| Kur serisi    | Dönemlik seans serisi; "Kura katıl" ile bütününe yazılınır                           | `seriesId`, `enrollment`     | [ADR-021](decisions/ADR-021-booking-and-attendance-rules.md) |
| Kapalı seans  | Rezervasyon almayan seans                                                            | `sales: "closed"`            | [ADR-021](decisions/ADR-021-booking-and-attendance-rules.md) |
| Paket         | Organizasyonun şablonu ve üyeye satılan hâli                                         | `packageTemplate`, `package` | [ADR-004](decisions/ADR-004-domain-model-decisions.md)       |
| Hak           | Paketle alınabilen seans sayısı                                                      | `credits`                    | [ADR-004](decisions/ADR-004-domain-model-decisions.md)       |
| İstisna       | Gerekçe isteyen ve organizasyona görünen işlem                                       | `exceptionEvent`             | [ADR-003](decisions/ADR-003-permission-model.md)             |
| Denetim kaydı | Kimin, hangi bağla, ne yaptığı                                                       | `auditEvent`                 | [ADR-001](decisions/ADR-001-shell-and-binding-model.md)      |

## Arayüz sözcükleri

Türkçe arayüz hedefin sözcüklerini kullanır (Erkin, 2026-12-01, [proposals](target/proposals.md) S11). Bir metin hedefte varsa hedefteki hâli geçerlidir; bu tablo hedefte karşılığı olmayan yeni metinler için yön verir.

| Belge terimi | Türkçe arayüzde            | Not                                                                    |
| ------------ | -------------------------- | ---------------------------------------------------------------------- |
| Organizasyon | stüdyo                     | Kiracı arayüzde kendi adıyla görünür (ör. "Örnek Dans Stüdyosu").      |
| Seans        | ders                       | Hedefin "Seans detayı", "Seans yoklaması" gibi başlıkları aynen kalır. |
| Merkez       | merkez                     | Merkez adları organizasyon adını içermez (ör. "Moda Merkez").          |
| Plan         | Başlangıç, Stüdyo, İşletme | `starter`, `pro`, `business` planlarının adları.                       |
| Üye          | üye                        | –                                                                      |
