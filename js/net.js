import config from "../data/online-config.js";
export const firebaseEnabled =
  config.enabled && !!config.firebase.databaseURL && !!config.firebase.apiKey;
const random = () => crypto.getRandomValues(new Uint32Array(1))[0];
const makeCode = () => String(100000 + (random() % 900000));
const failText =
  "Nie udało się połączyć. Sprawdź internet i kod pokoju lub spróbuj innej sieci.";
// Cumulative ACK + bounded, ordered retransmission after a mobile connection wakes up.
// Each Firebase mailbox contains only the latest unacknowledged packet.
export function connect(code, hooks) {
  let received = 0,
    sent = 0,
    stopped = false,
    up = false,
    last = Date.now(),
    emissions = 0,
    out = [],
    transport;
  function emit() {
    if (stopped) return;
    emissions++;
    transport?.write({ ack: received, visible: !document.hidden, ...out[0] });
  }
  function state(on) {
    if (!stopped && up !== on) {
      up = on;
      hooks.status(on);
    }
  }
  function receive(p) {
    if (stopped || !p || !Number.isSafeInteger(p.ack)) return;
    if (p.bye) {
      hooks.error("Przeciwnik opuścił pokój.");
      return;
    }
    const before = emissions;
    const fresh = !up && p.visible !== false;
    last = Date.now();
    state(p.visible !== false);
    const acked = out.length && p.ack === out[0].seq;
    if (acked) out.shift();
    if (p.seq === received + 1 && typeof p.body?.type === "string") {
      received++;
      hooks.data(p.body);
    }
    // A reply sent from hooks.data already carries the acknowledgment.
    if (before === emissions && (fresh || acked || p.seq)) emit();
  }
  function fail(msg = failText) {
    if (!stopped) hooks.error(msg);
  }
  const api = {
    receive,
    fail,
    state,
    ready: (n) => {
      if (!stopped) {
        const before = emissions;
        hooks.room(n);
        if (before === emissions) emit();
      }
    },
    dead: () => stopped,
  };
  transport = firebaseTransport(code, api);
  function pulse() {
    if (Date.now() - last > 12500 && up) state(false);
    emit();
  }
  const interval = setInterval(pulse, 4000);
  function wake() {
    pulse();
  }
  document.addEventListener("visibilitychange", wake);
  window.addEventListener("online", wake);
  return {
    send(body) {
      if (stopped) return;
      out.push({ seq: ++sent, body });
      if (out.length === 1) emit();
    },
    close() {
      if (stopped) return;
      stopped = true;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("online", wake);
      transport.close();
    },
  };
}
function firebaseTransport(code, api) {
  let send,
    cleanup,
    closed = false,
    heartbeat = 0;
  const guest = !!code;
  const start = async () => {
    const sdk = (name) => import("./vendor/firebase-" + name + ".js");
    const [core, A, D] = await Promise.all(
      ["app", "auth", "database"].map(sdk),
    );
    if (closed) return;
    const app = core.initializeApp(config.firebase, "rnb" + random());
    const auth = A.initializeAuth(app, { persistence: A.inMemoryPersistence }),
      db = D.getDatabase(app);
    const unsub = [];
    async function dispose() {
      if (auth.currentUser)
        try {
          await A.deleteUser(auth.currentUser);
        } catch {}
      await core.deleteApp(app).catch(() => {});
    }
    cleanup = () => {
      unsub.forEach((off) => off());
      dispose();
    };
    if (config.emulator && location.hostname === "127.0.0.1") {
      A.connectAuthEmulator(auth, "http://127.0.0.1:9099", {
        disableWarnings: true,
      });
      D.connectDatabaseEmulator(db, "127.0.0.1", 19001);
    }
    const uid = (await A.signInAnonymously(auth)).user.uid;
    if (closed) return;
    const ref = (path) => D.ref(db, "rooms/" + code + path);
    if (guest) await D.set(ref("/guest"), uid);
    else {
      for (let i = 0; i < 5; i++) {
        code = makeCode();
        try {
          await D.set(ref(""), { host: uid, created: D.serverTimestamp() });
          break;
        } catch (e) {
          if (i === 4) throw e;
        }
      }
    }
    if (closed) {
      await D.remove(ref(""));
      return;
    }
    const my = ref(guest ? "/b" : "/a"),
      their = ref(guest ? "/a" : "/b");
    let gone = false;
    const error = () => {
      gone = true;
      api.fail("Pokój wygasł lub został zamknięty.");
    };
    cleanup = async () => {
      // Stop the other client's heartbeat before revoking access to the room.
      // Wait briefly for in-flight answers, then let the host remove it first
      // if both phones leave at the same time.
      const delay = (ms) => new Promise((done) => setTimeout(done, ms));
      if (!gone && send) {
        await Promise.race([send({ bye: true, ack: 0 }), delay(850)]);
        await delay(guest ? 1450 : 700);
      }
      unsub.forEach((off) => off());
      if (!gone) await D.remove(ref("")).catch(() => {});
      await dispose();
    };
    unsub.push(
      D.onValue(D.ref(db, ".info/connected"), async (snap) => {
        if (!snap.val()) {
          api.state(false);
          return;
        }
        try {
          await D.onDisconnect(my).remove();
        } catch {
          if (!closed) api.state(false);
        }
      }),
    );
    send = (p) =>
      D.set(my, JSON.stringify({ ...p, heartbeat: ++heartbeat })).catch(error);
    api.ready(code);
    unsub.push(
      D.onValue(
        their,
        (s) => {
          if (!s.exists()) {
            api.state(false);
            return;
          }
          try {
            const packet = JSON.parse(s.val());
            if (packet.bye && !closed) gone = true;
            api.receive(packet);
          } catch {
            api.fail("Uszkodzony meldunek. Opuść pokój.");
          }
        },
        error,
      ),
    );
  };
  const timer = setTimeout(() => {
    if (!send) api.fail();
  }, 22000);
  start().catch(() =>
    api.fail(
      guest
        ? "Pokój pełny, wygasł lub kod jest błędny."
        : "Sprawdź konfigurację Firebase i dostęp do sieci.",
    ),
  );
  return {
    write: (p) => send?.(p),
    close() {
      closed = true;
      clearTimeout(timer);
      cleanup?.();
    },
  };
}
