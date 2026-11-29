# ADR-027: Yönetim kabuğunun telefon görünümü

## Durum

Kabul edildi. [ADR-002](ADR-002-navigation-rules.md)'nin telefon kuralının (modüller alt çubukta, sayfalar üstte yatay listede) Yönetim kabuğu için yerine geçer.

## Tarih

2026-11-29

## Bağlam

Yönetim kabuğunda sekiz modül ve kırktan fazla sayfa vardır. Telefondaki alt çubuk ve sayfa satırı bu kabukta işi zorlaştırdı (depo sahibi).

## Karar

- **Yönetim kabuğunda telefon görünümü, daraltılmış masaüstü görünümüdür.** Alt çubuk, sayfa satırı ve telefona özel düğme yoktur.
- Kenar çubuğu dar ekranda gizlidir ve üst banttaki düğmeyle açılır; bu, shadcn `sidebar` bileşeninin kendi davranışıdır. Tek ek davranış: açılan menü sayfa seçilince kendiliğinden kapanır (depo sahibi).
- Platform ve Ben kabukları telefonda ADR-002'deki gibi kalır.

## Sonuçlar

- Birden çok sayfalı modül seçilince menü açık kalır, sayfa seçilince kapanır. Tek sayfalı modül menüyü hemen kapatır.
- Merkez seçimi ve "Kullanıcı değiştir" masaüstündeki yerlerindedir: menünün başında ve sol alt köşesinde.
