// Read the separated silhouettes from the sprite sheet, including weapons outside the nominal cell.
function atlas(img, cols = 5, rows = 4) {
  let c = document.createElement("canvas"),
    w = (c.width = img.width),
    h = (c.height = img.height),
    d = c.getContext("2d"),
    n = w * h;
  d.drawImage(img, 0, 0);
  let data = d.getImageData(0, 0, w, h),
    a = data.data,
    alpha = new Uint8Array(n);
  for (let j = 0; j < n; j++) {
    let i = j * 4,
      r = a[i],
      g = a[i + 1],
      b = a[i + 2],
      k = g - max(r, b);
    if (k > 36 && g > 90) {
      a[i + 3] = 0;
      continue;
    }
    if (k > 0) a[i + 1] = max(r, b);
    alpha[j] = 1;
  }
  let queue = new Int32Array(n),
    pieces = [];
  for (let j = 0; j < n; j++) {
    if (!alpha[j]) continue;
    let head = 0,
      tail = 1,
      x1 = w,
      x2 = 0,
      y1 = h,
      y2 = 0;
    queue[0] = j;
    alpha[j] = 0;
    while (head < tail) {
      let k = queue[head++],
        x = k % w,
        y = floor(k / w);
      x1 = min(x1, x);
      x2 = max(x2, x);
      y1 = min(y1, y);
      y2 = max(y2, y);
      for (let z of [k - 1, k + 1, k - w, k + w])
        if (alpha[z]) {
          alpha[z] = 0;
          queue[tail++] = z;
        }
    }
    if (tail < 3000) continue;
    let e = document.createElement("canvas");
    e.width = x2 - x1 + 1;
    e.height = y2 - y1 + 1;
    let g = e.getContext("2d"),
      p = g.createImageData(e.width, e.height);
    for (let i = 0; i < tail; i++) {
      let q = queue[i],
        target = ((q % w) - x1 + (floor(q / w) - y1) * e.width) * 4;
      for (let j = 0; j < 4; j++) p.data[target + j] = a[q * 4 + j];
    }
    g.putImageData(p, 0, 0);
    pieces.push({ e, tail, x: x1 + x2, y: y1 + y2 });
  }
  pieces.sort((a, b) => b.tail - a.tail);
  pieces = pieces.slice(0, rows * cols).sort((a, b) => a.y - b.y);
  return Array.from({ length: rows }, (_, i) =>
    pieces.slice(i * cols, i * cols + cols).sort((a, b) => a.x - b.x),
  )
    .flat()
    .map((p) => p.e);
}
let background, gateMargin = 0;
function red(s) {
  return choices[0] === 1 && choices[1] === 0 ? 1 - s : s;
}
function landscape() {
  // Keep the seven gates outside both flags and the playable track.
  gateMargin = choices.includes(8) ? 48 : 0;
  background = document.createElement("canvas");
  background.width = 1600;
  background.height = 644;
  let c = background.getContext("2d"),
    g = art.ground;
  c.drawImage(g, 0, 252, 1672, 689, 0, 156, 1600, 488);
  // Blend the two horizons once at match start, preserving the aspect ratio.
  const overlap = 28;
  const strip = document.createElement("canvas");
  strip.width = 800 + overlap;
  strip.height = 161;
  for (let s of [0, 1]) {
    const c = strip.getContext("2d");
    c.clearRect(0, 0, strip.width, strip.height);
    let f = choices[s];
    c.save();
    c.translate(s * strip.width, 0);
    if (s) c.scale(-1, 1);
    const zoom = strip.width / 800;
    c.translate(0, 157 * (1 - zoom));
    c.scale(zoom, zoom);
    if (f === 1) {
      c.translate(800, 0);
      c.scale(-1, 1);
    }
    // Crop at the horizon so both axes use the same scale, including mirrored factions.
    if (f === 6 || f === 7 || f===8) {
      c.drawImage(
        f===8 ? art.sumer : f === 7 ? art.india : art.maori,
        0,
        f >= 7 ? 600 : 505,
        1672,
        328,
        0,
        0,
        800,
        157,
      );
      const face = document.createElement("canvas");
      face.width = 246;
      face.height = 157;
      const d = face.getContext("2d");
      d.drawImage(
        f===8 ? art.sumer : f === 7 ? art.india : art.maori,
        0,
        0,
        810,
        517,
        0,
        0,
        246,
        157,
      );
      d.globalCompositeOperation = "destination-in";
      for (const [x, y] of [
        [246, 0],
        [0, 157],
      ]) {
        const mask = d.createLinearGradient(0, 0, x, y);
        mask.addColorStop(0.68, "black");
        mask.addColorStop(1, "transparent");
        d.fillStyle = mask;
        d.fillRect(0, 0, 246, 157);
      }
      c.drawImage(face, 0, 0);
    } else if (f >= 2) {
      let h = art.gods.height / 4;
      c.drawImage(
        art.gods,
        0,
        (f - 2) * h + 3,
        art.gods.width,
        h - 6,
        0,
        0,
        800,
        157,
      );
    } else c.drawImage(g, f * 836, 5, 836, 164, 0, 0, 800, 157);
    c.drawImage(g, f === 1 ? 836 : 0, 243, 836, 14, 0, 151, 800, 10);
    c.restore();
    if (s) {
      const gradient = c.createLinearGradient(0, 0, overlap * 2, 0);
      gradient.addColorStop(0, "transparent");
      gradient.addColorStop(1, "black");
      c.save();
      c.globalCompositeOperation = "destination-in";
      c.fillStyle = gradient;
      c.fillRect(0, 0, strip.width, strip.height);
      c.restore();
    }
    background.getContext("2d").drawImage(strip, s * (800 - overlap), 0);
  }
  for (let i = 0; i < 7; i++)
    for (let s of [0, 1]) {
      let y = cy(i),
        x = gateMargin ? (s ? 1541 : 112) : (s ? 1570 : 72);
      c.save();
      c.translate(x, y);
      if (s) c.scale(-1, 1);
      c.fillStyle = "#49280c";
      c.fillRect(-2, -29, 4, 57);
      c.fillStyle = "#ffe28c";
      c.fillRect(-1, -29, 1, 57);
      c.fillStyle = red(s) ? "#ad2124" : "#124b9d";
      c.beginPath();
      c.moveTo(1, -25);
      c.lineTo(25, -23);
      c.lineTo(25, 8);
      c.lineTo(14, 3);
      c.lineTo(1, 6);
      c.closePath();
      c.fill();
      c.strokeStyle = "#ffda7b";
      c.stroke();
      c.translate(13, -10);
      c.scale(s ? -0.22 : 0.22, 0.22);
      c.translate(-50, -50);
      c.fillStyle = "#fff0b6";
      c.fill(pennant(choices[s]), "evenodd");
      c.restore();
    }
}
const X = (x) => 111 + gateMargin + x * (1.435 - gateMargin / 500),
  cy = (i) => 187 + i * 69.7;
function line(x, y, b, d, color, w = 1) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(b, d);
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.stroke();
}
function ellipse(x, y, w, h, col) {
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
}
function textAt(txt, x, y, sz = 21, col = "#ffecad") {
  ctx.font = "bold " + sz + "px Georgia";
  ctx.textAlign = "center";
  ctx.strokeStyle = "#341e0d";
  ctx.lineWidth = 3;
  ctx.strokeText(txt, x, y);
  ctx.fillStyle = col;
  ctx.fillText(txt, x, y);
}
// Render between the two most recent simulation states at the display's refresh rate.
function screenX(u) {
  return X(u.prevX == null ? u.x : u.prevX + ((u.x - u.prevX) * acc) / step);
}
function lotus(x, y, r, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.38);
  ctx.rotate(a);
  ring(0, 0, r, r, "#783ede99", 6);
  ring(0, 0, r, r, "#ffe8a8", 2);
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ring(0, r * 0.46, r * 0.19, r * 0.53, "#f8d0ff", 2);
    star(0, r, 4, "#ffe5a0");
  }
  ctx.restore();
}
const pennants = [];
function pennant(f) {
  if (!pennants[f]) {
    const shape = new Path2D();
    crestParts(f, (path, angle) => {
      shape.addPath(new Path2D(path), new DOMMatrix().translate(50,50).rotate(angle).translate(-50,-50));
    });
    pennants[f] = shape;
  }
  return pennants[f];
}

function drawTrishula(u, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ellipse(0, 0, 28, 5, "#37203ea3");
  lotus(0, -4, 33, G.time);
  ctx.shadowColor = "#b572ff";
  ctx.shadowBlur = 8;
  for (let [color, w] of [
    ["#492260", 7],
    ["#efa446", 4],
    ["#fff5bd", 1.6],
  ]) {
    line(0, -2, 0, -83, color, w);
    for (let d of [-1, 1]) {
      line(0, -45, d * 14, -56, color, w);
      line(d * 14, -56, d * 16, -73, color, w);
      line(d * 16, -73, d * 11, -66, color, w);
      line(0, -83, d * 5, -69, color, w);
    }
  }
  star(0, -46, 11, "#ffdb8b");
  star(0, -46, 7, "#ae58ff");
  ctx.restore();
  u.barY = y - 95;
  u.barX = x;
}
function skyStone(u) {
  const a = u.stoneShot,
    t = clamp(1 - (a.left - (frozen(G, u.s) ? 0 : acc)) / 0.45, 0, 1);
  ctx.save();
  ctx.translate(
    X(a.x) * (1 - t) + screenX(a.q) * t,
    cy(a.lane) * (1 - t) +
      cy(a.q.lane) * t -
      35 * (1 - t) -
      64 * Math.sin(t * Math.PI),
  );
  ctx.rotate(t * dir(u.s) * 4);
  if (u.l === 4) ctx.scale(1.65, 1.65);
  ctx.shadowColor = "#ffb327";
  ctx.shadowBlur = 9;
  ctx.beginPath();
  ctx.moveTo(-12, 0);
  for (let pt of [
    [-7, -10],
    [5, -12],
    [12, -3],
    [9, 9],
    [-4, 12],
  ])
    ctx.lineTo(...pt);
  ctx.closePath();
  ctx.fillStyle = "#633c3a";
  ctx.fill();
  ctx.strokeStyle = "#ffce73";
  ctx.lineWidth = 2;
  ctx.stroke();
  line(-7, -6, 2, -8, "#df9758", 4);
  line(2, -8, 7, -2, "#bc7455", 4);
  ctx.restore();
}
function unit(u, fall = 0) {
  let x = screenX(u),
    y = cy(u.lane) + 28 + (u.depth || 0),
    t = u.t,
    f = u.f,
    distance =
      (u.prevDistance || 0) +
      (((u.distance || 0) - (u.prevDistance || 0)) * acc) / step,
    phase =
      (distance * Math.PI) / (t === 4 ? 13 : t === 3 ? 10 : 8.7) + u.id * 1.61,
    swing = max(0, (u.swing || 0) - (frozen(G, u.s) ? 0 : acc));
  // Keep sprite height independent of neighbours, weapon width and combat pose.
  let size =
    [64, 66, 62, 58, 72, 69, 80, 76, 80, 84, 96][t] *
    (u.kind === "child" ? 0.68 : u.kind === "bone" ? 0.74 : 1);
  if (isWall(u)) {
    if (!fall) drawTrishula(u, x, y);
    return;
  }
  if (f === 7 && t === 9) size = 102;
  if (f === 7 && t === 6) size = 76;
  const still = frozen(G, u.s),
    dt = still ? 0 : acc;
  if (u.lift || u.carrier?.lift) {
    const a = u.lift || u.carrier.lift,
      r = clamp(
        1 - (a.left - (frozen(G, u.lift ? u.s : u.carrier.s) ? 0 : acc)) / 0.8,
        0,
        1,
      );
    const arc = Math.sin(Math.PI * min(1, r / 0.8));
    if (u.lift) {
      const w = min(1, r * 6, (1 - r) * 4);
      x += (screenX(a.q) - x) * w;
      y -= arc * 86;
    } else y -= arc * 43;
  }
  const running = u.walk && !u.stun && !fall,
    ranged = u.r >= 120,
    beat = 1 - swing / 0.32,
    impact = swing ? Math.sin(Math.PI * Math.sqrt(beat)) ** 2 : 0,
    stride = running ? Math.sin(phase) : 0,
    attack = swing > 0.07 && !u.stun,
    frame = attack ? 1 : running && Math.cos(phase) < 0 ? 2 : 0,
    code = u.artCode ?? (u.kind === "bone" ? 16 : f===8&&t===8&&u.urn?.length===3?93:10*f+t);
  const ancestralBear = u.kind === "bearSpirit";
  let k = ancestralBear ? 56 : keyOf(u),
    img = sprites[frame][code] || sprites[0][code];
  if(!fall && (k===86||k===90))y-=5+3*Math.sin(4*G.time);
  if (k === 78 && !fall) {
    ellipse(x, y, 24, 4, "#34152d44");
    y -= 8 + 3 * Math.sin(distance * 0.25);
    if (u.lift) img = sprites[1][78];
  }
  const form = u.wolf ? (u.bear ? 2 : 1) : 0;
  if (k === 56) {
    const cycle = distance / (form === 1 ? 34 : 28) + u.id * 0.37;
    let pose = attack
      ? beat < 0.22
        ? 4
        : 5
      : running
        ? floor(cycle * 4) % 4
        : 0;
    img = beastFrames[form * 6 + pose];
    size *= form === 1 ? 0.76 : form === 2 ? 1.05 : 0.9;
  }

  if (u.kind === "bone" || u.kind === "ghost")
    img = figures[u.kind === "bone" ? 8 : 9];

  if (k === 37 && u.l === 4) img = figures[10];
  if (k === 38 && u.m + u.p >= 65) img = figures[11];
  if (u.jumpAnim && u.prey) {
    let f = clamp((u.jumpAnim - acc) / leapTime, 0, 1);
    x = x * f + X(leapX(u, u.prey)) * (1 - f);
    y += (cy(u.toLane) - cy(u.lane)) * (1 - f) - 55 * Math.sin(f * Math.PI);
    img = figures[1];
    for (let j = 0; j < 6; j++)
      star(x - dir(u.s) * j * 9, y - 30 + j * 3, 6 - j, "#ffcf58");
  }
  let pitch = 0;
  if (k === 67 && !fall) {
    const airborne = u.flightUntil > G.time;
    const t = airborne
      ? clamp(1 - (u.flightUntil - G.time - dt) / diveSeconds, 0, 1)
      : 0;
    const climb = Math.sin((min(1, t / 0.38) * Math.PI) / 2);
    const dive = clamp((t - 0.72) / 0.28, 0, 1);
    const rise = climb * (1 - dive * dive);
    const retreat = min(88, u.s ? 1580 - x : x - 70);
    ellipse(x, y, 26 - rise * 11, 4, "#1b102448");
    x -= dir(u.s) * max(0, retreat) * rise;
    y -= 7 + min(145, y - 151) * rise + 3 * Math.sin(8 * (G.time + dt));
    pitch =
      rise * (dive > 0 ? 0.58 * Math.sin(Math.PI * dive) : -0.18 * (1 - climb));
    if (dive > 0) {
      for (let i = -1; i <= 1; i++)
        line(
          x - dir(u.s) * (15 + i * 9),
          y - 42 + i * 6,
          x - dir(u.s) * (15 + i * 9 + 38 * dive),
          y - 42 + i * 6 - 52 * dive,
          "#c8fcff91",
          2,
        );
      img = sprites[1][67];
    } else if (!attack || airborne)
      img = sprites[[0, 2, 1, 2][floor((G.time + dt) * 8) % 4]][67];
  }
  if ([27, 37, 39, 47, 49, 57, 68].includes(k))
    y -= 4 + 4 * Math.sin(G.time * 5 + u.id);
  if (u.dive && !fall) {
    ellipse(x, y - 4, 38, 9, "#158bafb0");
    for (let i = 0; i < 4; i++)
      ring(
        x - dir(u.s) * i * 11,
        y - 4,
        10 + 6 * Math.sin(G.time * 10 + i),
        4,
        "#b9ffff",
        1.5,
      );
    u.barY = y - 29;
    u.barX = x;
    return;
  }
  const fit =
    k === 56
      ? size / beastFrames[form * 6].height
      : k === 67
        ? 82 / max(img.height, img.width)
        : k === 66
          ? 102 / img.width
          : size / img.height;
  const h = img.height * fit,
    w = img.width * fit;
  const lift =
      k === 56
        ? running
          ? 1.3 * (1 + Math.sin(distance * 0.38))
          : 0
        : running
          ? Math.abs(stride) * (t === 4 ? 4.2 : 2.7)
          : 0,
    recoil = u.flash && !u.stun ? min(1, max(0, u.flash - acc) * 10) : 0;
  if (k !== 67 && k !== 78 && !u.carrier)
    ellipse(x, y, size * 0.4 - lift, 5 - lift * 0.35, "#35190e52");
  if (running) {
    let dust = (phase / Math.PI) % 1;
    for (let i = 0; i < 3; i++)
      ellipse(
        x -
          dir(u.s) *
            (u.retreating || u.fear ? -1 : 1) *
            (9 + dust * (16 + i * 8)),
        y - 1 - dust * (i + 1) * 3,
        2 + dust * 3,
        1 + dust * 1.6,
        "rgba(252,218,164," + 0.55 * (1 - dust) + ")",
      );
  }
  ctx.save();
  const slip = u.dodge && !fall ? Math.sin(Math.PI * clamp((u.dodge-dt)/0.42,0,1)) : 0;
  ctx.translate(x, y - lift);
  if(u.kind==="urGhost"){ctx.globalAlpha*=.63;ctx.filter="grayscale(1) sepia(1) hue-rotate(125deg) brightness(1.4)";}
  const facing=swing && u.aim!=null && abs(u.aim-u.x)>1 ? Math.sign(u.aim-u.x):dir(u.s)*(u.kind==="urWatch"?-1:1);
  ctx.scale(facing * (u.fear || u.retreating ? -1 : 1), 1);
  if (slip) {
    ctx.save();
    ctx.globalAlpha=0.34*slip;
    ctx.drawImage(img,-w/2,-h,w,h);
    for(let j=0;j<3;j++)
      line(25-j*4,-h*0.4-j*8,25-j*4-40*slip,-h*0.4-j*8-4,"#9fffff",2);
    ctx.restore();
    ctx.translate(-24*slip,-6*slip);
    ctx.rotate(-0.22*slip);
  }
  const style = ranged ? null : weaponStyle(u,k);
  const reach = ranged ? -3 : min(style==="spear"||style==="ride"?15:10, abs((u.aim ?? u.x) - u.x) * 0.38);
  ctx.translate(impact * reach - recoil * 4, 0);
  ctx.rotate(
    pitch +
      stride * (k === 56 ? 0 : 0.025) +
      impact * (ranged ? -0.038 : style==="heavy"?0.115:style==="spear"?0.012:0.06) -
      recoil * 0.045,
  );

  if (fall) {
    ctx.globalAlpha = fall;
    ctx.rotate((fall - 1) * 1.4);
  }
  if (!fall && u.guardFlash) shieldFlash(1 - u.guardFlash / 0.4);
  if (!fall && u.shield && !u.iron) {
    const power = clamp(u.shield / u.shieldMax, 0, 1);
    const radius = min(w * 0.52, h * 0.64);
    ctx.save();
    ctx.translate(0, -h * 0.48);
    const glow = ctx.createRadialGradient(0, 0, radius * 0.45, 0, 0, radius);
    glow.addColorStop(0, "#7cf2ff03");
    glow.addColorStop(1, "#52dfff40");
    ellipse(0, 0, radius, h * 0.55, glow);
    ctx.globalAlpha = 0.5 + 0.5 * power;
    ring(0, 0, radius, h * 0.55, "#79dfff", 1.5);
    ctx.beginPath();
    ctx.ellipse(0, 0, radius - 2, h * 0.55 - 2, 0, -1.15, -0.18);
    ctx.strokeStyle = "#eeffff";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  if (ancestralBear) {
    ring(0, -5, 33, 6, "#7af5ac", 1.6);
    ctx.globalAlpha *= 0.68;
    ctx.shadowColor = "#31ff91";
    ctx.shadowBlur = 13;
  }
  if (u.spirit) {
    ctx.globalAlpha = 0.62;
    ctx.shadowColor = "#55fffa";
    ctx.shadowBlur = 15;
  }
  if (u.kind === "ghost" || u.kind === "shade") ctx.globalAlpha *= 0.62;
  if (u.kind === "shade") {
    ctx.shadowColor = "#47ddff";
    ctx.shadowBlur = 9;
  }
  let filter =
    u.stun || u.stone
      ? "grayscale(1)"
      : u.flash > 0
        ? "brightness(1.8)"
        : u.kind === "bone"
          ? "grayscale(1) brightness(1.35)"
          : "";
  if (u.kind === "shade" && !filter)
    filter = "grayscale(1) sepia(1) saturate(4) hue-rotate(158deg) brightness(1.24)";
  if (ancestralBear && !filter)
    filter = "sepia(1) saturate(3) hue-rotate(88deg) brightness(1.35)";
  if (still && !fall) filter = "grayscale(1) brightness(1.25)";
  if (filter) {
    if (!img[filter]) {
      let c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      let g = c.getContext("2d");
      g.filter = filter;
      g.drawImage(img, 0, 0);
      img[filter] = c;
    }
    img = img[filter];
  }
  if (k === 9 && u.heads) {
    ctx.save();
    if (filter) ctx.filter = filter;
    ctx.scale(size / 90, size / 90);
    hydra(u);
    ctx.restore();
  } else ctx.drawImage(img, -w / 2, -h, w, h);
  if (!fall && u.echoUntil > G.time && !inStorm(G.ps[u.s], u.lane, G.time)) {
    ring(0, -6, 30, 7, "#78fafa", 1.8);
    star(22, -h, 5, "#ccffff");
  }
  if (!fall) unitMagic(u, w, h, k);
  if(!fall&&f===8)urUnitArt(u,h,k);
  if (attack && !ranged && !fall) weaponTrail(style,w,h,beat,impact,u.s);
  if (attack && ranged && t >= 6) {
    ellipse(w * 0.35, -h * 0.52, 6 * impact, 6 * impact, "#fff5bc");
  }
  ctx.restore();
  if (fall) return;
  u.barY = y - size - 9;
  u.barX = x;
}
function thirdEye(x, y, remaining, pulse) {
  ctx.save();
  ctx.translate(x, y);
  const size = 1 + 0.32 * pulse;
  ctx.scale(size, size);
  ctx.shadowColor = "#8c24ff";
  ctx.shadowBlur = 8;
  ctx.fillStyle = "#290c49";
  ctx.strokeStyle = "#f3ceff";
  ctx.lineWidth = 1.45;
  ctx.beginPath();
  ctx.moveTo(-12, 0);
  ctx.quadraticCurveTo(0, -13, 12, 0);
  ctx.quadraticCurveTo(0, 13, -12, 0);
  ctx.fill();
  ctx.stroke();
  ellipse(0, 0, 4.7, 4.7, "#b659ff");
  ellipse(0, 0, 1.6, 4, "#fffaff");
  if (remaining > 0) {
    ctx.strokeStyle = "#ffe19d";
    ctx.beginPath();
    ctx.arc(0, 0, 9, -tau / 4, tau * (remaining - 0.25));
    ctx.stroke();
  }
  ctx.restore();
}
function health(u) {
  let yy = u.barY,
    x = u.barX;
  if (!Number.isFinite(yy + x)) return;
  const mark = max(0, (u.judgmentUntil || 0) - G.time - acc);
  const pulse = max(0, (u.eyeUntil || 0) - G.time - acc);
  if (mark || pulse) thirdEye(x, yy - 14, mark / 5, pulse / 0.8);
  ctx.fillStyle = "#0a0e20";
  ctx.fillRect(x - 19, yy, 38, 6);
  ctx.fillStyle = red(u.s) ? "#ff4938" : "#26c6ff";
  ctx.fillRect(x - 18, yy + 1, 36 * clamp(u.hp / u.h, 0, 1), 4);
  if (u.waiting) {
    ctx.fillStyle = "#0b1a36";
    ctx.fillRect(x - 7, yy + 7, 14, 12);
    ctx.fillStyle = "#ffdf90";
    for (const dx of [-4, 1]) ctx.fillRect(x + dx, yy + 9, 3, 8);
  }
  if (u.spirit) {
    ctx.fillStyle = "#52ffed";
    ctx.fillRect(x - 18, yy + 1, (36 * u.doom) / (u.l === 4 ? 8 : 3), 4);
  }
  if (u.shield > 0) {
    ctx.fillStyle = "#ffe574";
    ctx.fillRect(x - 18, yy - 2, 36 * min(1, u.shield / u.shieldMax), 3);
  }
  if (u.l > 0 && u.kind !== "bearSpirit")
    textAt(u.l === 4 ? "★" : roman[u.l], x - 27 * dir(u.s), yy + 6, 13);
  drawMarks(u, x, yy);
}
let figures, beastFrames, spellIcons;
const tau = Math.PI * 2;
function ring(x, y, w, h, col, thick = 2) {
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, 0, 0, tau);
  ctx.strokeStyle = col;
  ctx.lineWidth = thick;
  ctx.stroke();
}
function star(x, y, r, col) {
  ctx.fillStyle = col;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    let a = (i * tau) / 8,
      R = i % 2 ? r * 0.24 : r;
    ctx.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R);
  }
  ctx.closePath();
  ctx.fill();
}
function glyph(x, y, rad, col, t = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t);
  ring(0, 0, rad, rad, col, 2);
  ring(0, 0, rad * 0.79, rad * 0.79, col, 1);
  for (let i = 0; i < 12; i++) {
    ctx.rotate(tau / 12);
    line(0, rad * 0.81, 0, rad * 0.98, col, 2);
    if (i % 2 === 0) {
      line(0, rad * 0.76, rad * 0.22, rad * 0.32, col, 1.6);
      star(0, rad, 4, col);
    }
  }
  ctx.restore();
}
function bird(x, y, scale = 1, side = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(side, 1);
  ctx.drawImage(
    figures[Math.sin(G.time * 12) > 0 ? 3 : 7],
    -26 * scale,
    -24 * scale,
    52 * scale,
    46 * scale,
  );
  ellipse(16 * scale, -4, 2, 1.5, "#9affff");
  ctx.restore();
}
// Cut the open jaws and coiled base from the same artwork as the unit card.
// Coordinates are relative to the trimmed 270 x 250 portrait.
function hydraParts(img) {
  function part(x, y, w, h, contour) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    g.translate(-x, -y);
    g.clip(new Path2D(contour));
    g.drawImage(img, 0, 0, 270, 250);
    return c;
  }
  return {
    head: part(110,0,102,63,"M110 0 H211 V61 H155 L145 44 L121 50 L123 36 L110 33Z"),
    coil: part(0,151,252,99,"M0 151 H81 L104 183 L86 201 L125 221 L167 210 L200 198 H252 V250 H0Z"),
  };
}
let hydraArt;
function hydraNeck(x, y, base, size, stretch) {
  const width = size * 0.43, root = -14;
  const curve = new Path2D();
  const c1 = base + 16, c2 = x - 26 * stretch;
  const y1 = root + (y - root) * 0.42, y2 = y + 4 - min(34, max(0, x - base - 40)*.5);
  curve.moveTo(base,root);
  curve.bezierCurveTo(c1,y1,c2,y2,x,y);
  ctx.lineCap = "round";
  function stripe(dx, dy, w, color) {
    ctx.save();
    ctx.translate(dx,dy);
    ctx.lineWidth = w;
    ctx.strokeStyle = color;
    ctx.stroke(curve);
    ctx.restore();
  }
  stripe(0,0,width+2.7,"#100e23");
  stripe(0,0,width,"#212446");
  stripe(-width*.16,-1,width*.43,"#515b98");
  stripe(width*.24,1,width*.35,"#e6a544");
  stripe(width*.24,1,width*.18,"#ffea91");
  // Short scale seams follow the bend instead of sliding along a straight tube.
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = "#120f36ac";
  ctx.beginPath();
  const count = min(24, Math.ceil(Math.hypot(x-base,y-root)/5));
  for (let i=1;i<count;i++) {
    const t=i/count, a=1-t;
    const px=a**3*base+3*a*a*t*c1+3*a*t*t*c2+t**3*x;
    const py=a**3*root+3*a*a*t*y1+3*a*t*t*y2+t**3*y;
    ctx.moveTo(px-width*.43,py-1);
    ctx.lineTo(px-width*.16,py+1);
    ctx.lineTo(px,py-1);
    ctx.lineTo(px+width*.42,py+1);
  }
  ctx.stroke();
}
function hydra(u) {
  hydraArt ||= hydraParts(sprites[0][9]);
  const time = G.time + acc;
  const age = time - (u.bite ?? -10);
  const raging = u.l >= 3 && u.hp < u.h * 0.5;
  const sway = time * (raging ? 5 : 3) + u.id;
  // Stable neck origins keep the existing heads in place as new ones grow.
  const poses = [[-9,-63],[17,-42],[-34,-42],[19,-71],[-37,-67],
                 [43,-53],[-12,-28],[40,-27]];
  ctx.save();
  const heads = [];
  for (let i=u.heads-1;i>=0;i--) {
    const stretch = i >= (u.oldHeads || 99) ? clamp((time-u.grew)*2.6,0,1) : 1;
    if (stretch < .02) continue;
    const base = poses[i][0]*.42;
    const size = (i < 2 ? 35 : 28) * Math.sqrt(stretch);
    let x = base+(poses[i][0]-base+3*Math.sin(sway+i*2))*stretch;
    let y = -15+(poses[i][1]+15+2.4*Math.cos(sway+i))*stretch;
    const aim = u.biteTargets?.[i];
    const phase = (age-i*.033)/.4;
    let angle = .05*Math.sin(sway+i);
    if (aim && phase>=0 && phase<1) {
      const target = G.units.find(v=>v.id===aim.id);
      const tx = ((target ? screenX(target) : X(aim.x))-screenX(u))*dir(u.s)*90/84;
      const ty = (cy(aim.lane)-cy(u.lane)-28+(i%3-1)*9)*90/84;
      const snap = phase < .19 ? -.08*Math.sin(phase/.19*Math.PI) :
        phase < .48 ? (phase-.19)/.29 : .5+.5*Math.cos((phase-.48)/.52*Math.PI);
      angle += clamp(Math.atan2(ty-y,max(10,tx-x)),-.85,.85)*max(0,snap);
      x += (tx-size*.64-x)*snap;
      y += (ty-size*.38*Math.sin(angle)-y)*snap;
    }
    hydraNeck(x,y,base,size,stretch);
    heads.push({x,y,angle,size});
  }
  for (const {x,y,angle,size} of heads) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.drawImage(hydraArt.head,-size*.29,-size*.41,size,size*.62);
    if (raging) {
      ctx.fillStyle = "#ff401c";
      ctx.fillRect(size*.32,-size*.29,2.6,1.9);
    }
    ctx.restore();
  }
  ctx.drawImage(hydraArt.coil,-44,-29,84,31);
  ctx.restore();
}
function unitMagic(u, w, h, k) {
  const t = G.time + acc;
  if (u.iron) {
    const color = "#fffbe0";
    ring(0, -h * 0.49, w * 0.56, h * 0.59, color, 2.5);
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.49, w * 0.51, h * 0.55, 0, t, t + 1.7);
    ctx.strokeStyle = "#fffadc";
    ctx.stroke();
    star(
      Math.cos(t) * w * 0.56,
      -h * 0.49 + Math.sin(t) * h * 0.59,
      7,
      "white",
    );
  }
  fieldEnchantments(u,w,h,k);
  if (
    (u.f === 2 && ratio(u) < 0.5) ||
    u.fire ||
    u.fury ||
    u.blood ||
    u.bleed ||
    u.venom ||
    u.doom ||
    u.rage ||
    u.offering ||
    u.shout ||
    u.sun ||
    u.poison ||
    u.haste ||
    u.wolfRush ||
    u.burst ||
    u.execs ||
    u.souls
  ) {
    let col =
      u.venom || u.poison
        ? "#aaff35"
        : u.execs
          ? "#c38aff"
          : u.souls
            ? "#44fff1"
            : u.haste
              ? "#5fffff"
              : u.sun || u.shout || u.rage
                ? "#ffdf69"
                : "#ff4921";
    ctx.save();
    ctx.shadowBlur = 6;
    ctx.shadowColor = col;
    for (let j = 0; j < (u.doom ? 18 : 7); j++) {
      let f = (t * 1.2 + j * 0.27) % 1;
      if (u.blood)
        star(
          -w * (0.18 + 0.23 * f) + Math.sin(5 * j + t) * 7,
          -h * (0.15 + 0.65 * f),
          4 * (1 - f),
          j % 2 ? "#ffcb54" : "#ff421c",
        );
      else
        star(Math.cos(2 * j + t) * w * 0.42, -f * h * 0.85, 6 * (1 - f), col);
    }
    ctx.restore();
  }
  if (k === 38 && u.m + u.p > 30)
    for (let i = 0; i < min(8, ceil((u.m + u.p - 30) / 10)); i++)
      star(-12 + (i % 4) * 7, -h * 0.55 + floor(i / 4) * 10, 4, "#ffeb83");
  if (u.blind || u.birds || u.fear || u.stone || u.doom)
    textAt(
      u.fear ? "↶" : u.birds ? "✦" : u.blind ? "☀" : u.doom ? "✹" : "◆",
      0,
      -h * 0.86,
      20,
      "#fff3a2",
    );
}
// Painted wisps are cached once. All movement follows match time, including pauses.
const windArt = [];
function windBrush(side) {
  if (windArt[side]) return windArt[side];
  const silk = side ? "#ff865e" : "#45eadf",
    deep = side ? "#a83216" : "#006589",
    light = side ? "#fff1bc" : "#edffff";
  function brush(w, h, paint) {
    const c = document.createElement("canvas");
    c.width = w * 2;
    c.height = h * 2;
    const g = c.getContext("2d");
    g.scale(2, 2);
    paint(g, w, h);
    return c;
  }
  const mist = brush(300, 64, (g, w, h) => {
    g.translate(150, 32);
    g.scale(4.65, 1);
    const col = g.createRadialGradient(0, 0, 0, 0, 0, 32);
    col.addColorStop(0, deep + "86");
    col.addColorStop(0.55, deep + "45");
    col.addColorStop(1, deep + "00");
    g.fillStyle = col;
    g.fillRect(-32, -32, 64, 64);
  });
  const dust = brush(150, 42, (g) => {
    for (let i = 0; i < 20; i++) {
      const x = 20 + i * 5.6,
        y = 23 + Math.sin(3 * i) * 5,
        r = 7 + 9 * Math.sin(i * 0.165);
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, i % 3 ? "#ffedbd66" : "#a357264d");
      grad.addColorStop(1, "#ffdaa000");
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  });
  const curl = brush(300, 70, (g) => {
    const grad = g.createLinearGradient(0, 0, 287, 0);
    for (const [f, c] of [
      [0, deep + "00"],
      [0.32, deep + "aa"],
      [0.66, silk],
      [0.9, light],
      [1, silk],
    ])
      grad.addColorStop(f, c);
    for (const shape of [
      "M4 42 C96 6 183 73 247 47 C287 31 264 2 242 16 C226 26 241 42 251 28 C246 37 236 29 242 23 C252 12 275 31 244 43 C177 65 100 4 4 42",
      "M46 51 C112 15 172 80 256 50 C198 81 105 22 46 51",
      "M119 27 Q199 52 230 38 Q207 55 119 27",
      "M179 59 Q261 77 281 33 Q274 72 179 59",
    ]) {
      const path = new Path2D(shape);
      g.shadowColor = deep;
      g.shadowBlur = 6;
      g.fillStyle = grad;
      g.fill(path);
      g.shadowBlur = 0;
      g.strokeStyle = grad;
      g.lineWidth = 0.75;
      g.stroke(path);
    }
  });
  const rush = brush(300, 70, (g) => {
    const grad = g.createLinearGradient(12, 0, 282, 0);
    grad.addColorStop(0, deep + "00");
    grad.addColorStop(0.45, silk);
    grad.addColorStop(0.75, light);
    grad.addColorStop(1, silk + "00");
    g.fillStyle = grad;
    for (const d of [
      "M8 52 C135 37 170 4 297 24 C196 14 135 43 8 52",
      "M60 37 Q199 1 231 16 Q185 8 60 37",
      "M85 50 C163 45 238 6 291 38 C227 16 190 44 85 50",
    ]) {
      g.fill(new Path2D(d));
    }
  });
  return (windArt[side] = { mist, dust, curl, rush, silk, deep, light });
}
function windLane(s, i, t, sky, shared) {
  const { mist, dust, curl, rush, light } = windBrush(s);
  const phase = t + i * 2.37 + s * 1.93,
    y = cy(i),
    strength = sky ? 1.28 : 1;
  ctx.save();
  ctx.translate(s ? 1544 : 98, y);
  ctx.scale(dir(s), 1);
  ctx.globalAlpha = shared ? 0.57 : 1;
  const alpha = ctx.globalAlpha;
  stormCurrent(phase,s,sky);
  // Stagger the currents so neighbouring lanes never look like a tiled texture.
  for (let j = 0; j < 6; j++) {
    const u =
        (phase * strength * (0.145 + 0.019 * (j % 3)) +
          j / 6 +
          0.027 * Math.sin(j * 4 + i)) %
        1,
      x = u * 1690 - 120;
    const bend = Math.sin(phase * 2 + j * 5);
    const spiral = j === 0 || j === 3;
    const size = (spiral ? 0.64 : 1.03) + 0.21 * Math.cos(j * 7.2 + i * 3);
    ctx.globalAlpha =
      alpha * clamp(min((x - 119) / 155, (1340 - x) / 155), 0, 1);
    ctx.drawImage(mist, x - 173, -25 + bend * 6, 346, 51);
    ctx.drawImage(dust, x - 90, 2 + 5 * bend, 164, 30);
    ctx.save();
    ctx.translate(x, bend * 9);
    ctx.scale(size, (j % 3 === 1 ? -1 : 1) * (0.61 + 0.08 * bend));
    ctx.globalAlpha *= spiral ? 0.88 : 0.8;
    ctx.drawImage(spiral ? curl : rush, -150, -35, 300, 70);
    ctx.restore();
  }
  for (let j = 0; j < 31; j++) {
    const u = (phase * strength * (0.22 + 0.035 * (j % 6)) + j * 0.618) % 1;
    const x = 14 + u * 1418,
      a = j * 11 + phase * 4;
    const yy = 18 * Math.sin(a * 0.47) + 6 * Math.cos(a);
    ctx.globalAlpha = alpha * min(1, u * 14, (1 - u) * 14);
    if (j % 4 === 0) {
      ctx.save();
      ctx.translate(x, yy);
      ctx.rotate(a);
      ellipse(0, 0, 5, 2, j % 8 ? "#776127" : "#547036");
      line(-4, 0, 4, 0, "#eed478", 1);
      ctx.restore();
    } else {
      const len = 12 + (j % 5) * 8;
      ctx.beginPath();
      ctx.moveTo(x - len, yy + Math.cos(a) * 6);
      ctx.quadraticCurveTo(x - 8, yy + 3, x, yy);
      ctx.strokeStyle = light + "b0";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ellipse(x, yy, 2, 1, light);
    }
  }
  if (sky) {
    ctx.globalAlpha = alpha * 0.65;
    ctx.beginPath();
    for (let j = 0; j < 65; j++) {
      const x = 12 + ((j * 137 + phase * 835) % 1400),
        yy = -28 + ((j * 17 + phase * 395) % 55);
      ctx.moveTo(x, yy);
      ctx.lineTo(x + 16, yy + 8);
    }
    ctx.strokeStyle = light;
    ctx.lineWidth = 1.25;
    ctx.stroke();
  }
  ctx.restore();
}

function weather() {
  const t = G.time + acc;
  ctx.save();
  for (let s = 0; s < 2; s++) {
    const p = G.ps[s];
    if (p.f !== 6) continue;
    const sky = p.skyUntil > G.time,
      first = stormLane(p, G.time),
      next = stormLane(p, G.time + 15);
    const color = windBrush(s).silk;
    for (let i = 0; i < 7; i++)
      if (inStorm(p, i, G.time))
        windLane(s, i, t, sky, inStorm(G.ps[1 - s], i, G.time));
    ctx.save();
    ctx.translate(0, -20);
    ctx.lineWidth = 1.5;
    const x = s ? 1210 : 390;
    ctx.fillStyle = "#061627db";
    ctx.beginPath();
    ctx.roundRect(x - 127, 109, 254, 34, 9);
    ctx.fill();
    ctx.strokeStyle = "#d6aa61";
    ctx.stroke();
    textAt(
      sky
        ? "Orkan · " + ceil(p.skyUntil - G.time) + " s"
        : "Sturm " +
            (first + 1) +
            "/" +
            (first + 2) +
            "  →  " +
            (next + 1) +
            "/" +
            (next + 2) +
            "  ·  " +
            ceil(15 - (G.time % 15)) +
            " s",
      x,
      132,
      18,
      color,
    );
    ctx.restore();
    if (sky) {
      const eye = s ? 1464 : 136;
      ctx.save();
      ctx.shadowColor = "#5bffff";
      ctx.shadowBlur = 12;
      ellipse(eye, 62, 5 + Math.sin(t * 8), 2.5, "#ddffff");
      ctx.restore();
      // Lightning stays in the sky, away from the health bars.
      const beat = floor(t / 1.9),
        age = t - 1.9 * beat;
      if (age < 0.32) {
        ctx.save();
        ctx.globalAlpha = (1 - age / 0.32) * (0.75 + 0.24 * Math.cos(age * 50));
        ctx.shadowColor = "#8eeaff";
        ctx.shadowBlur = 9;
        const x0 = 580 + ((beat * 217) % 440);
        let px = x0,
          py = 0;
        for (let i = 1; i <= 15; i++) {
          const xx = x0 - i * 2 + Math.sin(i * 31.8 + beat * 5 + i * i) * 12,
            yy = i * 7;
          line(px, py, xx, yy, "#edffff", 2.6 - i * 0.12);
          if (i === 5 || i === 9) {
            const d = i === 5 ? 1 : -1;
            line(xx, yy, xx + d * 17, yy + 5, "#d2fcff", 1.5);
            line(xx + d * 17, yy + 5, xx + d * 24, yy + 23, "#d2fcff", 1);
          }
          px = xx;
          py = yy;
        }
        ctx.restore();
      }
    }
  }
  for (const u of G.units) {
    let x = screenX(u),
      y = cy(u.lane);
    if (u.melody) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 6);
      ring(x, y + 26, 23 + 3 * pulse, 5, "#08746e", 3);
      ring(x, y + 26, 23 + 3 * pulse, 5, "#84ffdd", 1.6);
    }
  }
  ctx.restore();
}
function worldMagic() {
  const t = G.time + acc;
  for (let p of G.ps) {
    for (let lane = 0; lane < 7; lane++)
      if (portalLane(p, lane, G.time)) {
        let y = cy(lane),
          center = X(500);
        ellipse(center, y, 46, 46, "#611a19d9");
        glyph(center, y, 43, "#ffb12e", t);
        glyph(center, y, 29, "#ffee80", -t);
        textAt(ceil(p.portal.until - G.time), center, y + 7, 23);
      }
    if (p.mist > G.time) {
      ctx.fillStyle = "#25174235";
      ctx.fillRect(0, 0, 1600, 640);
      for (let i = 0; i < 19; i++) {
        let x = ((t * 50 + i * 215) % 1840) - 120,
          y = (i * 73) % 620;
        let g = ctx.createRadialGradient(x, y, 0, x, y, 140);
        g.addColorStop(0, i % 2 ? "#a076ff48" : "#5dc9ad65");
        g.addColorStop(1, "transparent");
        ctx.fillStyle = g;
        ctx.fillRect(x - 140, y - 140, 280, 280);
        glyph(x, y, 23, "#d2ffe77a", t * 0.4);
      }
    }
    if (p.f === 2)
      for (let j = 0; j < 2; j++)
        bird(
          (p === G.ps[0] ? 345 : 1255) + Math.cos(t * 0.8 + j * 3) * 185,
          67 + Math.sin(t * 1.6 + j * 3) * 25,
          0.86,
          Math.sin(t * 0.8 + j * 3) > 0 ? -1 : 1,
        );
    for (let a of p.fallen)
      ctx.drawImage(figures[14], X(a.x) - 21, cy(a.lane) + 8, 42, 23);
    for (let { u } of p.wrapped)
      ctx.drawImage(figures[15], X(u.x) - 27, cy(u.lane) + 4, 54, 28);
  }
  for (let z of G.zones) {
    let y = cy(z.lane) + 23;
    for (
      let i = min(X(z.start), X(z.end));
      i < max(X(z.start), X(z.end));
      i += 8
    ) {
      let h = 8 + 12 * abs(Math.sin(t * 6 + i));
      ellipse(i, y - h * 0.5, 7, h, "#e64116ba");
      ellipse(i, y - 3, 5, h * 0.6, "#ffcc30");
    }
  }
}
function specialEffect(e, x, y, v, r) {
  ctx.globalAlpha = min(1, v * 2);
  let t = G.time + acc;
  switch (e.type) {
    case "thirdEye":
      thirdEye(x, y - 57, 0, v);
      break;
    case "lotus":
      lotus(x, y + 15, 10 + (e.big ? 185 : 115) * r, t);
      break;
    case "ash":
      for (let j = 0; j < 24; j++)
        ellipse(
          x + Math.sin(j * 7) * r * 32,
          y + 20 - j * 2 - 48 * r,
          2 * v,
          3 * v,
          j % 3 ? "#593e6b" : "#ffbc57",
        );
      break;
    case "gust": {
      const { curl, mist, dust } = windBrush(e.s);
      ctx.save();
      ctx.translate(e.s ? 1600 * (1 - r) : 1600 * r, y);
      ctx.scale(dir(e.s), 1);
      ctx.drawImage(mist, -350, -37, 470, 74);
      ctx.drawImage(dust, -280, -6, 295, 43);
      for (let j = 0; j < 3; j++) {
        ctx.save();
        ctx.translate(-j * 58, Math.sin(t * 9 + j * 3) * 13);
        ctx.scale(1, j === 1 ? -1 : 1);
        ctx.drawImage(curl, -335, -28, 390, 56);
        ctx.restore();
      }
      ctx.restore();
      break;
    }
    case "tide": {
      const front = x + dir(e.s) * r * e.range * 1.435;
      for (let j = e.wide ? -1 : 0; j <= (e.wide ? 1 : 0); j++) {
        const a = y + j * 69;
        if (a < 155 || a > 640) continue;
        for (let i = 0; i < 10; i++) {
          const dy = a + Math.sin(i * 5 + r * 4) * 26;
          line(
            front,
            dy,
            front - dir(e.s) * 74 * (1 - i / 14),
            dy + 11,
            i % 2 ? "#aefffd" : "#1ac1d9",
            3,
          );
        }
        ring(front, a, 13, 32, "#efffff", 3);
      }
      break;
    }
    case "landing":
    case "spirit":
      ring(x, y + 15, r * 72, r * 16, "#cbfffa", 3);
      for (let j = 0; j < 10; j++)
        star(
          x + Math.cos(j * 4) * 57 * r,
          y + 12 - (65 * r * ((j % 3) + 1)) / 3,
          4,
          "#faffec",
        );
      break;
    case "miss":
      ring(x,y,11+21*r,5+11*r,"#ccffff",2*v);
      break;
    case "thunderbreak": {
      for (let i = 0; i < 12; i++) {
        const a = (tau * i) / 12,
          dx = Math.cos(a),
          dy = Math.sin(a),
          radius = 12 + 85 * r;
        line(
          x + dx * radius * 0.48,
          y + dy * radius * 0.32,
          x + dx * radius,
          y + dy * radius * 0.7,
          i % 2 ? "#fff2a8" : "#88efff",
          3 * v,
        );
      }
      ring(x, y, 98 * r, 70 * r, "#c6faff", 3 * v);
      break;
    }
    case "ward": {
      ctx.save();
      ctx.translate(x,y+19-16*r);
      ctx.globalAlpha = Math.sin(Math.PI*r)*0.85;
      for(const d of [-1,1]){
        ctx.beginPath();
        ctx.moveTo(d*12,6);
        ctx.quadraticCurveTo(d*38,3,d*28,-25-12*r);
        ctx.strokeStyle="#b6f7ff";ctx.lineWidth=2.6*v+0.8;ctx.stroke();
        star(d*28,-25-12*r,5*v+1,"#fff4be");
      }
      ctx.restore();
      break;
    }
    case "gate":
    case "sacrifice":
    case "morph":
    case "rise":
    case "grow":
    case "runes": {
      let c = {
        gate: "#73ddff",
        sacrifice: "#ff3526",
        morph: "#cd7bff",
        rise: "#42ffcf",
        grow: "#d49afa",
        runes: "#ffbf43",
      }[e.type];
      for (let i = -1; i <= (e.type === "runes" ? 5 : -1); i++)
        glyph(
          x + (i + 1) * 195 - (e.type === "runes" ? 585 : 0),
          y,
          18 + r * 38,
          c,
          t * 2,
        );
      for (let i = 0; i < 16; i++)
        star(
          x + Math.sin(i * 4) * 38,
          y + 30 - 100 * r * ((i % 5) / 5 + 0.4),
          5,
          c,
        );
      break;
    }
    case "arc":
    case "beam":
    case "shatter": {
      let to = X(e.end),
        Y = cy(e.to ?? e.lane),
        a = x,
        b = y;
      for (let i = 1; i <= 9; i++) {
        let xx = x + ((to - x) * i) / 9,
          yy =
            y +
            ((Y - y) * i) / 9 +
            (e.type === "arc" ? Math.sin(i * 7 + t * 40) * 11 : 0);
        if (e.type !== "shatter")
          line(a, b, xx, yy, e.type === "beam" ? "#ffed92" : "#a6f8ff", 5 * v);
        star(xx, yy, 6, "#fff6bf");
        a = xx;
        b = yy;
      }
      break;
    }
    case "phantom":
    case "sunLink":
    case "soulFlight":
    case "thaw":
    case "featherHit":
    case "victoryWave":
    case "nova":
      battleFlash(e,x,y,r,v);
      break;
    case "crater":
    case "splash":
    case "chain": {
      let c = {

          crater: "#623f26",
          splash: "#18d7ff",
          chain: "#ffa634",
        }[e.type],
        R = (e.radius || 48) * r;
      for (let i = 1; i <= 3; i++)
        ring(
          x,
          y,
          R * i * 0.45,
          R * i * (e.type === "crater" ? 0.09 : 0.23),
          c,
          4 * v,
        );
      for (let i = 0; i < 18; i++)
        star(x + Math.cos(i * 5) * R, y + Math.sin(i * 5) * R * 0.55, 7, c);
      break;
    }
    case "song": {
      for (let j = 0; j < 2; j++) {
        const radius = 15 + 80 * r + 12 * j;
        ring(x, y + 18, radius, radius * 0.23, "#036e7799", 4);
        ring(x, y + 18, radius, radius * 0.23, "#80fff1", 2);
      }
      for (let j = 0; j < 3; j++) {
        const xx = x + Math.sin(r * 3 + j * 2.1) * (25 + r * 30),
          yy = y + 12 - 60 * r - 9 * j;
        ctx.shadowColor = "#055363";
        ctx.shadowBlur = 4;
        ellipse(xx, yy, 5, 3.5, "#bcfff3");
        line(xx + 4, yy, xx + 4, yy - 14, "#baffef", 2.5);
        line(xx + 4, yy - 14, xx + 10, yy - 10, "#baffef", 2.5);
      }
      break;
    }
    case "heal":
      for (let i = 0; i < 4; i++) {
        let xx = x + Math.sin(i * 4) * 25,
          yy = y + 14 - r * 55 - i * 5;
        line(xx - 4, yy, xx + 4, yy, "#73ff8f", 3);
        line(xx, yy - 4, xx, yy + 4, "#73ff8f", 3);
      }
      break;
    case "raven":
      bird(x - dir(e.s) * 90 * v, y - 125 * v * v, 1.3, dir(e.s));
      break;
    case "flock":
      for (let i = 0; i < 12; i++)
        bird(
          (r * 2100 - i * 39) * dir(e.s) + (e.s ? 1600 : 0),
          y + Math.sin(i * 4) * 23,
          0.9,
          dir(e.s),
        );
      break;
    case "solar":
    case "sunburst":
    case "dawn": {
      let wide = e.type !== "solar";
      ctx.fillStyle = "#fff39755";
      ctx.fillRect(
        wide ? 0 : x - 13,
        e.type === "sunburst" ? y - 35 : 0,
        wide ? 1600 : 26,
        e.type === "sunburst" ? 70 : e.type === "dawn" ? 640 : y,
      );
      glyph(x, e.type === "dawn" ? 75 : y, 30 + r * 60, "#fff06b", t);
      break;
    }
    case "execute": {
      ctx.translate(x, y);
      ctx.rotate(-1 + r * 3);
      ctx.shadowColor = "#901dff";
      ctx.shadowBlur = 12;
      line(-43, 40, 27, -35, "#422544", 6);
      ctx.beginPath();
      ctx.arc(-6, 7, 53, -1, 0.95);
      ctx.lineWidth = 8;
      ctx.strokeStyle = "#e2baff";
      ctx.stroke();
      star(21, -36, 15, "white");
      break;
    }
  }
}

function renderEffect(e) {
  if (e.delay > 0 || e.type==="thunder") return;
  let x = X(e.x),
    y = cy(e.lane),
    v = clamp((e.life - acc) / e.total, 0.0001, 1),
    r = 1 - v;
  ctx.save();
  specialEffect(e, x, y, v, r);
  ctx.globalAlpha = 1;
  if (e.type === "fall") {
    unit({ ...e, id: 0, age: 0, v: 1 }, v);
  }
  if (e.type==="cue") combatAccent(e,x,y);
  if (e.type==="impact" || (e.type==="hit" && !e.absorbed)) impactBurst(x,y,dir(e.s),r,v);
  if (e.type==="magic") {
    ctx.globalAlpha=v;
    ctx.translate(x,y);
    sparks(r,11,65,"#9cfcff");
  }
  if (e.type==="leapHit" && !G.fx.some(c=>c.type==="cue" && c.unit===e.unit && c.tone!=="power"))
    combatAccent({...e,tone:"guard"},x,y);
  if (e.type==="score") breachFlash(e,y,r,v);
  if (e.type === "bolt") {
    skyBolt(x,y,v,r);
  }
  if (e.type === "wave") {
    const px = x + (X(e.end) - x) * r;
    ctx.globalAlpha = Math.min(1, v * 3);
    ctx.translate(px, y);
    ctx.scale(dir(e.s), 1);
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(-10 * i, 0, 12 + i * 5, -1.9, 1.34);
      ctx.strokeStyle = ["#f2fcff", "#39dafe", "#0087c6", "#75ffff"][i];
      ctx.lineWidth = 5 - i * 0.8;
      ctx.stroke();
    }
  }
  if (e.type === "arrow" || e.type === "rock" || e.type === "spellShot")
    projectile(e,x,y,r,v);
  ctx.restore();
}
function draw() {
  ctx.drawImage(background, 0, 0);
  stormSky();
  if (choices.includes(6)) weather();
  for (let i = 0; i < 7; i++) {
    let on = G.ps[0].lane === i,
      y = cy(i);
    if (on) {
      ctx.save();
      ctx.shadowBlur = 9;
      ctx.shadowColor = "#ffba12";
      ctx.fillStyle = "#fff76120";
      ctx.fillRect(0, y - 29, 1600, 58);
      for (let z of [1, -1])
        line(0, y + z * 29, 1600, y + z * 29, "#ffe472", 2);
      let x = 124 + gateMargin + Math.sin((G.time + acc) * 5) * 4;
      ctx.fillStyle = "#fff794";
      ctx.beginPath();
      ctx.moveTo(x - 21, y - 5);
      for (let [a, b] of [
        [3, -5],
        [3, -15],
        [25, 0],
        [3, 15],
        [3, 5],
        [-21, 5],
      ])
        ctx.lineTo(x + a, y + b);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#b06a03";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
    ellipse(32, y, 25, 25, on ? "#fff69a" : "#f6cd74");
    ellipse(32, y, 23, 23, on ? "#c3740a" : "#0f1b30");
    textAt(i + 1, 32, y + 9, 26);
  }
  worldMagic();
  if(G.embers)urField();
  for (let i = 0; i < 2; i++)
    if (frozen(G, i)) {
      ctx.save();
      ctx.fillStyle = "#3815683b";
      ctx.fillRect(0, 0, 1600, cy(6) + 34);
      const x = i ? 122 : 1478;
      ctx.shadowBlur = 15;
      ctx.shadowColor = "#cd81ff";
      star(x, 55, 15 + Math.sin(8 * G.time) * 4, "#fff6ca");
      lotus(800, cy(3), 193, -G.time * 0.4);
      textAt(
        "Mahakala  " +
          max(1, Math.ceil(G.ps[i].freezeUntil - G.time - 1e-8)) +
          " s",
        800,
        125,
        24,
        "#ffedbe",
      );
      ctx.restore();
    }
  // Pass in depth. Keep the front position tied to the simulation instead
  // of pushing fast allies backwards as they switch order.
  const groups = Array.from({ length: 14 }, () => []);
  const visible = G.units.filter(u=>!u.wrap);
  for (const u of visible) {
    groups[2*u.lane+u.s].push(u);
    if (keyOf(u)===28 && !stopped(u) && !u.fear && !u.coil && !u.carrier)
      frostGround(u);
    if (u.root && u.rootedBy) groundVines(u);
  }
  for (const group of groups) {
    group.sort((a, b) => b.v - a.v || a.id - b.id);
    for (const [i, u] of group.entries()) {
      let depth = 0;
      const x = screenX(u);
      for (const [j, b] of group.entries()) {
        if (b === u) continue;
        const gap = abs(screenX(b) - x);
        if (gap < 76) depth += (i < j ? -1 : 1) * 11 * clamp((76-gap)/52,0,1);
      }
      const blend = u.lastDraw == null ? 1 :
        1 - Math.exp(-16 * max(0, G.time + acc - u.lastDraw));
      u.lastDraw = G.time + acc;
      const depthLimit = u.lane === 6 ? 4 : 10;
      u.depth =
        (u.depth || 0) * (1 - blend) + clamp(depth, -10, depthLimit) * blend;
    }
  }
  for (const u of visible
    .slice()
    .sort((a, b) => a.lane - b.lane || a.depth - b.depth || a.id - b.id))
    unit(u);
  for (const u of G.units) if (u.wrap) drawConstrictor(u);
  for (const u of G.units) if (u.stoneShot) skyStone(u);
  for (let e of G.fx) renderEffect(e);
  if(G.embers)urEffects();
  // Keep nearby bars on their own lane, including mirrored duels.
  const placed = [];
  for (const u of visible.sort(
    (a, b) => a.lane - b.lane || a.barX - b.barX || a.id - b.id,
  )) {
    const origin = u.barY;
    u.barX = clamp(u.barX, 38, 1562);
    for (let dy of [0, -14, -28, 14, -42, 28]) {
      if (
        !placed.some(
          (v) =>
            abs(v.barX - u.barX) < (u.l || v.l ? 65 : 43) &&
            abs(v.barY - origin - dy) < 12,
        )
      ) {
        u.barY = origin + dy;
        break;
      }
    }
    placed.push(u);
    health(u);
  }
}
function frame(now) {
  const dt = max(0, (now - previous) / 1000);
  previous = max(previous, now);
  if (countdown) countFrame(now);
  else if (G && (!panel || sessionLive()) && !document.hidden) {
    let old = G.id;
    if(mp)onlineTick(now,dt);
    else acc = advance(G, dt * (G.watch ? pace : 1));
    if (old !== G.id) beep(215, 0.09, 0.022);
    for (let e of G.fx)
      if (!e.heard) {
        e.heard = true;
        if (e.type === "score") beep(e.s ? 140 : 780, 0.36);
        if (e.type === "hit")
          beep(180 + Math.random() * 60, 0.09, 0.017, "triangle");
        if (e.type === "bolt") beep(92, 0.45, 0.055, "sawtooth");
      }
    hud();
    draw();
    if (G.winner >= 0) mp?finishOnline(mp):end();
  }
  requestAnimationFrame(frame);
}
async function boot() {
  try {
    const phase = async (label, step) => {
      $("loadPhase").textContent = label;
      $("loadBar").style.width = step + "%";
      // Let the browser paint before processing another sprite atlas.
      await new Promise(resolve => setTimeout(resolve, 24));
    };
    await Promise.all(
      Object.keys(files).map(async (k) => {
        let img = new Image();
        img.src = files[k];
        await img.decode();
        art[k] = img;
      }),
    );
    sprites = [];
    for (const [key, label] of [["army","Einheiten"], ["attack","Angriffe"], ["walk","Bewegungen"]]) {
      await phase(label + " werden vorbereitet", 20 + sprites.length * 16);
      sprites.push(["", "2", "3"].flatMap(n => atlas(art[key + n])));
    }
    await phase("Mythen werden zum Leben erweckt", 68);
    const army = atlas(art.maoriArmy, 5, 3),
      myths = atlas(art.maoriMyths, 5, 3);
    if (army.length !== 15 || myths.length !== 15) throw Error("Māori sprites");
    sprites.forEach((row, i) =>
      row.push(
        ...army.slice(i * 5, i * 5 + 5),
        ...myths.slice(i * 5, i * 5 + 5),
      ),
    );
    const infantry = atlas(art.indiaArmy, 5, 3),
      heroes = atlas(art.indiaMyths, 5, 3);
    if (infantry.length !== 15 || heroes.length !== 15)
      throw Error("Indische Figuren: " + infantry.length + "/" + heroes.length);
    sprites.forEach((row, i) =>
      row.push(
        ...infantry.slice(i * 5, i * 5 + 5),
        ...heroes.slice(i * 5, i * 5 + 5),
      ),
    );
    for(const sheet of [art.sumerArmy,art.sumerMyths,art.sumerGod]){
      const tiles=atlas(sheet,5,3);
      if(tiles.length!==15)throw Error("Sumerische Figuren "+tiles.length);
      sprites.forEach((row,i)=>row.push(...tiles.slice(i*5,i*5+5)));
    }
    figures = atlas(art.legends, 4);
    beastFrames = atlas(art.puca, 6, 3);
    if (beastFrames.length !== 18) throw Error("Púca");
    spellIcons = Array.from({ length: 12 }, (_, i) => {
      const c = document.createElement("canvas"),
        g = c.getContext("2d"),
        w = art.powers.width / 4,
        h = art.powers.height / 3;
      c.width = c.height = 152;
      g.drawImage(
        art.powers,
        ((i % 4) + 0.05) * w,
        (floor(i / 4) + 0.05) * h,
        w * 0.9,
        h * 0.9,
        0,
        0,
        152,
        152,
      );
      return c.toDataURL("image/webp", 0.94);
    });
    sprites.forEach((row, i) => {
      row[48] = figures[i];
      row[56] = figures[4];
    });
    for (const ultimate of [false, true]) {
      const tile = document.createElement("canvas");
      tile.width = tile.height = 152;
      const pen = tile.getContext("2d");
      pen.drawImage(
        art.maori,
        ultimate ? 0 : 1180,
        ultimate ? 0 : 235,
        415,
        415,
        0,
        0,
        152,
        152,
      );
      pen.fillStyle = "#04243785";
      pen.fillRect(0, 0, 152, 152);
      pen.strokeStyle = "#d9fffc";
      pen.lineWidth = 6;
      pen.lineCap = "round";
      pen.shadowBlur = 12;
      pen.shadowColor = "#00fff0";
      pen.stroke(
        new Path2D(
          ultimate
            ? "M90 17L43 87H76L59 136L114 62H79Z"
            : "M25 66H81C110 66 103 26 81 35Q74 37 72 43 M15 79H112C136 79 131 48 114 51 M34 94H85C109 94 100 126 82 119",
        ),
      );
      spellIcons.push(tile.toDataURL());
    }
    for (const eye of [false, true]) {
      const c = document.createElement("canvas");
      c.width = c.height = 152;
      const g = c.getContext("2d");
      g.drawImage(
        art.india,
        eye ? 241 : 0,
        eye ? 64 : 100,
        eye ? 310 : 223,
        eye ? 310 : 223,
        0,
        0,
        152,
        152,
      );
      if (eye) {
        g.strokeStyle = "#ffebbf";
        g.lineWidth = 4;
        g.shadowColor = "#b35fff";
        g.shadowBlur = 12;
        g.beginPath();
        g.ellipse(76, 76, 57, 57, 0, 0, Math.PI * 2);
        g.stroke();
        for (let i = 0; i < 12; i++) {
          g.translate(76, 76);
          g.rotate(Math.PI / 6);
          g.fillStyle = "#ffeaca";
          g.fillRect(-2, 43, 4, 11);
          g.translate(-76, -76);
        }
      }
      spellIcons.push(c.toDataURL());
    }
    for(const guardian of [false,true]){
      const c=document.createElement("canvas"),g=c.getContext("2d");
      c.width=c.height=152;
      g.fillStyle="#10254c";g.fillRect(0,0,152,152);
      if(guardian)g.drawImage(sprites[0][92],0,0,152,176);
      else g.drawImage(art.sumer,215,0,183,183,0,0,152,152);
      spellIcons.push(c.toDataURL());
    }
    portraits = factions.map((_, f) => {
      let c = document.createElement("canvas");
      c.width = c.height = 156;
      let g = c.getContext("2d");
      if(f===8)g.drawImage(art.sumer,28,0,450,450,0,0,156,156);
      else if (f === 7) g.drawImage(art.india, 45, 10, 450, 450, 0, 0, 156, 156);
      else if (f === 6) g.drawImage(art.maori, 72, 4, 485, 485, 0, 0, 156, 156);
      else if (f < 2)
        g.drawImage(art.hero, f ? 1120 : 110, 40, 435, 435, 0, 0, 156, 156);
      else
        g.drawImage(
          art.gods,
          190,
          ((f - 2) * art.gods.height) / 4 + 10,
          260,
          260,
          0,
          0,
          156,
          156,
        );
      return c.toDataURL("image/webp", 0.9);
    });
    await phase("Einheitenkarten werden erstellt", 90);
    thumbs = await Promise.all(
      sprites[0].map(
        (e) =>
          new Promise((resolve) =>
            e.toBlob((b) => resolve(URL.createObjectURL(b)), "image/webp", 0.9),
          ),
      ),
    );
    $("loader").hidden = true;
    home();
    requestAnimationFrame(frame);
  } catch (e) {
    $("loader").textContent = "Ladefehler · " + e.message;
    console.error(e);
  }
}


function urSun(x,y,r,alpha=1){
  ctx.save();ctx.translate(x,y);ctx.globalAlpha*=alpha;
  ctx.shadowColor="#ffc34c";ctx.shadowBlur=min(24,r);
  ctx.beginPath();
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,l=i%2?r*.32:i%4?r*.74:r;
    ctx.lineTo(Math.cos(a)*l,Math.sin(a)*l);
  }
  ctx.closePath();ctx.fillStyle="#fff2ab";ctx.fill();
  ctx.lineWidth=max(1,r*.035);ctx.strokeStyle="#ed9b29";ctx.stroke();
  ellipse(0,0,r*.19,r*.19,"#54fff3");ctx.restore();
}
function urUnitArt(u,h,k){
  ctx.save();
  if(u.grief>G.time||k===88&&u.urn?.length===3){
    for(let i=0;i<7;i++){
      const a=Math.PI*i/6;
      urSun(35*Math.cos(a),-h*.53-40*Math.sin(a),5+Math.sin(G.time*6+i));
    }
  }
  if(k===90)urSun(-13,-h*.89,16);
  if(u.kind==="urWatch"&&u.walk)for(let i=0;i<4;i++)
    line(-8,-18-i*7,-75+i*12,-17-i*7+4*Math.sin(i+G.time*9),"#69fff98c",3);
  if(u.gateShield&&u.shield)ring(3,-h*.46,42,45,"#83fff7",2.5);
  if(u.urn)u.urn.forEach((e,i)=>{
    const x=(i-(u.urn.length-1)/2)*9,y=-5+2*Math.sin(i+G.time*4);
    ellipse(x,y,4,5,"#061938");ellipse(x,y,3,4,e.side==null?"#54ffee":"#ffd04a");
  });
  ctx.restore();
}
function urField(){
  const time=G.time+acc;
  G.ps.forEach((p,s)=>{
    if(p.f!==8)return;
    ctx.save();
    const badgeX=s?1290:310;
    ctx.fillStyle="#07182cee";ctx.strokeStyle="#cea356";ctx.lineWidth=1.5;
    ctx.beginPath();ctx.roundRect(badgeX-92,112,184,33,8);ctx.fill();ctx.stroke();
    urSun(badgeX-73,128,10);
    textAt(p.gateCount+"/7 Tore   +"+urBoost[p.gateCount]+" %",badgeX+8,135,19,"#abfff4");
    for(let i=0;i<7;i++){
      const open=p.gates&(1<<i),x=s?83:1572,y=cy(i)+24;
      ctx.save();ctx.translate(x,y);
      const pulse=time-p.ascend;
      ctx.shadowColor=open?"#2ffffb":"#0c1024";
      ctx.shadowBlur=open?10+(pulse<3?9*Math.sin(time*12):0):4;
      const frame=ctx.createLinearGradient(-20,0,20,0);
      ["#201d2c","#5c6b83","#16182e","#4b5670","#151425"].forEach((c,j)=>frame.addColorStop(j/4,c));
      ctx.fillStyle=frame;ctx.fillRect(-19,-47,38,48);
      ctx.shadowBlur=0;
      for(const side of [-1,1]){
        for(let n=0;n<5;n++)line(side*12,-n*9,side*19,-n*9,"#bd8b43",1.4);
      }
      const light=ctx.createLinearGradient(0,-40,0,0);
      light.addColorStop(0,"#101329");light.addColorStop(1,open?"#29eada":"#332b36");
      ctx.fillStyle=light;ctx.fillRect(-11,-39,22,39);
      ctx.strokeStyle="#edbd66";ctx.lineWidth=1.5;ctx.strokeRect(-12,-40,24,41);
      ctx.fillStyle="#b18046";ctx.fillRect(-21,-50,42,4);
      ctx.fillStyle="#ffd77a";ctx.fillRect(-21,-50,42,1.5);
      ctx.fillStyle="#172641";ctx.fillRect(-21,-3,42,5);
      ctx.fillStyle="#d89e4a";ctx.fillRect(-20,0,40,1.5);
      for(let j=-2;j<=2;j++)ctx.fillRect(j*8-3,-54,6,5);
      if(open){
        for(let j=0;j<6;j++)ellipse(Math.sin(j*8+time*2)*8,-((time*19+8*j)%35),1.3,2.6,"#baffff");
        ring(0,0,15,3,"#91fff6");
      }else line(0,-39,0,0,"#af804a",1);
      urSun(0,open?-45:-23,open?8:6);
      ctx.restore();
    }
    ctx.restore();
  });
  ctx.save();
  for(const e of G.embers){
    const dest=e.dest&&G.units.find(u=>u.id===e.dest);
    const t=dest?clamp(1-(e.arrive-time)/.4,0,1):0;
    const x=X(e.x)*(1-t)+(dest?screenX(dest)*t:0);
    const y=cy(e.lane)+5+Math.sin(time*4+e.x)*4+(dest?(cy(dest.lane)-cy(e.lane)-30)*t-35*Math.sin(t*Math.PI):0);
    ctx.globalAlpha=clamp((e.until-time)/5,0,1);
    ctx.shadowColor=e.side==null?"#05eadf":"#ffb937";ctx.shadowBlur=9;
    ellipse(x,y,4,6,ctx.shadowColor);ellipse(x,y+1,2,3,"#f4ffff");
  }
  ctx.restore();
}
function urEffects(){
  for(const e of G.fx){
    if(!e.type.startsWith("ur"))continue;
    const t=1-e.life/e.total,x=X(e.x),y=cy(e.lane)-16;
    ctx.save();ctx.globalAlpha=1-t;
    if(e.type==="urStar")urSun(x,y-22,10+32*Math.sin(Math.PI*t));
    if(e.type==="urSend")urSun(x+(X(e.end)-x)*t,y+(cy(e.toLane)-cy(e.lane))*t-38*Math.sin(t*Math.PI),10);
    if(e.type==="urBurst"||e.type==="urGate"){
      ring(x,y,12+t*85,9+t*32,"#80fff6",4);
      for(let j=0;j<7;j++)urSun(x+55*t*Math.sin(j*5),y-60*t*Math.cos(j*5),5);
    }
    ctx.restore();
  }
  for(const p of G.ps){
    const age=G.time+acc-p.ascend;
    if(!(age>=0&&age<3.5))continue;
    const alpha=Math.sin(age*Math.PI/3.5);
    ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle="#070924ac";ctx.fillRect(0,0,1600,156);
    for(let i=0;i<7;i++){
      const x=800+800*Math.cos(age*3);
      line(x-120,cy(i)+22,x+120,cy(i)+22,"#ffd17299",3);
    }
    urSun(800,82,85*alpha);
    if(age>1.3){
      ctx.globalAlpha*=min(1,(age-1.3)*3);
      ctx.drawImage(sprites[0][90],733,2,134,144);
      for(const sign of [-1,1]){
        ctx.save();ctx.translate(800+112*sign,93);ctx.scale(-sign,1);
        ctx.drawImage(sprites[0][94],-35,-26,70,60);ctx.restore();
      }
    }
    ctx.restore();
  }
}
