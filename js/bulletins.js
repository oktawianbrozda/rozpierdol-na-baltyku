import { modal, escape, button } from "./ui.js";
const originals = {
  wpierdol: "whatsapp",
  gruba_grazyna: "gmail",
  parawan: "facebook",
  kredyt_hipoteczny: "bank",
  szwagier: "messages",
  ponton: "olx",
  kaczucha: "instagram",
  materac: "facebook",
  wiaderko: "gmail",
};
const logos = {
  olx: ["", "#002f34"],
  messages: ["", "#16bb4e"],
  bank: ["", "#134fa0"],
  whatsapp: ["WhatsApp", "#09874c"],
  spotify: ["Spotify", "#0b8745"],
  revolut: ["Revolut", "#151821"],
  allegro: ["Allegro", "#f64909"],
  tinder: ["Tinder", "#f53b62"],
  messenger: ["Messenger", "#4059ff"],
  facebook: ["Facebook", "#1267ec"],
  instagram: ["Instagram", "linear-gradient(40deg,#fb811c,#e40071,#7330ad)"],
  uber: ["Uber", "#000"],
  gmail: ["Gmail", "#ca3632"],
};
const variants = {
  rozpierdol: [
    [
      "gmail",
      "Kancelaria Premiera",
      "Do wszystkich. Kto podpisał zgodę na wodowanie tego gówna?",
    ],
    [
      "instagram",
      "Marynarka RP",
      "Twoja relacja „Niezatapialny” jest już wspomnieniem.",
    ],
    [
      "revolut",
      "Płatność odrzucona",
      "Brakuje ci tylko 479 999 997 zł. Może rozbijemy to na cztery?",
    ],
  ],
  wpierdol: [
    [
      "allegro",
      "Mechanik Mirek",
      "Sprzedawca oznaczył tłumik jako dostarczony. Lokalizacja • dno.",
    ],
    [
      "facebook",
      "Passat B5 • Polska",
      "Mirek pyta, czy ten diesel dużo pije. Obecnie cały Bałtyk.",
    ],
    [
      "uber",
      "Twój kierowca czeka",
      "Mirek zakończył kurs w wodzie. Jak oceniasz czystość pojazdu?",
    ],
  ],
  gruba_grazyna: [
    [
      "whatsapp",
      "Grażyna",
      "Ja tylko usiadłam. Leżak sam strzelił. Wyślijcie drugi.",
    ],
    [
      "instagram",
      "Pensjonat Mielno",
      "Oznaczono Cię w rolce „Basen był tu jeszcze rano”.",
    ],
    ["gmail", "Recepcja", "Przedłużenie pobytu pod wodą nie obejmuje śniadań."],
  ],
  parawan: [
    [
      "allegro",
      "Spór o zamówienie",
      "Opis mówił „wiatroodporny”. Sprzedawca twierdzi, że to była torpeda.",
    ],
    [
      "facebook",
      "Mielno • ogłoszenia",
      "Oddam 4 kijki. Stan dobry, odbiór z pleców męża.",
    ],
    [
      "tinder",
      "Nowa para",
      "Pasujecie do siebie! Oboje macie problem ze stawianiem granic.",
    ],
  ],
  kredyt_hipoteczny: [
    [
      "revolut",
      "Zaktualizowano saldo",
      "Nieruchomość jest już ruchomością. Rata zostaje.",
    ],
    [
      "gmail",
      "Bank • dział hipotek",
      "Uznaliśmy zalanie. Wymagamy zdjęcia suchego lokalu.",
    ],
    [
      "whatsapp",
      "Doradca kredytowy",
      "Proszę się nie martwić. Dług umie pływać.",
    ],
  ],
  szwagier: [
    [
      "whatsapp",
      "Żona",
      "Mój ojciec widział transmisję. Kazał ci już nie mówić do niego tato.",
    ],
    [
      "messenger",
      "Szwagier",
      "Usuń film zanim Iwona wróci z pracy. Ten drugi też.",
    ],
    [
      "uber",
      "Szwagier udostępnia kurs",
      "Miejsce odbioru to boja numer siedem. Kierowca zadaje pytania.",
    ],
  ],
  ponton: [
    [
      "allegro",
      "Ponton • gwarancja",
      "Reklamacja odrzucona. Pompka wyraźnie do użytku na lądzie.",
    ],
    [
      "tinder",
      "Nowy superlajk",
      "Ktoś też szuka czegoś bez zobowiązań i powietrza.",
    ],
    [
      "messenger",
      "Kupujący z OLX",
      "Zamiana na rower bez kół? Dorzucę pompkę.",
    ],
  ],
  kaczucha: [
    [
      "spotify",
      "Twoje podsumowanie",
      "Przez 2137 minut słuchasz jednego wykonawcy. To kaczka.",
    ],
    [
      "instagram",
      "Kaczucha nadaje na żywo",
      "Transmisja zakończyła się z powodu utraty zasięgu na głębokości.",
    ],
    ["whatsapp", "Mama", "To była ta dobra kaczka do wanny. Nie odzywaj się."],
  ],
  materac: [
    ["tinder", "Nowa wiadomość", "W opisie było, że wytrzymujesz dłużej."],
    [
      "spotify",
      "Nowy podcast",
      "„Pssssss” • osiem godzin odgłosów uchodzącego powietrza.",
    ],
    ["messenger", "Ratownik", "Pana materac już na brzegu. Pan jeszcze długo?"],
  ],
  wiaderko: [
    [
      "gmail",
      "Nadzór budowlany",
      "Pański zamek nie ma odbioru. Proszę przesłać dwie kopie mokrego piachu.",
    ],
    [
      "facebook",
      "Zaginione • Hel",
      "Łopatka ostatnio widziana z czerwonym wiaderkiem. Proszę udostępniać.",
    ],
    [
      "allegro",
      "Oceń zakup",
      "Czy zestaw plażowy spełnił oczekiwania? Grabki wysłały sygnał SOS.",
    ],
  ],
};
const bags = {};
export function bulletin(ship) {
  const bag = (bags[ship.id] ??= []);
  if (!bag.length)
    bag.push(
      ...[
        { ...ship.push, key: originals[ship.id] },
        ...variants[ship.id].map(([key, title, text]) => ({
          key,
          title,
          text,
        })),
      ].sort(() => Math.random() - 0.5),
    );
  return bag.pop();
}
export function markup(item) {
  const { key, title, text } = item;
  const [name, bg] = logos[key] || [
    title,
    title === "ALERT RCB" ? "#b52124" : "#174867",
  ];
  const logo = key
    ? '<img alt="" src="./assets/apps/' + key + '.svg">'
    : title === "ALERT RCB"
      ? "!"
      : title === "OLX"
        ? "OLX"
        : "⚓";
  return (
    '<div class="notice"><b style="background:' +
    bg +
    '">' +
    logo +
    "</b><div><strong>" +
    (key && name ? name + " · " : "") +
    escape(title) +
    "</strong>" +
    escape(text) +
    "</div></div>"
  );
}
export function openMail(items) {
  modal(
    "Depesze z bitwy",
    '<div class="mail">' +
      (items.length
        ? items.slice().reverse().map(markup).join("")
        : "<p>Tu wpadną powiadomienia po zatopieniu okrętu.</p>") +
      "</div>",
    button("dismiss", "Wracam", "primary"),
  );
}
