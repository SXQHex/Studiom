# ADR-010: Veri olarak plan yetenekleri

## Durum

Kabul edildi (Erkin, 2026-11-28). Yeniden yazıldı: 2026-11-30 ([ADR-030](ADR-030-target-fidelity.md) ile), 2026-12-01 (Erkin'in S1, S11 ve S14 kararları, [proposals](../target/proposals.md)).

## Bağlam

Starter, Pro ve Business limit ve özelliklerde ayrışır. Plan kontrolü her modülde sabit yazılırsa davranış tutarsızlaşır.

## Karar

- Tek bir **yetenek kaydı** vardır (`features/capabilities`). Kodda sabit olan yalnız `packages/contracts` içindeki özellik adları (`waitlist`, `freeze`, `payroll`, `events`, `advancedCrm`, `automation`, `emailNotifications`, `reminders`, `advancedReports`, `settlement`, `staffPermissions`, …) ve limit anahtarlarıdır (`centers`, `rooms`, `disciplines`, `instructors`, `activeStudents`).
- Menü, düğme ve limit diyalogları "bağlar × yetenekler"den çıkar. Plan dışı modül gizlenir.
- Plan verisi sürümlüdür; değişiklik yeni aboneliklere ve yenilemelere uygulanır. "Ticari kota yok" açık bir değerdir.

### Plan verisi

|                |   Starter |             Pro |                     Business |
| -------------- | --------: | --------------: | ---------------------------: |
| Arayüzdeki adı | Başlangıç |          Stüdyo |                      İşletme |
| Aktif merkez   |         1 |               1 |                   En fazla 5 |
| Aktif salon    |         1 | Ticari kota yok |              Ticari kota yok |
| Aktif disiplin |         1 |    Birden fazla |                 Birden fazla |
| Aktif eğitmen  |         1 | Ticari kota yok |              Ticari kota yok |
| Aktif üye      |       100 |             250 | Organizasyon genelinde 1.250 |
| Aylık          |  3.000 TL |       10.000 TL |                    20.000 TL |
| Yıllık         | 30.000 TL |      100.000 TL |                   200.000 TL |

- **Pro ve Business:** bekleme listesi ve süreli yer teklifi; dondurma ve paket değişikliği; gelişmiş CRM (deneme teklifi, indirim, kampanya, segment, otomasyon); personel yetkileri, eğitmen anlaşması ve hakediş; etkinlikler; e-posta ve otomatik hatırlatmalar; gelişmiş raporlar.
- **Starter:** elle aday takibi, temel açık takvim ve başvuru, uygulama içi bildirimler, temel raporlar.
- **Yalnız Business:** birden çok merkez; merkezler arası sayfalar (merkez listesi, Hesaplaşma, Birleşik rapor) ve merkezler arası paket kullanımı. Bu sayfalar Organizasyon menüsündedir ([ADR-002](ADR-002-navigation-rules.md)).

Plan kimlikleri kodda `starter`, `pro`, `business`'tır; arayüzde hedefteki adlarıyla görünür ([sözlük](../glossary.md)). Hedef sayfalarındaki plan sınırı metinleri (ör. "A / 250 aktif") bu veriden okunur.

## Sonuçlar

- Plan değişikliği mevcut satışları ve dönem ortasındaki abonelikleri bozmaz.
- Plan kataloğu ve fiyatlar Platform konsolunda (`apps/admin`) düzenlenir ([ADR-001](ADR-001-shell-and-binding-model.md)).
