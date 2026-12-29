// Fixed in viewport pixels. Build the whole pattern before showing the overlay.
export function shatteredGlass(width, height, random = Math.random) {
  const x = width * (0.12 + random() * 0.76),
    y = height * (0.18 + random() * 0.61);
  const radius = Math.hypot(width, height);
  const point = (x, y) => x.toFixed(1) + " " + y.toFixed(1);
  const count = 15 + Math.floor(random() * 8);
  const traces = [],
    splinters = [],
    junctions = [];
  let facets = "";
  const roll = (span) => span * (random() - 0.5);
  for (let i = 0; i < count; i++) {
    let angle = (Math.PI * 2 * (i + roll(0.65))) / count;
    const branch = [];
    let px = x,
      py = y;
    for (let j = 0; j < 30; j++) {
      branch.push([px, py]);
      if (px < 0 || py < 0 || px > width || py > height) break;
      const step =
        j < 5
          ? 2.3 + j * 1.6 + random() * 3
          : radius * (0.009 + random() * 0.056);
      angle += roll(j < 5 ? 0.84 : 0.43);
      if (j > 2 && random() < 0.39) {
        let a = angle + (random() < 0.5 ? 1 : -1) * (0.35 + random() * 0.87);
        let sx = px,
          sy = py;
        let edge = "M" + point(px, py);
        const length = random() * 6;
        for (let n = 0; n < length; n++) {
          const d = step * (0.18 + 0.8 * random());
          a += roll(0.52);
          sx += Math.cos(a) * d;
          sy += Math.sin(a) * d;
          edge += "L" + point(sx, sy);
        }
        splinters.push(edge);
      }
      px += Math.cos(angle) * step;
      py += Math.sin(angle) * step;
      if (j > 6 && random() < 0.04) break;
    }
    traces.push("M" + branch.map((p) => point(...p)).join("L"));
    junctions.push(branch);
  }
  for (let i = 0; i < count; i++) {
    const left = junctions[i],
      right = junctions[(i + 1) % count];
    for (let r = 1; r <= 8; r++) {
      if (
        !left[r] ||
        !right[r] ||
        random() > (r < 4 ? 0.91 : r < 6 ? 0.52 : 0.16)
      )
        continue;
      const a = left[r],
        b = right[r];
      const m = [
        (a[0] + b[0]) / 2 + roll(r * 1.8),
        (a[1] + b[1]) / 2 + roll(r * 1.8),
      ];
      const d = "M" + point(...a) + "L" + point(...m) + "L" + point(...b);
      splinters.push(d);
      if (random() < 0.66)
        facets +=
          '<path d="' +
          d +
          "L" +
          point(...left[r - 1]) +
          'Z" fill="white" opacity="' +
          (r < 3 ? 0.16 + random() * 0.62 : random() * 0.17).toFixed(2) +
          '"/>';
    }
  }
  const main = traces.join(""),
    fine = splinters.join("");
  return `<svg aria-hidden="true" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none">
 ${facets}
 <g fill="none" stroke-linejoin="round">
 <path stroke="#000814" stroke-width="1.85" opacity=".8" d="${main}"/>
 <path stroke="#baf8ff" stroke-width=".92" opacity=".9" transform="translate(.6 -.55)" d="${main}"/>
 <path stroke="#181820" stroke-width="1.18" opacity=".8" d="${fine}"/>
 <path stroke="#ffffff" stroke-width=".57" opacity=".81" transform="translate(.45 -.4)" d="${fine}"/>
 <path stroke="#ff88d9" stroke-width=".45" opacity=".53" transform="translate(-1 .65)" d="${traces.slice(0, 4).join("")}"/>
 </g></svg>`;
}
