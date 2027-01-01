# PŁYTOTEKA 0.9.9 (Android APK — GitHub Actions)

Konfiguracja repozytorium przygotowana pod budowanie pliku **Android APK** w GitHub Actions (Capacitor 6 + `@capacitor/filesystem` + `@capacitor/share`).

## Co nowego w wersji 0.9.9
- **Czysty start (bez wbudowanej kolekcji testowej)** + **Ekran powitalny** z szybkimi kartami: *Zeskanuj pierwszą płytę*, *Importuj JSON / Discogs CSV* oraz *Wyszukaj po wykonawcy i tytule*.
- **Statystyki kolekcji (bez cen):** rozkład nośników, wykres dekad, Top 5 wykonawców, zakres lat i kompletność okładek.
- **Prawdziwy zapis kopii jako plik `.json`:** używa natywnych wtyczek `@capacitor/filesystem` i `@capacitor/share` w Android APK (systemowe okno zapisu/udostępnienia — Dysk Google, Pliki, e-mail) + import prosto z wybranego pliku `.json`.
- **Import z Discogs (CSV):** wybór pliku `.csv` lub wklejenie treści z automatycznym mapowaniem kolumn Discogs i dociąganiem okładek.
- **Tracklisty w szczegółach płyty:** pobieranie listy utworów z iTunes, MusicBrainz i Discogs (z zapisem lokalnym offline i w kopii JSON).
- **Szybki indeks na boku Regału:** automatycznie dopasowany do wybranego sortowania (`A–Z` wykonawców, `A–Z` tytułów albo dekady `1980s / 1990s / 2000s`, z obsługą kliknięcia i przesuwania kciukiem).
- **Uporządkowana zakładka „Więcej”:** czytelne, zwijane sekcje (*Statystyki*, *Kopia zapasowa i import*, *Wygląd, siatka i funkcje*, *Katalog Discogs*, *Czyszczenie*).
