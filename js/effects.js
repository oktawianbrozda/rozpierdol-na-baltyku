import { bulletin, markup, openMail } from "./bulletins.js";
let archive = [];
export const inbox = () => openMail(archive);
import { $, escape, portrait } from "./ui.js";
import { beep, shipSound } from "./audio.js";
const fx = $("#fx");
let generation = 0,
  queue = [],
  pushTimer;
// keepNews: zasłona czyści planszę, ale nie kasuje nieprzeczytanych powiadomień.
export function clearFx(keepNews = false) {
  generation++;
  const news = keepNews ? [...fx.querySelectorAll(".push,.review")] : [];
  if (!keepNews) {
    archive = [];
    queue = [];
    clearTimeout(pushTimer);
  }
  fx.replaceChildren(...news);
}
function overlay(cls, body, ms) {
  const el = document.createElement("div");
  el.className = cls;
  el.innerHTML = body;
  fx.append(el);
  setTimeout(() => el.remove(), ms);
  return el;
}
const readingTime = (text, min, max) =>
  Math.min(max, Math.max(min, 2500 + text.length * 80));
export function toast(text, p) {
  fx.querySelector(".toast")?.remove();
  overlay(
    "toast",
    (p ? portrait(p) : "") + escape(text),
    readingTime(text, 3500, 7000),
  );
}
function counter() {
  const el = fx.querySelector(".push small");
  if (el)
    el.textContent =
      queue.length > 1 ? "+" + (queue.length - 1) + " • dotknij" : "dotknij";
}
function nextPush() {
  const { push: item, audible } = queue[0];
  if (audible) beep("push");
  const el = document.createElement("div");
  el.className = "push";
  el.setAttribute("aria-live", "polite");
  el.innerHTML = "<small></small>" + markup(item);
  const done = () => {
    if (!el.isConnected) return;
    clearTimeout(pushTimer);
    el.remove();
    queue.shift();
    if (queue.length) nextPush();
  };
  el.setAttribute("role", "button");
  el.tabIndex = 0;
  let hold = 0,
    skip = false;
  el.onpointerdown = (e) => {
    hold = performance.now();
    el.setPointerCapture(e.pointerId);
    clearTimeout(pushTimer);
  };
  el.onpointerup = el.onpointercancel = () => {
    skip = performance.now() - hold > 350;
    pushTimer = setTimeout(done, 5000);
  };
  el.onkeydown = (e) => {
    if (e.key === "Enter" || e.key === " ") done();
  };
  el.onclick = () => {
    if (!skip) done();
    skip = false;
  };
  fx.append(el);
  counter();
  pushTimer = setTimeout(
    done,
    readingTime(item.title + item.text, 8000, 12000),
  );
}
function notify(push, audible) {
  archive.push(push);
  queue.push({ push, audible });
  if (queue.length === 1) nextPush();
  else counter();
}
function buzz(pattern) {
  try {
    if (JSON.parse(localStorage.getItem("rnb"))?.vibration)
      navigator.vibrate?.(pattern);
  } catch {}
}
export function gull(audible = true) {
  if (audible) beep("gull");
  overlay(
    "gull",
    '<svg viewBox="0 0 100 50"><path d="M0 5Q24 1 49 24Q72 0 100 8L57 34L47 43L41 31Z" fill="#eee" stroke="#264650" stroke-width="3"/></svg>',
    2900,
  );
}
export function crack() {
  beep("glass");
  buzz([160, 60, 220]);
  let paths = "";
  for (let i = 0; i < 19; i++) {
    const a = (i / 19) * 6.28,
      pts = [[0, 0]];
    let x = 0,
      y = 0;
    for (let j = 0; j < 14; j++) {
      const angle = a + Math.random() * 0.48 - 0.24;
      x += Math.cos(angle) * (j + 1) * 1.5;
      y += Math.sin(angle) * (j + 1) * 1.5;
      pts.push([x, y]);
      if (Math.random() < 0.54)
        paths +=
          '<path d="M' +
          x +
          " " +
          y +
          "l" +
          (Math.random() * 14 - 7) +
          " " +
          (Math.random() * 14 - 7) +
          ' 3 6" opacity=".55"/>';
    }
    paths += '<polyline points="' + pts.join(" ") + '"/>';
  }
  overlay(
    "cracks",
    '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><g fill="none" stroke="white" stroke-width=".16" transform="translate(' +
      (25 + Math.random() * 50) +
      ' 39)">' +
      paths +
      "</g></svg>",
    2050,
  );
}
export function impact(view, r, ship, final, drunk, mix) {
  const cell = view.querySelector('[data-i="' + r.i + '"]'),
    miss = r.kind === "miss";
  cell.classList.add("incoming");
  if (mix.fire) beep("shot");
  buzz(miss ? 15 : 55);
  const token = generation;
  if (ship) {
    if (mix.impact) shipSound(ship.id, final);
    view
      .querySelector('[data-hull="' + ship.id + '"]')
      .classList.add("sinking");
  }
  if (final) {
    view.style.transformOrigin =
      (r.i % 10) * 10 + 5 + "% " + (Math.floor(r.i / 10) * 10 + 5) + "%";
    view.classList.add("kill");
  }
  if (drunk) {
    view.classList.add("drunk");
    gull(mix.report);
  }
  setTimeout(
    () => {
      if (token !== generation) return;
      cell.classList.add(miss ? "splash" : "burst");
      for (let j = 0; j < 12; j++) {
        const dot = document.createElement("i");
        dot.style.setProperty("--a", j * 30 + "deg");
        cell.append(dot);
      }
      if (mix.impact) beep(miss ? "splash" : "boom", 0, ship ? 0.36 : 1);
      if (ship) {
        notify(bulletin(ship), mix.impact);
        if (mix.impact) beep("siren", 0.48);
      }
    },
    final ? 690 : ship ? 360 : 190,
  );
}
