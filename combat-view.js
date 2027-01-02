// Motion follows the weapon in the attack pose. All coordinates face right.
function weaponStyle(u, k) {
  if (u.t === 1) return "spear";
  if (u.t === 4) return u.f === 4 ? "claw" : "ride";
  if (u.t === 3 || k === 69 || (u.f === 4 && u.t === 5)) return "fist";
  if ([16, 29, 36, 46, 48, 56, 67, 78].includes(k)) return "claw";
  if (
    [6, 17, 26, 28, 38, 59, 66, 76, 77, 79].includes(k) ||
    (u.t === 5 && [2, 3, 6, 7].includes(u.f))
  )
    return "heavy";
  if (k === 9) return "bite";
  return "blade";
}
function weaponTrail(style, w, h, beat, impact, side) {
  if (impact < 0.035 || style === "bite") return;
  const tint = red(side) ? "#ff9654" : "#7ceaff";
  ctx.save();
  ctx.globalAlpha = impact * 0.86;
  ctx.lineCap = "round";
  const tip = min(w * 0.46, 56);
  if (style === "spear" || style === "ride" || style === "fist") {
    const low = style === "fist";
    const y = -h * (low ? 0.57 : 0.65);
    const length = low ? 16 : 35;
    const g = ctx.createLinearGradient(tip - length, y, tip, y);
    g.addColorStop(0, "#fff5b800");
    g.addColorStop(1, "#fffac9");
    for (const s of [-1, 1])
      line(tip - length, y + 6 * s, tip, y + 2 * s, g, 1.6);
    if (!low) star(tip, y, 4, "#fffce7");
    if (style === "ride") {
      for (let i = 0; i < 4; i++) {
        const x = -w * 0.28 - i * 7 - beat * 24;
        ellipse(x, -4 - i * 2, 8 + i, 3 + i, "#fce1af94");
        line(x - 14, -18 - i * 7, x + 10, -17 - i * 7, "#fff1c49a", 1.4);
      }
    }
  } else if (style === "claw") {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(tip - 16 + i * 5, -h * 0.74 - i * 2);
      ctx.quadraticCurveTo(
        tip + 14 + i * 3,
        -h * 0.53,
        tip - 10 + i * 5,
        -h * 0.3 - i * 3,
      );
      ctx.lineWidth = 2;
      ctx.strokeStyle = i === 1 ? "#fffbe5" : tint;
      ctx.stroke();
    }
  } else {
    const heavy = style === "heavy",
      angle = -1.55 + beat * 3.5;
    ctx.translate(3, -h * 0.5);
    ctx.rotate(angle);
    const radius = min(47, h * 0.56);
    ctx.fillStyle = heavy ? "#ffb645ad" : tint + "b0";
    ctx.beginPath();
    ctx.arc(0, 0, radius, -1.32, 0);
    ctx.quadraticCurveTo(
      radius - (heavy ? 18 : 10),
      -radius * 0.66,
      radius * Math.cos(-1.32),
      radius * Math.sin(-1.32),
    );
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, radius, -1.15, 0);
    ctx.strokeStyle = "#fffada";
    ctx.lineWidth = heavy ? 3 : 1.7;
    ctx.stroke();
  }
  ctx.restore();
}
function sparks(r, count, reach, color) {
  for (let i = 0; i < count; i++) {
    const angle = i * 2.4,
      length = reach * (0.56 + 0.44 * Math.sin(i * 7.4) ** 2);
    const x = Math.cos(angle) * length,
      y = Math.sin(angle) * length * 0.78;
    const a = Math.sqrt(r),
      b = a * (0.42 + 0.53 * r);
    line(
      x * b,
      y * b + 10 * r * r,
      x * a,
      y * a + 10 * r * r,
      i % 3 ? color : "#fffde6",
      1.9 - r,
    );
  }
}
// A tapered cut follows the blow. Only shields produce a bright metallic flash.
function hitCut(r, bonus = false) {
  const sweep = Math.min(1, r * 3);
  const start = -14 + 21 * r * r;
  const end = -4 + 20 * sweep;
  ctx.save();
  ctx.translate(3 - sweep * 5, -3 + sweep * 4);
  ctx.rotate(0.77);
  if (bonus) {
    ctx.translate(8, 0);
    ctx.scale(0.8, 0.78);
  }
  ctx.globalAlpha *= 1 - r * r;
  ctx.beginPath();
  ctx.moveTo(0, start);
  ctx.quadraticCurveTo(8, 0, 0, end);
  ctx.quadraticCurveTo(-2, 0, 0, start);
  ctx.fillStyle = "#fc4937";
  ctx.strokeStyle = "#721427";
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}
function impactBurst(x, y, side, r, v) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(side, 1);
  ctx.globalAlpha = v;
  hitCut(r);
  ctx.restore();
}
function shieldFlash(r) {
  const v = 1 - r;
  ctx.save();
  ctx.translate(18 + 3 * Math.sin(r * Math.PI), -2);
  ctx.scale(0.62 + 0.18 * Math.sin(r * Math.PI), 0.79 + 0.12 * r);
  const sheen = ctx.createLinearGradient(-16, 0, 16, 0);
  sheen.addColorStop(0, "#0761b55a");
  sheen.addColorStop(0.5, "#3ecfffce");
  sheen.addColorStop(1, "#0e4880cc");
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.quadraticCurveTo(7, -23, 18, -21);
  ctx.bezierCurveTo(18, 2, 15, 16, 0, 26);
  ctx.bezierCurveTo(-15, 16, -18, 2, -18, -21);
  ctx.quadraticCurveTo(-7, -23, 0, -28);
  ctx.fillStyle = sheen;
  ctx.fill();
  ctx.strokeStyle = "#0b487f";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = "#cefcff";
  ctx.lineWidth = 2.6;
  ctx.stroke();
  line(0, -24, 0, 20, "#cdffffac", 2);
  star(0, -3, 8 + v * 6, "#ffffff");
  ctx.translate(16, -5);
  sparks(r, 7, 26, "#88eaff");
  ctx.restore();
}
function combatAccent(e, x, y) {
  const guard = e.tone === "guard",
    evade = e.tone === "evade";
  const duration = guard ? 0.46 : evade ? 0.38 : 0.32;
  const age = e.total - e.life + acc - (e.lag || 0);
  if (age < 0 || age >= duration || e.label === "Hingerichtet") return;
  const r = age / duration;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir(e.s), 1);
  ctx.globalAlpha = min(1, (1 - r) * 1.65);
  if (guard) shieldFlash(r);
  else if (evade) {
    for (let j = 0; j < 3; j++) {
      const yy = j * 11 - 12,
        dx = 12 - 39 * Math.sin(r * Math.PI);
      ctx.beginPath();
      ctx.moveTo(dx, yy);
      ctx.quadraticCurveTo(7, yy - 9, 27 - r * 7, yy - 3);
      ctx.strokeStyle = j === 1 ? "#e5ffff" : "#55e9ef";
      ctx.lineWidth = 2.7 * (1 - r);
      ctx.stroke();
    }
  } else {
    hitCut(r, true);
  }
  ctx.restore();
}
function breachFlash(e, y, r, v) {
  ctx.save();
  ctx.translate(e.s ? 94 : 1546, y);
  ctx.scale(dir(e.s), 1);
  ctx.globalAlpha = min(1, v * 2.1);
  const color = red(e.s) ? "#ff764f" : "#55daff";
  for (let i = 0; i < 2; i++) {
    const x = 22 * r - 21 * i - 9;
    ctx.beginPath();
    ctx.moveTo(x - 10, -14);
    ctx.lineTo(x + 4, 0);
    ctx.lineTo(x - 10, 14);
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#382618";
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.strokeStyle = i ? color : "#ffe088";
    ctx.stroke();
  }
  for (let i = 0; i < 8; i++)
    star(
      -46 * r * (1 + Math.cos(i * 6.8)),
      (i - 4) * 6 - 18 * r,
      4 * v,
      "#fff19e",
    );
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
  if(k===90 || k===86){
    const color=k===90?"#ffc85c":"#64fff0";
    for(let j=1;j<=5;j++){
      const f=max(0,r-j*.036);
      ellipse(path*f,yp(f),7-j,5-.7*j,color+"99");
    }
    if(k===90)urSun(z,yp(r),12);
    else ellipse(z,yp(r),7,6,"#bffff2");
    ctx.restore();
    return;
  }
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
  } else if (k === 57) {
    for (let j=10;j>=0;j--) {
      const f = max(0,r-j*.025);
      ctx.save();
      ctx.translate(path*f,yp(f)+j*.7*Math.sin(f*14));
      ellipse(0,0,10-j*.75,8-j*.58,"#2381b478");
      if (!j) spiritFace(1.1);
      else ellipse(0,0,5-j*.4,3-j*.24,"#acfcffdd");
      ctx.restore();
    }
  } else if (k === 68) {
    for (let j = 0; j < 4; j++) {
      const f = r - j * 0.14;
      if (f < 0) continue;
      ctx.save();
      ctx.translate(path * f, yp(f) + Math.sin(9 * f) * 7);
      ctx.globalAlpha = 1 - j * 0.17;
      const c = j % 2 ? "#b1ffff" : "#ffed9c";
        ring(0, 0, 11, 12, "#157e9d", 2);
        ellipse(-3, 4, 5, 3.5, "#113355");
        ellipse(-3, 4, 4, 3, c);
        line(1, 4, 1, -8, "#16365d", 4);
        line(1, 4, 1, -8, c, 2);
        line(1, -8, 7, -5, c, 3);
      ctx.restore();
    }
  } else {
    const color =
      {
        7: "#99fa55",
        19: "#ffd755",
        27: "#68dcff",
        37: "#ff6335",
        47: "#ff7242",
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
      for(let j=1;j<5;j++) ellipse(-7*j,Math.sin(r*16+j)*4,5-j,5-j,"#f3431a");
      ctx.rotate(4*r);
      sunSeal(.94);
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
  if (u.mark) marks.push(["death", "Todesmal", u.mark, 8, "#ff7635"]);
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
      sunSeal(.77 + (u.sigil||0)*.12 + .07*Math.sin(G.time*11));
    } else if (kind === "omen") {
      for (const k of [-1, 1]) {
        line(0, 3, 4 * k, -3, c, 2.4);
        line(4 * k, -3, 8 * k, -5, c, 2.4);
        line(0, 4, 6 * k, 0, c, 1.7);
      }
    } else if (kind === "cry") {
      spiritFace(.93 + .15*(1-ratio(u)));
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
      for (let j = 0; j < u.stacks; j++) {
        const theta = (tau * j) / u.stacks - Math.PI / 2;
        const radius = u.stacks === 1 ? 0 : 5;
        ellipse(
          Math.cos(theta) * radius,
          Math.sin(theta) * radius,
          2.2,
          2.2,
          c,
        );
      }
    }
    ctx.restore();
  }
  ctx.restore();
}

// Effects in field coordinates. Keep the sprite, shadow and health bar of a
// constricting serpent out of the ordinary pass, even in a guest snapshot.
function drawConstrictor(u) {
  const held = u.wrap.ids
    ? u.wrap.ids.map(id=>G.units.find(v=>v.id===id)).filter(Boolean)
    : (u.wrap.targets || []).filter(v=>v.coil===u && live(v));
  if (!held.length) return;
  const elapsed = G.time + acc - (u.wrapStart ?? 0);
  const jump = clamp(elapsed / .25,0,1);
  const a = held[0], facing = dir(u.s);
  const headX = screenX(a) - 20*facing;
  const headY = cy(a.lane) + (a.depth || 0) - 23;
  const sprite = sprites[1][76];
  ctx.save();
  if (jump < 1) {
    const x = screenX(u)*(1-jump)+headX*jump;
    const y = cy(u.lane)*(1-jump)+headY*jump-24*Math.sin(Math.PI*jump);
    // The body uncoils into the leap. Match the moving hood to the first loop.
    ctx.globalAlpha = 1-.3*jump;
    const arc=Math.sin(Math.PI*jump);
    for (let i=0;i<3;i++) {
      const tailX = x-facing*(25+9*i);
      line(tailX,y+i*6,tailX-facing*arc*18,y+i*6+arc*8,"#ffdf879e",1.8);
    }
    ctx.translate(x,y);
    ctx.scale(facing,1);
    ctx.rotate(-.32+.57*jump);
    ctx.scale(1+.20*arc,1-.32*jump);
    const w=68*sprite.width/sprite.height;
    ctx.drawImage(sprite,-w*.52,-34,w,68);
  } else {
    for (const v of held) {
      const x=screenX(v), y=cy(v.lane)+(v.depth||0);
      const tension=1.5*Math.sin(elapsed*10);
      const width=(v.t>=5?26:21)+tension;
      ctx.save();
      ctx.translate(x,y);
      for (let i=0;i<3;i++) {
        const rise=clamp((elapsed-.25-i*.055)*9,0,1);
        if (!rise) continue;
        ctx.save();
        ctx.translate(0,17-i*14*rise);
        ctx.rotate(i%2?.16:-.14);
        for (const [dy,c,w] of [[0,"#091520",11],[0,"#057866",8],[2,"#e0a43e",3],[-2,"#54c4a4",1]])
          ring(0,dy,width*rise,6,c,w);
        for (let j=-3;j<=3;j++) {
          const dx=width*rise*j/4, dy=6*Math.sqrt(1-(j/4)**2);
          line(dx-1,dy-2,dx+1,dy+2,"#172d2e",1.2);
        }
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.translate(headX,headY+2*Math.sin(elapsed*8));
    ctx.scale(facing,1);
    ctx.drawImage(sprite,0,0,sprite.width,sprite.height*.56,-16,-17,48,34);
  }
  ctx.restore();
}
function frostGround(u) {
  const x=screenX(u), t=G.time+acc;
  const radius=u.l>=2?150:100;
  for (const offset of u.l>=2 ? [-1,0,1] : [0]) {
    if (u.lane+offset<0 || u.lane+offset>6) continue;
    const y=cy(u.lane+offset)+18;
    const width=Math.sqrt(radius*radius-offset*offset*10000)*1.435;
    ctx.save();
    ctx.translate(x,y);
    const g=ctx.createLinearGradient(-width,0,width,0);
    for(const [a,c] of [[0,"#baeaff00"],[.15,"#4ccfff63"],[.5,"#a8faffac"],[.85,"#4ccfff63"],[1,"#baeaff00"]])g.addColorStop(a,c);
    ellipse(0,0,width,14,g);
    for (let i=0;i<18;i++) {
      const dx=width*Math.sin(2.4*i+u.id)*.92;
      const dy=8*Math.cos(i*5), lift=(i*17+t*20)%46;
      line(dx-8,dy,dx+6,dy-3,"#efffffaa",1.6);
      line(dx,dy-2,dx+6,dy+1,"#2c94baaa",1);
      ellipse(dx+6*Math.sin(i+t*3),dy-47+lift,1.7,1.7,"#efffff");
    }
    ctx.restore();
  }
}
function groundVines(v) {
  const root=v.rootedBy;
  const x=screenX(root), end=screenX(v);
  const y=cy(root.lane)+24, dy=cy(v.lane)-cy(root.lane);
  const reach=clamp((G.time+acc-v.gripStart)*4,0,1);
  ctx.save();
  ctx.lineCap="round";
  for (let j=0;j<2;j++) {
    ctx.beginPath();
    for (let i=0;i<=24;i++) {
      const f=i/24*reach;
      ctx.lineTo(x+(end-x)*f,y+dy*f+Math.sin(f*18+j*3)*4-j*3);
    }
    for (const [w,c] of [[6,"#382011"],[3,"#94602a"],[1,"#ffcd6a"]]) {
      ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke();
    }
    for (let i=1;i<reach*8;i++) {
      const f=i/8;
      ellipse(x+(end-x)*f,y+dy*f+Math.sin(f*18+j*3)*4-j*3,4,2,"#5b8b24");
    }
  }
  ctx.restore();
}
function bindRoots(u,w,h) {
  const height=h*(u.gripRank===4 ? .91 : u.gripRank>=1 ? .57 : .36);
  const extent=clamp((G.time+acc-u.gripStart-.15)*4,0,1);
  ctx.lineCap="round";
  for (const d of [-1,1]) {
    const spread=min(w*.4,27);
    ctx.beginPath();
    for (let i=0;i<=32;i++) {
      const f=i/32*extent;
      ctx.lineTo(d*spread*Math.cos(f*7),-height*f);
    }
    for(const [width,col] of [[7,"#321a10"],[4,"#8e5723"],[1.5,"#e6ae57"]]){
      ctx.lineWidth=width;ctx.strokeStyle=col;ctx.stroke();
    }
    for (let i=1;i<=5*extent;i++) {
      ctx.save();ctx.translate(d*spread*Math.cos(1.4*i),-height*i/5);
      ctx.rotate(d*.8);
      ellipse(1,-2,4,7,"#284412");ellipse(1,-3,3,5,"#a0cc41");
      ctx.restore();
    }
  }
}
function plume(x,y,a,size) {
  ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(size,size);
  ctx.beginPath();ctx.moveTo(0,6);ctx.quadraticCurveTo(-9,-1,1,-15);
  ctx.quadraticCurveTo(7,-6,0,6);
  ctx.fillStyle="#00cb91";ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle="#075b45";ctx.stroke();
  line(0,9,1,-13,"#ffdf74",1.7);
  for(let i=0;i<3;i++) line(0,3-i*4,4,-i*4,"#fff7c7",1);
  ctx.restore();
}
function fieldEnchantments(u,w,h,k) {
  const t=G.time+acc;
  ctx.save();
  if (u.root && u.rootedBy) bindRoots(u,w,h);
  if (u.curse) {
    const strength=u.stacks/6;
    ellipse(0,-h*.42,w*.35,h*.43,"rgba(42,6,58,"+(.12+.36*strength)+")");
    for(let i=0;i<2+u.stacks;i++){
      const theta=t*3+i*2.4;
      const dx=Math.sin(theta)*w*.36,dy=-h*((i*.18+t*.48)%1);
      ellipse(dx,dy,3+strength*3,6,"#30143eac");
      ellipse(dx,dy,1.8,2.2,"#ffce56");
    }
    if(u.chains) for(const d of [-1,1])for(let i=-4;i<=4;i++){
      ctx.save();ctx.translate(i*6,-h*.49+d*i*5);
      ctx.rotate(d*.67);
      ring(0,0,5,i%2?2:3,"#411500",4);
      ring(0,0,5,i%2?2:3,"#ffd24c",2);
      ctx.restore();
    }
  }
  if(u.frost || u.ice) {
    const f=u.ice?1:min(.72,(u.frostTime||0)/6);
    if (u.ice) {
      ctx.save();
      ctx.globalAlpha*=.54;
      ellipse(0,-h*.41,w*.42,h*.48,"#65d5ff");
      ctx.restore();
    }
    for(let i=-3;i<=3;i++){
      const x=i*7, top=-(9+f*h*(1-abs(i)*.13));
      ctx.beginPath();ctx.moveTo(x-8,0);ctx.lineTo(x+3,top);ctx.lineTo(x+9,0);
      ctx.fillStyle=u.ice?"#73dcffac":"#8addff72";ctx.fill();
      line(x-8,0,x+3,top,"#caffff",1.6);
      line(x+3,top,x+6,-1,"#257bc2",1);
    }
  }
  if ((k===49 && !stopped(u) && !u.fear && !u.coil) || u.wind>=0) {
    const source=k===49, gold=u.blood && u.sunBlessing;
    const width=source?66:25;
    ring(0,-3,width,6,gold?"#ffda43":"#00ac8a",3);
    ring(0,-4,width-3,5,"#fff8b5",1);
    for(let i=0;i<(source?6:3);i++){
      const a=t*2+u.id+i*2.4;
      plume(width*Math.cos(a),-6-((i*17+t*23)%42),.6*Math.sin(a),source ? .93 : .63);
    }
  }
  if(u.sunBlessing){
    ring(0,-4,35,7,"#ffca19",4);
    for(let j=0;j<7;j++){
      const x=28*Math.sin(j*4+t),y=-((t*58+19*j)%h);
      line(x,y,x,y+8,"#fff484",2);
    }
  }
  if(u.prophecy) {
    for(let i=0;i<5;i++){
      const a=t*3+2.4*i;
      ellipse(Math.cos(a)*25,-h*((t*.6+i*.23)%1),2,3+6*(1-ratio(u)),"#a1f5ff");
    }
  }
  ctx.restore();
}
function sunSeal(scale) {
  ctx.save();ctx.scale(scale,scale);
  for(let i=0;i<8;i++){
    ctx.rotate(Math.PI/4);
    ctx.beginPath();ctx.moveTo(-3,-6);ctx.lineTo(0,-12);ctx.lineTo(3,-6);
    ctx.fillStyle="#ff9323";ctx.fill();
  }
  ellipse(0,0,7,7,"#8d0c15");ring(0,0,7,7,"#ffc73b",1.5);
  ctx.fillStyle="#ffda56";ctx.fillRect(-4,-2,3,2);ctx.fillRect(1,-2,3,2);ctx.fillRect(-2,2,4,1);
  ctx.restore();
}
function spiritFace(scale) {
  ctx.save();ctx.scale(scale,scale);
  ellipse(0,-2,7,6.8,"#cbffff");
  ctx.fillStyle="#bcf7ff";ctx.fillRect(-4,1,8,5);
  for(const d of [-1,1]){
    ellipse(3*d,-2,2,2.4,"#12304c");
    line(1.4*d,4,1.4*d,6,"#12445a",1);
  }
  ctx.restore();
}
function battleFlash(e,x,y,r,v) {
  ctx.save();ctx.translate(x,y);ctx.globalAlpha=min(1,v*1.8);
  if(e.type==="sunLink" || e.type==="soulFlight"){
    const dx=X(e.end)-x, dy=cy(e.endLane)-y, soul=e.type==="soulFlight";
    for(let i=7;i>=0;i--){
      const f=max(0,r-.035*i);
      ellipse(dx*f,dy*f-33*Math.sin(f*Math.PI),7-i*.65,5-i*.5,soul?"#97eaffbb":"#ff7328ce");
    }
    ctx.translate(dx*r,dy*r-33*Math.sin(r*Math.PI));
    if(soul) spiritFace(1.12);else sunSeal(.8);
  } else if(e.type==="phantom"){
    for(let j=0;j<7;j++){
      const a=j*tau/7;
      const px=25*Math.cos(a+4*r),py=22-65*r+12*Math.sin(a);
      ellipse(px,py,3*v,8*v,"#29bef3b0");
      ellipse(px,py,1.6*v,4*v,"#defeff");
    }
  } else if(e.type==="nova" || e.type==="victoryWave"){
    const gold=e.type==="victoryWave",rad=(gold ? 250:e.radius)*1.435;
    const size=rad*Math.sqrt(r);
    const glow=ctx.createRadialGradient(0,0,0,0,0,55);
    glow.addColorStop(0,gold?"#fffeb9":"#fff1b3");
    glow.addColorStop(1,gold?"#ffda2700":"#ed2b0200");
    ellipse(0,0,55,55,glow);
    const height=gold||e.radius>100?size*.48:17*Math.sqrt(r);
    ring(0,0,size,height,gold?"#be8518":"#a02215",5*v);
    ring(0,0,size,height,gold?"#fff59d":"#ffbd36",2.8*v);
    if(!gold) {
      ctx.save();
      ctx.rotate(r*1.2);
      sunSeal(v*(e.early?1.7:2.6));
      ctx.restore();
      for(let j=0;j<9;j++){
        const a=j*tau/9;
        const dx=52*Math.cos(a)*r,dy=44*Math.sin(a)*r;
        line(dx,dy,dx+11*v*Math.cos(a),dy+8*v*Math.sin(a),"#ae2215",5*v);
        line(dx,dy,dx+9*v*Math.cos(a),dy+7*v*Math.sin(a),"#ffc142",2*v);
      }
    }
    for(let i=0;i<17;i++){
      const a=i*2.4;
      const dx=Math.cos(a)*size,dy=Math.sin(a)*height;
      line(dx*.77,dy*.77,dx,dy,gold?"#ffda42":i%2?"#ff701a":"#ffdc42",3*v);
    }
  } else if(e.type==="featherHit"){
    for(let i=0;i<5;i++){
      ctx.rotate(tau/5);
      plume(0,9+19*r,Math.PI,v);
    }
    ring(0,0,6+19*r,6+19*r,"#23ffaa",3*v);
  } else if(e.type==="thaw"){
    for(let i=0;i<12;i++){
      const dx=Math.sin(i*4)*42*r,dy=Math.cos(i*4)*28*r+30*r*r;
      line(dx,dy,dx+4*v,dy-10*v,"#cfffff",4*v);
    }
  }
  ctx.restore();
}
