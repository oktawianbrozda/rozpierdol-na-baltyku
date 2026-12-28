// Download in the background. Only a deliberate tap in settings can reload the page.
const sw = navigator.serviceWorker;
let installing = false;
let registration;
const button = () => document.querySelector("#updates");

function render(label, busy = false) {
  const b = button();
  if (!b) return;
  b.textContent = label;
  b.disabled = busy;
}

function refresh() {
  if (registration?.waiting) render("Zastosuj aktualizację");
  else if (registration?.installing) render("Pobieram grę…", true);
  else render("Sprawdź aktualizacje");
}

export function startUpdates(toast) {
  if (!sw) return;
  sw.addEventListener("controllerchange", () => {
    if (installing && button()) location.reload();
  });
  sw.addEventListener("message", (e) => {
    if (e.data === "RNB_OTHER_TAB" && installing) {
      installing = false;
      refresh();
      toast("Zamknij pozostałe karty z grą i spróbuj ponownie.");
    }
  });
  sw.register("./sw.js", { updateViaCache: "none" })
    .then((reg) => {
      registration = reg;
      function observe() {
        const worker = reg.installing;
        refresh();
        worker?.addEventListener("statechange", () => {
          if (
            worker.state === "installed" &&
            sw.controller &&
            document.body.classList.contains("menu")
          ) {
            toast("Jest aktualizacja. Znajdziesz ją w ustawieniach.");
          }
          refresh();
        });
      }
      reg.addEventListener("updatefound", observe);
      observe();
    })
    .catch(() => toast("Tryb offline niedostępny."));
  // iOS may resume an existing window instead of starting a new one.
  let checked = Date.now();
  document.addEventListener("visibilitychange", () => {
    if (
      !document.hidden &&
      registration &&
      navigator.onLine &&
      Date.now() - checked > 900000
    ) {
      checked = Date.now();
      registration.update().catch(() => {});
    }
  });
}

export function showUpdates() {
  const b = button();
  if (!sw) {
    b.hidden = true;
    return;
  }
  refresh();
  b.onclick = async () => {
    if (!registration) {
      render("Aktualizacje niedostępne");
      return;
    }
    if (registration.waiting) {
      installing = true;
      render("Aktualizuję…", true);
      registration.waiting.postMessage("RNB_INSTALL");
      setTimeout(() => {
        if (installing) {
          installing = false;
          refresh();
        }
      }, 8000);
      return;
    }
    if (!navigator.onLine) {
      render("Brak internetu • ponów");
      return;
    }
    render("Sprawdzam…", true);
    try {
      await registration.update();
      if (!b.isConnected) return;
      if (registration.installing || registration.waiting) refresh();
      else render("Masz najnowszą wersję");
    } catch {
      if (b.isConnected) render("Nie udało się • ponów");
    }
  };
}
