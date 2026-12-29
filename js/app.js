import { studio } from "./studio.js";
import { voicePack } from "./offline.js";
import { radio, openRadioStore, broadcastPool } from "./radio.js";
import { bell, review, tricks, prank, easter } from "./pranks.js";
import { inbox } from "./effects.js";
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
import { startUpdates, showUpdates } from "./updates.js";
import qrcode from "./vendor/qr.js";
import { routeAudio } from "./battle-audio.js";
import {
  radioFree,
  onVoiceState,
  peerVoice,
  init,
  beep,
  speak,
  unlock,
  audioScene,
  stopSounds,
  testShip,
} from "./audio.js";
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
const pool = broadcastPool(comments, assets);
const channel = radio(pool, await openRadioStore());
const director = studio(channel);
const broadcast = new Map(
  [...pool.plot, ...pool.air].map((line) => [line.id, line]),
);
let turnStarted = 0,
  lastTalk = 0,
  lastEpisode = 0;
const demos = Object.fromEntries(
  [
    "air",
    "live_abuse",
    "live_relief",
    "live_drought",
    "live_pair",
    "live_glass",
  ]
    .map((k) => [k, pool[k]])
    .filter(([, pool]) => pool.length),
);
const demoDraw = decks(demos);
const draw = decks(comments),
  clock = new Clock();
let nearby = false,
  sharedSeed,
  curtainPending = false,
  wobble,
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
  revealPending,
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
// Preview has its own deck and never consumes match cooldowns.
const completePlots = pool.plot.filter((line, i) => {
  const n = Number(line.id.slice(5));
  return (
    n % 3 === 1 &&
    [1, 2].every((j) => Number(pool.plot[i + j]?.id.slice(5)) === n + j)
  );
});
const plotDemo = decks({ plot: completePlots });
let demo = null;
function cancelDemo() {
  if (!demo) return;
  clearTimeout(demo.timer);
  demo.button.textContent = "▶ Historia Edmunda";
  demo = null;
  stopSounds();
}
function nextDemo() {
  if (
    !demo ||
    !demo.button.isConnected ||
    document.hidden ||
    !settings.narrator ||
    demo.index === 3
  ) {
    cancelDemo();
    return;
  }
  const line = pool.plot[demo.start + demo.index++];
  demo.button.textContent = "■ Zatrzymaj • " + demo.index + " / 3";
  $("#voiceInfo").textContent = line.text;
  speak(line);
}
onVoiceState((active) => {
  if (!active && demo) demo.timer = setTimeout(nextDemo, 920);
  if (online && nearby && started) send("onAir", { active });
});
const personal = new Set([
  "repeat",
  "sabotage",
  "idle",
  "var",
  "crack",
  "live_glass",
]);
function matchDraw(k, test) {
  const line = channel.next(k, test);
  if (online && line && personal.has(k)) send("aside", { id: line.id });
  return line;
}
let varUsed = false,
  lastMiss = [null, null],
  sentTrick = 0,
  receivedTrick = 0,
  insultAt = 0,
  easterUsed = false,
  started = false;
function reset() {
  cancelDemo();
  started = easterUsed = varUsed = false;
  lastTalk = lastEpisode = 0;
  lastMiss = [null, null];
  receivedTrick = sentTrick = insultAt = 0;
  stamp++;
  clearFx();
  stopSounds();
  peerVoice(false);
  boards = [empty(), empty()];
  fleets = [null, null];
  pranks = [false, false];
  wobble = [false, false];
  again = remoteReady = ready = busy = showMine = false;
  report = "";
  revealPending = false;
  waitingShot = queued = null;
  moveId = 0;
  first = pick([0, 1]);
  sendAfter = acceptAfter = 0;
}
function home() {
  $("dialog").close();
  net?.close();
  net = null;
  online = nearby = curtainPending = false;
  channel.sync();
  audioScene("menu");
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
  audioScene("profile");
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
  curtainPending = false;
  showMine = false;
  clearFx(true);
  show(
    `<div class="center"><h2>🫡 TAJEMNICA WOJSKOWA</h2>${portrait(players[i])}<p>Przekaż telefon graczowi <strong>${esc(players[i].nick)}</strong>.</p><p>${esc(players[1 - i].nick)}, nie podglądaj, bo cię wypierdolimy z marynarki.</p>
 ${btn("revealTurn", "MAM TELEFON", "primary", "disabled")}${lastMiss[me] !== null && !varUsed ? btn("var", "Sprawdź VAR", "small") : ""}${btn("quit", "Wyjdź", "link")}</div>`,
    "cover",
  );
  passNext = next;
  later(() => {
    const b = $("[data-act=revealTurn]");
    if (b) b.disabled = false;
  }, 450);
}
function setup(i) {
  audioScene("setup", nearby);
  if (online && (!nearby || i === 1)) beep("sonar");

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
    nearby ? () => {} : beep,
  );
}
function invitation() {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set("room", code);
  return url;
}
function qrTag() {
  try {
    const qr = qrcode(0, "M");
    qr.addData(invitation().href);
    qr.make();
    return (
      '<div class="room-qr">' +
      qr.createSvgTag({
        cellSize: 5,
        scalable: true,
        title: "Zeskanuj, aby dołączyć do bitwy",
      }) +
      "</div>"
    );
  } catch {
    return "";
  }
}
function lobby() {
  phase = "lobby";
  show(
    top("Rozpierdol online") +
      `<div class="radar"></div><h2>Łączność morska</h2>
 <div class="stack">
 ${btn("create", "Utwórz pokój", "primary")}
 ${btn("nearby", icon("phone") + " Gramy obok siebie " + icon("phone"), "nearby")}
 <p class="aside">Dwa telefony przy jednym stole. U ciebie huk działa, u rywala plusk albo rozpierdol.</p>
 ${btn("join", "Dołącz do pokoju")}</div>
 <p>${firebaseEnabled ? "Masz kod? Dołącz lub zeskanuj QR aparatem telefonu." : "Brak konfiguracji Firebase. Uzupełnij data/online-config.js według README. Gra lokalna działa bez konfiguracji."}</p>`,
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
  sharedSeed = crypto.getRandomValues(new Uint32Array(1))[0];

  audioScene("room", nearby);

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
          top(
            c ? "Dołączanie" : nearby ? "Gramy obok siebie" : "Łączność morska",
          ) +
            (c
              ? '<div class="radar"></div><h2>Łączę z admirałem…</h2>'
              : `<div class="tag">KOD OPERACJI</div><h2 class="code">${n.slice(0, 3)} ${n.slice(3)}</h2>
 ${qrTag()}<p>Zeskanuj aparatem drugiego telefonu</p>
 <div class="stack">${btn("copy", "📋 Kopiuj kod", "primary")}${btn("share", "Udostępnij link")}</div><p>Oczekiwanie na drugiego debila…</p><small>Timer ruchu • ${timer ? timer + " s" : "wyłączony"}</small>`),
          "waiting room",
        );
        send("hello", {
          nick: self.nick,
          avatar: self.avatar,
          timer,
          nearby,
          seed: sharedSeed,
          protocol: 3,
          heard: channel.packet(),
        });
      }
    },
    data: receive,
    status(up) {
      connected = up;
      if (phase === "battle") clock.tick(true);
      if (up) $("#lost")?.remove();
      else if (net && phase !== "room" && phase !== "end" && !$("#lost"))
        $("#fx").insertAdjacentHTML(
          "beforeend",
          '<div id="lost">Pauza • Czekam na drugi telefon i połączenie… <button data-act="home">Wyjdź</button></div>',
        );
    },
    error(text) {
      if (
        phase === "end" ||
        (phase === "battle" && boards.some((b) => left(b) === 0))
      ) {
        net?.close();
        net = null;
        peerVoice(false);
        $("#lost")?.remove();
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
    m.type === "studio" &&
    me === 1 &&
    phase === "battle" &&
    boards.every((b) => left(b) > 0) &&
    broadcast.has(m.id) &&
    m.seq === lastEpisode + 1
  ) {
    lastEpisode = m.seq;
    channel.note(m.id);
    comment(broadcast.get(m.id), !nearby);
  }
  if (m.type === "onAir" && nearby && typeof m.active === "boolean")
    peerVoice(m.active);
  if (
    m.type === "aside" &&
    typeof m.id === "string" &&
    personal.has(m.id.replace(/_\d+$/, ""))
  )
    channel.note(m.id);
  if (
    m.type === "hello" &&
    phase === "room" &&
    Number.isInteger(m.avatar) &&
    admirals[m.avatar] &&
    clean(m.nick)
  ) {
    if (me === 1) {
      nearby = m.nearby === true;
      if (Number.isInteger(m.seed)) sharedSeed = m.seed;
    }
    channel.sync(m.heard, sharedSeed);
    if (!m.protocol && nearby) {
      nearby = false;
      toast("Starsza wersja gry. Używam pełnego dźwięku.");
    }
    players[other()] = { nick: clean(m.nick), avatar: m.avatar };
    if (players[0].nick === players[1].nick) players[1].nick += " II";
    if (me === 1) timer = [20, 30, 45].includes(m.timer) ? m.timer : 0;
    toast(
      players[other()].nick +
        (nearby ? " • Dźwięk podzielony" : " • Pełny dźwięk") +
        " • Timer " +
        (timer || "wył."),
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
      const fast = m.fast === true;
      send("answer", { moveId, r, fast });
      perform(r, fast);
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
    perform(m.r, m.fast === true);
  }
  if (
    m.type === "trick" &&
    phase === "battle" &&
    turn === me &&
    m.moveId === moveId &&
    Number.isInteger(m.n) &&
    tricks[m.n] &&
    Date.now() >= receivedTrick
  ) {
    receivedTrick = Date.now() + 10000;
    prank(players[other()].nick, m.n, matchDraw("sabotage"));
  }
  if (phase === "battle" && !varUsed) {
    // The host decides concurrent VAR requests.
    if (
      m.type === "reviewRequest" &&
      me === 0 &&
      boards[0].marks[m.i] === "miss"
    )
      awardVar(1, m.i);
    if (
      m.type === "reviewAward" &&
      me === 1 &&
      [0, 1].includes(m.player) &&
      boards[1 - m.player].marks[m.i] === "miss"
    )
      awardVar(m.player, m.i);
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
  ) {
    fleets[other()] = m.board;
    if (revealPending && phase === "end" && !again) revealBoards();
  }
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
  if (!online) {
    me = turn;
    if (curtainPending) {
      curtainPending = false;
      curtain(me, startTurn);
      return;
    }
  }
  if (!started) {
    started = true;
    channel.begin();
    director.reset(performance.now());
    const intro = matchDraw(round === 1 ? "start" : "again");
    if (intro) {
      report = intro.text;
      if (!nearby || me === first) speak(intro);
    }
  }
  phase = "battle";
  audioScene("battle", nearby);
  busy = false;
  if ($("#cool")) dismiss();
  showMine = turn !== me;
  turnStarted = performance.now();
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
      if (phase === "battle" && !busy && turn === me)
        comment(matchDraw("live_glass") || matchDraw("sabotage"));
    }, 2000);
  }
  if (queued) {
    const m = queued;
    queued = null;
    receive(m);
  }
}
function awardVar(player, i) {
  varUsed = true;
  $("[data-act=var]")?.remove();
  if (online && me === 0) send("reviewAward", { player, i });
  if (player === me) review(i, matchDraw("var"));
  else toast(players[player].nick + " sprawdza VAR. Sędzia już się śmieje.");
}
function battle() {
  const t = tension(boards);
  const adm = (i) =>
    `<div class="player ${turn === i ? "active" : ""}">${portrait(players[i])}<div><strong>${esc(players[i].nick)}</strong><small>Flota • ${left(boards[i])}/10</small></div></div>`;
  show(
    top(
      (nearby ? "Obok siebie" : online ? "Online" : "Lokalnie") +
        " • Ruch " +
        (moveId + 1),
      "quit",
    ) +
      `
 <div class="row">${adm(me)}${icon("anchor")}${adm(other())}</div>
 <div class="tension ${t.alarm ? "alarm" : ""}"><div class="row"><small>Wkurwienie sztabu</small><b>${t.label}</b></div><div style="width:${t.percent}%"></div></div>
 <div class="row tabs">${btn("enemy", "Cel wroga", !showMine ? "chosen" : "")}${btn("mine", "Moja flota", showMine ? "chosen" : "")}</div>
 <div class="boards ${showMine ? "mine" : ""}"><section><label>Cel wroga</label>${grid(boards[other()], {}, "enemy")}</section><section><label>Moja flota</label>${grid(boards[me], nearby ? {} : fleets[me], "mine")}</section></div>
 <div class="row status"><strong id="status">${turn === me ? (showMine ? "Twój ruch • wybierz cel wroga" : "Twoja tura • wybierz pole") : "Strzela " + esc(players[turn].nick)}</strong><b id="timer"></b></div>
 <div class="report">${icon("radio")}<span id="report" aria-live="polite">${esc(report || "Tu sztab. Flota gotowa do rozpierdolu.")}</span></div>
 ${online ? '<div class="row tactics">' + btn("taunts", "💬 Zaczepki", "small") + (nearby ? btn("fleetHold", "Przytrzymaj • flota", "small") : "") + btn("mix", icon(settings.sfx ? "sound" : "mute"), "small", 'aria-label="Dźwięk bitwy"') + "</div>" : ""}`,
    "battle",
  );
  $("header > .icon").outerHTML = bell();
  if (lastMiss[me] !== null && !varUsed)
    $(".report").insertAdjacentHTML(
      "beforeend",
      btn("var", "Sprawdź VAR", "small check-var"),
    );
  if (nearby) {
    const b = $("[data-act=fleetHold]");
    const hide = () => {
      if ($("#private-fleet")) $("#private-fleet").remove();
    };
    const reveal = () => {
      if (busy || document.hidden || $("#private-fleet")) return;
      const sheet = document.createElement("div");
      sheet.id = "private-fleet";
      sheet.innerHTML =
        '<div><div class="tag">Tylko dla twoich oczu</div><h3>Moja flota</h3>' +
        grid(boards[me], fleets[me], "secret") +
        "<p>Puść, żeby zasłonić</p></div>";
      app.append(sheet);
      setTimeout(() => sheet.remove(), 6000);
    };
    b.onpointerdown = (e) => {
      if (e.isPrimary) {
        b.setPointerCapture(e.pointerId);
        reveal();
      }
    };
    b.onpointerup =
      b.onpointercancel =
      b.onlostpointercapture =
      b.onblur =
        hide;
    b.onkeydown = (e) => {
      if (["Enter", " "].includes(e.key)) reveal();
    };
    b.onkeyup = hide;
    b.oncontextmenu = (e) => e.preventDefault();
  }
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
  if (phase !== "battle" || turn !== me || busy || (online && !connected))
    return;
  if (boards[other()].marks[i]) {
    if (Date.now() > insultAt) {
      insultAt = Date.now() + 3200;
      beep("bad");
      comment(matchDraw("repeat"));
    }
    return;
  }
  if (online) {
    busy = true;
    waitingShot = i;
    beep("shot");
    send("shot", {
      moveId,
      i,
      fast: moveId > 0 && performance.now() - turnStarted < 920,
    });
    $("#status").textContent = "Pocisk w locie…";
  } else
    perform(
      resolve(fleets[other()], boards[other()], i),
      moveId > 0 && performance.now() - turnStarted < 920,
    );
}
function comment(c, audible = true) {
  if (!c) return;
  lastTalk = performance.now();
  report = c.text;
  if ($("#report")) $("#report").textContent = report;
  if (audible) speak(c);
}
function perform(r, fast = false) {
  const shooter = turn,
    target = 1 - turn,
    b = boards[target];
  const previousMisses = b.misses;
  if (!r || !apply(b, r, ships)) return;
  busy = true;
  showMine = target === me;
  const ship = ships.find((x) => x.id === r.ship),
    final = left(b) === 0;
  const special = category(b, r.kind),
    drunk = b.misses > 0 && b.misses % 5 === 0;
  const wrongBoat = (x) =>
    (/kaczk/i.test(x) && r.ship !== "kaczucha") ||
    (special === "last_ship" && x.includes("materac") && b.sunk.materac);
  let quote;
  if (!final) {
    const boatKey = ship && "boat_" + r.ship;
    const ordinary = special === "hit" || special === "miss";
    const cue = director.reaction({
      kind: r.kind,
      ship: r.ship,
      fast,
      previousMisses,
      lead: left(boards[shooter]) - left(b),
    });
    if (cue) quote = matchDraw(cue);
    if (!quote && ordinary && moveId % 21 === 11)
      quote = matchDraw("live_pair");
    if (!quote && special === "sink") quote = matchDraw(boatKey);
    if (!quote && (!ordinary || moveId % 4 === 1 || moveId === 0))
      quote = matchDraw(special, (x) => !wrongBoat(x));
    if (!quote && ship && special === "last_ship")
      quote = matchDraw("sink", (x) => !wrongBoat(x));
    if (!quote && ordinary && moveId % 29 === 7) quote = matchDraw("couple");
  }
  if (r.kind === "miss" && shooter === me && !varUsed) lastMiss[me] = r.i;
  if (
    shooter === me &&
    !easterUsed &&
    !final &&
    (drunk || r.kind === "hit") &&
    Math.random() < (drunk ? 0.09 : 0.013)
  ) {
    easterUsed = true;
    later(() => {
      if (phase === "battle") easter();
    }, 720);
  }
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
  $("#report").textContent = ship
    ? "Załoga nadaje sygnał SOS…"
    : r.kind === "miss"
      ? "Zmiana warty"
      : "Ładuj ponownie!";
  const mix = routeAudio(nearby, shooter, me);
  // During an online game the shooter has already fired locally.
  impact(view, r, ship, final, drunk, {
    ...mix,
    fire: mix.fire && !(online && shooter === me),
  });
  const broken = ship?.size >= 3 && !final;
  if (drunk && shooter === me) wobble[me] = true;
  if (broken && !online) pranks[target] = true;
  if (broken && online && target === me) {
    crack();
    if (!nearby || !quote) quote = matchDraw("live_glass") || quote;
  }
  moveId++;
  const thisMove = moveId;
  if (final) $("dialog").close();
  if (!final && quote)
    later(
      () => {
        if (phase === "battle" && thisMove === moveId) {
          const specialLine = quote.id.startsWith("live_");
          if (
            !specialLine &&
            !ship &&
            (performance.now() - lastTalk < 4800 ||
              ((!online || me === 0) && director.due(performance.now())))
          )
            return;
          comment(quote, mix.report || quote.id.startsWith("live_glass"));
        }
      },
      broken && online && target === me ? 2020 : ship ? 560 : 250,
    );
  if (final) {
    // The last hit is final. Exchange fleets during the animation so the
    // post-match view is ready even if the other player exits immediately.
    if (online) send("fleet", { board: fleets[me] });
    later(() => finish(shooter), 1850);
    return;
  }
  const miss = r.kind === "miss";
  if (miss) turn = target;
  later(
    () => {
      if (miss && !online) {
        report = "Ostatni strzał rywala • " + coord(r.i) + " • pudło";
        curtain(turn, startTurn);
      } else startTurn();
    },
    miss ? 1350 : broken ? 2150 : ship ? 1550 : 600,
  );
}
function finish(w) {
  if (phase === "end") return;
  stamp++;
  $("dialog").close();
  phase = "end";
  busy = false;
  $("#lost")?.remove();
  if (online && boards.every((b) => left(b) > 0))
    send("fleet", { board: fleets[me] });
  const win = matchDraw("victory") || { text: "Bałtyk zdobyty!" },
    mix = routeAudio(nearby, w, me);
  if (mix.victory && win.id)
    later(() => {
      speak(win);
      if (zero) speak(zero);
    }, 650);
  if (mix.receipt) beep("print", 0.25);
  const zero = left(boards[w]) === 10 ? matchDraw("defeat_zero") : null;
  result(players, boards, w, win, () => zero || { text: "Zero zatopień." });
  $(".end .stack").insertAdjacentHTML(
    "beforeend",
    btn("inbox", icon("radio") + " Powiadomienia z bitwy", "link"),
  );
}
function revealBoards() {
  if (!fleets.every(Boolean)) {
    revealPending = !!net;
    toast(
      net
        ? "Czekam na planszę przeciwnika…"
        : "Rywal wyszedł przed przesłaniem floty.",
    );
    return;
  }
  revealPending = false;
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
}
function replay() {
  if (!again || (online && !remoteAgain)) return;
  remoteAgain = false;
  $("dialog").close();
  round++;
  reset();
  if (online) setup(me);
  else curtain(0, () => setup(0));
}
function options() {
  audioScene("settings");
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
 <details class="soundcheck"><summary>Odsłuch • 10 okrętów i radio</summary>
 <p>Wybierz jednostkę i sprawdź, jak brzmi, kiedy idzie w pizdu.</p>
 <select id="demoShip" aria-label="Okręt do odsłuchu">${[...ships]
   .sort((a, b) => (a.id === "kaczucha" ? -1 : b.id === "kaczucha" ? 1 : 0))
   .map((x) => '<option value="' + x.id + '">' + x.name + "</option>")
   .join("")}</select>
 <div class="row">${btn("testShip", "▶ Zatop", "", 'type="button"')}${btn("testSlow", "▶ Killcam", "", 'type="button"')}${btn("testShot", "▶ Strzał", "", 'type="button"')}</div>
 <div class="row">${btn("testVoice", icon("radio") + " Test radia", "", 'type="button"')}${btn("testStory", "▶ Historia Edmunda", "", 'type="button"')}</div>
 <p id="voiceInfo" role="status">Edmund na żywo • głos z ElevenLabs. W trakcie meczu sam zaczyna historie i wraca do nich po kilku akcjach.</p>
 <button type="button" class="small" id="offlineVoice">Sprawdzam pamięć…</button></details>
 <button type="button" class="small" id="updates">Sprawdź aktualizacje</button>
 ${btn("home", "Gotowe", "primary", 'type="button"')}</form>`,
    "settings",
  );
  $(".soundcheck").ontoggle = (e) => {
    if (!e.target.open) cancelDemo();
  };
  voicePack($("#offlineVoice"), assets);
  showUpdates();
  $("form").onchange = ({ target: t }) => {
    if (!t.name) return;
    if (t.name === "narrator") cancelDemo();
    settings[t.name] =
      t.type === "checkbox"
        ? t.checked
        : t.name === "timer"
          ? +t.value
          : t.value;
    save();
    audioScene("settings");
    beep("click");
  };
}
async function share(copy) {
  const url = invitation();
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
      audioScene("menu");
      save();
      b.innerHTML = icon(settings.sfx ? "sound" : "mute");
      break;
    case "nearby":
      nearby = true;
      room("");
      break;
    case "mix":
      modal(
        "Dźwięk bitwy",
        "<p>" +
          (nearby
            ? "Przy strzale u ciebie gra działo i narrator. Gdy bronisz floty, słychać skutki ataku."
            : "Oba telefony grają pełny dźwięk.") +
          "</p>",
        btn("toggleSfx", "Efekty • " + (settings.sfx ? "wł." : "wył.")) +
          btn(
            "toggleVoice",
            "Narrator • " + (settings.narrator ? "wł." : "wył."),
          ) +
          btn("dismiss", "Wracam do gry", "primary"),
      );
      break;
    case "toggleSfx":
    case "toggleVoice": {
      const effect = act === "toggleSfx",
        k = effect ? "sfx" : "narrator";
      settings[k] = !settings[k];
      save();
      audioScene("battle", nearby);
      b.textContent =
        (effect ? "Efekty" : "Narrator") +
        " • " +
        (settings[k] ? "wł." : "wył.");
      const control = $("[data-act=mix]");
      if (control) control.innerHTML = icon(settings.sfx ? "sound" : "mute");
      break;
    }
    case "testShot":
      if (!settings.sfx) toast("Włącz efekty dźwiękowe.");
      else beep("shot");
      break;
    case "testStory":
      if (demo) {
        cancelDemo();
        break;
      }
      if (!settings.narrator) {
        $("#voiceInfo").textContent =
          "Włącz narratora, żeby usłyszeć historię.";
        break;
      }
      stopSounds();
      if (!completePlots.length) {
        $("#voiceInfo").textContent = "Brak kompletnych historii.";
        break;
      }
      demo = {
        button: b,
        start: pool.plot.indexOf(plotDemo("plot")),
        index: 0,
      };
      nextDemo();
      break;
    case "testShip":
    case "testSlow":
      if (!settings.sfx) {
        toast("Włącz efekty dźwiękowe.");
        break;
      }
      cancelDemo();
      testShip($("#demoShip").value, act === "testSlow");
      break;
    case "testVoice": {
      cancelDemo();
      const info = $("#voiceInfo");
      if (!settings.narrator) {
        info.textContent = "Włącz narratora, żeby sprawdzić radio.";
        break;
      }
      stopSounds();
      const line = Object.keys(demos).length
        ? demoDraw(pick(Object.keys(demos)))
        : draw("hit");
      info.textContent = line.text;
      speak(line).then((ok) => {
        if (ok === false)
          info.textContent =
            "Nagranie niedostępne. Podłącz internet lub pobierz głos offline.";
      });
      break;
    }
    case "settings":
      options();
      break;
    case "rules":
      modal(
        "Jak rozpętać wojnę?",
        `<p>Każdy admirał ma 10 okrętów. Jeden zajmuje 4 pola, dwa po 3, trzy po 2 i cztery po jednym. Nie mogą się stykać, nawet rogami.</p><p>Rozstaw flotę palcem albo wylosuj. Rozpoczynającego wybiera los. Dotknij pola wroga, by strzelić. Trafiasz? Popraw! Pudło oddaje turę przeciwnikowi.</p><p>Woda wokół wraku oznacza się sama. Wygrywa ten, kto zatopi całą flotę wroga. Po upływie opcjonalnego timera sztab strzela na chybił trafił.</p><p>Na jednym telefonie przekazuj go dopiero po zasłonięciu planszy. Online wyślij znajomemu kod. Nie odświeżaj strony podczas bitwy.</p><p>○ to pudło, paski to pewna woda, ogień oznacza trafienie, a czerwony krzyż wrak. Żółta ramka wskazuje ostatni strzał.</p><p>Po pudle możesz raz na mecz zażądać VAR. Gdy rywal strzela online, otwórz Zaczepki i wyślij mu sabotaż. Po użyciu odczekaj 10 sekund.</p><p>Dotknij powiadomienia, by przejść do następnego. Przytrzymaj, żeby doczytać. Dzwonek otwiera wszystkie depesze z tej bitwy.</p>`,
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
      nearby = false;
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
    case "inbox":
      inbox();
      break;
    case "var":
      if (
        (phase === "battle" || phase === "curtain") &&
        !varUsed &&
        lastMiss[me] !== null
      ) {
        if (online && me === 1) {
          b.disabled = true;
          send("reviewRequest", { i: lastMiss[me] });
        } else awardVar(me, lastMiss[me]);
      }
      break;
    case "prank": {
      if (
        turn === me ||
        Date.now() < sentTrick ||
        !connected ||
        busy ||
        phase !== "battle"
      ) {
        dismiss();
        toast("Poczekaj na ruch rywala.");
        break;
      }
      const n = +b.dataset.n;
      sentTrick = Date.now() + 10000;
      send("trick", { n, moveId });
      dismiss();
      toast("Sabotaż wysłany!");
      break;
    }
    case "taunts":
      modal(
        "Wojna psychologiczna",
        '<div class="taunts">' +
          taunts
            .map((t, i) => btn("say", t, "", 'data-n="' + i + '"'))
            .join("") +
          "</div><h3>Sabotaż</h3>" +
          (turn === me
            ? "<p>Dostępny w turze rywala.</p>"
            : '<div class="taunts">' +
              tricks
                .map(([emoji, name], n) =>
                  btn("prank", emoji + " " + name, "", 'data-n="' + n + '"'),
                )
                .join("") +
              "</div>") +
          '<p id="cool"></p>',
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
      revealBoards();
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
  if ($("#cool")) {
    const sec = Math.max(0, Math.ceil((sentTrick - Date.now()) / 1000));
    $("#cool").textContent = sec ? "Sabotaż za " + sec + " s" : "";
    document
      .querySelectorAll("[data-act=prank]")
      .forEach((x) => (x.disabled = !!sec || turn === me || busy));
    document
      .querySelectorAll("[data-act=say]")
      .forEach((x) => (x.disabled = Date.now() < sendAfter));
  }
  const now = performance.now();
  if (
    phase === "battle" &&
    !busy &&
    (!online || (me === 0 && connected)) &&
    !document.hidden &&
    !$("dialog").open &&
    !$(".review") &&
    !$(".cracks") &&
    radioFree() &&
    now - lastTalk > 3200 &&
    director.due(now)
  ) {
    const line = director.tick(now);
    if (line) {
      if (online) send("studio", { id: line.id, seq: ++lastEpisode });
      comment(line);
    }
  }
  if (phase !== "battle" || busy || turn !== me) return;
  const paused = (online && !connected) || document.hidden;
  const { idle, remaining, timeout } = clock.tick(paused);
  if (paused) return;
  if (idle) {
    if (radioFree() && now - lastTalk > 7200) comment(matchDraw("idle"));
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
  if (document.hidden) cancelDemo();
  $("#private-fleet")?.remove();
  if (phase === "battle") clock.tick(true);
  if (phase === "setup" || phase === "battle") {
    document.documentElement.classList.toggle("obscure", document.hidden);
    if (!online && document.hidden && phase === "battle" && busy)
      curtainPending = true;
  }
  if (!document.hidden) document.documentElement.classList.remove("obscure");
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
startUpdates(toast);
