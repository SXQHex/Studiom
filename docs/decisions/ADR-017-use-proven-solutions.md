# ADR-017: Hazır çözüm önceliği

## Durum

Kabul edildi (Erkin, 2026-11-28). 2026-11-30'da [ADR-030](ADR-030-reference-fidelity.md) ile birlikte yeniden yazıldı.

## Bağlam

Kanıtlanmış kütüphane ve resmî kurulum komutları varken aynı işi elle yazmak hata ve bakım yükü üretir. Hazır çözümler referansı üretmenin aracıdır, referansın yerine geçmez ([ADR-030](ADR-030-reference-fidelity.md)).

## Karar

Her iş için sırayla:

1. **Resmî kurulum ya da CLI** (ör. `shadcn add`). Üretilen çıktı elle taklit edilmez.
2. **Yaygın, bakımı süren kütüphane, bileşen ya da CI eylemi**, güncel resmî belgeyle doğrulanır.
3. **Elle yazım** yalnız zorunluysa: kütüphanelerin bağlanması, ürüne özgü ekran ve iş mantığı, referansın hazır bileşende karşılığı olmayan parçası. PR hangi hazır çözüme bakıldığını yazar.

- Arayüz bileşeni shadcn ya da seçilen kütüphaneden gelir. Bileşeni referansa uydurmak (ölçü, metin, yerleşim, durum) uyarlamadır, elle yazım sayılmaz.
- Hazır çözüm referanstaki bir davranışı veremiyorsa davranış bırakılmaz; boşluk [proposals](../reference/proposals.md) dosyasına yazılır ve çözüm Erkin'e sunulur.
- Listede olmayan büyük bağımlılık önce Erkin'e sorulur ([ADR-018](ADR-018-tech-stack.md)).
- Kalite kapıları bu kural için esnetilmez.

## Sonuçlar

- Elle yazılmış mevcut parçalar için hazır karşılık önerilir; değişiklik Erkin'in onayıyla yapılır.
