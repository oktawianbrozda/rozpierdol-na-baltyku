import { scatter, line, valid, complete, near } from "./game-engine.js";
import { app, $, grid, top, button, art, escape, show } from "./ui.js";

export function placement(ships, player, done, beep) {
  let board = {},
    chosen = ships[0],
    vertical = false,
    drag = null,
    feedback = "";
  const at = (i) => ships.find((s) => board[s.id]?.includes(i));
  function select(s) {
    chosen = s;
    const a = board[s.id];
    vertical = !!a && a[1] === a[0] + 10;
  }
  function paint() {
    const count = Object.keys(board).length;
    show(
      top("Rozstaw flotę", "quit") +
        `<div class="row"><strong>${escape(player.nick)}</strong><small>${count} / 10 okrętów</small></div>
  ${grid(null, board)}
  <div class="row"><b>${chosen.name} · ${chosen.size} ${vertical ? "↕" : "↔"}</b>${button("rotate", "↻ Obróć", "small")}</div>
  <div class="rack">${ships.map((s) => `<button data-id="${s.id}" aria-label="${s.name}" class="${chosen === s ? "chosen" : ""} ${board[s.id] ? "set" : ""}">${art("ships", s.id)}</button>`).join("")}</div>
  <p id="hint">${feedback || "Dotknij statku i pola albo przeciągnij. Dotknij ponownie, by obrócić."}</p>
  <div class="row controls">${button("random", "🎲 Rozstaw to jakoś")}${button("clear", "🗑️ Wszystko od nowa")}</div>
  ${button("ready", "✅ Dobra, napierdalamy!", "primary", count === 10 ? "" : "disabled")}`,
      "setup",
    );
    feedback = "";
    const taken = Object.values(board).flat();
    for (let i = 0; i < 100; i++)
      if (!taken.includes(i) && taken.some((k) => near(i, k)))
        cell(i).classList.add("halo");
    for (const i of board[chosen.id] || []) cell(i).classList.add("good");
    const container = $(".rack");
    for (const el of [container, $("#grid")]) {
      el.onpointerdown = down;
      el.onpointermove = move;
      el.onpointerup = up;
      el.onpointercancel = () => {
        drag = null;
        paint();
      };
      el.onclick = (e) => {
        if (e.detail === 0) tap(e.target.closest("button"));
      };
    }
    for (const el of app.querySelectorAll(
      ".controls button,[data-act=rotate],[data-act=ready]",
    ))
      el.onclick = () => {
        switch (el.dataset.act) {
          case "random":
            board = scatter(ships);
            select(ships[0]);
            break;
          case "clear":
            board = {};
            select(ships[0]);
            break;
          case "rotate":
            rotate();
            break;
          case "ready":
            if (complete(board, ships)) done(board);
            return;
        }
        paint();
      };
  }
  const cell = (i) => $('#grid [data-i="' + i + '"]');
  function put(i, rotate = false) {
    const parts = line(i, chosen.size, vertical);
    if (!valid(board, chosen.id, parts)) {
      beep("bad");
      feedback = "Za ciasno! Zostaw pole odstępu, także po skosie.";
      if (rotate) vertical = !vertical;
      paint();
      for (const k of parts) cell(k)?.classList.add("bad");
      return;
    }
    board[chosen.id] = parts;
    beep("click");
    if (!rotate) {
      const next = ships.find((s) => !board[s.id]);
      if (next) select(next);
    }
    paint();
  }
  function rotate() {
    vertical = !vertical;
    if (board[chosen.id]) put(board[chosen.id][0], true);
  }
  function tap(b) {
    if (!b) return;
    const i = +b.dataset.i,
      s = ships.find((x) => x.id === b.dataset.id) || at(i);
    if (s) {
      if (s === chosen || (!b.dataset.id && board[s.id])) {
        if (s !== chosen) select(s);
        vertical = !vertical;
        if (board[s.id]) return put(board[s.id][0], true);
      } else select(s);
      paint();
    } else put(i);
  }
  function down(e) {
    const b = e.target.closest("button");
    if (!b || !e.isPrimary) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag = {
      b,
      x: e.clientX,
      y: e.clientY,
      s: ships.find((x) => x.id === b.dataset.id) || at(+b.dataset.i) || chosen,
    };
  }
  function move(e) {
    if (!drag || !e.isPrimary) return;
    if (!drag.active && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6)
      return;
    if (!drag.active && drag.s !== chosen) select(drag.s);
    drag.active = true;
    const r = $("#grid").getBoundingClientRect(),
      unit = r.width / 10;
    const x = Math.floor((e.clientX - r.left) / unit),
      y = Math.floor(
        (e.clientY - r.top - (e.pointerType === "touch" ? 48 : 0)) / unit,
      );
    drag.i = x < 0 || x > 9 || y < 0 || y > 9 ? null : x + 10 * y;
    app
      .querySelectorAll(".cell")
      .forEach((b) => b.classList.remove("good", "bad"));
    if (drag.i === null) return;
    const parts = line(drag.i, chosen.size, vertical),
      ok = valid(board, chosen.id, parts);
    parts.forEach((k) => cell(k)?.classList.add(ok ? "good" : "bad"));
    $("#hint").textContent = ok
      ? chosen.name + " • Puść, by ustawić"
      : "Kolizja albo koniec Bałtyku!";
  }
  function up(e) {
    if (!drag || !e.isPrimary) return;
    const { active, b, i } = drag;
    drag = null;
    if (!active) tap(b);
    else if (i !== null) put(i);
    else paint();
  }
  paint();
}
