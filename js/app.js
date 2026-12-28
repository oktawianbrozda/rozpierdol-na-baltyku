import {
  pick,
  resolve,
  apply,
  complete,
  category,
  tension,
  left,
  Clock,
  empty,
  randomTarget,
  coord,
} from "./game-engine.js";
import { placement } from "./placement.js";
import { decks } from "./comments.js";
import { connect, firebaseEnabled } from "./net.js";
import {
  $,
  app,
  taunts,
  icon,
  art,
  portrait,
  menu,
  button as btn,
  show,
  top,
  modal,
  escape as esc,
  grid,
  newsTick,
  result,
  configure,
} from "./ui.js";
import { init, beep, speak, silence, unlock } from "./audio.js";
import { impact, toast, clearFx, gull, crack } from "./effects.js";

const settings = {
  sfx: true,
  narrator: true,
  radioFilter: "light",
  vibration: true,
  timer: 0,
  theme: "radar",
  nickname: "",
  avatar: 0,
};
try {
  const saved = JSON.parse(localStorage.getItem("rnb"));
  for (const k in settings)
    if (typeof saved?.[k] === typeof settings[k]) settings[k] = saved[k];
} catch {}
function save() {
  document.documentElement.dataset.theme = settings.theme;
  try {
    localStorage.setItem("rnb", JSON.stringify(settings));
  } catch {}
}
save();
const load = async (file) => (await fetch("./data/" + file + ".json")).json();
const [ships, admirals, assets, comments] = await Promise.all(
  ["ships", "admirals", "assets-manifest", "comments"].map(load),
).catch(() => {
  app.textContent = "Błąd ładowania. Sprawdź internet i odśwież stronę.";
  return [];
});
if (!ships) throw Error("Brak danych");
configure({ ships, admirals, assets });
init(settings, assets);
document.addEventListener("pointerdown", unlock, { passive: true });
document.addEventListener("keydown", unlock);
const draw = decks(comments),
  clock = new Clock();
let wobble,
  phase,
  online,
  players,
  me,
  turn,
  boards,
  fleets,
  ready,
  round,
  moveId,
  busy,
  showMine,
  passNext,
  profileIndex,
  avatar,
  pranks,
  report = "",
  timer,
  first,
  net,
  connected,
  remoteReady,
  again,
  code,
  waitingShot,
  queued,
  stamp = 0,
  sendAfter = 0,
  acceptAfter = 0,
  invite = new URL(location.href).searchParams.get("room");
const other = () => 1 - me;
const later = (fn, ms) => {
  const s = stamp;
  setTimeout(() => {
    if (s === stamp) fn();
  }, ms);
};
const send = (type, body = {}) => net?.send({ type, round, ...body });
function reset() {
  stamp++;
  clearFx();
  silence();
  boards = [empty(), empty()];
  fleets = [null, null];
  pranks = [false, false];
  wobble = [false, false];
  again = remoteReady = ready = busy = showMine = false;
  report = "";
  waitingShot = queued = null;
  moveId = 0;
  first = pick([0, 1]);
  sendAfter = acceptAfter = 0;
}
function home() {
  $("dialog").close();
  net?.close();
  net = null;
  online = false;
  round = 1;
  me = 0;
  players = [];
  connected = false;
  code = "";
  phase = "home";
  remoteAgain = false;
  reset();
  history.replaceState(null, "", location.pathname);
  menu(settings, draw("breaking_news").text);
}
function profile(i) {
  phase = "profile";
  profileIndex = i;
  avatar =
    i === 0 && admirals[settings.avatar]
      ? settings.avatar
      : (players[0].avatar + 1) % 8;
  show(
    top("Wybierz admirała") +
      `<div class="tag">${online ? "Łączność morska" : "Gracz 0" + (i + 1)}</div><label>Twój nick<input maxlength="16" id="nick" autocomplete="off" placeholder="Wpisz nick" value="${esc(i ? "" : settings.nickname)}"></label>
 <div class="portraits">${admirals.map((a, j) => btn("avatar", art("admirals", a.id) + "<span>" + a.name.split(" ").pop() + "</span>", "", 'data-j="' + j + '"')).join("")}</div>
 <div class="center" id="bio"></div>${btn("confirm", "Zatwierdzam " + icon("next"), "primary")}`,
    "profile",
  );
  $("#nick").onkeydown = (e) => {
    if (e.key === "Enter") choose();
  };
  highlight();
}
function highlight() {
  const a = admirals[avatar];
  $("#nick").placeholder = a.name.split(" ").pop();
  document
    .querySelectorAll("[data-j]")
    .forEach((x) => x.classList.toggle("chosen", +x.dataset.j === avatar));
  $("#bio").innerHTML = "<h3>" + a.name + "</h3>„" + a.quote + "”";
}
const clean = (s) =>
  String(s || "")
    .replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, "")
    .trim()
    .slice(0, 16);
function choose() {
  const nick =
    clean($("#nick").value) || admirals[avatar].name.split(" ").pop();
  if (profileIndex && nick === players[0].nick)
    return toast("Ten nick jest już na pokładzie.");
  settings.nickname = nick;
  settings.avatar = avatar;
  save();
  players[profileIndex] = { nick, avatar };
  timer = settings.timer;
  if (online) {
    if (invite) {
      const c = invite;
      invite = null;
      room(c);
    } else lobby();
  } else if (!profileIndex) profile(1);
  else curtain(0, () => setup(0));
}
function curtain(i, next) {
  $("dialog").close();
  phase = "curtain";
  showMine = false;
  clearFx();
  silence();
  show(
    `<div class="center"><h2>🫡 TAJEMNICA WOJSKOWA</h2>${portrait(players[i])}<p>Przekaż telefon graczowi <strong>${esc(players[i].nick)}</strong>.</p><p>${esc(players[1 - i].nick)}, nie podglądaj, bo cię wypierdolimy z marynarki.</p>
 ${btn("revealTurn", "MAM TELEFON", "primary", "disabled")}${btn("quit", "Wyjdź", "link")}</div>`,
    "cover",
  );
  passNext = next;
  later(() => {
    const b = $("[data-act=revealTurn]");
    if (b) b.disabled = false;
  }, 450);
}
function setup(i) {
  phase = "setup";
  me = i;
  placement(
    ships,
    players[i],
    (board) => {
      fleets[i] = board;
      if (online) {
        ready = true;
        send("ready", { first });
        phase = "wait";
        show(
          top("Flota gotowa", "quit") +
            '<div class="radar"></div><h2>Czekam na wroga</h2><p>Jeszcze prostuje parawan…</p>',
          "waiting",
        );
        beginIfReady();
      } else if (!i) curtain(1, () => setup(1));
      else {
        turn = first;
        curtain(turn, startTurn);
      }
    },
    beep,
  );
}
function lobby() {
  phase = "lobby";
  show(
    top("Rozpierdol online") +
      `<div class="radar"></div><h2>Łączność morska</h2>
 <div class="stack">${btn("create", "Utwórz pokój", "primary")}${btn("join", "Dołącz do pokoju")}</div>
 <p>${firebaseEnabled ? "Firebase • Łączność przez bazę" : "Brak konfiguracji Firebase. Uzupełnij data/online-config.js według README. Gra lokalna działa bez konfiguracji."}</p>`,
    "waiting",
  );
}
function room(c) {
  if (!firebaseEnabled || !navigator.onLine) {
    modal(
      "Brak łączności",
      "<p>" +
        (firebaseEnabled
          ? "Połącz się z internetem."
          : "Uzupełnij dane Firebase w data/online-config.js.") +
        "</p>",
    );
    return;
  }
  const self = players[0];
  me = c ? 1 : 0;
  players = [];
  players[me] = self;
  phase = "room";
  show(
    top("Łączenie…") + '<div class="radar"></div><h2>Wywołuję sztab…</h2>',
    "waiting",
  );
  let hello = false;
  net = connect(c, {
    room(n) {
      code = n;
      if (!hello) {
        hello = true;
        show(
          top("Łączność morska") +
            `<div class="radar"></div><div class="tag">KOD OPERACJI</div><h2 class="code">${n.slice(0, 3)} ${n.slice(3)}</h2>
 <div class="stack">${btn("copy", "📋 Kopiuj kod", "primary")}${btn("share", "Udostępnij link")}</div><p>Oczekiwanie na drugiego debila…</p><p>Timer ruchu • ${timer ? timer + " s" : "wyłączony"}</p>`,
          "waiting",
        );
        send("hello", { nick: self.nick, avatar: self.avatar, timer });
      }
    },
    data: receive,
    status(up) {
      connected = up;
      if (up) $("#lost")?.remove();
      else if (net && phase !== "room" && phase !== "end" && !$("#lost"))
        $("#fx").insertAdjacentHTML(
          "beforeend",
          '<div id="lost">Utracono łączność. Ponawiam… <button data-act="home">Wyjdź</button></div>',
        );
    },
    error(text) {
      if (
        phase === "end" ||
        (phase === "battle" && boards.some((b) => left(b) === 0))
      ) {
        net?.close();
        net = null;
        toast(text);
        return;
      }
      home();
      modal("Brak łączności", "<p>" + esc(text) + "</p>");
    },
  });
}
function receive(m) {
  if (!online || m.round !== round) return;
  if (
    m.type === "hello" &&
    phase === "room" &&
    Number.isInteger(m.avatar) &&
    admirals[m.avatar] &&
    clean(m.nick)
  ) {
    players[other()] = { nick: clean(m.nick), avatar: m.avatar };
    if (players[0].nick === players[1].nick) players[1].nick += " II";
    if (me === 1) timer = [20, 30, 45].includes(m.timer) ? m.timer : 0;
    toast(
      "Przeciwnik: " + players[other()].nick + " • Timer " + (timer || "wył."),
    );
    setup(me);
  }
  if (m.type === "ready" && ["setup", "wait"].includes(phase) && !remoteReady) {
    remoteReady = true;
    if (me === 1) first = m.first === 1 ? 1 : 0;
    beginIfReady();
  }
  if (
    m.type === "shot" &&
    phase === "battle" &&
    m.moveId === moveId &&
    turn === other()
  ) {
    if (busy) {
      queued = m;
      return;
    }
    const r = resolve(fleets[me], boards[me], m.i);
    if (r) {
      send("answer", { moveId, r });
      perform(r);
    }
  }
  if (
    m.type === "answer" &&
    phase === "battle" &&
    turn === me &&
    m.moveId === moveId &&
    m.r &&
    waitingShot !== null &&
    waitingShot === m.r.i
  ) {
    waitingShot = null;
    perform(m.r);
  }
  if (
    m.type === "taunt" &&
    phase === "battle" &&
    Date.now() >= acceptAfter &&
    Number.isInteger(m.n) &&
    taunts[m.n]
  ) {
    acceptAfter = Date.now() + 3500;
    toast(players[other()].nick + " • " + taunts[m.n], players[other()]);
    beep("push");
  }
  if (
    m.type === "resign" &&
    phase === "battle" &&
    !boards.some((b) => left(b) === 0)
  ) {
    finish(me);
  }
  if (
    m.type === "fleet" &&
    (phase === "end" || boards.some((b) => left(b) === 0)) &&
    complete(m.board, ships)
  )
    fleets[other()] = m.board;
  if (m.type === "again" && ["battle", "end"].includes(phase)) {
    remoteAgain = true;
    if (phase === "end") {
      toast("Wróg chce rewanżu!");
      replay();
    }
  }
}
let remoteAgain = false;
function beginIfReady() {
  if (ready && remoteReady && phase === "wait") {
    turn = first;
    startTurn();
  }
}
function startTurn() {
  if (!online) me = turn;
  phase = "battle";
  busy = false;
  showMine = turn !== me;
  clock.start(timer);
  battle();
  if (wobble[me] && turn === me) {
    $("#enemy").classList.add("drunk");
    wobble[me] = false;
  }
  if (pranks[me]) {
    pranks[me] = false;
    crack();
    later(() => {
      if (phase === "battle" && !busy && turn === me) comment(draw("sink"));
    }, 2000);
  }
  if (queued) {
    const m = queued;
    queued = null;
    receive(m);
  }
}
function battle() {
  const t = tension(boards);
  const adm = (i) =>
    `<div class="player ${turn === i ? "active" : ""}">${portrait(players[i])}<div><strong>${esc(players[i].nick)}</strong><small>Flota • ${left(boards[i])}/10</small></div></div>`;
  show(
    top((online ? "Online" : "Lokalnie") + " • Ruch " + (moveId + 1), "quit") +
      `
 <div class="row">${adm(me)}${icon("anchor")}${adm(other())}</div>
 <div class="tension ${t.alarm ? "alarm" : ""}"><div class="row"><small>Wkurwienie sztabu</small><b>${t.label}</b></div><div style="width:${t.percent}%"></div></div>
 <div class="row tabs">${btn("enemy", "Cel wroga", !showMine ? "chosen" : "")}${btn("mine", "Moja flota", showMine ? "chosen" : "")}</div>
 <div class="boards ${showMine ? "mine" : ""}"><section><label>Cel wroga</label>${grid(boards[other()], {}, "enemy")}</section><section><label>Moja flota</label>${grid(boards[me], fleets[me], "mine")}</section></div>
 <div class="row status"><strong id="status">${turn === me ? (showMine ? "Twój ruch • wybierz cel wroga" : "Twoja tura • wybierz pole") : "Strzela " + esc(players[turn].nick)}</strong><b id="timer"></b></div>
 <div class="report">${icon("radio")}<span id="report" aria-live="polite">${esc(report || "Tu sztab. Flota gotowa do rozpierdolu.")}</span></div>
 ${online ? btn("taunts", "💬 Zaczepki", "small") : ""}`,
    "battle",
  );
  $("#enemy").onpointerdown = (e) => {
    const b = e.target.closest(".cell");
    if (!b || busy || turn !== me) return;
    const i = +b.dataset.i,
      map = b.closest(".map");
    map
      .querySelectorAll(".target")
      .forEach((t) => t.classList.remove("target"));
    map.querySelectorAll(".cols span")[i % 10].classList.add("target");
    map
      .querySelectorAll(".rows span")
      [Math.floor(i / 10)].classList.add("target");
  };
  $("#enemy").onclick = (e) => {
    const b = e.target.closest(".cell");
    if (b) fire(+b.dataset.i);
  };
}
function fire(i) {
  if (
    phase !== "battle" ||
    turn !== me ||
    busy ||
    boards[other()].marks[i] ||
    (online && !connected)
  )
    return;
  silence();
  if (online) {
    busy = true;
    waitingShot = i;
    send("shot", { moveId, i });
    $("#status").textContent = "Pocisk w locie…";
  } else perform(resolve(fleets[other()], boards[other()], i));
}
function comment(c) {
  report = c.text;
  if ($("#report")) $("#report").textContent = report;
  speak(c);
}
function perform(r) {
  const shooter = turn,
    target = 1 - turn,
    b = boards[target];
  if (!r || !apply(b, r, ships)) return;
  busy = true;
  silence();
  showMine = target === me;
  const ship = ships.find((x) => x.id === r.ship),
    final = left(b) === 0;
  const special = category(b, r.kind),
    drunk = b.misses > 0 && b.misses % 5 === 0;
  const quote = draw(special, (x) =>
    r.ship === "kaczucha"
      ? x.includes("kaczk")
      : special === "last_ship"
        ? x.includes("materac") === !b.sunk.materac
        : !x.includes("kaczk"),
  );
  report =
    coord(r.i) +
    " • " +
    (ship
      ? "Zatopiono " + ship.name
      : r.kind === "hit"
        ? "Trafienie!"
        : "Pudło!");
  battle();
  const view = $(showMine ? "#mine" : "#enemy");
  $("#status").textContent = report;
  impact(view, r, ship, final, drunk);
  const broken = ship?.size >= 3 && !final;
  if (drunk && shooter === me) wobble[me] = true;
  if (broken && !online) pranks[target] = true;
  if (broken && online && target === me) crack();
  moveId++;
  const thisMove = moveId;
  if (final) $("dialog").close();
  if (!final)
    later(
      () => {
        if (phase === "battle" && thisMove === moveId) comment(quote);
      },
      broken && online && target === me ? 2020 : 250,
    );
  if (final) {
    later(() => finish(shooter), 1850);
    return;
  }
  const miss = r.kind === "miss";
  if (miss) turn = target;
  later(
    () => {
      if (miss && !online) {
        report = "";
        curtain(turn, startTurn);
      } else startTurn();
    },
    miss ? 1350 : ship ? 1550 : 600,
  );
}
function finish(w) {
  if (phase === "end") return;
  stamp++;
  $("dialog").close();
  phase = "end";
  busy = false;
  if (online) send("fleet", { board: fleets[me] });
  const win = draw("victory");
  speak(win);
  result(players, boards, w, win, () => draw("defeat_zero"));
}
function replay() {
  if (!again || (online && !remoteAgain)) return;
  remoteAgain = false;
  round++;
  reset();
  if (online) setup(me);
  else curtain(0, () => setup(0));
}
function options() {
  const toggle = (k, title) =>
    `<label class="row">${title}<input type="checkbox" name="${k}" ${settings[k] ? "checked" : ""}></label>`;
  const select = (k, title, items) =>
    `<label>${title}<select name="${k}">${Object.entries(items)
      .map(
        ([v, t]) =>
          `<option value="${v}" ${String(settings[k]) === v ? "selected" : ""}>${t}</option>`,
      )
      .join("")}</select></label>`;
  show(
    top("Ustawienia") +
      `<form class="stack">${toggle("sfx", "Efekty dźwiękowe")}${toggle("narrator", "Narrator")}
 ${select("radioFilter", "Filtr krótkofalówki", { off: "Wyłączony", light: "Lekki", heavy: "Bunkier" })}
 ${toggle("vibration", "Wibracje")}${select("timer", "Timer ruchu", { 0: "Wyłączony", 20: "20 sekund", 30: "30 sekund", 45: "45 sekund" })}
 ${select("theme", "Motyw wizualny", { radar: "Radar NATO", prl: "Parawan PRL", night: "Noktowizor z bazaru", kuter: "Kuter w nocy" })}
 <small>Bez nagrań MP3 narrator używa polskiego głosu urządzenia, jeśli jest dostępny. Filtr działa na MP3.</small>
 ${btn("home", "Gotowe", "primary", 'type="button"')}</form>`,
    "settings",
  );
  $("form").onchange = ({ target: t }) => {
    settings[t.name] =
      t.type === "checkbox"
        ? t.checked
        : t.name === "timer"
          ? +t.value
          : t.value;
    save();
    beep("click");
  };
}
async function share(copy) {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set("room", code);
  try {
    if (!copy && navigator.share)
      return await navigator.share({
        title: "Rozpierdol na Bałtyku",
        url: url.href,
      });
    await navigator.clipboard.writeText(copy ? code : url.href);
    toast("Skopiowano!");
  } catch (e) {
    if (e.name !== "AbortError")
      modal(
        "Skopiuj ręcznie",
        '<input readonly value="' + esc(copy ? code : url.href) + '">',
      );
  }
}
document.querySelector("dialog").addEventListener("close", () => {
  if (!$("dialog").open) $("dialog").replaceChildren();
});
const dismiss = () => $("dialog").close();
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (!b || b.disabled) return;
  const act = b.dataset.act;
  beep("click");
  switch (act) {
    case "home":
      invite = null;
      home();
      break;
    case "sound":
      settings.sfx = !settings.sfx;
      save();
      b.innerHTML = icon(settings.sfx ? "sound" : "mute");
      break;
    case "settings":
      options();
      break;
    case "rules":
      modal(
        "Jak rozpętać wojnę?",
        `<p>Każdy admirał ma 10 okrętów. Jeden zajmuje 4 pola, dwa po 3, trzy po 2 i cztery po jednym. Nie mogą się stykać, nawet rogami.</p><p>Rozstaw flotę palcem albo wylosuj. Rozpoczynającego wybiera los. Dotknij pola wroga, by strzelić. Trafiasz? Popraw! Pudło oddaje turę przeciwnikowi.</p><p>Woda wokół wraku oznacza się sama. Wygrywa ten, kto zatopi całą flotę wroga. Po upływie opcjonalnego timera sztab strzela na chybił trafił.</p><p>Na jednym telefonie przekazuj go dopiero po zasłonięciu planszy. Online wyślij znajomemu kod. Nie odświeżaj strony podczas bitwy.</p>`,
      );
      break;
    case "local":
    case "online":
      online = act === "online";
      profile(0);
      break;
    case "avatar":
      avatar = +b.dataset.j;
      highlight();
      break;
    case "confirm":
      choose();
      break;
    case "create":
      room("");
      break;
    case "join":
      modal(
        "Kod operacji",
        '<input id="code" inputmode="numeric" placeholder="482 913" maxlength="7"><p id="err"></p>',
        btn("enter", "Dołącz", "primary") + btn("dismiss", "Wróć"),
      );
      $("#code").focus();
      $("#code").onkeydown = (e) => {
        if (e.key === "Enter") $("[data-act=enter]").click();
      };
      break;
    case "enter": {
      const c = $("#code").value.replace(/\s/g, "");
      if (!/^\d{6}$/.test(c)) {
        $("#err").textContent = "Podaj sześć cyfr.";
        break;
      }
      dismiss();
      room(c);
      break;
    }
    case "copy":
    case "share":
      share(act === "copy");
      break;
    case "revealTurn":
      passNext();
      break;
    case "mine":
    case "enemy":
      if (!busy) {
        showMine = act === "mine";
        battle();
      }
      break;
    case "quit":
      if (busy && boards.some((b) => left(b) === 0)) break;
      modal(
        "Opuścić bitwę?",
        "<p>Tej decyzji nie odkręci nawet szwagier.</p>",
        btn("dismiss", "Walczę dalej", "primary") +
          (phase === "battle"
            ? btn("resign", "Poddaj się")
            : btn("home", "Opuść pokój")),
      );
      break;
    case "resign":
      if (phase !== "battle") break;
      if (online) send("resign");
      finish(other());
      break;
    case "dismiss":
      dismiss();
      break;
    case "taunts":
      if (Date.now() < sendAfter) {
        toast("Odczekaj chwilę, admirale.");
        break;
      }
      modal(
        "Wojna psychologiczna",
        '<div class="taunts">' +
          taunts
            .map((t, i) => btn("say", t, "", 'data-n="' + i + '"'))
            .join("") +
          "</div>",
        btn("dismiss", "Wróć"),
      );
      break;
    case "say":
      dismiss();
      if (Date.now() >= sendAfter) {
        sendAfter = Date.now() + 4000;
        send("taunt", { n: +b.dataset.n });
        toast("Poszło w eter.");
      }
      break;
    case "reveal":
      if (!fleets.every(Boolean)) {
        toast("Czekam na planszę przeciwnika…");
        break;
      }
      modal(
        "Rozmieszczenie flot",
        players
          .map(
            (p, i) =>
              "<h3>" +
              esc(p.nick) +
              "</h3>" +
              grid(boards[i], fleets[i], "end" + i),
          )
          .join(""),
      );
      break;
    case "again":
      if (online && !net) {
        toast("Przeciwnik opuścił pokój.");
        break;
      }
      again = true;
      send("again");
      b.disabled = true;
      b.textContent = "Czekam na zgodę wroga…";
      replay();
      break;
  }
});
setInterval(() => {
  if (phase !== "battle" || busy || turn !== me) return;
  const paused = (online && !connected) || (!online && document.hidden);
  const { idle, remaining, timeout } = clock.tick(paused);
  if (paused) return;
  if (idle) {
    comment(draw("idle"));
    gull();
  }
  if (timer && $("#timer")) {
    const label = remaining + " s";
    if (remaining <= 3 && $("#timer").textContent !== label) beep("push");
    $("#timer").textContent = label;
    $("#timer").classList.toggle("danger", remaining <= 5);
  }
  if (timeout) fire(randomTarget(boards[other()]));
}, 150);
setInterval(() => newsTick(draw), 8500);
document.addEventListener("visibilitychange", () => {
  if (!online && document.hidden && phase === "battle" && !busy) {
    const d = timer ? Math.max(1, clock.duration - clock.elapsed) : 0;
    curtain(me, () => {
      startTurn();
      clock.start(Math.max(0, d / 1000));
    });
  }
});
home();
if (/^\d{6}$/.test(invite)) {
  online = true;
  profile(0);
} else invite = null;
if ("serviceWorker" in navigator)
  navigator.serviceWorker
    .register("./sw.js")
    .catch(() => toast("Tryb offline niedostępny."));
