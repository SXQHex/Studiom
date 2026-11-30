# ADR-012: Sürüm politikası

## Durum

Kabul edildi (Erkin, 2026-11-28). 2026-11-30'da [ADR-030](ADR-030-reference-fidelity.md) ile birlikte yeniden yazıldı.

## Bağlam

Dağınık sürüm seçimi güvenlik yamalarını geciktirir ve ortamlar arası fark doğurur.

## Karar

- **Node:** en güncel LTS hattı; `.nvmrc` ve `engines` aynı sürümü gösterir.
- **pnpm:** en güncel kararlı sürüm, `packageManager` alanında sabit.
- **npm paketleri:** `latest` etiketindeki kararlı sürüm; beta, rc ve next kullanılmaz.
- **Sabitleme:** sürümler tam yazılır (`^` ve `~` yok). Ortak paketler `pnpm-workspace.yaml` catalog'undadır.
- **Güncelleme:** Dependabot haftada bir gruplu PR açar; yeni sürüm yayımından 7 gün sonra alınır. `pnpm outdated -r` faz kontrol noktasında 7 günden yeni sürümler dışında boştur.
- **Elle güncellenenler:** `.nvmrc`, `engines`, `packageManager`, actionlint imaj digest'i.
- **Araç istisnası:** son sürümle uyumsuz araca kendi sürümü verilir, gerekçe yapılandırmada yazılır. Şu anki istisna: dependency-cruiser için `packageExtensions` ile TypeScript 6.0.3; araç TypeScript 7.1 ile desteklediğinde kaldırılır.

## Sonuçlar

- Yeni LTS hattında `.nvmrc`, `engines` ve CI aynı PR'da güncellenir.
