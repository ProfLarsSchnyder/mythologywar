// Keep inspection client-side. A guest receives fresh unit objects every snapshot.
const inspection = {};
function resetInspection() {
  clearTimeout(inspection.timer);
  inspection.pin = inspection.hover = inspection.touch = null;
}
function fieldPoint(e) {
  const rect = field.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) * 1600) / rect.width,
    y: ((e.clientY - rect.top) * 644) / rect.height,
  };
}
function unitAt(p) {
  let best,
    distance = 35 * 35;
  for (const u of G.units) {
    if (u.dive || isWall(u)) continue;
    const d = (p.x - u.pickX) ** 2 + (p.y - u.pickY) ** 2;
    if (d < distance) {
      distance = d;
      best = u;
    }
  }
  return best?.id;
}
function pickLane(p) {
  if (!G || G.watch || panel) return;
  selectLane(clamp(floor((p.y - 156) / 69.7), 0, 6));
  beep(360);
}
field.oncontextmenu = (e) => e.preventDefault();
field.onpointermove = (e) => {
  if (!G || panel) return;
  const p = fieldPoint(e);
  if (e.pointerType === "touch") {
    const start = inspection.touch;
    if (start && Math.hypot(p.x - start.x, p.y - start.y) > 23)
      resetInspection();
  } else if (
    !inspection.hover ||
    Math.hypot(p.x - inspection.hover.x, p.y - inspection.hover.y) > 4
  ) {
    inspection.hover = { ...p, at: performance.now() };
  }
};
field.onpointerleave = () => {
  inspection.hover = null;
};
field.onpointercancel = resetInspection;
field.onpointerdown = (e) => {
  if (!G || panel || !e.isPrimary) return;
  const p = fieldPoint(e),
    id = unitAt(p);
  if (e.button === 2) {
    e.preventDefault();
    inspection.pin = inspection.pin === id ? null : id;
    inspection.hover = null;
    return;
  }
  if (e.button !== 0) return;
  if (e.pointerType === "touch" && id) {
    field.setPointerCapture(e.pointerId);
    inspection.touch = p;
    inspection.timer = setTimeout(() => {
      inspection.pin = inspection.pin === id ? null : id;
      inspection.touch = null;
    }, 380);
    return;
  }
  if (inspection.pin && e.pointerType === "touch") {
    resetInspection();
    return;
  }
  pickLane(p);
};
field.onpointerup = (e) => {
  if (e.pointerType !== "touch" || !inspection.touch) return;
  const p = inspection.touch,
    pinned = inspection.pin;
  resetInspection();
  if (!pinned) pickLane(p);
};
function plate(x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}
function inspectUnit() {
  const p = inspection.hover;
  const id =
    inspection.pin || (p && performance.now() - p.at > 150 && unitAt(p));
  if (!id) return;
  const u = G.units.find((v) => v.id === id);
  if (!u || u.dive) {
    inspection.pin = null;
    return;
  }
  const tint = red(u.s) ? "#ff9276" : "#75deff";
  const title =
    { bone: "Gerippe", shade: "Illusion", bearSpirit: "Bärengeist" }[u.kind] ||
    names[u.f][u.t];
  const status = activeMarks(u).map(
    ([, name, left]) => name + " " + ceil(left) + " s",
  );
  if (u.judgmentUntil > G.time)
    status.unshift(
      "Göttliches Urteil " + ceil(u.judgmentUntil - G.time) + " s",
    );
  if (frozen(G, u.s)) status.push("Zeitstopp");
  if (windPower(G, u))
    status.push("Sturm +" + round(100 * windPower(G, u)) + " %");
  if (u.shield) status.push("Schild " + ceil(u.shield));
  for (const [key, label] of Object.entries({
    stun: "Betäubt",
    stone: "Versteinert",
    ice: "Eingefroren",
    root: "Festgehalten",
    fear: "Furcht",
    blind: "Blind",
    silence: "Verstummt",
    poison: "Vergiftet",
    venom: "Giftstachel",
    hex: "Geschwächt",
    sun: "Sonnenkraft",
    bleed: "Blutung",
    fire: "Brennt",
    slow: "Verlangsamt",
    torn: "Rüstung geschwächt",
    counter: "Konter bereit",
    fury: "Todeskult",
    shout: "Kriegsschrei",
    haste: "Beschleunigt",
    rage: "Wut",
    iron: "Unverwundbar",
    blood: "Blutrausch",
    melody: "Gesang",
  }))
    if (u[key]) status.push(label);
  ctx.save();
  ring(u.pickX, cy(u.lane) + 26, 31, 7, "#07152c", 5);
  ring(u.pickX, cy(u.lane) + 26, 31, 7, tint, 2.5);
  plate(503, 9, 594, 127, 10, "#07162bf5", "#dbb776");
  ctx.font = "bold 23px Georgia";
  ctx.textAlign = "left";
  ctx.fillStyle = tint;
  ctx.fillText(title + (u.l ? "  " + roman[u.l] : ""), 522, 38, 332);
  ctx.textAlign = "right";
  ctx.font = "bold 18px Arial";
  ctx.fillStyle = "#fff2c9";
  ctx.fillText(ceil(u.hp) + " / " + ceil(u.h) + " LP", 1077, 37);
  ctx.fillStyle = "#354963";
  ctx.fillRect(522, 48, 555, 5);
  ctx.fillStyle = tint;
  ctx.fillRect(522, 48, 555 * clamp(u.hp / u.h, 0, 1), 5);
  ctx.textAlign = "center";
  ctx.font = "18px Arial";
  ctx.fillStyle = "#fff2d9";
  ctx.fillText(
    "Basis · Schaden " +
      fmt(u.d || 0) +
      "   ·   " +
      fmt(u.rate ? 1 / u.rate : 0) +
      (u.rate === 1 ? " Angriff/s" : " Angriffe/s") +
      "   ·   Reichweite " +
      round(u.r),
    800,
    76,
    552,
  );
  ctx.fillText(
    "Nahschutz " + fmt(u.m) + " %   ·   Fernschutz " + fmt(u.p) + " %",
    800,
    99,
  );
  ctx.font = "bold 16px Arial";
  ctx.fillStyle = "#ffcf75";
  ctx.fillText(
    status.slice(0, 4).join("   ·   ") ||
      (inspection.pin
        ? "Fixiert · Esc oder erneut auswählen zum Lösen"
        : "Rechtsklick zum Fixieren"),
    800,
    123,
    550,
  );
  ctx.restore();
}

function statusMark(u, x, y) {
  drawMarks(u, x, y);
  const bad =
    u.stun || u.ice || u.stone
      ? "✦"
      : u.poison || u.venom
        ? "☠"
        : u.fire || u.bleed
          ? "−"
          : u.slow || u.torn || u.hex
            ? "↓"
            : "";
  const good = u.counter
    ? "↶"
    : u.fury || u.shout || u.blood || u.haste || u.rage || u.sun || u.melody
      ? "↑"
      : "";
  if (!bad && !good) return;
  ctx.save();
  ctx.textAlign = "center";
  ctx.font = "bold 15px Arial";
  let offset = 28;
  for (const [mark, color] of [
    [bad, bad === "☠" ? "#aeff67" : "#ff9a7a"],
    [good, "#ffdd75"],
  ]) {
    if (!mark) continue;
    const xx = x + offset * dir(u.s);
    ellipse(xx, y + 3, 9, 9, "#081429f7");
    ring(xx, y + 3, 9, 9, color, 1);
    ctx.fillStyle = color;
    ctx.fillText(mark, xx, y + 8);
    offset += 20;
  }
  ctx.restore();
}
function impactBurst(x, y, side, r, v, melee) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(side, 1);
  ctx.globalAlpha = v;
  if (melee) {
    ctx.beginPath();
    ctx.arc(-22, 4, 28, -1.28 + r, 0.1 + 1.12 * r);
    ctx.strokeStyle = "#ffd357";
    ctx.lineWidth = 7 * v;
    ctx.stroke();
    ctx.strokeStyle = "#fffcdd";
    ctx.lineWidth = 3 * v;
    ctx.stroke();
  }
  star(0, 0, 15 * v, "#fffaac");
  for (let j = 0; j < 6; j++) {
    const a = 1.87 + j * 0.49,
      length = (22 + (j % 3) * 9) * Math.sqrt(r);
    line(
      Math.cos(a) * length * 0.5,
      Math.sin(a) * length * 0.5,
      Math.cos(a) * length,
      Math.sin(a) * length,
      "#fff8cf",
      2 * v,
    );
  }
  ctx.restore();
}
function combatLabels() {
  const occupied = [];
  ctx.save();
  ctx.font = "bold 16px Arial";
  ctx.textAlign = "center";
  for (const e of G.fx) {
    if (e.type !== "cue") continue;
    const v = clamp((e.life - acc) / e.total, 0, 1);
    if (!v) continue;
    const color =
      e.tone === "evade"
        ? "#86fff2"
        : e.tone === "guard"
          ? "#9ddfff"
          : "#ffdc73";
    const text =
      e.label +
      (e.loss > 0 ? "  −" + (e.loss < 1 ? fmt(e.loss) : round(e.loss)) : "");
    const width = ctx.measureText(text).width + 20;
    const x = clamp(
      X(e.x) - dir(e.s) * (width / 2 + 31),
      width / 2 + 5,
      1595 - width / 2,
    );
    let y = cy(e.lane) - 12 - 20 * (1 - v);
    if (e.tone === "guard" && v > 0.53) {
      ctx.save();
      ctx.translate(X(e.x), cy(e.lane));
      ctx.scale(dir(e.s), 1);
      ctx.globalAlpha = (v - 0.53) * 2;
      ctx.beginPath();
      ctx.arc(0, 0, 29, -1.14, 1.14);
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#178bd8";
      ctx.stroke();
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = "#e7ffff";
      ctx.stroke();
      ctx.restore();
    }
    const overlaps = () =>
      occupied.some(
        (a) => abs(a.x - x) < (a.width + width) / 2 + 3 && abs(a.y - y) < 25,
      );
    if (overlaps()) y += 27;
    if (overlaps()) continue;
    occupied.push({ x, y, width });
    ctx.globalAlpha = min(1, v * 4);
    plate(x - width / 2, y - 12, width, 24, 6, "#071329ee", color);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y + 5);
  }
  ctx.restore();
}

// Draw a reusable cloud bank without consuming random numbers from combat.
let cloudBank;
function stormSky() {
  const thunder = G.fx.find((e) => e.type === "thunder");
  const hurricane = G.ps.some((p) => p.skyUntil > G.time);
  if (!thunder && !hurricane) return;
  if (!cloudBank) {
    cloudBank = document.createElement("canvas");
    cloudBank.width = 1900;
    cloudBank.height = 152;
    const g = cloudBank.getContext("2d");
    for (let i = 0; i < 88; i++) {
      const x = (i * 173 + 45 * Math.sin(i * 271)) % 1900,
        y = 2 + Math.sin(i * 17) * 29,
        r = 71 + 26 * Math.cos(i * 11);
      const gradient = g.createRadialGradient(x, y, 0, x, y, r);
      gradient.addColorStop(0, "#0c1537f9");
      gradient.addColorStop(0.68, "#253959ee");
      gradient.addColorStop(0.86, "#5a76979a");
      gradient.addColorStop(1, "#aac4dd00");
      g.save();
      g.translate(x, y);
      g.scale(1.65, 1);
      g.translate(-x, -y);
      g.fillStyle = gradient;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
      g.restore();
    }
  }
  const t = G.time + acc;
  ctx.save();
  const age = thunder ? thunder.total - thunder.life + acc : 0;
  ctx.globalAlpha = thunder
    ? clamp(min(age * 12, (thunder.life - acc) * 2.2), 0, 1)
    : 0.78;
  ctx.drawImage(cloudBank, -150 + 100 * Math.sin(t * 0.5), 0);
  ctx.beginPath();
  for (let i = 0; i < 126; i++) {
    const x = ((i * 137 + t * 310) % 1620) - 20,
      y = (i * 107 + t * 510) % 148;
    ctx.moveTo(x, y);
    ctx.lineTo(x + 6, y + 11);
  }
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = "#ceeeffa8";
  ctx.stroke();
  ctx.restore();
}
function stormCurrent(t, side, sky) {
  const { silk, light } = windBrush(side);
  ctx.save();
  const wash = ctx.createLinearGradient(0, -32, 0, 32);
  wash.addColorStop(0, silk + "00");
  wash.addColorStop(0.45, side ? "#81351442" : "#07588550");
  wash.addColorStop(1, silk + "00");
  ctx.fillStyle = wash;
  ctx.fillRect(0, -32, 1440, 64);
  for (let j = 0; j < 3; j++) {
    const u = (t * (sky ? 0.24 : 0.14) + j / 3) % 1;
    ctx.save();
    ctx.globalAlpha *= min(1, 9 * u, 9 * (1 - u));
    ctx.translate(1440 * u, 9 * Math.sin(t * 2 + j * 3));
    for (let i = 0; i < 4; i++) {
      const dx = 12 * Math.cos(t * 5 + i),
        dy = i * 6 - 11;
      ctx.beginPath();
      ctx.moveTo(-155, dy + 7);
      ctx.bezierCurveTo(-92, dy + 16, -56, dy - 15, dx + 15, dy - 5);
      ctx.bezierCurveTo(dx + 47, dy + 1, dx - 3, dy + 12, dx - 26, dy + 5);
      ctx.strokeStyle = i % 2 ? light + "da" : silk;
      ctx.lineWidth = i % 2 ? 1.7 : 3;
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}
function skyBolt(x, y, v, r) {
  const start = clamp(x + (x < 800 ? 95 : -95), 60, 1540);
  const seed = floor(r * 5) + round(x);
  ctx.save();
  ctx.globalAlpha = min(1, v * 2.1);
  const corona = ctx.createRadialGradient(start, 22, 0, start, 22, 128);
  corona.addColorStop(0, "#ffffff");
  corona.addColorStop(0.25, "#9bebff9a");
  corona.addColorStop(1, "#6baeff00");
  ctx.fillStyle = corona;
  ctx.fillRect(start - 128, 0, 256, 150);
  const n = ceil(y / 14);
  ctx.beginPath();
  ctx.moveTo(start, 0);
  for (let i = 1; i <= n; i++) {
    const a = i / n,
      px =
        start +
        (x - start) * a +
        Math.sin(a * Math.PI) *
          (16 * Math.sin(i * 23 + seed) + 7 * Math.sin(i * 9));
    ctx.lineTo(px, y * a);
    if (i % 6 === 3 && i < n - 3) {
      const dx = i % 4 === 1 ? 1 : -1;
      ctx.lineTo(px + dx * 25, y * a + 11);
      ctx.lineTo(px + dx * 20, y * a + 18);
      ctx.lineTo(px + dx * 44, y * a + 39);
      ctx.moveTo(px, y * a);
    }
  }
  ctx.lineJoin = "round";
  for (const [color, width] of [
    ["#3363ff44", 18],
    ["#38c9ff99", 8],
    ["#eeffff", 2.7],
  ]) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  ring(x, y + 19, 62 * r, 17 * r, "#91efff", 4 * v);
  star(x, y, 35 * v, "#fffcce");
  ctx.restore();
}

// Coordinates are local to the shooter. Mirror only the direction of travel.
function projectile(e, x, y, r, v) {
  const k = e.caster,
    end = X(e.end),
    d = Math.sign(end - x) || dir(e.s);
  const span = abs(end - x),
    start = min(span * 0.35, k === 39 ? 41 : 25);
  const path = span - start,
    z = path * r,
    drop = cy(e.endLane ?? e.lane) - cy(e.lane);
  const height = min(
    path * 0.22,
    e.type === "rock" ? 74 : e.type === "arrow" ? 21 : 13,
  );
  const lift = k === 39 || k === 27 || k === 7 ? 18 : 7;
  const yp = (f) => drop * f - lift * (1 - f) - 4 * f * (1 - f) * height;
  ctx.save();
  ctx.translate(x + d * start, y);
  ctx.scale(d, 1);
  ctx.lineCap = "round";
  if (k === 39) {
    // Turbulent flame cone with a white-hot core and detached embers.
    const length = path * min(1, 5 * r);
    ctx.translate(0, -lift);
    ctx.globalAlpha = min(1, 4 * v);
    for (let layer = 0; layer < 3; layer++) {
      const width = [23, 15, 7][layer];
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (const side of [-1, 1])
        for (let i = 0; i <= 26; i++) {
          const f = side < 0 ? i / 26 : 1 - i / 26;
          const dy =
            width *
            (0.1 + f) *
            min(1, Math.sqrt(7 * (1 - f))) *
            (0.8 + 0.23 * Math.sin(26 * f - 21 * r + layer + side));
          ctx.lineTo(
            f * length,
            side * dy + lift * f + 3 * Math.sin(f * 12 - r * 18),
          );
        }
      ctx.fillStyle = ["#b72b05c9", "#ff790a", "#fff3a2"][layer];
      ctx.fill();
    }
    for (let i = 0; i < 17; i++) {
      const f = (r * 1.9 + i * 0.382) % 1;
      ellipse(
        length * f,
        lift * f + Math.sin(11 * i + 4 * r) * 29 * f,
        4,
        1.8,
        "#ffbb36",
      );
    }
  } else if (e.type === "arrow") {
    const feather = [
      "#498fff",
      "#e8c64b",
      "#e7f8ff",
      "#ff4841",
      "#00dbc8",
      "#9bee55",
      "#ef614e",
      "#cfa1ff",
    ][floor(k / 10)];
    ctx.translate(z, yp(r));
    ctx.rotate(Math.atan2(drop + lift + 4 * height * (2 * r - 1), path));
    const trail = ctx.createLinearGradient(-65, 0, 0, 0);
    trail.addColorStop(0, "#fffbb400");
    trail.addColorStop(1, "#fff4ad");
    line(-65, 0, -4, 0, trail, 5);
    line(-32, 0, 0, 0, "#fffbd6", 4);
    line(-32, 0, 0, 0, "#42250e", 2);
    for (const s of [-1, 1]) {
      line(-8, s * 4, 0, 0, "#142038", 2.6);
      line(-32, s * 3, -24, 0, "#202030", 4);
      line(-32, s * 3, -24, 0, feather, 2);
    }
  } else if (e.type === "rock") {
    for (let j = 1; j <= 6; j++) {
      const f = max(0, r - j * 0.035);
      ellipse(
        path * f,
        yp(f) + Math.sin(j * 7) * 6,
        12 - j,
        9 - j,
        "#ffe1ae68",
      );
    }
    ctx.translate(z, yp(r));
    ctx.rotate(5 * r);
    ctx.beginPath();
    for (let j = 0; j < 9; j++) {
      const a = (j * tau) / 9,
        R = 14 + 2 * Math.sin(9 * j);
      ctx.lineTo(R * Math.cos(a), R * Math.sin(a));
    }
    ctx.closePath();
    ctx.fillStyle = "#564a40";
    ctx.fill();
    ctx.strokeStyle = "#291c18";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.clip();
    ellipse(-5, -6, 13, 11, "#958678");
    ellipse(-6, -10, 7, 4, "#cdbcac");
    line(5, 3, 1, 7, "#44352d", 2);
    line(1, 7, 4, 14, "#44352d", 2);
  } else if (k === 57 || k === 68) {
    const song = k === 68;
    for (let j = 0; j < 4; j++) {
      const f = r - j * 0.14;
      if (f < 0) continue;
      const radius = 9 + 16 * f;
      ctx.save();
      ctx.translate(path * f, yp(f) + (song ? Math.sin(9 * f) * 7 : 0));
      ctx.globalAlpha = 1 - j * 0.17;
      if (song) {
        const c = j % 2 ? "#b1ffff" : "#ffed9c";
        ring(0, 0, 11, 12, "#157e9d", 2);
        ellipse(-3, 4, 5, 3.5, "#113355");
        ellipse(-3, 4, 4, 3, c);
        line(1, 4, 1, -8, "#16365d", 4);
        line(1, 4, 1, -8, c, 2);
        line(1, -8, 7, -5, c, 3);
      } else {
        ctx.beginPath();
        ctx.arc(-radius + 4, 0, radius, -1.23, 1.23);
        ctx.strokeStyle = "#203655aa";
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.strokeStyle = "#cefff9";
        ctx.lineWidth = 2.8;
        ctx.stroke();
      }
      ctx.restore();
    }
  } else {
    const color =
      {
        7: "#99fa55",
        19: "#ffd755",
        27: "#68dcff",
        37: "#ff6335",
        47: "#d480ff",
        49: "#00f5bb",
      }[k] || "#fff1a7";
    ctx.save();
    ctx.translate(z, yp(r));
    if (k === 7) {
      // A stony iris with two twisting trails.
      for (const s of [-1, 1]) {
        ctx.beginPath();
        for (let j = 0; j <= 35; j++)
          ctx.lineTo(-j, s * 5 * Math.sin(j * 0.22 + r * 14));
        ctx.strokeStyle = "#236439";
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ellipse(0, 0, 12, 8, "#123425");
      ellipse(0, 0, 9, 6, color);
      ellipse(1, 0, 2, 6, "#162b18");
    } else if (k === 19) {
      for (let j = 0; j < 17; j++)
        ellipse(
          -j * 2,
          8 * Math.sin(j * 6.8 - r * 18),
          2,
          2,
          j % 2 ? color : "#ac581a",
        );
      ellipse(0, 0, 12, 12, "#573413");
      ring(0, 0, 11, 11, color, 2);
      ring(0, -4, 3, 3, color, 2);
      line(0, 0, 0, 7, color, 2);
      line(-5, 1, 5, 1, color, 2);
    } else if (k === 27) {
      line(-37, 0, 0, 0, "#1685dbbb", 6);
      line(-27, 0, 0, 0, "#c9faff", 2);
      ctx.rotate(4 * r);
      star(0, 0, 17, "#1265ae");
      star(0, 0, 14, color);
      ctx.rotate(0.785);
      star(0, 0, 10, "#ffffff");
    } else if (k === 37) {
      for (let j = 0; j < 3; j++) {
        const a = 8 * r + (j * tau) / 3,
          b = -8 + 9 * Math.cos(a),
          h = 11 * Math.sin(a);
        ctx.beginPath();
        ctx.moveTo(b - 26, h - 7);
        ctx.quadraticCurveTo(b - 18, h + 4, b, h - 7);
        ctx.bezierCurveTo(b + 15, h, b - 1, h + 19, b - 26, h - 7);
        ctx.fillStyle = "#bc2334";
        ctx.fill();
        ellipse(b, h, 7, 6, color);
        ellipse(b + 2, h, 4, 4, "#fffdd6");
      }
    } else if (k === 47) {
      for (let j = 1; j < 5; j++)
        star(-9 * j, 7 * Math.sin(13 * r + j), 6 - j, "#77449a");
      ctx.rotate(-5 * r);
      ellipse(0, 0, 10, 10, "#361354");
      star(0, 0, 16, color);
      ctx.rotate(0.785);
      star(0, 0, 12, "#fcf1ff");
    } else {
      ctx.rotate(0.22 * Math.sin(11 * r));
      for (let j = 0; j < 9; j++) {
        const a = -4 * j;
        line(a, 0, a - 8, 9 * Math.sin(j * 0.4), "#006775", 4);
        line(a, 0, a - 8, -8 * Math.sin(j * 0.4), j < 3 ? "#ff5845" : color, 3);
      }
      line(-38, 0, 2, 0, "#fff8b2", 2);
    }
    ctx.restore();
  }
  ctx.restore();
}

// The ring is a clock. Symbols match the caster's projectile even without colour.
function activeMarks(u) {
  const marks = [];
  if (u.mark) marks.push(["death", "Todesmal", u.mark, 8, "#ff88fd"]);
  if (u.omen) marks.push(["omen", "Todesomen", u.omen, 8, "#deafff"]);
  if (u.prophecy)
    marks.push(["cry", "Todesprophezeiung", u.prophecy, 8, "#cbeaff"]);
  if (u.curse)
    marks.push(["curse", "Fluch ×" + u.stacks, u.curse, 8, "#ffda71"]);
  const souls = u.soulMarks?.filter((m) => m.until > G.time);
  if (souls?.length)
    marks.push([
      "soul",
      "Seelenmal ×" + souls.length,
      souls[0].until - G.time,
      5,
      "#6dffe0",
    ]);
  return marks;
}
function drawMarks(u, x, y) {
  if (!(u.mark || u.omen || u.prophecy || u.curse || u.soulMarks?.length))
    return;
  const marks = activeMarks(u);
  ctx.save();
  for (const [i, [kind, , left, duration, c]] of marks.entries()) {
    const dx = (x > 1490 ? -1 : x < 110 ? 1 : u.s ? 1 : -1) * (u.l ? 49 : 33);
    const cx = clamp(x + dx + Math.sign(dx) * i * 26, 14, 1586);
    const cy = clamp(y + 3, 14, 630);
    ctx.save();
    ctx.translate(cx, cy);
    ellipse(0, 0, 13, 13, "#06122afa");
    ring(0, 0, 11, 11, "#56617a", 2);
    ctx.beginPath();
    ctx.arc(
      0,
      0,
      11,
      -Math.PI / 2,
      tau * clamp((left - acc) / duration, 0, 1) - Math.PI / 2,
    );
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = c;
    ctx.stroke();
    if (kind === "death") {
      ellipse(0, -2, 6.5, 5.8, c);
      ctx.fillStyle = c;
      ctx.fillRect(-4, 0, 8, 6);
      for (const k of [-1, 1]) {
        ellipse(2.9 * k, -1, 1.8, 2, "#241433");
        line(1.5 * k, 4, 1.5 * k, 6, "#241433", 1);
      }
    } else if (kind === "omen") {
      for (const k of [-1, 1]) {
        line(0, 3, 4 * k, -3, c, 2.4);
        line(4 * k, -3, 8 * k, -5, c, 2.4);
        line(0, 4, 6 * k, 0, c, 1.7);
      }
    } else if (kind === "cry") {
      for (const r of [3, 6, 9]) {
        ctx.beginPath();
        ctx.arc(-5, 0, r, -1, 1);
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = c;
        ctx.stroke();
      }
    } else if (kind === "soul") {
      ctx.rotate(Math.PI / 4);
      ctx.strokeStyle = c;
      ctx.lineWidth = 2;
      ctx.strokeRect(-5, -5, 10, 10);
      if (u.soulMarks.filter((m) => m.until > G.time).length > 1) {
        ctx.fillStyle = c;
        ctx.fillRect(-2, -2, 4, 4);
      }
    } else {
      ctx.font = "bold 15px Arial";
      ctx.fillStyle = c;
      ctx.textAlign = "center";
      ctx.fillText(u.stacks, 0, 5);
    }
    ctx.restore();
  }
  ctx.restore();
}
