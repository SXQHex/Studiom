# ADR-027: Yönetim kabuğunun telefon görünümü

## Durum

Kabul edildi (Erkin, 2026-11-29). 2026-11-30'da [ADR-030](ADR-030-reference-fidelity.md) ile birlikte yeniden yazıldı. Yan panelin parçasıdır; ADR-030'un istisnasına girer.

## Bağlam

Yönetim kabuğunda sekiz modül ve kırktan fazla sayfa vardır; telefondaki alt çubuk ve sayfa satırı işi zorlaştırdı (Erkin).

## Karar

- **Yönetim kabuğunda telefon görünümü, daraltılmış masaüstü görünümüdür.** Alt çubuk, sayfa satırı ve telefona özel düğme yoktur.
- Yan panel dar ekranda gizlidir ve üst banttaki düğmeyle açılır (shadcn `sidebar` davranışı). Sayfa seçilince menü kapanır.
- Merkez seçimi ve "Kullanıcı değiştir" masaüstündeki yerlerindedir: menünün başı ve sol alt köşe.
- Sayfa gövdesi telefonda referansın dar ekran görünümüdür (`app.css` kırılım noktaları).

## Sonuçlar

- Platform ve Ben kabukları telefonda [ADR-002](ADR-002-navigation-rules.md)'deki gibidir.
