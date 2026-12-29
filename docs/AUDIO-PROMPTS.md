# Audio • głos sztabu i odgłosy jednostek

W repozytorium jest już 10 odgłosów okrętów w `assets/audio/ships/`. Pliki w `assets/audio/sea/` to fale, wystrzał, plusk, wybuch, trzask szkła i drukowanie paragonu. Materiał dźwiękowy powstał z wygenerowanych efektów i syntezy. Gdy klip okrętu jest niedostępny, gra potrafi odtworzyć efekt proceduralny. Gotowe dialogi nagrano w ElevenLabs, głosem Edmund – Tired Old Man. Osiem efektów strzałów znajdziesz w `assets/audio/gags/`. Nie wysyłaj kluczy API do przeglądarki ani do repozytorium.

## Aktualizacja biblioteki Edmunda

Wydanie zawiera 1 205 nagrań. Z losowania wyłączonych jest 449 starszych tekstów bez MP3. Zwykła rozgrywka nie wykonuje wywołań ElevenLabs. Instrukcja poniżej dotyczy wyłącznie dodawania nowych tekstów.

Opowieści w kategorii `plot` tworzą trójki o kolejnych numerach, zaczynając od 001–003. Dodawaj zawsze komplet trzech kwestii razem z nagraniami. Krótkie wejścia między historiami są w `air`, a reakcje na przebieg bitwy w kategoriach `live_*`. Opcjonalne pole `fx` dobiera dźwięk ze studia w funkcji `booth` w `js/audio.js`.

1. Dopisz tekst w odpowiedniej kategorii w `data/comments.json`. Nie zmieniaj identyfikatorów pozostałych nagrań. Każdy tekst wymaga jednego MP3 o identycznej nazwie, np. `assets/audio/comments/miss_001.mp3`. Kategoria `breaking_news` służy wyłącznie do wyświetlania na pasku. Polecenie `python3 tools/audio.py` bez opcji sprawdza liczbę nagrań. Jeśli zmieniasz treść pod istniejącym ID, odłóż poprzedni plik poza katalog gry przed sprawdzeniem braków.
2. Uruchom `python3 tools/elevenlabs.py` i zapisz wynik lokalnie jako plik TSV poza repozytorium. Zestawienie zawiera tylko braki i wskazówki aktorskie. Sprawdź najpierw historię wygenerowanych plików w ElevenLabs. Jeśli tekst i głos się zgadzają, pobierz istniejący klip, nadaj mu nazwę z zestawienia i uruchom skrypt ponownie.
3. W ElevenLabs Flows wybierz głos Edmund – Tired Old Man oraz obsługujący emocje model syntezy mowy. Do listy tekstów przenieś same wartości kolumny `prompt` z TSV, po jednej na element. Podepnij listę do pola tekstowego w trybie osobnego wykonania dla każdego elementu. Ustaw jedno nagranie na tekst. Sprawdź wycenę i zacznij od krótkiej próbki. Generowanie jest płatne. Pracuj małymi partiami i dopasowuj pobrane MP3 po treści do nazw w pierwszej kolumnie. Zachowaj oryginalną wysokość głosu, bez dodawania szumu i muzyki. Przed kolejną partią odśwież wykaz braków. Stara opcja `tools/audio.py --generate` używa innego głosu i dostawcy.
4. Uruchom `python3 tools/audio.py --sync` i `python3 tools/cache.py`. Pierwszy skrypt zapisze dostępne identyfikatory oraz flagi useExternalCommentAudio i useExternalShipAudio w data/assets-manifest.json. Zatwierdź zmienione pliki, w tym MP3. Lista musi być zgodna z plikami na hostingu. Gra pobiera tylko używane meldunki. Po usunięciu lub dodaniu plików ponów synchronizację. Pamięć offline przechowuje efekty i już pobrane meldunki.
5. Wybierz poziom filtra, otwórz Ustawienia → Odsłuch i dotknij „Test radia”. Jeśli używasz własnych nagrań, nie nakładaj efektu radia przed eksportem. Głos urządzenia jest odtwarzany poza Web Audio i nie przechodzi przez ten filtr.

## 10 efektów w assets/audio/ships

Poniższe prompty służą do przygotowania alternatywnych wersji efektów. Każdy generuj osobno. Plik zapisz pod wskazaną nazwą i uruchom oba skrypty z kroku 4. Dla automatyzacji treść każdej sceny jest też w polu audio w data/ships.json, a nazwa w id. Wszystkie pliki można tworzyć partiami.

### ORP Rozpierdol • `rozpierdol.mp3`

Oryginalny efekt komediowy do polskiej gry wojennej. Realistyczny, wyraźny pierwszy plan, maksymalnie 2,5 s, minimum 1,2 s. Przesterowany drżący róg okrętowy, wyjąca syrena przeciwlotnicza, chór alarmów samochodowych i potężne basowe jebnięcie. Zmieść zdarzenia kolejno w jednym krótkim ujęciu. Bez muzyki, dodatkowego narratora i tła. Nie dodawaj wybuchu zatopienia ani spowolnienia, gra nakłada je osobno.

### ORP Wpierdol • `wpierdol.mp3`

Oryginalny efekt komediowy do polskiej gry wojennej. Realistyczny, wyraźny pierwszy plan, maksymalnie 2,5 s, minimum 1,2 s. Sekunda zimnego rozruchu 1.9 TDI, chy-chy-chy-WRRUTUTU, wydech strzela jak haubica, metaliczny brzęk tłumika na asfalcie. Zmieść zdarzenia kolejno w jednym krótkim ujęciu. Bez muzyki, dodatkowego narratora i tła. Nie dodawaj wybuchu zatopienia ani spowolnienia, gra nakłada je osobno.

### ORP Gruba Grażyna • `gruba_grazyna.mp3`

Oryginalny efekt komediowy do polskiej gry wojennej. Realistyczny, wyraźny pierwszy plan, maksymalnie 2,5 s, minimum 1,2 s. Skrzypienie przeciążonego leżaka, TRZASK plastiku, dokładnie 0,3 s ciszy w locie i tsunami jak po bombie głębinowej. Zmieść zdarzenia kolejno w jednym krótkim ujęciu. Bez muzyki, dodatkowego narratora i tła. Nie dodawaj wybuchu zatopienia ani spowolnienia, gra nakłada je osobno.

### ORP Parawan • `parawan.mp3`

Oryginalny efekt komediowy do polskiej gry wojennej. Realistyczny, wyraźny pierwszy plan, maksymalnie 2,5 s, minimum 1,2 s. Kij smaga palec, łopot tkaniny przy 80 km/h, odwijana sprężyna, urwane „kurwa!” zagłuszone wichurą. Zmieść zdarzenia kolejno w jednym krótkim ujęciu. Bez muzyki, dodatkowego narratora i tła. Nie dodawaj wybuchu zatopienia ani spowolnienia, gra nakłada je osobno.

### ORP Kredyt Hipoteczny • `kredyt_hipoteczny.mp3`

Oryginalny efekt komediowy do polskiej gry wojennej. Realistyczny, wyraźny pierwszy plan, maksymalnie 2,5 s, minimum 1,2 s. Dwa irytujące piknięcia odmowy terminala, stalowa klatka zatrzaśnięta, rozsypane groszówki, złowrogi niski akord grozy. Zmieść zdarzenia kolejno w jednym krótkim ujęciu. Bez muzyki, dodatkowego narratora i tła. Nie dodawaj wybuchu zatopienia ani spowolnienia, gra nakłada je osobno.

### ORP Szwagier • `szwagier.mp3`

Oryginalny efekt komediowy do polskiej gry wojennej. Realistyczny, wyraźny pierwszy plan, maksymalnie 2,5 s, minimum 1,2 s. Metaliczne pssyt puszki piwa, gruby bek z radiowym echem, potknięcie o krzesło, kaskada tłuczonych butelek i urwane „spokojnie, trzymam”. Zmieść zdarzenia kolejno w jednym krótkim ujęciu. Bez muzyki, dodatkowego narratora i tła. Nie dodawaj wybuchu zatopienia ani spowolnienia, gra nakłada je osobno.

### ORP Ponton • `ponton.mp3`

Oryginalny efekt komediowy do polskiej gry wojennej. Realistyczny, wyraźny pierwszy plan, maksymalnie 2,5 s, minimum 1,2 s. Gumowe błooong, nerwowe szur-puk szur-puk pompki nożnej na pełnej kurwie, strzał pękniętego szwu jak z korkowca. Zmieść zdarzenia kolejno w jednym krótkim ujęciu. Bez muzyki, dodatkowego narratora i tła. Nie dodawaj wybuchu zatopienia ani spowolnienia, gra nakłada je osobno.

### ORP Kaczucha • `kaczucha.mp3`

Oryginalny efekt komediowy do polskiej gry wojennej. Realistyczny, wyraźny pierwszy plan, maksymalnie 2,5 s, minimum 1,2 s. Niewinne kwak, paniczne KWAA-KWA-KWA-KWWWRRAAAAK rozjechanej gumowej zabawki, plusk i samotny pisk uciekającego powietrza. Zmieść zdarzenia kolejno w jednym krótkim ujęciu. Bez muzyki, dodatkowego narratora i tła. Nie dodawaj wybuchu zatopienia ani spowolnienia, gra nakłada je osobno.

### ORP Materac • `materac.mp3`

Oryginalny efekt komediowy do polskiej gry wojennej. Realistyczny, wyraźny pierwszy plan, maksymalnie 2,5 s, minimum 1,2 s. Pffff rozdartego plastiku, przeciągłe pierdnięcie zaworu o oktawę w dół jak puszczony balon, jęk „o kurwa, mój kręgosłup”. Zmieść zdarzenia kolejno w jednym krótkim ujęciu. Bez muzyki, dodatkowego narratora i tła. Nie dodawaj wybuchu zatopienia ani spowolnienia, gra nakłada je osobno.

### ORP Wiaderko • `wiaderko.mp3`

Oryginalny efekt komediowy do polskiej gry wojennej. Realistyczny, wyraźny pierwszy plan, maksymalnie 2,5 s, minimum 1,2 s. Pusty plastikowy TUNG-TRZASK o głowę, grzechot grabek i łopatki na kamieniach, tępy odgłos mokrego piasku na klacie. Zmieść zdarzenia kolejno w jednym krótkim ujęciu. Bez muzyki, dodatkowego narratora i tła. Nie dodawaj wybuchu zatopienia ani spowolnienia, gra nakłada je osobno.

