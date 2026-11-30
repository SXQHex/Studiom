# ADR-030: Referans birebir uygulanır

## Durum

Kabul edildi (Erkin, 2026-11-30). Bütün ADR'lerin ve görevlerin üstündedir.

## Bağlam

`docs/reference/html/` altındaki HTML, CSS ve JavaScript, Vite + React + TanStack Router + TanStack Query ile yazılacak frontend'in hedefidir. Önceki belgeler bu dosyaları bir başlangıç noktası gibi anlatıyordu; ekranlar referanstan uzaklaştı ve referansta olmayan sayfalar soru sorulmadan çizildi (Platform ve Organizasyon sayfaları). Erkin, bir sayfa açıldığında yan panel dışında referanstaki sayfanın aynısını görmek istiyor.

## Karar

- **Referans nihaidir.** Her sayfa referanstaki karşılığıyla birebir aynıdır: yerleşim, sütun, düğme, sekme, metin, durum ve davranış.
- **Tek istisna yan paneldir.** Kabuklar, menüler ve gezinme ADR-001, ADR-002 ve ADR-027'dedir.
- **Çatışmada referans kazanır.** Bir ADR, görev, shadcn bloğu ya da kütüphane farklı bir şey söylüyorsa referans uygulanır. Çatışma [`docs/reference/proposals.md`](../reference/proposals.md) dosyasına yazılır.
- **Sapma yalnız Erkin'in açık kararıyla olur.** Karar tarihiyle ilgili ADR'de durur.
- **Eksik ve geliştirme önerileri ayrı listededir** (`proposals.md`, "Öneriler"). Erkin kabul etmeden uygulanmaz.
- **Referansta olmayan sayfa** çizilmeden önce Erkin'e sorulur.
- **Her çizim PR'ı** referanstaki öğe listesine karşı bir var/yok tablosu taşır ([PR şablonu](../../.github/pull_request_template.md)).
- **shadcn ve react-aria** referansı birebir üretmenin aracıdır.
- **Referanstan kod kopyalanmaz.** Referans React bileşenleri, TanStack rotaları ve sorgularıyla yeniden yazılır; ölçü, renk, metin ve davranış referansınkiyle aynı kalır.
- Referansın kendi gösterim denetimleri (rol değiştirici `#role-sw`, "olarak görüntüle" çubuğu, önizleme hesapları notu) uygulamanın sayfası değildir; yerlerini gerçek oturum ve bağlar alır.

## Sonuçlar

- Mevcut her sayfa referansa karşı yeniden denetlenir ([`tasks/todo.md`](../../tasks/todo.md)). Denetimden geçmemiş sayfa bitmiş sayılmaz.
- Önceki ADR'lerdeki referanstan farklı kararlar `proposals.md` listesinde Erkin'in onayını bekler; onay gelene kadar referans uygulanır.
