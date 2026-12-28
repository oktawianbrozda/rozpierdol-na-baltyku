# Audio • głos sztabu i odgłosy jednostek

W repozytorium jest już 10 odgłosów okrętów w `assets/audio/ships/`. Pliki w `assets/audio/sea/` to fale, wystrzał, plusk, wybuch, trzask szkła i drukowanie paragonu. Materiał dźwiękowy powstał z wygenerowanych efektów i syntezy. Gdy klip okrętu jest niedostępny, gra potrafi odtworzyć efekt proceduralny. W domyślnym zestawie nie ma nagranych dialogów. Kwestie czyta lokalny polski głos systemowy, jeśli jest dostępny. Opcjonalne MP3 narratora zapewnią jednolite brzmienie i działanie filtra krótkofalówki na nagraniach. Nie wysyłaj kluczy API do przeglądarki ani do repozytorium.

## 300 meldunków

1. Wybierz jeden polski głos. Przykładowa instrukcja dla lektora lub syntezy mowy brzmi „Mężczyzna, około 55 lat. Niski, lekko zachrypnięty głos. Doświadczony dowódca marynarki. Mów po polsku, krótko, z absolutną powagą i suchą ironią. Przeczytaj dokładnie kwestię. Bez muzyki, szumu, sygnału radiowego i dodatkowych słów”.
2. Przetwarzaj po kolei elementy wszystkich tablic z data/comments.json. Treść to pole text. Nazwa pliku pochodzi z id, np. `assets/audio/comments/miss_001.mp3`. Polecenie `python3 tools/audio.py` bez opcji tylko liczy pliki. Opcjonalnie na własnym komputerze ustaw w środowisku OPENAI_API_KEY, a następnie uruchom `python3 tools/audio.py --generate --limit 1`. Odsłuchaj próbkę. Gdy zaakceptujesz koszt usługi syntezy i treści, uruchom `python3 tools/audio.py --generate --limit 300`. Skrypt pomija istniejące pliki, można go wznowić. Wywołania API są płatne i wysyłają tekst do usługi. Skrypt nie jest częścią aplikacji. Inna metoda to nagranie własnego głosu i zapis pod identycznymi nazwami.
3. Eksportuj czyste mono MP3, 44,1 lub 48 kHz, około 128 kb/s, bez ciszy na początku, około −16 LUFS, szczyty do −1 dBTP. Większość wypowiedzi mieści się w 1,5–3 s, dłuższych nie ucinaj. Dodaj informację o syntezie w opisie gry, jeśli korzystasz z głosu AI.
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

