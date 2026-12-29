// Download only on request. The worker and this screen share one revisioned cache.
export async function voicePack(button, assets) {
  if (
    !button ||
    !assets.voiceRevision ||
    !("caches" in window) ||
    !navigator.serviceWorker
  ) {
    if (button) button.hidden = true;
    return;
  }
  const files = assets.availableCommentAudio.map(
    (id) =>
      new URL(assets.paths.commentAudio + id + ".mp3", location.href).href,
  );
  const cacheName =
    "edmund-" +
    new URL(".", location.href).pathname +
    "-" +
    assets.voiceRevision;
  let stopped = false,
    active = false;
  const label = (text) => (button.textContent = text);
  async function missing() {
    const cache = await caches.open(cacheName);
    const saved = new Set((await cache.keys()).map((req) => req.url));
    return files.filter((url) => !saved.has(url));
  }
  const ready = (left) => {
    if (!left.length) {
      button.disabled = true;
      label("Edmund gotowy offline ✓");
    } else {
      const partial = left.length < files.length;
      const mb = Math.ceil(
        (assets.voiceBytes * left.length) / files.length / 1000000,
      );
      label(
        (partial ? "Dokończ pobieranie" : "Pobierz Edmunda offline") +
          " • ok. " +
          mb +
          " MB",
      );
    }
  };
  try {
    button.disabled = true;
    const left = await missing();
    button.disabled = false;
    ready(left);
  } catch {
    label("Pamięć offline niedostępna");
    return;
  }
  button.onclick = async () => {
    if (active) {
      stopped = true;
      return;
    }
    if (!navigator.serviceWorker.controller) {
      label("Uruchom grę ponownie po instalacji");
      return;
    }
    active = true;
    stopped = false;
    try {
      const remaining = await missing();
      while (remaining.length && !stopped && button.isConnected) {
        label(
          "Wstrzymaj • " +
            (files.length - remaining.length) +
            " / " +
            files.length,
        );
        const batch = remaining.splice(0, 4);
        const results = await Promise.allSettled(
          batch.map(async (url) => {
            const response = await fetch(url);
            if (!response.ok) throw Error();
            await response.arrayBuffer();
          }),
        );
        if (results.some((x) => x.status === "rejected")) throw Error();
      }
      const left = await missing();
      if (!stopped && left.length) throw Error();
      ready(left);
    } catch {
      label("Sprawdź sieć i wolne miejsce • ponów");
    } finally {
      active = false;
    }
  };
}
