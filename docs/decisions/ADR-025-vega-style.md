# ADR-025: Bileşen stili

## Durum

Kabul edildi (Erkin, 2026-11-29). 2026-11-30'da [ADR-030](ADR-030-reference-fidelity.md) ile birlikte yeniden yazıldı.

## Bağlam

Referans hazır bir stille yazılmamıştır; ölçüleri shadcn `vega` stiliyle örtüşür: 36 px yükseklik, 8 px köşe, kenarlıklı ve saydam giriş alanı.

## Karar

- **Bileşen stili `vega`'dır.** `components.json` dosyalarında `aria-vega` yazar; yeni bileşen ve bloklar bu stille eklenir.
- **Görünüm referanstır.** Yazı tipi, renk değişkenleri, `--radius`, boşluk, ölçü ve durum renkleri referansın `tokens.css` ve `app.css` dosyalarındakiyle aynıdır. `vega` varsayılanı referanstan farklıysa referans uygulanır.
- Referansın HTML ve JavaScript'i kopyalanmaz; sayfa shadcn bileşenleriyle yeniden yazılır ([ADR-030](ADR-030-reference-fidelity.md)).

## Sonuçlar

- Stil değişikliği bütün görsel tabanları yeniler.
