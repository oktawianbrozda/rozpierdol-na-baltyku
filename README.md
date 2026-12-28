# ROZPIERDOL NA BAŁTYKU • 18+

**Dwóch admirałów. Jedno morze. Zero kompetencji.**

[Zagraj w statki](https://oktawianbrozda.github.io/rozpierdol-na-baltyku/)

![Pancernik i ORP Kaczucha na falach](assets/baltyk.webp)

## Jak grać

* **Podaj telefon**. Wpiszcie nicki, wybierzcie dowódców i przekazujcie telefon dopiero po pojawieniu się zasłony. Plansza wraca po dotknięciu „Mam telefon”.
* W **Rozpierdol online** wybierz nick i portret. Jeśli gracie na odległość, wybierz „Utwórz pokój”. Obie osoby usłyszą wszystkie efekty. Przy jednym stole wybierz „Gramy obok siebie”.
* Drugi gracz może zeskanować QR aparatem telefonu, otworzyć udostępniony link albo wpisać sześć cyfr w „Dołącz do pokoju”. Tryb i timer ustala gospodarz. QR powstaje na urządzeniu, bez zewnętrznego serwisu.
* Po chwilowej utracie sieci wróćcie do obu otwartych kart i poczekajcie na synchronizację. Gdy drugi telefon zgłosi schowanie gry, zegar się zatrzyma. Nie odświeżajcie strony w trakcie meczu.
* Wybierz okręt i pole początkowe albo przeciągnij go na planszę. Na ekranie dotykowym celownik przy przeciąganiu jest 48 px nad palcem. Dotknięcie umieszczonego okrętu obraca go. Można wielokrotnie losować układ.
* Dziesięć okrętów zajmuje 20 pól. Nie mogą się stykać, również rogami. Rozpoczyna losowo wybrany gracz. Trafienie daje kolejny strzał, pudło oddaje turę. Po zatopieniu sztab oznacza wodę wokół wraku. Wygrywa pierwszy gracz, który zatopi całą flotę rywala.
* W ustawieniach można włączyć zegar 20, 30 lub 45 sekund. Po czasie pada losowy strzał w wolne pole. Online decyduje ustawienie gospodarza. Zamknięcie karty może zakończyć grę.
* Zaczepki mają 4 sekundy przerwy. Powiadomienia i pęknięcia ekranu są efektami w grze. Mocniejsze wibracje można wyłączyć. Na iOS wibracje mogą być niedostępne.

## Gramy obok siebie

Ten tryb wymaga internetu na obu urządzeniach. Możecie korzystać z różnych sieci. Tylko jedna osoba zakłada pokój. Po każdym pudle telefony zamieniają się rolami.

| Co się dzieje | Strzelający | Obrońca |
| --- | --- | --- |
| Strzał | Działo, komunikat sztabu | Plusk lub eksplozja |
| Zatopienie | Komentarz | Odgłos jednostki, syrena i powiadomienie |
| Koniec gry | Zwycięzca słyszy meldunek | Przegrany słyszy drukarkę paragonu |

Meldunki z bitwy wyświetlają się na obu ekranach. Dźwięki tła milkną. Ikona głośnika w czasie bitwy wyłącza efekty lub narratora tylko na bieżącym urządzeniu. Jeżeli któreś z was korzysta ze słuchawek i chce słyszeć wszystko, utwórzcie zwykły pokój.

W czasie bitwy zakładka „Moja flota” pokazuje ślady ostrzału i wraki. Przytrzymaj „Przytrzymaj • flota”, żeby podejrzeć pełny układ przez maksymalnie sześć sekund. Podgląd znika po puszczeniu albo schowaniu gry. Podczas rozstawiania osłoń ekran przed rywalem.

## Instalacja i uruchomienie

Otwórz grę przez HTTPS. W Androidzie wybierz instalację w menu Chrome. Na iPhonie otwórz Safari, wybierz Udostępnij i Dodaj do ekranu początkowego. Po pierwszym pełnym pobraniu zasobów gra lokalna działa offline, dopóki przeglądarka przechowuje pamięć podręczną. Online wymaga internetu. Po pobraniu aktualizacja wchodzi po zamknięciu wszystkich okien gry i ponownym uruchomieniu. Ikona na ekranie początkowym zostaje.

Aplikacja sprawdza aktualizacje przy starcie i po powrocie z dłuższej przerwy z internetem. Możesz też wybrać Ustawienia → Sprawdź aktualizacje → Zastosuj aktualizację. Aplikacja nie przeładowuje trwającej bitwy. Jeśli otwarta jest druga karta z grą, najpierw zakończ w niej rozgrywkę i zamknij ją.

Lokalnie wystarczy w katalogu repozytorium uruchomić `python3 -m http.server 3000` i otworzyć http://localhost:3000/. Moduły JS i pobieranie JSON wymagają HTTP lub HTTPS. Nie ma kroku budowania ani zależności npm do instalacji.

## Publikacja i domena

* **GitHub Pages**. Wgraj zawartość katalogu głównego do gałęzi `main`. W Settings → Pages wybierz Deploy from a branch, main, / (root) i Save. Po zakończeniu pages build and deployment adres jest widoczny w tym samym miejscu. W tym repozytorium publikacja jest już skonfigurowana.
* **Cloudflare Pages lub Netlify**. Podłącz repozytorium, zostaw pustą komendę budowania i ustaw katalog publikacji na katalog główny z index.html. W Netlify można też przeciągnąć rozpakowany katalog do panelu wdrażania.
* **Własna domena**. Zweryfikuj własność domeny w GitHub, następnie w Settings → Pages wpisz ją w Custom domain. Dla subdomeny utwórz w DNS rekord CNAME wskazujący na `oktawianbrozda.github.io`, bez ścieżki. Dla domeny głównej użyj [aktualnych rekordów GitHuba](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site). Po wystawieniu certyfikatu zaznacz Enforce HTTPS. Linki do pokoi i PWA korzystają z bieżącego adresu strony. Ustawienia są osobne dla każdej domeny.
* Po zmianach zasobów uruchom w katalogu głównym `python3 tools/cache.py` i dołącz zaktualizowany `sw.js` do zmian. Plik jest już gotowy dla tego wydania. Skrypt oblicza wersję i dodaje efekty do pamięci offline. Nagrania narratora pobierane są na żądanie.

## Firebase w trzech krokach

Obecna wersja jest podłączona. Przy własnej kopii podmień konfigurację, aby korzystać z własnego limitu usług i oddzielnych pokoi.

1. W [Firebase Console](https://console.firebase.google.com/) utwórz projekt na darmowym planie Spark. W Build → Authentication → Sign-in method włącz Anonymous. W Build → Realtime Database utwórz bazę, najlepiej w Europie, w trybie zablokowanym.
2. W Realtime Database → Rules zastąp zawartość edytora całym [plikiem reguł](data/firebase-rules.json) i kliknij Publish. Reguły dotyczą dedykowanej bazy gry. Nie nadpisuj nimi reguł bazy z innymi aplikacjami.
3. W Project Overview dodaj aplikację Web bez Firebase Hosting. W [konfiguracji](data/online-config.js) ustaw `enabled: true` i zastąp zawartość `firebase` publicznym obiektem z General → Your apps → Config, wraz z databaseURL. [Szablon](data/online-config.example.js) ma połączenie wyłączone. Zaktualizuj wersję cache i wypchnij zmiany. Sprawdź z dwóch urządzeń lub kart.

Publiczna konfiguracja aplikacji internetowej jest widoczna dla każdego. Nigdy nie publikuj konta serwisowego, kluczy prywatnych ani sekretów dostawców nagrań. O dostępie decydują reguły. Jeśli ograniczasz klucz API według domeny, uwzględnij adres Pages i własną domenę. Plan Spark ma limity ruchu, jednoczesnych połączeń i uwierzytelniania.

## Dane i protokół

Gra przechowuje w localStorage tylko klucz `rnb` z ustawieniami, ostatnim nickiem oraz awatarem. Nie ma historii gier ani tabel wyników. Service Worker przechowuje statyczne zasoby. Autoryzacja anonimowa jest w pamięci. Zakończenie normalną drogą próbuje usunąć pokój i tymczasowe konto. Awaryjne zamknięcie karty może pozostawić wpis w Authentication i nieaktywny pokój. Po 4 godzinach od założenia reguły blokują dostęp do starego pokoju i pozwalają wykorzystać kod ponownie. Nie jest to planowane automatyczne kasowanie wszystkich rekordów.

Kod daje możliwość zajęcia drugiego miejsca. Udostępniaj go znajomemu. Dwa identyfikatory Firebase mają własne pola nadawcze. W bazie znajduje się ostatni pakiet każdego klienta, ze znacznikiem aktywności i potwierdzeniem odbioru. Klient trzyma kolejkę w pamięci, ponawia niepotwierdzone pakiety i sprawdza numer sekwencji, rundę, turę oraz moveId. Nie przesyła całej floty podczas bitwy. Właściciel planszy rozstrzyga strzał, po zakończeniu klienci wymieniają układy. Zegar działa na urządzeniu strzelającego. To rozgrywka dla znajomych, zmodyfikowany klient mógłby oszukiwać. Nie ma zaufanego arbitra. Usunięcie procesu przez system, odświeżenie albo wygaśnięcie pokoju przerywa sesję.

## Grafiki i nagrania

* [18 promptów i podmiana SVG na WebP](docs/GRAPHICS-PROMPTS.md)
* [300 kwestii, masowa synteza, 10 promptów SFX i obsługa MP3](docs/AUDIO-PROMPTS.md)
* [Teksty](data/comments.json) • [Okręty i ceny w groszach](data/ships.json) • [Admirałowie](data/admirals.json)

Gra ma 10 osobnych odgłosów okrętów, 6 nagrań otoczenia i efektów, syntezę Web Audio, portrety i jednostki SVG. W Ustawieniach rozwiń „Odsłuch • 10 okrętów i radio”. Wybierz „Zatop”, żeby usłyszeć efekt, albo „Killcam”, żeby sprawdzić wersję spowolnioną do 58%. Test radia odczytuje przykładowy meldunek.

300 meldunków to teksty. Domyślnie czyta je lokalny polski głos urządzenia. Jeśli go brak, pozostają napisy i efekty. Filtr radia dotyczy nagrań MP3. Zasoby instalowane domyślnie nie wymagają zewnętrznych usług audio.

## Kontrola jakości

`node tests/check.mjs` w Node 24 sprawdza zasady, losowanie, serie, ceny, talie meldunków, zgodność komentarzy, podział dźwięku oraz pliki efektów. Test nie korzysta z sieci. Ręczna próba wersji online powinna obejmować dwa urządzenia, rozłączenie i powrót, pudło, serię trafień, pokazanie plansz po wygranej oraz obustronny rewanż. Do lokalnej próby można uruchomić emulatory Authentication na 9099 i Realtime Database na 19001, wgrać reguły oraz dodać `emulator: true` obok `enabled` w lokalnej kopii konfiguracji z projektem demonstracyjnym. Ten przełącznik działa tylko na 127.0.0.1.

## Biblioteki

Lokalne fonty Barlow, Barlow Condensed i IBM Plex Mono mają licencje OFL w assets/fonts. Moduły Firebase JS SDK 11.10.0 z gstatic mają [licencję Apache 2.0](js/vendor/LICENSE.txt). Ścieżki importów SDK zmieniono na lokalne i pominięto odniesienia do map źródeł.

Kody QR powstają dzięki qrcode-generator 2.0.4 na [licencji MIT](js/vendor/QR-LICENSE.txt).
