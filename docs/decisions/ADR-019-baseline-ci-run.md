# ADR-019: Taban commit'inden sonra CI koşusu

## Durum

Kabul edildi (Erkin, 2026-11-28). 2026-11-30'da [ADR-030](ADR-030-reference-fidelity.md) ile birlikte yeniden yazıldı.

## Bağlam

Tabanları iş akışı token'ıyla commit eder. GitHub o commit'in PR koşusunu "onay bekliyor" durumunda bırakır; iş akışının kendi tetiklediği koşu `CI Gate`'e sayılmaz.

## Karar

İş akışı CI tetiklemez. Taban commit'inden sonra depo sahibi PR sayfasında **Approve and run workflows** düğmesine basar.

## Değerlendirilen seçenekler

- **GitHub App ya da kişisel erişim anahtarıyla push:** depoda gizli anahtar ister; istenirse ayrı karar olur.

## Sonuçlar

- Görsel değiştiren PR'da tek CI koşusu vardır. İş akışında `actions: write` yetkisi yoktur.
