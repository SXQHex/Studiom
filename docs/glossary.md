# Sözlük

Belgelerde ve arayüz metinlerinde kullanılan terimler. Koddaki tanımlayıcılar İngilizcedir.

**Yeni terim türetilmez.** İhtiyaç olursa terim depo sahibiyle birlikte adlandırılır.

| Terim           | Anlamı                                                              | Koddaki adı                  | Karar                                                        |
| --------------- | ------------------------------------------------------------------- | ---------------------------- | ------------------------------------------------------------ |
| Referans çizim  | `docs/reference/prototype-v2/` altındaki görsel ve içerik referansı | —                            | [prototype-map](reference/prototype-map.md)                  |
| Platform        | Organizasyonların yönetildiği üst kapsam                            | `platform`                   | [ADR-001](decisions/ADR-001-shell-and-binding-model.md)      |
| Organizasyon    | Kiracı                                                              | `organization`               | [ADR-001](decisions/ADR-001-shell-and-binding-model.md)      |
| Merkez          | Organizasyonun bir şubesi; saat dilimi merkezindir                  | `center`                     | [ADR-008](decisions/ADR-008-i18n-time-and-rtl.md)            |
| Salon           | Merkezdeki seans mekânı                                             | `room`                       | [ADR-004](decisions/ADR-004-domain-model-decisions.md)       |
| Plan            | Organizasyonun aboneliği; limit ve özellikleri belirler             | `plan`                       | [ADR-010](decisions/ADR-010-plan-capabilities-as-data.md)    |
| Kullanıcı       | Hesabı olan kişi                                                    | `person`                     | [ADR-001](decisions/ADR-001-shell-and-binding-model.md)      |
| Bağ             | Bir kişinin kapsamı ve rolü                                         | `binding`                    | [ADR-001](decisions/ADR-001-shell-and-binding-model.md)      |
| Üye             | Organizasyonun müşterisi                                            | `member`, `activeStudents`   | [ADR-003](decisions/ADR-003-permission-model.md)             |
| Seans           | Takvimdeki tek zaman dilimi; arayüzdeki tek kavram                  | `session`                    | [ADR-004](decisions/ADR-004-domain-model-decisions.md)       |
| Kur, kur serisi | Dönemlik seans serisi; "Kura katıl" ile bütününe yazılınır          | `seriesId`, `enrollment`     | [ADR-021](decisions/ADR-021-booking-and-attendance-rules.md) |
| Kapalı seans    | Rezervasyon almayan seans                                           | `sales: "closed"`            | [ADR-021](decisions/ADR-021-booking-and-attendance-rules.md) |
| Paket           | Organizasyonun şablonu ve üyeye satılan hali                        | `packageTemplate`, `package` | [ADR-004](decisions/ADR-004-domain-model-decisions.md)       |
| Hak             | Paketle alınabilen seans sayısı                                     | `credits`                    | [ADR-004](decisions/ADR-004-domain-model-decisions.md)       |
| İstisna         | Gerekçe isteyen ve organizasyona görünen işlem                      | `exceptionEvent`             | [ADR-003](decisions/ADR-003-permission-model.md)             |
| Denetim kaydı   | Kimin, hangi bağla, ne yaptığı                                      | `auditEvent`                 | [ADR-001](decisions/ADR-001-shell-and-binding-model.md)      |

## Kullanılmayan sözcükler

| Yazılmaz | Yerine                    |
| -------- | ------------------------- |
| Ders     | Seans                     |
| Sınıf    | Seans ya da kur serisi    |
| Öğrenci  | Üye                       |
| Stüdyo   | Organizasyon ya da merkez |

Kabuklar Platform, Yönetim ve Ben'dir; koddaki adları `platform`, `management` ve `me`. Kiracı Yönetim kabuğunda kendi organizasyonunun adını görür. Bir kayıt türünü anlatan modülün adı çoğul, tek kaydın sayfası tekildir.

`activeStudents` gibi koddaki adlar İngilizce tanımlayıcıdır; arayüzde "üye" yazılır.
