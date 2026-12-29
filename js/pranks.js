import { $, button } from "./ui.js";
import { beep, speak } from "./audio.js";
import { toast } from "./effects.js";

export const tricks = [
  ["📣", "Trąbka", "klakson", "zatrąbił ci prosto w ucho."],
  ["🦆", "Kaczka", "kwakwakwa", "nasłał na ciebie wściekłą kaczkę."],
  ["💩", "Nalot", "pierd", "zesrał ci się na ekran."],
  ["🪽", "Mewa", "gull", "wypuścił mewę bojową."],
  ["💨", "Wiatr", "pierd", "puścił bąka z wiatrem."],
  ["🤡", "Klaun", "trabka", "zatrudnił klauna. Masz konkurencję."],
];
export function prank(from, n, line) {
  const [emoji, , sound, desc] = tricks[n];
  beep(sound);
  const el = document.createElement("div");
  el.className = "flyby";
  el.textContent = emoji;
  $("#fx").append(el);
  setTimeout(() => el.remove(), 2200);
  toast(from + " " + desc);
  if (line) speak(line);
}
const alerts = [
  ["Bateria 1%", "Podłącz godność."],
  ["Temperatura", "iPhone się przegrzał od Twoich pudeł."],
  ["AirDrop", "Przeciwnik udostępnia Ci plik „celność.pdf”."],
  ["Wykryto ciecz", "Prawdopodobnie łzy przeciwnika."],
  ["Pamięć prawie pełna", "Usuń 47 GB kompromitacji."],
  ["Face ID", "Nie poznaję cię po tym strzale."],
  ["Czas przed ekranem", "Minęło 14 minut. Nadal nic."],
];
export function easter() {
  if ($(".ios-joke") || $("dialog").open || document.hidden) return;
  const [title, desc] = alerts[Math.floor(Math.random() * alerts.length)];
  const b = document.createElement("button");
  b.className = "ios-joke";
  b.innerHTML =
    "<small>BAŁTYK • 18+</small><b>" +
    title +
    "</b>" +
    desc +
    "<strong>OK</strong>";
  b.onclick = () => b.remove();
  $("#fx").append(b);
  beep("push");
  setTimeout(() => b.remove(), 4800);
}
export function review(i, line) {
  const v = document.createElement("div");
  v.className = "review";
  v.style.setProperty("--tilt", ((i % 10) - 5) * 1.5 + "deg");
  v.innerHTML =
    "<div><b>● VAR　 KAMERA 0" +
    ((i % 4) + 1) +
    "</b><section><i></i><i></i><em>⊕</em></section><strong>ANALIZA STRZAŁU • " +
    String.fromCharCode(65 + (i % 10)) +
    (1 + Math.floor(i / 10)) +
    "</strong></div>";
  $("#fx").append(v);
  beep("gwizdek");
  setTimeout(() => {
    if (!v.isConnected) return;
    v.classList.add("offside");
    v.innerHTML =
      "<div><b>WERDYKT VAR</b><strong>SPALONY. Jesteś po prostu ślepy.</strong></div>";
    beep("bad");
    if (line) speak(line);
    setTimeout(() => v.remove(), 2750);
  }, 3000);
}
export function bell() {
  return button(
    "inbox",
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 17h16l-2-3V9a6 6 0 0 0-12 0v5zM10 20q2 3 4 0M12 3V1"/></svg>',
    "small bell",
    'aria-label="Powiadomienia z bitwy"',
  );
}
