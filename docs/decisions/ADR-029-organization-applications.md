# ADR-029: Organizasyon başvuruları menüde

## Durum

Kabul edildi. [ADR-002](ADR-002-navigation-rules.md)'nin Organizasyon grubu menüsüne bir sayfa ekler; başka bir maddesini değiştirmez.

## Tarih

2026-11-29

## Bağlam

Açık sayfadan (`/s/$slug`, T42) gelen başvuru önce organizasyona düşer: ziyaretçi henüz bir merkeze ait değildir. T41 bu başvurunun görülmesini, bir merkeze yönlendirilmesini ve kapatılmasını ister. ADR-002'nin kabul ettiği Organizasyon menüsünde bunun için bir sayfa yoktu; referans çizimde de bu ekran çizilmemiştir. Merkez tarafındaki **Kişiler › Başvurular** (T40) yönlendirilmiş başvuruyu gösterir, yönlendirmeyi yapmaz.

## Karar

- **Organizasyon › Organizasyon modülüne "Başvurular" sayfası eklenir** (`/management/organization/organizations/applications`). Merkezler sayfasının hemen ardından gelir, çünkü işi bir merkez seçmektir.
- Sayfayı sahip ve organizasyon yöneticisi görür; plan kapısı yoktur. Başvuru her planda gelir.
- **Durumlar:** yeni, yönlendirildi, kapatıldı. Ziyaretçi bir seans seçtiyse başvuru o seansın merkezine **otomatik** yönlendirilmiş gelir; listede "otomatik" etiketiyle görünür.
- **Yönlendirme** etkin bir merkeze yapılır; arşivlenmiş merkez reddedilir. **Kapatma** gerekçe ister: mükerrer, istenmeyen, ilgilenmiyor, diğer.
- Ele alınmış (yönlendirilmiş ya da kapatılmış) başvuru yeniden ele alınmaz; kim ve ne zaman ele aldığı sayfada kalır.
- Ekran çizilmediği için mevcut kalıptan türetilir: durum süzgeci, tablo ve satır seçilince açılan yan panel (Merkezler sayfasıyla aynı).

## Seçenekler

- **Merkezler sayfasında bir bölüm:** sayfa iki işi birden taşırdı ve yönlendirilecek başvuru sayısı merkez listesinin altında kaybolurdu.
- **T41'i ertelemek:** T42'nin uçtan uca akışı (ziyaretçi başvurur → organizasyon yönlendirir) organizasyon adımı olmadan kurulamaz.

## Mock kipi

Business organizasyonunda beş, Pro'da iki, Starter'da bir başvuru vardır; biri otomatik yönlendirilmiş, biri kapatılmış gelir. İşlemler: `applications_list_v1`, `application_route_v1`, `application_close_v1`.

## Sonuçlar

- `organizationModules` içinde `organizations` modülünün sayfa listesine `applications` eklendi; menü etiketi `nav:organization.organizations.pages.applications`.
- T40 geldiğinde merkez tarafı yalnız yönlendirilmiş başvuruları okur; yönlendirme kaydı bu sayfadan gelir.
