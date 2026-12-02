# ADR-025: Bileşen stili

## Durum

Kabul edildi (Erkin, 2026-11-29). 2026-11-30'da [ADR-030](ADR-030-target-fidelity.md) ile birlikte yeniden yazıldı.

## Bağlam

Hedef hazır bir stille yazılmamıştır; ölçüleri shadcn `vega` stiliyle örtüşür: 36 px yükseklik, 8 px köşe, kenarlıklı ve saydam giriş alanı.

## Karar

- **Bileşen stili `vega`'dır.** `components.json` dosyalarında `aria-vega` yazar; yeni bileşen ve bloklar bu stille eklenir.
- **Görünüm hedeftir.** Yazı tipi, renk değişkenleri, `--radius`, boşluk, ölçü ve durum renkleri hedefin `tokens.css` ve `app.css` dosyalarındakiyle aynıdır. `vega` varsayılanı hedeften farklıysa hedef uygulanır.
- **Bütün kontroller react-aria üzerinde shadcn'dir (Erkin, 2026-12-02).** Tarayıcının yerli kutuları (`input type="date"`, `time`, `number`, `search`, `select`, `details`, shadcn `native-select`) kullanılmaz; yerine `DatePicker`, `TimeField`, `NumberField`, `SearchField`, `Select` ve `Disclosure` gelir. Böylece tarih, saat ve sayı biçimi uygulamanın dil seçicisini izler ([proposals](../target/proposals.md) S24).
- Hedefin HTML ve JavaScript'i kopyalanmaz; sayfa shadcn bileşenleriyle yeniden yazılır ([ADR-030](ADR-030-target-fidelity.md)).

## Sonuçlar

- Stil değişikliği bütün görsel tabanları yeniler.
