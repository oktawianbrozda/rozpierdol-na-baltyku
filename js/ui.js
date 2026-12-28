import { cells, letters, coord, left } from "./game-engine.js";
export const $ = (q) => document.querySelector(q),
  app = $("#app");
export const escape = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export const button = (act, txt, cls = "", attrs = "") =>
  `<button data-act="${act}" class="${cls}" ${attrs}>${txt}</button>`;
const icons = {
  phone: "M7 2h10v20H7zM10 19h4",
  globe:
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20",
  book: "M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15",
  gear: "M4 5h16M4 12h16M4 19h16M9 2v6m6 1v6m-7 1v6",
  anchor:
    "M12 7a2.5 2.5 0 1 0-.01 0V22M6 10h12M2 14q1 6 10 8 9-2 10-8M2 18v-4l4 2m12 0 4-2v4",
  sound: "M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14",
  mute: "M3 9h4l5-4v14l-5-4H3zM16 9l6 6m-6 0 6-6",
  next: "M8 5l7 7-7 7",
  back: "M20 12H4m7-7-7 7 7 7",
  radio:
    "M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0M6 6q-6 6 0 12m12 0q6-6 0-12M3 3q-8 9 0 18M21 3q8 9 0 18",
};
export const icon = (k) =>
  `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
let assets, ships, admirals;
export function configure(data) {
  ({ assets, ships, admirals } = data);
}
export function art(group, id, cls = "") {
  const svg = assets.paths[group] + id + ".svg",
    use = group === "admirals" ? assets.useWebpAdmirals : assets.useWebpShips;
  return `<img draggable="false" alt="" class="${cls}" src="${use ? svg.replace(".svg", ".webp") : svg}" data-fallback="${svg}">`;
}
document.addEventListener(
  "error",
  (e) => {
    if (e.target.dataset?.fallback && e.target.src.endsWith(".webp"))
      e.target.src = e.target.dataset.fallback;
  },
  true,
);
export const portrait = (p) => art("admirals", admirals[p.avatar].id, "face");
export function show(html, cls = "") {
  document.body.className = cls;
  app.innerHTML = html;
  scrollTo(0, 0);
}
export function top(title, act = "home") {
  return `<header>${button(act, act === "quit" ? "Wyjdź" : icon("back"), "small", 'aria-label="Wyjdź"')}<b>${title}</b>${icon("anchor")}</header>`;
}
export function menu(s, news) {
  const item = (act, key, title, label, style) =>
    button(
      act,
      icon(key) + title + icon("next"),
      style,
      `aria-label="${label} ${title}"`,
    );
  show(
    `<div class="sea"><i></i><div class="birds"><svg viewBox="0 0 94 32" width="72"><path fill="#071620" d="M0 5Q15 6 22 14Q27 5 41 3Q27 11 22 20ZM42 16Q57 14 67 22Q77 12 94 14Q77 17 67 28Z"/></svg></div><div class="founder"></div><div class="foam"></div></div>
 <div class="mast"><strong>${icon("anchor")} FLOTA <span>RP</span></strong><div><sub>18+</sub>${button("sound", icon(s.sfx ? "sound" : "mute"), "small", 'aria-label="Efekty dźwiękowe"')}</div></div>
 <section class="hero"><div class="tag">54° 36′ N &nbsp; / &nbsp; 18° 48′ E</div>
 <h1>ROZPIERDOL<br><span>NA BAŁTYKU</span></h1>
 <p>Dwóch admirałów. Jedno morze. Zero kompetencji.</p></section>
 <section class="actions">
 ${item("local", "phone", "Podaj telefon", "📱", "primary")}
 ${item("online", "globe", "Rozpierdol online", "🌐", "steel")}
 <div class="row">${button("rules", icon("book") + "Jak rozpętać wojnę?", "link", 'aria-label="📖 Jak rozpętać wojnę?"')}${button("settings", icon("gear") + "Ustawienia", "link", 'aria-label="⚙️ Ustawienia"')}</div>
 </section>
 <footer><b>${icon("radio")} PILNE:</b><span id="news">${news}</span></footer>`,
    "menu",
  );
}
export function modal(
  title,
  content,
  actions = button("dismiss", "Rozumiem", "primary"),
) {
  const d = $("dialog");
  d.innerHTML = `<h2>${title}</h2>${content}<div class="stack">${actions}</div>`;
  if (!d.open) d.showModal();
}
export function newsTick(draw) {
  if ($("#news")) $("#news").textContent = draw("breaking_news").text;
}
export const taunts = [
  "😂 HAHAHA",
  "🖕 Pozdrawiam",
  "🎯 Naucz się celować",
  "🐟 Ale ryby bierzesz!",
  "😎 Za łatwo",
  "💀 Już po tobie",
  "🤡 Klaun",
  "🏳️ Poddaj się",
];
export function grid(state, board = {}, id = "grid") {
  const marks = state?.marks || {},
    wrecks = state?.sunk || {};
  const hulls = Object.entries({ ...board, ...wrecks })
    .map(([key, a]) => {
      const vertical = a[1] === a[0] + 10,
        start = a[0];
      return `<div data-hull="${key}" class="hull ${wrecks[key] ? "wreck" : ""}" style="top:${Math.floor(start / 10) * 10}%;left:${(start % 10) * 10}%;width:${a.length * 10}%;${vertical ? "transform:rotate(90deg) translateY(-100%)" : ""}">${art("ships", key)}</div>`;
    })
    .join("");
  return `<div class="map"><div class="cols">${[...letters].map((x) => "<span>" + x + "</span>").join("")}</div><div class="rows">${[...letters].map((_, i) => "<span>" + (i + 1) + "</span>").join("")}</div>
 <div class="grid" id="${id}">${cells.map((i) => `<button aria-label="${coord(i)} ${{ hit: "trafiony", water: "woda", miss: "pudło", sink: "wrak" }[marks[i]] || ""}" data-i="${i}" class="cell ${marks[i] || ""} ${state?.last === i ? "last" : ""}"></button>`).join("")}${hulls}
 ${Object.entries(wrecks)
   .map(([key, a]) =>
     ships
       .find((s) => s.id === key)
       .debris.map(
         (d, k) =>
           `<i class="junk" style="left:${(a[k ? a.length - 1 : 0] % 10) * 10 + (k ? 6 : 0)}%;top:${Math.floor(a[k ? a.length - 1 : 0] / 10) * 10 + (k ? 5 : 0)}%">${junk[d]}</i>`,
       )
       .join(""),
   )
   .join("")}</div></div>`;
}
const junk = {
  blacha: "🟫",
  koło: "🛟",
  tłumik: "🔩",
  olej: "⚫",
  leżak: "🪑",
  okulary: "🕶️",
  kijek: "🪵",
  pasy: "🎗️",
  umowa: "📄",
  kartka: "📃",
  puszka: "🥫",
  kapsel: "⚙️",
  zawór: "🔘",
  pompka: "🪠",
  pióro: "🪶",
  plastik: "🟨",
  łata: "🩹",
  folia: "◩",
  łopatka: "🥄",
  grabki: "🍴",
};
const money = (v) =>
  (v / 100).toLocaleString("pl-PL", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + " zł";
export function receipt(players, boards) {
  let total = 0;
  const list = players
    .map((p, i) => {
      let sum = 0;
      const lines = ships
        .filter((x) => boards[i].sunk[x.id])
        .map((s) => {
          sum += s.priceGrosz;
          return `<div><span>${s.name}</span><b>${money(s.priceGrosz)}</b></div><small>${s.note}</small>`;
        })
        .join("");
      total += sum;
      return `<hr><strong>${escape(p.nick)}</strong>${lines || "<p>Bez strat. Podejrzane.</p>"}<div>Razem <b>${money(sum)}</b></div>`;
    })
    .join("");
  return `<article class="paper">MARYNARKA WOJENNA RP<br>Oddział Strat • Mielno 01<h3>Kto ile przepierdolił</h3>${list}<hr>ŁĄCZNIE PRZEPIERDOLONO<h3>${money(total)}</h3>Płaci podatnik. Zwrotów brak.<aside></aside></article>`;
}
export function result(players, boards, w, win, zero) {
  show(
    `<div class="center"><h2 class="gold">👑 KRÓL BAŁTYKU</h2>${portrait(players[w])}<h2>${escape(players[w].nick)}</h2><p>${win.text}</p>
 <div class="tag">Honorowy Dawca Złomu Morskiego</div><h3>${escape(players[1 - w].nick)}</h3>${left(boards[w]) === 10 ? "<p>" + zero().text + "</p>" : ""}</div>
 <div class="stack">${button("reveal", "Pokaż plansze")}${button("again", "🔥 Jeszcze raz, kurwa!", "primary")}${button("home", "🏠 Wracam do domu")}</div>${receipt(players, boards)}`,
    "end",
  );
}
