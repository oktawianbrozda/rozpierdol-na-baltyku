let bus,
  seaVolume,
  surface,
  preview,
  scope = 0,
  nearby = false,
  scene = "menu",
  builtins = new Map(),
  ready = false;
let ctx,
  prefs,
  assets,
  master,
  voice,
  version = 0,
  noiseBuffer,
  radioNoise;
const cache = new Map();
export function init(s, a) {
  prefs = s;
  assets = a;
  window.speechSynthesis?.getVoices();
}
export function unlock() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!ctx && AC) {
    ctx = new AC();
    master = ctx.createDynamicsCompressor();
    master.connect(ctx.destination);
    bus = ctx.createGain();
    bus.gain.value = 0.78;
    bus.connect(master);
    seaVolume = ctx.createGain();
    seaVolume.gain.value = 0;
    seaVolume.connect(bus);
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx && ["interrupted", "suspended"].includes(ctx.state))
    ctx.resume().catch(() => {});
  if (ctx && !ready) {
    ready = true;
    ambience();
    warm();
  }
}
function burst(f, end, duration, delay = 0, vol = 0.16, type = "sine") {
  if (!ctx) return;
  const t = ctx.currentTime + delay,
    g = ctx.createGain(),
    s = type === "noise" ? ctx.createBufferSource() : ctx.createOscillator();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  if (type === "noise") {
    s.buffer = noiseBuffer;
    s.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(f, t);
    filter.frequency.exponentialRampToValueAtTime(end, t + duration);
    s.connect(filter).connect(g);
  } else {
    s.type = type;
    s.frequency.setValueAtTime(f, t);
    s.frequency.exponentialRampToValueAtTime(end, t + duration);
    s.connect(g);
  }
  g.connect(bus);
  s.start(t);
  s.stop(t + duration + 0.01);
  return s;
}
const hiss = (f, d, t, v) => burst(f, Math.max(100, f / 5), d, t, v, "noise");
// Śmieszne wystrzały: syntezowane w przeglądarce, więc bez plików i licencji.
function wah(f, end, duration, delay, formant, vol = 0.5) {
  const t = ctx.currentTime + delay,
    o = ctx.createOscillator(),
    band = ctx.createBiquadFilter(),
    g = ctx.createGain();
  o.type = "sawtooth";
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(end, t + duration);
  band.type = "bandpass";
  band.Q.value = 3.5;
  band.frequency.setValueAtTime(formant, t);
  band.frequency.exponentialRampToValueAtTime(formant * 0.6, t + duration);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  o.connect(band).connect(g).connect(bus);
  o.start(t);
  o.stop(t + duration + 0.02);
}
const funny = {
  korek(t) {
    burst(240, 900, 0.09, t, 0.55);
    hiss(3000, 0.05, t, 0.5);
    hiss(6500, 0.4, t + 0.1, 0.12);
  },
  sprezyna(t) {
    for (let i = 0; i < 9; i++)
      burst(
        180 + i * 25,
        520 - i * 18,
        0.09,
        t + i * 0.055,
        0.22 - i * 0.02,
        "triangle",
      );
  },
  pierd(t) {
    for (let i = 0; i < 16; i++)
      wah(
        105 - i * 2.5 + Math.random() * 22,
        62,
        0.05,
        t + i * 0.033,
        420,
        0.75,
      );
    wah(70, 190, 0.18, t + 0.55, 500, 0.4);
  },
  kwak(t) {
    wah(520, 300, 0.2, t, 1500, 0.9);
    wah(470, 260, 0.24, t + 0.22, 1300, 0.8);
  },
  kwakwakwa(t) {
    for (let i = 0; i < 4; i++)
      wah(
        640 - i * 55,
        360 - i * 40,
        i === 3 ? 0.34 : 0.1,
        t + i * 0.12,
        1700 - i * 160,
        0.85,
      );
  },
  gwizdek(t) {
    burst(400, 1900, 0.42, t, 0.22);
    burst(1900, 300, 0.3, t + 0.4, 0.16);
  },
  klakson(t) {
    for (const [d, len] of [
      [0, 0.16],
      [0.21, 0.42],
    ]) {
      burst(311, 305, len, t + d, 0.14, "square");
      burst(392, 385, len, t + d, 0.14, "square");
    }
  },
  trabka(t) {
    wah(233, 220, 0.2, t, 900, 0.7);
    wah(220, 208, 0.2, t + 0.22, 850, 0.7);
    wah(196, 130, 0.55, t + 0.44, 750, 0.7);
  },
};
const extras = [
  "bell_02",
  "dishes_03",
  "spring_02",
  "spring_08",
  "toilet_01",
  "plop_01",
  "pot_02",
  "weird_03",
];
let lastShot,
  shotBag = [];
function shotName() {
  if (!shotBag.length) {
    // Torba: efekty komediowe i zwykłe działo, potem nowe tasowanie.
    shotBag = [...Object.keys(funny), ...extras, "dzialo"].sort(
      () => Math.random() - 0.5,
    );
    if (shotBag.at(-1) === lastShot) shotBag.reverse();
  }
  return (lastShot = shotBag.pop());
}
export function beep(kind, t = 0, volume = 1) {
  if (!ctx || !prefs.sfx || document.hidden) return;
  if (kind === "shot") {
    const name = shotName();
    if (funny[name]) return funny[name](t);
    if (builtins.get(name))
      return sample(builtins.get(name), 0.68, 0.92 + Math.random() * 0.22, t);
  }
  if (Object.hasOwn(funny, kind)) return funny[kind](t);
  if (builtins.get(kind) instanceof AudioBuffer) {
    const gain = {
      shot: 0.88,
      boom: 0.87,
      splash: 0.85,
      print: 0.52,
      glass: 0.8,
    }[kind];
    sample(
      builtins.get(kind),
      gain * volume,
      kind === "print" ? 1 : 0.965 + Math.random() * 0.07,
      t,
    );
    return;
  }
  switch (kind) {
    case "print":
      for (let i = 0; i < 14; i++) hiss(2400, 0.05, t + i * 0.056, 0.08);
      break;
    case "sonar":
      burst(1140, 1080, 0.4, t, 0.12);
      burst(1140, 1090, 0.6, t + 0.23, 0.045);
      break;
    case "glass":
      hiss(6800, 0.7, t, 1);
      for (let i = 0; i < 32; i++)
        burst(
          2300 + Math.random() * 5100,
          1200,
          0.34,
          t + Math.random() * 0.42,
          0.055,
        );
      break;
    case "splash":
      hiss(4900, 0.66, t, 0.76);
      for (let i = 0; i < 12; i++)
        burst(200 + Math.random() * 500, 1600, 0.14, t + i * 0.025, 0.07);
      break;
    case "boom":
      burst(160, 28, 1.3, t, 0.8);
      hiss(1550, 1.45, t, 1);
      hiss(190, 0.95, t + 0.13, 0.9);
      break;
    case "shot":
      burst(90, 31, 0.38, t, 0.5);
      burst(1350, 250, 0.32, t, 0.1);
      hiss(2100, 0.21, t, 0.48);
      break;
    case "gull":
      for (let i = 0; i < 3; i++) {
        burst(1350, 800, 0.41, t + i * 0.24, 0.08, "sawtooth");
        burst(900, 1730, 0.16, t + i * 0.24, 0.08);
      }
      break;
    case "siren":
      for (let i = 0; i < 2; i++)
        burst(415, 980, 0.85, t + i * 0.46, 0.075, "sawtooth");
      break;
    case "push":
      burst(820, 820, 0.22, t, 0.12);
      burst(1230, 1230, 0.38, t + 0.1, 0.12);
      break;
    case "bad":
      burst(140, 72, 0.25, t, 0.09, "square");
      break;
    default:
      burst(820, 220, 0.065, t, 0.08);
      hiss(5300, 0.05, t, 0.12);
  }
}
async function clip(id, ship) {
  const list = ship ? assets.availableShipAudio : assets.availableCommentAudio;
  if (
    !(ship ? assets.useExternalShipAudio : assets.useExternalCommentAudio) ||
    !list.includes(id)
  )
    return;
  const url = assets.paths[ship ? "shipAudio" : "commentAudio"] + id + ".mp3";
  if (!cache.has(url)) {
    if (cache.size >= 20) cache.delete(cache.keys().next().value);
    cache.set(
      url,
      fetch(url)
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .then((b) => b && ctx.decodeAudioData(b))
        .catch(() => null),
    );
  }
  const req = cache.get(url);
  const audio = await req;
  if (!audio && cache.get(url) === req) cache.delete(url);
  return audio;
}
export async function shipSound(id, final) {
  if (!ctx || !prefs.sfx || document.hidden) return;
  const token = scope;
  const rate = final ? 0.58 : 1,
    buf = await Promise.race([
      clip(id, true),
      new Promise((r) => setTimeout(r, 160)),
    ]);
  if (token !== scope || !prefs.sfx || document.hidden) return;
  if (buf) return sample(buf, 1.05, rate);
  const b = (f, end, d, t, v = 0.15, w = "triangle") =>
    burst(f * rate, end * rate, d / rate, t / rate, v, w);
  const h = (f, d, t, v = 0.6) => hiss(f * rate, d / rate, t / rate, v);
  const repeat = (n, dt, t, fn) => {
    for (let i = 0; i < n; i++) fn(t + i * dt, i);
  };
  switch (id) {
    case "kaczucha":
      b(650, 390, 0.22, 0, 0.15, "square");
      repeat(4, 0.18, 0.28, (t, i) => {
        b(540 + i * 65, 270, i === 3 ? 0.85 : 0.19, t, 0.16, "sawtooth");
        b(950, 510, 0.2, t, 0.16);
      });
      h(2600, 0.25, 1.38);
      b(1800, 410, 0.52, 1.5, 0.06);
      break;
    case "materac":
      h(5600, 0.45, 0);
      b(190, 76, 1.8, 0.18, 0.24, "sawtooth");
      repeat(14, 0.074, 0.21, (t) => b(143, 102, 0.08, t, 0.14, "square"));
      b(360, 135, 0.62, 1.35);
      break;
    case "ponton":
      b(420, 60, 0.55, 0, 0.4);
      repeat(4, 0.23, 0.32, (t) => {
        h(2900, 0.19, t);
        b(180, 60, 0.12, t + 0.14);
      });
      h(4900, 0.1, 1.36, 1);
      break;
    case "wiaderko":
      b(490, 300, 0.34, 0, 0.46);
      h(2000, 0.19, 0.16);
      repeat(10, 0.083, 0.32, (t, i) => b(1800 + (i % 3) * 280, 1200, 0.21, t));
      h(420, 0.44, 1.23);
      break;
    case "parawan":
      h(3200, 0.12, 0, 1);
      h(1300, 2.1, 0.12);
      repeat(15, 0.07, 0.17, (t) => h(740, 0.12, t));
      b(190, 870, 0.64, 0.65, 0.16, "sawtooth");
      break;
    case "szwagier":
      h(8300, 0.55, 0);
      b(142, 62, 0.58, 0.3, 0.2, "sawtooth");
      b(130, 53, 0.54, 0.42, 0.12, "square");
      b(110, 40, 0.35, 0.9, 0.42);
      repeat(14, 0.041, 1, (t, i) => b(5200 - i * 140, 2100, 0.42, t, 0.08));
      break;
    case "kredyt_hipoteczny":
      repeat(2, 0.2, 0, (t) => b(1030, 1030, 0.24, t, 0.12, "square"));
      h(840, 0.28, 0.45);
      repeat(9, 0.08, 0.56, (t, i) => b(3700 + 130 * i, 3400, 0.3, t, 0.08));
      [70, 74, 108].forEach((f) => b(f, f, 1.4, 0.74, 0.15, "sawtooth"));
      break;
    case "gruba_grazyna":
      b(650, 1320, 0.65, 0, 0.13, "sawtooth");
      h(3400, 0.14, 0.67, 1);
      h(580, 1.2, 1.11, 1);
      b(120, 25, 1.15, 1.11, 0.8);
      break;
    case "wpierdol":
      repeat(7, 0.13, 0, (t) => {
        b(115, 38, 0.22, t, 0.28, "sawtooth");
        h(320, 0.2, t);
      });
      b(60, 175, 0.42, 0.86, 0.27, "square");
      h(700, 0.28, 1.22, 1);
      b(1240, 210, 0.67, 1.37, 0.19, "square");
      break;
    case "rozpierdol":
      [86, 89, 129].forEach((f) => b(f, f * 0.87, 1.9, 0, 0.21, "sawtooth"));
      b(320, 1300, 1.7, 0.3, 0.17, "square");
      repeat(6, 0.16, 0.68, (t) => b(750, 1400, 0.19, t, 0.09, "square"));
      b(108, 20, 0.89, 1.52, 0.8);
  }
}
// Shared table mode: pass the microphone on actual playback completion.
// An expired connection can never hold the other phone indefinitely.
let peerTimeout,
  notifyVoice = () => {};
export function radioFree() {
  return !talking && !waiting && !peerTimeout;
}

// Short Foley cues from the commentator's booth. They follow the SFX switch.
function booth(fx, t = 0) {
  if (!fx || !prefs.sfx || !ctx || document.hidden) return;
  const b = (f, end, d, delay, v, type) => burst(f, end, d, t + delay, v, type);
  switch (fx) {
    case "phone":
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 5; i++) {
          b(680, 720, 0.058, 0.5 * j + 0.07 * i, 0.092);
          b(870, 850, 0.065, 0.5 * j + 0.07 * i, 0.06);
        }
      break;
    case "chair":
      for (let n = 0; n < 9; n++)
        b(206 + n * 18, 133, 0.18, 0.045 * n, 0.063, "triangle");
      b(2300, 210, 0.62, 0, 0.7, "noise");
      break;
    case "mic":
      b(165, 36, 0.33, 0, 0.4);
      b(149, 42, 0.22, 0.21, 0.23);
      b(2800, 470, 0.35, 0.02, 0.4, "noise");
      b(1700, 1880, 0.29, 0.12, 0.034);
      break;
    case "clap":
      for (let n = 0; n < 3; n++) {
        b(1480, 940, 0.12, n * 0.49, 0.7, "noise");
        b(950, 410, 0.11, n * 0.49 + 0.012, 0.45, "noise");
      }
      break;
    case "can":
      b(1630, 2300, 0.09, 0, 0.11, "triangle");
      b(8900, 5500, 0.8, 0.047, 0.55, "noise");
      b(340, 960, 0.16, 0.055, 0.1);
      break;
    case "dog":
      for (const dt of [0, 0.28]) {
        wah(268, 129, 0.2, t + dt, 800, 0.52);
        b(900, 390, 0.17, dt, 0.4, "noise");
      }
      break;
    case "burp":
      for (let n = 0; n < 9; n++)
        wah(122 - n * 4, 68, 0.085, t + 0.053 * n, 480 - n * 18, 0.6);
      break;
    case "flush":
      if (builtins.get("toilet_01"))
        sample(builtins.get("toilet_01"), 0.54, 0.9, t);
      b(960, 130, 1.9, 0, 1.1, "noise");
      break;
    case "laugh":
      for (let n = 0; n < 8; n++)
        for (let j = 0; j < 4; j++) {
          const f = 125 + Math.random() * 180;
          wah(
            f,
            f * 0.7,
            0.135,
            t + 0.3 * Math.random() + j * 0.146,
            f * 3,
            0.11,
          );
        }
      break;
    case "cough":
      for (const dt of [0, 0.28]) {
        b(700, 270, 0.18, dt, 0.81, "noise");
        wah(105, 73, 0.16, t + dt, 518, 0.24);
      }
      break;
    case "gull":
      beep("gull", t);
      break;
  }
}

export function onVoiceState(listener) {
  notifyVoice = listener;
}
export function peerVoice(active) {
  clearTimeout(peerTimeout);
  peerTimeout = active ? setTimeout(() => peerVoice(false), 22500) : null;
  if (!active && !talking) drain();
}
export function silence() {
  if (talking) notifyVoice(false);
  version++;
  talking = waiting = finale = null;
  ambience();
  clearTimeout(watchdog);
  if (window.speechSynthesis?.speaking || window.speechSynthesis?.pending)
    window.speechSynthesis.cancel();
  if (voice) {
    voice.onended = null;
    voice.stop();
    voice = null;
  }
  if (radioNoise) {
    radioNoise.stop();
    radioNoise = null;
  }
}
// Komentator nie ucina sam siebie. Czeka tylko jedna, najnowsza kwestia;
// zatopienie nie da się wypchnąć zwykłym pudłem, a finał ma własną puentę.
let finale = null,
  talking = null,
  waiting = null,
  watchdog;
const moods = {
  plot: { priority: 2.7, rate: 1, pitch: 0.91 },
  air: { priority: 2.6, rate: 1.04, pitch: 0.93 },
  victory: { priority: 3, rate: 1.16, pitch: 1.12 },
  last_ship: { priority: 2, rate: 1.04, pitch: 0.82 },
  sink: { priority: 2, rate: 1.2, pitch: 1.1 },
  streak_hit_3: { priority: 1, rate: 1.26, pitch: 1.18 },
  streak_miss_5: { priority: 1, rate: 0.96, pitch: 0.72 },
  hit: { priority: 1, rate: 1.18, pitch: 1.04 },
  miss: { priority: 1, rate: 1.06, pitch: 0.86 },
  idle: { priority: 0, rate: 0.98, pitch: 0.84 },
};
const mood = (c) =>
  (c.id.startsWith("live_")
    ? moods.sink
    : c.id.startsWith("boat_")
      ? moods.sink
      : moods[c.id.replace(/_\d+$/, "")]) || {
    priority: 1,
    rate: 1.1,
    pitch: 0.92,
  };
function finished(token) {
  if (token !== version) return;
  clearTimeout(watchdog);
  talking = voice = null;
  ambience();
  radioNoise?.stop();
  radioNoise = null;
  drain();
  if (!talking) notifyVoice(false);
}
function drain() {
  const next = waiting,
    closing = finale;
  waiting = finale = null;
  if (next) speak(next);
  if (closing) speak(closing);
}
export async function speak(c) {
  if (!ctx || !prefs.narrator || document.hidden) return;
  const m = mood(c);
  if (talking || peerTimeout) {
    // A routine call is obsolete by the time a long anecdote ends.
    if (
      talking &&
      /^(plot|air)_/.test(talking.id) &&
      m.priority <= 1 &&
      !c.id.startsWith("defeat_zero_")
    )
      return;

    if (c.id.startsWith("defeat_zero_") && waiting?.id.startsWith("victory_")) {
      finale = c;
      return true;
    }
    clip(c.id, false);
    if (m.priority && (!waiting || m.priority >= mood(waiting).priority))
      waiting = c;
    return true;
  }
  silence();
  talking = c;
  notifyVoice(true);
  const token = version;
  // Część przeglądarek gubi zdarzenie końca mowy. Bez tego narrator by zamilkł.
  watchdog = setTimeout(() => finished(token), 3000 + c.text.length * 110);
  const buf = await Promise.race([
    clip(c.id, false),
    new Promise((r) => setTimeout(r, 2400)),
  ]);
  if (token !== version || document.hidden || !prefs.narrator) return;
  if (!buf) {
    const v = window.speechSynthesis
      ?.getVoices()
      .find((v) => v.lang.startsWith("pl") && v.localService);
    if (v) {
      const line = new SpeechSynthesisUtterance(c.text);
      line.voice = v;
      line.lang = "pl-PL";
      line.pitch = m.pitch;
      line.rate = m.rate;
      line.onend = line.onerror = () => finished(token);
      if (prefs.radioFilter !== "off" && prefs.sfx) {
        line.onstart = () => {
          if (version !== token) return;
          beep("click");
          radioNoise = hiss(
            4050,
            3.8,
            0,
            prefs.radioFilter === "heavy" ? 0.052 : 0.018,
          );
        };
        line.onend = () => {
          if (version !== token) return;
          beep("click");
          finished(token);
        };
      }
      window.speechSynthesis.speak(line);
      return true;
    }
    finished(token);
    return false;
  }
  clearTimeout(watchdog);
  watchdog = setTimeout(() => finished(token), buf.duration * 1000 + 1200);
  voice = ctx.createBufferSource();
  voice.buffer = buf;
  voice.onended = () => finished(token);
  if (prefs.radioFilter === "off") voice.connect(master);
  else {
    const high = ctx.createBiquadFilter(),
      low = ctx.createBiquadFilter(),
      wave = ctx.createWaveShaper(),
      comp = ctx.createDynamicsCompressor(),
      heavy = prefs.radioFilter === "heavy";
    high.type = "highpass";
    high.frequency.value = 350;
    low.type = "lowpass";
    low.frequency.value = 2800;
    wave.curve = Float32Array.from({ length: 1025 }, (_, i) =>
      Math.tanh((i / 512 - 1) * (heavy ? 3 : 1.35)),
    );
    voice
      .connect(high)
      .connect(low)
      .connect(wave)
      .connect(comp)
      .connect(master);
    beep("click");
    if (prefs.sfx)
      radioNoise = hiss(4100, buf.duration + 0.1, 0, heavy ? 0.065 : 0.026);
    voice.onended = () => {
      if (version !== token) return;
      beep("click");
      finished(token);
    };
  }
  ambience();
  voice.start();
  booth(
    c.fx,
    c.fx === "phone" || c.fx === "can"
      ? 0.04
      : Math.max(0, buf.duration - 0.32),
  );
  return true;
}

function sample(buf, volume, rate = 1, delay = 0, loop = false) {
  const s = ctx.createBufferSource(),
    g = ctx.createGain();
  s.buffer = buf;
  s.loop = loop;
  s.playbackRate.value = rate;
  g.gain.value = volume;
  s.connect(g).connect(loop ? seaVolume : bus);
  s.start(ctx.currentTime + delay);
  return s;
}
async function loadBuiltin(id) {
  if (builtins.has(id)) return;
  builtins.set(id, null);
  try {
    const res = await fetch(
      "./assets/audio/" +
        (extras.includes(id) ? "gags" : "sea") +
        "/" +
        id +
        ".mp3",
    );
    if (!res.ok) throw Error();
    const buf = await ctx.decodeAudioData(await res.arrayBuffer());
    builtins.set(id, buf);
    if (id === "waves") {
      surface = sample(buf, 1, 1, 0, true);
      ambience();
    }
  } catch {
    builtins.delete(id);
  }
}
export function warm() {
  if (!ctx || !prefs.sfx) return;
  for (const k of [
    "waves",
    "shot",
    "splash",
    "boom",
    "glass",
    "print",
    ...extras,
  ])
    loadBuiltin(k);
  if (scene !== "menu")
    for (const id of assets.availableShipAudio) clip(id, true);
}
function ambience() {
  if (!ctx) return;
  const quiet = nearby || document.hidden || !prefs.sfx;
  seaVolume.gain.setTargetAtTime(
    quiet ? 0 : scene === "battle" ? 0.038 : scene === "settings" ? 0.05 : 0.11,
    ctx.currentTime,
    0.25,
  );
  bus.gain.setTargetAtTime(
    prefs.sfx && !document.hidden ? (talking ? 0.36 : 0.78) : 0,
    ctx.currentTime,
    0.02,
  );
}
export function audioScene(name, shared = false) {
  scene = name;
  nearby = shared;
  if (!prefs.narrator) silence();
  if (!prefs.sfx || name !== "settings") stopPreview();
  ambience();
  warm();
}
function stopPreview() {
  scope++;
  preview?.stop();
  preview = null;
}
export async function testShip(id, final) {
  stopPreview();
  silence();
  const current = scope;
  await clip(id, true);
  if (scope === current) preview = await shipSound(id, final);
}
export function stopSounds() {
  stopPreview();
  silence();
  if (!ctx) return;
  const old = bus;
  old.gain.setTargetAtTime(0, ctx.currentTime, 0.01);
  seaVolume.disconnect();
  bus = ctx.createGain();
  bus.connect(master);
  seaVolume.connect(bus);
  ambience();
  setTimeout(() => old.disconnect(), 80);
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    stopSounds();
    ctx?.suspend().catch(() => {});
  } else {
    if (ctx) unlock();
    ambience();
  }
});
