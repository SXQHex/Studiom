# ADR-027: Yönetim kabuğunun telefon görünümü

## Durum

Kabul edildi (Erkin, 2026-11-29). Yeniden yazıldı: 2026-11-30 ([ADR-030](ADR-030-target-fidelity.md) ile), 2026-12-01 (Erkin'in S1 kararı, [proposals](../target/proposals.md)). Yan panelin parçasıdır; ADR-030'un istisnasına girer.

## Bağlam

Yönetim kabuğunda sekiz modül ve kırktan fazla sayfa vardır; telefondaki alt çubuk ve sayfa satırı işi zorlaştırdı (Erkin).

## Karar

- **Yönetim kabuğunda telefon görünümü, daraltılmış masaüstü görünümüdür.** Alt çubuk, sayfa satırı ve telefona özel düğme yoktur.
- Yan panel dar ekranda gizlidir ve üst banttaki düğmeyle açılır (shadcn `sidebar` davranışı). Sayfa seçilince menü kapanır.
- Merkez seçimi ve "Kullanıcı değiştir" masaüstündeki yerlerindedir: menünün başı ve sol alt köşe.
- Sayfa gövdesi telefonda hedefin dar ekran görünümüdür (`app.css` kırılım noktaları).

## Sonuçlar

- Ben kabuğu telefonda [ADR-002](ADR-002-navigation-rules.md)'deki gibidir.
