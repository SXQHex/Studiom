# ADR-013: Sayfa kapanış kontrolü ve WCAG 2.2 AA

## Durum

Kabul edildi (Erkin, 2026-11-28). 2026-11-30'da [ADR-030](ADR-030-reference-fidelity.md) ile birlikte yeniden yazıldı.

## Bağlam

Otomatik tarama WCAG ölçütlerinin bir kısmını yakalar. Sayfa referansla aynı olmalı ve erişilebilir kalmalıdır.

## Karar

- **Hedef: WCAG 2.2 AA.** axe `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa` etiketleriyle sıfır ihlal.
- **Kapanış kontrolü** sayfa bitmeden önce yapılır ve iki parçadır:
  1. **Referans denetimi:** var/yok tablosundaki her satır "Var"; dört profilde ekran görüntüsü referansla yan yana ([ADR-030](ADR-030-reference-fidelity.md)).
  2. **`modern-web-guidance` (mwg) kontrolü:** odak görünürlüğü ve gizlenmemesi, 24×24 px hedef, sürüklemeye alternatif, tutarlı yardım, gereksiz yeniden giriş istememe, erişilebilir kimlik doğrulama.
- Referans ile WCAG çatışırsa (ör. kontrast, hedef boyutu) referans değiştirilmez; çatışma [proposals](../reference/proposals.md) dosyasına öneri olarak yazılır ve Erkin karar verir.
- Yöntem [`.agents/skills/README.md`](../../.agents/skills/README.md) "Sayfa kapanış kontrolü" bölümündedir. PR açıklamasında sayfa başına "mwg kontrolü" bölümü bulunur.

## Sonuçlar

- [`tasks/plan.md`](../../tasks/plan.md) "bitti" tanımı bu kontrolü içerir.
