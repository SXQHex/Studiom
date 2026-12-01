# ADR-030: Hedef birebir uygulanır

## Durum

Kabul edildi (Erkin, 2026-11-30). Yeniden yazıldı: 2026-12-01 (Erkin'in S1–S13 sapma kararları, [proposals](../target/proposals.md)). Bütün ADR'lerin ve görevlerin üstündedir.

## Bağlam

`docs/target/html/` altındaki HTML, CSS ve JavaScript, Vite + React + TanStack Router + TanStack Query ile yazılacak frontend'in hedefidir. Önceki belgeler bu dosyaları bir başlangıç noktası gibi anlatıyordu; ekranlar hedeften uzaklaştı ve hedefte olmayan sayfalar soru sorulmadan çizildi (Platform ve Organizasyon sayfaları). Erkin, bir sayfa açıldığında yan panel dışında hedefteki sayfanın aynısını görmek istiyor.

## Karar

- **Hedef nihaidir.** Her sayfa hedefteki karşılığıyla birebir aynıdır: yerleşim, sütun, düğme, sekme, metin, durum ve davranış.
- **Yan panel istisnadır.** Kabuklar, menüler ve gezinme ADR-001, ADR-002 ve ADR-027'dedir.
- **Erkin'in karara bağladığı sapmalar** ilgili ADR'lerde yazılıdır; tam listesi [`proposals.md`](../target/proposals.md) dosyasındadır.
- **Çatışmada hedef kazanır.** Bir ADR, görev, shadcn bloğu ya da kütüphane farklı bir şey söylüyorsa hedef uygulanır. Çatışma [`docs/target/proposals.md`](../target/proposals.md) dosyasına yazılır.
- **Sapma yalnız Erkin'in açık kararıyla olur.** Karar tarihiyle ilgili ADR'de durur.
- **Eksik ve geliştirme önerileri ayrı listededir** (`proposals.md`, "Öneriler"). Erkin kabul etmeden uygulanmaz.
- **Hedefte olmayan sayfa** çizilmeden önce Erkin'e sorulur.
- **Her çizim PR'ı** hedefteki öğe listesine karşı bir var/yok tablosu taşır ([PR şablonu](../../.github/pull_request_template.md)).
- **shadcn ve react-aria** hedefi birebir üretmenin aracıdır.
- **Hedeften kod kopyalanmaz.** Hedef React bileşenleri, TanStack rotaları ve sorgularıyla yeniden yazılır; ölçü, renk, metin ve davranış hedefinkiyle aynı kalır.
- Hedefin kendi gösterim denetimleri (rol değiştirici `#role-sw`, "olarak görüntüle" çubuğu, önizleme hesapları notu) uygulamanın sayfası değildir; yerlerini gerçek oturum ve bağlar alır.

## Sonuçlar

- Mevcut her sayfa hedefe karşı yeniden denetlenir ([`tasks/todo.md`](../../tasks/todo.md)). Denetimden geçmemiş sayfa bitmiş sayılmaz.
- Yeni bir çatışma çıkarsa `proposals.md` dosyasına karar bekleyen sapma olarak yazılır; Erkin karar verene kadar hedef uygulanır.
