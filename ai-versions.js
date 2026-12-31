// Published AI snapshots. All versions share the live simulation, prices and units.
// Classic is the decision logic of 7035afd. Strategy is the trained cycle1 profile.
// RL snapshots share the same strategy and differ only in learned values.
const aiVersions = (() => {
function classic(){
const openingUnit = [7, 7, 7, 7, 7, 6, 7, 7];
const companions = [
  [6, 8, 7, 2],
  [9, 6, 7, 6],
  [7, 6, 7, 7],
  [7, 8, 7, 7],
  [8, 8, 7, 8],
  [7, 9, 7, 7],
  [8, 8, 7, 7],
  [7, 6, 7, 7],
];
function readBattle(p, en, plan) {
  const count = Array(10).fill(0);
  for (const v of en) if (live(v) && !v.summoned && !v.doom) count[v.t]++;
  const n = count.reduce((x, y) => x + y, 0);
  const target = count.indexOf(max(...count));
  const mass = n >= 2 && count[target] >= 3 && count[target] >= n * 0.5;
  const sample = en.find((u) => u.t === target && !u.summoned);
  const ranged = sample && sample.r >= 120;
  const counter = !mass
    ? -1
    : target === 4
      ? 1
      : target === 5
        ? 2
        : target === 1
          ? 0
          : target === 3
            ? 0
            : target === 0
              ? -1
              : target === 2
                ? 4
                : ranged
                  ? p.f === 4
                    ? 8
                    : 0
                  : 5;
  const primary = p.aiOpening ?? openingUnit[p.f];
  let partner = companions[p.f][primary - 6];
  if (p.f === 4 && p.aiOpening == null && (p.levels[9] >= 0 || (plan === 6 && p.levels[7] >= 1 && en.some(a=>a.h >= 250)))) partner=9;
  // Once the frontline is established, respond to crowded lanes and wounded targets.
  if (p.f === 5 && p.aiOpening == null && p.levels[6] >= 3) {
    const injured = en.filter((v) => !v.summoned && ratio(v) < 0.55).length;
    const busy = en.some(
      (v) => en.filter((u) => u.lane === v.lane && !u.summoned).length >= 3,
    );
    partner =
      busy && p.levels[7] >= 0
        ? 9
        : injured >= 2 || (p.aiPlan === 7 && !busy)
          ? 8
          : 7;
  }
  return { counter, target, primary, partner, mass: mass && counter >= 0 };
}
function pairScore(p, v, t, b, threat) {
  const front = v.army.filter(
    (a) =>
      isEscort(a) &&
      a.t !== 3 &&
      !a.summoned &&
      a.r < 120 &&
      !inFinalStretch(a),
  );
  const behind = v.army.filter(
    (a) =>
      !a.summoned &&
      !inFinalStretch(a) &&
      (a.r >= 120 || supportRole(p.f, a.t)),
  );
  const has = (i) => v.army.some((a) => a.t === i && !a.summoned);
  if (supportRole(p.f, t)) {
    if (has(t) || (!front.length && v.army.length)) return -13;
    if (front.length && threat > 3) return 7 + min(4, front.length * 2);
  }
  if (t === 4 && v.foes.some((a) => a.t === 1)) return -10;
  if (p.f === 5) {
    if (t === 7 && front.length && !has(7)) return v.foes.length >= 2 ? 19 : 11;
    if (t === 9 && has(7) && !has(9) && threat > 14) return 21;
    if (t === 8 && (has(7) || has(9) || (v.q && ratio(v.q) < 0.5))) return 17;
    if (t === 6 && v.q && threat < 14 && !front.length) return 6;
  }
  if (p.f === 1 && v.q) {
    const bones = v.army.some((u) => u.kind === "bone" && live(u));
    if (t === 6 && !has(6) && !bones && (has(9) || has(7))) return 16;
    if (t === 9 && !has(9) && (bones || front.length)) return 14;
    if (t === 8 && !has(8) && (bones || has(7))) return 13;
    if (t === 7 && !has(7) && (bones || has(8) || has(6))) return 12;
  }
  if (p.f === 4 && v.q) {
    // Put the mark behind a screen. Cover an exposed caster or finish its mark.
    if (t === 7 && !has(7) && front.length) return 14;
    if (has(7) && !front.length && !supportRole(p.f, t)) {
      if (t === 8 && (v.foes.some((a) => a.mark) || v.foes.length >= 2))
        return 16;
      if (t === 6 && v.foes.some((a) => a.r >= 120)) return 12;
      if (t === 0 && p.levels[8] < 0) return 9;
    }
  }
  if (t === b.partner && has(b.primary) && !has(t)) return 11;
  if (t === b.primary && has(b.partner) && !has(t)) return 5;
  if (behind.length && !front.length && t === 0) return 4;
  if (front.length && !behind.length && t === 2 && v.foes.length >= 2) return 5;
  return 0;
}
function smartOrder(G, s, lanes, eta, plan, dif) {
  const p = G.ps[s],
    elapsed = p.productionTicks / tickRate,
    available = p.levels.map((l, t) => (l >= 0 ? t : -1)).filter((t) => t >= 0);
  const statsBy = available.map((t) => [t, recruitStats(p, t, p.levels[t])]);
  const margin = s ? G.bar : 100 - G.bar;
  const currentLeft = max(0, productionTime(p) - elapsed);
  const battle =
    p.battleRead ??
    readBattle(
      p,
      lanes.flatMap((v) => v.foes),
      plan,
    );
  const main =
    (p.f >= 6 || p.aiOpening != null) &&
    p.levels[battle.primary] >= 0 &&
    plan >= 5
      ? battle.primary
      : plan === 3
        ? 2
        : plan === 4
          ? 5
          : plan === 1
            ? 3
            : plan === 2
              ? 1
              : plan >= 5
                ? plan + 1
                : -1;
  const totalTrained = p.matchStats.trained.reduce((n, v) => n + v, 0);
  const recent = p.recentTraining || [];
  const mythShare = recent.filter(t => t >= 6).length / max(1, recent.length);
  const support = plan === 3 ? 1 : plan === 4 ? 4 : plan >= 5 ? 0 : -1;
  const opener = p.f === 6 ? 8 : p.f === 2 ? 7 : -1;
  const emergency = lanes.some(
    (v) => v.q && eta(v.q) < 10 && !v.army.some(isEscort),
  );
  const canOpenSupport =
    opener >= 0 &&
    p.levels[opener] >= 0 &&
    margin < 65 &&
    !lanes.some(
      (v) =>
        v.army.some((u) => u.t === opener && live(u)) ||
        (v.q && eta(v.q) < 12 && !v.army.some(isEscort)),
    );
  let best = null,
    current = null;
  for (const v of lanes) {
    const q = v.q,
      threat = q ? eta(q) : 999;
    const screen = v.army.some(
      (u) =>
        u.r < 120 && u.t !== 3 && u.hp > 0 && (!q || (q.x - u.x) * dir(s) >= 0),
    );
    const hasEscort = v.army.some(isEscort);
    const waiting =
      !hasEscort &&
      v.army.some((u) => supportRole(u.f, u.t) && !inFinalStretch(u));
    const surplus = v.a - v.b;
    const pressure = q ? max(0, v.b - v.a) : 0;
    const urgent =
      q && !screen && threat < 10 && !(q.doom || q.kind === "shade");
    const laneScore = q
      ? 3 +
        min(14, pressure * 0.85) +
        max(0, 12 - threat) * (screen ? 0.15 : 0.65) -
        max(0, surplus - 6) * 0.6
      : 7 - max(0, v.a - 1) * 1.0;
    for (const [t, a] of statsBy) {
      const supportFirst =
        canOpenSupport &&
        t === opener &&
        !v.army.length &&
        threat > max(0, a.time - elapsed) + productionTime(p, 0) + 6 &&
        (p.f === 2 ||
          plan === 7 ||
          inStorm(p, v.i, G.time + max(0, a.time - elapsed) + 12));
      if (supportRole(p.f, t) && !hasEscort && !supportFirst) continue;
      const left = max(0, a.time - elapsed);
      if (urgent && left >= threat) continue;
      let value = laneScore;
      if (!emergency && waiting && t !== 3 && a.r < 120) value += 6;
      {
        if (q && !q.doom && q.kind !== "shade") {
          if (q.t === 4 && t === 1) value += 2;
          if (q.t === 5 && t === 2) value += 2;
          if (q.t === 2 && t === 4) value += 4;
          if (t === 5 && keyOf(q) === 58) value += 4;
          if (q.t === 3 && q.l === 4 && !screen && a.r < 120) value -= 6;
          if (urgent && t === 3) continue;
          if (!screen && threat < 6 && left < threat) value += 2;
        } else if (q) value -= 9;
        if (p.f === 0 && t !== 3 && v.formation > 0 && surplus < 6)
          value += min(1.8, v.formation);
        if (portalLane(p, v.i, G.time + left)) {
          // A midpoint spawn cannot intercept a runner already past the portal.
          if (urgent && threat * q.v <= 500 + left * q.v) continue;
          if (!q || threat * q.v > 500 + left * q.v) value += 9;
        }
        if (t === main && t >= 6 && (!urgent || left < threat - 1))
          value += dif === 2 ? 3 : 1.5;
        if (!q && t >= 6 && a.v > 36) value += dif === 2 ? 3 : 1.5;
      }
      if (q) {
        value += aiAffinity(p, t, p.levels[t], v) + p.levels[t] * 0.95;
        if (urgent) value += 4 + max(0, 8 - threat) * 0.9;
        if (t === 3) value -= 10;
        if (q.t >= 6 && t === 5 && !screen && left < threat && !q.dive)
          value += 1.5;
        if (q.t === 1 && t === 4 && !screen) value -= 7;
        if (q.t === 5 && t >= 6 && !screen && a.r < 120) value -= 2;
        if (q.t === 2 && t === 5 && !screen) value -= 5;
      } else {
        value +=
          (points(a, G.time) / a.time) * 4 + a.v * 0.045 + p.levels[t] * 0.85;
        if (t === 3) value += p.path === 1 ? 4.2 : 2.7;
        if (v.a > 0 && t === 3) value -= 2;
      }
      if (t === main) value += t >= 6 ? 2.8 : 1.5;
      if (t === support) value += 0.65;
      if (q && t >= 6) {
        value += 1.15 + min(1.4, aiFactionSynergy(p, t, v) * 0.45);
        if (p.levels[t] >= 1) value += 0.5;
      }
      // A small diversity preference, overridden when a genuine counter or breach is paramount.
      if (totalTrained >= 8 && !urgent) {
        const share = p.matchStats.trained[t] / totalTrained;
        value -= max(0, share - 0.45) * 4.5;
        if (t >= 6 && share < 0.08 && q) value += 0.75;
      }
      if (t === signatureType[p.f]) value += 0.65;
      if (t >= 6 && t !== main && p.levels[t] >= 1 && q && screen) value += 1;
      if (
        !urgent &&
        t === main &&
        p.f === 2 &&
        t === 6 &&
        v.foes.some((a) => keyOf(a) === 58)
      )
        value -= 6;
      if (!urgent) {
        if (
          t === 3 &&
          !q &&
          !v.army.length &&
          G.time > 50 &&
          G.time >= (p.raidAt || 0)
        )
          value += p.path === 1 ? 9 : 5;
        if (
          a.r >= 120 &&
          v.army.some((u) => u.r >= 120) &&
          v.army.filter((u) => u.r < 120).length <= 1
        )
          value -= 5;
        if (p.f === 0 && t !== 3) {
          if (t === 6 && q && !screen) value += 3;
          if (t === 9 && p.levels[9] >= 0 && elapsed > 4) value += 2;
        }
        if (t === main && t >= 6 && screen && v.army.length < 3) value += 2;
        if (t === main && t === 2 && !screen) value -= 3;
        if (t >= 6 && a.r >= 120 && screen && v.foes.length) value += 2;
        if (t === 5 && q?.t >= 6 && left <= threat) value += 2;
      }
      // Prefer completing a production cycle instead of endlessly extending it.
      value -= max(0, left - currentLeft) * (elapsed > 1.5 ? 0.9 : 0.25);
      if (p.t === t && p.lane === v.i) value += elapsed > 1.5 ? 2.8 : 0.6;
      if (
        t === 3 &&
        !q &&
        v.a === 0 &&
        p.path === 1 &&
        G.time >= (p.raidAt || 0)
      )
        value += 5;
      if (p.f === 5 && t === 6 && p.levels[t] >= 2) value += 2;
      if (margin >= 75 && urgent) value += 5;
      if (!q && margin >= 78) value -= 3;
      if (dif === 1) value += Math.random() * 1.8;
      else value += Math.random() * 0.65;
      if (p.f === 7 && !urgent && q && !v.army.some((a) => a.t === t)) {
        if (t === 6 && screen && v.foes.length >= 2) value += 17;
        if (t === 8 && q.t >= 6 && !fixed(q)) value += 20;
        if (
          t === 9 &&
          screen &&
          threat > 14 &&
          margin < 55 &&
          !v.army.some(isWall)
        )
          value += 30;
        if (t === 6 && q.t >= 6 && threat > 9) value += 10;
      }
      if (p.f === 6 && !urgent) {
        if (t === 9 && v.army.some((a) => isEscort(a) && a.t !== 9)) value += 6;
        if (t !== 9 && v.army.some((a) => a.t === 9)) value += 5;
        if (inStorm(p, v.i, G.time + left + 5)) value += 2.5;
        if (t === 8) value += screen && !v.army.some((x) => x.t === t) ? 2 : -4;
        // Use the second creature for crowded lanes, not single-unit races.
        if (t === 6 && v.foes.length > 1 && !v.army.some((x) => x.t === 6))
          value += 17;
        if (
          (t === 8 || t === 9) &&
          screen &&
          v.foes.length &&
          !v.army.some((x) => x.t === t)
        )
          value += t === 8 ? 13 : 16;
        if (t === 7 && v.q?.t === 5 && !screen) value -= 4;
      }
      if (!urgent) {
        value += formationValue(p, v, t);
        if (supportFirst) value += p.f === 2 ? 14 : 19;
        if (
          !emergency &&
          waiting &&
          v.army.some((u) => [27, 68].includes(keyOf(u)))
        ) {
          const escort =
            q?.t === 4
              ? 1
              : p.f === 2 &&
                  p.levels[4] >= 0 &&
                  !v.foes.some((u) => u.t === 1) &&
                  threat > 10
                ? 4
                : 0;
          if (t === escort) value += 23;
        }
        if (supportRole(p.f, t) && v.army.some((u) => u.t === t)) value -= 10;
      }
      if (q && battle.mass && v.foes.some((u) => u.t === battle.target)) {
        if (t === battle.counter && (t !== 4 || !v.foes.some((u) => u.t === 1)))
          value += screen ? 3 : 6;
        if (t === 5 && battle.target === 2) value -= 6;
        if (t === 6 && p.f === 2 && keyOf(q) === 58) value -= 15;
      }
      if (!urgent && !emergency) {
        if (
          t === battle.primary &&
          !supportRole(p.f, t) &&
          (!q || q.t !== 5 || screen)
        ) {
          const repeated = v.army.some((u) => u.t === t);
          const pressure =
            battle.mass &&
            q?.t === battle.target &&
            p.levels[battle.counter] >= 0;
          const crowded =
            repeated &&
            v.army.some((u) => u.t === t && ratio(u) > 0.35) &&
            p.levels[battle.partner] >= 0;
          value += pressure ? 6 : crowded ? 1 : repeated ? 4 : 8;
        }
        if (!supportFirst && v.army.length)
          value += pairScore(p, v, t, battle, threat);
        if (supportFirst && p.matchStats.trained[t] === 0) value += 16;
        if (
          t === battle.partner &&
          !v.army.some((u) => u.t === t) &&
          v.army.some(
            (u) =>
              u.t === battle.primary && ratio(u) > 0.45 && !inFinalStretch(u),
          ) &&
          (t !== 4 || !v.foes.some((u) => u.t === 1))
        )
          value += 8;
      }
      if (p.f === 5 && p.aiOpening == null && t === 6 && !urgent) value += 3;
      // Favour inexpensive, upgraded escorts when the last wave was top heavy.
      // Keep urgent counters and support rescues independent of army composition.
      if (!urgent && !emergency && !supportFirst && recent.length >= 4) {
        if (t >= 6) {
          value -= max(0, mythShare - 0.42) * 28;
          value -= max(0, recent.filter(n => n === t).length - 2) * 2;
        } else if (t !== 3) {
          value += min(3, p.levels[t]) * 1.25;
          if (q && counters[q.t]?.includes(t)) value += 2;
          if (!screen && v.army.some(a => a.r >= 120) && t !== 2) value += 3;
        }
      }
      const cand = { t, lane: v.i, value, urgent };
      if (t === p.t && v.i === p.lane) current = cand;
      if (!best || value > best.value) best = cand;
    }
  }
  if (!best) return;
  if (
    p.f === 7 &&
    p.t === 9 &&
    elapsed > 1 &&
    margin < 65 &&
    !best.urgent &&
    current &&
    !lanes.find((v) => v.i === p.lane).army.some((u) => u.t === 9)
  )
    return;
  if (
    elapsed > 2 &&
    current &&
    best.value - current.value < (best.urgent ? 2 : 4)
  )
    best = current;
  p.t = best.t;
  p.lane = best.lane;
}
function ai(G, s = 1, dif = G.level) {
  const p = G.ps[s];

  if (G.time < (p.thinkAt ?? 0.5)) {
    if (
      dif > 0 &&
      !p.policy &&
      dif === 2 &&
      p.productionTicks + 1 >= productionDuration(p) &&
      !supportRole(p.f, p.t) &&
      p.t !== 3
    ) {
      let best = 0;
      for (const v of G.units) {
        if (
          v.s === s ||
          !live(v) ||
          v.doom ||
          v.kind === "shade" ||
          isWall(v) ||
          (v.t === 3 && v.l === 4 && !v.skipped)
        )
          continue;
        const eta = (s ? 1000 - v.x : v.x) / v.v;
        if (
          eta > 4 ||
          G.units.some(
            (u) =>
              u.s === s &&
              u.lane === v.lane &&
              isEscort(u) &&
              (v.x - u.x) * dir(s) >= 0,
          )
        )
          continue;
        const danger = points(v, G.time) / (eta + 1);
        if (danger > best) {
          p.lane = v.lane;
          best = danger;
        }
      }
    }
    return;
  }
  const modern = dif > 0 && !p.policy;
  p.thinkAt = G.time + [3.6, 1.65, 1.45][dif];
  let en = G.units.filter((u) => u.s !== s),
    own = G.units.filter((u) => u.s === s);
  const elapsed = p.productionTicks / tickRate,
    eta = (u) => (s ? 1000 - u.x : u.x) / u.v;
  let lanes = Array.from({ length: 7 }, (_, i) => {
    let foes = en.filter((u) => u.lane === i).sort((a, b) => eta(a) - eta(b)),
      army = own.filter((u) => u.lane === i);
    const force = (n, u) =>
      n +
      u.time *
        ((u.hp / u.h) * 0.7 + 0.3) *
        (1 + u.l * 0.12) *
        (u.summoned ? 0.48 : 1);
    let q = foes[0],
      a = army.reduce(force, 0),
      b = foes.reduce(force, 0);
    let score = q
      ? b -
        a +
        max(0, 13 - eta(q)) * (a ? 0.23 : 0.94) +
        (q.t === 3 && !a ? 4 : 0)
      : 3 - a * 0.78;
    if (q && !a && eta(q) < max(0.2, 4 - elapsed)) score -= 14;
    if (p.lane === i) score += 1;
    score += Math.random() * [14, 5, 4.5][dif];
    const formation =
      p.f === 0
        ? own.filter(
            (u) => abs(u.lane - i) <= 1 && (s ? 1000 - u.x : u.x) < 200,
          ).length
        : 0;
    return { i, q, score, a, b, army, foes, formation };
  });
  let ranked = lanes.slice().sort((a, b) => b.score - a.score),
    def = ranked[0];
  let open = ranked.filter((v) => !v.q && !v.a);
  const focus = signatureType[p.f];
  // Opening priorities. Pair support units with a front instead of massing them alone.
  const plans = [
    [5, 5, 6, 6, 7, 7, 7, 8],
    modern ? [5, 5, 6, 7, 7, 7, 8] : [5, 6, 6, 6, 7, 6],
    [5, 5, 6, 7, 8],
    modern ? [5, 5, 5, 7, 7, 7, 8] : [6, 6, 6, 7, 7, 7, 7],
    [5, 5, 6, 7, 7, 7],
    [5, 5, 5, 6, 7, 7, 8],
    [5, 6, 6, 7, 7, 8],
    [5, 6, 6, 7, 8],
  ][p.f];
  if (p.aiPlan == null) p.aiPlan = plans[floor(Math.random() * plans.length)];
  if (modern && p.aiOpening == null) {
    if (p.f === 0) p.aiOpening = p.aiPlan === 7 ? 6 : p.aiPlan + 1;
    if (p.f === 2) p.aiOpening = p.aiPlan === 6 ? 8 : p.aiPlan + 1;
  }
  // Keep a deliberate test opening intact. Otherwise build a frontline before Kitsune.
  if (
    modern &&
    (p.f === 3 || p.f === 1) &&
    p.aiOpening == null &&
    p.aiPlan >= 5
  )
    p.aiOpening = p.aiPlan + 1;
  const battle = (p.battleRead = readBattle(p, en, p.aiPlan));
  const plan = p.aiPlan,
    planCore =
      (p.f >= 6 || p.aiOpening != null) && plan >= 5
        ? battle.primary
        : plan === 3
          ? 2
          : plan === 4
            ? 5
            : plan === 1
              ? 3
              : plan === 2
                ? 1
                : plan >= 5
                  ? plan + 1
                  : -1;
  const planSupport = plan === 3 ? 1 : plan === 4 ? 4 : plan >= 5 ? 0 : -1;
  const actualType = p.t,
    actualLane = p.lane;
  const rangeThreat = en.filter((v) => v.r >= 120).length;
  const armoredThreat = en.filter((v) => v.t === 5).length;
  const mythThreat = en.filter((v) => v.t >= 6 && !v.summoned).length;
  const rushCounter = rangeThreat >= 3 && rangeThreat >= en.length * 0.4;
  const heavyCounter = mythThreat >= 3 && mythThreat >= en.length * 0.35;
  const plannedResearch = (t) => {
    if (!plan) return 0;
    if (modern && t < 10) {
      if (t === 0 && p.levels[0] < 1) return 12;
      if (t === 1 && en.filter((v) => v.t === 4).length >= 2) return 10;
      if (t === 4 && rushCounter) return 18;
      const partner =
        p.f >= 6 && plan !== 6 && plan >= 5
          ? plan + 1
          : p.f === 0 && plan === 8
            ? 6
            : p.f === 2 && plan === 5
              ? 7
              : p.f === 4 && plan === 7
                ? 9
                : p.f === 5 && plan === 8
                  ? 7
                  : p.f === 3 && plan === 7
                    ? 6
                    : p.f === 3 && plan === 6
                      ? 9
                      : p.f === 1 && plan === 7
                        ? 9
                        : -1;
      if (p.f === 7 && t === partner && p.levels[7] >= 1 && p.levels[t] < 0)
        return 155;
      if (
        p.f === 6 &&
        t === partner &&
        p.levels[7] >= (partner === 8 ? 1 : 2) &&
        p.levels[t] < 0
      )
        return 115;
      if (t === partner && p.levels[planCore] >= 1 && p.levels[t] < 0)
        return 28;
      if (p.f === 5 && t === planCore && p.levels[t] >= 2) return 38;
      if (
        p.f === 1 &&
        t === 7 &&
        plan !== 6 &&
        p.levels[planCore] >= 1 &&
        p.levels[t] < 0
      )
        return 35;
      if (t === 5 && heavyCounter && p.levels[5] < 0) return 10;
      if (t === planCore && t >= 6 && p.levels[0] >= 1)
        return p.levels[t] < 0 ? 65 : p.levels[t] < 3 ? 30 : 15;
    }
    if (t === planCore)
      return modern
        ? p.levels[t] < 0
          ? 50
          : p.levels[t] < 2
            ? 18
            : p.levels[t] === 2
              ? 12
              : 5
        : p.levels[t] < 0
          ? 55
          : p.levels[t] < 2
            ? 42
            : p.levels[t] === 2
              ? 28
              : 10;
    if (t === planSupport)
      return modern
        ? p.levels[t] < 0
          ? 12
          : p.levels[t] < 2
            ? 8
            : 3
        : p.levels[t] < 0
          ? 19
          : p.levels[t] < 2
            ? 15
            : 3;
    if (t >= 6 && t <= 9)
      return p.levels[t] < 0 && G.time < 180 ? (modern ? -10 : -24) : 0;
    return 0;
  };
  // Economic forecast uses recent real event rates, blended with lifetime activity.
  if (modern) {
    if (!p.ecoSample)
      p.ecoSample = {
        time: G.time,
        kills: p.kills,
        tribute: p.tributePotential,
        kr: 0,
        pr: 0,
      };
    const m = p.ecoSample,
      delta = G.time - m.time;
    if (delta >= 20) {
      m.kr = 0.5 * m.kr + (0.5 * (p.kills - m.kills)) / delta;
      m.pr = 0.5 * m.pr + (0.5 * (p.tributePotential - m.tribute)) / delta;
      m.time = G.time;
      m.kills = p.kills;
      m.tribute = p.tributePotential;
    }
    const life = max(40, G.time);
    p.ecoRates = [
      0.25,
      (0.55 * p.tributePotential) / life + 0.45 * m.pr,
      2 * ((0.55 * p.kills) / life + 0.45 * m.kr),
    ];
    if (p.path < 0 && (G.time >= 30 || p.g >= 65)) {
      const forecast = p.ecoRates.slice();
      if ([2, 3].includes(p.f)) forecast[1] += 0.035;
      if ([1, 4, 5].includes(p.f)) forecast[2] += 0.035;
      // Avoid betting on a single early breakthrough.
      if (p.passed < 2) forecast[1] *= 0.7;
      // Keep the path decision open until the first combats yield information.
      if (!p.kills && !p.passed && G.time < 48) forecast.fill(-1);
      if (p.levels[3] >= 0 || plan === 1) forecast[1] += 0.35;
      if (plan === 8 && lanes.filter((v) => !v.q).length >= 4 && p.f !== 1)
        forecast[1] += 0.3;
      if (G.time < 80 && p.passed + p.kills < 5) {
        if (plan === 5 || plan === 7) forecast[2] += 0.26;
        if (plan === 8 && open.length >= 3 && p.passed > 0) forecast[1] += 0.3;
      }
      if (p.passed >= 1 && p.passed * 3 >= p.kills) forecast[1] += 0.15;
      p.strategy =
        p.pathPlan >= 0
          ? p.pathPlan
          : max(...forecast) < 0
            ? null
            : forecast.indexOf(max(...forecast));
    }
  } else if (p.strategy == null && (G.time >= 30 || p.g >= 65))
    p.strategy =
      p.passed >= p.kills * 0.55 + 2
        ? 1
        : p.kills >= 5
          ? 2
          : p.f === 2 || p.f === 3
            ? 1
            : 0;
  const path = 14 + (p.path < 0 ? (p.strategy ?? 0) : p.path);
  const swordPressure =
    en.filter((u) => u.t === 0).length >= 3 &&
    en.filter((u) => u.t === 0).length >= en.length * 0.48;
  const primary = swordPressure && p.levels[4] >= 0 ? 4 : 0;
  const research = (t) =>
    t < 10
      ? price(p, t)
      : t >= 14
        ? (t === 17 ? barracksPrice(p) : pathPrice(p, t - 14))
        : t === 10
          ? p.ult
            ? Infinity
            : ultimateUnlockCost
          : divineCost(p, t - 11);
  // Upgrade a useful core before buying all the expensive unit unlocks.
  // A single reserved purchase prevents spells from repeatedly resetting savings.
  if (G.time >= (p.buyAt || 0)) {
    p.buyAt = G.time + 1.5;
    const choices = [];
    const add = (t, score) => {
      score += plannedResearch(t);
      if (modern && t < 10) {
        if (p.f === 5 && p.aiOpening == null && t === 6 && p.levels[0] >= 1)
          score += 85;
        if (
          t === battle.primary &&
          p.levels[0] >= 1 &&
          (p.levels[t] < 1 || p.matchStats.trained[t] >= 2)
        )
          score += p.levels[t] < 0 ? 70 : 32;
        if (
          t === battle.partner &&
          p.levels[battle.primary] >=
            (p.f === 5 && p.aiOpening == null
              ? 3
              : p.aiPlan === 7 || p.f === 5
                ? 1
                : 2) &&
          p.levels[t] < 0 &&
          (p.f === 5 ||
            p.aiPlan === 7 ||
            p.matchStats.trained[battle.primary] >= 5)
        )
          score +=
            p.f === 5 && p.aiOpening == null
              ? p.levels[6] === 4 ||
                (s ? G.bar : 100 - G.bar) > 54 ||
                en.length >= 5
                ? 230
                : 58
              : p.aiPlan === 7 || p.f === 5
                ? 188
                : 148;
        if (battle.mass && t === battle.counter && p.levels[t] <= 2)
          score += p.levels[t] < 0 ? 32 : 15;
        if (
          t === battle.primary &&
          battle.mass &&
          p.levels[battle.counter] < 0 &&
          p.levels[t] >= 1
        )
          score -= 10;
      }
      if (t >= 11 && t <= 13) {
        // Prefer a branch that complements the army once a core is established.
        const branch = t - 11;
        const preference =
          plan === 8 ? 2 : plan === 5 || plan === 3 || plan === 4 ? 0 : 1;
        const canUsePassive =
          p.f !== 1 || p.fallen.length >= 2 || p.matchStats.summoned > 0;
        if (branch === 0 && !canUsePassive) score -= 20;
        if (
          coreLevels >= 3 &&
          branch === preference &&
          (branch !== 2 || p.aiUlts)
        )
          score +=
            branch === 0
              ? [26, 21, 15, 20, 20, 12, 18, 17][p.f]
              : branch === 2
                ? 12
                : 6;
        score += [0, 3, 7, 16][p.div[branch]] || 0;
      }
      if (t < 6 && p.levels[t] >= 0 && p.matchStats.trained[t]) {
        const use = min(5, p.matchStats.trained[t]);
        score += min(44, (use + 1) * 300 / price(p, t));
      }
      if (Number.isFinite(research(t)))
        choices.push({ t, score, cost: research(t) });
    };
    const spec = [6, 7, 8, 9].filter((t) => p.levels[t] >= 0);
    const coreLevels = p.levels.slice(0, 6).reduce((n, l) => n + max(0, l), 0);
    for (let t = 0; t < 10; t++) {
      const l = p.levels[t];
      const use = own.filter((u) => u.t === t && !u.summoned).length;
      const suitable = en.filter(
        (u) => u.t < 6 && counters[u.t].includes(t),
      ).length;
      const need = modern
        ? lanes.reduce(
            (n, v) =>
              n +
              (v.q
                ? (max(0, v.b - v.a) *
                    min(12, max(0, aiAffinity(p, t, max(0, l), v)))) /
                  12
                : 0),
            0,
          )
        : 0;
      const demand = modern ? min(16, need * 0.6) : 0;
      const usage =
        modern && G.time > 30
          ? min(
              18,
              (p.matchStats.trained[t] /
                max(
                  1,
                  p.matchStats.trained.reduce((x, y) => x + y, 0),
                )) *
                35,
            )
          : 0;
      if (l < 0) {
        if (t === 3)
          add(
            t,
            27 +
              (p.path === 1 ? 15 : 0) +
              (open.length >= 3 && G.time > 55 && p.faith ? 45 : 0) +
              (modern && p.strategy === 1 ? 12 : 0),
          );
        if (t === 4)
          add(
            t,
            45 +
              demand +
              min(30, suitable * 7) +
              (focus === t ? 10 : 0) +
              (swordPressure ? 38 : 0) +
              (p.f === 1 && coreLevels >= 1 ? 15 : 0),
          );
        if (t === 5)
          add(
            t,
            35 +
              demand +
              min(15, suitable * 5) +
              (focus === t ? 9 : 0) +
              (heavyCounter ? 55 : mythThreat >= 2 ? 25 : 0),
          );
        if (t >= 6)
          add(
            t,
            (spec.length === 0
              ? coreLevels >= (p.f === 1 ? 1 : 2)
                ? 79
                : 40
              : G.time >= 140 && spec.length < 2
                ? modern
                  ? 65
                  : 55
                : G.time >= 250
                  ? modern
                    ? 48
                    : 42
                  : 25) -
              (t - 6) * 1.5 +
              (t === 6 ? 5 : 0) +
              (modern ? demand * 0.65 : 0) -
              research(t) * 0.12,
          );
      } else {
        let value =
          30 +
          demand * 0.5 +
          usage +
          min(16, use * 5) +
          min(12, suitable * 3) +
          (t === primary ? 17 : 0) +
          (t === focus && focus !== 2 ? 8 : 0);
        if (t === 3) value -= 14;
        if (t >= 6)
          value += 18 + (l === 0 ? 12 : 0) + (p.f === 1 && t === 6 ? 10 : 0);
        if (l === 1 || l === 2) value += 8;
        if (t === 4 && swordPressure) value += 24;
        if (modern && t === 2 && armoredThreat >= 2)
          value += min(20, armoredThreat * 5);
        if (l === 3) value += 13;
        if (!use && t !== primary && t !== focus && t < 6) value -= 16;
        add(t, value - research(t) * 0.12);
      }
    }
    if (p.f === 7) {
      if (G.time > 40)
        for (let i = 0; i < 3; i++)
          if (p.paths[i] < 10) {
            const rate = p.ecoRates?.[i] ?? [0.25, 0.1, 0.18][i];
            if (rate > 0)
              add(
                14 + i,
                42 +
                  min(53, rate * 95) -
                  p.paths[i] * 15 +
                  (p.paths[i] === 0 ? 15 : 0),
              );
          }
      if (G.time > 260 && p.levels[9] < 0 && own.length >= 3) add(9, 112);
    } else if (p.strategy != null && p.faith < maxFaithLevel) {
      const reward = p.path < 0 ? p.strategy : p.path;
      const future =
        reward === 0
          ? 0.25
          : reward === 1
            ? p.tributePotential / max(25, G.time)
            : (2 * p.kills) / max(25, G.time);
      if (modern) {
        const cost = research(path),
          rate = p.ecoRates[reward];
        const progress = abs(G.bar - 50) / 50;
        const horizon = max(
          35,
          (1 - progress) * 420 + max(0, 210 - G.time) * 0.45,
        );
        const ratio = (rate * horizon) / cost;
        // Buy a profitable investment, not all ten levels regardless of battlefield pressure.
        const danger = (s ? G.bar : 100 - G.bar) >= 76;
        if (!danger && (p.faith === 0 || ratio > 0.68)) {
          add(
            path,
            (p.faith === 0 ? 58 : 42) +
              min(55, ratio * 26) -
              min(22, cost * 0.042) +
              (coreLevels >= 1 && p.faith === 0 ? 18 : 0) +
              (!p.faith && G.time < 100 ? 7 : 0),
          );
        }
      } else if (p.faith < 3) {
        add(
          path,
          58 +
            min(27, future * 33) -
            p.faith * 12 -
            (G.time > 300 ? 18 : 0) +
            (!p.faith && coreLevels >= 1 ? 33 : 0),
        );
      } else {
        const cost = research(path);
        const remaining = max(
          45,
          300 * (1 - abs(G.bar - 50) / 50) + max(0, 240 - G.time) * 0.4,
        );
        const payback = (future * remaining) / cost;
        if (payback >= 0.75)
          add(path, 32 + min(54, payback * 26) - min(20, cost * 0.055));
      }
    }
    add(
      11,
      (spec.length ? 42 : 18) + (p.f === 2 || p.f === 3 || p.f === 5 ? 10 : 0),
    );
    add(
      10,
      coreLevels >= 3 && G.time > 125 ? 81 + (G.time > 210 ? 13 : 0) : 28,
    );
    add(
      12,
      p.aiCasts >= 2 ? (modern ? 51 + min(12, p.aiCasts * 1.4) : 49) : 10,
    );
    add(13, p.aiUlts >= 1 ? 54 : 12);
    if (coreLevels >= 2 && (s ? G.bar : 100 - G.bar) < 76 && p.barracks < maxBarracks) {
      const basic = (p.recentTraining || []).filter(t => t < 6).length;
      add(17, 56 + min(40, G.time / 8) + basic * 2 - 5 * p.barracks);
    }
    if (
      !choices.some((c) => c.t === p.saveFor) ||
      p.saveFor == null ||
      (swordPressure && p.levels[4] < 0 && coreLevels > 0 && p.g >= price(p, 4))
    ) {
      choices.sort((a, b) => b.score - a.score);
      if (coreLevels === 0 && p.g >= price(p, 0)) choices.unshift({ t: 0 });
      p.saveFor = choices[0]?.t;
    }
    if (modern) {
      const current = choices.find((c) => c.t === p.saveFor);
      const challenger = choices
        .filter((c) => c.cost <= p.g)
        .sort((a, b) => b.score - a.score)[0];
      if (p.aiSavingFor !== p.saveFor) {
        p.aiSavingFor = p.saveFor;
        p.aiSavingSince = G.time;
      }
      if (
        challenger &&
        current &&
        challenger.t !== current.t &&
        current.cost > p.g &&
        (challenger.score > current.score + 22 ||
          (G.time - p.aiSavingSince > 24 &&
            challenger.score >= current.score - 6))
      ) {
        p.saveFor = challenger.t;
        p.aiSavingFor = challenger.t;
        p.aiSavingSince = G.time;
      }
    }
    if (
      modern &&
      battle.mass &&
      p.levels[battle.counter] < 0 &&
      p.levels[battle.primary] >= 2 &&
      choices.some((c) => c.t === battle.counter) &&
      p.g >= price(p, battle.counter)
    )
      p.saveFor = battle.counter;
    const bank =
      p.ult &&
      p.cd[1] <= 0 &&
      G.time > 125 &&
      (p.f === 1
        ? en.some((u) => ratio(u) <= divine.judge[p.div[2]] / 100)
        : p.f === 4
          ? own.length >= 3
          : en.length >= 3);
    if (bank && p.lastUltSave == null) p.lastUltSave = G.time;
    if (!bank) p.lastUltSave = null;
    if (
      p.saveFor != null &&
      (!bank ||
        p.g >= research(p.saveFor) + spellCost(p.f, 1) ||
        G.time - p.lastUltSave > 25) &&
      buy(G, s, p.saveFor)
    )
      p.saveFor = null;
  }
  const margin = s ? G.bar : 100 - G.bar;
  // Estimate the effective impact on living, engaged units, not just their count.
  const impact = (v) => {
    const engaged = v.army.filter((a) =>
      v.foes.some((b) => abs(a.x - b.x) < max(a.r, b.r) + 170),
    );
    const near = v.foes.filter((b) => eta(b) < 8);
    const danger = modern && near.length && !v.army.length ? 1.22 : 1;
    if (p.f === 0) {
      const target = v.foes.slice().sort((a, b) => b.hp - a.hp)[0];
      return target
        ? min(target.hp, divine.bolt[p.div[1]]) *
            (target.hp <= divine.bolt[p.div[1]] ? 1.3 : 1) *
            (engaged.length || near.length ? danger : 0.45)
        : 0;
    }
    if (p.f === 1)
      return v.q &&
        eta(v.q) > 1 &&
        eta(v.q) < (modern ? 14 : 10) &&
        v.b > v.a + (modern ? 2.5 : 5)
        ? 125 + min(55, v.b * 4)
        : 0;
    if (p.f === 2)
      return engaged.reduce(
        (n, u) =>
          n + min(u.hp, 100) * 0.85 + (modern ? (u.d / u.rate) * 0.45 : 0),
        0,
      );
    if (p.f === 7)
      return v.q ? 60 + 90 / (1 + eta(v.q) / 5) + v.foes.length * 10 : 0;
    if (p.f === 6) return v.foes.length * 45 + (v.q && eta(v.q) < 6 ? 70 : 0);
    if (p.f === 3) return engaged.length * 85;
    if (p.f === 4) {
      if (p.div[1] === 4) return engaged.length * 105;
      const sacrifice = v.army
        .filter((u) => !u.summoned && u.t < 6)
        .sort((a, b) => a.hp - b.hp)[0];
      const beneficiaries = engaged.filter((u) => u !== sacrifice);
      return sacrifice && beneficiaries.length >= 1 && v.army.length >= 2
        ? max(
            0,
            beneficiaries.reduce(
              (n, u) =>
                n +
                ((8 * u.d) / u.rate) * (p.div[1] ? 0.8 : 0.6) +
                min(100, u.hp) * 0.18,
              0,
            ) -
              min(sacrifice.hp, sacrifice.h * 0.25) * 0.4,
          )
        : 0;
    }
    return v.foes.reduce(
      (n, u) =>
        n +
        min(u.hp, p.div[1] ? 92 : 66) *
          (engaged.length || near.length ? 1.3 : 0.6) *
          (modern && eta(u) < 5 ? 1.25 : 1),
      0,
    );
  };
  const target = lanes
    .map((v) => ({ v, value: impact(v) }))
    .sort((a, b) => b.value - a.value)[0];
  const urgent = margin >= 77 && target.v.q && eta(target.v.q) < 8;
  // Free tactical powers never compete with research or the ultimate reserve.
  // Require a worthwhile tactical situation, not a bank balance or arbitrary timer.
  const worthwhile = [90, 125, 75, 50, 100, 90, 85, 75][p.f];
  if (
    p.cd[0] <= 0 &&
    (p.f === 1
      ? p.fallen.length >= 4 ||
        (p.fallen.length >= 2 &&
          (!modern ||
            p.fallen.some(
              (b) =>
                lanes[b.lane].army.length ||
                lanes[b.lane].foes.some((v) => abs(v.x - b.x) < 175),
            ))) ||
        (modern &&
          p.fallen.some((b) =>
            lanes[b.lane].foes.some(
              (v) => eta(v) < 5 && (v.x - b.x) * dir(s) >= 0,
            ),
          ))
      : target.value >= (urgent ? worthwhile * 0.65 : worthwhile))
  ) {
    const prev = p.lane;
    p.lane = target.v.i;
    if (cast(G, s, 0)) {
      p.lastActive = G.time;
      p.aiCasts = (p.aiCasts || 0) + 1;
    }
    p.lane = prev;
  }
  const engagedCount = own.filter((u) =>
    en.some((v) => v.lane === u.lane && abs(v.x - u.x) < max(u.r, v.r) + 100),
  ).length;
  const ultValue =
    p.f === 7
      ? engagedCount >= 3 || en.some((v) => eta(v) < 3 && v.t >= 6)
      : p.f === 6
        ? own.filter((u) => !inStorm(p, u.lane, G.time)).length >= 3 &&
          engagedCount >= 1
        : p.f === 0
          ? lanes.filter((v) => v.q).length >= 3 || (!modern && en.length >= 7)
          : p.f === 1
            ? en.some((a) => ratio(a) <= divine.judge[p.div[2]] / 100)
            : p.f === 2
              ? lanes.filter((v) => v.q && v.b > v.a).length >= 3 ||
                margin >= 65
              : p.f === 3
                ? engagedCount >= 2 &&
                  en.length >= 3 &&
                  (!modern ||
                    lanes.filter((v) => v.q && v.army.length).length >= 2 ||
                    en.length >= 7)
                : p.f === 4
                  ? own.length >= 3 && (open.length > 0 || engagedCount >= 2)
                  : en.length >= 4 && (engagedCount >= 2 || margin >= 65);
  if (
    p.ult &&
    p.cd[1] <= 0 &&
    ultValue &&
    p.g >= spellCost(p.f, 1) &&
    (G.time >= 130 || margin >= 75)
  ) {
    if (p.f === 4) {
      // Choose the widest safe portal corridor when adjacent lanes are available.
      const radius = p.div[2] === 4 ? 1 : 0;
      const corridor = lanes.map((v) => ({
        i: v.i,
        score: lanes.reduce(
          (n, a) =>
            abs(a.i - v.i) > radius
              ? n
              : n + (a.q ? 1 : 4) + (a.i === v.i && !a.q ? 2 : 0),
          0,
        ),
      }));
      p.lane = corridor.sort(
        (a, b) => b.score - a.score || abs(a.i - p.lane) - abs(b.i - p.lane),
      )[0].i;
    }
    if (cast(G, s, 1)) {
      p.aiUlts = (p.aiUlts || 0) + 1;
      p.lastUltSave = null;
    }
  }
  if (dif > 0 && !p.policy) {
    for (const v of lanes) {
      v.foes = v.foes.filter(live);
      v.army = v.army.filter(live);
      v.q = v.foes[0];
    }
    smartOrder(G, s, lanes, eta, plan, dif);
    return;
  }
  if (p.t >= 6 && elapsed > 0) {
    if (!lanes[p.lane].q && def.b > 8 && !supportRole(p.f, p.t)) p.lane = def.i;
    if (supportRole(p.f, p.t) && !lanes[p.lane].army.some(isEscort)) p.t = 0;
    return;
  }
  let lane =
    open.length && def.score < 12 && Math.random() < (p.f === 2 ? 0.42 : 0.36)
      ? open[0]
      : def;
  if ((p.f === 0 || p.f === 4) && def.score < 9) {
    const formation = ranked.filter(
      (v) =>
        v.q &&
        v.army.some((u) => !u.summoned && u.hp > u.h * 0.35) &&
        v.a >= 3 &&
        v.a <= v.b + 6 &&
        eta(v.q) > 6,
    );
    if (formation.length && Math.random() < (p.f === 0 ? 0.32 : 0.2))
      lane = formation[0];
  }
  let q = lane.q,
    options = (
      q
        ? q.t >= 6
          ? q.r >= 120
            ? [4, 0, 5]
            : [5, 2]
          : counters[q.t]
        : [4, 3, 0, 2]
    ).filter((t) => p.levels[t] >= 0);
  if (!options.length) options = [0, 1, 2];
  if (q && options.includes(focus) && focus !== 2) options.push(focus);
  const select = (pool, score) =>
    pool
      .map((t) => ({ t, value: score(t) + Math.random() * 2 }))
      .sort((a, b) => b.value - a.value)[0].t;
  const matchup = (t) => {
    let value = q?.t === 0 && t === 4 ? 3.8 : q?.t === 0 && t === 5 ? 2.8 : 0;
    if (t === 2 && q && q.t !== 0 && p.f === 1 && lane.army.some(undead))
      value += 1.4;
    if (t === 2 && q && q.t !== 0 && p.f === 5 && (q.root || q.stun || q.slow))
      value += 1.5;
    if (
      t === 1 &&
      q &&
      p.f === 0 &&
      lane.army.length &&
      (q.t === 4 || q.t === 5)
    )
      value += 1;
    return value;
  };
  let t = select(
    options,
    (t) =>
      p.levels[t] * 1.3 + matchup(t) + (t === focus && focus !== 2 ? 0.6 : 0),
  );
  if (q && dif === 2 && eta(q) < 7) {
    let timed = options.filter((j) => productionTime(p, j) - elapsed < eta(q));
    if (timed.length) {
      t = select(
        timed,
        (j) =>
          p.levels[j] * 1.6 +
          matchup(j) +
          (j === focus && focus !== 2 ? 0.6 : 0),
      );
    } else if (eta(q) < 5) t = 0;
  }
  let specs = [6, 7, 8, 9].filter(
    (j) =>
      p.levels[j] >= 0 &&
      (!q || lane.a > 3 || productionTime(p, j) - elapsed < eta(q) - 1),
  );
  if (
    specs.length &&
    Math.random() <
      (p.f === 1 && specs.includes(6)
        ? 0.55
        : p.f === 3 && specs.includes(7) && lane.q && lane.q.r < 120
          ? 0.52
          : lane.foes.length >= 2
            ? 0.67
            : 0.3) &&
    def.score < 17
  ) {
    const best = specs.filter((j) => {
      if (!q) return stats(p.f, j).v >= 43;
      if (p.f === 2 && j === 7) return lane.army.some((v) => v.hp < v.h);
      if (p.f === 3 && j === 7) return lane.foes.some((v) => v.r < 120);
      if ((p.f === 4 && j === 8) || (p.f === 3 && j === 6))
        return lane.foes.some((v) => v.r >= 120);
      if (lane.foes.length > 1) return j >= 8 || (p.f === 0 && j === 6);
      return lane.a > 0 ? stats(p.f, j).r >= 120 : stats(p.f, j).r < 120;
    });
    const pool = best.length ? best : specs;
    t = select(pool, (t) => p.levels[t] * 1.4);
  }

  if (dif === 0 && Math.random() < 0.4) {
    t = floor(Math.random() * 3);
    lane = lanes[floor(Math.random() * 7)];
  }
  p.lane = p.portal?.until > G.time ? p.portal.lane : lane.i;
  if (elapsed < 3.8 || (q && eta(q) < 5) || (p.t === 3 && q)) p.t = t;
  if (dif > 0 && plan) {
    if (elapsed < 1.65) {
      const tactical =
        rushCounter && p.levels[4] >= 0
          ? 1
          : heavyCounter && p.levels[5] >= 0
            ? 4
            : plan;
      plannedOrder(G, s, lanes, def, eta, tactical);
    } else if (!(def.q && eta(def.q) < 5 && def.b > def.a + 7)) {
      p.t = actualType;
      p.lane = actualLane;
    }
  }
  // A cheap favour runner is useful only while the opponent concentrates elsewhere.
  if (
    dif > 0 &&
    plan &&
    p.levels[3] >= 0 &&
    elapsed < 1.65 &&
    open.length >= 3 &&
    rangeThreat >= 3 &&
    def.score < 10 &&
    Math.random() < 0.33
  ) {
    p.t = 3;
    p.lane = open[0].i;
  }
  if (supportRole(p.f, p.t) && !lanes[p.lane].army.some(isEscort)) p.t = 0;
}
return ai;
}
function trained(model){
function policy(model,alternate,times){
  function options(G,s,phase){
    const p=G.ps[s],en=G.units.filter(u=>u.s!==s&&live(u)&&!u.summoned);
    const own=G.units.filter(u=>u.s===s&&live(u)&&!u.summoned);
    const seen=en.length?en[0].f:-1;
    const lead=(G.bar-50)*(s?-1:1);
    const pressure=en.some(u=>(s?1000-u.x:u.x)/max(1,u.v)<10&&!own.some(a=>a.lane===u.lane));
    const ranged=en.filter(u=>u.r>=120).length*2>=max(1,en.length);
    const crowded=en.some(u=>en.filter(a=>u.lane===a.lane).length>=2);
    const front=own.some(u=>u.r<120&&!supportRole(u.f,u.t));
    const situation=[lead<-7?-1:lead>7?1:0,+pressure,+ranged,+crowded,+front];
    const out=[];
    function add(id,target=-1,cost=0,role=id){
      if(!Number.isFinite(cost))return;
      const type=phase+'/'+role;
      const key=phase+'/'+p.f+'/'+id;
      const wait=cost<=p.g?0:(cost-p.g)/max(0.1,income(p))<30?1:2;
      const features=[type,type+'/wait'+wait,...situation.map((x,i)=>type+'/'+i+':'+x)];
      const patch=[key,key+'/vs'+seen,key+'/lead'+situation[0],key+'/rank'+(target>=0&&target<10?p.levels[target]:-1)];
      out.push({id,target,features,patch});
    }
    add('pass');
    for(let t=6;t<=9;t++){
      const support=supportRole(p.f,t);
      if(!phase&&support)continue;
      const role=(p.levels[t]<0?'open':'upgrade')+(support?'help':stats(p.f,t).r>=120?'range':'front');
      add('unit'+t,t,price(p,t),role);
    }
    if(phase){
      add('barracks',17,barracksPrice(p));
      for(let i=0;i<3;i++)add('path'+i,14+i,pathPrice(p,i));
      const candidates=[0,1,2,3,4,5].filter(t=>Number.isFinite(price(p,t))&&p.matchStats.trained[t]>0);
      candidates.sort((a,b)=>p.matchStats.trained[b]-p.matchStats.trained[a]);
      if(candidates.length)add('basic',candidates[0],price(p,candidates[0]));
      add('powers',12,divineCost(p,1));
      add('alternate');add('defend');add('combine');add('flank');
    }
    return out;
  }
  function value(a){
    if(a.id==='pass')return 0;
    const estimate=(table,k,n)=>{const row=table[k];return row?row[0]/(row[1]+n):0};
    const g=a.features.map((k,i)=>estimate(model.general,k,i?40:60));
    const l=a.patch.map((k,i)=>estimate(model.local,k,i?14:18));
    return 0.12*g[0]+0.18*g.slice(1).reduce((x,y)=>x+y,0)/6+
      0.42*l[0]+0.34*l[1]+0.12*l[2]+0.12*l[3];
  }
  function decide(G,s,k){
    const p=G.ps[s],actions=options(G,s,k);
    let best=actions[0],score=model.threshold;
    for(const a of actions){
      const v=value(a);
      if(v>score){score=v;best=a;}
    }
    if(p.rlTrial!=null){
      best=actions.find(a=>a.id===p.rlTrial);
      if(!best)throw Error('Unavailable action '+p.rlTrial);
      delete p.rlTrial;
    }
    const {id,target}=best;
    p.rlAction=id;p.rlTarget=target;p.rlUntil=G.time+80;p.rlBought=false;
    p.weights=null;
    if(id==='alternate')p.weights=alternate;
    if(id==='defend')p.weights={...decisionWeights,defence:2,pressure:1,flank:0.25,spread:-0.7};
    if(id==='combine')p.weights={...decisionWeights,pair:1.8,escort:1.8,sequence:1,screen:1,counter:1.4};
    if(id==='flank')p.weights={...decisionWeights,flank:2,spread:1,finish:0.5};
    if(target>=0){p.saveFor=target;p.reviewAt=0;}
    if(G.rlLog)G.rlLog.push([s,k,id]);
  }
  function stepPolicy(G,s){
    const p=G.ps[s],k=p.rlNext||0;
    if(k<times.length&&G.time>=times[k]){
      decide(G,s,k);p.rlNext=k+1;
    }
    if(G.time>=p.rlUntil){
      if(p.rlTarget>=0&&!p.rlBought&&p.saveFor===p.rlTarget)p.saveFor=null;
      p.rlTarget=-1;p.weights=null;p.rlUntil=undefined;
    }
  }
  function prefer(p){
    const t=p.rlTarget;
    if(!(t>=6&&t<=9))return;
    if(supportRole(p.f,t))p.aiPartner=t;
    else{
      const old=p.aiOpening;
      p.aiOpening=t;p.aiPlan=t-1;
      if(p.aiPartner===t)p.aiPartner=old!==t?old:companions[p.f][t-6];
    }
  }
  return {options,stepPolicy,prefer,value};
}
const rlAgent=model ? policy(model,{"matchup":0.53,"cost":2,"continuity":2,"escort":1.01,"defence":0.82,"flank":1.16,"upgrade":1.75,"economy":0.33,"training":1.49,"divine":0.77,"cast":2,"pair":0.73,"screen":-0.56,"sequence":-0.83,"counter":1.24,"payback":-1.35,"incomeTrend":1.83,"pressure":-0.02,"spread":-0.11,"finish":-0.49,"crowdCast":0.69,"reserve":-1.12},[20,105,210,330]) : null;
const openingUnit = [7, 7, 7, 7, 7, 6, 7, 7];
// Offline training changes only these scores, never clocks, prices or unit stats.
const decisionWeights = {"matchup":0.72,"cost":0.92,"continuity":2,"escort":1.4,"defence":0.82,"flank":1.16,"upgrade":1.49,"economy":0.25,"training":0.25,"divine":0.25,"cast":0.25,"pair":0.43,"screen":-0.56,"sequence":-0.52,"counter":0.99,"payback":-0.88,"incomeTrend":1.18,"pressure":-0.02,"spread":-0.11,"finish":-0.49,"crowdCast":-0.1,"reserve":1.73};
// Paired rollout estimates from ai-fit.cjs (62193, 99176, 18311). Opening rows
// contain an average and eight faction adjustments. Follow-up rows contain
// the average and adjustments for ranged presence and crowded lanes.
const rolloutScores = {"0":{"6":{"6":[2,3,-8,1,0],"7":[-12,-4,3,-3,0],"8":[10,1,4,1,0],"9":[7,0,5,0,0]},"7":{"6":[0,0,-2,-1,2],"7":[3,1,-2,1,-2],"8":[-3,0,0,-2,6],"9":[-7,-1,3,-3,8]},"8":{"6":[-3,-3,5,1,-3],"7":[-6,-2,0,-1,-1],"8":[-11,-1,-3,-1,-3],"9":[-9,1,-5,-2,0]},"first":{"6":[-15,0,-9,7,7,49,-31,17,-43],"7":[5,0,-4,8,13,-19,1,3,-1],"8":[-4,0,1,7,11,11,1,-6,-26],"9":[-18,0,0,5,3,47,0,-23,-35]}},"1":{"6":{"6":[-1,1,-1,1,-1],"7":[-10,-4,3,0,-1],"8":[-1,-2,2,2,-2],"9":[0,4,-5,4,-4]},"8":{"6":[4,2,-2,1,1],"7":[-2,-1,1,-5,5],"8":[6,3,-3,3,-1],"9":[0,2,-5,0,0]},"9":{"6":[3,-4,5,-4,5],"7":[-2,0,0,0,0],"8":[-1,2,-3,2,-3],"9":[1,1,-1,-1,1]},"first":{"6":[4,-3,0,1,-3,3,2,0,2],"7":[-27,-19,0,-2,6,10,3,-14,10],"8":[-2,-35,0,12,-14,9,15,15,-4],"9":[3,-20,0,11,-16,-30,58,-32,29]}},"2":{"6":{"6":[2,-3,3,-1,3],"7":[-2,-2,3,-1,2],"8":[-11,-4,4,-5,8],"9":[-9,-3,3,-1,2]},"first":{"6":[0,3,0,0,0,-2,-2,-2,2],"8":[-24,16,-6,0,-6,-17,-6,11,4],"9":[-26,15,-11,0,-6,-3,-4,9,-4]}},"3":{"6":{"6":[1,-1,1,-3,2],"7":[-4,-11,11,-1,0],"8":[-12,-1,-2,2,-4],"9":[-8,-5,3,-2,0]},"8":{"6":[-3,2,-5,3,-7],"7":[-8,1,-2,1,-4],"8":[3,1,-1,0,0],"9":[-6,0,-1,-1,1]},"first":{"6":[-17,14,40,-7,0,-5,-34,-12,2],"7":[-43,3,27,6,0,-42,-13,-8,18],"8":[-2,-14,-4,7,0,3,7,0,1],"9":[-28,13,16,4,0,-44,-5,-13,23]}},"4":{"6":{"6":[5,3,0,1,1],"7":[15,4,0,6,-4],"8":[-10,-1,0,1,-9],"9":[-15,-2,0,-3,-2]},"7":{"6":[3,0,1,2,-2],"7":[14,5,-8,4,-4],"8":[13,0,4,1,0],"9":[-4,3,-8,2,-5]},"8":{"6":[-1,1,-2,1,-2],"7":[0,3,-5,2,-2],"8":[0,-1,3,0,0],"9":[-5,1,-4,0,-1]},"first":{"6":[-11,-18,12,-3,-5,0,-15,27,-1],"7":[-2,-19,13,5,-4,0,15,-18,7],"8":[-7,11,9,1,4,0,-18,-5,-3]}},"5":{"6":{"6":[2,-2,2,-1,1],"7":[1,1,-1,0,0],"8":[-11,-1,0,-3,2],"9":[-27,-6,4,-5,4]},"8":{"6":[0,0,0,0,0],"7":[0,0,0,0,0],"8":[0,0,0,0,0],"9":[-2,1,-6,-1,1]},"first":{"6":[-1,2,2,-1,0,-3,0,-1,0],"8":[-9,6,9,33,-3,-41,0,-3,-3],"9":[-58,34,-18,-7,-7,-13,0,-21,20]}},"6":{"7":{"6":[-16,-1,3,-3,11],"7":[0,0,-2,0,0],"8":[-14,0,-4,-1,2],"9":[-20,-2,3,-3,8]},"first":{"6":[-30,18,-11,-30,-10,25,13,0,-11],"7":[-1,0,-1,0,0,-3,6,0,-3],"9":[-22,11,-20,4,-13,9,16,0,-11]}},"7":{"6":{"6":[-1,-1,1,1,-1],"7":[0,0,0,1,-2],"8":[-12,1,-2,1,-3],"9":[-10,4,-4,3,-6]},"first":{"6":[0,-1,0,0,0,2,0,-1,0],"7":[-46,21,-36,-3,6,37,-34,0,0],"8":[-56,5,9,-29,5,17,-36,17,0],"9":[-57,15,-32,18,-21,15,-11,4,0]}}};
function investmentSignals(p, lanes, time) {
  const table=rolloutScores[p.f];
  if (!table || time<20) return null;
  const visible=lanes.map(v=>v.foes.filter(u=>live(u) && !u.summoned));
  const enemy=visible.find(row=>row.length)?.[0];
  if (!enemy) return null;
  const unlocked=[6,7,8,9].filter(t=>p.levels[t]>=0);
  if (!unlocked.length) return {first:true, score:t=>{
    const row=table.first[t];
    return row ? row[0]+row[1+enemy.f] : 0;
  }};
  const lead=unlocked[0];
  if (unlocked.length!==1 || p.levels[lead]!==1 || p.matchStats.trained[lead]<2 ||
      !table[lead]) return null;
  const ranged=visible.some(row=>row.some(u=>u.r>=120));
  const crowded=visible.some(row=>row.length>=2);
  return {first:false, score:t=>{
    const row=table[lead][t];
    return row ? row[0]+(row[ranged?2:1]+row[crowded?4:3])/2 : 0;
  }};
}
function assessArmy(p, lanes, time, danger, eta) {
  const w = p.weights || decisionWeights;
  const contested = lanes.filter(v=>v.q);
  const fronts = lanes.filter(v=>v.army.some(u=>isEscort(u) && u.r<120 && u.t!==3));
  const gaps = lanes.filter(v=>!v.q && !v.army.length).length;
  const exposed = contested.some(v=>eta(v.q)<9 && !v.army.some(isEscort));
  const safe = !exposed && danger<65;
  p.opportunity = {
    raid: safe && gaps>=2 && (p.passed>0 || p.path===1 || contested.length>=3),
    invest: safe && time<600 && danger>20,
    magic: contested.filter(v=>v.army.length).length>=2 || exposed
  };
  // Re-evaluate the core periodically. Give an existing investment some inertia.
  if (time < p.reviewAt) return;
  p.reviewAt = rolloutScores[p.f] && time<20 ? min(20,time+8) : time+8;
  const signal=investmentSignals(p,lanes,time);
  const options = [6,7,8,9].map(t=>{
    const rank = p.levels[t], a = stats(p.f,t,max(0,rank));
    const useful = contested.reduce((sum,v)=>sum+aiAffinity(p,t,max(0,rank),v),0)
      / max(1,contested.length);
    const back = a.r>=120;
    const position = back ? (fronts.length ? 2 : -3) : (exposed ? 2 : 0);
    const cost = rank<0 ? unlockCost(p,t) : 0;
    const fit = w.matchup*useful + position - w.cost*(cost/22+a.time/5);
    const lead = fit + (signal?.first ? 0.38*signal.score(t) : 0)
      + w.continuity*((rank>=0 ? 3+rank : 0) +
      (p.aiOpening===t ? 1 : 0) + (p.recentTraining?.includes(t) ? 1 : 0));
    return {t,back,lead,fit};
  });
  const first = options.filter(o=>!supportRole(p.f,o.t)).sort((a,b)=>b.lead-a.lead)[0];
  const second = options.filter(o=>o!==first).map(o=>{
    const helper = supportRole(p.f,o.t);
    const cover = helper ? (fronts.length ? 5 : -6) : o.back!==first.back ? 3 : 0;
    const gain=signal && !signal.first ? signal.score(o.t)*0.45 : 0;
    return {t:o.t, score:o.fit+w.escort*cover+(p.levels[o.t]>=0 ? 2 : 0)+gain};
  }).sort((a,b)=>b.score-a.score)[0];
  if (signal?.first && p.saveFor===p.aiOpening && first.t!==p.aiOpening) p.saveFor=null;
  p.aiOpening=first.t;
  p.aiPartner=second.t;
  p.aiPlan=first.t-1;
}
const companions = [
  [6, 8, 7, 2],
  [9, 6, 7, 6],
  [7, 6, 7, 7],
  [7, 8, 7, 7],
  [8, 8, 7, 8],
  [7, 9, 7, 7],
  [8, 8, 7, 7],
  [7, 6, 7, 7],
];
function readBattle(p, en, plan) {
  const count = Array(10).fill(0);
  for (const v of en) if (live(v) && !v.summoned && !v.doom) count[v.t]++;
  const n = count.reduce((x, y) => x + y, 0);
  const target = count.indexOf(max(...count));
  const mass = n >= 2 && count[target] >= 3 && count[target] >= n * 0.5;
  const sample = en.find((u) => u.t === target && !u.summoned);
  const ranged = sample && sample.r >= 120;
  const counter = !mass
    ? -1
    : target === 4
      ? 1
      : target === 5
        ? 2
        : target === 1
          ? 0
          : target === 3
            ? 0
            : target === 0
              ? -1
              : target === 2
                ? 4
                : ranged
                  ? p.f === 4
                    ? 8
                    : 0
                  : 5;
  const primary = p.aiOpening ?? openingUnit[p.f];
  let partner = companions[p.f][primary - 6];
  if (p.f === 4 && p.aiOpening == null && (p.levels[9] >= 0 || (plan === 6 && p.levels[7] >= 1 && en.some(a=>a.h >= 250)))) partner=9;
  // Once the frontline is established, respond to crowded lanes and wounded targets.
  if (p.f === 5 && p.aiOpening == null && p.levels[6] >= 3) {
    const injured = en.filter((v) => !v.summoned && ratio(v) < 0.55).length;
    const busy = en.some(
      (v) => en.filter((u) => u.lane === v.lane && !u.summoned).length >= 3,
    );
    partner =
      busy && p.levels[7] >= 0
        ? 9
        : injured >= 2 || (p.aiPlan === 7 && !busy)
          ? 8
          : 7;
  }
  // A screen of spears can make a mounted response to ranged units wasteful.
  const answer = p.opportunity && counter===4 && count[1]>=2 ? 0 : counter;
  return { counter:answer, target, primary, partner: p.aiPartner ?? partner, mass: mass && answer >= 0 };
}
function pairScore(p, v, t, b, threat) {
  const front = v.army.filter(
    (a) =>
      isEscort(a) &&
      a.t !== 3 &&
      !a.summoned &&
      a.r < 120 &&
      !inFinalStretch(a),
  );
  const behind = v.army.filter(
    (a) =>
      !a.summoned &&
      !inFinalStretch(a) &&
      (a.r >= 120 || supportRole(p.f, a.t)),
  );
  const has = (i) => v.army.some((a) => a.t === i && !a.summoned);
  if (supportRole(p.f, t)) {
    if (has(t) || (!front.length && v.army.length)) return -13;
    if (front.length && threat > 3) return 7 + min(4, front.length * 2);
  }
  if (t === 4 && v.foes.some((a) => a.t === 1)) return -10;
  if (p.f === 5) {
    if (t === 7 && front.length && !has(7)) return v.foes.length >= 2 ? 19 : 11;
    if (t === 9 && has(7) && !has(9) && threat > 14) return 21;
    if (t === 8 && (has(7) || has(9) || (v.q && ratio(v.q) < 0.5))) return 17;
    if (t === 6 && v.q && threat < 14 && !front.length) return 6;
  }
  if (p.f === 1 && v.q) {
    const bones = v.army.some((u) => u.kind === "bone" && live(u));
    if (t === 6 && !has(6) && !bones && (has(9) || has(7))) return 16;
    if (t === 9 && !has(9) && (bones || front.length)) return 14;
    if (t === 8 && !has(8) && (bones || has(7))) return 13;
    if (t === 7 && !has(7) && (bones || has(8) || has(6))) return 12;
  }
  if (p.f === 4 && v.q) {
    // Put the mark behind a screen. Cover an exposed caster or finish its mark.
    if (t === 7 && !has(7) && front.length) return 14;
    if (has(7) && !front.length && !supportRole(p.f, t)) {
      if (t === 8 && (v.foes.some((a) => a.mark) || v.foes.length >= 2))
        return 16;
      if (t === 6 && v.foes.some((a) => a.r >= 120)) return 12;
      if (t === 0 && p.levels[8] < 0) return 9;
    }
  }
  if (t === b.partner && has(b.primary) && !has(t)) return 11;
  if (t === b.primary && has(b.partner) && !has(t)) return 5;
  if (behind.length && !front.length && t === 0) return 4;
  if (front.length && !behind.length && t === 2 && v.foes.length >= 2) return 5;
  return 0;
}
// Empirical counter suggestions, generated by ai-counters.cjs. Per faction,
 // rows 0..9 are the current ally type, row 10 is an empty lane. Each enemy
 // has one basic and one creature candidate. A dash means no clear advantage.
const laneCounters = [
  [
    "2828-8--282828-8--27-82848--282828-828-8-82848--2828-8-82827---848--2828272828----2848---82859-857---82828--2828-8-828--482828--17282828-827---828--2828282858-8",
    "5929-8-6-92759-8--275929-8-6--27-82727--5929-8-6-927592827275929-8-6--2757-827--5929-8-6--2759-857-65929-8-6--2726-827-75929-8-6--27272728275929-8-6-92727272757",
    "-----8--18-----8--58-----8--18---------8-----8--57--------57-----8--19--5708---------8--18--59-859-------8--18-----8---9-----8--19---758---7-----8--18----59---8",
    "-828-809172828-8---82929-8-91728282828--292928-91728582828-7292928-91728---828-8292928-9192859-859492929-8-9172858-82858592928-9172828-82857292928-9172828582858",
    "1828-8--082828-8--080828-8--1828180808-80828-8--1828080828570828-8--5828582828-8082828--582859-859--0828-8--182808-828--0928-8--2828085808-70928-8--080828-85828",
    "1828-8--1828---8--28--28-8--18282828-8----28-8--2828-6-82827--28-8--1828---828----28-8--1828-8-8-8-8-828-8--1828-8-828-8--28-8--18-8-82728-7--28-8--18282828-828",
    "5828-8--172827-8--58592948--2728582758--59-9-8--172859082758-92848--192828-858--5929-8--1728-9-859---929-8--272818-828--5929-8--182758590929592948--172828585758",
    "29--48--------28--------48-------------8-----8-------------------8------0808--------48------594809-------8---------8---------8---------8---------8--------------",
    "-----------------------------------------------------------7--------------------------------59-----------------------------------7----07------------------------",
    "272748--1727------27----48--2727282727------48--172727-82747----48--1727574827-------8--1727--48--------48--172727-827-7----48--1727272726-7----48--172727-7-727",
    "2828-8-818282828--27-82828-81828282828-8-82848-8182828282827-82848-81728582828-8-82828-8182859-858-8-82828-8182828-828-8282828-81728282728-7-82828-8182828-82808",
  ],
  [
    "2929-9--292929----492929-9--2929292929--462929--2929492-2929482949--1929292929---82949--192948-958--282929--292929--29--462949--192959594649-82949--292929495959",
    "2929---6-92929----595829-9-6-929292929--5829-9-6-929-92-29295829-9-6-92929-929-95829-9-6-92958-959465829-9-6-92929--29265929-9-6-92959292-295829-9-6-92929292959",
    "-9-9-9-919-9-9-9--59-9-9-9-919-9-9-9-9-9---949-919-9-9-9-959-9-949-919-95909-9-9-9-9-9-919-9584958-9-9-909-919-9-9---9-9-9-949-919-9-959--59-9-9-9-919-9--59-959",
    "5-29-949192959-9--592929-9091929292959--2929-9091929292929-92929-9091929-9-929-92929-909192958-959492929-909192929--292929294909192959-92-5929294909192929592959",
    "1-29-9---929-9----090929-9--1929592959--0929-9--192909--29090929-9---92959-929-9--29-9--1929--2959---929-9--592909--29--0929-9---9292959---60629-9---92929-959-9",
    "2929---91929-9----29-629-9-919292629-9---629-9-92929-9-92929-629-9-9292929-929---629-9-92929-9-9-9-9-629-9-9-92929--29-9-929-9-91929-92929-9-629-9-9192929-9-9-9",
    "592949----2959-9--58--2949----2959-----9--2829----29----2959--2829---829592929-9--2949----29---958----5829----29----29----2929---9295929------2949----2929595959",
    "5-29-9--292959-----9592949--2929292929-9562949--5929-92-295956-949--192959-929-956-9-9--1929-8-959-65629-9--292929--29-656-949--1929-92946-956-949--2929292959-9",
    "5-29-9----29-------9----49---929292959---6--49----29--262929----49---6292--929-9----49---929---9---------9----29-9--29------49--1929--2646-9----49----2929-9-9-9",
    "26------------------------------------2---------------2---56------------5626-----------------8-8----------------------------------------28----------------5-----",
    "262949-6192929-9--59292949-61929292626--292949-61929-62929-9292949-6192959-929-9262949-61929-8-958-6262949-6192926--29-6292949-61929292926-6-62949-6-929295929-9",
  ],
  [
    "2827----282728-7---727274---1827272727-747274---172749472758272749--182758-728--47274---182748--58-928284---282729--28-7282747--1-2948284748-72747--28272-585859",
    "5827---9-72729----595727---9-727272757--5627---9-7272727275-5627---9-72758--28--5627---9272759--58495727---9572829--28265927---9-729292829595627---9-72727292659",
    "-----7-916---7-7--58-----7-916--------------47-916-------758----47-916--58-7---9-----7-916--59-956-9----47-956---------6-----7-916--5918--56-----7-916----56--56",
    "-928--46182-58-----82828--061-2---29----29284-061-2-592-----59284906182--8---9-928284-061-2-59-958462828--46182--9--28592928--061-2-59--295928284906182-2-5828--",
    "1828-7--582728-----81828----1827--28-7---728----182707072758-728----182858--28---728-7--1827-8-8-8---828----182707--28-7--28----1827-758---8--28----582728-85758",
    "1829----1728-8----28--28----2727262727----28----1728---72727-828----172727--27---828----2728-6-----9-828----172729--28-9--28---91727--47-7-8-828----172827-7--27",
    "59294---172727----5-57274---2727592757--272747--2727272727--572747--172727--27--172747--1727584-57--27274---272757--27--57294---1727272-2927272747--17272727-727",
    "59082-061628280---5808082-0616282826580-06082606162826092858060826061628580-58--06082606182858--560626282-06182846--28062608280616265658095806082606182828585656",
    "59-7-9--4957-------7-----9--4757594757------49--5757-7472747----49--574759--49------49--5757--49---------9--572757--57------49--475959290747----49--475727275-59",
    "-8-8-8--1828-8-----8-828----1828-82858---8-8------28--472758-8-8----182848--28---8-8----1828-----8---8-84---182-5---28---8-8----5828-85807---8-8----182828-85-58",
    "29284--9182928----58282849-91828292929--282849-9192-282-295-282849-9182958--2949282849-91829584958-9282849-9182-29--28-6282849-91828592-2949282849-9182-28595658",
  ],
  [
    "-92749-8182729-9---8262749-81827292729--472749-8182728492758582749-81827-7-929--472749-8172758-958-8282749-8182927-929-7272749-8182728-94648-82749-8182729595928",
    "5927-9-8-92759----575827-9-8-8292927-9--5827-9-8-7272729295-582749-8-72759-929--5827-9-8272756-958485827-9-8-72729-92958592749-8-72727592957582749-8-92727295958",
    "-9-949-818-9-9-9--58-9-949-818-9-9-759---9-949-818-9-9-9-958-7-949-818-95949-9---9-949-818-9584958-8-9-949-818-9-7-9-9-8-9-949-818-9-8---958-9-949-818-9--59-958",
    "-9294909182959-9----292949091829-929-9--592949091829592929--592949091829-9-9-9-959294909-8295--959492929-9091929-9-9-959592949091829-9--2959292949091929295959-9",
    "1929----182959-9---81929-9--1829-92759--0829----182958-929-8-629-9--582959-929-9-629----182958-959--5829-9--1829-9-959--1629-9--182959-9---8-629----182929-75958",
    "1929-9-91929-9-9--29-929-9-91929292929---929-9-91929-9-92927-829-9-9292929-929---929-9-92929-8-9-9-9-929-9-92929-9-927-9-929-9-91729-92729-9-929-9-919292927-929",
    "-92949--182929-9---7--2749--182959-759------49--1829---92958--0749----275929294---0749---829-849-8----2749--1829-7-929------49----29581909-------9--2829292957--",
    "58--49--58----29--58-----9--18---9-----9----49--18--------58-----9--18---949--------49--58--584958-------9--18-----9-9-------9--18--185949-6-----9--58-----9----",
    "27-949---92909----57--2946--19292927-9----2949--1729--592907-7-746---929594929-9---749---9295-49-----7-949---929---929-----949--1929-94749-9---749---92927-959-7",
    "----47--58-----7--58--------58----5757-7--------58--------57--------58-----8574---------58--58-758-------7--58-------7-8--------18----47--58--------58-----8--58",
    "292749-6182729-9--57-72749-61827292757---72749-61827-72727-7-72749-61627-94927---72749-61827584958-6-72749-6182727-927-6272749-61627292949-6-72749-61827275959-7",
  ],
  [
    "2628-7--172727-7----262746--1727272727--262846--1727474727--462846--172757-727--462746--172758-85--65628-7--172728-657-6462746--172747272727-62746--172727475727",
    "5828-8-6-72727------5727-6-6-7272727-7--5728-6-6-7272727275-572846-6--2728-727--5627-6-6-72758-85-465628-6-6272727-827275827-6-6-727272727275627-6-6-7272727275-",
    "---9-8-618-9---7--56---946-61--9-----------946-618-9---9-95----946-618-95748---6---946-65--958-65--6---948-656-9---8---9---946-65--9--1--95----946-618-9-95---59",
    "-727-6461-2757------272746261-27-727----272846261-275727-7--282746061-275--8---6272846261-2758-85-462727-6061-2757-85757272746061-2757--2758272846261-27275-27--",
    "1727-6--1-2757-7---70728-6--1727572757----28-6--172707072757--28-6----27572727-6--28----1727---658--5727-6--572707-627---628----17272757-----728----1-2727-75707",
    "2727-8-92727-9----27-927-6-927272727-7---9-7-6-92727-9-72726-9-7-6-9272727-727---9-746-92727-------9-9-7-6-92-27-9-----9-9-7-6-92727-926-7---9-7-6-92-2727---927",
    "0727----172727-7--270727----1727272757--07-8----17275727275-07-8----1727582827----28----172758--5---07------172757-7270807-8----1-272757275707------1727275757--",
    "-9------1-----0---58--------1---0---------------1---------5--9---6--16295-06------------1---58485-----------1---09-6---9--------1-----06--08--------1---------59",
    "07------5-275--6--5707------5-27572757--07------1-270727275-07------1-2756-627-607------5727----5---07------572707--570607------1-27465-070707------5-2727575---",
    "5727-7571-2757-7--5-5727-6571-27272757--5727-6571-27572727--5727-6571-27---627--5727-7571-2758-65-265727-7571-2757-657275727-657--2757--27575727-7571-2727575727",
    "272746-6172727-7--5-272746-61727272727--272746-61-27272727--272746-61-2757-827-6272746-6172758-65--6272746-6572727-62757272746-61-27272-2747272746-617272757275-",
  ],
  [
    "2728---8282728-----72828-7-81827282727---82827-81827284-2758-82647-81627272728--482647-8182758--56-82828-7-8262727--28-8262647-8182728272758-82647-8262727285828",
    "5627---8-92728----565827-7-8-927282627--5829-7-8-927582-27585828-7-8-92757-727--5828-7-8-92759--59485929-7-8-92727--26285829-7-8-92728272-285828-7-8-92-27282956",
    "-----7-816--------59-------856---------7-------816--------59----4--816--5806-----------816--59--59-8-------856---------9----4--816--------59-----6-816----59-9-9",
    "-82---48182-58------2827--091-2-282-5---2828--09182-282-2-5-28284-09582---------2827--091-2-58--5-482828--095-2--8--5-582828--091-2-58-82-582828--09582-2-5828--",
    "1728-7---62828-----8582-----5627-82858--5628----5628080-2758-828----5628572728-7--27-6--5628-8-758--5628----5628-7--28--082806---6282858---60828-----62827--5628",
    "1827------28-------8--27-7----28-828-----828-7----2--8--27----2--7-------8--28---828-7----2--------8-82-------28-8-----8--27-7-8--2--828---8-828-7------28----2-",
    "1828-----82758----28282847---827282828--182847--2827282-2728082847---827572727-7282847---827--47-8--28-847---82728--28--082847--282728272-28282847---8272728--2-",
    "58294-58582959-9--5859290958592958595929592949585929592-5958582948585929581958485859495859295949595859290958592958--59595829485859295928295858594958592829595959",
    "5627-----927------56-627-7---627--2626-----647---627-64-27-----6-7---92759-727-7--26-7--2927-9-7-6-----6-7---95756--59-----6-7--19275957-756--2647---92727-9--27",
    "-827--48182727-7--27182727--1727-82727-7182727--172728--2727182727-81827582727--182827--182728-728-8182727--182727--2827172727--182728272728182827--182727282727",
    "2828---8162-28----5628284--8162-282-2---28284--8162-282-2-5828284--8162-58--28--28282--8562-56--56-828284--8562-28--2--828284--8182-28282-5828284--8162-28582626",
  ],
  [
    "47284---272827----4-27284---1728272827--47264---182848482-5727284---16275-2-27--48284---192847--57-826294---182727--57-846264---172847--482746284---282827475849",
    "4728---8-82858-----92728---8-82829285---57284--82828572-285-57284--8-8285---27--5828---8282857--5-485828---8-82829--285857284--8-828282-29275728---8582827272856",
    "----4---19--------59----48--16---8-85----8--48--16--------57----48--56--5607-----8--48--16--56--56-------8--56-------8-8----48--16---9----59----48--19----58--56",
    "-62-4-071-2-57------26294-071-2---27----47264-07--2-57272---27274-08-72-5-------57264-08--2-5---5-472629--481-2-56--2-5746274-081-2-57--275727294-081-2-27--5---",
    "172------828------07--29----1728-6---9----26------2807-82806-829----18275--626----29----1929----57--2726----192817--2--8-826----1--8--5-------26-----82827--5859",
    "18294---1828-8----28-828----1828--2828---8284---1828-82-28-8-8284---2828----28---8284---2828-6---8-8-828----2828-8---8-8-8284---1828-82828-8-8284---182828-8-8-8",
    "-72747-7182729----57-82-47-71827-92758---72847-7182858282847-72-47-71827574727---82847-7182757--58---82847-71828-84-28-8-82847-7172828274828-82747-7182828575828",
    "----46--1-28-------808-846----2928-849-----846--1928---8-8-----846------5-26-8-----846----2959-956---828-6--1626----58---8--46--1-28---6-------846----28----5858",
    "5729--07162757----57272946071629270759--27272-0716270707595757272607162959--27--07172607162959--560727272-07162657--5707572726071927575-075927172907162927595956",
    "5858---7582828----5858284--75718562848--57284--757285848285758284--7582758--28---8284--71827574758--58584--7582858--57-858-84--758285857482858284--7581828582858",
    "27274--7172727---75726274--7172726272---27274--7172-27272757272749-7172757-7274--7274--7172-594757-726274--7172727--2--7272749-71727472-274727274--717272757595-",
  ],
  [
    "2627---9262626-----62729-9-916262-262---2629-9-9162626492--9482949-9162926--2---462949-9162959--59-92629-9-9262926-929-6282949-9162929292956462949-926292-295929",
    "4629---9592656-----62629-9-9-9262626-6--5629-9-9-92626292-595629-9-9292656--26--5829-9-9292659--59495629---9-92626-929295829---9-926292929565829-9-9592626292959",
    "-6-----919--------56-----9-919--------------49-919---6-9--56---949-919--56---------9-9-919--59-959-9---9-9-919-----9---9----4--919--56-9-956---949-919----59-959",
    "-62---49192-56-----62629-9091-2--626----5629-909-92-5629---95629-909-926-6------5629-909-92-59--59495629--091929-6-9-9592629-9091-2--9-929565629490919292--929--",
    "182-----172656-----6182-----1626--26----0829----162606092--80827----1826-6--26--0829-7--172759--59--2829----1726----56---829----1626-----9-80729----162628--5906",
    "1626----1626-6----26-827----2626262626---829----1627-6-92726-829----2626-6--26---829----2626---------829----162726--26-62827----1827-626-926-829----162628----26",
    "--2-------------------2-------2-------------------2----92-5---2-------2-----5-------------2-----------2-------2-----5-----2-----------5-295-------------275-5-5-",
    "562-----592929----56-6-9-9--092-5-2656---6-949--592-56492-59---949--59295---2------949--592959--59-8--59----595-56--29---6--49--1-2959594949----49--592926595956",
    "562-----5-2-5-------5629----5-2-565-5---5629----562-4--92-5---29----5-2-5---2-----29----5-2-59--59--5629----562-56--5-56--29----5-2-5-591946--29----562-5-59595-",
    "2-27----172727----2-162-0---172--8--2---16--070-172-27--2-17162-0---172--8--2---162-0-0-1727----28--172-0---172-27--272-16----0-1-272728----162-470-172-27272-2-",
    "2627---8162626----56262949-81626262626--262949-8162626292--6262949-8162656--26--262949-8162659-956-826294--8162626-929-6262949-8162656292956262949-816262-5959-6",
  ],
];
const laneWeight = [1,1,1,1,1,1,1,1];
function counterHint(p, v, q, s) {
  if (!p.opportunity || !q || q.summoned || q.doom || !laneWeight[p.f]) return "";
  const ally = v.army.find(u=>!u.summoned && !u.doom && live(u) &&
    (q.x-u.x)*dir(s)>=0 && ratio(u)>0.4);
  const k = (q.f*10+q.t)*2;
  return laneCounters[p.f][ally?.t??10].slice(k,k+2);
}
function smartOrder(G, s, lanes, eta, plan, dif) {
  const p = G.ps[s],
    elapsed = p.productionTicks / tickRate,
    available = p.levels.map((l, t) => (l >= 0 ? t : -1)).filter((t) => t >= 0);
  const statsBy = available.map((t) => [t, recruitStats(p, t, p.levels[t])]);
  const margin = s ? G.bar : 100 - G.bar;
  const currentLeft = max(0, productionTime(p) - elapsed);
  const battle =
    p.battleRead ??
    readBattle(
      p,
      lanes.flatMap((v) => v.foes),
      plan,
    );
  const main =
    (p.f >= 6 || p.aiOpening != null) &&
    p.levels[battle.primary] >= 0 &&
    plan >= 5
      ? battle.primary
      : plan === 3
        ? 2
        : plan === 4
          ? 5
          : plan === 1
            ? 3
            : plan === 2
              ? 1
              : plan >= 5
                ? plan + 1
                : -1;
  const totalTrained = p.matchStats.trained.reduce((n, v) => n + v, 0);
  const recent = p.recentTraining || [];
  const mythShare = recent.filter(t => t >= 6).length / max(1, recent.length);
  const planned = p.opportunity != null;
  const weights = p.weights || decisionWeights;
  const committed = planned && p.t>=6 && elapsed>=4 && margin<65 && currentLeft<=4;
  const dangerous = (u) => !committed || points(u,G.time)>=4;
  const support = plan === 3 ? 1 : plan === 4 ? 4 : plan >= 5 ? 0 : -1;
  const opener = p.f === 6 ? 8 : p.f === 2 ? 7 : -1;
  const emergency = lanes.some(
    (v) => v.q && dangerous(v.q) && eta(v.q) < 10 && !v.army.some(isEscort),
  );
  const canOpenSupport =
    opener >= 0 &&
    p.levels[opener] >= 0 &&
    margin < 65 &&
    !lanes.some(
      (v) =>
        v.army.some((u) => u.t === opener && live(u)) ||
        (v.q && eta(v.q) < 12 && !v.army.some(isEscort)),
    );
  let best = null,
    current = null;
  for (const v of lanes) {
    const q = v.q,
      threat = q ? eta(q) : 999;
    const screen = v.army.some(
      (u) =>
        u.r < 120 && u.t !== 3 && u.hp > 0 && (!q || (q.x - u.x) * dir(s) >= 0),
    );
    const hasEscort = v.army.some(isEscort);
    const waiting =
      !hasEscort &&
      v.army.some((u) => supportRole(u.f, u.t) && !inFinalStretch(u));
    const surplus = v.a - v.b;
    const pressure = q ? max(0, v.b - v.a) : 0;
    const urgent =
      q && !screen && threat < 10 && dangerous(q) && !(q.doom || q.kind === "shade");
    const laneScore = q
      ? 3 +
        min(14, pressure * 0.85) +
        max(0, 12 - threat) * (screen ? 0.15 : 0.65) -
        max(0, surplus - 6) * 0.6
      : 7 - max(0, v.a - 1) * 1.0;
    const hint = counterHint(p,v,q,s);
    for (const [t, a] of statsBy) {
      const supportFirst =
        canOpenSupport &&
        t === opener &&
        !v.army.length &&
        threat > max(0, a.time - elapsed) + productionTime(p, 0) + 6 &&
        (p.f === 2 ||
          plan === 7 ||
          inStorm(p, v.i, G.time + max(0, a.time - elapsed) + 12));
      if (supportRole(p.f, t) && !hasEscort && !supportFirst) continue;
      const left = max(0, a.time - elapsed);
      if (urgent && left >= threat) continue;
      let value = laneScore;
      if (!emergency && waiting && t !== 3 && a.r < 120) value += 6;
      {
        if (q && !q.doom && q.kind !== "shade") {
          if (planned && !screen && left < threat) {
            // Intercept with a ready counter before committing to a slow recruit.
            if (q.t === 4 && t === 1) value += 12;
            if (q.t === 1 && t === 0) value += 6;
            if (q.t === 5 && t === 2) value += 7;
            if (q.t === 2 && t === 4 && !v.foes.some(u=>u.t===1)) value += 8;
            if (urgent) value += weights.defence * (min(12, points(q,G.time)*1.5) + 6 - left);
          }
          if (q.t === 4 && t === 1) value += 2;
          if (q.t === 5 && t === 2) value += 2;
          if (q.t === 2 && t === 4) value += 4;
          if (t === 5 && keyOf(q) === 58) value += 4;
          if (q.t === 3 && q.l === 4 && !screen && a.r < 120) value -= 6;
          if (urgent && t === 3) continue;
          if (!screen && threat < 6 && left < threat) value += 2;
        } else if (q) value -= 9;
        if (p.f === 0 && t !== 3 && v.formation > 0 && surplus < 6)
          value += min(1.8, v.formation);
        if (portalLane(p, v.i, G.time + left)) {
          // A midpoint spawn cannot intercept a runner already past the portal.
          if (urgent && threat * q.v <= 500 + left * q.v) continue;
          if (!q || threat * q.v > 500 + left * q.v) value += 9;
        }
        if (t === main && t >= 6 && (!urgent || left < threat - 1))
          value += dif === 2 ? 3 : 1.5;
        if (!q && t >= 6 && a.v > 36) value += dif === 2 ? 3 : 1.5;
      }
      if (q) {
        value += aiAffinity(p, t, p.levels[t], v) + p.levels[t] * 0.95;
        if (urgent) value += 4 + max(0, 8 - threat) * 0.9;
        if (t === 3) value -= 10;
        if (q.t >= 6 && t === 5 && !screen && left < threat && !q.dive)
          value += 1.5;
        if (q.t === 1 && t === 4 && !screen) value -= 7;
        if (q.t === 5 && t >= 6 && !screen && a.r < 120) value -= 2;
        if (q.t === 2 && t === 5 && !screen) value -= 5;
      } else {
        value +=
          (points(a, G.time) / a.time) * 4 + a.v * 0.045 + p.levels[t] * 0.85;
        if (t === 3) value += p.path === 1 ? 4.2 : 2.7;
        if (v.a > 0 && t === 3) value -= 2;
      }
      if (t === main) value += t >= 6 ? 2.8 : 1.5;
      if (t === support) value += 0.65;
      if (q && t >= 6) {
        value += 1.15 + min(1.4, aiFactionSynergy(p, t, v) * 0.45);
        if (p.levels[t] >= 1) value += 0.5;
      }
      // A small diversity preference, overridden when a genuine counter or breach is paramount.
      if (totalTrained >= 8 && !urgent) {
        const share = p.matchStats.trained[t] / totalTrained;
        value -= max(0, share - 0.45) * 4.5;
        if (t >= 6 && share < 0.08 && q) value += 0.75;
      }
      if (t === signatureType[p.f]) value += 0.65;
      if (t >= 6 && t !== main && p.levels[t] >= 1 && q && screen) value += 1;
      if (
        !urgent &&
        t === main &&
        p.f === 2 &&
        t === 6 &&
        v.foes.some((a) => keyOf(a) === 58)
      )
        value -= 6;
      if (!urgent) {
        if (
          t === 3 &&
          !q &&
          !v.army.length &&
          G.time > 50 &&
          G.time >= (p.raidAt || 0)
        )
          value += p.path === 1 ? 9 : 5;
        if (
          a.r >= 120 &&
          v.army.some((u) => u.r >= 120) &&
          v.army.filter((u) => u.r < 120).length <= 1
        )
          value -= 5;
        if (p.f === 0 && t !== 3) {
          if (t === 6 && q && !screen) value += 3;
          if (t === 9 && p.levels[9] >= 0 && elapsed > 4) value += 2;
        }
        if (t === main && t >= 6 && screen && v.army.length < 3) value += 2;
        if (t === main && t === 2 && !screen) value -= 3;
        if (t >= 6 && a.r >= 120 && screen && v.foes.length) value += 2;
        if (t === 5 && q?.t >= 6 && left <= threat) value += 2;
      }
      // Prefer completing a production cycle instead of endlessly extending it.
      value -= max(0, left - currentLeft) * (elapsed > 1.5 ? 0.9 : 0.25);
      if (p.t === t && p.lane === v.i) value += elapsed > 1.5 ? 2.8 : 0.6;
      if (
        t === 3 &&
        !q &&
        v.a === 0 &&
        p.path === 1 &&
        G.time >= (p.raidAt || 0)
      )
        value += 5;
      if (p.f === 5 && t === 6 && p.levels[t] >= 2) value += 2;
      if (margin >= 75 && urgent) value += 5;
      if (!q && margin >= 78) value -= 3;
      if (dif === 1) value += Math.random() * 1.8;
      else value += Math.random() * 0.65;
      if (p.f === 7 && !urgent && q && !v.army.some((a) => a.t === t)) {
        if (t === 6 && screen && v.foes.length >= 2) value += 17;
        if (t === 8 && q.t >= 6 && !fixed(q)) value += 20;
        if (
          t === 9 &&
          screen &&
          threat > 14 &&
          margin < 55 &&
          !v.army.some(isWall)
        )
          value += 30;
        if (t === 6 && q.t >= 6 && threat > 9) value += 10;
      }
      if (p.f === 6 && !urgent) {
        if (t === 9 && v.army.some((a) => isEscort(a) && a.t !== 9)) value += 6;
        if (t !== 9 && v.army.some((a) => a.t === 9)) value += 5;
        // Estimate first contact, including the remaining training time.
        const travel = q ? max(0, (s ? 1000-q.x : q.x)-left*q.v-a.r)/(a.v+q.v) : 500/a.v;
        if (inStorm(p, v.i, G.time + left + travel)) value += planned ? 7 : 2.5;
        if (planned && t===2 && v.army.some(u=>u.t===9) && !v.army.some(u=>u.t===2))
          value += 12; // Repeated ranged hits consume Manaia's soul marks.
        if (t === 8) value += screen && !v.army.some((x) => x.t === t) ? 2 : -4;
        // Use the second creature for crowded lanes, not single-unit races.
        if (t === 6 && v.foes.length > 1 && !v.army.some((x) => x.t === 6))
          value += 17;
        if (
          (t === 8 || t === 9) &&
          screen &&
          v.foes.length &&
          !v.army.some((x) => x.t === t)
        )
          value += t === 8 ? 13 : 16;
        if (t === 7 && v.q?.t === 5 && !screen) value -= 4;
      }
      if (!urgent) {
        value += formationValue(p, v, t);
        if (supportFirst) value += p.f === 2 ? 14 : 19;
        if (
          !emergency &&
          waiting &&
          v.army.some((u) => [27, 68].includes(keyOf(u)))
        ) {
          const escort =
            q?.t === 4
              ? 1
              : p.f === 2 &&
                  p.levels[4] >= 0 &&
                  !v.foes.some((u) => u.t === 1) &&
                  threat > 10
                ? 4
                : 0;
          if (t === escort) value += 23;
        }
        if (supportRole(p.f, t) && v.army.some((u) => u.t === t)) value -= 10;
      }
      if (q && battle.mass && v.foes.some((u) => u.t === battle.target)) {
        if (t === battle.counter && (t !== 4 || !v.foes.some((u) => u.t === 1)))
          value += screen ? 3 : 6;
        if (t === 5 && battle.target === 2) value -= 6;
        if (t === 6 && p.f === 2 && keyOf(q) === 58) value -= 15;
      }
      if (!urgent && !emergency) {
        if (
          t === battle.primary &&
          !supportRole(p.f, t) &&
          (!q || q.t !== 5 || screen)
        ) {
          const repeated = v.army.some((u) => u.t === t);
          const pressure =
            battle.mass &&
            q?.t === battle.target &&
            p.levels[battle.counter] >= 0;
          const crowded =
            repeated &&
            v.army.some((u) => u.t === t && ratio(u) > 0.35) &&
            p.levels[battle.partner] >= 0;
          value += pressure ? 6 : crowded ? 1 : repeated ? 4 : 8;
        }
        if (!supportFirst && v.army.length)
          value += pairScore(p, v, t, battle, threat);
        if (supportFirst && p.matchStats.trained[t] === 0) value += 16;
        if (
          t === battle.partner &&
          !v.army.some((u) => u.t === t) &&
          v.army.some(
            (u) =>
              u.t === battle.primary && ratio(u) > 0.45 && !inFinalStretch(u),
          ) &&
          (t !== 4 || !v.foes.some((u) => u.t === 1))
        )
          value += 8;
      }
      if (p.f === 5 && p.aiOpening == null && t === 6 && !urgent) value += 3;
      // Favour inexpensive, upgraded escorts when the last wave was top heavy.
      // Keep urgent counters and support rescues independent of army composition.
      if (!urgent && !emergency && !supportFirst && recent.length >= 4) {
        if (t >= 6) {
          value -= max(0, mythShare - 0.42) * 28;
          value -= max(0, recent.filter(n => n === t).length - 2) * 2;
        } else if (t !== 3) {
          value += min(3, p.levels[t]) * 1.25;
          if (q && counters[q.t]?.includes(t)) value += 2;
          if (!screen && v.army.some(a => a.r >= 120) && t !== 2) value += 3;
        }
      }
      if (planned && !urgent && !emergency) {
        const front = v.army.some(u=>isEscort(u) && u.r<120 && u.t!==3 && !inFinalStretch(u));
        if (t===3 && !q && !v.army.length && G.time >= (p.raidAt||0))
          value += weights.flank * (p.opportunity.raid ? 12 : p.path===1 ? 7 : 0);
        if (supportRole(p.f,t) && front && !v.army.some(u=>u.t===t))
          value += weights.escort * (v.foes.length ? 8 : 3);
        if (t===battle.partner && v.army.some(u=>u.t===battle.primary && !inFinalStretch(u))
            && !v.army.some(u=>u.t===t)) value += 7;
        if (t===2 && front && q && q.t!==0 && !v.army.some(u=>u.t===2)) value += 3;
        if (t===5 && q?.t>=6 && !screen && p.levels[t]>0) value += 3;
        if (t===4 && !q && !v.army.length && p.opportunity?.raid) value += 6;
        if (t===4 && q?.r>=120 && !v.foes.some(u=>u.t===1)) value += 8;
        if (t===battle.partner && front && !v.army.some(u=>u.t===t) &&
            !p.recentTraining?.includes(t) && threat>left+4) value += 8;
        if (t>=6 && recent.length>=4) {
          value -= max(0,recent.filter(n=>n===t).length-3)*2;
          if (v.army.some(u=>u.t===t && ratio(u)>0.5)) value -= 6;
        }
        if (!q && v.army.length>=2 && !waiting) value -= 8;
        if (t===battle.primary && !screen && !v.army.length) value += 4;
        if (t===battle.primary && !p.matchStats.trained[t]) value += 12;
        if (t===p.t && committed) value += 8;
        if (t===2 && q?.t===0 && (!front || recent.includes(2))) value -= 9;
        // Heavy infantry can hold monsters when there are no hostile archers.
        if (t===5 && q?.t>=6 && !v.foes.some(u=>u.t===2) && !front) value += 7;
        if (t===2 && front && q && !v.army.some(u=>u.r>=120) &&
            p.levels[battle.primary]<0 && recent.at(-1)!==2 && !v.foes.some(u=>u.t===4)) value += 7;
        if (t===0 && !q && p.levels[t]>=1 && recent.at(-2)!==0) value += 2;
        if (q && t===0 && q.t>=6 && !screen) value -= 5;
      }
      // Switching to a shorter recruit forfeits excess time. Preserve it unless
      // the next breach needs an immediate answer.
      if (planned && t!==p.t && !urgent) value -= max(0,elapsed-a.time)*5;
      if (hint && hint.includes(String(t)) && left<threat && !supportFirst)
        value += 6 * weights.counter * (urgent ? 0.5 : 1);
      if (planned && !urgent && !emergency && left<threat) {
        const back = a.r>=120 || supportRole(p.f,t);
        const ally = v.army.find(u=>live(u)&&!u.summoned&&!inFinalStretch(u)&&ratio(u)>0.4);
        if (ally && ally.t!==t) {
          if ((ally.r>=120 || supportRole(ally.f,ally.t))!==back)
            value += weights.screen * (q ? 5 : 2);
          if (t===battle.partner && ally.t===battle.primary || t===battle.primary && ally.t===battle.partner)
            value += weights.pair * 6;
        }
        if (supportFirst || waiting && !back) value += weights.sequence * 9;
        if (q) value += weights.pressure * min(7,pressure) * (screen?0.5:1);
        if (!q && !v.army.length) value += weights.spread * (p.opportunity.raid?6:3);
        if (committed && t===p.t) value += weights.finish * 6;
      }
      const cand = { t, lane: v.i, value, urgent };
      if (t === p.t && v.i === p.lane) current = cand;
      if (!best || value > best.value) best = cand;
    }
  }
  if (!best) return;
  if (
    p.f === 7 &&
    p.t === 9 &&
    elapsed > 1 &&
    margin < 65 &&
    !best.urgent &&
    current &&
    !lanes.find((v) => v.i === p.lane).army.some((u) => u.t === 9)
  )
    return;
  if (
    elapsed > 2 &&
    current &&
    best.value - current.value < (best.urgent ? 2 : 4)
  )
    best = current;
  p.t = best.t;
  p.lane = best.lane;
}
function ai(G, s = 1, dif = G.level) {
  if(rlAgent && dif===2)rlAgent.stepPolicy(G,s);
  const p = G.ps[s];

  if (G.time < (p.thinkAt ?? 0.5)) {
    if (
      dif > 0 &&
      !p.policy &&
      dif === 2 &&
      p.productionTicks + 1 >= productionDuration(p) &&
      !supportRole(p.f, p.t) &&
      p.t !== 3
    ) {
      let best = 0;
      for (const v of G.units) {
        if (
          v.s === s ||
          !live(v) ||
          v.doom ||
          v.kind === "shade" ||
          isWall(v) ||
          (v.t === 3 && v.l === 4 && !v.skipped)
        )
          continue;
        const eta = (s ? 1000 - v.x : v.x) / v.v;
        if (
          eta > 4 ||
          G.units.some(
            (u) =>
              u.s === s &&
              u.lane === v.lane &&
              isEscort(u) &&
              (v.x - u.x) * dir(s) >= 0,
          )
        )
          continue;
        const danger = points(v, G.time) / (eta + 1);
        if (danger > best) {
          p.lane = v.lane;
          best = danger;
        }
      }
    }
    return;
  }
  const modern = dif > 0 && !p.policy;
  p.thinkAt = G.time + [3.6, 1.65, 1.45][dif];
  if (modern && dif===2) {
    // Reassess shortly before a recruit is ready so the lane choice is current.
    const remaining = productionDuration(p) - p.productionTicks;
    if (remaining>1) p.thinkAt = min(p.thinkAt, G.time+(remaining-1)*step);
  }
  let en = G.units.filter((u) => u.s !== s),
    own = G.units.filter((u) => u.s === s);
  const elapsed = p.productionTicks / tickRate,
    eta = (u) => (s ? 1000 - u.x : u.x) / u.v;
  let lanes = Array.from({ length: 7 }, (_, i) => {
    let foes = en.filter((u) => u.lane === i).sort((a, b) => eta(a) - eta(b)),
      army = own.filter((u) => u.lane === i);
    const force = (n, u) =>
      n +
      u.time *
        ((u.hp / u.h) * 0.7 + 0.3) *
        (1 + u.l * 0.12) *
        (u.summoned ? 0.48 : 1);
    let q = foes[0],
      a = army.reduce(force, 0),
      b = foes.reduce(force, 0);
    let score = q
      ? b -
        a +
        max(0, 13 - eta(q)) * (a ? 0.23 : 0.94) +
        (q.t === 3 && !a ? 4 : 0)
      : 3 - a * 0.78;
    if (q && !a && eta(q) < max(0.2, 4 - elapsed)) score -= 14;
    if (p.lane === i) score += 1;
    score += Math.random() * [14, 5, 4.5][dif];
    const formation =
      p.f === 0
        ? own.filter(
            (u) => abs(u.lane - i) <= 1 && (s ? 1000 - u.x : u.x) < 200,
          ).length
        : 0;
    return { i, q, score, a, b, army, foes, formation };
  });
  let ranked = lanes.slice().sort((a, b) => b.score - a.score),
    def = ranked[0];
  let open = ranked.filter((v) => !v.q && !v.a);
  const focus = signatureType[p.f];
  const weights = p.weights || decisionWeights;
  if (modern && (p.opportunity || (p.aiPlan == null && p.aiOpening == null))) {
    assessArmy(p, lanes, G.time, s ? G.bar : 100-G.bar, eta);
    rlAgent?.prefer(p);
    if (p.saveFor>=6 && p.saveFor<=9 && p.saveFor!==p.aiOpening && p.saveFor!==p.aiPartner)
      p.saveFor=null;
  }
  // Opening priorities. Pair support units with a front instead of massing them alone.
  const plans = [
    [5, 5, 6, 6, 7, 7, 7, 8],
    modern ? [5, 5, 6, 7, 7, 7, 8] : [5, 6, 6, 6, 7, 6],
    [5, 5, 6, 7, 8],
    modern ? [5, 5, 5, 7, 7, 7, 8] : [6, 6, 6, 7, 7, 7, 7],
    [5, 5, 6, 7, 7, 7],
    [5, 5, 5, 6, 7, 7, 8],
    [5, 6, 6, 7, 7, 8],
    [5, 6, 6, 7, 8],
  ][p.f];
  if (p.aiPlan == null) p.aiPlan = plans[floor(Math.random() * plans.length)];
  if (modern && p.aiOpening == null) {
    if (p.f === 0) p.aiOpening = p.aiPlan === 7 ? 6 : p.aiPlan + 1;
    if (p.f === 2) p.aiOpening = p.aiPlan === 6 ? 8 : p.aiPlan + 1;
  }
  // Keep a deliberate test opening intact. Otherwise build a frontline before Kitsune.
  if (
    modern &&
    (p.f === 3 || p.f === 1) &&
    p.aiOpening == null &&
    p.aiPlan >= 5
  )
    p.aiOpening = p.aiPlan + 1;
  const battle = (p.battleRead = readBattle(p, en, p.aiPlan));
  const plan = p.aiPlan,
    planCore =
      (p.f >= 6 || p.aiOpening != null) && plan >= 5
        ? battle.primary
        : plan === 3
          ? 2
          : plan === 4
            ? 5
            : plan === 1
              ? 3
              : plan === 2
                ? 1
                : plan >= 5
                  ? plan + 1
                  : -1;
  const planSupport = plan === 3 ? 1 : plan === 4 ? 4 : plan >= 5 ? 0 : -1;
  const actualType = p.t,
    actualLane = p.lane;
  const rangeThreat = en.filter((v) => v.r >= 120).length;
  const armoredThreat = en.filter((v) => v.t === 5).length;
  const mythThreat = en.filter((v) => v.t >= 6 && !v.summoned).length;
  const rushCounter = rangeThreat >= 3 && rangeThreat >= en.length * 0.4;
  const heavyCounter = mythThreat >= 3 && mythThreat >= en.length * 0.35;
  const plannedResearch = (t) => {
    if (!plan) return 0;
    if (modern && t < 10) {
      if (t === 0 && p.levels[0] < 1) return 12;
      if (t === 1 && en.filter((v) => v.t === 4).length >= 2) return 10;
      if (t === 4 && rushCounter) return 18;
      if (p.opportunity) {
        if (t === battle.primary) return p.levels[t]<0 ? 52 : p.levels[t]<2 ? 18 : 0;
        if (t === battle.partner && p.levels[battle.primary]>=0 && p.levels[t]<0) return 32;
        return 0;
      }
      const partner =
        p.f >= 6 && plan !== 6 && plan >= 5
          ? plan + 1
          : p.f === 0 && plan === 8
            ? 6
            : p.f === 2 && plan === 5
              ? 7
              : p.f === 4 && plan === 7
                ? 9
                : p.f === 5 && plan === 8
                  ? 7
                  : p.f === 3 && plan === 7
                    ? 6
                    : p.f === 3 && plan === 6
                      ? 9
                      : p.f === 1 && plan === 7
                        ? 9
                        : -1;
      if (p.f === 7 && t === partner && p.levels[7] >= 1 && p.levels[t] < 0)
        return 155;
      if (
        p.f === 6 &&
        t === partner &&
        p.levels[7] >= (partner === 8 ? 1 : 2) &&
        p.levels[t] < 0
      )
        return 115;
      if (t === partner && p.levels[planCore] >= 1 && p.levels[t] < 0)
        return 28;
      if (p.f === 5 && t === planCore && p.levels[t] >= 2) return 38;
      if (
        p.f === 1 &&
        t === 7 &&
        plan !== 6 &&
        p.levels[planCore] >= 1 &&
        p.levels[t] < 0
      )
        return 35;
      if (t === 5 && heavyCounter && p.levels[5] < 0) return 10;
      if (t === planCore && t >= 6 && p.levels[0] >= 1)
        return p.levels[t] < 0 ? 65 : p.levels[t] < 3 ? 30 : 15;
    }
    if (t === planCore)
      return modern
        ? p.levels[t] < 0
          ? 50
          : p.levels[t] < 2
            ? 18
            : p.levels[t] === 2
              ? 12
              : 5
        : p.levels[t] < 0
          ? 55
          : p.levels[t] < 2
            ? 42
            : p.levels[t] === 2
              ? 28
              : 10;
    if (t === planSupport)
      return modern
        ? p.levels[t] < 0
          ? 12
          : p.levels[t] < 2
            ? 8
            : 3
        : p.levels[t] < 0
          ? 19
          : p.levels[t] < 2
            ? 15
            : 3;
    if (t >= 6 && t <= 9)
      return p.levels[t] < 0 && G.time < 180 ? (modern ? -10 : -24) : 0;
    return 0;
  };
  // Economic forecast uses recent real event rates, blended with lifetime activity.
  if (modern) {
    if (!p.ecoSample)
      p.ecoSample = {
        time: G.time,
        kills: p.kills,
        tribute: p.tributePotential,
        kr: 0,
        pr: 0,
      };
    const m = p.ecoSample,
      delta = G.time - m.time;
    if (delta >= 20) {
      m.kr = 0.5 * m.kr + (0.5 * (p.kills - m.kills)) / delta;
      m.pr = 0.5 * m.pr + (0.5 * (p.tributePotential - m.tribute)) / delta;
      m.time = G.time;
      m.kills = p.kills;
      m.tribute = p.tributePotential;
    }
    const life = max(40, G.time);
    p.ecoRates = [
      0.25,
      (0.55 * p.tributePotential) / life + 0.45 * m.pr,
      2 * ((0.55 * p.kills) / life + 0.45 * m.kr),
    ];
    if (p.path < 0 && (G.time >= 30 || p.g >= 65)) {
      const forecast = p.ecoRates.slice();
      if ([2, 3].includes(p.f)) forecast[1] += 0.035;
      if ([1, 4, 5].includes(p.f)) forecast[2] += 0.035;
      // Avoid betting on a single early breakthrough.
      if (p.passed < 2) forecast[1] *= 0.7;
      if (p.opportunity?.raid && open.length >= 2 && p.passed) forecast[1] += 0.22;
      if (p.opportunity?.invest && G.time<100 && p.passed===0) forecast[0] += 0.1;
      // Keep the path decision open until the first combats yield information.
      if (!p.kills && !p.passed && G.time < 48) forecast.fill(-1);
      if (p.levels[3] >= 0 || plan === 1) forecast[1] += 0.35;
      if (plan === 8 && lanes.filter((v) => !v.q).length >= 4 && p.f !== 1)
        forecast[1] += 0.3;
      if (G.time < 80 && p.passed + p.kills < 5) {
        if (plan === 5 || plan === 7) forecast[2] += 0.26;
        if (plan === 8 && open.length >= 3 && p.passed > 0) forecast[1] += 0.3;
      }
      if (p.passed >= 1 && p.passed * 3 >= p.kills) forecast[1] += 0.15;
      p.strategy =
        p.pathPlan >= 0
          ? p.pathPlan
          : max(...forecast) < 0
            ? null
            : forecast.indexOf(max(...forecast));
    }
  } else if (p.strategy == null && (G.time >= 30 || p.g >= 65))
    p.strategy =
      p.passed >= p.kills * 0.55 + 2
        ? 1
        : p.kills >= 5
          ? 2
          : p.f === 2 || p.f === 3
            ? 1
            : 0;
  const path = 14 + (p.path < 0 ? (p.strategy ?? 0) : p.path);
  const swordPressure =
    en.filter((u) => u.t === 0).length >= 3 &&
    en.filter((u) => u.t === 0).length >= en.length * 0.48;
  const primary = swordPressure && p.levels[4] >= 0 ? 4 : 0;
  const research = (t) =>
    t < 10
      ? price(p, t)
      : t >= 14
        ? (t === 17 ? barracksPrice(p) : pathPrice(p, t - 14))
        : t === 10
          ? p.ult
            ? Infinity
            : ultimateUnlockCost
          : divineCost(p, t - 11);
  // Upgrade a useful core before buying all the expensive unit unlocks.
  // A single reserved purchase prevents spells from repeatedly resetting savings.
  if (G.time >= (p.buyAt || 0)) {
    p.buyAt = G.time + 1.5;
    const choices = [];
    const signal = p.opportunity && investmentSignals(p,lanes,G.time);
    const add = (t, score) => {
      score += plannedResearch(t);
      if (modern && t < 10) {
        if (p.f === 5 && p.aiOpening == null && t === 6 && p.levels[0] >= 1)
          score += 85;
        if (
          t === battle.primary &&
          p.levels[0] >= 1 &&
          (p.levels[t] < 1 || p.matchStats.trained[t] >= 2)
        )
          score += p.levels[t] < 0 ? 70 : 32;
        if (p.opportunity) {
          const rank = p.levels[t];
          if (signal && !signal.first && t>=6) score += clamp(5*signal.score(t),-60,60);
          const core = p.levels[battle.primary];
          if (t === battle.partner && rank<0 && core>=1 && p.matchStats.trained[battle.primary]>=3)
            score += supportRole(p.f,t) ? 120 : core===1 ? 35 : 95;
          if (rank>=0 && t>=6 && p.matchStats.trained[t]===0) return;
          if (rank>=2 && t>=6 && !p.recentTraining?.includes(t)) score -= 35;
          if (t===3 && rank<0 && p.opportunity?.raid && open.length>=2 && core>=1) score += 100;
          if (t===4 && rank<0 && rangeThreat>=2) score += 30;
          if (t===1 && en.some(u=>u.t===4)) score += 30;
          if (t===2 && armoredThreat>=1) score += 15;
          if (rank<0 && t<6 && core<2 && !(t===4 && rushCounter)) score -= 65;
          if (t===5 && rank<0 && core>=2 && mythThreat>=2 && rangeThreat<2) score += 25;
          if (t===battle.primary && rank<2) score += rank<0 ? 120 : 60*weights.upgrade;
          if (t===battle.partner && rank===0 && supportRole(p.f,t) &&
              p.matchStats.trained[t]>=2 && own.some(u=>u.t===t)) score += 58;
          if (t===battle.primary && rank===2) score += 85*weights.upgrade;
          if (t===battle.primary && rank===3 && p.recentTraining?.filter(n=>n===t).length>=3) score += 70;
          if (t===0 && rank===1 && core>=1) score += 20;
        } else if (
          t === battle.partner &&
          p.levels[battle.primary] >=
            (p.f === 5 && p.aiOpening == null
              ? 3
              : p.aiPlan === 7 || p.f === 5
                ? 1
                : 2) &&
          p.levels[t] < 0 &&
          (p.f === 5 ||
            p.aiPlan === 7 ||
            p.matchStats.trained[battle.primary] >= 5)
        )
          score +=
            p.f === 5 && p.aiOpening == null
              ? p.levels[6] === 4 ||
                (s ? G.bar : 100 - G.bar) > 54 ||
                en.length >= 5
                ? 230
                : 58
              : p.aiPlan === 7 || p.f === 5
                ? 188
                : 148;
        if (battle.mass && t === battle.counter && p.levels[t] <= 2)
          score += p.levels[t] < 0 ? 32 : 15;
        if (
          t === battle.primary &&
          battle.mass &&
          p.levels[battle.counter] < 0 &&
          p.levels[t] >= 1
        )
          score -= 10;
      }
      if (t >= 11 && t <= 13) {
        // Prefer a branch that complements the army once a core is established.
        const branch = t - 11;
        const preference =
          plan === 8 ? 2 : plan === 5 || plan === 3 || plan === 4 ? 0 : 1;
        const canUsePassive =
          p.f !== 1 || p.fallen.length >= 2 || p.matchStats.summoned > 0;
        if (branch === 0 && !canUsePassive) score -= 20;
        if (
          coreLevels >= 3 &&
          branch === preference &&
          (branch !== 2 || p.aiUlts)
        )
          score +=
            branch === 0
              ? [26, 21, 15, 20, 20, 12, 18, 17][p.f]
              : branch === 2
                ? 12
                : 6;
        score += [0, 3, 7, 16][p.div[branch]] || 0;
      }
      if (t < 6 && p.levels[t] >= 0 && p.matchStats.trained[t]) {
        const use = min(5, p.matchStats.trained[t]);
        score += min(44, (use + 1) * 300 / price(p, t));
      }
      if (p.opportunity && t>=14 && t<17 && p.path<0 && p.levels[battle.primary]>=0) score += 95*weights.economy;
      if (p.opportunity && t===16 && p.paths[2]<3 && p.ecoRates[2]>0.34 && G.time<250) score+=40;
      if (p.opportunity?.magic && t>=10 && t<=13 && developed>=3 && (t!==12 || p.aiCasts)) score += 28*weights.divine;
      if (p.opportunity?.invest && t===17) score += 35*weights.training;
      if(p.opportunity && Number.isFinite(research(t))){
        const wait = max(0,research(t)-p.g)/max(0.1,income(p));
        const horizon = clamp((550-G.time)/400,0,1);
        if(t>=14) score += weights.payback * (horizon*45 - min(40,wait) - (p.opportunity.invest?0:35));
        if(t>=14 && t<17 && p.ecoRates) score += weights.incomeTrend * clamp((p.ecoRates[t-14]-0.4)*60,-30,40);
        if(t>=10 && t<=13 && p.opportunity.magic) score += weights.reserve * (wait<12?30:-20);
      }
      if (Number.isFinite(research(t)))
        choices.push({ t, score, cost: research(t) });
    };
    const spec = [6, 7, 8, 9].filter((t) => p.levels[t] >= 0);
    const coreLevels = p.levels.slice(0, 6).reduce((n, l) => n + max(0, l), 0);
    // A creature-led army can also be ready for infrastructure and powers.
    const developed = coreLevels + (p.opportunity ? max(0,p.levels[battle.primary]) : 0);
    for (let t = 0; t < 10; t++) {
      const l = p.levels[t];
      const use = own.filter((u) => u.t === t && !u.summoned).length;
      const suitable = en.filter(
        (u) => u.t < 6 && counters[u.t].includes(t),
      ).length;
      const need = modern
        ? lanes.reduce(
            (n, v) =>
              n +
              (v.q
                ? (max(0, v.b - v.a) *
                    min(12, max(0, aiAffinity(p, t, max(0, l), v)))) /
                  12
                : 0),
            0,
          )
        : 0;
      const demand = modern ? min(16, need * 0.6) : 0;
      const usage =
        modern && G.time > 30
          ? min(
              18,
              (p.matchStats.trained[t] /
                max(
                  1,
                  p.matchStats.trained.reduce((x, y) => x + y, 0),
                )) *
                35,
            )
          : 0;
      if (l < 0) {
        if (t === 3)
          add(
            t,
            27 +
              (p.path === 1 ? 15 : 0) +
              (open.length >= 3 && G.time > 55 && p.faith ? 45 : 0) +
              (modern && p.strategy === 1 ? 12 : 0),
          );
        if (t === 4)
          add(
            t,
            45 +
              demand +
              min(30, suitable * 7) +
              (focus === t ? 10 : 0) +
              (swordPressure ? 38 : 0) +
              (p.f === 1 && coreLevels >= 1 ? 15 : 0),
          );
        if (t === 5)
          add(
            t,
            35 +
              demand +
              min(15, suitable * 5) +
              (focus === t ? 9 : 0) +
              (heavyCounter ? 55 : mythThreat >= 2 ? 25 : 0),
          );
        if (t >= 6)
          add(
            t,
            (spec.length === 0
              ? coreLevels >= (p.f === 1 ? 1 : 2)
                ? 79
                : 40
              : G.time >= 140 && spec.length < 2
                ? modern
                  ? 65
                  : 55
                : G.time >= 250
                  ? modern
                    ? 48
                    : 42
                  : 25) -
              (t - 6) * 1.5 +
              (t === 6 ? 5 : 0) +
              (modern ? demand * 0.65 : 0) -
              research(t) * 0.12,
          );
      } else {
        let value =
          30 +
          demand * 0.5 +
          usage +
          min(16, use * 5) +
          min(12, suitable * 3) +
          (t === primary ? 17 : 0) +
          (t === focus && focus !== 2 ? 8 : 0);
        if (t === 3) value -= 14;
        if (t >= 6)
          value += 18 + (l === 0 ? 12 : 0) + (p.f === 1 && t === 6 ? 10 : 0);
        if (l === 1 || l === 2) value += 8;
        if (t === 4 && swordPressure) value += 24;
        if (modern && t === 2 && armoredThreat >= 2)
          value += min(20, armoredThreat * 5);
        if (l === 3) value += 13;
        if (!use && t !== primary && t !== focus && t < 6) value -= 16;
        add(t, value - research(t) * 0.12);
      }
    }
    if (p.f === 7) {
      if (G.time > 40)
        for (let i = 0; i < 3; i++)
          if (p.paths[i] < 10) {
            const rate = p.ecoRates?.[i] ?? [0.25, 0.1, 0.18][i];
            if (rate > 0)
              add(
                14 + i,
                42 +
                  min(53, rate * 95) -
                  p.paths[i] * 15 +
                  (p.paths[i] === 0 ? 15 : 0),
              );
          }
      if (G.time > 260 && p.levels[9] < 0 && own.length >= 3) add(9, 112);
    } else if (p.strategy != null && p.faith < maxFaithLevel) {
      const reward = p.path < 0 ? p.strategy : p.path;
      const future =
        reward === 0
          ? 0.25
          : reward === 1
            ? p.tributePotential / max(25, G.time)
            : (2 * p.kills) / max(25, G.time);
      if (modern) {
        const cost = research(path),
          rate = p.ecoRates[reward];
        const progress = abs(G.bar - 50) / 50;
        const horizon = max(
          35,
          (1 - progress) * 420 + max(0, 210 - G.time) * 0.45,
        );
        const ratio = (rate * horizon) / cost;
        // Buy a profitable investment, not all ten levels regardless of battlefield pressure.
        const danger = (s ? G.bar : 100 - G.bar) >= 76;
        if (!danger && (p.faith === 0 || ratio > 0.68)) {
          add(
            path,
            (p.faith === 0 ? 58 : 42) +
              min(55, ratio * 26) -
              min(22, cost * 0.042) +
              (coreLevels >= 1 && p.faith === 0 ? 18 : 0) +
              (!p.faith && G.time < 100 ? 7 : 0),
          );
        }
      } else if (p.faith < 3) {
        add(
          path,
          58 +
            min(27, future * 33) -
            p.faith * 12 -
            (G.time > 300 ? 18 : 0) +
            (!p.faith && coreLevels >= 1 ? 33 : 0),
        );
      } else {
        const cost = research(path);
        const remaining = max(
          45,
          300 * (1 - abs(G.bar - 50) / 50) + max(0, 240 - G.time) * 0.4,
        );
        const payback = (future * remaining) / cost;
        if (payback >= 0.75)
          add(path, 32 + min(54, payback * 26) - min(20, cost * 0.055));
      }
    }
    add(
      11,
      (spec.length ? 42 : 18) + (p.f === 2 || p.f === 3 || p.f === 5 ? 10 : 0),
    );
    add(
      10,
      developed >= 3 && G.time > 125 ? 81 + (G.time > 210 ? 24 : 0) : 28,
    );
    add(
      12,
      p.aiCasts >= 2 ? (modern ? 51 + min(12, p.aiCasts * 1.4) : 49) : 10,
    );
    add(13, p.aiUlts >= 1 ? 54 : 12);
    if (developed >= 2 && (s ? G.bar : 100 - G.bar) < 76 && p.barracks < maxBarracks) {
      const basic = (p.recentTraining || []).filter(t => t < 6).length;
      add(17, 56 + min(40, G.time / 8) + basic * 2 - 5 * p.barracks);
    }
    if (
      !choices.some((c) => c.t === p.saveFor) ||
      p.saveFor == null ||
      (swordPressure && p.levels[4] < 0 && coreLevels > 0 && p.g >= price(p, 4))
    ) {
      choices.sort((a, b) => b.score - a.score);
      if (coreLevels === 0 && p.g >= price(p, 0)) choices.unshift({ t: 0 });
      p.saveFor = choices[0]?.t;
    }
    if (modern) {
      const current = choices.find((c) => c.t === p.saveFor);
      const challenger = choices
        .filter((c) => c.cost <= p.g)
        .sort((a, b) => b.score - a.score)[0];
      if (p.aiSavingFor !== p.saveFor) {
        p.aiSavingFor = p.saveFor;
        p.aiSavingSince = G.time;
      }
      if (
        challenger &&
        current &&
        challenger.t !== current.t &&
        current.cost > p.g &&
        (challenger.score > current.score + 22 ||
          (G.time - p.aiSavingSince > 24 &&
            challenger.score >= current.score - 6))
      ) {
        p.saveFor = challenger.t;
        p.aiSavingFor = challenger.t;
        p.aiSavingSince = G.time;
      }
    }
    if (
      modern &&
      battle.mass &&
      p.levels[battle.counter] < 0 &&
      p.levels[battle.primary] >= 2 &&
      choices.some((c) => c.t === battle.counter) &&
      p.g >= price(p, battle.counter)
    )
      p.saveFor = battle.counter;
    const bank =
      p.ult &&
      p.cd[1] <= 0 &&
      G.time > 125 &&
      (p.f === 1
        ? en.some((u) => ratio(u) <= divine.judge[p.div[2]] / 100)
        : p.f === 4
          ? own.length >= 3
          : en.length >= 3);
    if (bank && p.lastUltSave == null) p.lastUltSave = G.time;
    if(p.rlTarget>=0&&!p.rlBought&&Number.isFinite(research(p.rlTarget)))p.saveFor=p.rlTarget;
    if (!bank) p.lastUltSave = null;
    if (
      p.saveFor != null &&
      (!bank ||
        p.g >= research(p.saveFor) + spellCost(p.f, 1) ||
        G.time - p.lastUltSave > 25) &&
      buy(G, s, p.saveFor)
    ) {
      if(p.rlTarget===p.saveFor)p.rlBought=true;
      p.saveFor = null;
    }
  }
  const margin = s ? G.bar : 100 - G.bar;
  // Estimate the effective impact on living, engaged units, not just their count.
  const impact = (v) => {
    const engaged = v.army.filter((a) =>
      v.foes.some((b) => abs(a.x - b.x) < max(a.r, b.r) + 170),
    );
    const near = v.foes.filter((b) => eta(b) < 8);
    const danger = modern && near.length && !v.army.length ? 1.22 : 1;
    if (p.f === 0) {
      const target = v.foes.filter(u=>!u.wrap && !u.spirit && !(u.flightUntil>G.time)).sort((a, b) => b.hp - a.hp)[0];
      return target
        ? min(target.hp, divine.bolt[p.div[1]]) *
            (target.hp <= divine.bolt[p.div[1]] ? 1.3 : 1) *
            (engaged.length || near.length ? danger : 0.45)
        : 0;
    }
    if (p.f === 1)
      return v.q &&
        eta(v.q) > 1 &&
        eta(v.q) < (modern ? 14 : 10) &&
        v.b > v.a + (modern ? 2.5 : 5)
        ? 125 + min(55, v.b * 4)
        : 0;
    if (p.f === 2)
      return engaged.reduce(
        (n, u) =>
          n + min(u.hp, 100) * 0.85 + (modern ? (u.d / u.rate) * 0.45 : 0),
        0,
      );
    if (p.f === 7)
      return v.q ? 60 + 90 / (1 + eta(v.q) / 5) + v.foes.length * 10 : 0;
    if (p.f === 6) return v.foes.length * 45 + (v.q && eta(v.q) < 6 ? 70 : 0);
    if (p.f === 3) return engaged.length * 85;
    if (p.f === 4) {
      if (p.div[1] === 4) return engaged.length * 105;
      const sacrifice = v.army
        .filter((u) => !u.summoned && u.t < 6)
        .sort(weakest)[0];
      const beneficiaries = engaged.filter((u) => u !== sacrifice);
      return sacrifice && beneficiaries.length >= 1 && v.army.length >= 2
        ? max(
            0,
            beneficiaries.reduce(
              (n, u) =>
                n +
                ((8 * u.d) / u.rate) * (p.div[1] ? 0.8 : 0.6) +
                min(100, u.hp) * 0.18,
              0,
            ) -
              min(sacrifice.hp, sacrifice.h * 0.25) * 0.4,
          )
        : 0;
    }
    return v.foes.reduce(
      (n, u) =>
        n +
        min(u.hp, p.div[1] ? 92 : 66) *
          (engaged.length || near.length ? 1.3 : 0.6) *
          (modern && eta(u) < 5 ? 1.25 : 1),
      0,
    );
  };
  const impacts = lanes.map(impact);
  const spread = modern && p.div[1]===4 ? (p.f===2 || p.f===7 ? 1 : p.f===3 ? 0.5 : 0) : 0;
  const target = lanes
    .map((v,i) => ({ v, value: p.f===3 && !v.foes.length ? 0 :
      impacts[i]+spread*((impacts[i-1]||0)+(impacts[i+1]||0)) }))
    .sort((a, b) => b.value - a.value)[0];
  const urgent = margin >= 77 && target.v.q && eta(target.v.q) < 8;
  // Free tactical powers never compete with research or the ultimate reserve.
  // Require a worthwhile tactical situation, not a bank balance or arbitrary timer.
  const worthwhile = [90, 125, 75, 50, 100, 90, 85, 75][p.f];
  if (
    p.cd[0] <= 0 &&
    (p.f === 1
      ? p.fallen.length >= 4 ||
        (p.fallen.length >= 2 &&
          (!modern ||
            p.fallen.some(
              (b) =>
                lanes[b.lane].army.length ||
                lanes[b.lane].foes.some((v) => abs(v.x - b.x) < 175),
            ))) ||
        (modern &&
          p.fallen.some((b) =>
            lanes[b.lane].foes.some(
              (v) => eta(v) < 5 && (v.x - b.x) * dir(s) >= 0,
            ),
          ))
      : target.value >= clamp(weights.cast - weights.crowdCast * min(3,max(0,target.v.foes.length-1))*0.18,0.2,2.8) * (urgent ? worthwhile * 0.65 : worthwhile))
  ) {
    const prev = p.lane;
    p.lane = target.v.i;
    if (cast(G, s, 0)) {
      p.lastActive = G.time;
      p.aiCasts = (p.aiCasts || 0) + 1;
    }
    p.lane = prev;
  }
  const engagedCount = own.filter((u) =>
    en.some((v) => v.lane === u.lane && abs(v.x - u.x) < max(u.r, v.r) + 100),
  ).length;
  const ultValue =
    p.f === 7
      ? engagedCount >= 3 || en.some((v) => eta(v) < 3 && v.t >= 6)
      : p.f === 6
        ? own.filter((u) => !inStorm(p, u.lane, G.time)).length >= 3 &&
          engagedCount >= 1
        : p.f === 0
          ? lanes.filter((v) => v.q).length >= 3 || (!modern && en.length >= 7)
          : p.f === 1
            ? en.some((a) => ratio(a) <= divine.judge[p.div[2]] / 100)
            : p.f === 2
              ? lanes.filter((v) => v.q && v.b > v.a).length >= 3 ||
                margin >= 65
              : p.f === 3
                ? engagedCount >= 2 &&
                  en.length >= 3 &&
                  (!modern ||
                    lanes.filter((v) => v.q && v.army.length).length >= 2 ||
                    en.length >= 7)
                : p.f === 4
                  ? own.length >= 3 && (open.length > 0 || engagedCount >= 2)
                  : en.length >= 4 && (engagedCount >= 2 || margin >= 65);
  if (
    p.ult &&
    p.cd[1] <= 0 &&
    ultValue &&
    p.g >= spellCost(p.f, 1) &&
    (G.time >= 130 || margin >= 75)
  ) {
    if (p.f === 4) {
      // Choose the widest safe portal corridor when adjacent lanes are available.
      const radius = p.div[2] === 4 ? 1 : 0;
      const corridor = lanes.map((v) => ({
        i: v.i,
        score: lanes.reduce(
          (n, a) =>
            abs(a.i - v.i) > radius
              ? n
              : n + (a.q ? 1 : 4) + (a.i === v.i && !a.q ? 2 : 0),
          0,
        ),
      }));
      p.lane = corridor.sort(
        (a, b) => b.score - a.score || abs(a.i - p.lane) - abs(b.i - p.lane),
      )[0].i;
    }
    if (cast(G, s, 1)) {
      p.aiUlts = (p.aiUlts || 0) + 1;
      p.lastUltSave = null;
    }
  }
  if (dif > 0 && !p.policy) {
    for (const v of lanes) {
      v.foes = v.foes.filter(live);
      v.army = v.army.filter(live);
      v.q = v.foes[0];
    }
    smartOrder(G, s, lanes, eta, plan, dif);
    return;
  }
  if (p.t >= 6 && elapsed > 0) {
    if (!lanes[p.lane].q && def.b > 8 && !supportRole(p.f, p.t)) p.lane = def.i;
    if (supportRole(p.f, p.t) && !lanes[p.lane].army.some(isEscort)) p.t = 0;
    return;
  }
  let lane =
    open.length && def.score < 12 && Math.random() < (p.f === 2 ? 0.42 : 0.36)
      ? open[0]
      : def;
  if ((p.f === 0 || p.f === 4) && def.score < 9) {
    const formation = ranked.filter(
      (v) =>
        v.q &&
        v.army.some((u) => !u.summoned && u.hp > u.h * 0.35) &&
        v.a >= 3 &&
        v.a <= v.b + 6 &&
        eta(v.q) > 6,
    );
    if (formation.length && Math.random() < (p.f === 0 ? 0.32 : 0.2))
      lane = formation[0];
  }
  let q = lane.q,
    options = (
      q
        ? q.t >= 6
          ? q.r >= 120
            ? [4, 0, 5]
            : [5, 2]
          : counters[q.t]
        : [4, 3, 0, 2]
    ).filter((t) => p.levels[t] >= 0);
  if (!options.length) options = [0, 1, 2];
  if (q && options.includes(focus) && focus !== 2) options.push(focus);
  const select = (pool, score) =>
    pool
      .map((t) => ({ t, value: score(t) + Math.random() * 2 }))
      .sort((a, b) => b.value - a.value)[0].t;
  const matchup = (t) => {
    let value = q?.t === 0 && t === 4 ? 3.8 : q?.t === 0 && t === 5 ? 2.8 : 0;
    if (t === 2 && q && q.t !== 0 && p.f === 1 && lane.army.some(undead))
      value += 1.4;
    if (t === 2 && q && q.t !== 0 && p.f === 5 && (q.root || q.stun || q.slow))
      value += 1.5;
    if (
      t === 1 &&
      q &&
      p.f === 0 &&
      lane.army.length &&
      (q.t === 4 || q.t === 5)
    )
      value += 1;
    return value;
  };
  let t = select(
    options,
    (t) =>
      p.levels[t] * 1.3 + matchup(t) + (t === focus && focus !== 2 ? 0.6 : 0),
  );
  if (q && dif === 2 && eta(q) < 7) {
    let timed = options.filter((j) => productionTime(p, j) - elapsed < eta(q));
    if (timed.length) {
      t = select(
        timed,
        (j) =>
          p.levels[j] * 1.6 +
          matchup(j) +
          (j === focus && focus !== 2 ? 0.6 : 0),
      );
    } else if (eta(q) < 5) t = 0;
  }
  let specs = [6, 7, 8, 9].filter(
    (j) =>
      p.levels[j] >= 0 &&
      (!q || lane.a > 3 || productionTime(p, j) - elapsed < eta(q) - 1),
  );
  if (
    specs.length &&
    Math.random() <
      (p.f === 1 && specs.includes(6)
        ? 0.55
        : p.f === 3 && specs.includes(7) && lane.q && lane.q.r < 120
          ? 0.52
          : lane.foes.length >= 2
            ? 0.67
            : 0.3) &&
    def.score < 17
  ) {
    const best = specs.filter((j) => {
      if (!q) return stats(p.f, j).v >= 43;
      if (p.f === 2 && j === 7) return lane.army.some((v) => v.hp < v.h);
      if (p.f === 3 && j === 7) return lane.foes.some((v) => v.r < 120);
      if ((p.f === 4 && j === 8) || (p.f === 3 && j === 6))
        return lane.foes.some((v) => v.r >= 120);
      if (lane.foes.length > 1) return j >= 8 || (p.f === 0 && j === 6);
      return lane.a > 0 ? stats(p.f, j).r >= 120 : stats(p.f, j).r < 120;
    });
    const pool = best.length ? best : specs;
    t = select(pool, (t) => p.levels[t] * 1.4);
  }

  if (dif === 0 && Math.random() < 0.4) {
    t = floor(Math.random() * 3);
    lane = lanes[floor(Math.random() * 7)];
  }
  p.lane = p.portal?.until > G.time ? p.portal.lane : lane.i;
  if (elapsed < 3.8 || (q && eta(q) < 5) || (p.t === 3 && q)) p.t = t;
  if (dif > 0 && plan) {
    if (elapsed < 1.65) {
      const tactical =
        rushCounter && p.levels[4] >= 0
          ? 1
          : heavyCounter && p.levels[5] >= 0
            ? 4
            : plan;
      plannedOrder(G, s, lanes, def, eta, tactical);
    } else if (!(def.q && eta(def.q) < 5 && def.b > def.a + 7)) {
      p.t = actualType;
      p.lane = actualLane;
    }
  }
  // A cheap favour runner is useful only while the opponent concentrates elsewhere.
  if (
    dif > 0 &&
    plan &&
    p.levels[3] >= 0 &&
    elapsed < 1.65 &&
    open.length >= 3 &&
    rangeThreat >= 3 &&
    def.score < 10 &&
    Math.random() < 0.33
  ) {
    p.t = 3;
    p.lane = open[0].i;
  }
  if (supportRole(p.f, p.t) && !lanes[p.lane].army.some(isEscort)) p.t = 0;
}
return ai;
}
const mc6={"schema":"mc-options-1","engine":"7504c9c3a2c34010ddbf7e42bf74235144c24cfb1333dd67e4a857865fc9a8a8","general":{"0/openfront":[-1608.5,7392],
"0/openfront/wait2":[-1608.5,7392],
"0/openfront/0:0":[-1608.5,7392],
"0/openfront/1:0":[-1607.5,7389],
"0/openfront/2:0":[-1608.5,7392],
"0/openfront/3:1":[-1484,6679],
"0/openfront/4:1":[-1608.5,7392],
"0/openrange":[-287,2016],
"0/openrange/wait2":[-287,2016],
"0/openrange/0:0":[-287,2016],
"0/openrange/1:0":[-286,2015],
"0/openrange/2:0":[-287,2016],
"0/openrange/3:1":[-236,1851],
"0/openrange/4:1":[-287,2016],
"0/openfront/3:0":[-124.5,713],
"0/openrange/3:0":[-51,165],
"0/openfront/1:1":[-1,3],
"0/openrange/1:1":[-1,1],
"1/flank":[-15.5,814],
"1/flank/wait0":[-15.5,814],
"1/flank/0:0":[-11,574],
"1/flank/1:0":[-7,528],
"1/flank/2:1":[-1,205],
"1/flank/3:0":[-10.5,557],
"1/flank/4:1":[-15.5,761],
"1/path2":[21,691],
"1/path2/wait0":[14,201],
"1/path2/0:0":[15.5,484],
"1/path2/1:0":[12,438],
"1/path2/2:1":[0,129],
"1/path2/3:0":[18.5,492],
"1/path2/4:1":[21,643],
"1/path1":[-39.5,587],
"1/path1/wait0":[-15.5,223],
"1/path1/0:0":[-25.5,403],
"1/path1/1:0":[-20,379],
"1/path1/2:1":[-12,138],
"1/path1/3:0":[-31.5,385],
"1/path1/4:1":[-40.5,555],
"1/barracks":[-1,802],
"1/barracks/wait0":[2,241],
"1/barracks/0:0":[-5.5,562],
"1/barracks/1:0":[0.5,524],
"1/barracks/2:1":[-2.5,186],
"1/barracks/3:0":[10,538],
"1/barracks/4:1":[-1,738],
"1/upgraderange":[1.5,191],
"1/upgraderange/wait2":[1,123],
"1/upgraderange/0:0":[0.5,155],
"1/upgraderange/1:1":[2,72],
"1/upgraderange/2:0":[1.5,191],
"1/upgraderange/3:1":[-1,44],
"1/upgraderange/4:1":[1.5,149],
"1/combine":[10,830],
"1/combine/wait0":[10,830],
"1/combine/0:0":[-4,613],
"1/combine/1:1":[2.5,283],
"1/combine/2:0":[3.5,619],
"1/combine/3:1":[3.5,274],
"1/combine/4:1":[14,778],
"1/flank/1:1":[-8.5,286],
"1/flank/2:0":[-14.5,609],
"1/flank/3:1":[-5,257],
"1/alternate":[28,812],
"1/alternate/wait0":[28,812],
"1/alternate/0:0":[22.5,580],
"1/alternate/1:1":[15,305],
"1/alternate/2:0":[16,627],
"1/alternate/3:1":[6,276],
"1/alternate/4:1":[34,760],
"1/powers":[-39,825],
"1/powers/wait2":[-7,193],
"1/powers/0:0":[-23,610],
"1/powers/1:0":[-27.5,542],
"1/powers/2:1":[-0.5,213],
"1/powers/3:1":[-6,263],
"1/powers/4:1":[-39,771],
"1/upgradefront":[-5.5,591],
"1/upgradefront/wait2":[-4.5,383],
"1/upgradefront/0:0":[-5,386],
"1/upgradefront/1:0":[-0.5,392],
"1/upgradefront/2:1":[-5,178],
"1/upgradefront/3:1":[0,215],
"1/upgradefront/4:1":[-5.5,588],
"1/alternate/1:0":[13,507],
"1/alternate/2:1":[12,185],
"1/openfront":[-442.5,1602],
"1/openfront/wait2":[-374,1381],
"1/openfront/0:0":[-333,1179],
"1/openfront/1:0":[-302.5,1093],
"1/openfront/2:0":[-360,1243],
"1/openfront/3:0":[-306,1138],
"1/openfront/4:1":[-399.5,1483],
"1/powers/2:0":[-38.5,612],
"1/powers/3:0":[-33,562],
"1/barracks/wait2":[-4,130],
"1/barracks/2:0":[1.5,616],
"1/alternate/3:0":[22,536],
"1/openrange":[-142.5,416],
"1/openrange/wait2":[-133.5,389],
"1/openrange/0:0":[-92,261],
"1/openrange/1:0":[-67,221],
"1/openrange/2:0":[-115.5,334],
"1/openrange/3:0":[-87.5,254],
"1/openrange/4:1":[-132.5,389],
"1/powers/wait1":[-18,444],
"1/basic":[-44.5,741],
"1/basic/wait1":[-18.5,336],
"1/basic/0:0":[-39,537],
"1/basic/1:0":[-20.5,491],
"1/basic/2:0":[-37.5,572],
"1/basic/3:0":[-21,503],
"1/basic/4:1":[-36.5,687],
"1/upgradefront/wait1":[-1,203],
"1/openfront/0:-1":[-73,194],
"1/openfront/1:1":[-140,509],
"1/openfront/3:1":[-136.5,464],
"1/path0":[-13.5,653],
"1/path0/wait1":[-7,334],
"1/path0/0:-1":[-7,114],
"1/path0/1:1":[-0.5,213],
"1/path0/2:0":[-7.5,477],
"1/path0/3:1":[-5.5,200],
"1/path0/4:1":[-14.5,617],
"1/defend":[-28,802],
"1/defend/wait0":[-28,802],
"1/defend/0:-1":[-12,135],
"1/defend/1:1":[-11,282],
"1/defend/2:0":[-32.5,629],
"1/defend/3:1":[-6.5,253],
"1/defend/4:1":[-23,765],
"1/combine/0:-1":[5,105],
"1/flank/0:1":[-3,124],
"1/openfront/0:1":[-36.5,229],
"1/alternate/0:1":[10.5,119],
"1/openhelp":[-28.5,395],
"1/openhelp/wait2":[-17.5,285],
"1/openhelp/0:1":[-4,68],
"1/openhelp/1:0":[-16.5,271],
"1/openhelp/2:0":[-22.5,287],
"1/openhelp/3:0":[-22.5,274],
"1/openhelp/4:1":[-26.5,384],
"1/openhelp/wait1":[-8,100],
"1/openfront/wait1":[-47.5,179],
"1/path0/1:0":[-13,440],
"1/defend/1:0":[-17,520],
"1/combine/1:0":[7.5,547],
"1/basic/wait2":[-14.5,298],
"1/basic/3:1":[-23.5,238],
"1/openhelp/0:0":[-18,263],
"1/openhelp/3:1":[-6,121],
"1/powers/1:1":[-11.5,283],
"1/openhelp/1:1":[-12,124],
"1/openhelp/2:1":[-6,108],
"1/basic/1:1":[-24,250],
"1/basic/2:1":[-7,169],
"1/defend/0:0":[-18,541],
"1/defend/2:1":[4.5,173],
"1/openfront/wait0":[-21,42],
"1/powers/wait0":[-14,188],
"1/basic/wait0":[-11.5,107],
"1/path2/2:0":[21,562],
"1/barracks/wait1":[1,431],
"1/barracks/1:1":[-1.5,278],
"1/barracks/3:1":[-11,264],
"1/defend/3:0":[-21.5,549],
"1/path2/wait2":[-1,120],
"1/powers/0:1":[-7,110],
"1/path1/0:1":[-3.5,106],
"1/path1/2:0":[-27.5,449],
"1/path1/3:1":[-8,202],
"1/defend/0:1":[2,126],
"1/openrange/0:1":[-5.5,57],
"1/openrange/3:1":[-55,162],
"1/path2/0:-1":[-3,112],
"1/path2/3:1":[2.5,199],
"1/powers/0:-1":[-9,105],
"1/path1/0:-1":[-10.5,78],
"1/path2/1:1":[9,253],
"1/path1/1:1":[-19.5,208],
"1/openrange/1:1":[-75.5,195],
"1/combine/3:0":[6.5,556],
"1/openhelp/0:-1":[-6.5,64],
"1/basic/0:1":[2.5,115],
"1/path2/0:1":[8.5,95],
"1/path1/wait2":[-1.5,73],
"1/upgradefront/1:1":[-5,199],
"1/upgradefront/2:0":[-0.5,413],
"1/path2/wait1":[8,370],
"1/upgradefront/3:0":[-5.5,376],
"1/path1/wait1":[-22.5,291],
"1/openrange/0:-1":[-45,98],
"1/openfront/2:1":[-82.5,359],
"1/combine/2:1":[6.5,211],
"1/path1/4:0":[1,32],
"1/barracks/4:0":[0,64],
"1/openfront/4:0":[-43,119],
"1/basic/4:0":[-8,54],
"1/combine/4:0":[-4,52],
"1/upgraderange/wait0":[0,9],
"1/upgraderange/3:0":[2.5,147],
"1/upgraderange/4:0":[0,42],
"1/path2/4:0":[0,48],
"1/path0/wait0":[-8.5,202],
"1/path0/0:1":[-2,91],
"1/path0/2:1":[-6,176],
"1/path0/3:0":[-8,453],
"1/barracks/0:-1":[-10.5,121],
"1/flank/0:-1":[-1.5,116],
"1/flank/4:0":[0,53],
"1/path0/4:0":[1,36],
"1/path0/0:0":[-4.5,448],
"1/upgradefront/0:-1":[-1.5,113],
"1/upgraderange/1:0":[-0.5,119],
"1/barracks/0:1":[15,119],
"1/alternate/0:-1":[-5,113],
"1/path0/wait2":[2,117],
"1/openrange/2:1":[-27,82],
"1/upgraderange/0:1":[0,25],
"1/upgraderange/wait1":[0.5,59],
"1/basic/0:-1":[-8,89],
"1/combine/0:1":[9,112],
"1/upgradefront/0:1":[1,92],
"1/powers/4:0":[0,54],
"1/alternate/4:0":[-6,52],
"1/openrange/wait0":[-1,5],
"2/basic":[-1,338],
"2/basic/wait0":[-3,188],
"2/basic/0:0":[-6,58],
"2/basic/1:0":[5,229],
"2/basic/2:0":[5,236],
"2/basic/3:0":[4.5,220],
"2/basic/4:1":[-3.5,325],
"2/openfront":[-93,754],
"2/openfront/wait0":[-27.5,191],
"2/openfront/0:0":[-26,148],
"2/openfront/1:0":[-63.5,517],
"2/openfront/2:0":[-50.5,507],
"2/openfront/3:0":[-55,472],
"2/openfront/4:1":[-92.5,726],
"2/flank":[4,414],
"2/flank/wait0":[4,414],
"2/flank/0:0":[-4.5,76],
"2/flank/1:0":[3.5,298],
"2/flank/2:0":[4.5,294],
"2/flank/3:0":[1.5,274],
"2/flank/4:1":[5,397],
"2/path1":[-13,189],
"2/path1/wait0":[-10,137],
"2/path1/0:0":[-5,32],
"2/path1/1:0":[-11,139],
"2/path1/2:0":[-9,136],
"2/path1/3:0":[-11,124],
"2/path1/4:1":[-12,177],
"2/openhelp":[1,143],
"2/openhelp/wait0":[2,54],
"2/openhelp/0:0":[-1,24],
"2/openhelp/1:1":[-3,58],
"2/openhelp/2:0":[1,94],
"2/openhelp/3:0":[1,83],
"2/openhelp/4:1":[4,136],
"2/path0":[-1,243],
"2/path0/wait0":[-1,153],
"2/path0/0:0":[-2,50],
"2/path0/1:1":[-3,78],
"2/path0/2:0":[0,142],
"2/path0/3:0":[4,126],
"2/path0/4:1":[-1,237],
"2/alternate":[1.5,362],
"2/alternate/wait0":[1.5,362],
"2/alternate/0:0":[4,60],
"2/alternate/1:1":[-3.5,103],
"2/alternate/2:0":[1.5,256],
"2/alternate/3:0":[3.5,223],
"2/alternate/4:1":[2,348],
"2/powers":[-3.5,359],
"2/powers/wait0":[2,230],
"2/powers/0:0":[-6.5,71],
"2/powers/1:1":[1.5,109],
"2/powers/2:0":[-5,254],
"2/powers/3:0":[-3,237],
"2/powers/4:1":[-1.5,339],
"2/openhelp/0:-1":[2,58],
"2/openhelp/1:0":[4,85],
"2/path0/0:-1":[0,96],
"2/path0/1:0":[2,165],
"2/alternate/0:-1":[-1.5,156],
"2/alternate/1:0":[5,259],
"2/powers/0:-1":[0,137],
"2/powers/1:0":[-5,250],
"2/basic/0:1":[8,135],
"2/basic/2:1":[-6,102],
"2/openfront/0:1":[-23.5,296],
"2/openfront/2:1":[-42.5,247],
"2/flank/0:1":[4,170],
"2/flank/2:1":[-0.5,120],
"2/path1/0:1":[-3,98],
"2/path1/2:1":[-4,53],
"2/path1/0:-1":[-5,59],
"2/path1/1:1":[-2,50],
"2/path1/3:1":[-2,65],
"2/openfront/wait1":[-24.5,150],
"2/openfront/0:-1":[-43.5,310],
"2/openfront/1:1":[-29.5,237],
"2/openfront/3:1":[-38,282],
"2/powers/3:1":[-0.5,122],
"2/path2":[2,339],
"2/path2/wait0":[3,209],
"2/path2/0:-1":[0,116],
"2/path2/1:1":[-0.5,92],
"2/path2/2:0":[2.5,245],
"2/path2/3:1":[3,115],
"2/path2/4:1":[1,323],
"2/path0/0:1":[1,97],
"2/path0/2:1":[-1,101],
"2/openrange":[-23,185],
"2/openrange/wait2":[-21,119],
"2/openrange/0:1":[-8.5,59],
"2/openrange/1:1":[-5.5,60],
"2/openrange/2:1":[-7,47],
"2/openrange/3:0":[-18,116],
"2/openrange/4:1":[-24.5,178],
"2/upgradefront":[11.5,326],
"2/upgradefront/wait2":[9.5,271],
"2/upgradefront/0:1":[3,120],
"2/upgradefront/1:1":[3,114],
"2/upgradefront/2:1":[3,117],
"2/upgradefront/3:0":[5,183],
"2/upgradefront/4:1":[11.5,318],
"2/openrange/1:0":[-17.5,125],
"2/openrange/2:0":[-16,138],
"2/upgradefront/1:0":[8.5,212],
"2/upgradefront/2:0":[8.5,209],
"2/openfront/wait2":[-41,413],
"2/path2/1:0":[2.5,247],
"2/path2/3:0":[-1,224],
"2/defend":[-2,429],
"2/defend/wait0":[-2,429],
"2/defend/0:1":[4,158],
"2/defend/1:0":[4.5,302],
"2/defend/2:0":[-0.5,304],
"2/defend/3:1":[3,166],
"2/defend/4:1":[-3,403],
"2/openhelp/wait2":[-3,47],
"2/openhelp/0:1":[0,61],
"2/openhelp/3:1":[0,60],
"2/flank/3:1":[2.5,140],
"2/path2/0:1":[6,149],
"2/basic/wait1":[-1.5,85],
"2/basic/3:1":[-5.5,118],
"2/upgradefront/0:0":[3.5,51],
"2/upgradefront/3:1":[6.5,143],
"2/barracks":[1.5,363],
"2/barracks/wait0":[3.5,231],
"2/barracks/0:0":[0.5,74],
"2/barracks/1:0":[2.5,248],
"2/barracks/2:0":[2.5,247],
"2/barracks/3:0":[-2,225],
"2/barracks/4:1":[2,342],
"2/defend/0:0":[-6,83],
"2/defend/3:0":[-5,263],
"2/combine":[1.5,369],
"2/combine/wait0":[1.5,369],
"2/combine/0:1":[4,149],
"2/combine/1:1":[-2,106],
"2/combine/2:1":[7,124],
"2/combine/3:1":[-2,129],
"2/combine/4:1":[0.5,345],
"2/path0/wait2":[-2,35],
"2/path0/3:1":[-5,117],
"2/combine/0:-1":[-2,163],
"2/combine/1:0":[3.5,263],
"2/combine/2:0":[-5.5,245],
"2/openrange/wait0":[-4,32],
"2/openrange/0:-1":[-8.5,85],
"2/openrange/3:1":[-5,69],
"2/upgradefront/0:-1":[5,155],
"2/combine/3:0":[3.5,240],
"2/openrange/wait1":[2,34],
"2/powers/0:1":[3,151],
"2/path2/2:1":[-0.5,94],
"2/alternate/2:1":[0,106],
"2/alternate/3:1":[-2,139],
"2/path2/wait1":[-2,80],
"2/path0/wait1":[2,55],
"2/alternate/0:1":[-1,146],
"2/powers/wait1":[-0.5,81],
"2/path1/wait1":[-1,38],
"2/powers/wait2":[-5,48],
"2/powers/2:1":[1.5,105],
"2/barracks/wait2":[3,43],
"2/barracks/0:-1":[1,144],
"2/barracks/1:1":[-1,115],
"2/barracks/2:1":[-1,116],
"2/combine/4:0":[1,24],
"2/barracks/0:1":[0,145],
"2/barracks/4:0":[-0.5,21],
"2/defend/4:0":[1,26],
"2/flank/4:0":[-1,17],
"2/defend/0:-1":[0,188],
"2/flank/0:-1":[4.5,168],
"2/barracks/3:1":[3.5,138],
"2/flank/1:1":[0.5,116],
"2/combine/0:0":[-0.5,57],
"2/upgradefront/wait1":[1,46],
"2/basic/1:1":[-6,109],
"2/defend/2:1":[-1.5,125],
"2/defend/1:1":[-6.5,127],
"2/path2/0:0":[-4,74],
"2/openrange/0:0":[-6,41],
"2/basic/0:-1":[-3,145],
"2/upgradefront/4:0":[0,8],
"2/openhelp/4:0":[-3,7],
"2/path2/4:0":[1,16],
"2/barracks/wait1":[-5,89],
"2/upgraderange":[4,81],
"2/upgraderange/wait1":[0,9],
"2/upgraderange/0:1":[4,56],
"2/upgraderange/1:1":[1,8],
"2/upgraderange/2:0":[6,72],
"2/upgraderange/3:0":[4,65],
"2/upgraderange/4:1":[5,73],
"2/upgraderange/wait2":[3,67],
"2/upgraderange/0:-1":[0,14],
"2/upgraderange/1:0":[3,73],
"2/openhelp/2:1":[0,49],
"2/openhelp/wait1":[2,42],
"2/upgradehelp":[5,34],
"2/upgradehelp/wait2":[1,6],
"2/upgradehelp/0:-1":[3,14],
"2/upgradehelp/1:0":[4,24],
"2/upgradehelp/2:1":[2,9],
"2/upgradehelp/3:1":[3,13],
"2/upgradehelp/4:1":[5,33],
"2/path2/wait2":[1,50],
"2/upgraderange/0:0":[0,11],
"2/upgraderange/3:1":[0,16],
"2/basic/wait2":[3.5,65],
"2/upgradehelp/wait0":[3,14],
"2/upgradefront/wait0":[1,9],
"1/defend/4:0":[-5,37],
"1/openrange/4:0":[-10,27],
"1/openrange/wait1":[-8,22],
"3/basic":[-6,249],
"3/basic/wait2":[-3.5,78],
"3/basic/0:0":[1,44],
"3/basic/1:0":[-5,179],
"3/basic/2:0":[-0.5,151],
"3/basic/3:0":[-2.5,123],
"3/basic/4:1":[-4,242],
"3/path1":[-1,138],
"3/path1/wait2":[-2,20],
"3/path1/0:0":[1,20],
"3/path1/1:0":[0,94],
"3/path1/2:0":[-1,89],
"3/path1/3:0":[0,65],
"3/path1/4:1":[-1,135],
"3/upgradehelp":[3,77],
"3/upgradehelp/wait2":[4,28],
"3/upgradehelp/0:0":[0,15],
"3/upgradehelp/1:0":[0,47],
"3/upgradehelp/2:0":[1,53],
"3/upgradehelp/3:0":[2,35],
"3/upgradehelp/4:1":[3,74],
"3/barracks":[0,258],
"3/barracks/wait2":[-2,55],
"3/barracks/0:0":[-1,50],
"3/barracks/1:0":[-1,180],
"3/barracks/2:0":[1.5,166],
"3/barracks/3:0":[2,123],
"3/barracks/4:1":[0,249],
"3/combine":[-6,278],
"3/combine/wait0":[-6,278],
"3/combine/0:0":[-0.5,51],
"3/combine/1:0":[-5,207],
"3/combine/2:0":[-5,185],
"3/combine/3:1":[-0.5,134],
"3/combine/4:1":[-4,269],
"3/openrange":[-11.5,101],
"3/openrange/wait0":[-3,13],
"3/openrange/0:0":[-5,14],
"3/openrange/1:0":[-6,70],
"3/openrange/2:0":[-9,68],
"3/openrange/3:1":[-3.5,46],
"3/openrange/4:1":[-11.5,100],
"3/basic/wait0":[-2,77],
"3/basic/3:1":[-3.5,126],
"3/flank":[-5,254],
"3/flank/wait0":[-5,254],
"3/flank/0:0":[-4.5,41],
"3/flank/1:0":[-5,188],
"3/flank/2:0":[-4,163],
"3/flank/3:1":[-7.5,130],
"3/flank/4:1":[-6,246],
"3/combine/1:1":[-1,71],
"3/combine/2:1":[-1,93],
"3/openrange/wait2":[-7,64],
"3/openrange/1:1":[-5.5,31],
"3/openrange/2:1":[-2.5,33],
"3/basic/1:1":[-1,70],
"3/basic/2:1":[-5.5,98],
"3/flank/1:1":[0,66],
"3/flank/2:1":[-1,91],
"3/combine/3:0":[-5.5,144],
"3/barracks/wait1":[2,78],
"3/barracks/1:1":[1,78],
"3/path1/wait1":[1,46],
"3/path1/1:1":[-1,44],
"3/openfront":[-56.5,396],
"3/openfront/wait2":[-25,230],
"3/openfront/0:0":[-8,60],
"3/openfront/1:1":[-10.5,112],
"3/openfront/2:0":[-33.5,245],
"3/openfront/3:0":[-27,184],
"3/openfront/4:1":[-56.5,389],
"3/powers":[-12.5,266],
"3/powers/wait1":[-2,76],
"3/powers/0:-1":[-5,99],
"3/powers/1:0":[-11.5,194],
"3/powers/2:0":[-10,171],
"3/powers/3:0":[-8,118],
"3/powers/4:1":[-10.5,255],
"3/upgraderange":[-10,117],
"3/upgraderange/wait2":[2,60],
"3/upgraderange/0:-1":[-3,30],
"3/upgraderange/1:0":[-6,93],
"3/upgraderange/2:0":[-7,83],
"3/upgraderange/3:0":[-6,67],
"3/upgraderange/4:1":[-10,115],
"3/path2":[8.5,190],
"3/path2/wait1":[2,51],
"3/path2/0:-1":[4.5,83],
"3/path2/1:0":[7,133],
"3/path2/2:0":[7.5,134],
"3/path2/3:0":[5,91],
"3/path2/4:1":[9,189],
"3/flank/0:-1":[3,96],
"3/flank/3:0":[2.5,124],
"3/openrange/wait1":[-1.5,24],
"3/openrange/0:1":[-5,43],
"3/openrange/3:0":[-8,55],
"3/alternate":[-2,258],
"3/alternate/wait0":[-2,258],
"3/alternate/0:1":[2,124],
"3/alternate/1:0":[1,184],
"3/alternate/2:1":[1,83],
"3/alternate/3:0":[-3,127],
"3/alternate/4:1":[-2,249],
"3/basic/0:1":[-1,107],
"3/path1/wait0":[0,72],
"3/path1/0:1":[-1,60],
"3/path1/2:1":[0,49],
"3/basic/0:-1":[-6,98],
"3/path1/0:-1":[-1,58],
"3/upgradefront":[0.5,251],
"3/upgradefront/wait0":[0,36],
"3/upgradefront/0:-1":[4.5,95],
"3/upgradefront/1:0":[4.5,178],
"3/upgradefront/2:0":[-1.5,187],
"3/upgradefront/3:0":[2,117],
"3/upgradefront/4:1":[-0.5,245],
"3/path2/wait0":[6,85],
"3/openfront/0:1":[-24,170],
"3/combine/0:1":[-6,126],
"3/upgradehelp/0:1":[0,33],
"3/upgradehelp/1:1":[3,30],
"3/openfront/1:0":[-46,284],
"3/openfront/3:1":[-29.5,212],
"3/upgradehelp/wait1":[-2,24],
"3/upgradehelp/3:1":[1,42],
"3/basic/wait1":[-0.5,94],
"3/upgradefront/wait2":[0.5,187],
"3/defend":[-13,251],
"3/defend/wait0":[-13,251],
"3/defend/0:-1":[-5,93],
"3/defend/1:0":[-5,175],
"3/defend/2:0":[-12,171],
"3/defend/3:1":[-5.5,136],
"3/defend/4:1":[-12,245],
"3/openfront/wait1":[-16.5,99],
"3/openfront/0:-1":[-24.5,166],
"3/upgradehelp/wait0":[1,25],
"3/upgradehelp/0:-1":[3,29],
"3/barracks/wait0":[0,125],
"3/barracks/0:1":[1.5,106],
"3/barracks/2:1":[-1.5,92],
"3/barracks/3:1":[-2,135],
"3/alternate/3:1":[1,131],
"3/upgraderange/wait0":[-8,41],
"3/upgraderange/2:1":[-3,34],
"3/path0":[-0.5,142],
"3/path0/wait0":[-1.5,66],
"3/path0/0:-1":[0,60],
"3/path0/1:0":[0.5,101],
"3/path0/2:1":[-4.5,56],
"3/path0/3:0":[2,72],
"3/path0/4:1":[-1.5,138],
"3/path2/wait2":[0.5,54],
"3/path2/0:1":[3.5,84],
"3/path2/3:1":[3.5,99],
"3/path1/3:1":[-1,73],
"3/barracks/0:-1":[-0.5,102],
"3/path2/1:1":[1.5,57],
"3/path2/2:1":[1,56],
"3/flank/0:1":[-3.5,117],
"3/defend/1:1":[-8,76],
"3/alternate/2:0":[-3,175],
"3/defend/2:1":[-1,80],
"3/openfront/wait0":[-15,67],
"3/openfront/2:1":[-23,151],
"3/combine/0:-1":[0.5,101],
"3/defend/0:1":[-4.5,115],
"3/upgradefront/0:1":[2,108],
"3/upgradefront/3:1":[-1.5,134],
"3/defend/0:0":[-3.5,43],
"3/defend/3:0":[-7.5,115],
"3/path0/wait2":[0,23],
"3/path0/0:0":[-1,29],
"3/path0/2:0":[4,86],
"3/upgradefront/wait1":[0,28],
"3/openrange/0:-1":[-1.5,44],
"3/powers/wait0":[-7.5,145],
"3/powers/2:1":[-2.5,95],
"3/powers/3:1":[-4.5,148],
"3/upgradehelp/2:1":[2,24],
"3/alternate/1:1":[-3,74],
"3/powers/0:1":[-0.5,116],
"3/powers/1:1":[-1,72],
"3/upgradefront/1:1":[-4,73],
"3/alternate/0:-1":[0,99],
"3/basic/4:0":[-2,7],
"3/alternate/4:0":[0,9],
"3/upgraderange/0:1":[-3,59],
"3/upgraderange/3:1":[-4,50],
"3/upgraderange/4:0":[0,2],
"3/barracks/4:0":[0,9],
"3/powers/0:0":[-7,51],
"3/alternate/0:0":[-4,35],
"3/upgraderange/0:0":[-4,28],
"3/upgradefront/0:0":[-6,48],
"3/upgradefront/2:1":[2,64],
"3/upgraderange/1:1":[-4,24],
"3/powers/wait2":[-3,45],
"3/openhelp":[2,26],
"3/openhelp/wait0":[1,6],
"3/openhelp/0:1":[2,11],
"3/openhelp/1:0":[1,21],
"3/openhelp/2:0":[1,21],
"3/openhelp/3:0":[1,8],
"3/openhelp/4:1":[2,24],
"3/path0/wait1":[1,53],
"3/path0/3:1":[-2.5,70],
"3/path0/0:1":[0.5,53],
"2/upgradehelp/wait1":[1,14],
"2/upgradehelp/1:1":[1,10],
"2/upgradehelp/0:1":[1,18],
"2/upgradehelp/3:0":[2,21],
"2/upgraderange/wait0":[1,5],
"2/upgradehelp/2:0":[3,25],
"2/path0/4:0":[0,6],
"2/basic/4:0":[2.5,13],
"2/alternate/4:0":[-0.5,14],
"2/openfront/4:0":[-0.5,28],
"1/upgradefront/4:0":[0,3],
"3/openhelp/wait2":[1,9],
"3/openhelp/0:0":[0,4],
"3/openhelp/0:-1":[0,11],
"3/openhelp/3:1":[1,18],
"3/path0/1:1":[-1,41],
"3/upgraderange/wait1":[-4,16],
"3/flank/4:0":[1,8],
"3/powers/4:0":[-2,11],
"3/openfront/4:0":[0,7],
"3/openhelp/1:1":[1,5],
"3/defend/4:0":[-1,6],
"3/path0/4:0":[1,4],
"3/upgradefront/4:0":[1,6],
"3/combine/4:0":[-2,9],
"1/openhelp/wait0":[-3,10],
"1/upgradefront/wait0":[0,5],
"2/path1/wait2":[-2,14],
"2/powers/4:0":[-2,20],
"2/path1/4:0":[-1,12],
"2/upgraderange/4:0":[-1,8],
"2/upgraderange/2:1":[-2,9],
"2/upgradehelp/4:0":[0,1],
"1/upgraderange/0:-1":[1,11],
"1/openhelp/4:0":[-2,11],
"3/upgradehelp/4:0":[0,3],
"3/path1/4:0":[0,3],
"3/path2/0:0":[0.5,23],
"3/openhelp/wait1":[0,11],
"2/upgradehelp/0:0":[1,2],
"2/openrange/4:0":[1.5,7],
"3/openhelp/2:1":[1,5],
"3/path2/4:0":[-0.5,1],
"3/openrange/4:0":[0,1],
"3/openhelp/4:0":[0,2]},"local":{"0/7/unit6":[0,336],
"0/7/unit6/vs0":[0,48],
"0/7/unit6/lead0":[0,336],
"0/7/unit6/rank-1":[0,336],
"0/7/unit9":[-122,336],
"0/7/unit9/vs0":[-19,48],
"0/7/unit9/lead0":[-122,336],
"0/7/unit9/rank-1":[-122,336],
"0/7/unit8":[-233,336],
"0/7/unit8/vs0":[-29,48],
"0/7/unit8/lead0":[-233,336],
"0/7/unit8/rank-1":[-233,336],
"0/7/unit7":[-154,336],
"0/7/unit7/vs0":[-18,48],
"0/7/unit7/lead0":[-154,336],
"0/7/unit7/rank-1":[-154,336],
"0/0/unit7":[-30,336],
"0/0/unit7/vs7":[0,48],
"0/0/unit7/lead0":[-30,336],
"0/0/unit7/rank-1":[-30,336],
"0/0/unit8":[13.5,336],
"0/0/unit8/vs7":[-14,48],
"0/0/unit8/lead0":[13.5,336],
"0/0/unit8/rank-1":[13.5,336],
"0/0/unit6":[-30.5,336],
"0/0/unit6/vs7":[-19,48],
"0/0/unit6/lead0":[-30.5,336],
"0/0/unit6/rank-1":[-30.5,336],
"0/0/unit9":[-41,336],
"0/0/unit9/vs7":[-19,48],
"0/0/unit9/lead0":[-41,336],
"0/0/unit9/rank-1":[-41,336],
"0/1/unit9":[-55,336],
"0/1/unit9/vs6":[-20,48],
"0/1/unit9/lead0":[-55,336],
"0/1/unit9/rank-1":[-55,336],
"0/1/unit6":[-105,336],
"0/1/unit6/vs6":[-8,48],
"0/1/unit6/lead0":[-105,336],
"0/1/unit6/rank-1":[-105,336],
"0/1/unit8":[-102,336],
"0/1/unit8/vs6":[0,48],
"0/1/unit8/lead0":[-102,336],
"0/1/unit8/rank-1":[-102,336],
"0/1/unit7":[-213,336],
"0/1/unit7/vs6":[-34,48],
"0/1/unit7/lead0":[-213,336],
"0/1/unit7/rank-1":[-213,336],
"0/6/unit9":[-74.5,336],
"0/6/unit9/vs1":[-10,48],
"0/6/unit9/lead0":[-74.5,336],
"0/6/unit9/rank-1":[-74.5,336],
"0/6/unit6":[-106.5,336],
"0/6/unit6/vs1":[-12,48],
"0/6/unit6/lead0":[-106.5,336],
"0/6/unit6/rank-1":[-106.5,336],
"0/6/unit7":[0,336],
"0/6/unit7/vs1":[0,48],
"0/6/unit7/lead0":[0,336],
"0/6/unit7/rank-1":[0,336],
"0/2/unit9":[-11,336],
"0/2/unit9/vs5":[0,48],
"0/2/unit9/lead0":[-11,336],
"0/2/unit9/rank-1":[-11,336],
"0/2/unit8":[-9,336],
"0/2/unit8/vs5":[6,48],
"0/2/unit8/lead0":[-9,336],
"0/2/unit8/rank-1":[-9,336],
"0/2/unit6":[0,336],
"0/2/unit6/vs5":[0,48],
"0/2/unit6/lead0":[0,336],
"0/2/unit6/rank-1":[0,336],
"0/5/unit9":[-151,336],
"0/5/unit9/vs2":[-40,48],
"0/5/unit9/lead0":[-151,336],
"0/5/unit9/rank-1":[-151,336],
"0/5/unit8":[-22,336],
"0/5/unit8/vs2":[0,48],
"0/5/unit8/lead0":[-22,336],
"0/5/unit8/rank-1":[-22,336],
"0/5/unit6":[-4,336],
"0/5/unit6/vs2":[-4,48],
"0/5/unit6/lead0":[-4,336],
"0/5/unit6/rank-1":[-4,336],
"0/3/unit7":[-151,336],
"0/3/unit7/vs4":[-27,48],
"0/3/unit7/lead0":[-151,336],
"0/3/unit7/rank-1":[-151,336],
"0/3/unit9":[-98,336],
"0/3/unit9/vs4":[-23,48],
"0/3/unit9/lead0":[-98,336],
"0/3/unit9/rank-1":[-98,336],
"0/3/unit8":[-35,336],
"0/3/unit8/vs4":[0,48],
"0/3/unit8/lead0":[-35,336],
"0/3/unit8/rank-1":[-35,336],
"0/3/unit6":[-74.5,336],
"0/3/unit6/vs4":[-0.5,48],
"0/3/unit6/lead0":[-74.5,336],
"0/3/unit6/rank-1":[-74.5,336],
"0/4/unit6":[-60,336],
"0/4/unit6/vs3":[8,48],
"0/4/unit6/lead0":[-60,336],
"0/4/unit6/rank-1":[-60,336],
"0/4/unit8":[-60.5,336],
"0/4/unit8/vs3":[0,48],
"0/4/unit8/lead0":[-60.5,336],
"0/4/unit8/rank-1":[-60.5,336],
"0/4/unit7":[33.5,336],
"0/4/unit7/vs3":[30,48],
"0/4/unit7/lead0":[33.5,336],
"0/4/unit7/rank-1":[33.5,336],
"0/7/unit9/vs1":[-9,48],
"0/7/unit8/vs1":[-9,48],
"0/7/unit7/vs1":[-9,48],
"0/7/unit6/vs1":[0,48],
"0/1/unit6/vs7":[-40,48],
"0/1/unit8/vs7":[-41,48],
"0/1/unit9/vs7":[0,48],
"0/1/unit7/vs7":[-41,48],
"0/2/unit6/vs0":[0,48],
"0/2/unit8/vs0":[-1,48],
"0/2/unit9/vs0":[-1,48],
"0/0/unit6/vs2":[-5,48],
"0/0/unit8/vs2":[-8,48],
"0/0/unit9/vs2":[-3,48],
"0/0/unit7/vs2":[0,48],
"0/3/unit9/vs6":[-20,48],
"0/3/unit7/vs6":[-26,48],
"0/3/unit8/vs6":[0,48],
"0/3/unit6/vs6":[-17,48],
"0/6/unit7/vs3":[0,48],
"0/6/unit6/vs3":[-20,48],
"0/6/unit9/vs3":[-16,48],
"0/4/unit6/vs5":[-34,48],
"0/4/unit8/vs5":[-34,48],
"0/4/unit7/vs5":[0,48],
"0/5/unit6/vs4":[0,48],
"0/5/unit8/vs4":[-8,48],
"0/5/unit9/vs4":[-13,48],
"0/7/unit8/vs2":[-46,48],
"0/7/unit7/vs2":[-23,48],
"0/7/unit9/vs2":[-5,48],
"0/7/unit6/vs2":[0,48],
"0/2/unit9/vs7":[-1,48],
"0/2/unit6/vs7":[0,48],
"0/2/unit8/vs7":[8,48],
"0/3/unit8/vs1":[-11,48],
"0/3/unit6/vs1":[0,48],
"0/3/unit9/vs1":[-4,48],
"0/3/unit7/vs1":[-13,48],
"0/1/unit8/vs3":[5,48],
"0/1/unit9/vs3":[-11,48],
"0/1/unit7/vs3":[-24,48],
"0/1/unit6/vs3":[0,48],
"0/4/unit7/vs0":[6,48],
"0/4/unit6/vs0":[-6,48],
"0/4/unit8/vs0":[0,48],
"0/0/unit9/vs4":[2,48],
"0/0/unit7/vs4":[-34,48],
"0/0/unit6/vs4":[0,48],
"0/0/unit8/vs4":[-21,48],
"0/5/unit6/vs6":[0,48],
"0/5/unit9/vs6":[-43,48],
"0/5/unit8/vs6":[-1,48],
"0/6/unit9/vs5":[-6,48],
"0/6/unit7/vs5":[0,48],
"0/6/unit6/vs5":[-8,48],
"0/7/unit8/vs3":[-47,48],
"0/7/unit7/vs3":[-31,48],
"0/7/unit6/vs3":[0,48],
"0/7/unit9/vs3":[-31,48],
"0/3/unit6/vs7":[0,48],
"0/3/unit8/vs7":[0,48],
"0/3/unit9/vs7":[2,48],
"0/3/unit7/vs7":[0,48],
"0/4/unit8/vs2":[-7,48],
"0/4/unit7/vs2":[0,48],
"0/4/unit6/vs2":[-7,48],
"0/2/unit9/vs4":[-3,48],
"0/2/unit6/vs4":[0,48],
"0/2/unit8/vs4":[-35,48],
"0/5/unit9/vs1":[-5,48],
"0/5/unit8/vs1":[-4,48],
"0/5/unit6/vs1":[0,48],
"0/1/unit8/vs5":[-35,48],
"0/1/unit9/vs5":[0,48],
"0/1/unit6/vs5":[-39,48],
"0/1/unit7/vs5":[-44,48],
"0/6/unit7/vs0":[0,48],
"0/6/unit9/vs0":[-4,48],
"0/6/unit6/vs0":[-4,48],
"0/0/unit8/vs6":[-6,48],
"0/0/unit7/vs6":[0,48],
"0/0/unit6/vs6":[-7,48],
"0/0/unit9/vs6":[-26,48],
"0/7/unit8/vs4":[-27,48],
"0/7/unit9/vs4":[-18,48],
"0/7/unit6/vs4":[0,48],
"0/7/unit7/vs4":[-1,48],
"0/4/unit7/vs7":[0,48],
"0/4/unit6/vs7":[-19,48],
"0/4/unit8/vs7":[-18,48],
"0/5/unit8/vs3":[6,48],
"0/5/unit6/vs3":[0,48],
"0/5/unit9/vs3":[-36,48],
"0/3/unit7/vs5":[-14,48],
"0/3/unit8/vs5":[0,48],
"0/3/unit6/vs5":[-14,48],
"0/3/unit9/vs5":[-3,48],
"0/6/unit7/vs2":[0,48],
"0/6/unit9/vs2":[-6,48],
"0/6/unit6/vs2":[-41,48],
"0/2/unit9/vs6":[-7,48],
"0/2/unit8/vs6":[-1,48],
"0/2/unit6/vs6":[0,48],
"0/0/unit7/vs1":[0,48],
"0/0/unit6/vs1":[4,48],
"0/0/unit9/vs1":[4,48],
"0/0/unit8/vs1":[28,48],
"0/1/unit9/vs0":[-6,48],
"0/1/unit8/vs0":[-22,48],
"0/1/unit7/vs0":[-26,48],
"0/1/unit6/vs0":[0,48],
"0/7/unit7/vs5":[-44,48],
"0/7/unit6/vs5":[0,48],
"0/7/unit8/vs5":[-48,48],
"0/7/unit9/vs5":[-11,48],
"0/5/unit8/vs7":[0,48],
"0/5/unit9/vs7":[0,48],
"0/5/unit6/vs7":[0,48],
"0/6/unit7/vs4":[0,48],
"0/6/unit6/vs4":[-7.5,48],
"0/6/unit9/vs4":[-19.5,48],
"0/4/unit6/vs6":[0,48],
"0/4/unit7/vs6":[-2.5,48],
"0/4/unit8/vs6":[0.5,48],
"0/0/unit8/vs3":[23.5,48],
"0/0/unit9/vs3":[9,48],
"0/0/unit7/vs3":[0,48],
"0/0/unit6/vs3":[10.5,48],
"0/3/unit6/vs0":[0,48],
"0/3/unit9/vs0":[-5,48],
"0/3/unit7/vs0":[-26,48],
"0/3/unit8/vs0":[-24,48],
"0/1/unit6/vs2":[-18,48],
"0/1/unit7/vs2":[-26,48],
"0/1/unit8/vs2":[-2,48],
"0/1/unit9/vs2":[0,48],
"0/2/unit6/vs1":[0,48],
"0/2/unit8/vs1":[-1,48],
"0/2/unit9/vs1":[-1,48],
"0/7/unit9/vs6":[-29,48],
"0/7/unit6/vs6":[0,48],
"0/7/unit7/vs6":[-28,48],
"0/7/unit8/vs6":[-27,48],
"0/6/unit7/vs7":[0,48],
"0/6/unit6/vs7":[-14,48],
"0/6/unit9/vs7":[-13,48],
"0/0/unit8/vs5":[11,48],
"0/0/unit6/vs5":[-14,48],
"0/0/unit7/vs5":[4,48],
"0/0/unit9/vs5":[-8,48],
"0/5/unit8/vs0":[-15,48],
"0/5/unit9/vs0":[-14,48],
"0/5/unit6/vs0":[0,48],
"0/1/unit9/vs4":[-18,48],
"0/1/unit8/vs4":[-7,48],
"0/1/unit7/vs4":[-18,48],
"0/1/unit6/vs4":[0,48],
"0/4/unit7/vs1":[0,48],
"0/4/unit8/vs1":[-2,48],
"0/4/unit6/vs1":[-2,48],
"0/2/unit8/vs3":[15,48],
"0/2/unit9/vs3":[2,48],
"0/2/unit6/vs3":[0,48],
"0/3/unit7/vs2":[-45,48],
"0/3/unit9/vs2":[-45,48],
"0/3/unit6/vs2":[-43,48],
"0/3/unit8/vs2":[0,48],
"1/7/flank":[0,102],
"1/7/flank/vs1":[-1,14],
"1/7/flank/lead0":[-1,93],
"1/7/flank/rank-1":[0,102],
"1/7/path2":[1,90],
"1/7/path2/vs1":[1,14],
"1/7/path2/lead0":[2,74],
"1/7/path2/rank-1":[1,90],
"1/7/path1":[-6,88],
"1/7/path1/vs1":[-1,22],
"1/7/path1/lead0":[-5,70],
"1/7/path1/rank-1":[-6,88],
"1/7/barracks":[0,96],
"1/7/barracks/vs1":[-1,16],
"1/7/barracks/lead0":[2,82],
"1/7/barracks/rank-1":[0,96],
"1/1/unit9":[-5,94],
"1/1/unit9/vs7":[0,17],
"1/1/unit9/lead0":[0,74],
"1/1/unit9/rank1":[0,26],
"1/1/combine":[8,123],
"1/1/combine/vs7":[0,17],
"1/1/combine/lead0":[6,103],
"1/1/combine/rank-1":[8,123],
"1/1/flank":[0,105],
"1/1/flank/vs7":[0,19],
"1/1/flank/lead0":[3,82],
"1/1/flank/rank-1":[0,105],
"1/1/alternate":[-2,120],
"1/1/alternate/vs7":[-1,24],
"1/1/alternate/lead0":[1,101],
"1/1/alternate/rank-1":[-2,120],
"1/2/powers":[-0.5,90],
"1/2/powers/vs0":[0,21],
"1/2/powers/lead0":[2.5,70],
"1/2/powers/rank-1":[-0.5,90],
"1/2/flank":[1,115],
"1/2/flank/vs0":[0,20],
"1/2/flank/lead0":[1,81],
"1/2/flank/rank-1":[1,115],
"1/2/unit6":[-2,95],
"1/2/unit6/vs0":[0,14],
"1/2/unit6/lead0":[-2,66],
"1/2/unit6/rank1":[-2,80],
"1/2/alternate":[3,112],
"1/2/alternate/vs0":[0,19],
"1/2/alternate/lead0":[2,83],
"1/2/alternate/rank-1":[3,112],
"1/0/unit6":[-15,96],
"1/0/unit6/vs2":[-3,10],
"1/0/unit6/lead0":[-12,69],
"1/0/unit6/rank-1":[-15,88],
"1/0/powers":[-5.5,119],
"1/0/powers/vs2":[-2,20],
"1/0/powers/lead0":[-5.5,88],
"1/0/powers/rank-1":[-5.5,119],
"1/0/unit9":[-26,107],
"1/0/unit9/vs2":[2,20],
"1/0/unit9/lead0":[-17,66],
"1/0/unit9/rank-1":[-26,107],
"1/0/barracks":[12,109],
"1/0/barracks/vs2":[3,19],
"1/0/barracks/lead0":[6,81],
"1/0/barracks/rank-1":[12,109],
"1/0/alternate":[-3.5,103],
"1/0/alternate/vs2":[2,17],
"1/0/alternate/lead0":[-3,76],
"1/0/alternate/rank-1":[-3.5,103],
"1/0/unit8":[-10,93],
"1/0/unit8/vs2":[0,10],
"1/0/unit8/lead0":[-12,62],
"1/0/unit8/rank-1":[-8,76],
"1/0/basic":[-0.5,118],
"1/0/basic/vs2":[0,21],
"1/0/basic/lead0":[-4,84],
"1/0/basic/rank1":[-0.5,118],
"1/2/unit6/rank0":[0,15],
"1/3/unit6":[-28,91],
"1/3/unit6/vs6":[-9,16],
"1/3/unit6/lead-1":[-12,25],
"1/3/unit6/rank-1":[-28,68],
"1/3/path0":[0,88],
"1/3/path0/vs6":[0,18],
"1/3/path0/lead-1":[-1,42],
"1/3/path0/rank-1":[0,88],
"1/3/defend":[-4,95],
"1/3/defend/vs6":[0,16],
"1/3/defend/lead-1":[-2,30],
"1/3/defend/rank-1":[-4,95],
"1/3/combine":[0.5,102],
"1/3/combine/vs6":[-3,13],
"1/3/combine/lead-1":[0.5,34],
"1/3/combine/rank-1":[0.5,102],
"1/6/flank":[-3.5,108],
"1/6/flank/vs3":[-1,17],
"1/6/flank/lead1":[-3,54],
"1/6/flank/rank-1":[-3.5,108],
"1/6/unit9":[-26,97],
"1/6/unit9/vs3":[-7,17],
"1/6/unit9/lead1":[-18,59],
"1/6/unit9/rank-1":[-26,97],
"1/6/alternate":[10,106],
"1/6/alternate/vs3":[2,14],
"1/6/alternate/lead1":[7,63],
"1/6/alternate/rank-1":[10,106],
"1/6/unit8":[-3.5,101],
"1/6/unit8/vs3":[-2,6],
"1/6/unit8/lead1":[-5,54],
"1/6/unit8/rank-1":[-3.5,101],
"1/4/basic":[-14,75],
"1/4/basic/vs5":[0,10],
"1/4/basic/lead0":[-12,50],
"1/4/basic/rank1":[-13,70],
"1/4/unit6":[-28,117],
"1/4/unit6/vs5":[-12,20],
"1/4/unit6/lead0":[-26.5,81],
"1/4/unit6/rank-1":[-30.5,101],
"1/4/unit9":[-24,100],
"1/4/unit9/vs5":[-8,15],
"1/4/unit9/lead0":[-18.5,62],
"1/4/unit9/rank-1":[-24,100],
"1/4/powers":[-12,120],
"1/4/powers/vs5":[-3,16],
"1/4/powers/lead0":[-9,84],
"1/4/powers/rank-1":[-12,120],
"1/5/powers":[-6,125],
"1/5/powers/vs4":[-2,26],
"1/5/powers/lead0":[-4,112],
"1/5/powers/rank-1":[-6,125],
"1/5/unit7":[-1,99],
"1/5/unit7/vs4":[1,20],
"1/5/unit7/lead0":[0,85],
"1/5/unit7/rank-1":[-1,99],
"1/5/basic":[-2,96],
"1/5/basic/vs4":[-1,18],
"1/5/basic/lead0":[0,85],
"1/5/basic/rank1":[-2,96],
"1/5/defend":[-2,104],
"1/5/defend/vs4":[2,12],
"1/5/defend/lead0":[0,84],
"1/5/defend/rank-1":[-2,104],
"1/4/flank":[-8,91],
"1/4/flank/vs5":[0,14],
"1/4/flank/lead0":[-5.5,60],
"1/4/flank/rank-1":[-8,91],
"1/7/basic":[-5,80],
"1/7/basic/vs2":[0,16],
"1/7/basic/lead0":[-3,66],
"1/7/basic/rank1":[-5,80],
"1/7/path2/vs2":[0,14],
"1/7/unit8":[-54,92],
"1/7/unit8/vs2":[-10,12],
"1/7/unit8/lead0":[-48,80],
"1/7/unit8/rank-1":[-54,92],
"1/7/unit9":[-39,126],
"1/7/unit9/vs2":[-5,20],
"1/7/unit9/lead0":[-32,101],
"1/7/unit9/rank-1":[-39,126],
"1/2/alternate/vs7":[0,24],
"1/2/barracks":[4,95],
"1/2/barracks/vs7":[0,13],
"1/2/barracks/lead0":[0,65],
"1/2/barracks/rank-1":[4,95],
"1/2/defend":[-0.5,109],
"1/2/defend/vs7":[0,13],
"1/2/defend/lead0":[1.5,81],
"1/2/defend/rank-1":[-0.5,109],
"1/2/powers/vs7":[1,14],
"1/3/powers":[-4,92],
"1/3/powers/vs1":[-1,11],
"1/3/powers/lead1":[-1,6],
"1/3/powers/rank-1":[-4,92],
"1/3/path1":[-5,83],
"1/3/path1/vs1":[3,19],
"1/3/path1/lead1":[1,8],
"1/3/path1/rank-1":[-5,83],
"1/3/defend/vs1":[-1,9],
"1/3/defend/lead1":[-2,5],
"1/3/unit9":[-51,106],
"1/3/unit9/vs1":[-3,11],
"1/3/unit9/lead1":[-2,5],
"1/3/unit9/rank-1":[-51,106],
"1/1/path2":[-2,75],
"1/1/path2/vs3":[2,18],
"1/1/path2/lead-1":[-2,13],
"1/1/path2/rank-1":[-2,75],
"1/1/powers":[-3,96],
"1/1/powers/vs3":[1,16],
"1/1/powers/lead-1":[-5,20],
"1/1/powers/rank-1":[-3,96],
"1/1/path1":[-3,49],
"1/1/path1/vs3":[-2,10],
"1/1/path1/lead-1":[0,3],
"1/1/path1/rank-1":[-3,49],
"1/1/unit8":[-18,94],
"1/1/unit8/vs3":[3,18],
"1/1/unit8/lead-1":[-2,14],
"1/1/unit8/rank-1":[-18,81],
"1/1/path2/lead0":[0,59],
"1/1/powers/lead0":[2,71],
"1/1/path1/lead0":[-3,46],
"1/1/unit8/lead0":[-16,76],
"1/3/powers/lead0":[-4,70],
"1/3/path1/lead0":[-1,50],
"1/3/defend/lead0":[0,60],
"1/3/unit9/lead0":[-32,68],
"1/4/combine":[-4.5,97],
"1/4/combine/vs0":[-1,8],
"1/4/combine/lead-1":[2.5,22],
"1/4/combine/rank-1":[-4.5,97],
"1/4/unit9/vs0":[-2,15],
"1/4/unit9/lead-1":[-4.5,32],
"1/4/powers/vs0":[-1,22],
"1/4/powers/lead-1":[-2,31],
"1/4/defend":[-14.5,108],
"1/4/defend/vs0":[-1,12],
"1/4/defend/lead-1":[-4,35],
"1/4/defend/rank-1":[-14.5,108],
"1/0/unit9/vs4":[4,13],
"1/0/unit9/lead1":[-3,32],
"1/0/basic/vs4":[0.5,19],
"1/0/basic/lead1":[3.5,30],
"1/0/path2":[9,102],
"1/0/path2/vs4":[3,8],
"1/0/path2/lead1":[2,21],
"1/0/path2/rank-1":[9,102],
"1/0/unit8/vs4":[0,13],
"1/0/unit8/lead1":[1,29],
"1/0/path1":[-0.5,43],
"1/0/path1/vs4":[0.5,13],
"1/0/path1/lead1":[1.5,19],
"1/0/path1/rank-1":[-0.5,43],
"1/5/basic/vs6":[-2,14],
"1/5/defend/vs6":[-3,20],
"1/5/unit6":[-12,102],
"1/5/unit6/vs6":[-2,4],
"1/5/unit6/lead0":[-10,88],
"1/5/unit6/rank1":[-5,67],
"1/5/path2":[0,67],
"1/5/path2/vs6":[0,9],
"1/5/path2/lead0":[0,59],
"1/5/path2/rank-1":[0,67],
"1/6/path2":[2,79],
"1/6/path2/vs5":[0,11],
"1/6/path2/lead0":[-2,36],
"1/6/path2/rank-1":[2,79],
"1/6/flank/vs5":[-2,21],
"1/6/flank/lead0":[-0.5,51],
"1/6/defend":[10.5,94],
"1/6/defend/vs5":[-1,8],
"1/6/defend/lead0":[1.5,33],
"1/6/defend/rank-1":[10.5,94],
"1/6/unit9/vs5":[-1,4],
"1/6/unit9/lead0":[-7,36],
"1/6/unit8/vs5":[0,16],
"1/6/unit8/lead0":[1.5,45],
"1/6/combine":[0,80],
"1/6/combine/vs5":[0,17],
"1/6/combine/lead0":[-2,38],
"1/6/combine/rank-1":[0,80],
"1/6/alternate/vs5":[0,11],
"1/6/alternate/lead0":[4,37],
"1/6/basic":[-4.5,106],
"1/6/basic/vs5":[-3,13],
"1/6/basic/lead0":[-6.5,47],
"1/6/basic/rank1":[-4.5,106],
"1/7/path1/vs3":[0,12],
"1/7/defend":[-1,100],
"1/7/defend/vs3":[0,16],
"1/7/defend/lead0":[-4,81],
"1/7/defend/rank-1":[-1,100],
"1/7/powers":[-3,90],
"1/7/powers/vs3":[0,16],
"1/7/powers/lead0":[-3,74],
"1/7/powers/rank-1":[-3,90],
"1/7/unit8/vs3":[-5,10],
"1/3/path1/vs7":[-1,15],
"1/3/unit6/vs7":[0,18],
"1/3/unit6/lead0":[-16,57],
"1/3/unit7":[-51.5,102],
"1/3/unit7/vs7":[0,14],
"1/3/unit7/lead0":[-26.5,61],
"1/3/unit7/rank-1":[-51.5,102],
"1/3/defend/vs7":[-1,14],
"1/3/path1/lead-1":[-5,25],
"1/3/unit7/lead-1":[-24,38],
"1/7/path1/lead1":[0,7],
"1/7/defend/lead1":[2,6],
"1/7/powers/lead1":[0,4],
"1/7/unit8/lead1":[-1,5],
"1/4/path2":[0.5,77],
"1/4/path2/vs2":[0,14],
"1/4/path2/lead0":[1,50],
"1/4/path2/rank-1":[0.5,77],
"1/4/powers/vs2":[-3,14],
"1/4/flank/vs2":[-1,10],
"1/4/path1":[-6,72],
"1/4/path1/vs2":[-1,11],
"1/4/path1/lead0":[-5.5,50],
"1/4/path1/rank-1":[-6,72],
"1/2/flank/vs4":[1,18],
"1/2/unit9":[-5,102],
"1/2/unit9/vs4":[-1,14],
"1/2/unit9/lead0":[-4,83],
"1/2/unit9/rank-1":[-5,102],
"1/2/combine":[-4,102],
"1/2/combine/vs4":[-6,17],
"1/2/combine/lead0":[-4,79],
"1/2/combine/rank-1":[-4,102],
"1/2/powers/vs4":[-0.5,18],
"1/5/flank":[-9,100],
"1/5/flank/vs1":[-2,15],
"1/5/flank/lead0":[-10,89],
"1/5/flank/rank-1":[-9,100],
"1/5/unit8":[-7,84],
"1/5/unit8/vs1":[-1,12],
"1/5/unit8/lead0":[-2,71],
"1/5/unit8/rank-1":[-7,68],
"1/5/powers/vs1":[-2,24],
"1/5/path1":[-4,75],
"1/5/path1/vs1":[0,10],
"1/5/path1/lead0":[-2,64],
"1/5/path1/rank-1":[-4,75],
"1/1/path1/vs5":[-1,14],
"1/1/barracks":[-3,118],
"1/1/barracks/vs5":[-1,22],
"1/1/barracks/lead0":[0,95],
"1/1/barracks/rank-1":[-3,118],
"1/1/unit7":[-56,114],
"1/1/unit7/vs5":[-3,15],
"1/1/unit7/lead0":[-39,88],
"1/1/unit7/rank-1":[-56,114],
"1/1/basic":[-4,88],
"1/1/basic/vs5":[0,17],
"1/1/basic/lead0":[-2,74],
"1/1/basic/rank1":[-4,88],
"1/6/path2/vs0":[-1,19],
"1/6/path1":[-10,96],
"1/6/path1/vs0":[-1,14],
"1/6/path1/lead0":[-4,39],
"1/6/path1/rank-1":[-10,96],
"1/6/unit6":[-14.5,89],
"1/6/unit6/vs0":[-1,11],
"1/6/unit6/lead0":[-5.5,35],
"1/6/unit6/rank-1":[-14.5,89],
"1/6/basic/vs0":[-1,17],
"1/0/combine":[10,101],
"1/0/combine/vs6":[2,17],
"1/0/combine/lead0":[6,63],
"1/0/combine/rank-1":[10,101],
"1/0/unit7":[-23.5,105],
"1/0/unit7/vs6":[0,21],
"1/0/unit7/lead0":[-19,67],
"1/0/unit7/rank0":[0,20],
"1/0/path2/vs6":[-4,22],
"1/0/path2/lead0":[5,75],
"1/0/basic/vs6":[0,13],
"1/0/barracks/vs6":[-1,12],
"1/0/unit7/rank1":[1,32],
"1/0/unit8/vs6":[-3,13],
"1/7/path0":[-6,76],
"1/7/path0/vs4":[2,12],
"1/7/path0/lead1":[0,3],
"1/7/path0/rank-1":[-6,76],
"1/7/flank/vs4":[0,18],
"1/7/flank/lead1":[1,3],
"1/7/unit9/vs4":[-5,22],
"1/7/unit9/lead1":[0,9],
"1/7/path2/vs4":[3,8],
"1/7/path2/lead1":[0,6],
"1/4/combine/vs7":[-3,17],
"1/4/barracks":[-14.5,102],
"1/4/barracks/vs7":[-4,17],
"1/4/barracks/lead-1":[-1.5,27],
"1/4/barracks/rank-1":[-14.5,102],
"1/4/flank/vs7":[0,14],
"1/4/flank/lead-1":[-1.5,26],
"1/4/path0":[-7,97],
"1/4/path0/vs7":[2,15],
"1/4/path0/lead-1":[0,28],
"1/4/path0/rank-1":[-7,97],
"1/4/combine/lead0":[-7,69],
"1/4/barracks/lead0":[-11,69],
"1/4/path0/lead0":[-7,64],
"1/7/path0/lead0":[-5,62],
"1/5/unit6/vs3":[-3,22],
"1/5/defend/vs3":[1,16],
"1/5/barracks":[-3,96],
"1/5/barracks/vs3":[3,9],
"1/5/barracks/lead0":[0,79],
"1/5/barracks/rank-1":[-3,96],
"1/5/unit8/vs3":[3,15],
"1/3/unit6/vs5":[-5,14],
"1/3/flank":[3,94],
"1/3/flank/vs5":[2,8],
"1/3/flank/lead0":[3,66],
"1/3/flank/rank-1":[3,94],
"1/3/unit8":[-17.5,108],
"1/3/unit8/vs5":[0,12],
"1/3/unit8/lead0":[-13,70],
"1/3/unit8/rank0":[-3,60],
"1/3/path2":[7,113],
"1/3/path2/vs5":[2,26],
"1/3/path2/lead0":[8,69],
"1/3/path2/rank-1":[7,113],
"1/6/path2/vs2":[-2,9],
"1/6/path2/lead1":[4,42],
"1/6/path1/vs2":[-2,21],
"1/6/path1/lead1":[-6,56],
"1/6/unit9/vs2":[-10,14],
"1/6/flank/vs2":[-2,10],
"1/2/path2":[3.5,88],
"1/2/path2/vs6":[2,16],
"1/2/path2/lead-1":[2,18],
"1/2/path2/rank-1":[3.5,88],
"1/2/barracks/vs6":[2,22],
"1/2/barracks/lead-1":[2,22],
"1/2/unit7":[0,95],
"1/2/unit7/vs6":[1,11],
"1/2/unit7/lead-1":[0,18],
"1/2/unit7/rank-1":[0,95],
"1/2/unit6/vs6":[0,18],
"1/2/unit6/lead-1":[0,21],
"1/2/path2/lead0":[1.5,62],
"1/2/unit7/lead0":[-1,71],
"1/0/unit6/vs1":[-2,20],
"1/0/path2/vs1":[1,15],
"1/0/powers/vs1":[0,19],
"1/0/unit7/vs1":[-3,14],
"1/1/flank/vs0":[2,20],
"1/1/barracks/vs0":[0,18],
"1/1/unit7/vs0":[-1,7],
"1/1/basic/vs0":[1,13],
"1/1/path0":[2,65],
"1/1/path0/vs0":[2,14],
"1/1/path0/lead0":[3,52],
"1/1/path0/rank-1":[2,65],
"1/1/powers/vs0":[0,13],
"1/1/alternate/vs0":[0,11],
"1/0/unit8/vs1":[0,11],
"1/0/defend":[-3.5,91],
"1/0/defend/vs1":[0,18],
"1/0/defend/lead0":[0.5,61],
"1/0/defend/rank-1":[-3.5,91],
"1/7/path0/vs5":[0,16],
"1/7/path1/vs5":[0,14],
"1/7/path2/vs5":[0,18],
"1/7/barracks/vs5":[0,12],
"1/7/barracks/lead1":[0,6],
"1/5/path1/vs7":[0,11],
"1/5/path1/lead-1":[-2,10],
"1/5/defend/vs7":[1,21],
"1/5/defend/lead-1":[-3,18],
"1/5/alternate":[0,97],
"1/5/alternate/vs7":[0,15],
"1/5/alternate/lead-1":[-2,13],
"1/5/alternate/rank-1":[0,97],
"1/5/powers/vs7":[0,15],
"1/5/powers/lead-1":[-2,12],
"1/5/alternate/lead0":[2,83],
"1/6/powers":[-5,93],
"1/6/powers/vs4":[-2,12],
"1/6/powers/lead1":[-3,51],
"1/6/powers/rank-1":[-5,93],
"1/6/defend/vs4":[-2.5,19],
"1/6/defend/lead1":[9,61],
"1/6/path0":[2,102],
"1/6/path0/vs4":[2,13],
"1/6/path0/lead1":[-2,55],
"1/6/path0/rank-1":[2,102],
"1/6/barracks":[6.5,93],
"1/6/barracks/vs4":[-0.5,15],
"1/6/barracks/lead1":[7.5,55],
"1/6/barracks/rank-1":[6.5,93],
"1/4/alternate":[4.5,92],
"1/4/alternate/vs6":[1,15],
"1/4/alternate/lead-1":[2,27],
"1/4/alternate/rank-1":[4.5,92],
"1/4/unit9/vs6":[-4.5,16],
"1/4/defend/vs6":[-5.5,19],
"1/4/path2/vs6":[-2,14],
"1/4/path2/lead-1":[-1,18],
"1/4/powers/vs6":[-3,12],
"1/4/barracks/vs6":[-1.5,9],
"1/4/unit8":[-18,89],
"1/4/unit8/vs6":[-4,12],
"1/4/unit8/lead-1":[-4,20],
"1/4/unit8/rank-1":[-18,80],
"1/0/unit6/vs3":[1,15],
"1/0/barracks/vs3":[5,16],
"1/0/unit7/vs3":[-10,25],
"1/0/path0":[-3.5,58],
"1/0/path0/vs3":[1,5],
"1/0/path0/lead0":[-2.5,41],
"1/0/path0/rank-1":[-3.5,58],
"1/3/path1/vs0":[0,12],
"1/3/unit9/vs0":[-16,24],
"1/3/flank/vs0":[0,13],
"1/3/alternate":[11,90],
"1/3/alternate/vs0":[1,17],
"1/3/alternate/lead0":[10,66],
"1/3/alternate/rank-1":[11,90],
"1/3/unit9/lead-1":[-17,33],
"1/3/flank/lead-1":[1,26],
"1/3/alternate/lead-1":[0,19],
"1/0/unit6/lead1":[-2,24],
"1/0/unit9/vs3":[-2,14],
"1/0/unit7/lead1":[-4.5,31],
"1/0/barracks/lead1":[7,27],
"1/1/basic/vs2":[0,16],
"1/1/alternate/vs2":[0,21],
"1/1/unit7/vs2":[-2,18],
"1/1/path2/vs2":[0,20],
"1/2/unit7/vs1":[0,19],
"1/2/basic":[-11,91],
"1/2/basic/vs1":[-2,10],
"1/2/basic/lead0":[-10,72],
"1/2/basic/rank1":[-11,91],
"1/2/path1":[-5,81],
"1/2/path1/vs1":[-1,14],
"1/2/path1/lead0":[-3,61],
"1/2/path1/rank-1":[-5,81],
"1/2/barracks/vs1":[0,16],
"1/1/unit9/vs2":[0,8],
"1/1/unit9/rank0":[0,6],
"1/7/unit6":[0,106],
"1/7/unit6/vs6":[0,18],
"1/7/unit6/lead-1":[0,12],
"1/7/unit6/rank1":[0,104],
"1/7/unit9/vs6":[-11,18],
"1/7/unit9/lead-1":[-7,16],
"1/7/path1/vs6":[0,12],
"1/7/path1/lead-1":[-1,11],
"1/7/basic/vs6":[-3,14],
"1/7/basic/lead-1":[-2,12],
"1/6/combine/vs7":[1,14],
"1/6/combine/lead1":[2,41],
"1/6/unit7":[1,100],
"1/6/unit7/vs7":[0,11],
"1/6/unit7/lead1":[1,59],
"1/6/unit7/rank1":[0,86],
"1/6/path1/vs7":[0,13],
"1/6/defend/vs7":[5,20],
"1/6/unit7/lead0":[0,37],
"1/7/unit6/lead0":[0,92],
"1/0/alternate/vs5":[2,15],
"1/0/unit9/vs5":[-7,16],
"1/0/powers/vs5":[-2,12],
"1/0/path2/vs5":[1,11],
"1/5/unit9":[-40,102],
"1/5/unit9/vs0":[-8,14],
"1/5/unit9/lead0":[-31,86],
"1/5/unit9/rank-1":[-40,102],
"1/5/path1/vs0":[-2,14],
"1/5/unit7/vs0":[-6,19],
"1/5/flank/vs0":[-2,17],
"1/0/defend/vs5":[1,19],
"1/0/combine/vs5":[3,13],
"1/1/unit7/vs4":[-7,14],
"1/1/unit8/vs4":[1,13],
"1/1/path0/vs4":[0,18],
"1/1/combine/vs4":[1,19],
"1/4/path1/vs1":[0,17],
"1/4/combine/vs1":[0,14],
"1/4/defend/vs1":[-2,22],
"1/4/defend/lead0":[-9.5,64],
"1/4/path2/vs1":[1,16],
"1/2/unit8":[-1,82],
"1/2/unit8/vs-1":[0,1],
"1/2/unit8/lead1":[0,6],
"1/2/unit8/rank-1":[-1,82],
"1/2/alternate/vs-1":[1,1],
"1/2/alternate/lead1":[0,9],
"1/2/flank/vs-1":[0,1],
"1/2/flank/lead1":[0,9],
"1/2/unit6/vs-1":[0,1],
"1/2/unit6/lead1":[0,8],
"1/3/barracks":[-3,93],
"1/3/barracks/vs2":[1,12],
"1/3/barracks/lead-1":[0,32],
"1/3/barracks/rank-1":[-3,93],
"1/3/path0/vs2":[2,14],
"1/3/path2/vs2":[2,26],
"1/3/path2/lead-1":[-2,39],
"1/3/combine/vs2":[1,16],
"1/2/unit8/vs3":[0,11],
"1/2/alternate/vs3":[-1,15],
"1/2/flank/vs3":[2,9],
"1/2/unit6/vs3":[0,18],
"1/7/unit9/vs0":[-7,22],
"1/7/path2/vs0":[-3,10],
"1/7/path2/lead-1":[-1,10],
"1/7/combine":[2,108],
"1/7/combine/vs0":[1,12],
"1/7/combine/lead-1":[2,5],
"1/7/combine/rank-1":[2,108],
"1/7/unit6/vs0":[0,18],
"1/0/unit6/vs7":[-6,18],
"1/0/powers/vs7":[-2,17],
"1/0/powers/lead1":[0,30],
"1/0/path1/vs7":[0,9],
"1/0/alternate/vs7":[-4,18],
"1/0/alternate/lead1":[0.5,24],
"1/0/path1/lead0":[-2,23],
"1/7/combine/lead0":[-1,95],
"1/1/defend":[-13,101],
"1/1/defend/vs6":[-2,17],
"1/1/defend/lead-1":[-4,18],
"1/1/defend/rank-1":[-13,101],
"1/1/barracks/vs6":[0,17],
"1/1/barracks/lead-1":[-3,15],
"1/1/unit9/vs6":[-4,20],
"1/1/unit9/lead-1":[-4,17],
"1/1/unit9/rank-1":[-5,62],
"1/1/combine/vs6":[2,14],
"1/1/combine/lead-1":[2,16],
"1/6/defend/vs1":[2,11],
"1/6/path0/vs1":[-1,12],
"1/6/path1/vs1":[-1,11],
"1/6/flank/vs1":[1,19],
"1/6/barracks/vs1":[2,17],
"1/6/barracks/lead0":[0,35],
"1/6/unit7/vs1":[1,14],
"1/6/unit8/vs1":[0,14],
"1/1/defend/lead0":[-8,77],
"1/2/path2/vs5":[1,19],
"1/2/combine/vs5":[0,26],
"1/2/alternate/vs5":[0,11],
"1/2/flank/vs5":[0,20],
"1/5/barracks/vs2":[0,16],
"1/5/path1/vs2":[0,14],
"1/5/unit9/vs2":[-8,22],
"1/5/powers/vs2":[0,20],
"1/3/combine/vs4":[0,18],
"1/3/powers/vs4":[-2,18],
"1/3/powers/lead-1":[1,16],
"1/3/path0/vs4":[-1,22],
"1/3/path1/vs4":[-2,10],
"1/4/basic/vs3":[-3,8],
"1/4/basic/lead1":[-1,6],
"1/4/path2/vs3":[1,14],
"1/4/path2/lead1":[0.5,9],
"1/4/combine/vs3":[-1,13],
"1/4/combine/lead1":[0,6],
"1/4/unit7":[0,107],
"1/4/unit7/vs3":[0.5,16],
"1/4/unit7/lead1":[2,11],
"1/4/unit7/rank-1":[-2.5,17],
"1/4/path1/vs3":[0,7],
"1/4/path1/lead1":[1,5],
"1/4/unit8/vs3":[-3,12],
"1/4/unit8/lead1":[0,8],
"1/4/unit8/rank2":[0,5],
"1/4/defend/vs3":[0,12],
"1/4/defend/lead1":[-1,9],
"2/7/basic":[-2,53],
"2/7/basic/vs2":[0,14],
"2/7/basic/lead0":[-1,11],
"2/7/basic/rank1":[-2,53],
"2/7/unit7":[-7,59],
"2/7/unit7/vs2":[0,16],
"2/7/unit7/lead0":[-3,10],
"2/7/unit7/rank-1":[-7,59],
"2/7/flank":[2,72],
"2/7/flank/vs2":[0,8],
"2/7/flank/lead0":[1,15],
"2/7/flank/rank-1":[2,72],
"2/7/path1":[-3,41],
"2/7/path1/vs2":[-1,8],
"2/7/path1/lead0":[-1,7],
"2/7/path1/rank-1":[-3,41],
"2/2/unit7":[1,54],
"2/2/unit7/vs7":[0,12],
"2/2/unit7/lead0":[1,4],
"2/2/unit7/rank-1":[1,47],
"2/2/path0":[-2,29],
"2/2/path0/vs7":[0,2],
"2/2/path0/lead0":[0,2],
"2/2/path0/rank-1":[-2,29],
"2/2/alternate":[0,49],
"2/2/alternate/vs7":[0,6],
"2/2/alternate/lead0":[0,3],
"2/2/alternate/rank-1":[0,49],
"2/2/powers":[-1,47],
"2/2/powers/vs7":[0,8],
"2/2/powers/lead0":[1,6],
"2/2/powers/rank-1":[-1,47],
"2/2/unit7/lead-1":[1,33],
"2/2/path0/lead-1":[-1,11],
"2/2/alternate/lead-1":[-1,29],
"2/2/powers/lead-1":[-1,25],
"2/7/basic/lead1":[0,25],
"2/7/unit7/lead1":[-1,25],
"2/7/flank/lead1":[0,23],
"2/7/path1/lead1":[0,18],
"2/3/path1":[1,7],
"2/3/path1/vs1":[0,4],
"2/3/path1/lead-1":[1,6],
"2/3/path1/rank-1":[1,7],
"2/3/unit8":[1.5,65],
"2/3/unit8/vs1":[1,8],
"2/3/unit8/lead-1":[1,50],
"2/3/unit8/rank-1":[-1.5,21],
"2/3/powers":[-2,49],
"2/3/powers/vs1":[-1,8],
"2/3/powers/lead-1":[-2,35],
"2/3/powers/rank-1":[-2,49],
"2/3/path2":[2,34],
"2/3/path2/vs1":[2,5],
"2/3/path2/lead-1":[1,23],
"2/3/path2/rank-1":[2,34],
"2/1/path0":[1,40],
"2/1/path0/vs3":[1,4],
"2/1/path0/lead1":[0,15],
"2/1/path0/rank-1":[1,40],
"2/1/unit9":[-3,43],
"2/1/unit9/vs3":[1,8],
"2/1/unit9/lead1":[-3,17],
"2/1/unit9/rank-1":[-3,31],
"2/1/path1":[-1,33],
"2/1/path1/vs3":[-1,4],
"2/1/path1/lead1":[-2,12],
"2/1/path1/rank-1":[-1,33],
"2/1/unit6":[0.5,55],
"2/1/unit6/vs3":[3.5,11],
"2/1/unit6/lead1":[0,15],
"2/1/unit6/rank3":[3.5,30],
"2/0/path1":[-7,24],
"2/0/path1/vs4":[-1,1],
"2/0/path1/lead-1":[-1,2],
"2/0/path1/rank-1":[-7,24],
"2/0/unit9":[4.5,40],
"2/0/unit9/vs4":[1.5,5],
"2/0/unit9/lead-1":[-1,3],
"2/0/unit9/rank-1":[4.5,40],
"2/0/path2":[-0.5,61],
"2/0/path2/vs4":[1,4],
"2/0/path2/lead-1":[1,5],
"2/0/path2/rank-1":[-0.5,61],
"2/0/path0":[-1,12],
"2/0/path0/vs4":[0,1],
"2/0/path0/lead-1":[0,2],
"2/0/path0/rank-1":[-1,12],
"2/4/defend":[0,51],
"2/4/defend/vs0":[0,7],
"2/4/defend/lead1":[1,23],
"2/4/defend/rank-1":[0,51],
"2/4/unit9":[-1,40],
"2/4/unit9/vs0":[0,4],
"2/4/unit9/lead1":[0,16],
"2/4/unit9/rank-1":[-2,35],
"2/4/flank":[-2,39],
"2/4/flank/vs0":[0,3],
"2/4/flank/lead1":[0,19],
"2/4/flank/rank-1":[-2,39],
"2/4/path2":[3,29],
"2/4/path2/vs0":[1,3],
"2/4/path2/lead1":[2,10],
"2/4/path2/rank-1":[3,29],
"2/6/basic":[3.5,35],
"2/6/basic/vs5":[0,6],
"2/6/basic/lead0":[0,6],
"2/6/basic/rank1":[3.5,35],
"2/6/unit7":[0,48],
"2/6/unit7/vs5":[0,8],
"2/6/unit7/lead0":[0,7],
"2/6/unit7/rank2":[0,41],
"2/6/unit9":[-6.5,54],
"2/6/unit9/vs5":[0,10],
"2/6/unit9/lead0":[-1,15],
"2/6/unit9/rank-1":[-6.5,54],
"2/6/unit6":[-2,48],
"2/6/unit6/vs5":[0,7],
"2/6/unit6/lead0":[-2,11],
"2/6/unit6/rank-1":[-2,48],
"2/5/path0":[0,20],
"2/5/path0/vs6":[0,4],
"2/5/path0/lead0":[1,5],
"2/5/path0/rank-1":[0,20],
"2/5/barracks":[0,58],
"2/5/barracks/vs6":[0,7],
"2/5/barracks/lead0":[-1,16],
"2/5/barracks/rank-1":[0,58],
"2/5/basic":[-4,47],
"2/5/basic/vs6":[0,5],
"2/5/basic/lead0":[-2,11],
"2/5/basic/rank1":[-4,47],
"2/5/defend":[1,43],
"2/5/defend/vs6":[0,3],
"2/5/defend/lead0":[1,11],
"2/5/defend/rank-1":[1,43],
"2/7/unit7/vs3":[0,7],
"2/7/combine":[1,37],
"2/7/combine/vs3":[0,6],
"2/7/combine/lead1":[0,17],
"2/7/combine/rank-1":[1,37],
"2/7/unit8":[-13,39],
"2/7/unit8/vs3":[0,2],
"2/7/unit8/lead1":[-4,12],
"2/7/unit8/rank-1":[-13,39],
"2/7/path0":[-1,57],
"2/7/path0/vs3":[0,9],
"2/7/path0/lead1":[0,22],
"2/7/path0/rank-1":[-1,57],
"2/3/powers/vs7":[0,10],
"2/3/combine":[2,45],
"2/3/combine/vs7":[0,5],
"2/3/combine/lead-1":[0,31],
"2/3/combine/rank-1":[2,45],
"2/3/unit7":[-11,50],
"2/3/unit7/vs7":[0,10],
"2/3/unit7/lead-1":[-6,30],
"2/3/unit7/rank-1":[-11,50],
"2/3/unit8/vs7":[0,12],
"2/3/unit8/rank2":[3,40],
"2/4/unit8":[0.5,47],
"2/4/unit8/vs2":[0,4],
"2/4/unit8/lead1":[-1,27],
"2/4/unit8/rank-1":[0.5,41],
"2/4/combine":[-1,53],
"2/4/combine/vs2":[2,7],
"2/4/combine/lead1":[-1,22],
"2/4/combine/rank-1":[-1,53],
"2/4/powers":[-1,54],
"2/4/powers/vs2":[1,10],
"2/4/powers/lead1":[1,25],
"2/4/powers/rank-1":[-1,54],
"2/4/path1":[-2,20],
"2/4/path1/vs2":[-2,4],
"2/4/path1/lead1":[1,6],
"2/4/path1/rank-1":[-2,20],
"2/2/path2":[0,40],
"2/2/path2/vs4":[0,7],
"2/2/path2/lead-1":[0,21],
"2/2/path2/rank-1":[0,40],
"2/2/path0/vs4":[-1,5],
"2/2/alternate/vs4":[0,6],
"2/2/unit6":[2,51],
"2/2/unit6/vs4":[1,8],
"2/2/unit6/lead-1":[0,31],
"2/2/unit6/rank2":[2,46],
"2/2/path2/lead1":[0,15],
"2/2/path0/lead1":[-1,16],
"2/2/alternate/lead1":[1,17],
"2/2/unit6/lead1":[0,14],
"2/2/unit6/rank3":[0,4],
"2/4/unit8/lead-1":[0,15],
"2/4/combine/lead-1":[-1,22],
"2/4/powers/lead-1":[1,20],
"2/4/path1/lead-1":[-1,9],
"2/5/powers":[0,44],
"2/5/powers/vs1":[0,7],
"2/5/powers/lead-1":[1,12],
"2/5/powers/rank-1":[0,44],
"2/5/barracks/vs1":[-1,12],
"2/5/barracks/lead-1":[1,23],
"2/5/alternate":[-1,39],
"2/5/alternate/vs1":[0,10],
"2/5/alternate/lead-1":[0,16],
"2/5/alternate/rank-1":[-1,39],
"2/5/path0/vs1":[0,2],
"2/5/path0/lead-1":[0,9],
"2/1/combine":[-2.5,49],
"2/1/combine/vs5":[0,9],
"2/1/combine/lead1":[0,16],
"2/1/combine/rank-1":[-2.5,49],
"2/1/barracks":[-2,44],
"2/1/barracks/vs5":[0,8],
"2/1/barracks/lead1":[-2,21],
"2/1/barracks/rank-1":[-2,44],
"2/1/defend":[-1,68],
"2/1/defend/vs5":[0,6],
"2/1/defend/lead1":[0,20],
"2/1/defend/rank-1":[-1,68],
"2/1/flank":[0,41],
"2/1/flank/vs5":[0,6],
"2/1/flank/lead1":[0,13],
"2/1/flank/rank-1":[0,41],
"2/1/combine/lead-1":[-3,22],
"2/1/barracks/lead-1":[-1,15],
"2/1/defend/lead-1":[1,28],
"2/1/flank/lead-1":[1,19],
"2/5/powers/lead1":[-1,23],
"2/5/barracks/lead1":[0,19],
"2/5/alternate/lead1":[-2,15],
"2/5/path0/lead1":[-1,6],
"2/6/alternate":[-1,29],
"2/6/alternate/vs0":[0,8],
"2/6/alternate/lead-1":[0,9],
"2/6/alternate/rank-1":[-1,29],
"2/6/combine":[0,53],
"2/6/combine/vs0":[0,6],
"2/6/combine/lead-1":[0,16],
"2/6/combine/rank-1":[0,53],
"2/6/unit7/vs0":[0,11],
"2/6/unit7/lead-1":[-1,19],
"2/6/path2":[1.5,46],
"2/6/path2/vs0":[0,8],
"2/6/path2/lead-1":[0,11],
"2/6/path2/rank-1":[1.5,46],
"2/0/path2/vs6":[0,10],
"2/0/path2/lead1":[0.5,41],
"2/0/basic":[4.5,45],
"2/0/basic/vs6":[0,8],
"2/0/basic/lead1":[4,32],
"2/0/basic/rank1":[3,38],
"2/0/combine":[0,39],
"2/0/combine/vs6":[0,4],
"2/0/combine/lead1":[1,31],
"2/0/combine/rank-1":[0,39],
"2/0/flank":[-1.5,61],
"2/0/flank/vs6":[0,11],
"2/0/flank/lead1":[-2,43],
"2/0/flank/rank-1":[-1.5,61],
"2/0/alternate":[-4.5,58],
"2/0/alternate/vs6":[0,8],
"2/0/alternate/lead1":[-1,42],
"2/0/alternate/rank-1":[-4.5,58],
"2/0/unit8":[-1,41],
"2/0/unit8/vs6":[0,5],
"2/0/unit8/lead1":[-1,32],
"2/0/unit8/rank-1":[-1,34],
"2/6/path0":[5,42],
"2/6/path0/vs0":[0,9],
"2/6/path0/lead-1":[1,17],
"2/6/path0/rank-1":[5,42],
"2/7/path1/vs4":[-1,8],
"2/7/unit7/vs4":[-1,7],
"2/7/flank/vs4":[0,15],
"2/7/unit6":[1,34],
"2/7/unit6/vs4":[0,9],
"2/7/unit6/lead0":[0,9],
"2/7/unit6/rank2":[1,34],
"2/4/flank/vs7":[0,8],
"2/4/flank/lead0":[-2,7],
"2/4/defend/vs7":[1,7],
"2/4/defend/lead0":[-1,6],
"2/4/combine/vs7":[-1,12],
"2/4/combine/lead0":[1,9],
"2/4/unit6":[0,50],
"2/4/unit6/vs7":[1,13],
"2/4/unit6/lead0":[-2,6],
"2/4/unit6/rank-1":[-2,20],
"2/4/unit6/lead1":[2,30],
"2/4/unit6/rank0":[1,25],
"2/7/path1/lead-1":[-2,16],
"2/7/unit7/lead-1":[-3,24],
"2/7/flank/lead-1":[1,34],
"2/7/unit6/lead-1":[1,16],
"2/5/combine":[0,40],
"2/5/combine/vs3":[0,8],
"2/5/combine/lead1":[0,14],
"2/5/combine/rank-1":[0,40],
"2/5/powers/vs3":[-1,10],
"2/5/flank":[1,34],
"2/5/flank/vs3":[1,4],
"2/5/flank/lead1":[1,13],
"2/5/flank/rank-1":[1,34],
"2/5/basic/vs3":[-1,8],
"2/5/basic/lead1":[-2,17],
"2/3/alternate":[3,48],
"2/3/alternate/vs5":[-1,7],
"2/3/alternate/lead-1":[-2,34],
"2/3/alternate/rank-1":[3,48],
"2/3/path2/vs5":[1,5],
"2/3/unit7/vs5":[-1,12],
"2/3/defend":[-2,66],
"2/3/defend/vs5":[0,14],
"2/3/defend/lead-1":[-2,48],
"2/3/defend/rank-1":[-2,66],
"2/3/powers/vs5":[0,3],
"2/3/unit8/vs5":[1,11],
"2/3/unit8/rank1":[0,3],
"2/2/path2/vs6":[0,7],
"2/2/unit6/vs6":[0,10],
"2/2/defend":[1,63],
"2/2/defend/vs6":[0,9],
"2/2/defend/lead-1":[0,35],
"2/2/defend/rank-1":[1,63],
"2/2/powers/vs6":[0,5],
"2/6/flank":[4.5,59],
"2/6/flank/vs2":[1,12],
"2/6/flank/lead1":[4,37],
"2/6/flank/rank-1":[4.5,59],
"2/6/unit9/vs2":[-1,7],
"2/6/unit9/lead1":[-5.5,22],
"2/6/path0/vs2":[0,5],
"2/6/path0/lead1":[3,16],
"2/6/combine/vs2":[0,6],
"2/6/combine/lead1":[0,27],
"2/0/powers":[-1.5,52],
"2/0/powers/vs1":[-2,18],
"2/0/powers/lead0":[-0.5,10],
"2/0/powers/rank-1":[-1.5,52],
"2/0/path2/vs1":[-1,4],
"2/0/path2/lead0":[-2,15],
"2/0/basic/vs1":[1,3],
"2/0/basic/lead0":[-1,6],
"2/0/alternate/vs1":[-3,13],
"2/0/alternate/lead0":[-2,8],
"2/1/path1/vs0":[1,4],
"2/1/path1/lead0":[1,9],
"2/1/alternate":[4,51],
"2/1/alternate/vs0":[1,8],
"2/1/alternate/lead0":[2,12],
"2/1/alternate/rank-1":[4,51],
"2/1/defend/vs0":[2,7],
"2/1/defend/lead0":[-2,20],
"2/1/unit9/vs0":[-1,12],
"2/1/unit9/lead0":[1,12],
"2/1/path1/lead-1":[0,12],
"2/1/alternate/lead-1":[2,27],
"2/1/unit9/lead-1":[-1,14],
"2/0/combine/vs1":[1,3],
"2/0/path0/vs1":[0,3],
"2/0/path0/lead1":[0,9],
"2/0/powers/lead1":[0,35],
"2/7/path0/vs5":[0,12],
"2/7/path2":[1,41],
"2/7/path2/vs5":[0,4],
"2/7/path2/lead1":[1,14],
"2/7/path2/rank-1":[1,41],
"2/7/combine/vs5":[0,6],
"2/7/flank/vs5":[0,15],
"2/5/alternate/vs7":[1,8],
"2/5/unit9":[-10,59],
"2/5/unit9/vs7":[0,9],
"2/5/unit9/lead-1":[-5,30],
"2/5/unit9/rank-1":[-10,59],
"2/5/defend/vs7":[1,12],
"2/5/defend/lead-1":[0,17],
"2/5/unit6":[-1,53],
"2/5/unit6/vs7":[0,10],
"2/5/unit6/lead-1":[0,22],
"2/5/unit6/rank2":[0,29],
"2/5/basic/vs7":[0,6],
"2/5/basic/lead-1":[0,19],
"2/5/path0/vs7":[0,4],
"2/6/path1":[2,24],
"2/6/path1/vs4":[0,2],
"2/6/path1/lead1":[2,17],
"2/6/path1/rank-1":[2,24],
"2/6/barracks":[0,36],
"2/6/barracks/vs4":[0,8],
"2/6/barracks/lead1":[3,26],
"2/6/barracks/rank-1":[0,36],
"2/6/path2/vs4":[0.5,9],
"2/6/path2/lead1":[2.5,25],
"2/6/combine/vs4":[-2,8],
"2/4/unit6/vs6":[1,5],
"2/4/unit6/lead-1":[0,14],
"2/4/unit6/rank3":[1,5],
"2/4/unit9/vs6":[0,7],
"2/4/unit9/lead-1":[0,19],
"2/4/path2/vs6":[1,9],
"2/4/path2/lead-1":[1,13],
"2/4/barracks":[1,50],
"2/4/barracks/vs6":[1.5,11],
"2/4/barracks/lead-1":[2,23],
"2/4/barracks/rank-1":[1,50],
"2/0/path2/vs3":[0.5,11],
"2/0/unit7":[-2.5,43],
"2/0/unit7/vs3":[0.5,9],
"2/0/unit7/lead1":[-2,32],
"2/0/unit7/rank2":[1,23],
"2/0/basic/vs3":[1.5,12],
"2/0/flank/vs3":[-0.5,8],
"2/3/flank":[-2,65],
"2/3/flank/vs0":[1,16],
"2/3/flank/lead-1":[-1,45],
"2/3/flank/rank-1":[-2,65],
"2/3/combine/vs0":[1,7],
"2/3/unit8/vs0":[-2.5,13],
"2/3/alternate/vs0":[1,9],
"2/0/path1/vs3":[-1,2],
"2/0/path1/lead1":[-3,18],
"2/1/unit9/vs2":[0,4],
"2/1/unit9/rank2":[0,7],
"2/1/unit7":[-15,50],
"2/1/unit7/vs2":[0,4],
"2/1/unit7/lead-1":[-5,25],
"2/1/unit7/rank-1":[-15,50],
"2/1/flank/vs2":[0,3],
"2/1/alternate/vs2":[0,6],
"2/2/alternate/vs1":[0,13],
"2/2/powers/vs1":[0,8],
"2/2/powers/lead1":[-1,16],
"2/2/path0/vs1":[0,3],
"2/2/unit7/vs1":[0,5],
"2/2/unit7/lead1":[-1,17],
"2/7/unit7/vs6":[-4,8],
"2/7/alternate":[-1,43],
"2/7/alternate/vs6":[0,12],
"2/7/alternate/lead0":[0,9],
"2/7/alternate/rank-1":[-1,43],
"2/7/barracks":[-1,45],
"2/7/barracks/vs6":[-1,8],
"2/7/barracks/lead0":[-1,13],
"2/7/barracks/rank-1":[-1,45],
"2/7/flank/vs6":[2,12],
"2/6/defend":[0,52],
"2/6/defend/vs7":[1,14],
"2/6/defend/lead0":[-1,12],
"2/6/defend/rank-1":[0,52],
"2/6/combine/vs7":[0,11],
"2/6/combine/lead0":[0,10],
"2/6/unit7/vs7":[0,8],
"2/6/barracks/vs7":[0,6],
"2/6/barracks/lead0":[-3,5],
"2/6/defend/lead1":[1,27],
"2/6/unit7/lead1":[1,22],
"2/7/alternate/lead-1":[-1,17],
"2/7/barracks/lead-1":[0,21],
"2/0/combine/vs5":[1,9],
"2/0/defend":[-1,50],
"2/0/defend/vs5":[-1,10],
"2/0/defend/lead1":[-1,34],
"2/0/defend/rank-1":[-1,50],
"2/0/path2/vs5":[-2,10],
"2/0/alternate/vs5":[0,8],
"2/5/barracks/vs0":[-1,12],
"2/5/unit7":[4,43],
"2/5/unit7/vs0":[-1,10],
"2/5/unit7/lead-1":[3,12],
"2/5/unit7/rank-1":[0,23],
"2/5/unit6/vs0":[0,8],
"2/5/combine/vs0":[0,10],
"2/5/combine/lead-1":[0,18],
"2/5/unit7/rank0":[4,20],
"2/1/unit9/vs4":[0,4],
"2/1/path1/vs4":[0,5],
"2/1/flank/vs4":[-1,6],
"2/1/flank/lead0":[-1,9],
"2/1/path0/vs4":[-1,13],
"2/1/path0/lead0":[-1,13],
"2/4/barracks/vs1":[0,8],
"2/4/barracks/lead0":[-2,8],
"2/4/unit7":[4.5,46],
"2/4/unit7/vs1":[0,9],
"2/4/unit7/lead0":[0,4],
"2/4/unit7/rank3":[0,28],
"2/4/path1/vs1":[0,7],
"2/4/path1/lead0":[-2,5],
"2/4/flank/vs1":[0,9],
"2/4/barracks/lead1":[1,19],
"2/4/unit7/lead1":[2.5,24],
"2/1/path0/lead-1":[2,12],
"2/2/path2/vs3":[0,8],
"2/2/flank":[2,43],
"2/2/flank/vs3":[0,10],
"2/2/flank/lead1":[0,19],
"2/2/flank/rank-1":[2,43],
"2/2/unit9":[-2,51],
"2/2/unit9/vs3":[0,8],
"2/2/unit9/lead1":[-2,20],
"2/2/unit9/rank-1":[-2,51],
"2/2/defend/vs3":[1,10],
"2/2/defend/lead1":[1,22],
"2/3/barracks":[3,41],
"2/3/barracks/vs2":[1,8],
"2/3/barracks/lead-1":[0,28],
"2/3/barracks/rank-1":[3,41],
"2/3/unit7/vs2":[-3,5],
"2/3/path2/vs2":[0,7],
"2/3/flank/vs2":[0,13],
"2/3/path0":[-1,21],
"2/3/path0/vs2":[0,1],
"2/3/path0/lead-1":[-1,12],
"2/3/path0/rank-1":[-1,21],
"2/3/combine/vs2":[0,7],
"2/3/defend/vs2":[0,5],
"2/7/defend":[0,36],
"2/7/defend/vs0":[-1,6],
"2/7/defend/lead-1":[0,18],
"2/7/defend/rank-1":[0,36],
"2/7/combine/vs0":[1,8],
"2/7/combine/lead-1":[1,16],
"2/7/path2/vs0":[1,4],
"2/7/path2/lead-1":[-1,18],
"2/7/path0/vs0":[1,11],
"2/7/path0/lead-1":[-1,23],
"2/0/path0/vs7":[-1,4],
"2/0/path2/vs7":[1,14],
"2/0/flank/vs7":[-2,9],
"2/0/defend/vs7":[1,7],
"2/1/combine/vs6":[-3,9],
"2/1/path2":[-3,41],
"2/1/path2/vs6":[-2,7],
"2/1/path2/lead1":[0,17],
"2/1/path2/rank-1":[-3,41],
"2/1/barracks/vs6":[-2,8],
"2/1/powers":[-1,39],
"2/1/powers/vs6":[-2,7],
"2/1/powers/lead1":[-1,13],
"2/1/powers/rank-1":[-1,39],
"2/6/flank/vs1":[1,13],
"2/6/flank/lead-1":[0.5,12],
"2/6/unit6/vs1":[1,8],
"2/6/unit6/lead-1":[0,12],
"2/6/combine/vs1":[1,7],
"2/6/basic/vs1":[1,9],
"2/6/basic/lead-1":[-0.5,12],
"2/6/path1/vs1":[1,6],
"2/6/unit6/lead1":[0,25],
"2/6/unit7/vs1":[1,6],
"2/1/path2/lead-1":[-2,11],
"2/1/powers/lead-1":[1,14],
"2/3/unit8/vs4":[0,6],
"2/3/flank/vs4":[0,6],
"2/3/basic":[-0.5,38],
"2/3/basic/vs4":[-1,4],
"2/3/basic/lead-1":[-2.5,25],
"2/3/basic/rank1":[-0.5,38],
"2/3/alternate/vs4":[0,9],
"2/4/alternate":[2,45],
"2/4/alternate/vs3":[1,8],
"2/4/alternate/lead1":[0,24],
"2/4/alternate/rank-1":[2,45],
"2/4/flank/vs3":[-1,5],
"2/4/combine/vs3":[0,7],
"2/4/defend/vs3":[0,5],
"2/4/path2/vs3":[1,3],
"2/4/unit6/vs3":[0,9],
"2/4/basic":[2.5,34],
"2/4/basic/vs3":[0,8],
"2/4/basic/lead1":[1,13],
"2/4/basic/rank1":[0,29],
"2/7/unit8/vs1":[0,10],
"2/7/unit8/lead-1":[-8,23],
"2/7/path0/vs1":[0,10],
"2/7/path2/vs1":[1,10],
"2/7/defend/vs1":[0,10],
"2/1/path1/vs7":[0,11],
"2/1/path0/vs7":[0,5],
"2/1/unit8":[-3,36],
"2/1/unit8/vs7":[-3,8],
"2/1/unit8/lead1":[-3,14],
"2/1/unit8/rank-1":[-2,32],
"2/1/barracks/vs7":[0,7],
"2/2/unit7/vs0":[0,6],
"2/2/combine":[2,53],
"2/2/combine/vs0":[1,14],
"2/2/combine/lead-1":[1,35],
"2/2/combine/rank-1":[2,53],
"2/2/barracks":[-3,42],
"2/2/barracks/vs0":[0,8],
"2/2/barracks/lead-1":[-1,24],
"2/2/barracks/rank-1":[-3,42],
"2/2/basic":[-3,40],
"2/2/basic/vs0":[0,6],
"2/2/basic/lead-1":[-1,27],
"2/2/basic/rank1":[-3,40],
"2/0/unit9/vs2":[0,6],
"2/0/unit9/lead1":[6.5,27],
"2/0/unit7/vs2":[0,7],
"2/0/barracks":[3.5,47],
"2/0/barracks/vs2":[0,8],
"2/0/barracks/lead1":[2,30],
"2/0/barracks/rank-1":[3.5,47],
"2/0/path2/vs2":[0,8],
"2/3/flank/vs6":[0,2],
"2/3/defend/vs6":[-1,14],
"2/3/alternate/vs6":[1,4],
"2/3/unit9":[-6,43],
"2/3/unit9/vs6":[-1,9],
"2/3/unit9/lead-1":[-5,31],
"2/3/unit9/rank-1":[-6,43],
"2/6/unit7/vs3":[0,3],
"2/6/unit7/rank3":[0,7],
"2/6/unit8":[2,40],
"2/6/unit8/vs3":[0,5],
"2/6/unit8/lead1":[2,25],
"2/6/unit8/rank-1":[2,38],
"2/6/path1/vs3":[1,4],
"2/6/combine/vs3":[0,10],
"2/4/alternate/vs5":[-2,8],
"2/4/path0":[-2,22],
"2/4/path0/vs5":[-2,5],
"2/4/path0/lead1":[-2,10],
"2/4/path0/rank-1":[-2,22],
"2/4/unit8/vs5":[-1,12],
"2/4/unit6/vs5":[-1,10],
"2/5/unit7/vs4":[3,6],
"2/5/path1":[-2,28],
"2/5/path1/vs4":[-2,3],
"2/5/path1/lead-1":[-2,9],
"2/5/path1/rank-1":[-2,28],
"2/5/path2":[-2,47],
"2/5/path2/vs4":[0,6],
"2/5/path2/lead-1":[0,14],
"2/5/path2/rank-1":[-2,47],
"2/5/flank/vs4":[0,6],
"2/5/flank/lead-1":[0,16],
"2/5/path0/vs4":[0,3],
"2/5/alternate/vs4":[0,7],
"2/5/basic/vs4":[0,7],
"2/4/unit9/vs5":[-1,6],
"1/7/unit6/vs4":[0,16],
"1/7/combine/vs4":[1,24],
"1/7/alternate":[5,92],
"1/7/alternate/vs4":[3,14],
"1/7/alternate/lead0":[5,74],
"1/7/alternate/rank-1":[5,92],
"1/7/path1/vs4":[-2,10],
"1/4/powers/vs7":[-3,26],
"1/4/alternate/vs7":[0,9],
"1/4/alternate/lead0":[1.5,60],
"1/5/unit7/vs3":[4,10],
"1/5/combine":[-2,117],
"1/5/combine/vs3":[0,25],
"1/5/combine/lead0":[-2,104],
"1/5/combine/rank-1":[-2,117],
"1/3/alternate/vs5":[5,16],
"1/3/unit9/vs5":[-8,22],
"1/6/barracks/vs2":[0,10],
"1/6/unit8/vs2":[-1,20],
"1/6/defend/vs2":[2,15],
"1/2/unit8/vs6":[1,15],
"1/2/unit8/lead-1":[2,16],
"1/2/path0":[1,87],
"1/2/path0/vs6":[0,6],
"1/2/path0/lead-1":[-2,16],
"1/2/path0/rank-1":[1,87],
"1/2/flank/vs6":[-1,17],
"1/2/flank/lead-1":[0,25],
"1/0/combine/vs1":[4,16],
"1/0/path0/vs1":[-2,15],
"1/0/alternate/vs1":[-2,10],
"1/1/path1/vs0":[1,12],
"1/1/unit6":[-20,102],
"1/1/unit6/vs0":[0,14],
"1/1/unit6/lead0":[-18,82],
"1/1/unit6/rank1":[0,46],
"1/1/path2/vs0":[0,10],
"1/0/barracks/vs1":[3,14],
"1/0/basic/vs1":[0,14],
"1/7/defend/vs5":[0,16],
"1/7/unit6/vs5":[0,14],
"1/7/unit7":[-22,98],
"1/7/unit7/vs5":[-5,14],
"1/7/unit7/lead0":[-22,80],
"1/7/unit7/rank-1":[-22,98],
"1/5/barracks/vs7":[2,10],
"1/5/flank/vs7":[0,12],
"1/5/unit7/vs7":[0,12],
"1/5/combine/vs7":[0,17],
"1/5/unit9/vs7":[0,12],
"1/6/flank/vs4":[-0.5,14],
"1/6/unit8/vs4":[-1.5,11],
"1/6/path1/vs4":[-4,18],
"1/6/alternate/vs4":[2,12],
"1/4/unit6/vs6":[2.5,16],
"1/4/unit6/lead-1":[-1.5,30],
"1/4/unit6/rank2":[2.5,9],
"1/4/flank/vs6":[-1.5,14],
"1/4/path0/vs6":[-1,19],
"1/0/powers/vs3":[2.5,14],
"1/0/combine/vs3":[1,20],
"1/3/unit7/vs0":[-6,13],
"1/3/unit8/vs0":[-9.5,17],
"1/3/unit8/rank-1":[-14.5,36],
"1/3/path0/vs0":[1,7],
"1/0/combine/lead1":[5,34],
"1/1/unit6/vs2":[-1,11],
"1/1/unit6/rank-1":[-21,55],
"1/1/defend/vs2":[-1,11],
"1/1/combine/vs2":[0,23],
"1/2/path0/vs1":[0,14],
"1/2/path0/lead0":[2,66],
"1/2/unit9/vs1":[0,15],
"1/1/barracks/vs2":[1,18],
"1/7/barracks/vs6":[2,14],
"1/7/combine/vs6":[1,6],
"1/6/alternate/vs7":[4,24],
"1/6/unit8/vs7":[1,17],
"1/7/barracks/lead-1":[-2,8],
"1/0/barracks/vs5":[4,18],
"1/0/basic/vs5":[3,15],
"1/0/flank":[1,99],
"1/0/flank/vs5":[0,15],
"1/0/flank/lead0":[-1,52],
"1/0/flank/rank-1":[1,99],
"1/5/powers/vs0":[0,11],
"1/5/basic/vs0":[-1,16],
"1/1/unit6/vs4":[0,19],
"1/1/flank/vs4":[1,15],
"1/1/barracks/vs4":[2,20],
"1/1/powers/vs4":[3,17],
"1/4/alternate/vs1":[0,16],
"1/4/barracks/vs1":[-3,20],
"1/4/unit7/vs1":[1,12],
"1/4/unit7/lead0":[-2,84],
"1/4/unit7/rank2":[2,45],
"1/4/unit8/vs1":[0,9],
"1/4/unit8/lead0":[-14,61],
"1/2/basic/vs3":[-3,15],
"1/2/unit9/vs3":[-2,17],
"1/2/barracks/vs3":[2,9],
"1/3/barracks/lead0":[-2.5,56],
"1/3/unit8/vs2":[-1,16],
"1/3/unit6/vs2":[-13,14],
"1/7/powers/vs0":[0,14],
"1/7/barracks/vs0":[-1,14],
"1/7/unit8/vs0":[-9,18],
"1/0/barracks/vs7":[-1,23],
"1/0/basic/vs7":[-6,19],
"1/0/defend/vs7":[-1,9],
"1/1/path2/vs6":[-3,8],
"1/1/unit6/vs6":[-3,15],
"1/1/unit6/lead-1":[-2,15],
"1/1/flank/vs6":[-2,16],
"1/1/flank/lead-1":[-3,17],
"1/6/unit9/vs1":[-5,20],
"1/2/unit9/vs5":[0,17],
"1/2/unit7/vs5":[0,13],
"1/2/path1/vs5":[0,12],
"1/5/defend/vs2":[0,14],
"1/5/unit7/vs2":[0,14],
"1/5/flank/vs2":[0,16],
"1/3/flank/vs4":[-1,12],
"1/3/unit7/vs4":[-10,18],
"1/3/alternate/vs4":[1,6],
"1/3/unit9/vs4":[-8,18],
"1/4/unit6/vs-1":[0,2],
"1/4/unit6/lead1":[0,6],
"1/4/unit7/vs-1":[1,2],
"1/4/flank/vs-1":[0,1],
"1/4/flank/lead1":[-1,5],
"1/4/path0/vs-1":[0,2],
"1/4/path0/lead1":[0,5],
"1/4/unit8/vs-1":[0,2],
"1/7/defend/vs1":[1,14],
"1/7/unit6/vs1":[0,20],
"1/1/unit7/vs7":[-15,15],
"1/1/defend/vs7":[-2,13],
"1/1/powers/vs7":[-1,9],
"1/2/path2/vs0":[0,7],
"1/2/unit9/vs0":[-1,11],
"1/2/unit7/vs0":[-1,21],
"1/0/path2/vs2":[1,15],
"1/2/path0/vs0":[0,17],
"1/2/basic/vs0":[0,9],
"1/3/unit7/vs6":[-10,15],
"1/3/unit8/vs6":[0,20],
"1/6/combine/vs3":[-2,11],
"1/6/path2/vs3":[1,9],
"1/6/unit6/vs3":[-5,16],
"1/6/path1/vs3":[0,11],
"1/6/unit6/lead1":[-8,51],
"1/3/unit8/lead-1":[-1,30],
"1/3/unit9/vs6":[-7,13],
"1/4/alternate/vs5":[2,13],
"1/4/defend/vs5":[-3,12],
"1/4/path0/vs5":[-3,19],
"1/4/combine/vs5":[-3,15],
"1/5/unit8/vs4":[-2,15],
"1/4/unit8/vs5":[-7,12],
"1/4/unit7/vs5":[1,21],
"1/4/unit7/rank1":[0.5,43],
"1/7/barracks/vs2":[0,16],
"1/7/flank/vs2":[0,20],
"1/7/unit7/vs2":[-2,16],
"1/2/combine/vs7":[0,12],
"1/2/path0/vs7":[0,20],
"1/2/unit7/vs7":[0,10],
"1/3/alternate/vs1":[3,19],
"1/3/flank/vs1":[-1,18],
"1/3/path2/vs1":[2,11],
"1/3/unit8/vs1":[-5,19],
"1/1/alternate/vs3":[-1,20],
"1/1/barracks/vs3":[-4,12],
"1/4/basic/vs0":[-2.5,11],
"1/4/basic/lead-1":[-1,19],
"1/4/unit7/vs0":[-1,11],
"1/4/unit7/lead-1":[0,12],
"1/4/path0/vs0":[0,16],
"1/0/unit7/vs4":[-6.5,16],
"1/0/unit7/rank-1":[-24.5,53],
"1/0/path0/vs4":[-2.5,12],
"1/0/path0/lead1":[-1,15],
"1/0/alternate/vs4":[-0.5,15],
"1/0/powers/vs4":[-2,19],
"1/4/path1/vs0":[-2,13],
"1/4/path2/vs0":[0.5,10],
"1/4/barracks/vs0":[-2,14],
"1/5/path1/vs6":[-2,12],
"1/5/alternate/vs6":[-1,13],
"1/5/path0":[-2,80],
"1/5/path0/vs6":[0,16],
"1/5/path0/lead-1":[-2,8],
"1/5/path0/rank-1":[-2,80],
"1/5/basic/lead-1":[-2,10],
"1/6/unit6/vs5":[-1,8],
"1/6/path0/vs5":[1,24],
"1/6/unit7/vs5":[0,21],
"1/6/path0/lead0":[4,46],
"1/5/path0/lead0":[0,71],
"1/7/path2/vs3":[0,16],
"1/7/barracks/vs3":[0,14],
"1/3/flank/vs7":[0,19],
"1/3/basic":[-3.5,87],
"1/3/basic/vs7":[0,16],
"1/3/basic/lead0":[-1.5,59],
"1/3/basic/rank1":[-3.5,87],
"1/3/barracks/vs7":[-1,11],
"1/3/basic/lead-1":[-2,23],
"1/4/unit6/vs2":[-6,21],
"1/4/combine/vs2":[0,16],
"1/4/unit8/vs2":[-5,17],
"1/4/unit9/vs2":[-5,17],
"1/2/basic/vs4":[-6,17],
"1/2/path0/vs4":[-1,13],
"1/2/barracks/vs4":[-2,9],
"1/5/combine/vs1":[0,20],
"1/5/path0/vs1":[1,17],
"1/5/unit9/vs1":[-2,12],
"1/1/unit9/vs5":[0,7],
"1/1/combine/vs5":[-1,16],
"1/1/flank/vs5":[0,15],
"1/1/alternate/vs5":[0,17],
"1/6/barracks/vs0":[1,13],
"1/6/path0/vs0":[2,15],
"1/6/combine/vs0":[0,11],
"1/6/unit7/vs0":[0,8],
"1/0/unit6/vs6":[-5,14],
"1/0/unit6/lead-1":[-1,3],
"1/0/unit9/vs6":[-14,20],
"1/0/unit9/lead-1":[-6,9],
"1/0/barracks/lead-1":[-1,1],
"1/0/flank/vs6":[0,15],
"1/0/flank/lead-1":[1,3],
"1/6/unit9/vs0":[-1,18],
"1/6/unit8/vs0":[0,15],
"3/6/basic":[-1,30],
"3/6/basic/vs4":[1,3],
"3/6/basic/lead0":[1,2],
"3/6/basic/rank2":[1,4],
"3/6/path1":[-1,21],
"3/6/path1/vs4":[1,2],
"3/6/path1/lead0":[1,6],
"3/6/path1/rank-1":[-1,21],
"3/6/unit8":[4,30],
"3/6/unit8/vs4":[2,5],
"3/6/unit8/lead0":[1,4],
"3/6/unit8/rank0":[4,23],
"3/6/barracks":[-1.5,43],
"3/6/barracks/vs4":[0.5,5],
"3/6/barracks/lead0":[1,9],
"3/6/barracks/rank-1":[-1.5,43],
"3/4/combine":[0,34],
"3/4/combine/vs6":[0,6],
"3/4/combine/lead0":[-2.5,13],
"3/4/combine/rank-1":[0,34],
"3/4/unit7":[-3,27],
"3/4/unit7/vs6":[-2,2],
"3/4/unit7/lead0":[-2,8],
"3/4/unit7/rank-1":[-3,7],
"3/4/basic":[-2,26],
"3/4/basic/vs6":[-1,6],
"3/4/basic/lead0":[-1,8],
"3/4/basic/rank1":[-1,13],
"3/4/flank":[-0.5,24],
"3/4/flank/vs6":[-0.5,4],
"3/4/flank/lead0":[-1.5,6],
"3/4/flank/rank-1":[-0.5,24],
"3/6/combine":[-2,29],
"3/6/combine/vs4":[-1,6],
"3/6/combine/lead0":[0,2],
"3/6/combine/rank-1":[-2,29],
"3/6/unit9":[-3.5,39],
"3/6/unit9/vs4":[1.5,4],
"3/6/unit9/lead0":[-1,6],
"3/6/unit9/rank-1":[-3.5,39],
"3/0/powers":[0,44],
"3/0/powers/vs3":[0,7],
"3/0/powers/lead-1":[0,8],
"3/0/powers/rank-1":[0,44],
"3/0/unit7":[-1.5,31],
"3/0/unit7/vs3":[-1.5,5],
"3/0/unit7/lead-1":[0,7],
"3/0/unit7/rank3":[1,16],
"3/0/path2":[6.5,34],
"3/0/path2/vs3":[1,5],
"3/0/path2/lead-1":[2,7],
"3/0/path2/rank-1":[6.5,34],
"3/0/flank":[-3.5,38],
"3/0/flank/vs3":[-2,8],
"3/0/flank/lead-1":[0,4],
"3/0/flank/rank-1":[-3.5,38],
"3/3/unit9":[-1.5,41],
"3/3/unit9/vs0":[0,3],
"3/3/unit9/lead1":[0,13],
"3/3/unit9/rank-1":[-1.5,41],
"3/3/alternate":[-3,44],
"3/3/alternate/vs0":[-1,11],
"3/3/alternate/lead1":[-2,20],
"3/3/alternate/rank-1":[-3,44],
"3/3/basic":[-3.5,35],
"3/3/basic/vs0":[-1.5,4],
"3/3/basic/lead1":[-2,12],
"3/3/basic/rank1":[-3.5,35],
"3/3/path1":[-1,14],
"3/3/path1/vs0":[0,4],
"3/3/path1/lead1":[-1,10],
"3/3/path1/rank-1":[-1,14],
"3/7/basic":[-1,28],
"3/7/basic/vs6":[0,4],
"3/7/basic/lead-1":[-1,16],
"3/7/basic/rank1":[-1,28],
"3/7/path1":[1,40],
"3/7/path1/vs6":[0,12],
"3/7/path1/lead-1":[1,24],
"3/7/path1/rank-1":[1,40],
"3/7/unit7":[1,25],
"3/7/unit7/vs6":[1,6],
"3/7/unit7/lead-1":[1,10],
"3/7/unit7/rank0":[1,21],
"3/7/path2":[0,30],
"3/7/path2/vs6":[0,6],
"3/7/path2/lead-1":[0,19],
"3/7/path2/rank-1":[0,30],
"3/6/unit9/vs7":[-1,13],
"3/6/unit9/lead1":[-3,21],
"3/6/combine/vs7":[0,6],
"3/6/combine/lead1":[-1,16],
"3/6/unit8/vs7":[0,4],
"3/6/unit8/lead1":[2,17],
"3/6/unit8/rank1":[0,2],
"3/6/basic/vs7":[0,9],
"3/6/basic/lead1":[0,17],
"3/6/basic/rank1":[-2,26],
"3/5/flank":[-2,26],
"3/5/flank/vs0":[-1,5],
"3/5/flank/lead-1":[-1,13],
"3/5/flank/rank-1":[-2,26],
"3/5/defend":[0,19],
"3/5/defend/vs0":[0,4],
"3/5/defend/lead-1":[0,13],
"3/5/defend/rank-1":[0,19],
"3/5/unit8":[-7,30],
"3/5/unit8/vs0":[-3,6],
"3/5/unit8/lead-1":[-3,16],
"3/5/unit8/rank-1":[-7,28],
"3/5/unit7":[0,22],
"3/5/unit7/vs0":[0,6],
"3/5/unit7/lead-1":[0,11],
"3/5/unit7/rank0":[0,14],
"3/0/barracks":[2,27],
"3/0/barracks/vs5":[0,3],
"3/0/barracks/lead1":[1,19],
"3/0/barracks/rank-1":[2,27],
"3/0/unit8":[-3.5,35],
"3/0/unit8/vs5":[0,8],
"3/0/unit8/lead1":[-3.5,25],
"3/0/unit8/rank-1":[-3.5,32],
"3/0/alternate":[4,43],
"3/0/alternate/vs5":[0,6],
"3/0/alternate/lead1":[3,27],
"3/0/alternate/rank-1":[4,43],
"3/0/combine":[2.5,44],
"3/0/combine/vs5":[0,4],
"3/0/combine/lead1":[-1.5,29],
"3/0/combine/rank-1":[2.5,44],
"3/1/flank":[2,32],
"3/1/flank/vs4":[0,11],
"3/1/flank/lead-1":[0,12],
"3/1/flank/rank-1":[2,32],
"3/1/unit9":[-3,37],
"3/1/unit9/vs4":[0,6],
"3/1/unit9/lead-1":[-1,10],
"3/1/unit9/rank0":[-3,29],
"3/1/basic":[1,41],
"3/1/basic/vs4":[-1,14],
"3/1/basic/lead-1":[1,10],
"3/1/basic/rank1":[1,39],
"3/1/path0":[-1,18],
"3/1/path0/vs4":[0,8],
"3/1/path0/lead-1":[-1,7],
"3/1/path0/rank-1":[-1,18],
"3/4/basic/vs1":[0,5],
"3/4/basic/lead1":[-1,10],
"3/4/basic/rank2":[-1,13],
"3/4/barracks":[-1.5,38],
"3/4/barracks/vs1":[0,10],
"3/4/barracks/lead1":[2,18],
"3/4/barracks/rank-1":[-1.5,38],
"3/4/unit9":[0,35],
"3/4/unit9/vs1":[0,12],
"3/4/unit9/lead1":[1,18],
"3/4/unit9/rank0":[-2,15],
"3/4/path2":[0.5,19],
"3/4/path2/vs1":[1,10],
"3/4/path2/lead1":[0,5],
"3/4/path2/rank-1":[0.5,19],
"3/4/path2/lead-1":[1,9],
"3/4/path1":[0,3],
"3/4/path1/vs1":[0,1],
"3/4/path1/lead-1":[0,2],
"3/4/path1/rank-1":[0,3],
"3/4/basic/lead-1":[0,8],
"3/4/barracks/lead-1":[0,12],
"3/1/barracks":[0.5,40],
"3/1/barracks/vs4":[0,6],
"3/1/barracks/lead1":[0.5,23],
"3/1/barracks/rank-1":[0.5,40],
"3/1/basic/lead1":[0,22],
"3/1/path2":[0,29],
"3/1/path2/vs4":[0,5],
"3/1/path2/lead1":[0,16],
"3/1/path2/rank-1":[0,29],
"3/1/flank/lead1":[2,16],
"3/2/flank":[0,24],
"3/2/flank/vs3":[0,7],
"3/2/flank/lead-1":[1,16],
"3/2/flank/rank-1":[0,24],
"3/2/path1":[-1,11],
"3/2/path1/vs3":[0,6],
"3/2/path1/lead-1":[0,4],
"3/2/path1/rank-1":[-1,11],
"3/2/barracks":[0,22],
"3/2/barracks/vs3":[-1,5],
"3/2/barracks/lead-1":[1,12],
"3/2/barracks/rank-1":[0,22],
"3/2/defend":[0,16],
"3/2/defend/vs3":[0,7],
"3/2/defend/lead-1":[0,11],
"3/2/defend/rank-1":[0,16],
"3/3/path2":[2,28],
"3/3/path2/vs2":[0,6],
"3/3/path2/lead1":[0,10],
"3/3/path2/rank-1":[2,28],
"3/3/barracks":[0.5,34],
"3/3/barracks/vs2":[0,5],
"3/3/barracks/lead1":[1,9],
"3/3/barracks/rank-1":[0.5,34],
"3/3/alternate/vs2":[0,9],
"3/3/flank":[-1,44],
"3/3/flank/vs2":[0,8],
"3/3/flank/lead1":[-2,16],
"3/3/flank/rank-1":[-1,44],
"3/1/path2/vs6":[0,11],
"3/1/basic/vs6":[0,11],
"3/1/unit6":[1.5,30],
"3/1/unit6/vs6":[1,9],
"3/1/unit6/lead1":[1.5,16],
"3/1/unit6/rank-1":[1,9],
"3/1/barracks/vs6":[0,8],
"3/6/barracks/vs1":[-1,12],
"3/6/barracks/lead-1":[-0.5,19],
"3/6/combine/vs1":[-1,7],
"3/6/combine/lead-1":[-1,11],
"3/6/defend":[-4,37],
"3/6/defend/vs1":[-1,9],
"3/6/defend/lead-1":[-1,12],
"3/6/defend/rank-1":[-4,37],
"3/6/path2":[0.5,19],
"3/6/path2/vs1":[1,2],
"3/6/path2/lead-1":[0.5,7],
"3/6/path2/rank-1":[0.5,19],
"3/6/path2/lead1":[0,7],
"3/6/defend/lead1":[-1,18],
"3/6/unit9/vs1":[-2,7],
"3/6/unit6":[0.5,38],
"3/6/unit6/vs1":[0,5],
"3/6/unit6/lead1":[1,21],
"3/6/unit6/rank0":[0,1],
"3/1/path2/lead-1":[0,8],
"3/1/unit6/lead-1":[0,10],
"3/1/barracks/lead-1":[0,9],
"3/4/unit7/vs3":[0,7],
"3/4/combine/vs3":[1,5],
"3/4/flank/vs3":[-1,2],
"3/4/defend":[-2,36],
"3/4/defend/vs3":[-2,8],
"3/4/defend/lead0":[0,10],
"3/4/defend/rank-1":[-2,36],
"3/3/defend":[-1.5,48],
"3/3/defend/vs4":[-1,10],
"3/3/defend/lead0":[1.5,9],
"3/3/defend/rank-1":[-1.5,48],
"3/3/basic/vs4":[1,4],
"3/3/basic/lead0":[1.5,8],
"3/3/barracks/vs4":[1,5],
"3/3/barracks/lead0":[0.5,8],
"3/3/path0":[0,13],
"3/3/path0/vs4":[0,2],
"3/3/path0/lead0":[0,2],
"3/3/path0/rank-1":[0,13],
"3/7/basic/vs1":[0,4],
"3/7/unit6":[1,30],
"3/7/unit6/vs1":[0,1],
"3/7/unit6/lead-1":[1,12],
"3/7/unit6/rank3":[1,29],
"3/7/path1/vs1":[0,4],
"3/7/combine":[0,48],
"3/7/combine/vs1":[0,3],
"3/7/combine/lead-1":[-1,20],
"3/7/combine/rank-1":[0,48],
"3/1/unit6/vs7":[-1,4],
"3/1/unit6/rank0":[-1,8],
"3/1/path1":[-1,16],
"3/1/path1/vs7":[0,1],
"3/1/path1/lead1":[-1,9],
"3/1/path1/rank-1":[-1,16],
"3/1/defend":[-3.5,32],
"3/1/defend/vs7":[0,8],
"3/1/defend/lead1":[-0.5,19],
"3/1/defend/rank-1":[-3.5,32],
"3/1/unit8":[-3,32],
"3/1/unit8/vs7":[0,2],
"3/1/unit8/lead1":[0,18],
"3/1/unit8/rank-1":[-4,23],
"3/0/unit9":[-4.5,37],
"3/0/unit9/vs2":[0,5],
"3/0/unit9/lead-1":[2,5],
"3/0/unit9/rank-1":[-3,30],
"3/0/path2/vs2":[3,4],
"3/0/unit8/vs2":[1,3],
"3/0/unit8/lead-1":[1,9],
"3/0/powers/vs2":[0,3],
"3/2/combine":[0,26],
"3/2/combine/vs0":[-1,6],
"3/2/combine/lead1":[-1,8],
"3/2/combine/rank-1":[0,26],
"3/2/unit7":[1,16],
"3/2/unit7/vs0":[1,4],
"3/2/unit7/lead1":[-1,4],
"3/2/unit7/rank1":[0,1],
"3/2/flank/vs0":[-1,7],
"3/2/flank/lead1":[-1,3],
"3/2/unit8":[-1,18],
"3/2/unit8/vs0":[-1,8],
"3/2/unit8/lead1":[-1,5],
"3/2/unit8/rank-1":[-1,18],
"3/3/powers":[-2,38],
"3/3/powers/vs6":[0,5],
"3/3/powers/lead-1":[-1,19],
"3/3/powers/rank-1":[-2,38],
"3/3/unit6":[-6,40],
"3/3/unit6/vs6":[-5,5],
"3/3/unit6/lead-1":[-5,21],
"3/3/unit6/rank-1":[-7,22],
"3/3/path2/vs6":[0,4],
"3/3/path2/lead-1":[1,15],
"3/3/unit8":[-5,40],
"3/3/unit8/vs6":[0,7],
"3/3/unit8/lead-1":[-0.5,21],
"3/3/unit8/rank3":[1,25],
"3/6/alternate":[0,39],
"3/6/alternate/vs3":[0,5],
"3/6/alternate/lead1":[1,23],
"3/6/alternate/rank-1":[0,39],
"3/6/powers":[2,33],
"3/6/powers/vs3":[0,4],
"3/6/powers/lead1":[2,18],
"3/6/powers/rank-1":[2,33],
"3/6/path1/vs3":[0,4],
"3/6/path1/lead1":[0,8],
"3/6/unit7":[0,32],
"3/6/unit7/vs3":[1,6],
"3/6/unit7/lead1":[1,14],
"3/6/unit7/rank3":[0,32],
"3/6/alternate/lead-1":[-1,14],
"3/6/powers/lead-1":[0,13],
"3/6/path1/lead-1":[-2,7],
"3/6/unit7/lead-1":[0,10],
"3/3/powers/lead1":[-2,14],
"3/3/unit6/lead1":[0,13],
"3/3/unit8/lead1":[-5.5,13],
"3/4/basic/vs5":[0,5],
"3/4/alternate":[0,33],
"3/4/alternate/vs5":[0,4],
"3/4/alternate/lead1":[1,15],
"3/4/alternate/rank-1":[0,33],
"3/4/unit7/vs5":[0,3],
"3/4/unit7/lead1":[0,14],
"3/4/unit7/rank3":[0,20],
"3/4/barracks/vs5":[1,6],
"3/5/unit9":[-2,35],
"3/5/unit9/vs4":[0,4],
"3/5/unit9/lead-1":[-1,16],
"3/5/unit9/rank-1":[-2,35],
"3/5/path0":[0,21],
"3/5/path0/vs4":[-1,3],
"3/5/path0/lead-1":[0,10],
"3/5/path0/rank-1":[0,21],
"3/5/path1":[0,17],
"3/5/path1/vs4":[0,2],
"3/5/path1/lead-1":[0,10],
"3/5/path1/rank-1":[0,17],
"3/5/powers":[-3,23],
"3/5/powers/vs4":[-1,4],
"3/5/powers/lead-1":[-2,11],
"3/5/powers/rank-1":[-3,23],
"3/5/unit9/lead0":[0,6],
"3/5/path0/lead0":[0,3],
"3/5/path1/lead0":[0,3],
"3/5/powers/lead0":[-1,7],
"3/4/alternate/lead0":[-2,6],
"3/4/barracks/lead0":[-3.5,8],
"3/3/powers/vs1":[-2,9],
"3/3/powers/lead0":[1,5],
"3/3/alternate/vs1":[-1,10],
"3/3/alternate/lead0":[0,9],
"3/3/defend/vs1":[-1,10],
"3/3/unit7":[-9,47],
"3/3/unit7/vs1":[-5,12],
"3/3/unit7/lead0":[-2,13],
"3/3/unit7/rank0":[-8,34],
"3/1/barracks/vs3":[-0.5,13],
"3/1/barracks/lead0":[0,8],
"3/1/powers":[-3.5,33],
"3/1/powers/vs3":[-0.5,9],
"3/1/powers/lead0":[-2,11],
"3/1/powers/rank-1":[-3.5,33],
"3/1/path1/vs3":[-1,4],
"3/1/path1/lead0":[0,4],
"3/1/unit7":[-5,22],
"3/1/unit7/vs3":[-3,11],
"3/1/unit7/lead0":[-3,6],
"3/1/unit7/rank-1":[-5,22],
"3/4/unit7/vs0":[-1,3],
"3/4/unit7/lead-1":[-1,5],
"3/4/powers":[-6,33],
"3/4/powers/vs0":[-3,5],
"3/4/powers/lead-1":[-1,8],
"3/4/powers/rank-1":[-6,33],
"3/4/unit8":[-4,20],
"3/4/unit8/vs0":[0,2],
"3/4/unit8/lead-1":[-1,7],
"3/4/unit8/rank3":[0,2],
"3/4/unit9/vs0":[-3,5],
"3/4/unit9/lead-1":[-1,10],
"3/0/unit6":[-2,17],
"3/0/unit6/vs4":[0,1],
"3/0/unit6/lead1":[0,10],
"3/0/unit6/rank3":[0,1],
"3/0/flank/vs4":[-0.5,4],
"3/0/flank/lead1":[-2.5,28],
"3/0/unit9/vs4":[0,3],
"3/0/unit9/lead1":[-4.5,27],
"3/0/path2/vs4":[0.5,4],
"3/0/path2/lead1":[4.5,25],
"3/6/alternate/vs5":[0,5],
"3/6/alternate/lead0":[0,2],
"3/6/defend/vs5":[0,4],
"3/6/defend/lead0":[-2,7],
"3/6/path1/vs5":[0,6],
"3/6/unit7/vs5":[0,7],
"3/6/unit7/lead0":[-1,8],
"3/5/flank/vs6":[0,6],
"3/5/flank/lead0":[-1,3],
"3/5/unit9/vs6":[0,12],
"3/5/basic":[0,27],
"3/5/basic/vs6":[0,10],
"3/5/basic/lead0":[0,4],
"3/5/basic/rank1":[0,27],
"3/5/powers/vs6":[0,8],
"3/7/unit8":[-6,30],
"3/7/unit8/vs3":[0,3],
"3/7/unit8/lead1":[0,10],
"3/7/unit8/rank-1":[-6,30],
"3/7/defend":[0,26],
"3/7/defend/vs3":[0,5],
"3/7/defend/lead1":[0,9],
"3/7/defend/rank-1":[0,26],
"3/7/path1/vs3":[0,9],
"3/7/path1/lead1":[0,12],
"3/7/barracks":[0,31],
"3/7/barracks/vs3":[0,6],
"3/7/barracks/lead1":[0,11],
"3/7/barracks/rank-1":[0,31],
"3/3/unit7/vs7":[0,7],
"3/3/unit7/lead-1":[-4,25],
"3/3/powers/vs7":[0,6],
"3/3/unit8/vs7":[0,7],
"3/3/defend/vs7":[0,9],
"3/3/defend/lead-1":[-2,25],
"3/6/alternate/vs0":[1,7],
"3/6/defend/vs0":[0,5],
"3/6/unit9/vs0":[0,4],
"3/6/unit9/lead-1":[0.5,12],
"3/6/barracks/vs0":[0,9],
"3/0/flank/vs6":[0,6],
"3/0/unit7/vs6":[0,5],
"3/0/unit7/lead1":[-1.5,22],
"3/0/unit9/vs6":[-1,6],
"3/0/barracks/vs6":[0,3],
"3/4/combine/vs7":[1,8],
"3/4/combine/lead1":[2,14],
"3/4/unit6":[-2,38],
"3/4/unit6/vs7":[0,9],
"3/4/unit6/lead1":[-0.5,15],
"3/4/unit6/rank0":[0,29],
"3/4/unit9/vs7":[1,7],
"3/4/unit9/rank-1":[2,20],
"3/4/unit8/vs7":[-2,6],
"3/4/unit8/lead1":[-2,9],
"3/4/unit8/rank-1":[-4,17],
"3/7/powers":[1,37],
"3/7/powers/vs4":[-1,9],
"3/7/powers/lead-1":[1,21],
"3/7/powers/rank-1":[1,37],
"3/7/basic/vs4":[0,5],
"3/7/barracks/vs4":[-1,4],
"3/7/barracks/lead-1":[-1,16],
"3/7/defend/vs4":[0,4],
"3/7/defend/lead-1":[-1,12],
"3/5/path0/vs3":[0,8],
"3/5/unit9/vs3":[-1,4],
"3/5/unit8/vs3":[-2,5],
"3/5/flank/vs3":[0,7],
"3/3/path1/vs5":[-1,3],
"3/3/flank/vs5":[-1,5],
"3/3/path0/vs5":[0,6],
"3/3/path0/lead1":[-1,3],
"3/3/path2/vs5":[0,5],
"3/3/path1/lead-1":[0,4],
"3/3/flank/lead-1":[2,18],
"3/3/path0/lead-1":[1,8],
"3/5/path0/lead1":[0,8],
"3/5/unit9/lead1":[-1,13],
"3/5/unit8/lead1":[-3,11],
"3/5/flank/lead1":[0,10],
"3/2/alternate":[-1,25],
"3/2/alternate/vs6":[0,4],
"3/2/alternate/lead-1":[0,14],
"3/2/alternate/rank-1":[-1,25],
"3/2/unit6":[-1,20],
"3/2/unit6/vs6":[0,1],
"3/2/unit6/lead-1":[0,11],
"3/2/unit6/rank3":[-1,16],
"3/2/unit8/vs6":[0,1],
"3/2/unit8/lead-1":[0,11],
"3/2/path2":[0,14],
"3/2/path2/vs6":[0,5],
"3/2/path2/lead-1":[0,11],
"3/2/path2/rank-1":[0,14],
"3/6/combine/vs2":[0,6],
"3/6/unit8/vs2":[0,3],
"3/6/unit7/vs2":[0,1],
"3/6/path0":[2,33],
"3/6/path0/vs2":[0,3],
"3/6/path0/lead1":[2,19],
"3/6/path0/rank-1":[2,33],
"3/0/unit6/vs1":[0,4],
"3/0/unit6/lead0":[-1,4],
"3/0/unit6/rank0":[0,7],
"3/0/unit9/vs1":[0,5],
"3/0/unit9/lead0":[-2,5],
"3/0/defend":[-2,37],
"3/0/defend/vs1":[0,2],
"3/0/defend/lead0":[-3,7],
"3/0/defend/rank-1":[-2,37],
"3/0/combine/vs1":[1,9],
"3/0/combine/lead0":[0,2],
"3/1/flank/vs0":[0,6],
"3/1/flank/lead0":[0,4],
"3/1/barracks/vs0":[1,9],
"3/1/powers/vs0":[-1,10],
"3/1/unit9/vs0":[-2,10],
"3/1/unit9/lead0":[-2,8],
"3/1/unit7/vs0":[-1,5],
"3/1/unit7/lead1":[-1,8],
"3/1/basic/vs0":[1,7],
"3/1/path1/vs0":[0,5],
"3/0/unit6/lead-1":[-1,3],
"3/0/combine/lead-1":[4,13],
"3/0/unit7/vs1":[-1,6],
"3/0/alternate/vs1":[2,12],
"3/0/alternate/lead-1":[2,12],
"1/7/flank/vs0":[0,14],
"1/7/defend/vs0":[-4,16],
"1/7/basic/vs0":[-2,10],
"1/0/combine/vs7":[1,5],
"1/0/unit9/vs7":[-7,15],
"1/1/alternate/vs6":[-1,12],
"1/1/powers/vs6":[-5,16],
"1/1/unit7/vs6":[-15,25],
"1/6/path2/vs1":[2,7],
"1/6/unit6/vs1":[0,11],
"1/1/unit8/vs6":[0,13],
"1/1/unit8/rank0":[0,9],
"1/2/basic/vs5":[0,17],
"1/5/combine/vs2":[0,8],
"1/3/path2/vs4":[0,10],
"1/3/combine/lead0":[0,62],
"1/3/path0/lead0":[1,46],
"1/4/unit9/vs3":[-3.5,16],
"1/4/unit8/rank1":[0,3],
"1/4/alternate/vs3":[3,10],
"1/4/unit9/lead1":[-1,6],
"1/4/alternate/lead1":[1,5],
"1/7/path0/vs1":[-3,14],
"1/1/barracks/vs7":[-1,11],
"1/1/basic/vs7":[-2,13],
"1/1/path0/vs7":[0,8],
"1/2/barracks/vs0":[2,15],
"1/2/combine/vs0":[1,15],
"1/2/combine/lead-1":[-1,13],
"1/2/unit9/lead-1":[-1,10],
"1/0/unit7/vs2":[0,10],
"1/3/path1/vs6":[-3,11],
"1/6/path0/vs3":[-3,12],
"1/6/basic/vs3":[2,14],
"1/6/basic/lead1":[2,59],
"1/4/barracks/vs5":[-1,14],
"1/4/path1/vs5":[-2,8],
"1/5/combine/vs4":[1,18],
"1/5/flank/vs4":[-1,12],
"1/5/alternate/vs4":[4,20],
"1/7/path1/vs2":[0,6],
"1/2/flank/vs7":[0,16],
"1/2/unit9/vs7":[0,17],
"1/3/unit7/vs1":[-4.5,10],
"1/3/barracks/vs1":[-0.5,19],
"1/1/unit7/vs3":[-13,20],
"1/1/path0/vs3":[0,8],
"1/4/flank/vs0":[-2,15],
"1/4/alternate/vs0":[-2.5,17],
"1/0/defend/vs4":[-0.5,20],
"1/5/flank/vs6":[-2,14],
"1/5/barracks/vs6":[-3,19],
"1/6/path1/vs5":[-2,8],
"1/7/combine/vs3":[0,22],
"1/7/unit9/vs3":[-1,20],
"1/3/alternate/vs7":[0,5],
"1/7/combine/lead1":[1,8],
"1/4/path0/vs2":[-3,8],
"1/2/defend/vs4":[1.5,17],
"1/2/unit7/vs4":[-1,14],
"1/2/unit9/lead1":[0,9],
"1/2/defend/lead1":[-2,9],
"1/2/unit7/lead1":[1,6],
"1/2/basic/lead1":[-1,7],
"1/4/defend/vs2":[-2,16],
"1/4/barracks/vs2":[-1,12],
"1/5/barracks/vs1":[1,15],
"1/5/unit7/vs1":[0,12],
"1/6/flank/vs0":[1,18],
"1/6/alternate/vs0":[2,16],
"1/7/defend/vs4":[0,12],
"1/7/unit7/vs4":[-6,20],
"1/4/unit9/vs7":[-2,8],
"1/4/defend/vs7":[-1,15],
"1/4/unit7/vs7":[1,22],
"1/4/powers/lead1":[-1,5],
"1/7/defend/lead-1":[1,13],
"1/7/unit7/lead-1":[-1,11],
"1/7/path0/lead-1":[-1,11],
"1/5/path2/vs3":[1,16],
"1/3/barracks/vs5":[-4,10],
"1/3/path0/vs5":[-2,14],
"1/3/unit7/vs5":[-8,16],
"1/5/defend/lead1":[1,2],
"1/5/path2/lead1":[1,1],
"1/5/barracks/lead1":[1,4],
"1/5/unit8/lead1":[1,3],
"1/6/alternate/vs2":[-1,11],
"1/6/basic/vs2":[-2,13],
"1/2/unit8/lead0":[-3,60],
"1/2/powers/vs6":[0,7],
"1/2/combine/vs6":[0,11],
"1/2/powers/lead-1":[-1,12],
"1/2/defend/vs6":[0,22],
"1/2/defend/lead-1":[0,19],
"1/7/alternate/vs5":[0,10],
"1/6/basic/vs4":[-1.5,16],
"1/6/unit9/vs4":[-1,18],
"1/4/unit6/rank1":[0,7],
"1/4/path1/vs6":[-2,14],
"1/4/path1/lead-1":[-1.5,17],
"1/0/basic/vs3":[2,17],
"1/0/defend/vs3":[0,8],
"1/0/alternate/vs3":[0,13],
"1/3/combine/vs0":[0.5,17],
"1/1/path1/vs2":[0,7],
"1/1/unit8/vs2":[0,7],
"1/2/flank/vs1":[-1,14],
"1/2/unit6/vs1":[0,16],
"1/2/combine/vs1":[-1,6],
"1/7/alternate/vs6":[3,20],
"1/7/unit8/vs6":[-5,8],
"1/6/basic/vs7":[1,19],
"1/6/unit6/vs7":[-2,14],
"1/7/alternate/lead-1":[-1,10],
"1/7/unit8/lead-1":[-5,7],
"1/0/flank/lead1":[1,44],
"1/0/path1/vs5":[-1,6],
"1/0/unit8/vs5":[-1,21],
"1/5/barracks/vs0":[-4,17],
"1/5/barracks/lead-1":[-4,13],
"1/5/unit7/lead-1":[-2,12],
"1/5/flank/lead-1":[1,10],
"1/5/alternate/vs0":[1,19],
"1/1/alternate/vs4":[1,15],
"1/1/alternate/lead-1":[-3,15],
"1/1/defend/vs4":[0,16],
"1/4/basic/vs1":[-1,15],
"1/2/defend/vs3":[-4,20],
"1/2/path2/vs3":[-1,13],
"1/3/unit7/vs2":[-13,16],
"1/3/flank/vs2":[2,14],
"1/3/basic/vs2":[-1,12],
"2/7/unit7/vs1":[0,4],
"2/7/unit6/vs1":[0,4],
"2/7/unit6/lead1":[0,9],
"2/1/defend/vs7":[0,9],
"2/1/path2/vs7":[0,7],
"2/1/unit8/lead-1":[2,13],
"2/1/path2/lead0":[-1,13],
"2/1/unit8/lead0":[-2,9],
"2/7/unit8/lead0":[-1,4],
"2/7/path0/lead0":[0,12],
"2/2/unit6/vs0":[0,14],
"2/2/flank/vs0":[0,4],
"2/2/flank/lead-1":[2,23],
"2/2/alternate/vs0":[0,7],
"2/0/unit8/vs2":[0,11],
"2/0/alternate/vs2":[0,7],
"2/0/flank/vs2":[0,8],
"2/0/powers/vs2":[0,5],
"2/3/unit6":[-13,48],
"2/3/unit6/vs6":[-5,5],
"2/3/unit6/lead0":[-4,14],
"2/3/unit6/rank-1":[-13,33],
"2/3/powers/vs6":[-2,9],
"2/3/powers/lead0":[-2,10],
"2/3/basic/vs6":[0,4],
"2/3/basic/lead0":[-1,7],
"2/3/defend/lead0":[-2,14],
"2/6/alternate/vs3":[1,5],
"2/6/alternate/lead0":[0,6],
"2/6/barracks/vs3":[2,4],
"2/6/unit6/vs3":[1,10],
"2/6/path2/vs3":[0,6],
"2/6/path2/lead0":[-1,10],
"2/6/alternate/lead1":[-1,14],
"2/3/unit6/lead-1":[-10,26],
"2/4/powers/vs5":[-1,8],
"2/4/defend/vs5":[-2,8],
"2/5/powers/vs4":[1,3],
"2/5/barracks/vs4":[1,11],
"2/5/unit7/lead0":[1,10],
"2/5/defend/vs4":[1,7],
"2/5/powers/lead0":[0,9],
"2/4/unit9/lead0":[-1,5],
"2/4/unit8/lead0":[1.5,5],
"2/4/powers/lead0":[-3,9],
"2/7/defend/vs2":[0,4],
"2/7/defend/lead1":[0,13],
"2/7/alternate/vs2":[0,10],
"2/7/alternate/lead1":[0,17],
"2/2/unit9/vs7":[0,6],
"2/2/unit9/lead-1":[-1,27],
"2/2/combine/vs7":[0,8],
"2/2/path2/vs7":[0,8],
"2/3/combine/vs1":[0,7],
"2/3/combine/lead0":[-1,8],
"2/3/unit6/vs1":[0,8],
"2/3/unit6/rank2":[0,8],
"2/3/path0/vs1":[-1,8],
"2/3/path0/lead0":[-2,6],
"2/3/unit8/lead0":[0,8],
"2/1/barracks/vs3":[0,6],
"2/1/barracks/lead0":[1,8],
"2/1/unit8/vs3":[0,5],
"2/1/powers/vs3":[1,4],
"2/1/powers/lead0":[-1,12],
"2/1/path2/vs3":[1,4],
"2/3/unit6/rank3":[0,7],
"2/0/basic/vs4":[1,7],
"2/0/basic/lead-1":[1.5,7],
"2/0/unit6":[-2,59],
"2/0/unit6/vs4":[1,9],
"2/0/unit6/lead-1":[-0.5,7],
"2/0/unit6/rank2":[1,8],
"2/0/alternate/vs4":[-2,6],
"2/0/alternate/lead-1":[-1.5,8],
"2/0/powers/vs4":[1,10],
"2/0/powers/lead-1":[-1,7],
"2/4/powers/vs0":[1,5],
"2/4/unit8/vs0":[0,5],
"2/4/unit8/rank3":[0,2],
"2/5/unit6/vs6":[0,9],
"2/5/unit6/lead1":[-1,22],
"2/5/unit6/rank3":[0,9],
"2/5/unit8":[-7,45],
"2/5/unit8/vs6":[-1,7],
"2/5/unit8/lead1":[-3,18],
"2/5/unit8/rank-1":[-7,36],
"2/6/alternate/vs5":[0,5],
"2/6/combine/vs5":[0,3],
"2/6/barracks/vs5":[0,3],
"2/6/barracks/lead-1":[0,5],
"2/7/alternate/vs3":[0,8],
"2/7/unit6/vs3":[0,5],
"2/7/basic/vs3":[0,10],
"2/3/path2/vs7":[0,3],
"2/3/unit6/vs7":[0,9],
"2/3/unit9/vs7":[0,2],
"2/3/barracks/vs7":[0,6],
"2/3/defend/vs7":[0,11],
"2/2/powers/vs4":[0,5],
"2/2/defend/vs4":[0,5],
"2/2/flank/vs4":[0,7],
"2/2/unit7/vs4":[1,6],
"2/2/unit7/rank0":[0,7],
"2/4/unit6/vs2":[-1,4],
"2/4/flank/vs2":[0,4],
"2/4/flank/lead-1":[0,13],
"2/4/basic/vs2":[2.5,9],
"2/4/basic/lead-1":[1.5,18],
"2/4/basic/rank2":[2.5,5],
"2/5/unit9/vs1":[0,6],
"2/5/unit9/lead0":[-3,10],
"2/5/alternate/lead0":[1,8],
"2/5/unit8/vs1":[0,7],
"2/5/unit8/lead0":[-1,12],
"2/1/powers/vs5":[0,4],
"2/1/basic":[-2,46],
"2/1/basic/vs5":[0,4],
"2/1/basic/lead0":[-1,9],
"2/1/basic/rank1":[-2,46],
"2/1/path2/vs5":[0,7],
"2/1/basic/lead1":[0,17],
"2/1/unit7/vs5":[0,6],
"2/1/unit7/lead1":[-5,10],
"2/1/unit9/vs5":[0,4],
"2/5/unit8/lead-1":[-3,15],
"2/5/unit6/vs1":[0,7],
"2/5/unit6/rank1":[0,8],
"2/6/unit9/vs0":[-1,19],
"2/6/flank/vs0":[0,6],
"2/6/flank/lead0":[0,10],
"2/0/flank/lead0":[-0.5,12],
"2/6/path1/vs0":[0,5],
"2/6/path1/lead-1":[0,5],
"2/6/unit9/lead-1":[0,17],
"2/7/unit8/vs4":[-3,4],
"2/7/unit9":[-9,51],
"2/7/unit9/vs4":[-1,7],
"2/7/unit9/lead-1":[-6,25],
"2/7/unit9/rank-1":[-9,51],
"2/4/alternate/vs7":[1,3],
"2/4/unit8/vs7":[1,9],
"2/5/unit6/vs3":[0,10],
"2/5/alternate/vs3":[-2,5],
"2/5/path1/vs3":[0,9],
"2/5/path1/lead1":[0,15],
"2/5/unit8/vs3":[-4,6],
"2/3/flank/vs5":[0,12],
"2/3/path1/vs5":[1,2],
"2/3/path0/vs5":[0,4],
"2/6/unit8/vs2":[2,9],
"2/6/powers":[3,42],
"2/6/powers/vs2":[3,8],
"2/6/powers/lead1":[2,20],
"2/6/powers/rank-1":[3,42],
"2/6/defend/vs2":[1,3],
"2/2/basic/vs6":[-1,8],
"2/2/unit7/vs6":[1,9],
"2/2/unit8":[-1,38],
"2/2/unit8/vs6":[0,7],
"2/2/unit8/lead-1":[0,27],
"2/2/unit8/rank-1":[-1,38],
"2/2/flank/vs6":[2,10],
"2/2/alternate/vs6":[0,5],
"2/0/barracks/vs1":[1,9],
"2/0/flank/vs1":[0,5],
"2/1/unit7/vs0":[-1,8],
"2/1/unit6/vs0":[0,12],
"2/1/unit6/lead-1":[1,24],
"2/1/path0/vs0":[1,5],
"2/1/unit8/vs0":[1,5],
"2/7/unit7/vs5":[-2,8],
"2/7/barracks/vs5":[0,7],
"2/7/barracks/lead1":[0,11],
"2/7/unit8/vs5":[-3,6],
"2/5/path2/vs7":[0,8],
"2/5/flank/vs7":[0,6],
"2/5/barracks/vs7":[0,7],
"2/5/path2/lead1":[-1,23],
"2/5/defend/lead1":[0,15],
"2/6/path0/vs4":[2,4],
"2/6/basic/vs4":[0.5,6],
"2/6/basic/lead1":[4,17],
"2/6/unit7/vs4":[-1,6],
"2/4/unit8/vs6":[0.5,8],
"2/4/basic/vs6":[0,5],
"2/4/path1/vs6":[0,5],
"2/6/unit9/vs4":[-1.5,5],
"2/6/defend/vs4":[-1,9],
"2/0/unit6/vs3":[1,10],
"2/0/unit6/lead1":[-1,42],
"2/0/unit6/rank-1":[-3,50],
"2/0/combine/vs3":[-2,8],
"2/0/unit8/vs3":[0,3],
"2/3/unit6/vs0":[0,7],
"2/3/basic/vs0":[-0.5,11],
"2/3/path2/vs0":[0,6],
"2/3/defend/vs0":[-0.5,6],
"2/0/path0/vs3":[0,1],
"2/1/alternate/vs-1":[0,2],
"2/1/basic/vs-1":[0,1],
"2/1/basic/lead-1":[-1,20],
"2/1/defend/vs-1":[0,2],
"2/1/unit8/vs-1":[0,1],
"2/2/basic/vs1":[0,7],
"2/2/basic/lead1":[-2,8],
"2/2/unit9/vs1":[0,6],
"2/1/basic/vs2":[0,7],
"2/1/defend/vs2":[0,11],
"2/1/unit8/vs2":[0,6],
"2/7/unit9/vs6":[-2,8],
"2/7/path0/vs6":[-2,8],
"2/6/unit8/vs7":[1,7],
"2/6/unit8/rank0":[0,2],
"2/6/path2/vs7":[0,5],
"2/6/path0/vs7":[1,6],
"2/0/unit7/vs5":[-1,7],
"2/0/unit6/vs5":[1,11],
"2/0/flank/vs5":[0,9],
"2/5/powers/vs0":[0,6],
"2/5/basic/vs0":[-3,10],
"2/5/unit9/vs0":[-4,10],
"2/1/unit7/vs4":[-1,5],
"2/1/unit7/lead0":[-5,15],
"2/1/unit6/vs4":[0,7],
"2/1/unit6/lead0":[-0.5,16],
"2/1/alternate/vs4":[0,7],
"2/4/combine/vs1":[-1,7],
"2/4/defend/vs1":[0,12],
"2/4/path0/vs1":[0,4],
"2/4/path0/lead0":[0,2],
"2/4/defend/lead-1":[0,22],
"2/4/path0/lead-1":[0,10],
"2/1/alternate/lead1":[0,12],
"2/2/combine/vs3":[1,7],
"2/2/combine/lead1":[1,16],
"2/2/alternate/vs3":[0,4],
"2/2/powers/vs3":[-1,7],
"2/2/unit6/vs3":[0,4],
"2/3/powers/vs2":[0,8],
"2/3/unit8/vs2":[2,11],
"2/3/unit9/vs2":[-3,9],
"2/7/unit8/vs0":[-5,9],
"2/7/unit7/vs0":[0,9],
"2/0/path1/vs7":[-1,5],
"2/1/unit6/vs6":[-2,7],
"2/1/unit6/rank-1":[-3,25],
"2/1/basic/vs6":[-2,9],
"2/1/unit9/vs6":[-3,7],
"2/1/defend/vs6":[-3,8],
"2/6/unit8/vs1":[0,5],
"2/2/alternate/vs5":[0,8],
"2/2/flank/vs5":[0,3],
"2/2/unit8/vs5":[0,8],
"2/2/combine/vs5":[0,5],
"2/5/powers/vs2":[0,5],
"2/5/unit9/vs2":[0,7],
"2/5/unit9/lead1":[-2,19],
"2/5/path1/vs2":[0,3],
"2/5/unit6/vs2":[-1,7],
"2/5/unit6/rank-1":[-1,7],
"2/3/unit7/vs4":[-2,7],
"2/3/defend/vs4":[-2,10],
"2/3/barracks/vs4":[1,6],
"2/4/unit8/vs3":[0,4],
"2/4/unit7/vs3":[-1,7],
"2/4/unit7/rank-1":[3.5,10],
"2/4/powers/vs3":[-1,9],
"2/4/unit8/rank2":[0,3],
"1/3/unit9/vs7":[-1,10],
"1/3/combine/vs7":[0,14],
"1/3/path0/vs7":[0,12],
"1/4/alternate/vs2":[0,11],
"1/4/basic/vs2":[-4,11],
"1/4/basic/rank2":[-1,5],
"1/2/alternate/vs4":[1,21],
"1/5/alternate/vs1":[-2,13],
"1/5/basic/vs1":[0,11],
"1/0/defend/vs6":[0,9],
"1/0/alternate/vs6":[-1,14],
"1/7/powers/vs4":[-3,12],
"1/4/basic/vs7":[-1,9],
"1/5/alternate/vs3":[-2,10],
"1/5/path1/vs3":[0,10],
"1/2/alternate/vs6":[2,15],
"1/2/alternate/lead-1":[1,20],
"1/2/path1/vs6":[1,10],
"1/2/path1/lead-1":[-1,10],
"1/0/flank/vs1":[0,13],
"1/1/unit8/vs0":[-3,9],
"1/1/combine/vs0":[4,22],
"1/7/combine/vs5":[-1,12],
"1/7/unit9/vs5":[-7,16],
"1/5/unit8/vs7":[0,13],
"1/5/basic/vs7":[0,14],
"1/6/unit7/vs4":[0,7],
"1/4/unit7/vs6":[-3.5,9],
"1/6/unit7/rank2":[1,6],
"1/0/combine/lead-1":[-1,4],
"1/0/path2/vs3":[1,14],
"1/0/path2/lead-1":[2,6],
"1/0/unit8/vs3":[-1,10],
"1/0/unit8/lead-1":[1,2],
"1/3/unit8/lead1":[-3.5,8],
"1/3/combine/lead1":[0,6],
"1/3/defend/vs0":[4,18],
"1/2/powers/vs1":[0,10],
"1/2/path2/vs1":[1,18],
"1/2/alternate/vs1":[0,6],
"1/7/defend/vs6":[2,12],
"1/7/path0/vs6":[-3,14],
"1/6/flank/vs7":[0,9],
"1/6/unit9/vs7":[-1,6],
"1/0/path0/vs5":[-1,7],
"1/0/unit7/vs5":[-2,14],
"1/5/unit6/vs0":[0,16],
"1/5/unit8/vs0":[-6,9],
"1/5/unit6/lead-1":[-2,12],
"1/5/unit8/lead-1":[-6,10],
"1/4/powers/vs1":[0,15],
"1/2/path1/vs3":[-2,16],
"1/2/path1/lead1":[-1,10],
"1/2/combine/vs3":[2,15],
"1/2/combine/lead1":[1,10],
"1/2/unit7/vs3":[1,7],
"1/0/path2/vs7":[6,16],
"1/0/unit8/vs7":[-5,15],
"1/0/path0/vs7":[0,11],
"1/1/basic/vs6":[-2,14],
"1/1/basic/lead-1":[-1,9],
"1/6/basic/vs1":[0,12],
"1/6/combine/vs1":[-1,13],
"1/2/unit6/vs5":[0,10],
"1/5/path0/vs2":[0,10],
"1/5/alternate/vs2":[0,6],
"1/3/barracks/vs4":[0,12],
"1/3/defend/vs4":[0,12],
"1/4/flank/vs3":[-3.5,15],
"1/4/barracks/vs3":[-2,16],
"1/4/barracks/lead1":[-2,6],
"1/4/path0/vs3":[-2,8],
"1/7/combine/vs1":[0,18],
"1/1/unit6/vs7":[-13,16],
"1/0/path1/vs2":[0,5],
"1/0/defend/vs2":[-3,8],
"1/2/unit8/vs0":[1,12],
"1/6/barracks/vs-1":[1,3],
"1/6/basic/vs-1":[0,2],
"1/6/combine/vs-1":[0,3],
"1/6/alternate/vs-1":[0,2],
"1/6/barracks/vs3":[2,13],
"1/5/unit6/vs4":[0,13],
"1/5/unit6/rank0":[0,19],
"1/5/unit9/vs4":[-1,8],
"1/5/barracks/vs4":[-2,10],
"1/7/combine/vs2":[0,14],
"1/7/alternate/vs2":[0,16],
"1/2/path1/vs7":[0,16],
"1/3/unit6/vs1":[0,15],
"1/3/unit6/lead1":[0,9],
"1/3/unit6/rank1":[0,20],
"1/3/path2/lead1":[1,5],
"1/1/flank/vs3":[-1,6],
"1/1/unit6/vs3":[1,14],
"1/4/unit6/vs0":[-5,16],
"1/4/unit8/vs0":[-2,12],
"1/0/barracks/vs4":[-1,6],
"1/0/combine/vs4":[-3,13],
"1/0/defend/lead1":[-4,28],
"1/0/flank/vs4":[0,14],
"1/4/unit8/rank0":[0,1],
"1/5/unit8/vs6":[-1,4],
"1/6/barracks/vs5":[-1,17],
"1/6/powers/vs5":[1,13],
"1/6/powers/lead0":[-2,41],
"3/7/path0":[-2,33],
"3/7/path0/vs4":[-2,8],
"3/7/path0/lead0":[0,10],
"3/7/path0/rank-1":[-2,33],
"3/7/powers/lead0":[0,4],
"3/7/unit6/vs4":[0,3],
"3/7/unit6/lead0":[0,4],
"3/7/unit7/vs4":[0,4],
"3/7/unit7/lead0":[0,7],
"3/4/unit9/lead0":[0,7],
"3/4/unit7/vs7":[0,6],
"3/4/defend/vs7":[0,8],
"3/4/combine/lead-1":[0.5,7],
"3/4/defend/lead-1":[0,6],
"3/7/path0/lead1":[0,9],
"3/7/powers/lead1":[0,12],
"3/7/unit6/lead1":[0,14],
"3/7/unit7/lead1":[0,8],
"3/5/path2":[-1,17],
"3/5/path2/vs3":[0,7],
"3/5/path2/lead1":[-1,8],
"3/5/path2/rank-1":[-1,17],
"3/5/basic/vs3":[0,3],
"3/5/basic/lead1":[0,8],
"3/3/powers/vs5":[0,6],
"3/3/unit7/vs5":[-1,4],
"3/3/unit7/rank-1":[-1,13],
"3/6/barracks/vs2":[-1,4],
"3/6/barracks/lead1":[-2,15],
"3/6/basic/vs2":[0,4],
"3/2/basic":[0,25],
"3/2/basic/vs6":[0,7],
"3/2/basic/lead-1":[0,16],
"3/2/basic/rank1":[0,24],
"3/2/powers":[-1,25],
"3/2/powers/vs6":[0,1],
"3/2/powers/lead-1":[0,11],
"3/2/powers/rank-1":[-1,25],
"3/2/path0":[1,10],
"3/2/path0/vs6":[0,1],
"3/2/path0/lead-1":[1,9],
"3/2/path0/rank-1":[1,10],
"3/2/defend/vs6":[0,2],
"3/0/basic":[0.5,37],
"3/0/basic/vs1":[0,6],
"3/0/basic/lead-1":[-1,7],
"3/0/basic/rank1":[2,24],
"3/0/powers/vs1":[1,4],
"3/1/unit9/lead1":[0,19],
"3/1/path0/vs0":[-1,4],
"3/1/path0/lead1":[0,5],
"3/1/path2/vs0":[0,4],
"3/1/path1/lead-1":[0,3],
"3/0/powers/lead1":[2,31],
"3/5/alternate":[-1,27],
"3/5/alternate/vs7":[0,6],
"3/5/alternate/lead-1":[0,14],
"3/5/alternate/rank-1":[-1,27],
"3/5/combine":[0,20],
"3/5/combine/vs7":[0,4],
"3/5/combine/lead-1":[0,7],
"3/5/combine/rank-1":[0,20],
"3/5/unit6":[-2,17],
"3/5/unit6/vs7":[0,7],
"3/5/unit6/lead-1":[0,9],
"3/5/unit6/rank3":[-2,15],
"3/5/basic/vs7":[0,5],
"3/5/basic/lead-1":[0,15],
"3/7/unit8/vs5":[0,5],
"3/7/barracks/vs5":[0,4],
"3/7/path2/vs5":[0,5],
"3/7/path2/lead1":[0,10],
"3/7/unit9":[-4,37],
"3/7/unit9/vs5":[0,5],
"3/7/unit9/lead1":[0,14],
"3/7/unit9/rank-1":[-4,37],
"3/0/combine/vs3":[2,11],
"3/0/unit8/vs3":[0,4],
"3/0/alternate/vs3":[2,5],
"3/3/defend/vs0":[0.5,6],
"3/3/defend/lead1":[-1,14],
"3/3/unit7/vs0":[0,6],
"3/3/unit7/lead1":[-3,9],
"3/3/path0/vs0":[0,3],
"3/3/alternate/lead-1":[-1,15],
"3/7/barracks/vs6":[0,5],
"3/7/unit9/vs6":[-1,8],
"3/7/unit9/lead-1":[-4,18],
"3/6/alternate/vs7":[0,10],
"3/6/flank":[0,33],
"3/6/flank/vs7":[-1,6],
"3/6/flank/lead1":[0,22],
"3/6/flank/rank-1":[0,33],
"3/6/powers/vs7":[1,7],
"3/1/unit8/vs4":[-2,10],
"3/1/unit8/lead0":[-1,3],
"3/1/basic/lead0":[0,9],
"3/1/unit6/vs4":[0,5],
"3/1/unit6/lead0":[0,4],
"3/1/unit6/rank3":[1.5,13],
"3/4/unit7/vs1":[0,5],
"3/4/powers/vs1":[0,9],
"3/4/powers/lead0":[-3,11],
"3/2/path0/vs3":[0,7],
"3/2/unit7/vs3":[1,4],
"3/2/unit7/lead-1":[3,10],
"3/2/unit7/rank0":[1,14],
"3/2/unit8/vs3":[0,6],
"3/3/powers/vs2":[0,8],
"3/3/path1/vs2":[0,2],
"3/3/unit9/vs2":[0,8],
"3/7/unit8/vs0":[-4,11],
"3/7/unit8/lead-1":[-7,16],
"3/7/unit9/vs0":[-3,6],
"3/7/flank":[0,33],
"3/7/flank/vs0":[0,7],
"3/7/flank/lead-1":[0,22],
"3/7/flank/rank-1":[0,33],
"3/7/path1/vs0":[0,8],
"3/0/powers/vs7":[1,12],
"3/0/unit8/vs7":[-1,8],
"3/0/unit7/vs7":[0,7],
"3/0/combine/vs7":[0,6],
"3/0/unit9/vs7":[-2,7],
"3/0/path0":[0,4],
"3/0/path0/vs7":[0,1],
"3/0/path0/lead1":[0,4],
"3/0/path0/rank-1":[0,4],
"3/1/unit8/vs6":[1,8],
"3/1/unit8/rank3":[1,9],
"3/1/combine":[-1,35],
"3/1/combine/vs6":[1,6],
"3/1/combine/lead1":[-3,15],
"3/1/combine/rank-1":[-1,35],
"3/1/flank/vs6":[2,6],
"3/6/alternate/vs1":[-1,6],
"3/6/basic/vs1":[-2,5],
"3/6/basic/lead-1":[-2,11],
"3/6/path1/vs1":[-2,2],
"3/3/unit8/vs4":[0,4],
"3/3/barracks/lead-1":[-1,17],
"3/3/unit7/vs4":[0,8],
"3/4/defend/lead1":[-2,20],
"3/4/path0":[-0.5,10],
"3/4/path0/vs3":[-1,2],
"3/4/path0/lead1":[-0.5,4],
"3/4/path0/rank-1":[-0.5,10],
"3/4/alternate/vs3":[-2,7],
"3/4/path2/vs3":[0,1],
"3/7/path0/vs1":[0,5],
"3/7/path0/lead-1":[-2,14],
"3/7/unit7/vs1":[0,3],
"3/7/powers/vs1":[0,4],
"3/1/unit9/vs7":[0,6],
"3/1/unit9/rank3":[0,8],
"3/1/combine/vs7":[-1,4],
"3/1/barracks/vs7":[0,4],
"3/1/alternate":[-1,27],
"3/1/alternate/vs7":[0,5],
"3/1/alternate/lead1":[0,12],
"3/1/alternate/rank-1":[-1,27],
"3/2/barracks/vs0":[0,1],
"3/2/unit9":[-2,20],
"3/2/unit9/vs0":[-1,3],
"3/2/unit9/lead-1":[0,12],
"3/2/unit9/rank-1":[-2,20],
"3/2/basic/vs0":[0,4],
"3/2/unit6/vs0":[-1,2],
"3/0/barracks/vs2":[0,2],
"3/0/combine/vs2":[0,2],
"3/6/combine/vs3":[0,1],
"3/6/path2/vs3":[0,4],
"3/6/flank/vs3":[0,7],
"3/6/flank/lead-1":[0,8],
"3/3/basic/vs6":[-1,2],
"3/3/path1/vs6":[0,1],
"3/3/defend/vs6":[0,7],
"3/3/unit9/vs6":[0,3],
"3/4/unit8/vs5":[0,2],
"3/4/unit6/vs5":[0,1],
"3/5/basic/vs4":[0,1],
"3/5/unit7/vs4":[0,2],
"3/5/unit6/vs4":[0,1],
"3/7/unit6/vs2":[0,3],
"3/7/combine/vs2":[1,6],
"3/7/combine/lead0":[1,9],
"3/7/path0/vs2":[0,7],
"3/7/unit9/vs2":[0,8],
"3/7/unit9/lead0":[0,5],
"3/2/unit6/vs7":[0,7],
"3/2/unit6/lead0":[0,2],
"3/2/flank/vs7":[0,3],
"3/2/flank/lead0":[0,5],
"3/2/barracks/vs7":[0,5],
"3/2/barracks/lead0":[0,5],
"3/2/combine/vs7":[0,4],
"3/2/combine/lead0":[1,6],
"3/2/combine/lead-1":[0,12],
"3/7/combine/lead1":[0,19],
"3/3/flank/vs1":[0,12],
"3/3/flank/lead0":[-1,10],
"3/3/unit6/vs1":[0,12],
"3/3/unit6/lead0":[-1,6],
"3/3/unit6/rank3":[1,18],
"3/3/combine":[-5.5,42],
"3/3/combine/vs1":[-1,5],
"3/3/combine/lead0":[0,7],
"3/3/combine/rank-1":[-5.5,42],
"3/1/combine/vs3":[-1,4],
"3/1/combine/lead0":[0,8],
"3/1/defend/vs3":[-1.5,11],
"3/1/defend/lead0":[-1,3],
"3/1/powers/lead1":[0.5,14],
"3/3/basic/vs1":[0,5],
"3/3/basic/lead-1":[-3,15],
"3/4/defend/vs0":[-1,3],
"3/4/path0/vs0":[-0.5,3],
"3/4/path0/lead0":[-1,2],
"3/4/unit6/vs0":[-1.5,3],
"3/4/unit6/lead0":[-3,12],
"3/0/combine/vs4":[-0.5,5],
"3/0/path1":[2,16],
"3/0/path1/vs4":[0,4],
"3/0/path1/lead0":[0,1],
"3/0/path1/rank-1":[2,16],
"3/0/unit7/vs4":[0,3],
"3/0/unit7/lead0":[0,2],
"3/0/unit7/rank0":[0,2],
"3/0/barracks/vs4":[0,3],
"3/0/barracks/lead0":[0,3],
"3/0/path1/lead-1":[0,4],
"3/0/barracks/lead-1":[1,5],
"3/4/powers/lead1":[-2,14],
"3/4/unit6/rank-1":[-1.5,3],
"3/5/defend/vs6":[0,5],
"3/5/defend/lead1":[0,4],
"3/5/powers/lead1":[0,5],
"3/6/unit9/vs5":[0,4],
"3/6/unit8/vs5":[0,8],
"3/6/unit8/lead-1":[1,9],
"3/6/powers/vs5":[0,6],
"3/3/path2/vs7":[0,5],
"3/3/unit6/vs7":[0,4],
"3/7/basic/vs3":[0,1],
"3/7/basic/lead1":[0,9],
"3/7/unit6/vs3":[0,5],
"3/7/alternate":[0,20],
"3/7/alternate/vs3":[0,8],
"3/7/alternate/lead1":[0,12],
"3/7/alternate/rank-1":[0,20],
"3/7/flank/vs3":[0,2],
"3/7/flank/lead1":[0,7],
"3/6/combine/vs0":[0,2],
"3/6/powers/vs0":[0,9],
"3/0/basic/vs6":[0,6],
"3/0/basic/lead1":[2,24],
"3/0/powers/vs6":[0,10],
"3/0/combine/vs6":[0,7],
"3/0/basic/rank2":[-0.5,12],
"3/0/alternate/vs6":[-1,6],
"1/7/unit7/vs1":[-1,10],
"1/7/alternate/vs1":[1,4],
"1/1/path1/vs7":[-1,6],
"1/2/basic/lead-1":[0,12],
"1/0/combine/vs2":[2,17],
"1/3/barracks/vs6":[0,14],
"1/3/unit8/rank1":[0,12],
"1/6/powers/vs3":[0,7],
"1/6/defend/vs3":[4,15],
"1/4/path2/vs5":[-1,3],
"1/7/path0/vs2":[0,6],
"1/2/path2/vs7":[1,9],
"1/3/combine/vs1":[3,16],
"1/1/combine/vs3":[2,12],
"1/1/unit6/rank2":[1,1],
"1/5/powers/vs6":[-2,14],
"1/7/alternate/vs3":[0,14],
"1/3/path2/vs7":[0,16],
"1/7/alternate/lead1":[1,8],
"1/2/unit6/vs4":[-2,10],
"1/2/path2/vs4":[-0.5,6],
"1/1/path0/vs5":[1,9],
"1/0/path1/vs6":[0,3],
"1/0/powers/vs6":[0,15],
"1/6/flank/lead-1":[0,3],
"1/6/unit6/lead-1":[-1,3],
"1/6/barracks/lead-1":[-1,3],
"1/6/unit9/lead-1":[-1,2],
"1/4/unit8/vs7":[3,13],
"1/5/powers/vs3":[0,14],
"1/5/flank/vs3":[-2,14],
"1/3/powers/vs5":[-4,18],
"1/6/powers/vs2":[-2,19],
"1/6/combine/vs2":[1,6],
"1/1/path0/lead-1":[-1,6],
"1/7/basic/vs5":[0,12],
"1/7/unit8/vs5":[-17,18],
"1/5/path0/vs7":[0,9],
"1/6/unit6/vs4":[1.5,20],
"1/4/combine/vs6":[3.5,13],
"1/3/barracks/vs0":[1.5,15],
"1/1/flank/vs2":[0,14],
"1/2/unit8/vs1":[1,16],
"1/7/flank/vs6":[1,14],
"1/7/unit7/vs6":[-4,16],
"1/6/powers/vs7":[2,14],
"1/6/alternate/lead-1":[-1,6],
"1/6/powers/lead-1":[0,1],
"1/6/unit7/lead-1":[0,4],
"1/6/unit7/rank0":[0,8],
"1/7/unit7/lead1":[1,7],
"1/0/unit6/vs5":[0,10],
"1/5/path2/vs0":[-2,8],
"1/5/defend/vs0":[-1,10],
"1/1/unit7/lead1":[-3,4],
"1/1/unit8/lead1":[0,4],
"1/1/unit6/lead1":[0,5],
"1/1/path0/lead1":[0,7],
"1/2/powers/vs3":[-1,9],
"1/2/powers/lead1":[-2,8],
"1/3/alternate/vs2":[-1,16],
"1/3/unit9/vs2":[-8,8],
"1/7/path1/vs0":[-3,12],
"1/0/flank/vs7":[2,14],
"1/1/unit7/lead-1":[-14,22],
"1/5/unit6/vs2":[-7,16],
"1/5/unit6/rank-1":[-7,16],
"1/2/path0/vs5":[0,3],
"1/2/powers/vs5":[0,11],
"1/2/unit8/vs5":[0,13],
"1/3/basic/vs4":[1,20],
"2/7/unit8/vs2":[-2,4],
"2/7/path2/vs2":[0,8],
"2/7/path0/vs2":[0,6],
"2/2/defend/vs7":[0,12],
"2/2/unit8/vs7":[0,12],
"2/2/basic/vs7":[0,10],
"2/3/unit9/vs1":[-1,5],
"2/3/flank/vs1":[-3,10],
"2/3/defend/vs1":[1.5,6],
"2/1/combine/vs3":[1.5,4],
"2/1/combine/lead0":[0.5,11],
"2/3/unit9/lead0":[-1,7],
"2/3/flank/lead0":[-2,17],
"2/0/barracks/vs4":[0,1],
"2/0/barracks/lead-1":[0,5],
"2/4/combine/vs0":[0,8],
"2/4/alternate/vs0":[1,5],
"2/4/unit7/vs0":[1,5],
"2/5/flank/vs6":[0,5],
"2/5/powers/vs6":[0,10],
"2/6/flank/vs5":[0,6],
"2/6/unit8/vs5":[0,3],
"2/6/unit8/lead-1":[1,8],
"2/6/path0/vs5":[0,8],
"2/7/path1/vs3":[0,4],
"2/3/alternate/vs7":[0,6],
"2/3/basic/vs7":[0,4],
"2/4/defend/vs2":[0,8],
"2/4/alternate/vs2":[1,10],
"2/4/alternate/lead-1":[2,16],
"2/2/unit9/vs4":[-2,7],
"2/5/basic/vs1":[0,5],
"2/5/defend/vs1":[0,5],
"2/1/unit6/vs5":[0,9],
"2/6/powers/vs0":[0,4],
"2/6/powers/lead-1":[1,12],
"2/6/unit8/vs0":[0,7],
"2/0/unit6/vs6":[-1,8],
"2/0/barracks/vs6":[0,14],
"2/0/unit9/vs6":[0,10],
"2/0/unit9/lead0":[-1,10],
"2/0/unit6/lead0":[-0.5,10],
"2/0/unit8/lead0":[-1,6],
"2/6/basic/vs0":[0,6],
"2/6/powers/lead0":[0,10],
"2/6/path0/lead0":[1,9],
"2/7/basic/vs4":[0,9],
"2/7/powers":[0,32],
"2/7/powers/vs4":[0,5],
"2/7/powers/lead1":[1,15],
"2/7/powers/rank-1":[0,32],
"2/4/unit9/vs7":[-1,9],
"2/4/powers/vs7":[-1,9],
"2/7/basic/lead-1":[-1,17],
"2/7/powers/lead-1":[0,12],
"2/5/defend/vs3":[0,6],
"2/5/unit9/vs3":[-4,10],
"2/3/basic/vs5":[0,2],
"2/3/unit9/vs5":[0,10],
"2/6/barracks/vs2":[-1,12],
"2/2/barracks/vs6":[-1,5],
"2/0/unit7/vs1":[-2,7],
"2/0/unit8/vs1":[-1,5],
"2/1/basic/vs0":[0,5],
"2/1/combine/vs0":[1,7],
"2/1/path2/vs0":[-2,5],
"2/0/path0/lead0":[-1,1],
"2/0/barracks/lead0":[1.5,12],
"2/0/unit7/lead0":[-1,8],
"2/7/defend/vs5":[0,7],
"2/7/defend/lead0":[0,5],
"2/7/basic/vs5":[-1,6],
"2/5/path2/lead0":[-1,10],
"2/5/unit6/lead0":[0,9],
"2/6/unit8/vs4":[-1,3],
"2/6/unit8/lead0":[-1,7],
"2/4/basic/lead0":[0,3],
"2/4/powers/vs6":[0,8],
"2/4/path2/lead0":[0,6],
"2/4/basic/vs-1":[0,1],
"2/4/powers/vs-1":[0,1],
"2/4/unit8/vs-1":[1,1],
"2/4/path2/vs-1":[0,4],
"2/0/barracks/vs3":[1.5,8],
"2/0/defend/vs3":[0,10],
"2/0/unit9/vs3":[2,2],
"2/3/path0/vs0":[0,6],
"2/1/path1/vs2":[0,2],
"2/1/unit9/rank3":[0,5],
"2/1/barracks/vs2":[0,7],
"2/1/powers/vs2":[0,7],
"2/2/barracks/vs1":[0,6],
"2/2/path2/vs1":[0,5],
"2/2/defend/vs1":[0,11],
"2/2/combine/vs1":[0,12],
"2/7/combine/vs6":[0,4],
"2/7/powers/vs6":[-1,6],
"2/6/unit6/vs7":[-3,10],
"2/6/path1/vs7":[0,2],
"2/6/powers/vs7":[-1,3],
"2/6/unit9/vs7":[-3,7],
"2/6/flank/vs7":[2,12],
"2/7/combine/lead0":[0,4],
"2/7/powers/lead0":[-1,5],
"2/0/unit9/vs5":[0,6],
"2/0/unit8/vs5":[0,7],
"2/5/unit8/vs0":[-1,6],
"2/1/barracks/vs4":[0,7],
"2/1/basic/vs4":[0,8],
"2/4/alternate/vs1":[0,9],
"2/4/unit8/vs1":[-1,4],
"2/1/combine/vs4":[-1,7],
"2/1/path2/vs4":[0,5],
"2/2/basic/vs3":[-1,4],
"2/2/unit7/vs3":[-1,8],
"2/2/barracks/vs3":[-2,7],
"2/2/barracks/lead1":[-3,15],
"2/3/alternate/vs2":[-1,8],
"2/3/unit6/vs2":[-4,6],
"2/7/barracks/vs0":[0,10],
"2/7/unit9/vs0":[-2,6],
"2/0/alternate/vs7":[2,10],
"2/0/unit6/vs7":[-2,7],
"2/0/unit8/vs7":[-2,7],
"2/0/powers/vs7":[0,2],
"2/1/unit8/vs6":[-1,4],
"2/1/unit8/rank3":[-1,3],
"2/1/flank/vs6":[-1,6],
"2/6/defend/vs1":[-1,10],
"2/6/defend/lead-1":[0,13],
"2/1/path0/vs6":[0,4],
"2/1/unit7/vs6":[-6,9],
"2/2/unit6/vs5":[0,5],
"2/2/unit7/vs5":[0,8],
"2/2/powers/vs5":[0,8],
"2/2/defend/vs5":[0,5],
"2/5/combine/vs-1":[0,1],
"2/5/unit9/vs-1":[0,1],
"2/5/defend/vs-1":[0,1],
"2/5/unit8/vs-1":[0,1],
"2/5/unit8/rank2":[0,8],
"2/5/combine/vs2":[0,1],
"2/5/defend/vs2":[0,3],
"2/5/unit8/vs2":[0,8],
"2/3/unit6/vs4":[-3,9],
"2/3/unit7/lead0":[-4,15],
"2/3/path2/vs4":[-1,3],
"2/3/path2/lead0":[0,7],
"2/4/barracks/vs3":[-1,7],
"2/4/alternate/lead0":[0,5],
"2/7/flank/vs1":[0,10],
"2/7/unit9/vs1":[0,8],
"2/7/unit9/lead0":[-1,7],
"2/7/basic/vs1":[0,2],
"2/1/flank/vs7":[0,12],
"2/2/unit8/vs0":[0,2],
"2/2/path0/vs0":[0,9],
"2/0/path1/vs2":[-1,8],
"2/0/unit6/vs2":[-2,7],
"2/0/basic/vs2":[1,10],
"2/2/path2/vs0":[0,2],
"2/3/barracks/vs6":[0,6],
"2/3/combine/vs6":[-1,6],
"2/6/unit9/vs3":[0,6],
"2/6/defend/vs3":[0,5],
"2/3/barracks/lead0":[4,9],
"2/5/unit6/vs4":[0,2],
"2/5/unit9/vs4":[-2,15],
"1/7/unit8/vs4":[-5,10],
"1/4/unit6/vs7":[-3,22],
"1/3/combine/vs5":[-1,8],
"1/5/powers/lead1":[0,1],
"1/5/path1/lead1":[0,1],
"1/5/flank/lead1":[0,1],
"1/5/combine/lead1":[0,3],
"1/1/unit9/vs0":[-1,17],
"1/7/flank/vs5":[0,12],
"1/5/unit6/vs7":[0,19],
"1/6/path2/vs4":[-1,12],
"1/0/path0/lead-1":[0,2],
"1/0/unit7/lead-1":[0,7],
"1/3/unit6/vs0":[0,8],
"1/3/alternate/lead1":[1,5],
"1/1/powers/vs2":[-1,15],
"1/7/powers/vs6":[1,16],
"1/7/powers/lead-1":[0,12],
"1/6/path2/vs7":[3,12],
"1/5/combine/vs0":[-2,13],
"1/4/flank/vs1":[0,8],
"1/1/alternate/lead1":[0,4],
"1/1/flank/lead1":[0,6],
"1/1/defend/lead1":[-1,6],
"1/2/path2/lead1":[0,8],
"1/1/unit8/rank1":[0,4],
"1/5/unit8/vs2":[0,16],
"1/5/unit8/rank0":[0,16],
"1/3/unit8/vs4":[-2,10],
"1/4/powers/vs3":[1,15],
"1/4/unit6/vs3":[-5.5,14],
"1/7/basic/vs1":[-1,10],
"1/0/flank/vs2":[-1,16],
"1/3/basic/vs6":[-1,8],
"1/3/path2/vs6":[-1,18],
"1/3/flank/vs6":[1,10],
"1/6/unit7/vs3":[0,22],
"1/5/path0/vs4":[-2,9],
"1/5/path2/vs4":[-1,7],
"1/7/defend/vs2":[0,14],
"1/2/basic/vs7":[0,12],
"1/3/basic/vs1":[-0.5,14],
"1/3/basic/lead1":[0,5],
"1/3/barracks/lead1":[-0.5,5],
"1/1/defend/vs3":[-6,20],
"1/0/unit6/vs-1":[0,2],
"1/0/unit6/rank1":[0,5],
"1/0/powers/vs-1":[0,3],
"1/0/flank/vs-1":[0,2],
"1/0/unit7/vs-1":[-2,2],
"1/0/unit6/vs4":[0,7],
"1/5/unit7/vs6":[0,12],
"1/5/unit9/vs6":[-15,21],
"1/7/basic/vs3":[0,14],
"1/7/unit7/vs3":[0,14],
"1/3/unit8/vs7":[0,14],
"1/3/powers/vs7":[0,14],
"1/7/basic/lead1":[0,2],
"1/4/unit7/vs2":[0,14],
"1/5/unit6/vs1":[0,12],
"1/1/unit6/vs5":[-4,13],
"1/1/unit8/vs5":[-5,15],
"1/5/path2/vs1":[2,8],
"1/6/powers/vs0":[0,12],
"1/6/defend/vs0":[1,5],
"3/6/alternate/vs4":[0,4],
"3/6/path0/vs4":[1,4],
"3/4/alternate/vs6":[0,5],
"3/4/alternate/lead-1":[1,12],
"3/4/powers/vs6":[0,6],
"3/4/unit9/vs6":[0,5],
"3/0/barracks/vs3":[1,6],
"3/3/combine/vs0":[-1.5,7],
"3/3/combine/lead1":[-1.5,16],
"3/3/unit6/vs0":[1,6],
"3/3/barracks/vs0":[1.5,6],
"3/6/unit7/vs7":[0,4],
"3/6/path0/vs7":[0,5],
"3/6/path0/lead0":[0,6],
"3/6/defend/vs7":[-1,7],
"3/6/path1/vs7":[0,5],
"3/7/defend/vs-1":[0,1],
"3/7/defend/lead0":[1,5],
"3/7/path2/vs-1":[0,1],
"3/7/path2/lead0":[0,1],
"3/7/path0/vs-1":[0,2],
"3/7/combine/vs-1":[0,1],
"3/5/path2/vs0":[0,1],
"3/5/path2/lead-1":[0,7],
"3/5/unit6/vs0":[-1,3],
"3/0/flank/vs5":[0,4],
"3/0/defend/vs5":[0,6],
"3/0/defend/lead1":[0,26],
"3/1/combine/vs4":[-1,9],
"3/1/alternate/vs4":[0,8],
"3/1/alternate/lead0":[0,5],
"3/1/path0/lead0":[0,6],
"3/4/unit6/vs1":[0,12],
"3/4/unit8/vs1":[0,4],
"3/4/unit8/lead0":[-1,4],
"3/4/path2/lead0":[-0.5,5],
"3/4/unit6/lead-1":[1.5,11],
"3/1/path1/vs4":[0,2],
"3/2/alternate/vs3":[0,7],
"3/2/combine/vs3":[0,10],
"3/3/basic/vs2":[-1,8],
"3/3/unit7/vs2":[-1,5],
"3/7/combine/vs0":[1,5],
"3/7/path2/vs0":[-1,5],
"3/7/alternate/vs0":[0,5],
"3/7/alternate/lead-1":[0,8],
"3/7/path0/vs0":[0,3],
"3/0/barracks/vs7":[0,4],
"3/0/basic/vs7":[2,6],
"3/0/defend/vs7":[0,10],
"3/6/flank/vs1":[2,6],
"3/6/unit8/vs1":[2,3],
"3/1/combine/lead-1":[2,12],
"3/5/unit9/vs2":[0,3],
"3/5/defend/vs2":[0,1],
"3/5/unit8/vs2":[0,2],
"3/5/unit8/rank3":[0,2],
"3/5/unit6/vs2":[0,1],
"3/5/unit6/lead1":[-1,5],
"3/5/unit6/rank-1":[0,1],
"3/2/powers/vs5":[0,1],
"3/2/unit8/vs5":[0,1],
"3/2/alternate/vs5":[0,2],
"3/2/unit9/vs5":[0,1],
"3/3/unit9/vs4":[0,8],
"3/3/unit9/lead-1":[0.5,18],
"3/3/combine/vs4":[0,4],
"3/3/combine/lead-1":[-4,19],
"3/3/flank/vs4":[0,7],
"3/4/basic/vs3":[0,5],
"3/5/alternate/vs4":[0,1],
"3/5/alternate/lead1":[0,8],
"3/5/flank/vs4":[0,1],
"3/5/combine/vs4":[0,1],
"3/5/combine/lead1":[0,9],
"3/5/path2/vs4":[0,2],
"3/4/path2/vs5":[0,1],
"3/7/basic/vs2":[0,4],
"3/7/path2/vs2":[0,1],
"3/2/alternate/vs7":[-1,4],
"3/2/unit7/vs7":[0,2],
"3/2/basic/vs7":[0,5],
"3/1/powers/lead-1":[-2,8],
"3/1/unit6/vs3":[1.5,6],
"3/1/defend/lead-1":[-2,10],
"3/5/unit7/vs6":[0,3],
"3/5/unit7/lead0":[0,6],
"3/5/path2/vs6":[0,3],
"3/5/path2/lead0":[0,2],
"3/5/barracks":[0,23],
"3/5/barracks/vs6":[0,9],
"3/5/barracks/lead0":[0,5],
"3/5/barracks/rank-1":[0,23],
"3/6/basic/vs5":[0,3],
"3/6/unit8/rank-1":[0,5],
"3/5/unit7/lead1":[0,5],
"3/5/barracks/lead1":[0,6],
"3/7/combine/vs3":[0,8],
"3/3/alternate/vs7":[0,5],
"3/3/unit9/vs7":[0,2],
"3/1/unit9/vs5":[0,2],
"3/1/path2/vs5":[0,2],
"3/1/combine/vs5":[0,1],
"3/1/flank/vs5":[0,2],
"3/5/alternate/vs1":[0,3],
"3/5/flank/vs1":[-1,5],
"3/5/unit8/vs1":[-1,5],
"3/5/combine/vs1":[0,2],
"3/6/unit7/vs0":[0,6],
"3/6/unit8/vs0":[0,3],
"3/0/defend/vs6":[0,6],
"3/0/defend/lead-1":[1,4],
"3/4/alternate/vs7":[1,7],
"3/4/powers/vs7":[-1,4],
"3/4/basic/vs7":[-1,2],
"3/0/path1/vs1":[-1,3],
"3/0/unit8/vs1":[0,3],
"3/1/alternate/vs0":[0,4],
"1/7/path0/vs0":[-2,10],
"1/2/defend/vs5":[0,9],
"1/7/unit8/vs1":[-3,16],
"1/1/unit8/vs7":[-14,19],
"1/7/powers/vs2":[0,12],
"1/2/unit8/vs7":[0,8],
"1/2/unit6/vs7":[0,8],
"1/3/path0/vs1":[0,1],
"1/5/path2/lead-1":[-1,7],
"1/5/unit9/lead-1":[-9,15],
"1/7/unit6/vs3":[0,10],
"1/5/defend/vs1":[-2,11],
"1/1/defend/vs5":[-2,12],
"1/7/barracks/vs4":[0,10],
"1/5/unit9/vs3":[-6,12],
"1/6/unit8/vs-1":[0,2],
"1/6/powers/vs-1":[0,1],
"1/5/path2/vs7":[0,12],
"1/3/basic/vs0":[-1,7],
"1/3/path2/vs0":[2,6],
"1/2/defend/vs1":[1,18],
"1/4/unit9/vs1":[0,12],
"1/4/path0/vs1":[0,10],
"1/1/barracks/lead1":[0,8],
"1/1/powers/lead1":[0,5],
"1/1/combine/lead1":[0,4],
"1/3/defend/vs2":[-3,18],
"2/7/alternate/vs1":[0,4],
"2/7/path1/vs1":[0,6],
"2/1/alternate/vs7":[0,6],
"2/1/unit7/vs7":[-4,8],
"2/1/unit6/vs7":[-1,5],
"2/2/defend/vs0":[0,10],
"2/0/combine/vs2":[1,2],
"2/3/unit8/vs6":[0,4],
"2/6/powers/vs3":[0,4],
"2/4/barracks/vs5":[1,8],
"2/4/path1/vs5":[0,1],
"2/3/unit7/vs1":[-3,12],
"2/3/basic/vs1":[1,5],
"2/3/alternate/vs1":[3,4],
"2/3/alternate/lead0":[3,9],
"2/1/unit7/vs3":[-3,10],
"2/1/basic/vs3":[0,7],
"2/1/alternate/vs3":[3,14],
"2/1/defend/vs3":[0,12],
"2/0/unit8/vs4":[2,3],
"2/0/defend/vs4":[-1,3],
"2/0/flank/vs4":[1,10],
"2/4/unit6/vs0":[0,3],
"2/6/path1/vs5":[0,1],
"2/6/defend/vs5":[0,7],
"2/7/flank/vs3":[0,8],
"2/7/unit9/vs3":[0,10],
"2/7/unit9/lead1":[-2,19],
"2/7/powers/vs3":[0,8],
"2/4/barracks/vs2":[0,5],
"2/2/unit8/vs4":[0,6],
"2/2/unit8/lead0":[0,2],
"2/2/barracks/vs4":[0,8],
"2/2/barracks/lead0":[1,3],
"2/2/unit8/lead1":[-1,9],
"2/5/path2/vs1":[0,3],
"2/1/path0/vs5":[0,6],
"2/1/path1/vs5":[0,4],
"2/0/defend/vs6":[0,7],
"2/0/powers/vs6":[0,2],
"2/0/defend/lead-1":[1,7],
"2/7/path2/vs4":[-1,4],
"2/4/barracks/vs7":[-1,5],
"2/5/barracks/vs3":[1,4],
"2/6/unit6/vs2":[-1,6],
"2/6/unit7/vs2":[0,6],
"2/6/basic/vs2":[1,3],
"2/0/unit9/vs1":[0,9],
"2/1/barracks/vs0":[0,1],
"2/1/flank/vs0":[1,4],
"2/1/powers/vs0":[0,9],
"2/7/unit9/vs5":[-2,6],
"2/7/unit6/vs5":[0,4],
"2/5/unit7/vs7":[1,2],
"2/6/powers/vs4":[0,11],
"2/4/alternate/vs6":[0,2],
"2/3/barracks/vs0":[0,5],
"2/0/unit7/rank3":[2,3],
"2/1/combine/vs2":[0,7],
"2/1/unit6/vs2":[0,4],
"2/2/flank/vs1":[0,4],
"2/7/basic/vs6":[-2,6],
"2/0/defend/lead0":[-1,9],
"2/0/combine/lead0":[-1,5],
"2/0/barracks/vs5":[0,5],
"2/1/defend/vs4":[0,13],
"2/4/basic/vs1":[0,3],
"2/2/unit8/vs3":[-1,3],
"2/3/basic/vs2":[0,8],
"2/2/path0/vs3":[-1,10],
"2/7/alternate/vs0":[0,4],
"2/0/combine/vs7":[-1,12],
"2/0/unit9/vs7":[1,2],
"2/6/path2/vs1":[1,9],
"2/6/path0/vs1":[2,8],
"2/2/unit9/vs5":[0,7],
"2/2/barracks/vs5":[0,6],
"2/5/basic/vs2":[0,6],
"2/5/unit7/vs2":[0,7],
"2/5/unit7/lead1":[0,21],
"2/5/path2/vs2":[0,5],
"2/4/path1/vs3":[0,2],
"1/7/flank/vs3":[0,10],
"1/2/path1/vs4":[-3,12],
"1/4/path2/vs7":[0,4],
"1/5/basic/vs3":[2,9],
"1/3/basic/vs5":[-1,10],
"1/3/path1/vs5":[-1,10],
"1/5/unit7/lead1":[1,2],
"1/5/unit6/lead1":[0,2],
"1/5/basic/lead1":[0,1],
"1/6/unit7/vs2":[0,16],
"1/2/basic/vs6":[0,11],
"1/1/defend/vs0":[0,12],
"1/4/basic/vs6":[-2.5,10],
"1/3/powers/vs0":[2,18],
"1/3/unit7/lead1":[-1,3],
"1/0/defend/lead-1":[0,2],
"1/5/combine/lead-1":[0,10],
"1/1/unit9/vs4":[0,13],
"1/2/path0/vs3":[2,14],
"1/3/powers/vs2":[0,4],
"1/7/unit6/rank0":[0,2],
"1/6/powers/vs1":[-4,15],
"1/2/barracks/vs5":[0,11],
"1/3/unit6/vs4":[-1,6],
"1/7/powers/vs1":[-1,12],
"1/1/basic/vs3":[-3,6],
"1/1/unit9/vs3":[0,12],
"3/7/flank/vs4":[0,10],
"3/7/unit7/rank-1":[0,4],
"3/7/combine/vs4":[-2,11],
"3/5/barracks/vs3":[0,2],
"3/5/unit7/vs3":[0,3],
"3/5/unit7/rank1":[0,8],
"3/3/defend/vs5":[0,3],
"3/3/basic/vs5":[-1,5],
"3/3/alternate/vs5":[0,1],
"3/3/combine/vs5":[-1,5],
"3/3/defend/vs-1":[0,1],
"3/3/basic/vs-1":[0,3],
"3/3/alternate/vs-1":[0,1],
"3/3/combine/vs-1":[-1,2],
"3/0/flank/vs1":[0,5],
"3/1/alternate/lead-1":[-1,10],
"3/0/basic/lead0":[-0.5,6],
"3/0/alternate/lead0":[-1,4],
"3/0/flank/lead0":[-1,6],
"3/5/unit9/vs7":[0,6],
"3/5/path2/vs7":[0,3],
"3/7/defend/vs5":[0,5],
"3/7/combine/vs5":[0,6],
"3/7/powers/vs5":[0,5],
"3/4/defend/vs6":[0,1],
"3/4/barracks/vs6":[-1.5,4],
"3/4/unit6/vs6":[-0.5,5],
"3/4/unit6/rank3":[-0.5,5],
"3/6/path0/vs-1":[1,2],
"3/6/powers/vs-1":[0,2],
"3/6/unit9/vs-1":[0,2],
"3/6/basic/vs-1":[1,1],
"3/0/basic/vs3":[-1.5,11],
"3/0/defend/vs3":[-1,6],
"3/3/path2/vs0":[0,3],
"3/3/unit8/vs0":[-6,8],
"3/3/unit8/rank-1":[-6,12],
"3/0/unit9/vs3":[-0.5,4],
"3/2/powers/vs1":[0,5],
"3/2/unit9/vs1":[0,3],
"3/2/path2/vs1":[0,4],
"3/2/flank/vs1":[0,4],
"3/7/path1/lead0":[0,4],
"3/7/combine/vs6":[0,8],
"3/7/powers/vs6":[0,9],
"3/7/unit6/vs6":[0,8],
"3/6/path2/vs7":[0,2],
"3/0/unit9/vs5":[-1,7],
"3/0/path1/vs5":[1,4],
"3/0/path1/lead1":[2,11],
"3/5/barracks/vs0":[0,3],
"3/5/barracks/lead-1":[0,12],
"3/5/basic/vs0":[0,4],
"3/5/combine/vs0":[0,2],
"3/0/path2/vs5":[0,4],
"3/1/path2/lead0":[0,5],
"3/1/powers/vs4":[0,6],
"3/4/defend/vs1":[0,12],
"3/4/flank/vs1":[0,4],
"3/4/flank/lead1":[0,15],
"3/3/unit6/vs2":[-2,7],
"3/2/unit6/vs3":[0,4],
"3/2/unit6/lead1":[-1,7],
"3/2/basic/vs3":[0,5],
"3/2/basic/lead1":[0,5],
"3/7/powers/vs0":[2,6],
"3/0/alternate/vs7":[0,5],
"3/1/basic/vs-1":[0,2],
"3/1/combine/vs-1":[0,1],
"3/1/path2/vs-1":[0,1],
"3/1/powers/vs-1":[-1,1],
"3/1/powers/vs6":[0,2],
"3/3/powers/vs4":[0,2],
"3/3/alternate/vs4":[0,5],
"3/7/basic/lead0":[0,3],
"3/7/unit9/vs1":[0,6],
"3/7/unit8/vs1":[0,2],
"3/7/unit8/lead0":[1,4],
"3/1/powers/vs7":[-1,4],
"3/1/unit7/vs7":[0,1],
"3/2/powers/vs0":[0,4],
"3/0/basic/vs2":[0,2],
"3/0/defend/vs2":[-1,4],
"3/0/flank/vs2":[-3,4],
"3/2/basic/rank2":[0,1],
"3/2/powers/lead1":[-1,8],
"3/6/defend/vs3":[-1,5],
"3/6/path0/vs3":[-1,3],
"3/6/path0/lead-1":[0,8],
"3/6/path2/lead0":[0,5],
"3/3/barracks/vs6":[-2,4],
"3/4/unit9/vs5":[1,3],
"3/4/flank/vs5":[0,3],
"3/4/combine/vs5":[0,2],
"3/7/flank/vs2":[0,2],
"3/7/alternate/vs2":[0,5],
"3/7/barracks/vs2":[1,4],
"3/2/unit9/vs7":[-1,5],
"3/2/path2/vs7":[0,2],
"3/2/unit9/lead1":[-2,6],
"3/2/alternate/lead1":[-1,7],
"3/2/path2/lead1":[0,3],
"3/1/alternate/vs3":[-1,8],
"3/1/unit9/vs3":[-1,9],
"3/1/unit8/vs3":[-2,7],
"3/1/unit8/lead-1":[-2,11],
"3/1/flank/vs3":[-1,2],
"3/0/basic/vs4":[0,2],
"3/0/defend/vs4":[0,3],
"3/5/unit8/vs6":[-1,8],
"3/5/combine/vs6":[0,8],
"3/6/barracks/vs5":[1,7],
"3/6/flank/vs5":[0,7],
"3/3/flank/vs7":[0,3],
"3/3/basic/vs7":[0,4],
"3/3/unit8/lead0":[1,6],
"3/3/unit8/rank2":[0,3],
"3/4/barracks/vs2":[1,4],
"3/4/basic/vs2":[0,3],
"3/4/powers/vs2":[-1,4],
"3/4/unit8/vs2":[0,1],
"3/5/basic/vs1":[0,4],
"3/5/unit6/vs1":[-1,1],
"3/5/path2/vs1":[-1,1],
"3/6/unit6/vs0":[0,9],
"3/6/unit6/lead0":[0,6],
"3/6/unit6/rank-1":[0.5,37],
"3/6/powers/lead0":[0,2],
"3/6/path0/vs0":[0,5],
"3/0/path2/vs6":[0,8],
"1/2/defend/vs0":[1,10],
"1/0/path0/vs2":[1,4],
"1/0/unit6/rank0":[0,3],
"1/5/combine/vs6":[-1,16],
"1/1/powers/vs5":[0,10],
"1/0/basic/lead-1":[0,4],
"1/0/alternate/lead-1":[-1,3],
"1/7/basic/vs4":[1,4],
"1/2/unit9/vs6":[-1,11],
"1/0/unit9/vs1":[-2,9],
"1/0/unit8/rank0":[0,12],
"1/7/flank/lead-1":[0,6],
"1/6/path0/vs7":[1,14],
"1/6/barracks/vs7":[2,5],
"1/2/path0/lead1":[1,5],
"1/7/unit7/vs0":[-4,8],
"1/6/alternate/vs1":[1,16],
"2/2/flank/vs7":[0,4],
"2/3/defend/lead1":[2,4],
"2/3/unit6/lead1":[1,8],
"2/3/powers/lead1":[2,4],
"2/3/path2/lead1":[1,4],
"2/4/basic/vs0":[-1,5],
"2/4/path0/vs0":[-1,4],
"2/0/flank/lead-1":[1,6],
"2/0/unit8/lead-1":[1,3],
"2/4/barracks/vs0":[0.5,6],
"2/5/unit9/vs6":[0,1],
"2/5/combine/vs6":[0,5],
"2/7/path2/vs3":[0,1],
"2/7/path2/lead0":[1,9],
"2/7/barracks/vs3":[0,3],
"2/4/path0/vs2":[1,3],
"2/2/basic/vs4":[-1,3],
"2/5/flank/vs1":[0,5],
"2/5/combine/vs1":[0,5],
"2/5/unit7/vs1":[0,6],
"2/1/unit8/vs5":[0,3],
"2/6/unit6/vs0":[0,3],
"2/7/barracks/vs4":[0,5],
"2/4/unit7/vs7":[1,5],
"2/4/unit7/lead-1":[2,18],
"2/4/path0/vs7":[0,2],
"2/5/path2/vs3":[-1,10],
"2/5/unit7/vs3":[1,6],
"2/3/combine/vs5":[2,6],
"2/6/path2/vs2":[0,4],
"2/0/defend/vs1":[0,5],
"2/0/unit7/rank-1":[-5.5,17],
"2/0/path1/vs1":[-1,1],
"2/0/path1/lead0":[-3,4],
"2/7/path1/vs5":[0,7],
"2/5/unit8/vs7":[0,6],
"2/5/path1/vs7":[0,5],
"2/5/powers/vs7":[0,3],
"2/5/flank/lead0":[0,5],
"2/5/path1/lead0":[0,4],
"2/4/flank/vs6":[0,5],
"2/4/unit7/vs6":[3.5,7],
"2/4/unit7/rank0":[1,2],
"2/0/powers/vs3":[0.5,6],
"2/1/flank/vs-1":[0,1],
"2/1/path2/vs-1":[0,1],
"2/1/path2/vs2":[0,5],
"2/7/path2/vs6":[0,10],
"2/7/unit6/vs6":[1,2],
"2/7/defend/vs6":[1,4],
"2/6/alternate/vs7":[-1,2],
"2/0/powers/vs5":[-1,9],
"2/5/flank/vs0":[0,4],
"2/5/path2/vs0":[-1,5],
"2/5/combine/lead0":[0,8],
"2/1/powers/vs4":[0,5],
"2/4/powers/vs1":[0,4],
"2/4/unit9/vs1":[0,4],
"2/4/unit9/rank0":[1,5],
"2/2/path1":[-1,12],
"2/2/path1/vs3":[-1,6],
"2/2/path1/lead1":[-1,12],
"2/2/path1/rank-1":[-1,12],
"2/7/basic/vs0":[1,6],
"2/7/powers/vs0":[0,3],
"2/5/unit8/rank1":[0,1],
"2/5/alternate/vs2":[0,3],
"2/3/powers/vs4":[1,8],
"2/3/unit9/vs4":[0,2],
"2/7/barracks/vs1":[0,8],
"2/7/powers/vs1":[1,8],
"2/1/unit9/vs7":[0,4],
"2/1/basic/vs7":[0,5],
"2/2/unit9/vs0":[0,8],
"2/2/powers/vs0":[0,6],
"2/6/flank/vs3":[0,7],
"2/4/unit7/vs5":[0,8],
"2/4/unit7/rank2":[0,6],
"2/5/unit8/vs4":[-1,4],
"1/5/path0/vs3":[1,10],
"1/5/path0/lead1":[0,1],
"1/6/path0/vs2":[0,11],
"1/1/basic/vs4":[2,9],
"1/4/unit6/vs1":[1,6],
"1/1/basic/lead1":[-1,5],
"1/7/alternate/vs0":[-2,14],
"1/5/basic/vs2":[0,14],
"1/2/path1/vs0":[0,1],
"1/3/flank/lead1":[-1,2],
"1/6/combine/lead-1":[0,1],
"1/6/unit8/lead-1":[0,2],
"3/7/path0/vs5":[0,2],
"3/7/unit7/vs5":[0,6],
"3/7/flank/vs5":[0,2],
"3/7/flank/lead0":[0,4],
"3/5/unit7/vs7":[0,5],
"3/5/powers/vs7":[0,3],
"3/5/alternate/lead0":[-1,5],
"3/5/flank/vs7":[0,2],
"3/5/barracks/vs7":[0,5],
"3/6/defend/vs4":[0,5],
"3/6/path2/vs4":[-0.5,4],
"3/6/unit7/vs4":[0,4],
"3/4/path2/vs6":[0,3],
"3/0/unit9/rank1":[0,2],
"3/7/unit8/vs6":[-1,5],
"3/7/flank/vs6":[0,6],
"3/0/unit6/vs5":[-1,4],
"3/0/unit6/rank-1":[-2,9],
"3/0/basic/vs5":[0,4],
"3/0/powers/vs5":[-1,7],
"3/0/powers/lead0":[-2,5],
"3/5/combine/lead0":[0,4],
"3/5/alternate/vs0":[-1,9],
"3/4/combine/vs1":[0,6],
"3/3/combine/vs2":[0,11],
"3/3/unit8/vs2":[0,5],
"3/0/path2/vs7":[1,6],
"3/0/path1/vs7":[0,1],
"3/1/basic/rank2":[0,2],
"3/1/unit9/vs6":[0,3],
"3/6/path0/vs1":[0,6],
"3/6/unit6/lead-1":[-0.5,11],
"3/1/unit8/vs-1":[0,1],
"3/1/unit9/vs-1":[0,1],
"3/1/flank/vs-1":[0,1],
"3/4/powers/vs3":[-1,4],
"3/4/barracks/vs3":[-1,5],
"3/2/defend/vs0":[0,2],
"3/0/path1/vs2":[2,2],
"3/0/alternate/vs2":[2,7],
"3/3/unit7/vs6":[-2,5],
"3/6/barracks/vs3":[-1,4],
"3/6/flank/lead0":[0,3],
"3/3/unit9/lead0":[-2,10],
"3/1/path0/vs3":[0,5],
"3/1/unit7/lead-1":[-1,8],
"3/6/unit6/vs5":[1,8],
"3/5/alternate/vs6":[0,5],
"3/5/path0/vs6":[0,4],
"3/3/barracks/vs7":[0,5],
"3/3/combine/vs7":[0,3],
"3/4/path0/vs2":[1,2],
"3/4/path0/lead-1":[1,4],
"3/4/combine/vs2":[0,3],
"3/4/unit6/vs2":[1,4],
"3/4/flank/vs2":[1,2],
"3/4/flank/lead-1":[1,3],
"3/2/powers/vs4":[0,3],
"3/2/basic/vs4":[0,1],
"3/2/combine/vs4":[1,3],
"3/2/unit7/vs4":[-2,3],
"3/6/basic/vs0":[0,3],
"3/0/unit6/vs6":[0,3],
"3/4/flank/vs7":[0,8],
"3/7/unit8/vs4":[-2,3],
"3/7/path2/vs4":[1,6],
"3/6/unit9/vs2":[-2,4],
"3/2/unit7/vs6":[1,3],
"3/6/flank/vs2":[0,2],
"3/0/barracks/vs1":[1,6],
"3/0/unit7/rank-1":[-2.5,8],
"3/1/unit6/vs0":[0,2],
"3/1/defend/vs0":[0,3],
"3/1/unit8/vs0":[0,2],
"1/4/alternate/vs-1":[1,1],
"1/4/path1/vs-1":[1,1],
"1/4/path2/vs-1":[1,2],
"1/4/unit9/vs-1":[1,1],
"1/1/path2/vs7":[0,5],
"1/3/powers/vs6":[1,9],
"1/7/unit6/vs2":[0,10],
"1/5/path2/vs-1":[0,1],
"1/5/unit9/vs-1":[0,1],
"1/5/powers/vs-1":[0,1],
"1/5/alternate/vs-1":[0,1],
"1/2/unit8/vs4":[-4,6],
"1/0/path0/vs6":[0,4],
"1/3/defend/vs5":[-3,8],
"1/3/unit6/rank0":[0,2],
"1/3/path1/vs2":[-1,6],
"2/1/combine/vs7":[-1,6],
"2/2/basic/lead0":[0,5],
"2/2/defend/lead0":[0,6],
"2/2/unit6/lead0":[2,6],
"2/6/path0/vs3":[0,2],
"2/4/path2/vs5":[0,3],
"2/4/unit8/rank0":[0,1],
"2/7/barracks/vs2":[0,4],
"2/7/combine/vs2":[0,6],
"2/3/barracks/vs1":[1,6],
"2/5/path1/vs6":[0,4],
"2/5/unit7/vs6":[0,6],
"2/5/path2/vs6":[0,10],
"2/6/powers/vs5":[0,8],
"2/6/path2/vs5":[0,5],
"2/3/flank/vs7":[0,6],
"2/4/path0/vs-1":[0,2],
"2/4/unit7/vs-1":[0,2],
"2/4/combine/vs-1":[-1,3],
"2/2/path1/vs4":[0,5],
"2/1/alternate/vs5":[0,8],
"2/0/path1/vs6":[0,2],
"2/0/path0/vs6":[0,1],
"2/7/defend/vs4":[0,2],
"2/7/alternate/vs4":[-1,3],
"2/7/path0/vs4":[0,1],
"2/7/combine/vs4":[0,5],
"2/2/combine/vs6":[0,5],
"2/0/unit8/rank2":[0,6],
"2/0/unit6/vs1":[0,7],
"2/7/powers/vs5":[0,2],
"2/5/combine/vs7":[0,6],
"2/6/unit6/vs4":[0,3],
"2/3/unit7/vs0":[-1,3],
"2/1/path0/vs2":[0,3],
"2/2/unit6/vs1":[0,4],
"2/0/path1/vs5":[-2,4],
"2/5/defend/vs0":[-1,6],
"2/5/path0/vs0":[0,7],
"2/4/path2/vs1":[0,6],
"2/4/unit6/vs1":[0,6],
"2/7/unit6/vs0":[0,8],
"2/7/flank/vs0":[0,4],
"2/1/path1/vs6":[-1,3],
"2/2/path2/vs5":[0,3],
"2/3/combine/vs4":[0,7],
"2/4/unit9/vs3":[1,5],
"2/3/alternate/lead1":[2,5],
"2/3/combine/lead1":[3,6],
"1/1/path2/vs5":[0,10],
"1/1/path2/vs4":[-1,4],
"1/1/path2/lead1":[0,3],
"1/2/barracks/lead1":[2,8],
"1/5/path2/vs2":[0,6],
"1/6/path0/vs-1":[0,1],
"1/6/defend/vs-1":[0,1],
"1/5/path1/vs4":[0,4],
"1/0/path1/lead-1":[0,1],
"3/3/unit6/vs5":[0,4],
"3/6/unit6/vs-1":[0,1],
"3/2/barracks/vs6":[0,3],
"3/6/unit6/vs2":[0,1],
"3/6/powers/vs2":[0,1],
"3/1/combine/vs0":[1,9],
"3/5/path0/vs7":[0,3],
"3/7/basic/vs5":[0,5],
"3/3/flank/vs0":[0,3],
"3/2/combine/vs1":[0,1],
"3/2/defend/vs1":[0,2],
"3/2/defend/lead1":[0,5],
"3/2/barracks/vs1":[0,5],
"3/2/barracks/lead1":[-1,5],
"3/5/unit9/vs0":[-1,5],
"3/4/alternate/vs1":[0,5],
"3/2/alternate/lead0":[0,4],
"3/2/powers/vs3":[-1,7],
"3/2/powers/lead0":[0,6],
"3/7/defend/vs0":[0,5],
"3/0/flank/vs7":[2,7],
"3/0/unit9/rank2":[-1.5,4],
"3/1/path1/vs6":[0,3],
"3/6/unit7/vs1":[-1,4],
"3/0/unit7/vs2":[1,3],
"3/3/flank/vs-1":[0,4],
"3/3/barracks/vs-1":[0,3],
"3/3/unit9/vs-1":[1,4],
"3/6/unit8/vs3":[0,4],
"3/6/unit9/vs3":[0,1],
"3/7/barracks/lead0":[1,4],
"3/7/defend/vs2":[1,2],
"3/7/unit8/vs2":[1,1],
"3/2/basic/lead0":[0,4],
"3/2/unit9/lead0":[0,2],
"3/3/path2/vs1":[1,4],
"3/3/path2/lead0":[1,3],
"3/3/unit9/vs1":[-2.5,9],
"3/4/combine/vs0":[-2,4],
"3/4/barracks/vs0":[-1,4],
"3/4/path2/vs0":[-0.5,1],
"3/0/alternate/vs4":[-1,2],
"3/0/unit8/vs4":[-2.5,5],
"3/0/unit8/lead0":[-1,1],
"3/6/path0/vs5":[1,5],
"3/7/path2/vs3":[0,3],
"3/4/unit7/vs2":[0,1],
"3/2/path0/vs4":[1,1],
"3/2/flank/vs4":[1,1],
"3/2/barracks/vs4":[1,3],
"3/2/unit9/vs4":[0,4],
"1/7/unit9/vs1":[-3,8],
"1/6/path1/lead-1":[0,1],
"1/6/path2/lead-1":[0,1],
"1/0/path1/vs1":[0,4],
"1/6/combine/vs4":[1,5],
"1/0/flank/vs3":[0,10],
"1/7/path2/vs6":[0,10],
"1/0/unit7/vs7":[0,3],
"2/7/unit6/vs2":[0,2],
"2/4/unit9/vs2":[0,4],
"2/4/unit7/vs2":[0,3],
"2/2/combine/vs4":[0,2],
"2/5/path1/vs1":[0,4],
"2/2/unit9/vs6":[0,8],
"2/2/unit9/lead0":[1,4],
"2/4/combine/vs6":[1,7],
"2/4/defend/vs6":[1,4],
"2/6/unit8/vs-1":[0,1],
"2/6/unit6/vs-1":[0,1],
"2/6/combine/vs-1":[1,2],
"2/6/basic/vs-1":[0,1],
"2/0/basic/rank2":[1.5,7],
"2/0/alternate/vs3":[-1.5,6],
"2/3/powers/vs0":[0,2],
"2/7/path1/vs6":[0,4],
"2/0/path0/vs5":[0,1],
"2/1/unit8/vs4":[0,4],
"2/4/unit9/vs-1":[0,1],
"2/4/flank/vs-1":[0,1],
"2/7/path1/vs0":[-1,4],
"2/0/basic/vs7":[0,4],
"2/2/basic/vs5":[0,2],
"2/1/powers/vs7":[0,3],
"2/0/defend/vs2":[0,8],
"2/0/path0/vs2":[0,1],
"2/4/flank/vs5":[-1,4],
"1/1/path0/vs2":[0,3],
"1/5/path0/vs0":[-2,9],
"1/1/unit9/lead1":[-1,3],
"1/3/alternate/vs6":[2,11],
"3/6/unit6/vs4":[-0.5,4],
"3/4/unit8/vs6":[-2,5],
"3/4/unit8/rank0":[0,1],
"3/2/alternate/vs1":[0,3],
"3/2/basic/vs1":[0,3],
"3/1/unit6/vs2":[0,1],
"3/1/combine/vs2":[0,1],
"3/1/unit8/vs2":[0,1],
"3/1/flank/vs2":[0,1],
"3/6/barracks/vs7":[0,2],
"3/6/unit6/vs7":[0,8],
"3/0/unit8/rank2":[0,3],
"3/5/powers/vs0":[-2,7],
"3/4/unit6/rank1":[0,1],
"3/2/unit6/rank2":[0,4],
"3/2/unit6/vs5":[0,1],
"3/2/path2/vs5":[0,1],
"3/2/combine/vs5":[0,1],
"3/5/combine/vs2":[0,1],
"3/5/unit7/vs2":[0,1],
"3/5/powers/vs2":[0,1],
"3/4/unit6/vs3":[-1,4],
"3/3/combine/vs6":[-1,5],
"3/3/alternate/vs6":[-1,2],
"3/6/unit6/vs3":[0,2],
"3/5/unit8/vs4":[0,1],
"3/3/unit8/vs1":[0,4],
"3/1/basic/vs3":[1,5],
"3/4/flank/vs0":[0,1],
"3/4/path1/vs0":[0,1],
"3/4/path1/lead1":[0,1],
"3/4/alternate/vs0":[0,1],
"3/5/unit6/vs6":[0,1],
"3/6/combine/vs5":[0,1],
"3/7/path0/vs3":[0,3],
"3/3/path1/vs7":[0,2],
"3/4/defend/vs2":[1,3],
"3/2/unit6/vs4":[0,3],
"3/2/alternate/vs4":[0,4],
"3/2/unit7/lead0":[-1,2],
"3/2/path1/vs4":[0,4],
"3/2/path1/lead0":[0,2],
"3/2/path1/lead1":[-1,5],
"3/4/unit9/vs2":[0,1],
"3/4/alternate/vs2":[1,4],
"3/0/unit7/rank2":[0,5],
"3/7/path1/vs4":[1,3],
"3/3/barracks/vs5":[-1,3],
"3/5/unit6/vs3":[0,3],
"3/5/combine/vs3":[0,2],
"1/3/unit6/rank2":[0,1],
"1/0/unit8/rank1":[-2,5],
"2/3/unit7/vs-1":[-1,1],
"2/3/unit7/lead1":[-1,5],
"2/3/powers/vs-1":[0,1],
"2/3/alternate/vs-1":[0,1],
"2/3/unit9/vs-1":[0,1],
"2/3/unit9/lead1":[0,5],
"2/2/unit6/vs7":[1,6],
"2/3/unit8/lead1":[0.5,7],
"2/3/basic/lead1":[3,6],
"2/0/unit7/vs4":[-1,4],
"2/5/alternate/vs6":[0,4],
"2/7/defend/vs3":[0,3],
"2/6/defend/vs0":[0,4],
"2/4/basic/vs7":[1,2],
"2/3/barracks/vs5":[0,4],
"2/6/alternate/vs2":[0,3],
"2/6/alternate/vs4":[-1,4],
"2/3/unit9/vs0":[-1,5],
"2/3/barracks/lead1":[-1,4],
"2/0/combine/lead-1":[0,3],
"2/0/unit7/vs7":[1,7],
"2/1/unit8/rank2":[0,1],
"2/6/barracks/vs1":[-1,3],
"2/6/alternate/vs1":[0,1],
"2/6/powers/vs1":[0,3],
"2/5/barracks/vs2":[0,5],
"2/5/flank/vs2":[0,4],
"2/2/combine/lead0":[0,2],
"2/3/unit8/rank0":[0,1],
"1/7/path0/vs3":[0,4],
"1/6/unit7/vs-1":[0,1],
"1/0/barracks/vs-1":[0,1],
"1/0/path2/vs-1":[0,1],
"1/0/alternate/vs-1":[0,1],
"1/1/path0/vs6":[-1,5],
"3/7/unit9/vs4":[0,4],
"3/7/alternate/vs4":[0,2],
"3/3/unit8/vs5":[0,2],
"3/3/unit9/vs5":[0,4],
"3/3/path2/vs-1":[1,1],
"3/3/unit8/vs-1":[1,3],
"3/3/unit6/vs-1":[0,1],
"3/0/path2/vs1":[1,3],
"3/0/path2/lead0":[0,2],
"3/7/unit6/vs5":[0,6],
"3/5/defend/vs7":[0,3],
"3/5/path1/vs7":[0,5],
"3/5/unit8/vs7":[0,3],
"3/5/defend/lead0":[0,2],
"3/5/unit8/lead0":[-1,3],
"3/5/unit6/lead0":[-1,3],
"3/6/flank/vs4":[-1,4],
"3/7/path0/vs6":[0,3],
"3/5/path1/vs0":[0,3],
"3/2/unit9/vs3":[0,3],
"3/7/basic/vs0":[-1,5],
"3/7/barracks/vs0":[0,6],
"3/1/defend/vs6":[-1,4],
"3/4/unit9/vs3":[1,2],
"3/1/basic/vs7":[0,2],
"3/1/path2/vs7":[0,4],
"3/0/unit9/rank0":[0,1],
"3/3/path1/vs-1":[0,1],
"3/6/basic/vs3":[-1,2],
"3/5/barracks/vs4":[0,1],
"3/4/defend/vs5":[0,1],
"3/4/powers/vs5":[0,1],
"3/2/defend/vs7":[0,1],
"3/2/unit8/vs7":[0,2],
"3/6/path2/vs5":[0,5],
"3/7/unit7/vs-1":[0,1],
"3/7/unit6/vs-1":[0,1],
"3/7/barracks/vs-1":[0,1],
"3/3/path0/vs7":[0,2],
"3/2/defend/vs4":[0,2],
"3/4/path2/vs2":[0,3],
"3/5/path0/vs1":[0,1],
"3/5/path1/vs1":[0,1],
"3/5/path1/lead1":[0,4],
"3/5/unit7/vs1":[0,2],
"3/5/barracks/vs1":[0,2],
"3/6/path2/vs0":[0,1],
"3/0/unit8/vs6":[-1,4],
"1/7/unit6/lead1":[0,2],
"1/0/powers/lead-1":[0,1],
"1/7/powers/vs5":[0,8],
"1/0/path1/vs3":[0,3],
"2/2/path2/lead0":[0,4],
"2/3/path1/lead0":[0,1],
"2/2/unit9/vs-1":[0,1],
"2/2/defend/vs-1":[0,1],
"2/2/flank/vs-1":[0,1],
"2/2/path1/vs-1":[0,1],
"2/4/path2/vs2":[0,1],
"2/0/unit7/vs6":[0,2],
"2/6/path1/vs2":[0,4],
"2/6/powers/vs-1":[1,1],
"2/6/alternate/vs-1":[0,1],
"2/6/flank/vs-1":[0,1],
"2/0/unit7/lead-1":[0.5,3],
"2/4/path0/vs3":[0,1],
"2/4/combine/vs5":[-1,2],
"1/6/unit6/vs2":[-7,9],
"3/5/path0/vs0":[1,2],
"3/0/path0/vs5":[0,1],
"3/2/path0/lead1":[0,1],
"3/7/unit6/vs0":[1,3],
"3/7/flank/vs1":[0,4],
"3/0/unit6/vs2":[0,1],
"3/7/path1/vs2":[0,4],
"3/7/powers/vs2":[0,2],
"3/2/powers/vs7":[0,4],
"3/3/barracks/vs1":[1,3],
"3/7/powers/vs3":[0,2],
"3/4/path1/vs2":[0,1],
"3/5/unit9/vs1":[0,1],
"3/5/defend/vs1":[0,4],
"3/1/unit6/vs5":[0,3],
"3/1/powers/vs5":[0,1],
"3/1/unit7/vs5":[-1,3],
"3/4/path0/vs7":[0,2],
"3/4/barracks/vs7":[0,5],
"3/6/path1/vs2":[0,2],
"3/6/defend/vs2":[-1,2],
"1/4/combine/vs-1":[0,1],
"1/4/basic/vs-1":[0,1],
"1/5/alternate/lead1":[0,1],
"1/4/path1/vs7":[0,1],
"1/6/path0/lead-1":[0,1],
"2/3/path2/vs6":[0,5],
"2/6/basic/vs3":[0,1],
"2/5/combine/vs4":[0,4],
"2/7/unit9/vs2":[-2,6],
"2/3/unit6/vs5":[-1,4],
"2/6/flank/vs4":[0.5,2],
"2/4/path0/vs6":[0,1],
"2/3/path0/lead1":[2,3],
"2/6/basic/vs7":[1,3],
"2/0/barracks/vs7":[1,2],
"3/5/defend/vs3":[0,2],
"3/5/path1/vs3":[0,4],
"3/6/path2/vs2":[0,1],
"3/6/powers/vs4":[0,2],
"3/0/unit7/vs5":[0,2],
"3/1/unit7/vs4":[0,2],
"3/1/defend/vs4":[-1,4],
"3/3/defend/vs2":[0,2],
"3/2/path1/vs0":[-1,1],
"3/3/flank/vs6":[0,2],
"3/1/path0/vs5":[0,1],
"3/1/unit8/vs5":[0,1],
"1/5/unit9/lead1":[0,1],
"2/1/flank/vs3":[1,3],
"2/0/unit6/rank1":[0,1],
"2/0/combine/vs-1":[0,1],
"2/0/basic/vs-1":[0,1],
"2/0/path1/vs-1":[0,1],
"2/0/flank/vs-1":[0,1],
"2/3/flank/lead1":[1,3],
"2/7/alternate/vs5":[0,2],
"2/7/unit8/vs6":[0,4],
"2/5/alternate/vs0":[0,2],
"2/2/unit6/rank1":[0,1],
"2/3/path0/vs4":[0,2],
"2/3/path1/vs4":[0,1],
"2/4/basic/vs5":[0,1],
"1/4/unit7/rank0":[0,2],
"3/5/unit6/rank2":[0,1],
"3/0/unit6/vs3":[-1,4],
"3/3/powers/vs0":[0,2],
"3/0/basic/rank3":[-1,1],
"3/7/defend/vs6":[-1,4],
"3/7/unit6/rank2":[0,1],
"3/7/unit7/vs0":[0,1],
"3/1/alternate/vs6":[0,1],
"3/7/path2/vs1":[0,3],
"3/1/flank/vs7":[1,3],
"3/7/unit7/vs2":[0,3],
"3/1/path2/vs3":[0,2],
"3/7/unit7/vs3":[0,1],
"3/1/alternate/vs5":[0,1],
"3/1/defend/vs5":[0,2],
"3/6/flank/vs0":[0,1],
"3/5/alternate/vs3":[0,2],
"3/6/alternate/vs2":[0,2],
"3/2/flank/vs6":[0,2],
"2/7/combine/vs1":[0,2],
"2/2/barracks/vs7":[0,2],
"2/4/path1/vs0":[0,1],
"2/2/flank/lead0":[0,1],
"2/6/path1/lead0":[0,2],
"2/0/unit8/rank1":[0,1],
"3/2/unit9/vs6":[0,1],
"3/2/combine/vs6":[0,1],
"3/2/unit6/vs1":[0,2],
"3/4/path0/vs1":[0,1],
"3/2/path2/vs3":[0,2],
"3/2/unit7/rank-1":[0,1],
"3/6/powers/vs1":[1,2],
"3/5/barracks/vs2":[0,1],
"3/5/alternate/vs2":[0,1],
"3/3/unit6/vs4":[0,1],
"3/7/barracks/vs1":[0,1],
"3/2/path0/vs0":[0,1],
"3/0/path0/vs2":[0,2],
"3/2/alternate/vs0":[0,1],
"3/2/unit8/lead0":[0,2],
"3/3/path1/vs1":[0,1],
"3/0/powers/vs4":[-1,1],
"3/5/path1/vs6":[0,2],
"3/1/path1/vs5":[0,1],
"3/0/path1/vs6":[0,2]},"threshold":0.035,"steps":28340};
const mc9={"schema":"mc-options-1","engine":"7504c9c3a2c34010ddbf7e42bf74235144c24cfb1333dd67e4a857865fc9a8a8","general":{"0/openfront":[-2405,11088],
"0/openfront/wait2":[-2405,11088],
"0/openfront/0:0":[-2405,11088],
"0/openfront/1:0":[-2406,11076],
"0/openfront/2:0":[-2405,11088],
"0/openfront/3:1":[-2229.5,9999],
"0/openfront/4:1":[-2405,11088],
"0/openrange":[-326,3024],
"0/openrange/wait2":[-326,3024],
"0/openrange/0:0":[-326,3024],
"0/openrange/1:0":[-325,3023],
"0/openrange/2:0":[-326,3024],
"0/openrange/3:1":[-263,2773],
"0/openrange/4:1":[-326,3024],
"0/openfront/3:0":[-175.5,1089],
"0/openrange/3:0":[-63,251],
"0/openfront/1:1":[1,12],
"0/openrange/1:1":[-1,1],
"1/flank":[-24,1215],
"1/flank/wait0":[-24,1215],
"1/flank/0:0":[-18.5,869],
"1/flank/1:0":[-11.5,784],
"1/flank/2:1":[-6,310],
"1/flank/3:0":[-16,828],
"1/flank/4:1":[-19,1136],
"1/path2":[28.5,997],
"1/path2/wait0":[17.5,290],
"1/path2/0:0":[27.5,706],
"1/path2/1:0":[18,632],
"1/path2/2:1":[2,203],
"1/path2/3:0":[22.5,701],
"1/path2/4:1":[27.5,923],
"1/path1":[-47.5,902],
"1/path1/wait0":[-20,320],
"1/path1/0:0":[-31,619],
"1/path1/1:0":[-28,575],
"1/path1/2:1":[-14,204],
"1/path1/3:0":[-32,599],
"1/path1/4:1":[-47.5,844],
"1/barracks":[-14,1236],
"1/barracks/wait0":[-4,389],
"1/barracks/0:0":[-17,885],
"1/barracks/1:0":[-5.5,809],
"1/barracks/2:1":[-7.5,295],
"1/barracks/3:0":[7.5,842],
"1/barracks/4:1":[-14.5,1144],
"1/upgraderange":[-2.5,295],
"1/upgraderange/wait2":[-2,180],
"1/upgraderange/0:0":[-2.5,245],
"1/upgraderange/1:1":[2,102],
"1/upgraderange/2:0":[-2.5,295],
"1/upgraderange/3:1":[-4,67],
"1/upgraderange/4:1":[-1.5,227],
"1/combine":[-11,1241],
"1/combine/wait0":[-11,1241],
"1/combine/0:0":[-24,907],
"1/combine/1:1":[-2.5,429],
"1/combine/2:0":[-12.5,913],
"1/combine/3:1":[3.5,404],
"1/combine/4:1":[-7,1171],
"1/flank/1:1":[-12.5,431],
"1/flank/2:0":[-18,905],
"1/flank/3:1":[-8,387],
"1/alternate":[27.5,1241],
"1/alternate/wait0":[27.5,1241],
"1/alternate/0:0":[20,884],
"1/alternate/1:1":[14.5,456],
"1/alternate/2:0":[16.5,968],
"1/alternate/3:1":[4.5,405],
"1/alternate/4:1":[33.5,1148],
"1/powers":[-52,1221],
"1/powers/wait2":[-10,272],
"1/powers/0:0":[-30,888],
"1/powers/1:0":[-33.5,798],
"1/powers/2:1":[-0.5,317],
"1/powers/3:1":[-12,373],
"1/powers/4:1":[-48.5,1129],
"1/upgradefront":[-3,874],
"1/upgradefront/wait2":[-2,565],
"1/upgradefront/0:0":[-1.5,571],
"1/upgradefront/1:0":[0.5,578],
"1/upgradefront/2:1":[-3,268],
"1/upgradefront/3:1":[1,319],
"1/upgradefront/4:1":[-4,867],
"1/alternate/1:0":[13,785],
"1/alternate/2:1":[11,273],
"1/openfront":[-665,2401],
"1/openfront/wait2":[-554.5,2057],
"1/openfront/0:0":[-496.5,1758],
"1/openfront/1:0":[-459.5,1621],
"1/openfront/2:0":[-539.5,1855],
"1/openfront/3:0":[-482,1719],
"1/openfront/4:1":[-599,2208],
"1/powers/2:0":[-51.5,904],
"1/powers/3:0":[-40,848],
"1/barracks/wait2":[-3,191],
"1/barracks/2:0":[-6.5,941],
"1/alternate/3:0":[23,836],
"1/openrange":[-191.5,595],
"1/openrange/wait2":[-181.5,560],
"1/openrange/0:0":[-122,383],
"1/openrange/1:0":[-92,328],
"1/openrange/2:0":[-155.5,474],
"1/openrange/3:0":[-127,367],
"1/openrange/4:1":[-174.5,551],
"1/powers/wait1":[-24.5,671],
"1/basic":[-72.5,1099],
"1/basic/wait1":[-30.5,501],
"1/basic/0:0":[-57,779],
"1/basic/1:0":[-41,733],
"1/basic/2:0":[-66.5,840],
"1/basic/3:0":[-40,754],
"1/basic/4:1":[-61,1012],
"1/upgradefront/wait1":[-1,301],
"1/openfront/0:-1":[-96,304],
"1/openfront/1:1":[-205.5,780],
"1/openfront/3:1":[-183,682],
"1/path0":[-9.5,1004],
"1/path0/wait1":[1,509],
"1/path0/0:-1":[-8,173],
"1/path0/1:1":[-1.5,332],
"1/path0/2:0":[-4.5,731],
"1/path0/3:1":[-8,316],
"1/path0/4:1":[-11.5,937],
"1/defend":[-37.5,1206],
"1/defend/wait0":[-37.5,1206],
"1/defend/0:-1":[-13,190],
"1/defend/1:1":[-9.5,436],
"1/defend/2:0":[-39,922],
"1/defend/3:1":[-10,382],
"1/defend/4:1":[-36,1132],
"1/combine/0:-1":[7,171],
"1/flank/0:1":[-4,181],
"1/openfront/0:1":[-72.5,339],
"1/alternate/0:1":[9.5,180],
"1/openhelp":[-41.5,601],
"1/openhelp/wait2":[-19.5,425],
"1/openhelp/0:1":[-8,110],
"1/openhelp/1:0":[-26.5,406],
"1/openhelp/2:0":[-36.5,446],
"1/openhelp/3:0":[-33.5,434],
"1/openhelp/4:1":[-39.5,583],
"1/openhelp/wait1":[-17,163],
"1/openfront/wait1":[-85.5,292],
"1/path0/1:0":[-8,672],
"1/defend/1:0":[-28,770],
"1/combine/1:0":[-8.5,812],
"1/basic/wait2":[-21.5,430],
"1/basic/3:1":[-32.5,345],
"1/openhelp/0:0":[-26,406],
"1/openhelp/3:1":[-8,167],
"1/powers/1:1":[-18.5,423],
"1/openhelp/1:1":[-15,195],
"1/openhelp/2:1":[-5,155],
"1/basic/1:1":[-31.5,366],
"1/basic/2:1":[-6,259],
"1/defend/0:0":[-25.5,840],
"1/defend/2:1":[1.5,284],
"1/openfront/wait0":[-25,52],
"1/powers/wait0":[-17.5,278],
"1/basic/wait0":[-20.5,168],
"1/path2/2:0":[26.5,794],
"1/barracks/wait1":[-7,656],
"1/barracks/1:1":[-8.5,427],
"1/barracks/3:1":[-21.5,394],
"1/defend/3:0":[-27.5,824],
"1/path2/wait2":[1,176],
"1/powers/0:1":[-11,170],
"1/path1/0:1":[-3,155],
"1/path1/2:0":[-33.5,698],
"1/path1/3:1":[-15.5,303],
"1/defend/0:1":[1,176],
"1/openrange/0:1":[-11.5,75],
"1/openrange/3:1":[-64.5,228],
"1/path2/0:-1":[-7,154],
"1/path2/3:1":[6,296],
"1/powers/0:-1":[-11,163],
"1/path1/0:-1":[-13.5,128],
"1/path2/1:1":[10.5,365],
"1/path1/1:1":[-19.5,327],
"1/openrange/1:1":[-99.5,267],
"1/combine/3:0":[-14.5,837],
"1/openhelp/0:-1":[-7.5,85],
"1/basic/0:1":[-1.5,173],
"1/path2/0:1":[8,137],
"1/path1/wait2":[-1.5,121],
"1/upgradefront/1:1":[-3.5,296],
"1/upgradefront/2:0":[0,606],
"1/path2/wait1":[10,531],
"1/upgradefront/3:0":[-4,555],
"1/path1/wait1":[-26,461],
"1/openrange/0:-1":[-58,137],
"1/openfront/2:1":[-125.5,546],
"1/combine/2:1":[1.5,328],
"1/path1/4:0":[0,58],
"1/barracks/4:0":[0.5,92],
"1/openfront/4:0":[-66,193],
"1/basic/4:0":[-11.5,87],
"1/combine/4:0":[-4,70],
"1/upgraderange/wait0":[0,15],
"1/upgraderange/3:0":[1.5,228],
"1/upgraderange/4:0":[-1,68],
"1/path2/4:0":[1,74],
"1/path0/wait0":[-12.5,313],
"1/path0/0:1":[0,131],
"1/path0/2:1":[-5,273],
"1/path0/3:0":[-1.5,688],
"1/barracks/0:-1":[-5.5,167],
"1/flank/0:-1":[-1.5,165],
"1/flank/4:0":[-5,79],
"1/path0/4:0":[2,67],
"1/path0/0:0":[-1.5,700],
"1/upgradefront/0:-1":[-2.5,163],
"1/upgraderange/1:0":[-4.5,193],
"1/barracks/0:1":[8.5,184],
"1/alternate/0:-1":[-2,177],
"1/path0/wait2":[2,182],
"1/openrange/2:1":[-36,121],
"1/upgraderange/0:1":[-1,30],
"1/upgraderange/wait1":[-0.5,100],
"1/basic/0:-1":[-14,147],
"1/combine/0:1":[6,163],
"1/upgradefront/0:1":[1,140],
"1/powers/4:0":[-3.5,92],
"1/alternate/4:0":[-6,93],
"1/openrange/wait0":[-1,6],
"2/basic":[-6,541],
"2/basic/wait0":[-3,297],
"2/basic/0:0":[-8,85],
"2/basic/1:0":[-2,369],
"2/basic/2:0":[2,377],
"2/basic/3:0":[-3.5,355],
"2/basic/4:1":[-7.5,519],
"2/openfront":[-150.5,1108],
"2/openfront/wait0":[-42.5,255],
"2/openfront/0:0":[-39,204],
"2/openfront/1:0":[-114.5,776],
"2/openfront/2:0":[-83.5,757],
"2/openfront/3:0":[-92.5,698],
"2/openfront/4:1":[-151,1059],
"2/flank":[5.5,608],
"2/flank/wait0":[5.5,608],
"2/flank/0:0":[-6.5,97],
"2/flank/1:0":[5,432],
"2/flank/2:0":[6,425],
"2/flank/3:0":[1,404],
"2/flank/4:1":[5.5,582],
"2/path1":[-9,298],
"2/path1/wait0":[-5,218],
"2/path1/0:0":[-5,50],
"2/path1/1:0":[-6,211],
"2/path1/2:0":[-5,205],
"2/path1/3:0":[-9,189],
"2/path1/4:1":[-9,282],
"2/openhelp":[-5,213],
"2/openhelp/wait0":[1,79],
"2/openhelp/0:0":[-1,32],
"2/openhelp/1:1":[-5,82],
"2/openhelp/2:0":[-4,139],
"2/openhelp/3:0":[-4,126],
"2/openhelp/4:1":[-1,202],
"2/path0":[-1.5,373],
"2/path0/wait0":[-4,225],
"2/path0/0:0":[-2,65],
"2/path0/1:1":[-4,117],
"2/path0/2:0":[-0.5,230],
"2/path0/3:0":[4.5,210],
"2/path0/4:1":[-2.5,363],
"2/alternate":[1,545],
"2/alternate/wait0":[1,545],
"2/alternate/0:0":[5,94],
"2/alternate/1:1":[-2.5,160],
"2/alternate/2:0":[0,374],
"2/alternate/3:0":[2,335],
"2/alternate/4:1":[0.5,522],
"2/powers":[-5,539],
"2/powers/wait0":[-1.5,339],
"2/powers/0:0":[-3.5,99],
"2/powers/1:1":[-0.5,174],
"2/powers/2:0":[-4.5,371],
"2/powers/3:0":[-4.5,363],
"2/powers/4:1":[-3,510],
"2/openhelp/0:-1":[0,89],
"2/openhelp/1:0":[0,131],
"2/path0/0:-1":[-3,158],
"2/path0/1:0":[2.5,256],
"2/alternate/0:-1":[-2.5,235],
"2/alternate/1:0":[3.5,385],
"2/powers/0:-1":[-0.5,217],
"2/powers/1:0":[-4.5,365],
"2/basic/0:1":[4,222],
"2/basic/2:1":[-8,164],
"2/openfront/0:1":[-45.5,453],
"2/openfront/2:1":[-67,351],
"2/flank/0:1":[4.5,256],
"2/flank/2:1":[-0.5,183],
"2/path1/0:1":[-3,139],
"2/path1/2:1":[-4,93],
"2/path1/0:-1":[-1,109],
"2/path1/1:1":[-3,87],
"2/path1/3:1":[0,109],
"2/openfront/wait1":[-36.5,245],
"2/openfront/0:-1":[-66,451],
"2/openfront/1:1":[-36,332],
"2/openfront/3:1":[-58,410],
"2/powers/3:1":[-0.5,176],
"2/path2":[5.5,512],
"2/path2/wait0":[3,330],
"2/path2/0:-1":[0,193],
"2/path2/1:1":[2.5,148],
"2/path2/2:0":[5,369],
"2/path2/3:1":[8,165],
"2/path2/4:1":[3.5,490],
"2/path0/0:1":[3.5,150],
"2/path0/2:1":[-1,143],
"2/openrange":[-27,282],
"2/openrange/wait2":[-23,179],
"2/openrange/0:1":[-7.5,84],
"2/openrange/1:1":[-6.5,90],
"2/openrange/2:1":[-11,77],
"2/openrange/3:0":[-23,177],
"2/openrange/4:1":[-27.5,273],
"2/upgradefront":[10.5,466],
"2/upgradefront/wait2":[8.5,387],
"2/upgradefront/0:1":[6,182],
"2/upgradefront/1:1":[2,168],
"2/upgradefront/2:1":[2,172],
"2/upgradefront/3:0":[8,266],
"2/upgradefront/4:1":[11.5,456],
"2/openrange/1:0":[-20.5,192],
"2/openrange/2:0":[-16,205],
"2/upgradefront/1:0":[8.5,298],
"2/upgradefront/2:0":[8.5,294],
"2/openfront/wait2":[-71.5,608],
"2/path2/1:0":[3,364],
"2/path2/3:0":[-2.5,347],
"2/defend":[-7,598],
"2/defend/wait0":[-7,598],
"2/defend/0:1":[0.5,237],
"2/defend/1:0":[-1.5,419],
"2/defend/2:0":[-2.5,414],
"2/defend/3:1":[1,215],
"2/defend/4:1":[-9,563],
"2/openhelp/wait2":[-6,72],
"2/openhelp/0:1":[-4,92],
"2/openhelp/3:1":[-1,87],
"2/flank/3:1":[4.5,204],
"2/path2/0:1":[6.5,222],
"2/basic/wait1":[-3.5,134],
"2/basic/3:1":[-2.5,186],
"2/upgradefront/0:0":[3.5,69],
"2/upgradefront/3:1":[2.5,200],
"2/barracks":[2.5,564],
"2/barracks/wait0":[4,369],
"2/barracks/0:0":[3,107],
"2/barracks/1:0":[3,393],
"2/barracks/2:0":[2.5,394],
"2/barracks/3:0":[-2.5,368],
"2/barracks/4:1":[2,532],
"2/defend/0:0":[-8,110],
"2/defend/3:0":[-8,383],
"2/combine":[-2.5,581],
"2/combine/wait0":[-2.5,581],
"2/combine/0:1":[7,242],
"2/combine/1:1":[-4,166],
"2/combine/2:1":[3,192],
"2/combine/3:1":[-4,195],
"2/combine/4:1":[-3.5,548],
"2/path0/wait2":[-0.5,59],
"2/path0/3:1":[-6,163],
"2/combine/0:-1":[-5,246],
"2/combine/1:0":[1.5,415],
"2/combine/2:0":[-5.5,389],
"2/openrange/wait0":[-4,43],
"2/openrange/0:-1":[-16.5,136],
"2/openrange/3:1":[-4,105],
"2/upgradefront/0:-1":[1,215],
"2/combine/3:0":[1.5,386],
"2/openrange/wait1":[0,60],
"2/powers/0:1":[-1,223],
"2/path2/2:1":[0.5,143],
"2/alternate/2:1":[1,171],
"2/alternate/3:1":[-1,210],
"2/path2/wait1":[0.5,116],
"2/path0/wait1":[3,89],
"2/alternate/0:1":[-1.5,216],
"2/powers/wait1":[1.5,126],
"2/path1/wait1":[-2,57],
"2/powers/wait2":[-5,74],
"2/powers/2:1":[-0.5,168],
"2/barracks/wait2":[2,60],
"2/barracks/0:-1":[2.5,224],
"2/barracks/1:1":[-0.5,171],
"2/barracks/2:1":[0,170],
"2/combine/4:0":[1,33],
"2/barracks/0:1":[-3,233],
"2/barracks/4:0":[0.5,32],
"2/defend/4:0":[2,35],
"2/flank/4:0":[0,26],
"2/defend/0:-1":[0.5,251],
"2/flank/0:-1":[7.5,255],
"2/barracks/3:1":[5,196],
"2/flank/1:1":[0.5,176],
"2/combine/0:0":[-4.5,93],
"2/upgradefront/wait1":[-1,63],
"2/basic/1:1":[-4,172],
"2/defend/2:1":[-4.5,184],
"2/defend/1:1":[-5.5,179],
"2/path2/0:0":[-1,97],
"2/openrange/0:0":[-3,62],
"2/basic/0:-1":[-2,234],
"2/upgradefront/4:0":[-1,10],
"2/openhelp/4:0":[-4,11],
"2/path2/4:0":[2,22],
"2/barracks/wait1":[-3.5,135],
"2/upgraderange":[6,150],
"2/upgraderange/wait1":[-1,19],
"2/upgraderange/0:1":[5,93],
"2/upgraderange/1:1":[0,20],
"2/upgraderange/2:0":[9,135],
"2/upgraderange/3:0":[6,122],
"2/upgraderange/4:1":[7,135],
"2/upgraderange/wait2":[4,124],
"2/upgraderange/0:-1":[0,36],
"2/upgraderange/1:0":[6,130],
"2/openhelp/2:1":[-1,74],
"2/openhelp/wait1":[0,62],
"2/upgradehelp":[5,46],
"2/upgradehelp/wait2":[1,8],
"2/upgradehelp/0:-1":[3,19],
"2/upgradehelp/1:0":[4,32],
"2/upgradehelp/2:1":[2,12],
"2/upgradehelp/3:1":[3,15],
"2/upgradehelp/4:1":[5,44],
"2/path2/wait2":[2,66],
"2/upgraderange/0:0":[1,21],
"2/upgraderange/3:1":[0,28],
"2/basic/wait2":[0.5,110],
"2/upgradehelp/wait0":[3,19],
"2/upgradefront/wait0":[3,16],
"1/defend/4:0":[-1.5,74],
"1/openrange/4:0":[-17,44],
"1/openrange/wait1":[-9,29],
"3/basic":[-8,371],
"3/basic/wait2":[-4.5,122],
"3/basic/0:0":[-3,71],
"3/basic/1:0":[-5.5,257],
"3/basic/2:0":[-2.5,233],
"3/basic/3:0":[-4,190],
"3/basic/4:1":[-6,362],
"3/path1":[-5,208],
"3/path1/wait2":[-2,33],
"3/path1/0:0":[2,35],
"3/path1/1:0":[-4,144],
"3/path1/2:0":[-3,133],
"3/path1/3:0":[0,99],
"3/path1/4:1":[-4,202],
"3/upgradehelp":[12,131],
"3/upgradehelp/wait2":[6,45],
"3/upgradehelp/0:0":[2,26],
"3/upgradehelp/1:0":[6,84],
"3/upgradehelp/2:0":[5,86],
"3/upgradehelp/3:0":[6,60],
"3/upgradehelp/4:1":[12,128],
"3/barracks":[2,378],
"3/barracks/wait2":[-1,77],
"3/barracks/0:0":[-1,73],
"3/barracks/1:0":[4,272],
"3/barracks/2:0":[-0.5,237],
"3/barracks/3:0":[-2,182],
"3/barracks/4:1":[2,367],
"3/combine":[-5.5,418],
"3/combine/wait0":[-5.5,418],
"3/combine/0:0":[1.5,87],
"3/combine/1:0":[-3.5,300],
"3/combine/2:0":[-5.5,282],
"3/combine/3:1":[0,203],
"3/combine/4:1":[-2.5,404],
"3/openrange":[-16.5,139],
"3/openrange/wait0":[-4,21],
"3/openrange/0:0":[-5,17],
"3/openrange/1:0":[-10.5,99],
"3/openrange/2:0":[-12.5,91],
"3/openrange/3:1":[-6,64],
"3/openrange/4:1":[-16,137],
"3/basic/wait0":[1.5,119],
"3/basic/3:1":[-4,181],
"3/flank":[-12,377],
"3/flank/wait0":[-12,377],
"3/flank/0:0":[-6.5,65],
"3/flank/1:0":[-9,275],
"3/flank/2:0":[-10,245],
"3/flank/3:1":[-9.5,196],
"3/flank/4:1":[-13,367],
"3/combine/1:1":[-2,118],
"3/combine/2:1":[0,136],
"3/openrange/wait2":[-9.5,90],
"3/openrange/1:1":[-6,40],
"3/openrange/2:1":[-4,48],
"3/basic/1:1":[-2.5,114],
"3/basic/2:1":[-5.5,138],
"3/flank/1:1":[-3,102],
"3/flank/2:1":[-2,132],
"3/combine/3:0":[-5.5,215],
"3/barracks/wait1":[0,118],
"3/barracks/1:1":[-2,106],
"3/path1/wait1":[-2,65],
"3/path1/1:1":[-1,64],
"3/openfront":[-85.5,599],
"3/openfront/wait2":[-39,355],
"3/openfront/0:0":[-19,109],
"3/openfront/1:1":[-22.5,177],
"3/openfront/2:0":[-46.5,375],
"3/openfront/3:0":[-47,289],
"3/openfront/4:1":[-85.5,588],
"3/powers":[-13,360],
"3/powers/wait1":[-2,108],
"3/powers/0:-1":[-6.5,133],
"3/powers/1:0":[-10,263],
"3/powers/2:0":[-12.5,232],
"3/powers/3:0":[-10,174],
"3/powers/4:1":[-10,346],
"3/upgraderange":[-11.5,168],
"3/upgraderange/wait2":[1.5,91],
"3/upgraderange/0:-1":[-4,43],
"3/upgraderange/1:0":[-6.5,132],
"3/upgraderange/2:0":[-6.5,125],
"3/upgraderange/3:0":[-7.5,96],
"3/upgraderange/4:1":[-11.5,165],
"3/path2":[9,279],
"3/path2/wait1":[0.5,81],
"3/path2/0:-1":[4.5,115],
"3/path2/1:0":[7,193],
"3/path2/2:0":[10,204],
"3/path2/3:0":[4,135],
"3/path2/4:1":[10.5,274],
"3/flank/0:-1":[2,138],
"3/flank/3:0":[-2.5,181],
"3/openrange/wait1":[-3,28],
"3/openrange/0:1":[-8,65],
"3/openrange/3:0":[-10.5,75],
"3/alternate":[0,367],
"3/alternate/wait0":[0,367],
"3/alternate/0:1":[5,167],
"3/alternate/1:0":[4,261],
"3/alternate/2:1":[3,118],
"3/alternate/3:0":[-3,174],
"3/alternate/4:1":[0,355],
"3/basic/0:1":[-0.5,154],
"3/path1/wait0":[-1,110],
"3/path1/0:1":[-4,86],
"3/path1/2:1":[-2,75],
"3/basic/0:-1":[-4.5,146],
"3/path1/0:-1":[-3,87],
"3/upgradefront":[2.5,363],
"3/upgradefront/wait0":[0,52],
"3/upgradefront/0:-1":[7,149],
"3/upgradefront/1:0":[3.5,248],
"3/upgradefront/2:0":[0,263],
"3/upgradefront/3:0":[3.5,170],
"3/upgradefront/4:1":[1.5,353],
"3/path2/wait0":[8,127],
"3/openfront/0:1":[-32,255],
"3/combine/0:1":[-8,171],
"3/upgradehelp/0:1":[5,53],
"3/upgradehelp/1:1":[6,47],
"3/openfront/1:0":[-63,422],
"3/openfront/3:1":[-38.5,310],
"3/upgradehelp/wait1":[-1,39],
"3/upgradehelp/3:1":[6,71],
"3/basic/wait1":[-5,130],
"3/upgradefront/wait2":[1.5,266],
"3/defend":[-14,384],
"3/defend/wait0":[-14,384],
"3/defend/0:-1":[-6,139],
"3/defend/1:0":[-5,267],
"3/defend/2:0":[-12,258],
"3/defend/3:1":[-6.5,196],
"3/defend/4:1":[-12,373],
"3/openfront/wait1":[-26.5,140],
"3/openfront/0:-1":[-34.5,235],
"3/upgradehelp/wait0":[7,47],
"3/upgradehelp/0:-1":[5,52],
"3/barracks/wait0":[3,183],
"3/barracks/0:1":[6.5,158],
"3/barracks/2:1":[2.5,141],
"3/barracks/3:1":[4,196],
"3/alternate/3:1":[3,193],
"3/upgraderange/wait0":[-7,56],
"3/upgraderange/2:1":[-5,43],
"3/path0":[-1.5,226],
"3/path0/wait0":[-0.5,108],
"3/path0/0:-1":[-1,94],
"3/path0/1:0":[-1.5,154],
"3/path0/2:1":[-5.5,84],
"3/path0/3:0":[2,111],
"3/path0/4:1":[-0.5,218],
"3/path2/wait2":[0.5,71],
"3/path2/0:1":[3,127],
"3/path2/3:1":[5,144],
"3/path1/3:1":[-5,109],
"3/barracks/0:-1":[-3.5,147],
"3/path2/1:1":[2,86],
"3/path2/2:1":[-1,75],
"3/flank/0:1":[-7.5,174],
"3/defend/1:1":[-9,117],
"3/alternate/2:0":[-3,249],
"3/defend/2:1":[-2,126],
"3/openfront/wait0":[-20,104],
"3/openfront/2:1":[-39,224],
"3/combine/0:-1":[1,160],
"3/defend/0:1":[-3.5,170],
"3/upgradefront/0:1":[0.5,145],
"3/upgradefront/3:1":[-1,193],
"3/defend/0:0":[-4.5,75],
"3/defend/3:0":[-7.5,188],
"3/path0/wait2":[1,39],
"3/path0/0:0":[-2,52],
"3/path0/2:0":[4,142],
"3/upgradefront/wait1":[1,45],
"3/openrange/0:-1":[-3.5,57],
"3/powers/wait0":[-9,185],
"3/powers/2:1":[-0.5,128],
"3/powers/3:1":[-3,186],
"3/upgradehelp/2:1":[7,45],
"3/alternate/1:1":[-4,106],
"3/powers/0:1":[-1.5,152],
"3/powers/1:1":[-3,97],
"3/upgradefront/1:1":[-1,115],
"3/alternate/0:-1":[-2,140],
"3/basic/4:0":[-2,9],
"3/alternate/4:0":[0,12],
"3/upgraderange/0:1":[-2,86],
"3/upgraderange/3:1":[-4,72],
"3/upgraderange/4:0":[0,3],
"3/barracks/4:0":[0,11],
"3/powers/0:0":[-5,75],
"3/alternate/0:0":[-3,60],
"3/upgraderange/0:0":[-5.5,39],
"3/upgradefront/0:0":[-5,69],
"3/upgradefront/2:1":[2.5,100],
"3/upgraderange/1:1":[-5,36],
"3/powers/wait2":[-2,67],
"3/openhelp":[-2,40],
"3/openhelp/wait0":[0,10],
"3/openhelp/0:1":[0,17],
"3/openhelp/1:0":[-2,29],
"3/openhelp/2:0":[-3,33],
"3/openhelp/3:0":[-1,13],
"3/openhelp/4:1":[-2,37],
"3/path0/wait1":[-2,79],
"3/path0/3:1":[-3.5,115],
"3/path0/0:1":[1.5,80],
"2/upgradehelp/wait1":[1,19],
"2/upgradehelp/1:1":[1,14],
"2/upgradehelp/0:1":[1,24],
"2/upgradehelp/3:0":[2,31],
"2/upgraderange/wait0":[3,7],
"2/upgradehelp/2:0":[3,34],
"2/path0/4:0":[1,10],
"2/basic/4:0":[1.5,22],
"2/alternate/4:0":[0.5,23],
"2/openfront/4:0":[0.5,49],
"1/upgradefront/4:0":[1,7],
"3/openhelp/wait2":[-2,14],
"3/openhelp/0:0":[-1,6],
"3/openhelp/0:-1":[-1,17],
"3/openhelp/3:1":[-1,27],
"3/path0/1:1":[0,72],
"3/upgraderange/wait1":[-6,21],
"3/flank/4:0":[1,10],
"3/powers/4:0":[-3,14],
"3/openfront/4:0":[0,11],
"3/openhelp/1:1":[0,11],
"3/defend/4:0":[-2,11],
"3/path0/4:0":[-1,8],
"3/upgradefront/4:0":[1,10],
"3/combine/4:0":[-3,14],
"1/openhelp/wait0":[-5,13],
"1/upgradefront/wait0":[0,8],
"2/path1/wait2":[-2,23],
"2/powers/4:0":[-2,29],
"2/path1/4:0":[0,16],
"2/upgraderange/4:0":[-1,15],
"2/upgraderange/2:1":[-3,15],
"2/upgradehelp/4:0":[0,2],
"1/upgraderange/0:-1":[1,20],
"1/openhelp/4:0":[-2,18],
"3/upgradehelp/4:0":[0,3],
"3/path1/4:0":[-1,6],
"3/path2/0:0":[1.5,37],
"3/openhelp/wait1":[0,16],
"2/upgradehelp/0:0":[1,3],
"2/openrange/4:0":[0.5,9],
"3/openhelp/2:1":[1,7],
"3/path2/4:0":[-1.5,5],
"3/openrange/4:0":[-0.5,2],
"3/openhelp/4:0":[0,3]},"local":{"0/7/unit6":[0,504],
"0/7/unit6/vs0":[0,72],
"0/7/unit6/lead0":[0,504],
"0/7/unit6/rank-1":[0,504],
"0/7/unit9":[-185,504],
"0/7/unit9/vs0":[-30,72],
"0/7/unit9/lead0":[-185,504],
"0/7/unit9/rank-1":[-185,504],
"0/7/unit8":[-344,504],
"0/7/unit8/vs0":[-40,72],
"0/7/unit8/lead0":[-344,504],
"0/7/unit8/rank-1":[-344,504],
"0/7/unit7":[-230,504],
"0/7/unit7/vs0":[-26,72],
"0/7/unit7/lead0":[-230,504],
"0/7/unit7/rank-1":[-230,504],
"0/0/unit7":[-33,504],
"0/0/unit7/vs7":[0,72],
"0/0/unit7/lead0":[-33,504],
"0/0/unit7/rank-1":[-33,504],
"0/0/unit8":[36.5,504],
"0/0/unit8/vs7":[-25,72],
"0/0/unit8/lead0":[36.5,504],
"0/0/unit8/rank-1":[36.5,504],
"0/0/unit6":[-44,504],
"0/0/unit6/vs7":[-33,72],
"0/0/unit6/lead0":[-44,504],
"0/0/unit6/rank-1":[-44,504],
"0/0/unit9":[-60,504],
"0/0/unit9/vs7":[-33,72],
"0/0/unit9/lead0":[-60,504],
"0/0/unit9/rank-1":[-60,504],
"0/1/unit9":[-60,504],
"0/1/unit9/vs6":[-20,72],
"0/1/unit9/lead0":[-60,504],
"0/1/unit9/rank-1":[-60,504],
"0/1/unit6":[-158,504],
"0/1/unit6/vs6":[-7,72],
"0/1/unit6/lead0":[-158,504],
"0/1/unit6/rank-1":[-158,504],
"0/1/unit8":[-139,504],
"0/1/unit8/vs6":[0,72],
"0/1/unit8/lead0":[-139,504],
"0/1/unit8/rank-1":[-139,504],
"0/1/unit7":[-314,504],
"0/1/unit7/vs6":[-48,72],
"0/1/unit7/lead0":[-314,504],
"0/1/unit7/rank-1":[-314,504],
"0/6/unit9":[-132.5,504],
"0/6/unit9/vs1":[-17,72],
"0/6/unit9/lead0":[-132.5,504],
"0/6/unit9/rank-1":[-132.5,504],
"0/6/unit6":[-175.5,504],
"0/6/unit6/vs1":[-20,72],
"0/6/unit6/lead0":[-175.5,504],
"0/6/unit6/rank-1":[-175.5,504],
"0/6/unit7":[0,504],
"0/6/unit7/vs1":[0,72],
"0/6/unit7/lead0":[0,504],
"0/6/unit7/rank-1":[0,504],
"0/2/unit9":[-13,504],
"0/2/unit9/vs5":[0,72],
"0/2/unit9/lead0":[-13,504],
"0/2/unit9/rank-1":[-13,504],
"0/2/unit8":[-2,504],
"0/2/unit8/vs5":[9,72],
"0/2/unit8/lead0":[-2,504],
"0/2/unit8/rank-1":[-2,504],
"0/2/unit6":[0,504],
"0/2/unit6/vs5":[0,72],
"0/2/unit6/lead0":[0,504],
"0/2/unit6/rank-1":[0,504],
"0/5/unit9":[-232,504],
"0/5/unit9/vs2":[-63,72],
"0/5/unit9/lead0":[-232,504],
"0/5/unit9/rank-1":[-232,504],
"0/5/unit8":[-34,504],
"0/5/unit8/vs2":[0,72],
"0/5/unit8/lead0":[-34,504],
"0/5/unit8/rank-1":[-34,504],
"0/5/unit6":[-10,504],
"0/5/unit6/vs2":[-10,72],
"0/5/unit6/lead0":[-10,504],
"0/5/unit6/rank-1":[-10,504],
"0/3/unit7":[-205,504],
"0/3/unit7/vs4":[-35,72],
"0/3/unit7/lead0":[-205,504],
"0/3/unit7/rank-1":[-205,504],
"0/3/unit9":[-120,504],
"0/3/unit9/vs4":[-26,72],
"0/3/unit9/lead0":[-120,504],
"0/3/unit9/rank-1":[-120,504],
"0/3/unit8":[-50,504],
"0/3/unit8/vs4":[0,72],
"0/3/unit8/lead0":[-50,504],
"0/3/unit8/rank-1":[-50,504],
"0/3/unit6":[-98.5,504],
"0/3/unit6/vs4":[2.5,72],
"0/3/unit6/lead0":[-98.5,504],
"0/3/unit6/rank-1":[-98.5,504],
"0/4/unit6":[-90,504],
"0/4/unit6/vs3":[13,72],
"0/4/unit6/lead0":[-90,504],
"0/4/unit6/rank-1":[-90,504],
"0/4/unit8":[-93.5,504],
"0/4/unit8/vs3":[0,72],
"0/4/unit8/lead0":[-93.5,504],
"0/4/unit8/rank-1":[-93.5,504],
"0/4/unit7":[55.5,504],
"0/4/unit7/vs3":[49,72],
"0/4/unit7/lead0":[55.5,504],
"0/4/unit7/rank-1":[55.5,504],
"0/7/unit9/vs1":[-14,72],
"0/7/unit8/vs1":[-14,72],
"0/7/unit7/vs1":[-14,72],
"0/7/unit6/vs1":[0,72],
"0/1/unit6/vs7":[-60,72],
"0/1/unit8/vs7":[-61,72],
"0/1/unit9/vs7":[0,72],
"0/1/unit7/vs7":[-61,72],
"0/2/unit6/vs0":[0,72],
"0/2/unit8/vs0":[-3,72],
"0/2/unit9/vs0":[-3,72],
"0/0/unit6/vs2":[-5,72],
"0/0/unit8/vs2":[-8,72],
"0/0/unit9/vs2":[-2,72],
"0/0/unit7/vs2":[0,72],
"0/3/unit9/vs6":[-21,72],
"0/3/unit7/vs6":[-31,72],
"0/3/unit8/vs6":[0,72],
"0/3/unit6/vs6":[-19,72],
"0/6/unit7/vs3":[0,72],
"0/6/unit6/vs3":[-37,72],
"0/6/unit9/vs3":[-30,72],
"0/4/unit6/vs5":[-50,72],
"0/4/unit8/vs5":[-50,72],
"0/4/unit7/vs5":[0,72],
"0/5/unit6/vs4":[0,72],
"0/5/unit8/vs4":[-9,72],
"0/5/unit9/vs4":[-19,72],
"0/7/unit8/vs2":[-69,72],
"0/7/unit7/vs2":[-30,72],
"0/7/unit9/vs2":[-10,72],
"0/7/unit6/vs2":[0,72],
"0/2/unit9/vs7":[-2,72],
"0/2/unit6/vs7":[0,72],
"0/2/unit8/vs7":[13,72],
"0/3/unit8/vs1":[-17,72],
"0/3/unit6/vs1":[0,72],
"0/3/unit9/vs1":[-6,72],
"0/3/unit7/vs1":[-20,72],
"0/1/unit8/vs3":[9,72],
"0/1/unit9/vs3":[-14,72],
"0/1/unit7/vs3":[-39.5,72],
"0/1/unit6/vs3":[0,72],
"0/4/unit7/vs0":[13,72],
"0/4/unit6/vs0":[-9,72],
"0/4/unit8/vs0":[0,72],
"0/0/unit9/vs4":[6,72],
"0/0/unit7/vs4":[-41,72],
"0/0/unit6/vs4":[0,72],
"0/0/unit8/vs4":[-19,72],
"0/5/unit6/vs6":[0,72],
"0/5/unit9/vs6":[-63,72],
"0/5/unit8/vs6":[-1,72],
"0/6/unit9/vs5":[-6,72],
"0/6/unit7/vs5":[0,72],
"0/6/unit6/vs5":[-10,72],
"0/7/unit8/vs3":[-69,72],
"0/7/unit7/vs3":[-49,72],
"0/7/unit6/vs3":[0,72],
"0/7/unit9/vs3":[-46,72],
"0/3/unit6/vs7":[0,72],
"0/3/unit8/vs7":[0,72],
"0/3/unit9/vs7":[7,72],
"0/3/unit7/vs7":[0,72],
"0/4/unit8/vs2":[-13,72],
"0/4/unit7/vs2":[0,72],
"0/4/unit6/vs2":[-13,72],
"0/2/unit9/vs4":[-4,72],
"0/2/unit6/vs4":[0,72],
"0/2/unit8/vs4":[-52,72],
"0/5/unit9/vs1":[-6,72],
"0/5/unit8/vs1":[-5,72],
"0/5/unit6/vs1":[0,72],
"0/1/unit8/vs5":[-53,72],
"0/1/unit9/vs5":[0,72],
"0/1/unit6/vs5":[-61,72],
"0/1/unit7/vs5":[-67,72],
"0/6/unit7/vs0":[0,72],
"0/6/unit9/vs0":[-5,72],
"0/6/unit6/vs0":[-5,72],
"0/0/unit8/vs6":[-7,72],
"0/0/unit7/vs6":[0,72],
"0/0/unit6/vs6":[-11,72],
"0/0/unit9/vs6":[-42,72],
"0/7/unit8/vs4":[-42,72],
"0/7/unit9/vs4":[-30,72],
"0/7/unit6/vs4":[0,72],
"0/7/unit7/vs4":[-5,72],
"0/4/unit7/vs7":[0,72],
"0/4/unit6/vs7":[-27,72],
"0/4/unit8/vs7":[-25,72],
"0/5/unit8/vs3":[4,72],
"0/5/unit6/vs3":[0,72],
"0/5/unit9/vs3":[-58,72],
"0/3/unit7/vs5":[-17,72],
"0/3/unit8/vs5":[0,72],
"0/3/unit6/vs5":[-17,72],
"0/3/unit9/vs5":[0,72],
"0/6/unit7/vs2":[0,72],
"0/6/unit9/vs2":[-17,72],
"0/6/unit6/vs2":[-65,72],
"0/2/unit9/vs6":[-7,72],
"0/2/unit8/vs6":[6,72],
"0/2/unit6/vs6":[0,72],
"0/0/unit7/vs1":[0,72],
"0/0/unit6/vs1":[6,72],
"0/0/unit9/vs1":[4,72],
"0/0/unit8/vs1":[44,72],
"0/1/unit9/vs0":[0,72],
"0/1/unit8/vs0":[-25,72],
"0/1/unit7/vs0":[-29.5,72],
"0/1/unit6/vs0":[0,72],
"0/7/unit7/vs5":[-65,72],
"0/7/unit6/vs5":[0,72],
"0/7/unit8/vs5":[-72,72],
"0/7/unit9/vs5":[-14,72],
"0/5/unit8/vs7":[0,72],
"0/5/unit9/vs7":[0,72],
"0/5/unit6/vs7":[0,72],
"0/6/unit7/vs4":[0,72],
"0/6/unit6/vs4":[-13.5,72],
"0/6/unit9/vs4":[-33.5,72],
"0/4/unit6/vs6":[0,72],
"0/4/unit7/vs6":[-6.5,72],
"0/4/unit8/vs6":[-1.5,72],
"0/0/unit8/vs3":[36.5,72],
"0/0/unit9/vs3":[15,72],
"0/0/unit7/vs3":[0,72],
"0/0/unit6/vs3":[15,72],
"0/3/unit6/vs0":[0,72],
"0/3/unit9/vs0":[-7,72],
"0/3/unit7/vs0":[-35,72],
"0/3/unit8/vs0":[-33,72],
"0/1/unit6/vs2":[-30,72],
"0/1/unit7/vs2":[-40,72],
"0/1/unit8/vs2":[-2,72],
"0/1/unit9/vs2":[0,72],
"0/2/unit6/vs1":[0,72],
"0/2/unit8/vs1":[-1,72],
"0/2/unit9/vs1":[-1,72],
"0/7/unit9/vs6":[-41,72],
"0/7/unit6/vs6":[0,72],
"0/7/unit7/vs6":[-41,72],
"0/7/unit8/vs6":[-38,72],
"0/6/unit7/vs7":[0,72],
"0/6/unit6/vs7":[-25,72],
"0/6/unit9/vs7":[-24,72],
"0/0/unit8/vs5":[15,72],
"0/0/unit6/vs5":[-16,72],
"0/0/unit7/vs5":[8,72],
"0/0/unit9/vs5":[-8,72],
"0/5/unit8/vs0":[-23,72],
"0/5/unit9/vs0":[-23,72],
"0/5/unit6/vs0":[0,72],
"0/1/unit9/vs4":[-26,72],
"0/1/unit8/vs4":[-7,72],
"0/1/unit7/vs4":[-29,72],
"0/1/unit6/vs4":[0,72],
"0/4/unit7/vs1":[0,72],
"0/4/unit8/vs1":[-4,72],
"0/4/unit6/vs1":[-4,72],
"0/2/unit8/vs3":[26,72],
"0/2/unit9/vs3":[4,72],
"0/2/unit6/vs3":[0,72],
"0/3/unit7/vs2":[-67,72],
"0/3/unit9/vs2":[-67,72],
"0/3/unit6/vs2":[-65,72],
"0/3/unit8/vs2":[0,72],
"1/7/flank":[-1,164],
"1/7/flank/vs1":[-2,22],
"1/7/flank/lead0":[-2,142],
"1/7/flank/rank-1":[-1,164],
"1/7/path2":[3,138],
"1/7/path2/vs1":[2,22],
"1/7/path2/lead0":[4,114],
"1/7/path2/rank-1":[3,138],
"1/7/path1":[-8,128],
"1/7/path1/vs1":[0,26],
"1/7/path1/lead0":[-6,99],
"1/7/path1/rank-1":[-8,128],
"1/7/barracks":[-2,152],
"1/7/barracks/vs1":[-1,20],
"1/7/barracks/lead0":[0,128],
"1/7/barracks/rank-1":[-2,152],
"1/1/unit9":[-4,134],
"1/1/unit9/vs7":[0,23],
"1/1/unit9/lead0":[0,106],
"1/1/unit9/rank1":[0,39],
"1/1/combine":[9,171],
"1/1/combine/vs7":[1,19],
"1/1/combine/lead0":[4,139],
"1/1/combine/rank-1":[9,171],
"1/1/flank":[-2,158],
"1/1/flank/vs7":[0,23],
"1/1/flank/lead0":[0,119],
"1/1/flank/rank-1":[-2,158],
"1/1/alternate":[-2,175],
"1/1/alternate/vs7":[-1,32],
"1/1/alternate/lead0":[1,142],
"1/1/alternate/rank-1":[-2,175],
"1/2/powers":[2.5,147],
"1/2/powers/vs0":[0,32],
"1/2/powers/lead0":[5.5,109],
"1/2/powers/rank-1":[2.5,147],
"1/2/flank":[1,166],
"1/2/flank/vs0":[0,26],
"1/2/flank/lead0":[1,124],
"1/2/flank/rank-1":[1,166],
"1/2/unit6":[-2,152],
"1/2/unit6/vs0":[0,26],
"1/2/unit6/lead0":[-2,106],
"1/2/unit6/rank1":[-2,126],
"1/2/alternate":[3,167],
"1/2/alternate/vs0":[1,28],
"1/2/alternate/lead0":[2,125],
"1/2/alternate/rank-1":[3,167],
"1/0/unit6":[-29,151],
"1/0/unit6/vs2":[-5,19],
"1/0/unit6/lead0":[-24,114],
"1/0/unit6/rank-1":[-29,139],
"1/0/powers":[-3.5,182],
"1/0/powers/vs2":[-2,24],
"1/0/powers/lead0":[-3.5,134],
"1/0/powers/rank-1":[-3.5,182],
"1/0/unit9":[-43.5,153],
"1/0/unit9/vs2":[-2,30],
"1/0/unit9/lead0":[-31,99],
"1/0/unit9/rank-1":[-43.5,153],
"1/0/barracks":[15,153],
"1/0/barracks/vs2":[3,25],
"1/0/barracks/lead0":[11,114],
"1/0/barracks/rank-1":[15,153],
"1/0/alternate":[-5.5,158],
"1/0/alternate/vs2":[2,27],
"1/0/alternate/lead0":[-4,118],
"1/0/alternate/rank-1":[-5.5,158],
"1/0/unit8":[-15,150],
"1/0/unit8/vs2":[-1,16],
"1/0/unit8/lead0":[-16,108],
"1/0/unit8/rank-1":[-10,108],
"1/0/basic":[-7,171],
"1/0/basic/vs2":[0,30],
"1/0/basic/lead0":[-11.5,121],
"1/0/basic/rank1":[-7,171],
"1/2/unit6/rank0":[0,26],
"1/3/unit6":[-46,154],
"1/3/unit6/vs6":[-12,26],
"1/3/unit6/lead-1":[-20,46],
"1/3/unit6/rank-1":[-46,111],
"1/3/path0":[2,142],
"1/3/path0/vs6":[2,24],
"1/3/path0/lead-1":[1,58],
"1/3/path0/rank-1":[2,142],
"1/3/defend":[-7.5,134],
"1/3/defend/vs6":[-1,22],
"1/3/defend/lead-1":[-3,41],
"1/3/defend/rank-1":[-7.5,134],
"1/3/combine":[0.5,153],
"1/3/combine/vs6":[-2,21],
"1/3/combine/lead-1":[1.5,50],
"1/3/combine/rank-1":[0.5,153],
"1/6/flank":[-4.5,152],
"1/6/flank/vs3":[-3,26],
"1/6/flank/lead1":[-4,79],
"1/6/flank/rank-1":[-4.5,152],
"1/6/unit9":[-35,153],
"1/6/unit9/vs3":[-8,20],
"1/6/unit9/lead1":[-27,92],
"1/6/unit9/rank-1":[-35,153],
"1/6/alternate":[11,166],
"1/6/alternate/vs3":[3,22],
"1/6/alternate/lead1":[9,98],
"1/6/alternate/rank-1":[11,166],
"1/6/unit8":[-8.5,157],
"1/6/unit8/vs3":[-3,16],
"1/6/unit8/lead1":[-8,85],
"1/6/unit8/rank-1":[-8.5,157],
"1/4/basic":[-16,125],
"1/4/basic/vs5":[0,14],
"1/4/basic/lead0":[-12,81],
"1/4/basic/rank1":[-15,119],
"1/4/unit6":[-33.5,157],
"1/4/unit6/vs5":[-15,24],
"1/4/unit6/lead0":[-32,110],
"1/4/unit6/rank-1":[-37.5,134],
"1/4/unit9":[-35,150],
"1/4/unit9/vs5":[-11,23],
"1/4/unit9/lead0":[-26.5,96],
"1/4/unit9/rank-1":[-35,150],
"1/4/powers":[-14.5,167],
"1/4/powers/vs5":[-5,25],
"1/4/powers/lead0":[-11.5,119],
"1/4/powers/rank-1":[-14.5,167],
"1/5/powers":[-11,165],
"1/5/powers/vs4":[-4,33],
"1/5/powers/lead0":[-9,146],
"1/5/powers/rank-1":[-11,165],
"1/5/unit7":[2,155],
"1/5/unit7/vs4":[0,26],
"1/5/unit7/lead0":[1,136],
"1/5/unit7/rank-1":[2,155],
"1/5/basic":[-4,143],
"1/5/basic/vs4":[-1,28],
"1/5/basic/lead0":[-1,126],
"1/5/basic/rank1":[-4,143],
"1/5/defend":[-9,149],
"1/5/defend/vs4":[0,19],
"1/5/defend/lead0":[-6,122],
"1/5/defend/rank-1":[-9,149],
"1/4/flank":[-11,125],
"1/4/flank/vs5":[-1,19],
"1/4/flank/lead0":[-8.5,87],
"1/4/flank/rank-1":[-11,125],
"1/7/basic":[-5,120],
"1/7/basic/vs2":[0,24],
"1/7/basic/lead0":[-4,97],
"1/7/basic/rank1":[-5,120],
"1/7/path2/vs2":[0,24],
"1/7/unit8":[-78,140],
"1/7/unit8/vs2":[-16,18],
"1/7/unit8/lead0":[-70,118],
"1/7/unit8/rank-1":[-78,140],
"1/7/unit9":[-57,170],
"1/7/unit9/vs2":[-6,24],
"1/7/unit9/lead0":[-46,138],
"1/7/unit9/rank-1":[-57,170],
"1/2/alternate/vs7":[0,32],
"1/2/barracks":[3,149],
"1/2/barracks/vs7":[0,23],
"1/2/barracks/lead0":[1,108],
"1/2/barracks/rank-1":[3,149],
"1/2/defend":[-2.5,157],
"1/2/defend/vs7":[0,19],
"1/2/defend/lead0":[-0.5,116],
"1/2/defend/rank-1":[-2.5,157],
"1/2/powers/vs7":[1,22],
"1/3/powers":[-9.5,132],
"1/3/powers/vs1":[-2.5,15],
"1/3/powers/lead1":[-3,8],
"1/3/powers/rank-1":[-9.5,132],
"1/3/path1":[-4,135],
"1/3/path1/vs1":[2,25],
"1/3/path1/lead1":[0,9],
"1/3/path1/rank-1":[-4,135],
"1/3/defend/vs1":[-1.5,15],
"1/3/defend/lead1":[-2,5],
"1/3/unit9":[-67.5,156],
"1/3/unit9/vs1":[-4.5,21],
"1/3/unit9/lead1":[-4,8],
"1/3/unit9/rank-1":[-67.5,156],
"1/1/path2":[-2,116],
"1/1/path2/vs3":[3,21],
"1/1/path2/lead-1":[-4,18],
"1/1/path2/rank-1":[-2,116],
"1/1/powers":[-2,151],
"1/1/powers/vs3":[0,26],
"1/1/powers/lead-1":[-4,28],
"1/1/powers/rank-1":[-2,151],
"1/1/path1":[-5,80],
"1/1/path1/vs3":[-6,18],
"1/1/path1/lead-1":[0,10],
"1/1/path1/rank-1":[-5,80],
"1/1/unit8":[-30,141],
"1/1/unit8/vs3":[1,24],
"1/1/unit8/lead-1":[-3,27],
"1/1/unit8/rank-1":[-30,118],
"1/1/path2/lead0":[2,95],
"1/1/powers/lead0":[2,116],
"1/1/path1/lead0":[-5,69],
"1/1/unit8/lead0":[-27,110],
"1/3/powers/lead0":[-5.5,91],
"1/3/path1/lead0":[2,87],
"1/3/defend/lead0":[-2.5,88],
"1/3/unit9/lead0":[-41.5,101],
"1/4/combine":[-14.5,154],
"1/4/combine/vs0":[-2,19],
"1/4/combine/lead-1":[1.5,37],
"1/4/combine/rank-1":[-14.5,154],
"1/4/unit9/vs0":[-3,23],
"1/4/unit9/lead-1":[-5.5,43],
"1/4/powers/vs0":[-1,26],
"1/4/powers/lead-1":[-2,42],
"1/4/defend":[-13,154],
"1/4/defend/vs0":[-1.5,20],
"1/4/defend/lead-1":[-4,44],
"1/4/defend/rank-1":[-13,154],
"1/0/unit9/vs4":[4,17],
"1/0/unit9/lead1":[-6.5,45],
"1/0/basic/vs4":[0.5,20],
"1/0/basic/lead1":[4.5,46],
"1/0/path2":[10.5,144],
"1/0/path2/vs4":[3,9],
"1/0/path2/lead1":[2,34],
"1/0/path2/rank-1":[10.5,144],
"1/0/unit8/vs4":[1,23],
"1/0/unit8/lead1":[0,40],
"1/0/path1":[-3.5,75],
"1/0/path1/vs4":[0.5,22],
"1/0/path1/lead1":[1.5,27],
"1/0/path1/rank-1":[-3.5,75],
"1/5/basic/vs6":[-3,18],
"1/5/defend/vs6":[-3,24],
"1/5/unit6":[-15,140],
"1/5/unit6/vs6":[-3,10],
"1/5/unit6/lead0":[-12,120],
"1/5/unit6/rank1":[-5,94],
"1/5/path2":[2,100],
"1/5/path2/vs6":[0,13],
"1/5/path2/lead0":[2,87],
"1/5/path2/rank-1":[2,100],
"1/6/path2":[0,109],
"1/6/path2/vs5":[0,14],
"1/6/path2/lead0":[-2.5,48],
"1/6/path2/rank-1":[0,109],
"1/6/flank/vs5":[-3,32],
"1/6/flank/lead0":[-0.5,69],
"1/6/defend":[14.5,137],
"1/6/defend/vs5":[0,12],
"1/6/defend/lead0":[3.5,47],
"1/6/defend/rank-1":[14.5,137],
"1/6/unit9/vs5":[-2,13],
"1/6/unit9/lead0":[-9,53],
"1/6/unit8/vs5":[0,24],
"1/6/unit8/lead0":[-0.5,69],
"1/6/combine":[0,124],
"1/6/combine/vs5":[1,24],
"1/6/combine/lead0":[-3,56],
"1/6/combine/rank-1":[0,124],
"1/6/alternate/vs5":[0,21],
"1/6/alternate/lead0":[2,59],
"1/6/basic":[-10,142],
"1/6/basic/vs5":[-3,16],
"1/6/basic/lead0":[-7,58],
"1/6/basic/rank1":[-10,142],
"1/7/path1/vs3":[0,20],
"1/7/defend":[-1,166],
"1/7/defend/vs3":[0,22],
"1/7/defend/lead0":[-3,141],
"1/7/defend/rank-1":[-1,166],
"1/7/powers":[-2,136],
"1/7/powers/vs3":[0,22],
"1/7/powers/lead0":[-3,109],
"1/7/powers/rank-1":[-2,136],
"1/7/unit8/vs3":[-8,18],
"1/3/path1/vs7":[-1,21],
"1/3/unit6/vs7":[0,29],
"1/3/unit6/lead0":[-26,95],
"1/3/unit7":[-67.5,143],
"1/3/unit7/vs7":[0,17],
"1/3/unit7/lead0":[-34.5,84],
"1/3/unit7/rank-1":[-67.5,143],
"1/3/defend/vs7":[-1,27],
"1/3/path1/lead-1":[-6,39],
"1/3/unit7/lead-1":[-32,55],
"1/7/path1/lead1":[1,9],
"1/7/defend/lead1":[2,6],
"1/7/powers/lead1":[0,9],
"1/7/unit8/lead1":[-1,8],
"1/4/path2":[1.5,111],
"1/4/path2/vs2":[1,21],
"1/4/path2/lead0":[4,75],
"1/4/path2/rank-1":[1.5,111],
"1/4/powers/vs2":[-3,24],
"1/4/flank/vs2":[-1,14],
"1/4/path1":[-6.5,100],
"1/4/path1/vs2":[-1,14],
"1/4/path1/lead0":[-5.5,70],
"1/4/path1/rank-1":[-6.5,100],
"1/2/flank/vs4":[1,21],
"1/2/unit9":[-9,145],
"1/2/unit9/vs4":[-5,20],
"1/2/unit9/lead0":[-8,112],
"1/2/unit9/rank-1":[-9,145],
"1/2/combine":[-5,168],
"1/2/combine/vs4":[-5,29],
"1/2/combine/lead0":[-4,130],
"1/2/combine/rank-1":[-5,168],
"1/2/powers/vs4":[1.5,26],
"1/5/flank":[-7,162],
"1/5/flank/vs1":[-2,19],
"1/5/flank/lead0":[-9,142],
"1/5/flank/rank-1":[-7,162],
"1/5/unit8":[-15,132],
"1/5/unit8/vs1":[0,19],
"1/5/unit8/lead0":[-6,109],
"1/5/unit8/rank-1":[-15,112],
"1/5/powers/vs1":[-2,30],
"1/5/path1":[-5,123],
"1/5/path1/vs1":[0,11],
"1/5/path1/lead0":[-4,105],
"1/5/path1/rank-1":[-5,123],
"1/1/path1/vs5":[-1,18],
"1/1/barracks":[-2.5,176],
"1/1/barracks/vs5":[-1,34],
"1/1/barracks/lead0":[-1.5,141],
"1/1/barracks/rank-1":[-2.5,176],
"1/1/unit7":[-75,162],
"1/1/unit7/vs5":[-4,19],
"1/1/unit7/lead0":[-55,123],
"1/1/unit7/rank-1":[-75,162],
"1/1/basic":[-9,130],
"1/1/basic/vs5":[0,23],
"1/1/basic/lead0":[-6,107],
"1/1/basic/rank1":[-9,130],
"1/6/path2/vs0":[-1,25],
"1/6/path1":[-10.5,142],
"1/6/path1/vs0":[-1,18],
"1/6/path1/lead0":[-5.5,55],
"1/6/path1/rank-1":[-10.5,142],
"1/6/unit6":[-31,147],
"1/6/unit6/vs0":[-2,17],
"1/6/unit6/lead0":[-10.5,57],
"1/6/unit6/rank-1":[-31,147],
"1/6/basic/vs0":[-1,17],
"1/0/combine":[7,149],
"1/0/combine/vs6":[1,25],
"1/0/combine/lead0":[4,99],
"1/0/combine/rank-1":[7,149],
"1/0/unit7":[-36,149],
"1/0/unit7/vs6":[0,28],
"1/0/unit7/lead0":[-27.5,103],
"1/0/unit7/rank0":[0,29],
"1/0/path2/vs6":[-5,32],
"1/0/path2/lead0":[6.5,104],
"1/0/basic/vs6":[-2,23],
"1/0/barracks/vs6":[-1,19],
"1/0/unit7/rank1":[1,40],
"1/0/unit8/vs6":[-4,20],
"1/7/path0":[-9,128],
"1/7/path0/vs4":[3,18],
"1/7/path0/lead1":[0,5],
"1/7/path0/rank-1":[-9,128],
"1/7/flank/vs4":[-1,32],
"1/7/flank/lead1":[1,9],
"1/7/unit9/vs4":[-9,28],
"1/7/unit9/lead1":[-1,12],
"1/7/path2/vs4":[5,10],
"1/7/path2/lead1":[1,10],
"1/4/combine/vs7":[-3,21],
"1/4/barracks":[-18.5,160],
"1/4/barracks/vs7":[-7,28],
"1/4/barracks/lead-1":[-0.5,33],
"1/4/barracks/rank-1":[-18.5,160],
"1/4/flank/vs7":[-2,24],
"1/4/flank/lead-1":[-2.5,31],
"1/4/path0":[-9,148],
"1/4/path0/vs7":[2,26],
"1/4/path0/lead-1":[-1,41],
"1/4/path0/rank-1":[-9,148],
"1/4/combine/lead0":[-14,108],
"1/4/barracks/lead0":[-15,116],
"1/4/path0/lead0":[-7,97],
"1/7/path0/lead0":[-6,104],
"1/5/unit6/vs3":[-3,25],
"1/5/defend/vs3":[-1,24],
"1/5/barracks":[-3,153],
"1/5/barracks/vs3":[5,15],
"1/5/barracks/lead0":[-3,126],
"1/5/barracks/rank-1":[-3,153],
"1/5/unit8/vs3":[1,19],
"1/3/unit6/vs5":[-6,18],
"1/3/flank":[4,134],
"1/3/flank/vs5":[3,16],
"1/3/flank/lead0":[4,91],
"1/3/flank/rank-1":[4,134],
"1/3/unit8":[-21,161],
"1/3/unit8/vs5":[0,22],
"1/3/unit8/lead0":[-14.5,105],
"1/3/unit8/rank0":[-2,100],
"1/3/path2":[9,154],
"1/3/path2/vs5":[2,34],
"1/3/path2/lead0":[9,92],
"1/3/path2/rank-1":[9,154],
"1/6/path2/vs2":[-2,10],
"1/6/path2/lead1":[2.5,60],
"1/6/path1/vs2":[-1,28],
"1/6/path1/lead1":[-5,86],
"1/6/unit9/vs2":[-14,23],
"1/6/flank/vs2":[-1,16],
"1/2/path2":[4.5,125],
"1/2/path2/vs6":[2,26],
"1/2/path2/lead-1":[2,26],
"1/2/path2/rank-1":[4.5,125],
"1/2/barracks/vs6":[1,27],
"1/2/barracks/lead-1":[1,27],
"1/2/unit7":[0,139],
"1/2/unit7/vs6":[1,19],
"1/2/unit7/lead-1":[0,25],
"1/2/unit7/rank-1":[0,139],
"1/2/unit6/vs6":[0,23],
"1/2/unit6/lead-1":[0,30],
"1/2/path2/lead0":[2.5,91],
"1/2/unit7/lead0":[0,105],
"1/0/unit6/vs1":[-5,27],
"1/0/path2/vs1":[3,21],
"1/0/powers/vs1":[3,30],
"1/0/unit7/vs1":[-5,21],
"1/1/flank/vs0":[2,28],
"1/1/barracks/vs0":[1,26],
"1/1/unit7/vs0":[-2,13],
"1/1/basic/vs0":[0,17],
"1/1/path0":[2,110],
"1/1/path0/vs0":[3,21],
"1/1/path0/lead0":[2,83],
"1/1/path0/rank-1":[2,110],
"1/1/powers/vs0":[3,24],
"1/1/alternate/vs0":[0,19],
"1/0/unit8/vs1":[-2,18],
"1/0/defend":[-3,140],
"1/0/defend/vs1":[1,25],
"1/0/defend/lead0":[2,102],
"1/0/defend/rank-1":[-3,140],
"1/7/path0/vs5":[0,24],
"1/7/path1/vs5":[0,18],
"1/7/path2/vs5":[0,22],
"1/7/barracks/vs5":[0,20],
"1/7/barracks/lead1":[0,7],
"1/5/path1/vs7":[0,17],
"1/5/path1/lead-1":[-2,16],
"1/5/defend/vs7":[1,21],
"1/5/defend/lead-1":[-4,24],
"1/5/alternate":[-4,154],
"1/5/alternate/vs7":[0,25],
"1/5/alternate/lead-1":[-2,17],
"1/5/alternate/rank-1":[-4,154],
"1/5/powers/vs7":[0,17],
"1/5/powers/lead-1":[-3,17],
"1/5/alternate/lead0":[-1,134],
"1/6/powers":[-12,141],
"1/6/powers/vs4":[-2,13],
"1/6/powers/lead1":[-7,76],
"1/6/powers/rank-1":[-12,141],
"1/6/defend/vs4":[-3.5,26],
"1/6/defend/lead1":[11,90],
"1/6/path0":[3.5,138],
"1/6/path0/vs4":[2.5,17],
"1/6/path0/lead1":[0,70],
"1/6/path0/rank-1":[3.5,138],
"1/6/barracks":[7,158],
"1/6/barracks/vs4":[1,20],
"1/6/barracks/lead1":[6,88],
"1/6/barracks/rank-1":[7,158],
"1/4/alternate":[7.5,147],
"1/4/alternate/vs6":[2,25],
"1/4/alternate/lead-1":[3,42],
"1/4/alternate/rank-1":[7.5,147],
"1/4/unit9/vs6":[-7.5,21],
"1/4/defend/vs6":[-6.5,25],
"1/4/path2/vs6":[-3,19],
"1/4/path2/lead-1":[-2,26],
"1/4/powers/vs6":[-1,18],
"1/4/barracks/vs6":[-3.5,14],
"1/4/unit8":[-27,160],
"1/4/unit8/vs6":[-7,19],
"1/4/unit8/lead-1":[-7,32],
"1/4/unit8/rank-1":[-27,151],
"1/0/unit6/vs3":[4,24],
"1/0/barracks/vs3":[5,24],
"1/0/unit7/vs3":[-12.5,29],
"1/0/path0":[0,87],
"1/0/path0/vs3":[1,7],
"1/0/path0/lead0":[0,66],
"1/0/path0/rank-1":[0,87],
"1/3/path1/vs0":[1,18],
"1/3/unit9/vs0":[-20,35],
"1/3/flank/vs0":[0,17],
"1/3/alternate":[12.5,146],
"1/3/alternate/vs0":[2,22],
"1/3/alternate/lead0":[12.5,101],
"1/3/alternate/rank-1":[12.5,146],
"1/3/unit9/lead-1":[-22,47],
"1/3/flank/lead-1":[1,39],
"1/3/alternate/lead-1":[0,35],
"1/0/unit6/lead1":[-4,34],
"1/0/unit9/vs3":[-5.5,21],
"1/0/unit7/lead1":[-8.5,39],
"1/0/barracks/lead1":[5,38],
"1/1/basic/vs2":[0,23],
"1/1/alternate/vs2":[0,25],
"1/1/unit7/vs2":[-2,22],
"1/1/path2/vs2":[0,32],
"1/2/unit7/vs1":[0,25],
"1/2/basic":[-11,131],
"1/2/basic/vs1":[-2,12],
"1/2/basic/lead0":[-11,104],
"1/2/basic/rank1":[-11,131],
"1/2/path1":[-5,119],
"1/2/path1/vs1":[-1,20],
"1/2/path1/lead0":[-2,87],
"1/2/path1/rank-1":[-5,119],
"1/2/barracks/vs1":[0,26],
"1/1/unit9/vs2":[0,17],
"1/1/unit9/rank0":[0,10],
"1/7/unit6":[0,150],
"1/7/unit6/vs6":[0,22],
"1/7/unit6/lead-1":[0,15],
"1/7/unit6/rank1":[0,146],
"1/7/unit9/vs6":[-15,24],
"1/7/unit9/lead-1":[-10,20],
"1/7/path1/vs6":[-3,20],
"1/7/path1/lead-1":[-3,20],
"1/7/basic/vs6":[-2,20],
"1/7/basic/lead-1":[-1,18],
"1/6/combine/vs7":[1,17],
"1/6/combine/lead1":[3,64],
"1/6/unit7":[1,150],
"1/6/unit7/vs7":[0,18],
"1/6/unit7/lead1":[1,89],
"1/6/unit7/rank1":[0,132],
"1/6/path1/vs7":[-1,19],
"1/6/defend/vs7":[3,25],
"1/6/unit7/lead0":[0,56],
"1/7/unit6/lead0":[0,131],
"1/0/alternate/vs5":[0,26],
"1/0/unit9/vs5":[-11,23],
"1/0/powers/vs5":[-3,21],
"1/0/path2/vs5":[1,17],
"1/5/unit9":[-58,148],
"1/5/unit9/vs0":[-11,23],
"1/5/unit9/lead0":[-44,125],
"1/5/unit9/rank-1":[-58,148],
"1/5/path1/vs0":[-3,24],
"1/5/unit7/vs0":[-6,21],
"1/5/flank/vs0":[-1,23],
"1/0/defend/vs5":[-3,26],
"1/0/combine/vs5":[2,15],
"1/1/unit7/vs4":[-14,25],
"1/1/unit8/vs4":[1,16],
"1/1/path0/vs4":[0,26],
"1/1/combine/vs4":[1,26],
"1/4/path1/vs1":[0,25],
"1/4/combine/vs1":[0,19],
"1/4/defend/vs1":[-2,30],
"1/4/defend/lead0":[-7,100],
"1/4/path2/vs1":[2,27],
"1/2/unit8":[-4,124],
"1/2/unit8/vs-1":[0,1],
"1/2/unit8/lead1":[-2,10],
"1/2/unit8/rank-1":[-4,124],
"1/2/alternate/vs-1":[1,2],
"1/2/alternate/lead1":[0,13],
"1/2/flank/vs-1":[0,1],
"1/2/flank/lead1":[0,12],
"1/2/unit6/vs-1":[0,1],
"1/2/unit6/lead1":[0,16],
"1/3/barracks":[-13,135],
"1/3/barracks/vs2":[1,14],
"1/3/barracks/lead-1":[0,38],
"1/3/barracks/rank-1":[-13,135],
"1/3/path0/vs2":[2,24],
"1/3/path2/vs2":[2,28],
"1/3/path2/lead-1":[-2,53],
"1/3/combine/vs2":[1,22],
"1/2/unit8/vs3":[-1,17],
"1/2/alternate/vs3":[-2,27],
"1/2/flank/vs3":[2,17],
"1/2/unit6/vs3":[0,28],
"1/7/unit9/vs0":[-8,26],
"1/7/path2/vs0":[-3,16],
"1/7/path2/lead-1":[-2,14],
"1/7/combine":[-3,154],
"1/7/combine/vs0":[1,24],
"1/7/combine/lead-1":[2,9],
"1/7/combine/rank-1":[-3,154],
"1/7/unit6/vs0":[0,22],
"1/0/unit6/vs7":[-11,29],
"1/0/powers/vs7":[-3,26],
"1/0/powers/lead1":[0,47],
"1/0/path1/vs7":[-1,12],
"1/0/alternate/vs7":[-4,24],
"1/0/alternate/lead1":[-0.5,37],
"1/0/path1/lead0":[-5,47],
"1/7/combine/lead0":[-5,132],
"1/1/defend":[-16,169],
"1/1/defend/vs6":[-3,30],
"1/1/defend/lead-1":[-3,34],
"1/1/defend/rank-1":[-16,169],
"1/1/barracks/vs6":[0,24],
"1/1/barracks/lead-1":[-1,24],
"1/1/unit9/vs6":[-3,25],
"1/1/unit9/lead-1":[-3,25],
"1/1/unit9/rank-1":[-4,85],
"1/1/combine/vs6":[1,21],
"1/1/combine/lead-1":[5,25],
"1/6/defend/vs1":[1,14],
"1/6/path0/vs1":[-1,19],
"1/6/path1/vs1":[-3,16],
"1/6/flank/vs1":[0,23],
"1/6/barracks/vs1":[1,28],
"1/6/barracks/lead0":[1,64],
"1/6/unit7/vs1":[1,18],
"1/6/unit8/vs1":[-2,18],
"1/1/defend/lead0":[-12,124],
"1/2/path2/vs5":[1,23],
"1/2/combine/vs5":[0,30],
"1/2/alternate/vs5":[0,15],
"1/2/flank/vs5":[0,30],
"1/5/barracks/vs2":[0,26],
"1/5/path1/vs2":[0,24],
"1/5/unit9/vs2":[-11,30],
"1/5/powers/vs2":[0,24],
"1/3/combine/vs4":[-2,28],
"1/3/powers/vs4":[-4,28],
"1/3/powers/lead-1":[-1,33],
"1/3/path0/vs4":[-2,32],
"1/3/path1/vs4":[-1,18],
"1/4/basic/vs3":[-1,15],
"1/4/basic/lead1":[-1,8],
"1/4/path2/vs3":[1,19],
"1/4/path2/lead1":[-0.5,10],
"1/4/combine/vs3":[-2,17],
"1/4/combine/lead1":[-2,9],
"1/4/unit7":[-4,158],
"1/4/unit7/vs3":[-0.5,22],
"1/4/unit7/lead1":[2,11],
"1/4/unit7/rank-1":[-5.5,23],
"1/4/path1/vs3":[0,10],
"1/4/path1/lead1":[0.5,7],
"1/4/unit8/vs3":[-3,22],
"1/4/unit8/lead1":[-1,9],
"1/4/unit8/rank2":[0,5],
"1/4/defend/vs3":[1,19],
"1/4/defend/lead1":[-2,10],
"2/7/basic":[-1,83],
"2/7/basic/vs2":[0,22],
"2/7/basic/lead0":[-1,18],
"2/7/basic/rank1":[-1,83],
"2/7/unit7":[-9,74],
"2/7/unit7/vs2":[0,18],
"2/7/unit7/lead0":[-3,13],
"2/7/unit7/rank-1":[-9,74],
"2/7/flank":[3,99],
"2/7/flank/vs2":[0,8],
"2/7/flank/lead0":[1,19],
"2/7/flank/rank-1":[3,99],
"2/7/path1":[-2,59],
"2/7/path1/vs2":[-1,8],
"2/7/path1/lead0":[0,10],
"2/7/path1/rank-1":[-2,59],
"2/2/unit7":[1,79],
"2/2/unit7/vs7":[0,18],
"2/2/unit7/lead0":[1,7],
"2/2/unit7/rank-1":[1,69],
"2/2/path0":[-2,46],
"2/2/path0/vs7":[0,2],
"2/2/path0/lead0":[0,2],
"2/2/path0/rank-1":[-2,46],
"2/2/alternate":[1,76],
"2/2/alternate/vs7":[0,16],
"2/2/alternate/lead0":[0,6],
"2/2/alternate/rank-1":[1,76],
"2/2/powers":[-1,62],
"2/2/powers/vs7":[0,12],
"2/2/powers/lead0":[1,7],
"2/2/powers/rank-1":[-1,62],
"2/2/unit7/lead-1":[0,48],
"2/2/path0/lead-1":[-1,23],
"2/2/alternate/lead-1":[0,48],
"2/2/powers/lead-1":[-1,36],
"2/7/basic/lead1":[0,37],
"2/7/unit7/lead1":[-2,29],
"2/7/flank/lead1":[0,26],
"2/7/path1/lead1":[-1,23],
"2/3/path1":[3,18],
"2/3/path1/vs1":[1,7],
"2/3/path1/lead-1":[2,13],
"2/3/path1/rank-1":[3,18],
"2/3/unit8":[-1.5,87],
"2/3/unit8/vs1":[0,9],
"2/3/unit8/lead-1":[0,68],
"2/3/unit8/rank-1":[-4.5,27],
"2/3/powers":[-3,78],
"2/3/powers/vs1":[-1,15],
"2/3/powers/lead-1":[-3,55],
"2/3/powers/rank-1":[-3,78],
"2/3/path2":[5,57],
"2/3/path2/vs1":[4,11],
"2/3/path2/lead-1":[1,39],
"2/3/path2/rank-1":[5,57],
"2/1/path0":[1,61],
"2/1/path0/vs3":[1,6],
"2/1/path0/lead1":[0,26],
"2/1/path0/rank-1":[1,61],
"2/1/unit9":[-2,73],
"2/1/unit9/vs3":[2,9],
"2/1/unit9/lead1":[-3,31],
"2/1/unit9/rank-1":[-2,42],
"2/1/path1":[-1,45],
"2/1/path1/vs3":[-1,4],
"2/1/path1/lead1":[-2,16],
"2/1/path1/rank-1":[-1,45],
"2/1/unit6":[0.5,73],
"2/1/unit6/vs3":[4.5,14],
"2/1/unit6/lead1":[1,24],
"2/1/unit6/rank3":[3.5,42],
"2/0/path1":[-6,32],
"2/0/path1/vs4":[-1,1],
"2/0/path1/lead-1":[-1,2],
"2/0/path1/rank-1":[-6,32],
"2/0/unit9":[1,72],
"2/0/unit9/vs4":[2,8],
"2/0/unit9/lead-1":[-1,8],
"2/0/unit9/rank-1":[1,72],
"2/0/path2":[0.5,87],
"2/0/path2/vs4":[2,7],
"2/0/path2/lead-1":[1,8],
"2/0/path2/rank-1":[0.5,87],
"2/0/path0":[1,14],
"2/0/path0/vs4":[1,2],
"2/0/path0/lead-1":[0,2],
"2/0/path0/rank-1":[1,14],
"2/4/defend":[-2.5,75],
"2/4/defend/vs0":[-1,12],
"2/4/defend/lead1":[-1.5,36],
"2/4/defend/rank-1":[-2.5,75],
"2/4/unit9":[-6,62],
"2/4/unit9/vs0":[0,4],
"2/4/unit9/lead1":[-4,29],
"2/4/unit9/rank-1":[-7,56],
"2/4/flank":[-4.5,58],
"2/4/flank/vs0":[0,4],
"2/4/flank/lead1":[-2.5,30],
"2/4/flank/rank-1":[-4.5,58],
"2/4/path2":[0.5,47],
"2/4/path2/vs0":[1,6],
"2/4/path2/lead1":[0.5,15],
"2/4/path2/rank-1":[0.5,47],
"2/6/basic":[0.5,65],
"2/6/basic/vs5":[-1,13],
"2/6/basic/lead0":[-1,9],
"2/6/basic/rank1":[0.5,65],
"2/6/unit7":[0,65],
"2/6/unit7/vs5":[0,10],
"2/6/unit7/lead0":[0,10],
"2/6/unit7/rank2":[-1,53],
"2/6/unit9":[-8,78],
"2/6/unit9/vs5":[0,17],
"2/6/unit9/lead0":[-1,21],
"2/6/unit9/rank-1":[-8,78],
"2/6/unit6":[-6,63],
"2/6/unit6/vs5":[0,8],
"2/6/unit6/lead0":[-3,15],
"2/6/unit6/rank-1":[-6,63],
"2/5/path0":[-1,40],
"2/5/path0/vs6":[0,8],
"2/5/path0/lead0":[1,7],
"2/5/path0/rank-1":[-1,40],
"2/5/barracks":[-2,77],
"2/5/barracks/vs6":[0,9],
"2/5/barracks/lead0":[-1,19],
"2/5/barracks/rank-1":[-2,77],
"2/5/basic":[-6,81],
"2/5/basic/vs6":[1,9],
"2/5/basic/lead0":[-2,16],
"2/5/basic/rank1":[-6,81],
"2/5/defend":[2,63],
"2/5/defend/vs6":[1,7],
"2/5/defend/lead0":[1,13],
"2/5/defend/rank-1":[2,63],
"2/7/unit7/vs3":[0,9],
"2/7/combine":[-1,67],
"2/7/combine/vs3":[0,10],
"2/7/combine/lead1":[0,28],
"2/7/combine/rank-1":[-1,67],
"2/7/unit8":[-20,62],
"2/7/unit8/vs3":[0,5],
"2/7/unit8/lead1":[-7,25],
"2/7/unit8/rank-1":[-20,62],
"2/7/path0":[-3,77],
"2/7/path0/vs3":[0,11],
"2/7/path0/lead1":[0,32],
"2/7/path0/rank-1":[-3,77],
"2/3/powers/vs7":[0,13],
"2/3/combine":[4,66],
"2/3/combine/vs7":[0,7],
"2/3/combine/lead-1":[1,46],
"2/3/combine/rank-1":[4,66],
"2/3/unit7":[-14,73],
"2/3/unit7/vs7":[0,14],
"2/3/unit7/lead-1":[-10,48],
"2/3/unit7/rank-1":[-14,73],
"2/3/unit8/vs7":[0,13],
"2/3/unit8/rank2":[3,56],
"2/4/unit8":[-3.5,73],
"2/4/unit8/vs2":[-2,8],
"2/4/unit8/lead1":[-1,37],
"2/4/unit8/rank-1":[-3.5,67],
"2/4/combine":[-1,83],
"2/4/combine/vs2":[0,13],
"2/4/combine/lead1":[1,39],
"2/4/combine/rank-1":[-1,83],
"2/4/powers":[-1,77],
"2/4/powers/vs2":[1,10],
"2/4/powers/lead1":[0,40],
"2/4/powers/rank-1":[-1,77],
"2/4/path1":[-3,33],
"2/4/path1/vs2":[-3,8],
"2/4/path1/lead1":[1,9],
"2/4/path1/rank-1":[-3,33],
"2/2/path2":[0,59],
"2/2/path2/vs4":[-1,8],
"2/2/path2/lead-1":[0,33],
"2/2/path2/rank-1":[0,59],
"2/2/path0/vs4":[-1,7],
"2/2/alternate/vs4":[1,9],
"2/2/unit6":[2,77],
"2/2/unit6/vs4":[1,12],
"2/2/unit6/lead-1":[0,45],
"2/2/unit6/rank2":[2,68],
"2/2/path2/lead1":[0,22],
"2/2/path0/lead1":[-1,21],
"2/2/alternate/lead1":[1,22],
"2/2/unit6/lead1":[0,25],
"2/2/unit6/rank3":[0,7],
"2/4/unit8/lead-1":[-3,28],
"2/4/combine/lead-1":[-2,30],
"2/4/powers/lead-1":[1,25],
"2/4/path1/lead-1":[-2,17],
"2/5/powers":[0,57],
"2/5/powers/vs1":[0,11],
"2/5/powers/lead-1":[1,19],
"2/5/powers/rank-1":[0,57],
"2/5/barracks/vs1":[-1,13],
"2/5/barracks/lead-1":[0,31],
"2/5/alternate":[-1,64],
"2/5/alternate/vs1":[0,17],
"2/5/alternate/lead-1":[0,29],
"2/5/alternate/rank-1":[-1,64],
"2/5/path0/vs1":[0,2],
"2/5/path0/lead-1":[-1,20],
"2/1/combine":[-3.5,70],
"2/1/combine/vs5":[0,9],
"2/1/combine/lead1":[-1,26],
"2/1/combine/rank-1":[-3.5,70],
"2/1/barracks":[0.5,79],
"2/1/barracks/vs5":[0,12],
"2/1/barracks/lead1":[-3,35],
"2/1/barracks/rank-1":[0.5,79],
"2/1/defend":[-0.5,90],
"2/1/defend/vs5":[0,7],
"2/1/defend/lead1":[0,26],
"2/1/defend/rank-1":[-0.5,90],
"2/1/flank":[-1,70],
"2/1/flank/vs5":[0,10],
"2/1/flank/lead1":[0,24],
"2/1/flank/rank-1":[-1,70],
"2/1/combine/lead-1":[-2,27],
"2/1/barracks/lead-1":[1.5,30],
"2/1/defend/lead-1":[1.5,42],
"2/1/flank/lead-1":[0,35],
"2/5/powers/lead1":[-1,28],
"2/5/barracks/lead1":[-1,27],
"2/5/alternate/lead1":[-2,25],
"2/5/path0/lead1":[-1,13],
"2/6/alternate":[-1,55],
"2/6/alternate/vs0":[0,14],
"2/6/alternate/lead-1":[0,14],
"2/6/alternate/rank-1":[-1,55],
"2/6/combine":[-1,68],
"2/6/combine/vs0":[0,11],
"2/6/combine/lead-1":[-1,20],
"2/6/combine/rank-1":[-1,68],
"2/6/unit7/vs0":[0,13],
"2/6/unit7/lead-1":[-2,24],
"2/6/path2":[2.5,67],
"2/6/path2/vs0":[0,10],
"2/6/path2/lead-1":[0,16],
"2/6/path2/rank-1":[2.5,67],
"2/0/path2/vs6":[0,12],
"2/0/path2/lead1":[1.5,59],
"2/0/basic":[3.5,75],
"2/0/basic/vs6":[0,14],
"2/0/basic/lead1":[4,58],
"2/0/basic/rank1":[2,61],
"2/0/combine":[-2,65],
"2/0/combine/vs6":[0,7],
"2/0/combine/lead1":[0,48],
"2/0/combine/rank-1":[-2,65],
"2/0/flank":[-1.5,92],
"2/0/flank/vs6":[0,11],
"2/0/flank/lead1":[-1,69],
"2/0/flank/rank-1":[-1.5,92],
"2/0/alternate":[-4.5,81],
"2/0/alternate/vs6":[0,12],
"2/0/alternate/lead1":[-1,58],
"2/0/alternate/rank-1":[-4.5,81],
"2/0/unit8":[-1,66],
"2/0/unit8/vs6":[0,14],
"2/0/unit8/lead1":[-1,47],
"2/0/unit8/rank-1":[-1,54],
"2/6/path0":[5,60],
"2/6/path0/vs0":[0,12],
"2/6/path0/lead-1":[1,19],
"2/6/path0/rank-1":[5,60],
"2/7/path1/vs4":[-1,10],
"2/7/unit7/vs4":[-1,9],
"2/7/flank/vs4":[0,21],
"2/7/unit6":[1,57],
"2/7/unit6/vs4":[0,13],
"2/7/unit6/lead0":[0,14],
"2/7/unit6/rank2":[0,55],
"2/4/flank/vs7":[-1,11],
"2/4/flank/lead0":[-2,8],
"2/4/defend/vs7":[1,9],
"2/4/defend/lead0":[-1,9],
"2/4/combine/vs7":[-1,12],
"2/4/combine/lead0":[0,14],
"2/4/unit6":[-3,73],
"2/4/unit6/vs7":[1,18],
"2/4/unit6/lead0":[-3,9],
"2/4/unit6/rank-1":[-5,30],
"2/4/unit6/lead1":[1,41],
"2/4/unit6/rank0":[1,38],
"2/7/path1/lead-1":[-1,26],
"2/7/unit7/lead-1":[-4,32],
"2/7/flank/lead-1":[2,54],
"2/7/unit6/lead-1":[0,26],
"2/5/combine":[-2,79],
"2/5/combine/vs3":[-1,16],
"2/5/combine/lead1":[-2,30],
"2/5/combine/rank-1":[-2,79],
"2/5/powers/vs3":[-1,10],
"2/5/flank":[2,59],
"2/5/flank/vs3":[1,8],
"2/5/flank/lead1":[1,23],
"2/5/flank/rank-1":[2,59],
"2/5/basic/vs3":[-3,10],
"2/5/basic/lead1":[-4,25],
"2/3/alternate":[6,71],
"2/3/alternate/vs5":[-1,12],
"2/3/alternate/lead-1":[-1,52],
"2/3/alternate/rank-1":[6,71],
"2/3/path2/vs5":[2,6],
"2/3/unit7/vs5":[-1,18],
"2/3/defend":[-5,79],
"2/3/defend/vs5":[0,15],
"2/3/defend/lead-1":[-4,59],
"2/3/defend/rank-1":[-5,79],
"2/3/powers/vs5":[0,4],
"2/3/unit8/vs5":[1,16],
"2/3/unit8/rank1":[0,3],
"2/2/path2/vs6":[1,10],
"2/2/unit6/vs6":[0,13],
"2/2/defend":[2,84],
"2/2/defend/vs6":[0,12],
"2/2/defend/lead-1":[0,46],
"2/2/defend/rank-1":[2,84],
"2/2/powers/vs6":[0,7],
"2/6/flank":[6.5,84],
"2/6/flank/vs2":[1,13],
"2/6/flank/lead1":[5,52],
"2/6/flank/rank-1":[6.5,84],
"2/6/unit9/vs2":[-1,9],
"2/6/unit9/lead1":[-7,37],
"2/6/path0/vs2":[0,5],
"2/6/path0/lead1":[4,28],
"2/6/combine/vs2":[0,7],
"2/6/combine/lead1":[1,33],
"2/0/powers":[-2,77],
"2/0/powers/vs1":[-1,22],
"2/0/powers/lead0":[-0.5,14],
"2/0/powers/rank-1":[-2,77],
"2/0/path2/vs1":[-1,5],
"2/0/path2/lead0":[-2,20],
"2/0/basic/vs1":[2,7],
"2/0/basic/lead0":[-2,8],
"2/0/alternate/vs1":[-4,19],
"2/0/alternate/lead0":[-2,13],
"2/1/path1/vs0":[1,7],
"2/1/path1/lead0":[-1,13],
"2/1/alternate":[2,66],
"2/1/alternate/vs0":[1,11],
"2/1/alternate/lead0":[1,16],
"2/1/alternate/rank-1":[2,66],
"2/1/defend/vs0":[2,14],
"2/1/defend/lead0":[-2,22],
"2/1/unit9/vs0":[-1,14],
"2/1/unit9/lead0":[2,16],
"2/1/path1/lead-1":[2,16],
"2/1/alternate/lead-1":[1,34],
"2/1/unit9/lead-1":[-1,26],
"2/0/combine/vs1":[0,7],
"2/0/path0/vs1":[0,3],
"2/0/path0/lead1":[1,10],
"2/0/powers/lead1":[0,53],
"2/7/path0/vs5":[0,18],
"2/7/path2":[1,64],
"2/7/path2/vs5":[0,4],
"2/7/path2/lead1":[0,17],
"2/7/path2/rank-1":[1,64],
"2/7/combine/vs5":[0,12],
"2/7/flank/vs5":[0,19],
"2/5/alternate/vs7":[1,11],
"2/5/unit9":[-12,78],
"2/5/unit9/vs7":[0,12],
"2/5/unit9/lead-1":[-5,38],
"2/5/unit9/rank-1":[-12,78],
"2/5/defend/vs7":[1,15],
"2/5/defend/lead-1":[1,24],
"2/5/unit6":[-2,81],
"2/5/unit6/vs7":[0,10],
"2/5/unit6/lead-1":[-1,31],
"2/5/unit6/rank2":[-1,47],
"2/5/basic/vs7":[0,14],
"2/5/basic/lead-1":[0,40],
"2/5/path0/vs7":[0,9],
"2/6/path1":[1,44],
"2/6/path1/vs4":[0,2],
"2/6/path1/lead1":[1,28],
"2/6/path1/rank-1":[1,44],
"2/6/barracks":[-1,56],
"2/6/barracks/vs4":[0,11],
"2/6/barracks/lead1":[2,39],
"2/6/barracks/rank-1":[-1,56],
"2/6/path2/vs4":[1.5,12],
"2/6/path2/lead1":[3.5,40],
"2/6/combine/vs4":[-2,9],
"2/4/unit6/vs6":[1,5],
"2/4/unit6/lead-1":[-1,23],
"2/4/unit6/rank3":[1,5],
"2/4/unit9/vs6":[0,10],
"2/4/unit9/lead-1":[-1,25],
"2/4/path2/vs6":[0.5,16],
"2/4/path2/lead-1":[0,22],
"2/4/barracks":[4,76],
"2/4/barracks/vs6":[3.5,13],
"2/4/barracks/lead-1":[1,31],
"2/4/barracks/rank-1":[4,76],
"2/0/path2/vs3":[0.5,19],
"2/0/unit7":[-2.5,63],
"2/0/unit7/vs3":[0.5,9],
"2/0/unit7/lead1":[-2,46],
"2/0/unit7/rank2":[0,31],
"2/0/basic/vs3":[0.5,14],
"2/0/flank/vs3":[-0.5,14],
"2/3/flank":[-1,81],
"2/3/flank/vs0":[2,19],
"2/3/flank/lead-1":[-1,57],
"2/3/flank/rank-1":[-1,81],
"2/3/combine/vs0":[2,11],
"2/3/unit8/vs0":[-4.5,18],
"2/3/alternate/vs0":[2,13],
"2/0/path1/vs3":[-1,2],
"2/0/path1/lead1":[-2,25],
"2/1/unit9/vs2":[0,12],
"2/1/unit9/rank2":[0,19],
"2/1/unit7":[-19,73],
"2/1/unit7/vs2":[0,9],
"2/1/unit7/lead-1":[-5,32],
"2/1/unit7/rank-1":[-19,73],
"2/1/flank/vs2":[0,8],
"2/1/alternate/vs2":[0,6],
"2/2/alternate/vs1":[0,17],
"2/2/powers/vs1":[0,12],
"2/2/powers/lead1":[-1,19],
"2/2/path0/vs1":[0,5],
"2/2/unit7/vs1":[0,7],
"2/2/unit7/lead1":[0,24],
"2/7/unit7/vs6":[-4,9],
"2/7/alternate":[-2,59],
"2/7/alternate/vs6":[0,13],
"2/7/alternate/lead0":[0,13],
"2/7/alternate/rank-1":[-2,59],
"2/7/barracks":[-3,75],
"2/7/barracks/vs6":[-2,12],
"2/7/barracks/lead0":[-1,19],
"2/7/barracks/rank-1":[-3,75],
"2/7/flank/vs6":[3,19],
"2/6/defend":[1,70],
"2/6/defend/vs7":[1,15],
"2/6/defend/lead0":[-1,14],
"2/6/defend/rank-1":[1,70],
"2/6/combine/vs7":[-1,13],
"2/6/combine/lead0":[-1,15],
"2/6/unit7/vs7":[0,10],
"2/6/barracks/vs7":[0,8],
"2/6/barracks/lead0":[-3,7],
"2/6/defend/lead1":[2,41],
"2/6/unit7/lead1":[2,31],
"2/7/alternate/lead-1":[-2,25],
"2/7/barracks/lead-1":[0,33],
"2/0/combine/vs5":[1,12],
"2/0/defend":[-5,71],
"2/0/defend/vs5":[-1,12],
"2/0/defend/lead1":[-4,47],
"2/0/defend/rank-1":[-5,71],
"2/0/path2/vs5":[-2,15],
"2/0/alternate/vs5":[0,9],
"2/5/barracks/vs0":[-1,15],
"2/5/unit7":[5,62],
"2/5/unit7/vs0":[-1,15],
"2/5/unit7/lead-1":[3,22],
"2/5/unit7/rank-1":[1,36],
"2/5/unit6/vs0":[0,10],
"2/5/combine/vs0":[0,17],
"2/5/combine/lead-1":[0,36],
"2/5/unit7/rank0":[4,26],
"2/1/unit9/vs4":[0,7],
"2/1/path1/vs4":[0,5],
"2/1/flank/vs4":[-1,8],
"2/1/flank/lead0":[-1,11],
"2/1/path0/vs4":[-1,20],
"2/1/path0/lead0":[-1,16],
"2/4/barracks/vs1":[0,13],
"2/4/barracks/lead0":[-1,12],
"2/4/unit7":[6.5,81],
"2/4/unit7/vs1":[1,15],
"2/4/unit7/lead0":[1,8],
"2/4/unit7/rank3":[0,51],
"2/4/path1/vs1":[0,9],
"2/4/path1/lead0":[-2,7],
"2/4/flank/vs1":[0,12],
"2/4/barracks/lead1":[4,33],
"2/4/unit7/lead1":[3.5,40],
"2/1/path0/lead-1":[2,19],
"2/2/path2/vs3":[0,12],
"2/2/flank":[2,65],
"2/2/flank/vs3":[0,15],
"2/2/flank/lead1":[0,28],
"2/2/flank/rank-1":[2,65],
"2/2/unit9":[-3,75],
"2/2/unit9/vs3":[0,10],
"2/2/unit9/lead1":[-3,25],
"2/2/unit9/rank-1":[-3,75],
"2/2/defend/vs3":[2,16],
"2/2/defend/lead1":[2,31],
"2/3/barracks":[4.5,65],
"2/3/barracks/vs2":[2,11],
"2/3/barracks/lead-1":[1,41],
"2/3/barracks/rank-1":[4.5,65],
"2/3/unit7/vs2":[-5,9],
"2/3/path2/vs2":[1,10],
"2/3/flank/vs2":[0,15],
"2/3/path0":[0.5,35],
"2/3/path0/vs2":[1,5],
"2/3/path0/lead-1":[0,24],
"2/3/path0/rank-1":[0.5,35],
"2/3/combine/vs2":[1,12],
"2/3/defend/vs2":[0,7],
"2/7/defend":[1,66],
"2/7/defend/vs0":[-2,8],
"2/7/defend/lead-1":[1,25],
"2/7/defend/rank-1":[1,66],
"2/7/combine/vs0":[-1,12],
"2/7/combine/lead-1":[-1,28],
"2/7/path2/vs0":[1,10],
"2/7/path2/lead-1":[0,34],
"2/7/path0/vs0":[-1,15],
"2/7/path0/lead-1":[-3,30],
"2/0/path0/vs7":[-1,4],
"2/0/path2/vs7":[1,18],
"2/0/flank/vs7":[-2,15],
"2/0/defend/vs7":[-1,11],
"2/1/combine/vs6":[-3,11],
"2/1/path2":[-2,59],
"2/1/path2/vs6":[-3,11],
"2/1/path2/lead1":[1,26],
"2/1/path2/rank-1":[-2,59],
"2/1/barracks/vs6":[-3,15],
"2/1/powers":[1,69],
"2/1/powers/vs6":[0,11],
"2/1/powers/lead1":[-1,20],
"2/1/powers/rank-1":[1,69],
"2/6/flank/vs1":[1,15],
"2/6/flank/lead-1":[1.5,18],
"2/6/unit6/vs1":[1,9],
"2/6/unit6/lead-1":[0,14],
"2/6/combine/vs1":[1,9],
"2/6/basic/vs1":[0,18],
"2/6/basic/lead-1":[-1.5,21],
"2/6/path1/vs1":[1,7],
"2/6/unit6/lead1":[-3,34],
"2/6/unit7/vs1":[1,9],
"2/1/path2/lead-1":[-3,17],
"2/1/powers/lead-1":[3,33],
"2/3/unit8/vs4":[0,12],
"2/3/flank/vs4":[0,7],
"2/3/basic":[-3.5,67],
"2/3/basic/vs4":[-1,12],
"2/3/basic/lead-1":[-3.5,48],
"2/3/basic/rank1":[-3.5,67],
"2/3/alternate/vs4":[1,11],
"2/4/alternate":[0.5,73],
"2/4/alternate/vs3":[1,13],
"2/4/alternate/lead1":[-1.5,39],
"2/4/alternate/rank-1":[0.5,73],
"2/4/flank/vs3":[-1,8],
"2/4/combine/vs3":[0,16],
"2/4/defend/vs3":[0,7],
"2/4/path2/vs3":[0,5],
"2/4/unit6/vs3":[0,11],
"2/4/basic":[3.5,41],
"2/4/basic/vs3":[0,9],
"2/4/basic/lead1":[2,16],
"2/4/basic/rank1":[1,36],
"2/7/unit8/vs1":[0,12],
"2/7/unit8/lead-1":[-12,32],
"2/7/path0/vs1":[0,10],
"2/7/path2/vs1":[0,12],
"2/7/defend/vs1":[0,18],
"2/1/path1/vs7":[-1,16],
"2/1/path0/vs7":[0,6],
"2/1/unit8":[-8.5,69],
"2/1/unit8/vs7":[-5,16],
"2/1/unit8/lead1":[-4,28],
"2/1/unit8/rank-1":[-7.5,63],
"2/1/barracks/vs7":[1,12],
"2/2/unit7/vs0":[-1,11],
"2/2/combine":[4,83],
"2/2/combine/vs0":[0,19],
"2/2/combine/lead-1":[0,52],
"2/2/combine/rank-1":[4,83],
"2/2/barracks":[-3,64],
"2/2/barracks/vs0":[0,12],
"2/2/barracks/lead-1":[-1,39],
"2/2/barracks/rank-1":[-3,64],
"2/2/basic":[-3,62],
"2/2/basic/vs0":[0,6],
"2/2/basic/lead-1":[-1,38],
"2/2/basic/rank1":[-3,62],
"2/0/unit9/vs2":[0,11],
"2/0/unit9/lead1":[4,50],
"2/0/unit7/vs2":[-1,10],
"2/0/barracks":[2.5,72],
"2/0/barracks/vs2":[-1,10],
"2/0/barracks/lead1":[1,47],
"2/0/barracks/rank-1":[2.5,72],
"2/0/path2/vs2":[0,11],
"2/3/flank/vs6":[0,4],
"2/3/defend/vs6":[-2,18],
"2/3/alternate/vs6":[1,6],
"2/3/unit9":[-8,76],
"2/3/unit9/vs6":[-1,14],
"2/3/unit9/lead-1":[-9,55],
"2/3/unit9/rank-1":[-8,76],
"2/6/unit7/vs3":[0,5],
"2/6/unit7/rank3":[1,12],
"2/6/unit8":[0,56],
"2/6/unit8/vs3":[-1,6],
"2/6/unit8/lead1":[0,35],
"2/6/unit8/rank-1":[0,52],
"2/6/path1/vs3":[1,4],
"2/6/combine/vs3":[0,10],
"2/4/alternate/vs5":[-2,10],
"2/4/path0":[-3,40],
"2/4/path0/vs5":[-2,7],
"2/4/path0/lead1":[-2,16],
"2/4/path0/rank-1":[-3,40],
"2/4/unit8/vs5":[-1,16],
"2/4/unit6/vs5":[-1,13],
"2/5/unit7/vs4":[3,10],
"2/5/path1":[-2,41],
"2/5/path1/vs4":[-2,4],
"2/5/path1/lead-1":[-2,15],
"2/5/path1/rank-1":[-2,41],
"2/5/path2":[-2,72],
"2/5/path2/vs4":[1,8],
"2/5/path2/lead-1":[1,24],
"2/5/path2/rank-1":[-2,72],
"2/5/flank/vs4":[0,6],
"2/5/flank/lead-1":[1,29],
"2/5/path0/vs4":[-1,5],
"2/5/alternate/vs4":[-1,12],
"2/5/basic/vs4":[0,11],
"2/4/unit9/vs5":[-2,8],
"1/7/unit6/vs4":[0,22],
"1/7/combine/vs4":[1,32],
"1/7/alternate":[5,128],
"1/7/alternate/vs4":[3,20],
"1/7/alternate/lead0":[4,105],
"1/7/alternate/rank-1":[5,128],
"1/7/path1/vs4":[-3,20],
"1/4/powers/vs7":[-5,33],
"1/4/alternate/vs7":[-2,17],
"1/4/alternate/lead0":[3.5,100],
"1/5/unit7/vs3":[7,22],
"1/5/combine":[-5,168],
"1/5/combine/vs3":[-3,31],
"1/5/combine/lead0":[-5,148],
"1/5/combine/rank-1":[-5,168],
"1/3/alternate/vs5":[4,26],
"1/3/unit9/vs5":[-9,26],
"1/6/barracks/vs2":[0,11],
"1/6/unit8/vs2":[0,32],
"1/6/defend/vs2":[4,22],
"1/2/unit8/vs6":[1,20],
"1/2/unit8/lead-1":[2,21],
"1/2/path0":[1,127],
"1/2/path0/vs6":[-1,10],
"1/2/path0/lead-1":[-3,22],
"1/2/path0/rank-1":[1,127],
"1/2/flank/vs6":[-1,21],
"1/2/flank/lead-1":[0,30],
"1/0/combine/vs1":[3,20],
"1/0/path0/vs1":[3,24],
"1/0/alternate/vs1":[-2,19],
"1/1/path1/vs0":[2,14],
"1/1/unit6":[-31,143],
"1/1/unit6/vs0":[0,16],
"1/1/unit6/lead0":[-29,118],
"1/1/unit6/rank1":[0,58],
"1/1/path2/vs0":[-1,16],
"1/0/barracks/vs1":[5,17],
"1/0/basic/vs1":[-2,19],
"1/7/defend/vs5":[0,24],
"1/7/unit6/vs5":[0,20],
"1/7/unit7":[-29,142],
"1/7/unit7/vs5":[-10,22],
"1/7/unit7/lead0":[-29,118],
"1/7/unit7/rank-1":[-29,142],
"1/5/barracks/vs7":[2,20],
"1/5/flank/vs7":[0,20],
"1/5/unit7/vs7":[0,21],
"1/5/combine/vs7":[0,28],
"1/5/unit9/vs7":[0,19],
"1/6/flank/vs4":[-0.5,14],
"1/6/unit8/vs4":[-3.5,16],
"1/6/path1/vs4":[-4.5,27],
"1/6/alternate/vs4":[3,21],
"1/4/unit6/vs6":[4,23],
"1/4/unit6/lead-1":[-1.5,41],
"1/4/unit6/rank2":[4,14],
"1/4/flank/vs6":[-2.5,18],
"1/4/path0/vs6":[-2,29],
"1/0/powers/vs3":[4.5,26],
"1/0/combine/vs3":[1,28],
"1/3/unit7/vs0":[-9,21],
"1/3/unit8/vs0":[-11.5,21],
"1/3/unit8/rank-1":[-19,48],
"1/3/path0/vs0":[5,17],
"1/0/combine/lead1":[4,46],
"1/1/unit6/vs2":[-1,17],
"1/1/unit6/rank-1":[-32,84],
"1/1/defend/vs2":[-1,22],
"1/1/combine/vs2":[0,33],
"1/2/path0/vs1":[0,18],
"1/2/path0/lead0":[3,98],
"1/2/unit9/vs1":[0,25],
"1/1/barracks/vs2":[1,27],
"1/7/barracks/vs6":[2,24],
"1/7/combine/vs6":[0,8],
"1/6/alternate/vs7":[5,31],
"1/6/unit8/vs7":[0,25],
"1/7/barracks/lead-1":[-2,17],
"1/0/barracks/vs5":[3,31],
"1/0/basic/vs5":[1,22],
"1/0/flank":[-3.5,154],
"1/0/flank/vs5":[-4,24],
"1/0/flank/lead0":[-3.5,95],
"1/0/flank/rank-1":[-3.5,154],
"1/5/powers/vs0":[-1,16],
"1/5/basic/vs0":[-2,22],
"1/1/unit6/vs4":[0,27],
"1/1/flank/vs4":[-1,28],
"1/1/barracks/vs4":[2,27],
"1/1/powers/vs4":[3,26],
"1/4/alternate/vs1":[1,23],
"1/4/barracks/vs1":[-2,29],
"1/4/unit7/vs1":[1,18],
"1/4/unit7/lead0":[-5,126],
"1/4/unit7/rank2":[2,59],
"1/4/unit8/vs1":[2,19],
"1/4/unit8/lead0":[-19,119],
"1/2/basic/vs3":[-4,21],
"1/2/unit9/vs3":[-2,23],
"1/2/barracks/vs3":[1,19],
"1/3/barracks/lead0":[-10.5,88],
"1/3/unit8/vs2":[-1,28],
"1/3/unit6/vs2":[-23,24],
"1/7/powers/vs0":[0,20],
"1/7/barracks/vs0":[0,22],
"1/7/unit8/vs0":[-10,22],
"1/0/barracks/vs7":[0,24],
"1/0/basic/vs7":[-6,30],
"1/0/defend/vs7":[1,17],
"1/1/path2/vs6":[-4,14],
"1/1/unit6/vs6":[-3,19],
"1/1/unit6/lead-1":[-2,18],
"1/1/flank/vs6":[-1,24],
"1/1/flank/lead-1":[-2,28],
"1/6/unit9/vs1":[-6,25],
"1/2/unit9/vs5":[0,20],
"1/2/unit7/vs5":[0,19],
"1/2/path1/vs5":[0,18],
"1/5/defend/vs2":[0,20],
"1/5/unit7/vs2":[0,22],
"1/5/flank/vs2":[0,28],
"1/3/flank/vs4":[-1,14],
"1/3/unit7/vs4":[-13,24],
"1/3/alternate/vs4":[2,14],
"1/3/unit9/vs4":[-9,22],
"1/4/unit6/vs-1":[0,2],
"1/4/unit6/lead1":[0,6],
"1/4/unit7/vs-1":[1,2],
"1/4/flank/vs-1":[0,2],
"1/4/flank/lead1":[0,7],
"1/4/path0/vs-1":[0,3],
"1/4/path0/lead1":[-1,10],
"1/4/unit8/vs-1":[0,2],
"1/7/defend/vs1":[1,24],
"1/7/unit6/vs1":[0,28],
"1/1/unit7/vs7":[-19,22],
"1/1/defend/vs7":[-2,27],
"1/1/powers/vs7":[-1,20],
"1/2/path2/vs0":[0,10],
"1/2/unit9/vs0":[-1,17],
"1/2/unit7/vs0":[-1,27],
"1/0/path2/vs2":[1,22],
"1/2/path0/vs0":[0,25],
"1/2/basic/vs0":[0,17],
"1/3/unit7/vs6":[-11,23],
"1/3/unit8/vs6":[0,28],
"1/6/combine/vs3":[-1,13],
"1/6/path2/vs3":[1,13],
"1/6/unit6/vs3":[-7,21],
"1/6/path1/vs3":[1,19],
"1/6/unit6/lead1":[-20.5,83],
"1/3/unit8/lead-1":[-1,46],
"1/3/unit9/vs6":[-8,19],
"1/4/alternate/vs5":[3,18],
"1/4/defend/vs5":[-3,18],
"1/4/path0/vs5":[-4,26],
"1/4/combine/vs5":[-7,30],
"1/5/unit8/vs4":[-3,21],
"1/4/unit8/vs5":[-12,23],
"1/4/unit7/vs5":[1,30],
"1/4/unit7/rank1":[-0.5,73],
"1/7/barracks/vs2":[0,22],
"1/7/flank/vs2":[0,26],
"1/7/unit7/vs2":[-3,26],
"1/2/combine/vs7":[0,22],
"1/2/path0/vs7":[1,26],
"1/2/unit7/vs7":[0,20],
"1/3/alternate/vs1":[4.5,29],
"1/3/flank/vs1":[-1,24],
"1/3/path2/vs1":[4,19],
"1/3/unit8/vs1":[-7.5,27],
"1/1/alternate/vs3":[-1,26],
"1/1/barracks/vs3":[-4.5,21],
"1/4/basic/vs0":[-4.5,24],
"1/4/basic/lead-1":[-3,36],
"1/4/unit7/vs0":[-1,21],
"1/4/unit7/lead-1":[-1,21],
"1/4/path0/vs0":[-1,25],
"1/0/unit7/vs4":[-10.5,26],
"1/0/unit7/rank-1":[-37,80],
"1/0/path0/vs4":[-1,17],
"1/0/path0/lead1":[0,19],
"1/0/alternate/vs4":[-0.5,24],
"1/0/powers/vs4":[-2,26],
"1/4/path1/vs0":[-2,15],
"1/4/path2/vs0":[0.5,10],
"1/4/barracks/vs0":[-2,17],
"1/5/path1/vs6":[-2,21],
"1/5/alternate/vs6":[-1,17],
"1/5/path0":[0,124],
"1/5/path0/vs6":[0,22],
"1/5/path0/lead-1":[-2,13],
"1/5/path0/rank-1":[0,124],
"1/5/basic/lead-1":[-3,15],
"1/6/unit6/vs5":[-2,18],
"1/6/path0/vs5":[1,26],
"1/6/unit7/vs5":[0,27],
"1/6/path0/lead0":[3.5,65],
"1/5/path0/lead0":[0,106],
"1/7/path2/vs3":[0,26],
"1/7/barracks/vs3":[0,24],
"1/3/flank/vs7":[0,29],
"1/3/basic":[-10.5,137],
"1/3/basic/vs7":[0,19],
"1/3/basic/lead0":[-4.5,85],
"1/3/basic/rank1":[-10.5,137],
"1/3/barracks/vs7":[-1,15],
"1/3/basic/lead-1":[-5,44],
"1/4/unit6/vs2":[-7,27],
"1/4/combine/vs2":[-2,25],
"1/4/unit8/vs2":[-7,27],
"1/4/unit9/vs2":[-5,26],
"1/2/basic/vs4":[-5,26],
"1/2/path0/vs4":[-1,20],
"1/2/barracks/vs4":[-1,16],
"1/5/combine/vs1":[0,28],
"1/5/path0/vs1":[1,23],
"1/5/unit9/vs1":[-2,19],
"1/1/unit9/vs5":[0,9],
"1/1/combine/vs5":[-1,20],
"1/1/flank/vs5":[0,21],
"1/1/alternate/vs5":[0,27],
"1/6/barracks/vs0":[1,27],
"1/6/path0/vs0":[1,25],
"1/6/combine/vs0":[-2,18],
"1/6/unit7/vs0":[0,14],
"1/0/unit6/vs6":[-10,24],
"1/0/unit6/lead-1":[-1,3],
"1/0/unit9/vs6":[-15,25],
"1/0/unit9/lead-1":[-6,9],
"1/0/barracks/lead-1":[-1,1],
"1/0/flank/vs6":[0,21],
"1/0/flank/lead-1":[1,3],
"1/6/unit9/vs0":[-1,27],
"1/6/unit8/vs0":[0,23],
"3/6/basic":[-1.5,48],
"3/6/basic/vs4":[0.5,4],
"3/6/basic/lead0":[1,4],
"3/6/basic/rank2":[1,4],
"3/6/path1":[0,24],
"3/6/path1/vs4":[1,2],
"3/6/path1/lead0":[2,7],
"3/6/path1/rank-1":[0,24],
"3/6/unit8":[9,43],
"3/6/unit8/vs4":[2,7],
"3/6/unit8/lead0":[1,6],
"3/6/unit8/rank0":[9,34],
"3/6/barracks":[-2.5,57],
"3/6/barracks/vs4":[0.5,6],
"3/6/barracks/lead0":[1,10],
"3/6/barracks/rank-1":[-2.5,57],
"3/4/combine":[-2.5,52],
"3/4/combine/vs6":[0.5,8],
"3/4/combine/lead0":[-2.5,17],
"3/4/combine/rank-1":[-2.5,52],
"3/4/unit7":[-3.5,38],
"3/4/unit7/vs6":[-2,4],
"3/4/unit7/lead0":[-2.5,12],
"3/4/unit7/rank-1":[-3,7],
"3/4/basic":[-1.5,39],
"3/4/basic/vs6":[-1.5,7],
"3/4/basic/lead0":[-1,10],
"3/4/basic/rank1":[-1.5,18],
"3/4/flank":[-0.5,37],
"3/4/flank/vs6":[0.5,10],
"3/4/flank/lead0":[-1.5,8],
"3/4/flank/rank-1":[-0.5,37],
"3/6/combine":[-4,42],
"3/6/combine/vs4":[-1,8],
"3/6/combine/lead0":[-2,6],
"3/6/combine/rank-1":[-4,42],
"3/6/unit9":[-6.5,53],
"3/6/unit9/vs4":[0.5,8],
"3/6/unit9/lead0":[-2,10],
"3/6/unit9/rank-1":[-6.5,53],
"3/0/powers":[-2,55],
"3/0/powers/vs3":[-1,11],
"3/0/powers/lead-1":[0,8],
"3/0/powers/rank-1":[-2,55],
"3/0/unit7":[-1,46],
"3/0/unit7/vs3":[-2,9],
"3/0/unit7/lead-1":[1,8],
"3/0/unit7/rank3":[3,25],
"3/0/path2":[5.5,55],
"3/0/path2/vs3":[0,10],
"3/0/path2/lead-1":[1,8],
"3/0/path2/rank-1":[5.5,55],
"3/0/flank":[-6.5,55],
"3/0/flank/vs3":[-3,10],
"3/0/flank/lead-1":[0,5],
"3/0/flank/rank-1":[-6.5,55],
"3/3/unit9":[-4,60],
"3/3/unit9/vs0":[-1.5,8],
"3/3/unit9/lead1":[-1.5,21],
"3/3/unit9/rank-1":[-4,60],
"3/3/alternate":[-4,60],
"3/3/alternate/vs0":[-3,15],
"3/3/alternate/lead1":[-3,23],
"3/3/alternate/rank-1":[-4,60],
"3/3/basic":[-4.5,54],
"3/3/basic/vs0":[-0.5,6],
"3/3/basic/lead1":[-4,18],
"3/3/basic/rank1":[-4.5,52],
"3/3/path1":[-2,19],
"3/3/path1/vs0":[0,4],
"3/3/path1/lead1":[-1,12],
"3/3/path1/rank-1":[-2,19],
"3/7/basic":[-1,44],
"3/7/basic/vs6":[0,7],
"3/7/basic/lead-1":[0,25],
"3/7/basic/rank1":[-1,44],
"3/7/path1":[0,56],
"3/7/path1/vs6":[0,15],
"3/7/path1/lead-1":[0,33],
"3/7/path1/rank-1":[0,56],
"3/7/unit7":[2,44],
"3/7/unit7/vs6":[1,9],
"3/7/unit7/lead-1":[2,19],
"3/7/unit7/rank0":[1,35],
"3/7/path2":[-1,45],
"3/7/path2/vs6":[0,6],
"3/7/path2/lead-1":[-1,22],
"3/7/path2/rank-1":[-1,45],
"3/6/unit9/vs7":[-1,13],
"3/6/unit9/lead1":[-5,27],
"3/6/combine/vs7":[0,8],
"3/6/combine/lead1":[-1,19],
"3/6/unit8/vs7":[1,6],
"3/6/unit8/lead1":[7,26],
"3/6/unit8/rank1":[0,4],
"3/6/basic/vs7":[1,11],
"3/6/basic/lead1":[-0.5,23],
"3/6/basic/rank1":[-2.5,44],
"3/5/flank":[-2,29],
"3/5/flank/vs0":[-1,6],
"3/5/flank/lead-1":[-1,15],
"3/5/flank/rank-1":[-2,29],
"3/5/defend":[0,30],
"3/5/defend/vs0":[0,6],
"3/5/defend/lead-1":[0,19],
"3/5/defend/rank-1":[0,30],
"3/5/unit8":[-9,42],
"3/5/unit8/vs0":[-4,9],
"3/5/unit8/lead-1":[-4,23],
"3/5/unit8/rank-1":[-9,40],
"3/5/unit7":[1,36],
"3/5/unit7/vs0":[1,9],
"3/5/unit7/lead-1":[1,19],
"3/5/unit7/rank0":[1,21],
"3/0/barracks":[4,45],
"3/0/barracks/vs5":[0,9],
"3/0/barracks/lead1":[3,34],
"3/0/barracks/rank-1":[4,45],
"3/0/unit8":[-4.5,56],
"3/0/unit8/vs5":[0,12],
"3/0/unit8/lead1":[-2.5,42],
"3/0/unit8/rank-1":[-3.5,43],
"3/0/alternate":[4,55],
"3/0/alternate/vs5":[0,7],
"3/0/alternate/lead1":[3,36],
"3/0/alternate/rank-1":[4,55],
"3/0/combine":[1.5,56],
"3/0/combine/vs5":[0,5],
"3/0/combine/lead1":[-2.5,39],
"3/0/combine/rank-1":[1.5,56],
"3/1/flank":[2,50],
"3/1/flank/vs4":[0,21],
"3/1/flank/lead-1":[0,16],
"3/1/flank/rank-1":[2,50],
"3/1/unit9":[-1,49],
"3/1/unit9/vs4":[0,9],
"3/1/unit9/lead-1":[0,17],
"3/1/unit9/rank0":[-1,39],
"3/1/basic":[0,58],
"3/1/basic/vs4":[-2,18],
"3/1/basic/lead-1":[1,14],
"3/1/basic/rank1":[0,55],
"3/1/path0":[0,30],
"3/1/path0/vs4":[0,8],
"3/1/path0/lead-1":[-1,8],
"3/1/path0/rank-1":[0,30],
"3/4/basic/vs1":[0,8],
"3/4/basic/lead1":[0,18],
"3/4/basic/rank2":[0,21],
"3/4/barracks":[-3.5,55],
"3/4/barracks/vs1":[0,14],
"3/4/barracks/lead1":[1,22],
"3/4/barracks/rank-1":[-3.5,55],
"3/4/unit9":[-4,47],
"3/4/unit9/vs1":[0,15],
"3/4/unit9/lead1":[-1,24],
"3/4/unit9/rank0":[-2,16],
"3/4/path2":[-1,31],
"3/4/path2/vs1":[1,14],
"3/4/path2/lead1":[-0.5,9],
"3/4/path2/rank-1":[-1,31],
"3/4/path2/lead-1":[0,15],
"3/4/path1":[-2,13],
"3/4/path1/vs1":[0,5],
"3/4/path1/lead-1":[-1,7],
"3/4/path1/rank-1":[-2,13],
"3/4/basic/lead-1":[-0.5,11],
"3/4/barracks/lead-1":[-1,20],
"3/1/barracks":[-0.5,58],
"3/1/barracks/vs4":[0,8],
"3/1/barracks/lead1":[1.5,32],
"3/1/barracks/rank-1":[-0.5,58],
"3/1/basic/lead1":[1,31],
"3/1/path2":[1,41],
"3/1/path2/vs4":[0,7],
"3/1/path2/lead1":[0,21],
"3/1/path2/rank-1":[1,41],
"3/1/flank/lead1":[2,25],
"3/2/flank":[0,39],
"3/2/flank/vs3":[0,12],
"3/2/flank/lead-1":[1,27],
"3/2/flank/rank-1":[0,39],
"3/2/path1":[-1,21],
"3/2/path1/vs3":[0,10],
"3/2/path1/lead-1":[0,9],
"3/2/path1/rank-1":[-1,21],
"3/2/barracks":[5,34],
"3/2/barracks/vs3":[-1,9],
"3/2/barracks/lead-1":[2,19],
"3/2/barracks/rank-1":[5,34],
"3/2/defend":[0,32],
"3/2/defend/vs3":[0,13],
"3/2/defend/lead-1":[0,21],
"3/2/defend/rank-1":[0,32],
"3/3/path2":[3,34],
"3/3/path2/vs2":[0,7],
"3/3/path2/lead1":[0,12],
"3/3/path2/rank-1":[3,34],
"3/3/barracks":[-1.5,49],
"3/3/barracks/vs2":[0,6],
"3/3/barracks/lead1":[1,15],
"3/3/barracks/rank-1":[-1.5,49],
"3/3/alternate/vs2":[0,9],
"3/3/flank":[-3,59],
"3/3/flank/vs2":[0,11],
"3/3/flank/lead1":[-2,20],
"3/3/flank/rank-1":[-3,59],
"3/1/path2/vs6":[0,11],
"3/1/basic/vs6":[0,13],
"3/1/unit6":[2.5,39],
"3/1/unit6/vs6":[2,12],
"3/1/unit6/lead1":[1.5,19],
"3/1/unit6/rank-1":[2,11],
"3/1/barracks/vs6":[0,9],
"3/6/barracks/vs1":[-1,14],
"3/6/barracks/lead-1":[-1.5,27],
"3/6/combine/vs1":[-2,10],
"3/6/combine/lead-1":[-1,17],
"3/6/defend":[-6,52],
"3/6/defend/vs1":[-1,11],
"3/6/defend/lead-1":[-1,16],
"3/6/defend/rank-1":[-6,52],
"3/6/path2":[1.5,22],
"3/6/path2/vs1":[1,2],
"3/6/path2/lead-1":[0.5,7],
"3/6/path2/rank-1":[1.5,22],
"3/6/path2/lead1":[0,9],
"3/6/defend/lead1":[-3,26],
"3/6/unit9/vs1":[-3,8],
"3/6/unit6":[-1.5,54],
"3/6/unit6/vs1":[-1,9],
"3/6/unit6/lead1":[0,27],
"3/6/unit6/rank0":[0,2],
"3/1/path2/lead-1":[1,13],
"3/1/unit6/lead-1":[1,13],
"3/1/barracks/lead-1":[0,13],
"3/4/unit7/vs3":[0,8],
"3/4/combine/vs3":[0,7],
"3/4/flank/vs3":[-1,2],
"3/4/defend":[-2,55],
"3/4/defend/vs3":[-1,12],
"3/4/defend/lead0":[0,14],
"3/4/defend/rank-1":[-2,55],
"3/3/defend":[-1.5,63],
"3/3/defend/vs4":[-1,10],
"3/3/defend/lead0":[1.5,13],
"3/3/defend/rank-1":[-1.5,63],
"3/3/basic/vs4":[-1,8],
"3/3/basic/lead0":[1.5,11],
"3/3/barracks/vs4":[1,5],
"3/3/barracks/lead0":[0.5,12],
"3/3/path0":[0,23],
"3/3/path0/vs4":[0,2],
"3/3/path0/lead0":[-1,7],
"3/3/path0/rank-1":[0,23],
"3/7/basic/vs1":[0,5],
"3/7/unit6":[1,41],
"3/7/unit6/vs1":[0,4],
"3/7/unit6/lead-1":[1,20],
"3/7/unit6/rank3":[1,40],
"3/7/path1/vs1":[0,4],
"3/7/combine":[2,70],
"3/7/combine/vs1":[1,9],
"3/7/combine/lead-1":[-1,32],
"3/7/combine/rank-1":[2,70],
"3/1/unit6/vs7":[-1,7],
"3/1/unit6/rank0":[-1,13],
"3/1/path1":[-2,29],
"3/1/path1/vs7":[0,3],
"3/1/path1/lead1":[-2,13],
"3/1/path1/rank-1":[-2,29],
"3/1/defend":[-4.5,51],
"3/1/defend/vs7":[-1,9],
"3/1/defend/lead1":[0.5,28],
"3/1/defend/rank-1":[-4.5,51],
"3/1/unit8":[-7,43],
"3/1/unit8/vs7":[-1,3],
"3/1/unit8/lead1":[-2,23],
"3/1/unit8/rank-1":[-8,33],
"3/0/unit9":[-3.5,57],
"3/0/unit9/vs2":[0,8],
"3/0/unit9/lead-1":[3,6],
"3/0/unit9/rank-1":[-2,50],
"3/0/path2/vs2":[2,9],
"3/0/unit8/vs2":[1,9],
"3/0/unit8/lead-1":[0,11],
"3/0/powers/vs2":[0,5],
"3/2/combine":[2,37],
"3/2/combine/vs0":[0,9],
"3/2/combine/lead1":[-1,10],
"3/2/combine/rank-1":[2,37],
"3/2/unit7":[4,45],
"3/2/unit7/vs0":[2,11],
"3/2/unit7/lead1":[-1,12],
"3/2/unit7/rank1":[0,4],
"3/2/flank/vs0":[-1,12],
"3/2/flank/lead1":[-1,5],
"3/2/unit8":[-1,30],
"3/2/unit8/vs0":[-1,12],
"3/2/unit8/lead1":[-1,9],
"3/2/unit8/rank-1":[-1,30],
"3/3/powers":[-1,52],
"3/3/powers/vs6":[0,5],
"3/3/powers/lead-1":[0,25],
"3/3/powers/rank-1":[-1,52],
"3/3/unit6":[-10,63],
"3/3/unit6/vs6":[-6,6],
"3/3/unit6/lead-1":[-5,26],
"3/3/unit6/rank-1":[-12,34],
"3/3/path2/vs6":[0,4],
"3/3/path2/lead-1":[2,19],
"3/3/unit8":[-6,57],
"3/3/unit8/vs6":[0,7],
"3/3/unit8/lead-1":[-1.5,28],
"3/3/unit8/rank3":[1,33],
"3/6/alternate":[1,63],
"3/6/alternate/vs3":[0,8],
"3/6/alternate/lead1":[3,33],
"3/6/alternate/rank-1":[1,63],
"3/6/powers":[-1,49],
"3/6/powers/vs3":[-1,5],
"3/6/powers/lead1":[1,24],
"3/6/powers/rank-1":[-1,49],
"3/6/path1/vs3":[0,4],
"3/6/path1/lead1":[0,9],
"3/6/unit7":[0,48],
"3/6/unit7/vs3":[1,6],
"3/6/unit7/lead1":[1,22],
"3/6/unit7/rank3":[0,48],
"3/6/alternate/lead-1":[-2,22],
"3/6/powers/lead-1":[-2,18],
"3/6/path1/lead-1":[-2,8],
"3/6/unit7/lead-1":[0,16],
"3/3/powers/lead1":[-1,18],
"3/3/unit6/lead1":[-2,22],
"3/3/unit8/lead1":[-5.5,18],
"3/4/basic/vs5":[0,6],
"3/4/alternate":[-1,45],
"3/4/alternate/vs5":[0,4],
"3/4/alternate/lead1":[1,19],
"3/4/alternate/rank-1":[-1,45],
"3/4/unit7/vs5":[0,3],
"3/4/unit7/lead1":[0,20],
"3/4/unit7/rank3":[-0.5,29],
"3/4/barracks/vs5":[1,7],
"3/5/unit9":[-3,44],
"3/5/unit9/vs4":[0,4],
"3/5/unit9/lead-1":[-2,22],
"3/5/unit9/rank-1":[-3,44],
"3/5/path0":[0,25],
"3/5/path0/vs4":[-1,3],
"3/5/path0/lead-1":[0,13],
"3/5/path0/rank-1":[0,25],
"3/5/path1":[1,21],
"3/5/path1/vs4":[0,2],
"3/5/path1/lead-1":[1,14],
"3/5/path1/rank-1":[1,21],
"3/5/powers":[-3,30],
"3/5/powers/vs4":[-1,4],
"3/5/powers/lead-1":[-2,18],
"3/5/powers/rank-1":[-3,30],
"3/5/unit9/lead0":[0,8],
"3/5/path0/lead0":[0,4],
"3/5/path1/lead0":[0,3],
"3/5/powers/lead0":[-1,7],
"3/4/alternate/lead0":[-2,10],
"3/4/barracks/lead0":[-3.5,13],
"3/3/powers/vs1":[-1,11],
"3/3/powers/lead0":[0,9],
"3/3/alternate/vs1":[0,12],
"3/3/alternate/lead0":[1,13],
"3/3/defend/vs1":[-1,12],
"3/3/unit7":[-14,58],
"3/3/unit7/vs1":[-6,14],
"3/3/unit7/lead0":[-3,15],
"3/3/unit7/rank0":[-12,44],
"3/1/barracks/vs3":[-0.5,18],
"3/1/barracks/lead0":[-2,13],
"3/1/powers":[-1.5,52],
"3/1/powers/vs3":[0.5,14],
"3/1/powers/lead0":[0,16],
"3/1/powers/rank-1":[-1.5,52],
"3/1/path1/vs3":[-1,13],
"3/1/path1/lead0":[0,10],
"3/1/unit7":[-11,42],
"3/1/unit7/vs3":[-3,14],
"3/1/unit7/lead0":[-4,10],
"3/1/unit7/rank-1":[-11,42],
"3/4/unit7/vs0":[-1.5,4],
"3/4/unit7/lead-1":[-1,6],
"3/4/powers":[-5.5,44],
"3/4/powers/vs0":[-3,6],
"3/4/powers/lead-1":[-1.5,11],
"3/4/powers/rank-1":[-5.5,44],
"3/4/unit8":[-6,31],
"3/4/unit8/vs0":[0,4],
"3/4/unit8/lead-1":[-1,10],
"3/4/unit8/rank3":[0,2],
"3/4/unit9/vs0":[-4,6],
"3/4/unit9/lead-1":[-2,13],
"3/0/unit6":[-2.5,30],
"3/0/unit6/vs4":[-0.5,2],
"3/0/unit6/lead1":[-1.5,18],
"3/0/unit6/rank3":[-0.5,2],
"3/0/flank/vs4":[-1.5,5],
"3/0/flank/lead1":[-5.5,43],
"3/0/unit9/vs4":[0,3],
"3/0/unit9/lead1":[-4.5,43],
"3/0/path2/vs4":[0.5,4],
"3/0/path2/lead1":[4.5,44],
"3/6/alternate/vs5":[0,10],
"3/6/alternate/lead0":[0,8],
"3/6/defend/vs5":[0,5],
"3/6/defend/lead0":[-2,10],
"3/6/path1/vs5":[0,7],
"3/6/unit7/vs5":[0,9],
"3/6/unit7/lead0":[-1,10],
"3/5/flank/vs6":[0,6],
"3/5/flank/lead0":[-1,3],
"3/5/unit9/vs6":[0,17],
"3/5/basic":[-1,40],
"3/5/basic/vs6":[-1,14],
"3/5/basic/lead0":[-1,11],
"3/5/basic/rank1":[-1,40],
"3/5/powers/vs6":[0,9],
"3/7/unit8":[-10,51],
"3/7/unit8/vs3":[0,5],
"3/7/unit8/lead1":[-1,20],
"3/7/unit8/rank-1":[-10,51],
"3/7/defend":[-1,49],
"3/7/defend/vs3":[0,7],
"3/7/defend/lead1":[0,18],
"3/7/defend/rank-1":[-1,49],
"3/7/path1/vs3":[0,11],
"3/7/path1/lead1":[0,18],
"3/7/barracks":[1,50],
"3/7/barracks/vs3":[0,7],
"3/7/barracks/lead1":[1,19],
"3/7/barracks/rank-1":[1,50],
"3/3/unit7/vs7":[0,7],
"3/3/unit7/lead-1":[-7,31],
"3/3/powers/vs7":[0,7],
"3/3/unit8/vs7":[0,11],
"3/3/defend/vs7":[0,9],
"3/3/defend/lead-1":[-3,32],
"3/6/alternate/vs0":[1,8],
"3/6/defend/vs0":[0,7],
"3/6/unit9/vs0":[0,6],
"3/6/unit9/lead-1":[0.5,16],
"3/6/barracks/vs0":[0,13],
"3/0/flank/vs6":[0,6],
"3/0/unit7/vs6":[0,8],
"3/0/unit7/lead1":[-2,35],
"3/0/unit9/vs6":[-1,12],
"3/0/barracks/vs6":[0,4],
"3/4/combine/vs7":[0,11],
"3/4/combine/lead1":[0,19],
"3/4/unit6":[-1.5,51],
"3/4/unit6/vs7":[0,11],
"3/4/unit6/lead1":[-0.5,21],
"3/4/unit6/rank0":[0,36],
"3/4/unit9/vs7":[1,9],
"3/4/unit9/rank-1":[-2,31],
"3/4/unit8/vs7":[-3,8],
"3/4/unit8/lead1":[-3,13],
"3/4/unit8/rank-1":[-6,27],
"3/7/powers":[0,46],
"3/7/powers/vs4":[-1,10],
"3/7/powers/lead-1":[0,24],
"3/7/powers/rank-1":[0,46],
"3/7/basic/vs4":[0,9],
"3/7/barracks/vs4":[-1,6],
"3/7/barracks/lead-1":[-1,24],
"3/7/defend/vs4":[0,10],
"3/7/defend/lead-1":[-1,21],
"3/5/path0/vs3":[0,8],
"3/5/unit9/vs3":[-1,4],
"3/5/unit8/vs3":[-2,5],
"3/5/flank/vs3":[0,7],
"3/3/path1/vs5":[-1,3],
"3/3/flank/vs5":[-1,8],
"3/3/path0/vs5":[0,6],
"3/3/path0/lead1":[-1,6],
"3/3/path2/vs5":[0,6],
"3/3/path1/lead-1":[-1,5],
"3/3/flank/lead-1":[1,24],
"3/3/path0/lead-1":[2,10],
"3/5/path0/lead1":[0,8],
"3/5/unit9/lead1":[-1,14],
"3/5/unit8/lead1":[-3,12],
"3/5/flank/lead1":[0,11],
"3/2/alternate":[1,32],
"3/2/alternate/vs6":[0,4],
"3/2/alternate/lead-1":[1,18],
"3/2/alternate/rank-1":[1,32],
"3/2/unit6":[-1,30],
"3/2/unit6/vs6":[0,3],
"3/2/unit6/lead-1":[0,18],
"3/2/unit6/rank3":[-1,25],
"3/2/unit8/vs6":[0,3],
"3/2/unit8/lead-1":[0,17],
"3/2/path2":[1,26],
"3/2/path2/vs6":[1,7],
"3/2/path2/lead-1":[1,19],
"3/2/path2/rank-1":[1,26],
"3/6/combine/vs2":[0,6],
"3/6/unit8/vs2":[2,6],
"3/6/unit7/vs2":[0,1],
"3/6/path0":[2,49],
"3/6/path0/vs2":[0,5],
"3/6/path0/lead1":[2,26],
"3/6/path0/rank-1":[2,49],
"3/0/unit6/vs1":[0,6],
"3/0/unit6/lead0":[-1,7],
"3/0/unit6/rank0":[1,13],
"3/0/unit9/vs1":[0,6],
"3/0/unit9/lead0":[-2,8],
"3/0/defend":[1,52],
"3/0/defend/vs1":[1,5],
"3/0/defend/lead0":[-1,11],
"3/0/defend/rank-1":[1,52],
"3/0/combine/vs1":[1,10],
"3/0/combine/lead0":[1,3],
"3/1/flank/vs0":[0,8],
"3/1/flank/lead0":[0,9],
"3/1/barracks/vs0":[0,15],
"3/1/powers/vs0":[-1,12],
"3/1/unit9/vs0":[-2,12],
"3/1/unit9/lead0":[-1,11],
"3/1/unit7/vs0":[-2,10],
"3/1/unit7/lead1":[-1,14],
"3/1/basic/vs0":[1,8],
"3/1/path1/vs0":[0,6],
"3/0/unit6/lead-1":[0,5],
"3/0/combine/lead-1":[3,14],
"3/0/unit7/vs1":[-1,6],
"3/0/alternate/vs1":[2,16],
"3/0/alternate/lead-1":[2,12],
"1/7/flank/vs0":[1,22],
"1/7/defend/vs0":[-2,32],
"1/7/basic/vs0":[-1,20],
"1/0/combine/vs7":[1,18],
"1/0/unit9/vs7":[-11,23],
"1/1/alternate/vs6":[-1,26],
"1/1/powers/vs6":[-5,18],
"1/1/unit7/vs6":[-17,33],
"1/6/path2/vs1":[3,11],
"1/6/unit6/vs1":[-2,18],
"1/1/unit8/vs6":[0,23],
"1/1/unit8/rank0":[0,15],
"1/2/basic/vs5":[0,25],
"1/5/combine/vs2":[0,16],
"1/3/path2/vs4":[-1,16],
"1/3/combine/lead0":[-1,95],
"1/3/path0/lead0":[3,81],
"1/4/unit9/vs3":[-5.5,24],
"1/4/unit8/rank1":[0,3],
"1/4/alternate/vs3":[4,18],
"1/4/unit9/lead1":[-3,11],
"1/4/alternate/lead1":[1,5],
"1/7/path0/vs1":[-2,20],
"1/1/barracks/vs7":[-1,17],
"1/1/basic/vs7":[-2,17],
"1/1/path0/vs7":[-1,14],
"1/2/barracks/vs0":[2,18],
"1/2/combine/vs0":[1,25],
"1/2/combine/lead-1":[-2,27],
"1/2/unit9/lead-1":[-1,21],
"1/0/unit7/vs2":[0,16],
"1/3/path1/vs6":[-2,21],
"1/6/path0/vs3":[-2,16],
"1/6/basic/vs3":[1,17],
"1/6/basic/lead1":[-3,84],
"1/4/barracks/vs5":[-1,23],
"1/4/path1/vs5":[-2,11],
"1/5/combine/vs4":[1,25],
"1/5/flank/vs4":[-2,26],
"1/5/alternate/vs4":[-1,27],
"1/7/path1/vs2":[0,10],
"1/2/flank/vs7":[0,28],
"1/2/unit9/vs7":[0,19],
"1/3/unit7/vs1":[-4.5,14],
"1/3/barracks/vs1":[-3.5,27],
"1/1/unit7/vs3":[-17,28],
"1/1/path0/vs3":[0,20],
"1/4/flank/vs0":[-2,15],
"1/4/alternate/vs0":[-2.5,28],
"1/0/defend/vs4":[-0.5,28],
"1/5/flank/vs6":[-2,25],
"1/5/barracks/vs6":[-2,29],
"1/6/path1/vs5":[-2,12],
"1/7/combine/vs3":[0,26],
"1/7/unit9/vs3":[-1,26],
"1/3/alternate/vs7":[0,14],
"1/7/combine/lead1":[0,13],
"1/4/path0/vs2":[-3,12],
"1/2/defend/vs4":[1.5,20],
"1/2/unit7/vs4":[0,19],
"1/2/unit9/lead1":[0,12],
"1/2/defend/lead1":[-3,15],
"1/2/unit7/lead1":[0,9],
"1/2/basic/lead1":[0,12],
"1/4/defend/vs2":[0,23],
"1/4/barracks/vs2":[-2,20],
"1/5/barracks/vs1":[1,18],
"1/5/unit7/vs1":[1,25],
"1/6/flank/vs0":[0,26],
"1/6/alternate/vs0":[2,19],
"1/7/defend/vs4":[-1,18],
"1/7/unit7/vs4":[-7,26],
"1/4/unit9/vs7":[-4,15],
"1/4/defend/vs7":[-1,18],
"1/4/unit7/vs7":[1,30],
"1/4/powers/lead1":[-1,6],
"1/7/defend/lead-1":[0,19],
"1/7/unit7/lead-1":[-1,15],
"1/7/path0/lead-1":[-3,19],
"1/5/path2/vs3":[1,20],
"1/3/barracks/vs5":[-6,18],
"1/3/path0/vs5":[-3,18],
"1/3/unit7/vs5":[-9,20],
"1/5/defend/lead1":[1,3],
"1/5/path2/lead1":[1,3],
"1/5/barracks/lead1":[2,6],
"1/5/unit8/lead1":[0,5],
"1/6/alternate/vs2":[-1,20],
"1/6/basic/vs2":[-1,23],
"1/2/unit8/lead0":[-4,93],
"1/2/powers/vs6":[0,14],
"1/2/combine/vs6":[0,21],
"1/2/powers/lead-1":[-2,23],
"1/2/defend/vs6":[1,26],
"1/2/defend/lead-1":[1,26],
"1/7/alternate/vs5":[0,18],
"1/6/basic/vs4":[-2,19],
"1/6/unit9/vs4":[0,29],
"1/4/unit6/rank1":[0,9],
"1/4/path1/vs6":[-2.5,21],
"1/4/path1/lead-1":[-1.5,23],
"1/0/basic/vs3":[1.5,27],
"1/0/defend/vs3":[0.5,13],
"1/0/alternate/vs3":[-1,17],
"1/3/combine/vs0":[1.5,20],
"1/1/path1/vs2":[0,13],
"1/1/unit8/vs2":[-1,12],
"1/2/flank/vs1":[-1,22],
"1/2/unit6/vs1":[0,24],
"1/2/combine/vs1":[-2,20],
"1/7/alternate/vs6":[4,24],
"1/7/unit8/vs6":[-9,20],
"1/6/basic/vs7":[-2,27],
"1/6/unit6/vs7":[-5,21],
"1/7/alternate/lead-1":[0,13],
"1/7/unit8/lead-1":[-7,14],
"1/0/flank/lead1":[-1,56],
"1/0/path1/vs5":[-1,10],
"1/0/unit8/vs5":[-1,28],
"1/5/barracks/vs0":[-4,26],
"1/5/barracks/lead-1":[-2,21],
"1/5/unit7/lead-1":[-2,14],
"1/5/flank/lead-1":[1,17],
"1/5/alternate/vs0":[3,28],
"1/1/alternate/vs4":[1,20],
"1/1/alternate/lead-1":[-3,29],
"1/1/defend/vs4":[-1,29],
"1/4/basic/vs1":[-1,22],
"1/2/defend/vs3":[-6,28],
"1/2/path2/vs3":[-1,13],
"1/3/unit7/vs2":[-21,24],
"1/3/flank/vs2":[2,22],
"1/3/basic/vs2":[-2,14],
"2/7/unit7/vs1":[-1,8],
"2/7/unit6/vs1":[1,8],
"2/7/unit6/lead1":[1,17],
"2/1/defend/vs7":[1,12],
"2/1/path2/vs7":[0,7],
"2/1/unit8/lead-1":[0.5,24],
"2/1/path2/lead0":[0,16],
"2/1/unit8/lead0":[-5,17],
"2/7/unit8/lead0":[-1,5],
"2/7/path0/lead0":[0,15],
"2/2/unit6/vs0":[0,19],
"2/2/flank/vs0":[0,7],
"2/2/flank/lead-1":[3,34],
"2/2/alternate/vs0":[0,9],
"2/0/unit8/vs2":[-1,12],
"2/0/alternate/vs2":[0,9],
"2/0/flank/vs2":[0,12],
"2/0/powers/vs2":[0,9],
"2/3/unit6":[-19,75],
"2/3/unit6/vs6":[-6,7],
"2/3/unit6/lead0":[-4,18],
"2/3/unit6/rank-1":[-19,55],
"2/3/powers/vs6":[-2,13],
"2/3/powers/lead0":[0,16],
"2/3/basic/vs6":[-1,7],
"2/3/basic/lead0":[-2,10],
"2/3/defend/lead0":[-3,16],
"2/6/alternate/vs3":[0,7],
"2/6/alternate/lead0":[0,12],
"2/6/barracks/vs3":[1,10],
"2/6/unit6/vs3":[0,15],
"2/6/path2/vs3":[0,7],
"2/6/path2/lead0":[-1,11],
"2/6/alternate/lead1":[-1,29],
"2/3/unit6/lead-1":[-16,47],
"2/4/powers/vs5":[-2,14],
"2/4/defend/vs5":[-4,15],
"2/5/powers/vs4":[1,7],
"2/5/barracks/vs4":[0,14],
"2/5/unit7/lead0":[1,12],
"2/5/defend/vs4":[1,8],
"2/5/powers/lead0":[0,10],
"2/4/unit9/lead0":[-1,8],
"2/4/unit8/lead0":[0.5,8],
"2/4/powers/lead0":[-2,12],
"2/7/defend/vs2":[0,12],
"2/7/defend/lead1":[0,26],
"2/7/alternate/vs2":[0,12],
"2/7/alternate/lead1":[0,21],
"2/2/unit9/vs7":[0,12],
"2/2/unit9/lead-1":[-1,43],
"2/2/combine/vs7":[0,10],
"2/2/path2/vs7":[0,10],
"2/3/combine/vs1":[0,10],
"2/3/combine/lead0":[-1,10],
"2/3/unit6/vs1":[-1,10],
"2/3/unit6/rank2":[0,10],
"2/3/path0/vs1":[-1,8],
"2/3/path0/lead0":[-2,7],
"2/3/unit8/lead0":[-1,11],
"2/1/barracks/vs3":[1.5,13],
"2/1/barracks/lead0":[2,14],
"2/1/unit8/vs3":[-1.5,13],
"2/1/powers/vs3":[1,4],
"2/1/powers/lead0":[-1,16],
"2/1/path2/vs3":[3,7],
"2/3/unit6/rank3":[0,10],
"2/0/basic/vs4":[1,9],
"2/0/basic/lead-1":[1.5,9],
"2/0/unit6":[-5,85],
"2/0/unit6/vs4":[1,10],
"2/0/unit6/lead-1":[-0.5,7],
"2/0/unit6/rank2":[1,9],
"2/0/alternate/vs4":[-2,10],
"2/0/alternate/lead-1":[-1.5,10],
"2/0/powers/vs4":[1,14],
"2/0/powers/lead-1":[-1.5,10],
"2/4/powers/vs0":[1,8],
"2/4/unit8/vs0":[-1,7],
"2/4/unit8/rank3":[0,2],
"2/5/unit6/vs6":[0,17],
"2/5/unit6/lead1":[-1,39],
"2/5/unit6/rank3":[0,13],
"2/5/unit8":[-8,66],
"2/5/unit8/vs6":[-1,11],
"2/5/unit8/lead1":[-3,22],
"2/5/unit8/rank-1":[-8,56],
"2/6/alternate/vs5":[0,11],
"2/6/combine/vs5":[0,7],
"2/6/barracks/vs5":[0,6],
"2/6/barracks/lead-1":[0,10],
"2/7/alternate/vs3":[0,9],
"2/7/unit6/vs3":[0,6],
"2/7/basic/vs3":[0,14],
"2/3/path2/vs7":[0,7],
"2/3/unit6/vs7":[0,14],
"2/3/unit9/vs7":[0,5],
"2/3/barracks/vs7":[0,8],
"2/3/defend/vs7":[0,12],
"2/2/powers/vs4":[0,8],
"2/2/defend/vs4":[0,8],
"2/2/flank/vs4":[0,13],
"2/2/unit7/vs4":[2,11],
"2/2/unit7/rank0":[0,10],
"2/4/unit6/vs2":[-2,8],
"2/4/flank/vs2":[0,6],
"2/4/flank/lead-1":[0,20],
"2/4/basic/vs2":[2.5,9],
"2/4/basic/lead-1":[1.5,20],
"2/4/basic/rank2":[2.5,5],
"2/5/unit9/vs1":[0,8],
"2/5/unit9/lead0":[-4,12],
"2/5/alternate/lead0":[1,10],
"2/5/unit8/vs1":[0,10],
"2/5/unit8/lead0":[-1,14],
"2/1/powers/vs5":[0,11],
"2/1/basic":[0,67],
"2/1/basic/vs5":[0,8],
"2/1/basic/lead0":[0,12],
"2/1/basic/rank1":[0,67],
"2/1/path2/vs5":[0,12],
"2/1/basic/lead1":[-1,25],
"2/1/unit7/vs5":[0,6],
"2/1/unit7/lead1":[-6,21],
"2/1/unit9/vs5":[0,8],
"2/5/unit8/lead-1":[-4,30],
"2/5/unit6/vs1":[0,13],
"2/5/unit6/rank1":[0,10],
"2/6/unit9/vs0":[-1,21],
"2/6/flank/vs0":[0,11],
"2/6/flank/lead0":[0,14],
"2/0/flank/lead0":[-1.5,15],
"2/6/path1/vs0":[0,13],
"2/6/path1/lead-1":[0,11],
"2/6/unit9/lead-1":[0,20],
"2/7/unit8/vs4":[-5,8],
"2/7/unit9":[-15,64],
"2/7/unit9/vs4":[-1,7],
"2/7/unit9/lead-1":[-9,29],
"2/7/unit9/rank-1":[-15,64],
"2/4/alternate/vs7":[1,10],
"2/4/unit8/vs7":[2,10],
"2/5/unit6/vs3":[0,14],
"2/5/alternate/vs3":[-2,7],
"2/5/path1/vs3":[0,13],
"2/5/path1/lead1":[0,22],
"2/5/unit8/vs3":[-4,6],
"2/3/flank/vs5":[0,16],
"2/3/path1/vs5":[1,5],
"2/3/path0/vs5":[0,8],
"2/6/unit8/vs2":[2,11],
"2/6/powers":[2,65],
"2/6/powers/vs2":[3,12],
"2/6/powers/lead1":[1,34],
"2/6/powers/rank-1":[2,65],
"2/6/defend/vs2":[1,4],
"2/2/basic/vs6":[-1,12],
"2/2/unit7/vs6":[1,12],
"2/2/unit8":[-2,54],
"2/2/unit8/vs6":[0,10],
"2/2/unit8/lead-1":[-1,34],
"2/2/unit8/rank-1":[-2,54],
"2/2/flank/vs6":[2,11],
"2/2/alternate/vs6":[0,7],
"2/0/barracks/vs1":[1,13],
"2/0/flank/vs1":[0,8],
"2/1/unit7/vs0":[-1,10],
"2/1/unit6/vs0":[-1,16],
"2/1/unit6/lead-1":[0,31],
"2/1/path0/vs0":[1,7],
"2/1/unit8/vs0":[1,7],
"2/7/unit7/vs5":[-2,8],
"2/7/barracks/vs5":[0,14],
"2/7/barracks/lead1":[-2,23],
"2/7/unit8/vs5":[-5,10],
"2/5/path2/vs7":[0,13],
"2/5/flank/vs7":[0,11],
"2/5/barracks/vs7":[0,10],
"2/5/path2/lead1":[-2,36],
"2/5/defend/lead1":[0,26],
"2/6/path0/vs4":[4,9],
"2/6/basic/vs4":[0.5,9],
"2/6/basic/lead1":[3,35],
"2/6/unit7/vs4":[0,8],
"2/4/unit8/vs6":[0.5,14],
"2/4/basic/vs6":[0,5],
"2/4/path1/vs6":[0,8],
"2/6/unit9/vs4":[-1,10],
"2/6/defend/vs4":[-1,14],
"2/0/unit6/vs3":[2,12],
"2/0/unit6/lead1":[-3,63],
"2/0/unit6/rank-1":[-6,75],
"2/0/combine/vs3":[-2,12],
"2/0/unit8/vs3":[0,5],
"2/3/unit6/vs0":[1,10],
"2/3/basic/vs0":[0.5,12],
"2/3/path2/vs0":[-1,9],
"2/3/defend/vs0":[-0.5,8],
"2/0/path0/vs3":[0,1],
"2/1/alternate/vs-1":[0,2],
"2/1/basic/vs-1":[0,1],
"2/1/basic/lead-1":[1,30],
"2/1/defend/vs-1":[0,2],
"2/1/unit8/vs-1":[0,1],
"2/2/basic/vs1":[0,11],
"2/2/basic/lead1":[-2,17],
"2/2/unit9/vs1":[0,8],
"2/1/basic/vs2":[0,10],
"2/1/defend/vs2":[0,14],
"2/1/unit8/vs2":[0,8],
"2/7/unit9/vs6":[-3,9],
"2/7/path0/vs6":[-2,12],
"2/6/unit8/vs7":[1,9],
"2/6/unit8/rank0":[0,4],
"2/6/path2/vs7":[0,7],
"2/6/path0/vs7":[-1,11],
"2/0/unit7/vs5":[-2,9],
"2/0/unit6/vs5":[0,15],
"2/0/flank/vs5":[0,17],
"2/5/powers/vs0":[0,8],
"2/5/basic/vs0":[-4,17],
"2/5/unit9/vs0":[-4,12],
"2/1/unit7/vs4":[-4,12],
"2/1/unit7/lead0":[-8,20],
"2/1/unit6/vs4":[0,12],
"2/1/unit6/lead0":[-0.5,18],
"2/1/alternate/vs4":[0,10],
"2/4/combine/vs1":[-1,10],
"2/4/defend/vs1":[0,14],
"2/4/path0/vs1":[0,6],
"2/4/path0/lead0":[0,3],
"2/4/defend/lead-1":[0,30],
"2/4/path0/lead-1":[-1,21],
"2/1/alternate/lead1":[0,16],
"2/2/combine/vs3":[4,17],
"2/2/combine/lead1":[4,28],
"2/2/alternate/vs3":[0,6],
"2/2/powers/vs3":[-1,7],
"2/2/unit6/vs3":[0,10],
"2/3/powers/vs2":[0,12],
"2/3/unit8/vs2":[2,14],
"2/3/unit9/vs2":[-3,9],
"2/7/unit8/vs0":[-6,11],
"2/7/unit7/vs0":[-1,13],
"2/0/path1/vs7":[-1,5],
"2/1/unit6/vs6":[-2,11],
"2/1/unit6/rank-1":[-3,31],
"2/1/basic/vs6":[-2,10],
"2/1/unit9/vs6":[-3,12],
"2/1/defend/vs6":[-3,10],
"2/6/unit8/vs1":[-1,9],
"2/2/alternate/vs5":[0,12],
"2/2/flank/vs5":[0,8],
"2/2/unit8/vs5":[0,8],
"2/2/combine/vs5":[0,6],
"2/5/powers/vs2":[0,7],
"2/5/unit9/vs2":[0,11],
"2/5/unit9/lead1":[-3,28],
"2/5/path1/vs2":[0,5],
"2/5/unit6/vs2":[-1,11],
"2/5/unit6/rank-1":[-1,11],
"2/3/unit7/vs4":[-2,9],
"2/3/defend/vs4":[-3,12],
"2/3/barracks/vs4":[1,8],
"2/4/unit8/vs3":[-1,6],
"2/4/unit7/vs3":[-1,12],
"2/4/unit7/rank-1":[3.5,13],
"2/4/powers/vs3":[0,14],
"2/4/unit8/rank2":[0,3],
"1/3/unit9/vs7":[-1,17],
"1/3/combine/vs7":[0,26],
"1/3/path0/vs7":[0,18],
"1/4/alternate/vs2":[1,17],
"1/4/basic/vs2":[-5,18],
"1/4/basic/rank2":[-1,6],
"1/2/alternate/vs4":[1,26],
"1/5/alternate/vs1":[-2,21],
"1/5/basic/vs1":[0,16],
"1/0/defend/vs6":[0,14],
"1/0/alternate/vs6":[0,20],
"1/7/powers/vs4":[-2,22],
"1/4/basic/vs7":[-2,12],
"1/5/alternate/vs3":[-3,21],
"1/5/path1/vs3":[2,16],
"1/2/alternate/vs6":[2,25],
"1/2/alternate/lead-1":[1,29],
"1/2/path1/vs6":[2,21],
"1/2/path1/lead-1":[-1,18],
"1/0/flank/vs1":[0,20],
"1/1/unit8/vs0":[-5,18],
"1/1/combine/vs0":[4,32],
"1/7/combine/vs5":[-1,20],
"1/7/unit9/vs5":[-12,26],
"1/5/unit8/vs7":[0,23],
"1/5/basic/vs7":[0,24],
"1/6/unit7/vs4":[0,14],
"1/4/unit7/vs6":[-6.5,15],
"1/6/unit7/rank2":[1,8],
"1/0/combine/lead-1":[-1,4],
"1/0/path2/vs3":[1.5,22],
"1/0/path2/lead-1":[2,6],
"1/0/unit8/vs3":[-2,20],
"1/0/unit8/lead-1":[1,2],
"1/3/unit8/lead1":[-5.5,10],
"1/3/combine/lead1":[0,8],
"1/3/defend/vs0":[4,20],
"1/2/powers/vs1":[0,12],
"1/2/path2/vs1":[1,26],
"1/2/alternate/vs1":[0,12],
"1/7/defend/vs6":[1,20],
"1/7/path0/vs6":[-6,24],
"1/6/flank/vs7":[3,15],
"1/6/unit9/vs7":[-4,13],
"1/0/path0/vs5":[-3,11],
"1/0/unit7/vs5":[-5,19],
"1/5/unit6/vs0":[0,20],
"1/5/unit8/vs0":[-9,15],
"1/5/unit6/lead-1":[-3,17],
"1/5/unit8/lead-1":[-9,18],
"1/4/powers/vs1":[0,19],
"1/2/path1/vs3":[-3,23],
"1/2/path1/lead1":[-2,14],
"1/2/combine/vs3":[1,21],
"1/2/combine/lead1":[1,11],
"1/2/unit7/vs3":[0,9],
"1/0/path2/vs7":[6,20],
"1/0/unit8/vs7":[-6,24],
"1/0/path0/vs7":[-1,13],
"1/1/basic/vs6":[-4,21],
"1/1/basic/lead-1":[-2,15],
"1/6/basic/vs1":[-2,21],
"1/6/combine/vs1":[-2,25],
"1/2/unit6/vs5":[0,18],
"1/5/path0/vs2":[0,14],
"1/5/alternate/vs2":[0,14],
"1/3/barracks/vs4":[-4,22],
"1/3/defend/vs4":[-1,14],
"1/4/flank/vs3":[-2.5,22],
"1/4/barracks/vs3":[-1,28],
"1/4/barracks/lead1":[-3,11],
"1/4/path0/vs3":[-1,12],
"1/7/combine/vs1":[-4,28],
"1/1/unit6/vs7":[-19,25],
"1/0/path1/vs2":[0,10],
"1/0/defend/vs2":[-2,17],
"1/2/unit8/vs0":[1,16],
"1/6/barracks/vs-1":[1,4],
"1/6/basic/vs-1":[0,2],
"1/6/combine/vs-1":[0,4],
"1/6/alternate/vs-1":[1,4],
"1/6/barracks/vs3":[3,21],
"1/5/unit6/vs4":[1,19],
"1/5/unit6/rank0":[0,26],
"1/5/unit9/vs4":[-2,11],
"1/5/barracks/vs4":[-5,19],
"1/7/combine/vs2":[0,16],
"1/7/alternate/vs2":[0,20],
"1/2/path1/vs7":[0,20],
"1/3/unit6/vs1":[0,23],
"1/3/unit6/lead1":[0,13],
"1/3/unit6/rank1":[0,37],
"1/3/path2/lead1":[2,9],
"1/1/flank/vs3":[-2,13],
"1/1/unit6/vs3":[1,16],
"1/4/unit6/vs0":[-6,22],
"1/4/unit8/vs0":[-3,23],
"1/0/barracks/vs4":[0,12],
"1/0/combine/vs4":[-3,21],
"1/0/defend/lead1":[-5,36],
"1/0/flank/vs4":[1,28],
"1/4/unit8/rank0":[0,1],
"1/5/unit8/vs6":[-4,15],
"1/6/barracks/vs5":[0,26],
"1/6/powers/vs5":[0,23],
"1/6/powers/lead0":[-5,64],
"3/7/path0":[-1,48],
"3/7/path0/vs4":[-2,11],
"3/7/path0/lead0":[-1,14],
"3/7/path0/rank-1":[-1,48],
"3/7/powers/lead0":[0,7],
"3/7/unit6/vs4":[0,5],
"3/7/unit6/lead0":[0,4],
"3/7/unit7/vs4":[0,5],
"3/7/unit7/lead0":[0,7],
"3/4/unit9/lead0":[-1,10],
"3/4/unit7/vs7":[0,9],
"3/4/defend/vs7":[0,11],
"3/4/combine/lead-1":[0,16],
"3/4/defend/lead-1":[0,12],
"3/7/path0/lead1":[1,13],
"3/7/powers/lead1":[0,15],
"3/7/unit6/lead1":[0,17],
"3/7/unit7/lead1":[0,18],
"3/5/path2":[-1,25],
"3/5/path2/vs3":[0,7],
"3/5/path2/lead1":[-1,9],
"3/5/path2/rank-1":[-1,25],
"3/5/basic/vs3":[0,6],
"3/5/basic/lead1":[0,10],
"3/3/powers/vs5":[0,6],
"3/3/unit7/vs5":[-1,4],
"3/3/unit7/rank-1":[-2,14],
"3/6/barracks/vs2":[-1,6],
"3/6/barracks/lead1":[-2,20],
"3/6/basic/vs2":[0,7],
"3/2/basic":[0,33],
"3/2/basic/vs6":[0,7],
"3/2/basic/lead-1":[0,23],
"3/2/basic/rank1":[0,31],
"3/2/powers":[1,32],
"3/2/powers/vs6":[0,1],
"3/2/powers/lead-1":[1,15],
"3/2/powers/rank-1":[1,32],
"3/2/path0":[1,23],
"3/2/path0/vs6":[0,2],
"3/2/path0/lead-1":[1,20],
"3/2/path0/rank-1":[1,23],
"3/2/defend/vs6":[0,4],
"3/0/basic":[1.5,55],
"3/0/basic/vs1":[0,8],
"3/0/basic/lead-1":[-1,8],
"3/0/basic/rank1":[2,33],
"3/0/powers/vs1":[1,6],
"3/1/unit9/lead1":[0,21],
"3/1/path0/vs0":[-2,8],
"3/1/path0/lead1":[0,11],
"3/1/path2/vs0":[0,5],
"3/1/path1/lead-1":[0,6],
"3/0/powers/lead1":[0,39],
"3/5/alternate":[-1,40],
"3/5/alternate/vs7":[0,11],
"3/5/alternate/lead-1":[0,21],
"3/5/alternate/rank-1":[-1,40],
"3/5/combine":[0,37],
"3/5/combine/vs7":[0,10],
"3/5/combine/lead-1":[0,14],
"3/5/combine/rank-1":[0,37],
"3/5/unit6":[-2,27],
"3/5/unit6/vs7":[0,10],
"3/5/unit6/lead-1":[0,15],
"3/5/unit6/rank3":[-2,24],
"3/5/basic/vs7":[0,9],
"3/5/basic/lead-1":[0,19],
"3/7/unit8/vs5":[0,12],
"3/7/barracks/vs5":[0,8],
"3/7/path2/vs5":[0,12],
"3/7/path2/lead1":[0,17],
"3/7/unit9":[-6,47],
"3/7/unit9/vs5":[0,10],
"3/7/unit9/lead1":[0,16],
"3/7/unit9/rank-1":[-6,47],
"3/0/combine/vs3":[1,15],
"3/0/unit8/vs3":[-1,7],
"3/0/alternate/vs3":[2,7],
"3/3/defend/vs0":[1.5,11],
"3/3/defend/lead1":[0,18],
"3/3/unit7/vs0":[-2,9],
"3/3/unit7/lead1":[-4,12],
"3/3/path0/vs0":[1,5],
"3/3/alternate/lead-1":[-2,24],
"3/7/barracks/vs6":[1,6],
"3/7/unit9/vs6":[-1,8],
"3/7/unit9/lead-1":[-5,22],
"3/6/alternate/vs7":[0,13],
"3/6/flank":[-2,56],
"3/6/flank/vs7":[-1,12],
"3/6/flank/lead1":[-1,33],
"3/6/flank/rank-1":[-2,56],
"3/6/powers/vs7":[1,8],
"3/1/unit8/vs4":[-3,14],
"3/1/unit8/lead0":[-2,7],
"3/1/basic/lead0":[-2,13],
"3/1/unit6/vs4":[0,7],
"3/1/unit6/lead0":[0,7],
"3/1/unit6/rank3":[1.5,15],
"3/4/unit7/vs1":[0,9],
"3/4/powers/vs1":[0,10],
"3/4/powers/lead0":[-3,12],
"3/2/path0/vs3":[0,11],
"3/2/unit7/vs3":[1,12],
"3/2/unit7/lead-1":[4,26],
"3/2/unit7/rank0":[4,37],
"3/2/unit8/vs3":[0,9],
"3/3/powers/vs2":[-1,13],
"3/3/path1/vs2":[0,5],
"3/3/unit9/vs2":[0,12],
"3/7/unit8/vs0":[-7,14],
"3/7/unit8/lead-1":[-9,20],
"3/7/unit9/vs0":[-4,9],
"3/7/flank":[0,52],
"3/7/flank/vs0":[0,7],
"3/7/flank/lead-1":[0,29],
"3/7/flank/rank-1":[0,52],
"3/7/path1/vs0":[-1,12],
"3/0/powers/vs7":[1,12],
"3/0/unit8/vs7":[-1,10],
"3/0/unit7/vs7":[2,13],
"3/0/combine/vs7":[0,8],
"3/0/unit9/vs7":[-2,10],
"3/0/path0":[-1,6],
"3/0/path0/vs7":[0,1],
"3/0/path0/lead1":[-1,5],
"3/0/path0/rank-1":[-1,6],
"3/1/unit8/vs6":[1,9],
"3/1/unit8/rank3":[1,10],
"3/1/combine":[0,55],
"3/1/combine/vs6":[2,12],
"3/1/combine/lead1":[-3,21],
"3/1/combine/rank-1":[0,55],
"3/1/flank/vs6":[2,10],
"3/6/alternate/vs1":[-2,12],
"3/6/basic/vs1":[-2,6],
"3/6/basic/lead-1":[-2,21],
"3/6/path1/vs1":[-2,2],
"3/3/unit8/vs4":[0,5],
"3/3/barracks/lead-1":[-3,22],
"3/3/unit7/vs4":[0,8],
"3/4/defend/lead1":[-2,29],
"3/4/path0":[-2.5,22],
"3/4/path0/vs3":[0,4],
"3/4/path0/lead1":[0.5,8],
"3/4/path0/rank-1":[-2.5,22],
"3/4/alternate/vs3":[-2,8],
"3/4/path2/vs3":[-0.5,3],
"3/7/path0/vs1":[1,8],
"3/7/path0/lead-1":[-1,21],
"3/7/unit7/vs1":[-1,7],
"3/7/powers/vs1":[0,6],
"3/1/unit9/vs7":[0,7],
"3/1/unit9/rank3":[0,9],
"3/1/combine/vs7":[-1,7],
"3/1/barracks/vs7":[0,7],
"3/1/alternate":[0,43],
"3/1/alternate/vs7":[-1,7],
"3/1/alternate/lead1":[1,19],
"3/1/alternate/rank-1":[0,43],
"3/2/barracks/vs0":[1,2],
"3/2/unit9":[-1,38],
"3/2/unit9/vs0":[-1,3],
"3/2/unit9/lead-1":[0,25],
"3/2/unit9/rank-1":[-1,38],
"3/2/basic/vs0":[0,6],
"3/2/unit6/vs0":[-1,6],
"3/0/barracks/vs2":[1,5],
"3/0/combine/vs2":[0,2],
"3/6/combine/vs3":[0,3],
"3/6/path2/vs3":[0,4],
"3/6/flank/vs3":[0,8],
"3/6/flank/lead-1":[0,14],
"3/3/basic/vs6":[0,4],
"3/3/path1/vs6":[-1,2],
"3/3/defend/vs6":[0,9],
"3/3/unit9/vs6":[0,3],
"3/4/unit8/vs5":[0,3],
"3/4/unit6/vs5":[0,1],
"3/5/basic/vs4":[0,1],
"3/5/unit7/vs4":[0,4],
"3/5/unit6/vs4":[0,2],
"3/7/unit6/vs2":[0,5],
"3/7/combine/vs2":[2,9],
"3/7/combine/lead0":[2,12],
"3/7/path0/vs2":[-1,9],
"3/7/unit9/vs2":[0,8],
"3/7/unit9/lead0":[-1,9],
"3/2/unit6/vs7":[0,9],
"3/2/unit6/lead0":[0,3],
"3/2/flank/vs7":[0,6],
"3/2/flank/lead0":[0,7],
"3/2/barracks/vs7":[2,9],
"3/2/barracks/lead0":[2,7],
"3/2/combine/vs7":[1,7],
"3/2/combine/lead0":[1,8],
"3/2/combine/lead-1":[2,19],
"3/7/combine/lead1":[1,26],
"3/3/flank/vs1":[-1,14],
"3/3/flank/lead0":[-2,15],
"3/3/unit6/vs1":[1,20],
"3/3/unit6/lead0":[-3,15],
"3/3/unit6/rank3":[2,29],
"3/3/combine":[-4.5,69],
"3/3/combine/vs1":[-1,11],
"3/3/combine/lead0":[1,14],
"3/3/combine/rank-1":[-4.5,69],
"3/1/combine/vs3":[-1,6],
"3/1/combine/lead0":[1,16],
"3/1/defend/vs3":[-0.5,13],
"3/1/defend/lead0":[-3,9],
"3/1/powers/lead1":[0.5,22],
"3/3/basic/vs1":[-1,11],
"3/3/basic/lead-1":[-2,25],
"3/4/defend/vs0":[-1,5],
"3/4/path0/vs0":[-1.5,4],
"3/4/path0/lead0":[-1,4],
"3/4/unit6/vs0":[-1.5,4],
"3/4/unit6/lead0":[-3,13],
"3/0/combine/vs4":[-0.5,7],
"3/0/path1":[1,25],
"3/0/path1/vs4":[0,4],
"3/0/path1/lead0":[0,2],
"3/0/path1/rank-1":[1,25],
"3/0/unit7/vs4":[0,3],
"3/0/unit7/lead0":[0,3],
"3/0/unit7/rank0":[0,2],
"3/0/barracks/vs4":[0,4],
"3/0/barracks/lead0":[0,5],
"3/0/path1/lead-1":[0,5],
"3/0/barracks/lead-1":[1,6],
"3/4/powers/lead1":[-1,21],
"3/4/unit6/rank-1":[-1.5,4],
"3/5/defend/vs6":[0,8],
"3/5/defend/lead1":[0,6],
"3/5/powers/lead1":[0,5],
"3/6/unit9/vs5":[0,9],
"3/6/unit8/vs5":[1,10],
"3/6/unit8/lead-1":[1,11],
"3/6/powers/vs5":[0,10],
"3/3/path2/vs7":[0,7],
"3/3/unit6/vs7":[0,4],
"3/7/basic/vs3":[0,2],
"3/7/basic/lead1":[0,14],
"3/7/unit6/vs3":[0,6],
"3/7/alternate":[0,29],
"3/7/alternate/vs3":[0,9],
"3/7/alternate/lead1":[0,17],
"3/7/alternate/rank-1":[0,29],
"3/7/flank/vs3":[0,2],
"3/7/flank/lead1":[0,16],
"3/6/combine/vs0":[-1,4],
"3/6/powers/vs0":[0,10],
"3/0/basic/vs6":[0,11],
"3/0/basic/lead1":[3,35],
"3/0/powers/vs6":[0,10],
"3/0/combine/vs6":[0,9],
"3/0/basic/rank2":[0.5,20],
"3/0/alternate/vs6":[-1,7],
"1/7/unit7/vs1":[-1,14],
"1/7/alternate/vs1":[0,8],
"1/1/path1/vs7":[0,13],
"1/2/basic/lead-1":[0,15],
"1/0/combine/vs2":[2,22],
"1/3/barracks/vs6":[0,14],
"1/3/unit8/rank1":[0,13],
"1/6/powers/vs3":[-2,15],
"1/6/defend/vs3":[6,21],
"1/4/path2/vs5":[-1,4],
"1/7/path0/vs2":[0,14],
"1/2/path2/vs7":[1,15],
"1/3/combine/vs1":[3,20],
"1/1/combine/vs3":[3,20],
"1/1/unit6/rank2":[1,1],
"1/5/powers/vs6":[-3,21],
"1/7/alternate/vs3":[0,20],
"1/3/path2/vs7":[0,21],
"1/7/alternate/lead1":[1,10],
"1/2/unit6/vs4":[-2,18],
"1/2/path2/vs4":[0.5,12],
"1/1/path0/vs5":[1,17],
"1/0/path1/vs6":[0,4],
"1/0/powers/vs6":[-1,25],
"1/6/flank/lead-1":[0,4],
"1/6/unit6/lead-1":[0,7],
"1/6/barracks/lead-1":[0,6],
"1/6/unit9/lead-1":[1,8],
"1/4/unit8/vs7":[3,25],
"1/5/powers/vs3":[-1,23],
"1/5/flank/vs3":[0,21],
"1/3/powers/vs5":[-4,20],
"1/6/powers/vs2":[-4,28],
"1/6/combine/vs2":[1,10],
"1/1/path0/lead-1":[0,15],
"1/7/basic/vs5":[0,14],
"1/7/unit8/vs5":[-25,26],
"1/5/path0/vs7":[0,14],
"1/6/unit6/vs4":[2.5,30],
"1/4/combine/vs6":[1.5,22],
"1/3/barracks/vs0":[0.5,25],
"1/1/flank/vs2":[0,21],
"1/2/unit8/vs1":[1,24],
"1/7/flank/vs6":[1,22],
"1/7/unit7/vs6":[-3,20],
"1/6/powers/vs7":[2,20],
"1/6/alternate/lead-1":[0,9],
"1/6/powers/lead-1":[0,1],
"1/6/unit7/lead-1":[0,5],
"1/6/unit7/rank0":[0,10],
"1/7/unit7/lead1":[1,9],
"1/0/unit6/vs5":[-2,15],
"1/5/path2/vs0":[-1,16],
"1/5/defend/vs0":[-4,22],
"1/1/unit7/lead1":[-5,7],
"1/1/unit8/lead1":[0,4],
"1/1/unit6/lead1":[0,7],
"1/1/path0/lead1":[0,12],
"1/2/powers/vs3":[0,18],
"1/2/powers/lead1":[-1,15],
"1/3/alternate/vs2":[-1,24],
"1/3/unit9/vs2":[-16,16],
"1/7/path1/vs0":[-2,14],
"1/0/flank/vs7":[1,21],
"1/1/unit7/lead-1":[-15,32],
"1/5/unit6/vs2":[-10,20],
"1/5/unit6/rank-1":[-10,20],
"1/2/path0/vs5":[0,8],
"1/2/powers/vs5":[0,23],
"1/2/unit8/vs5":[0,19],
"1/3/basic/vs4":[0,24],
"2/7/unit8/vs2":[-4,12],
"2/7/path2/vs2":[0,10],
"2/7/path0/vs2":[0,10],
"2/2/defend/vs7":[0,14],
"2/2/unit8/vs7":[0,14],
"2/2/basic/vs7":[0,12],
"2/3/unit9/vs1":[0,14],
"2/3/flank/vs1":[-3,10],
"2/3/defend/vs1":[0.5,7],
"2/1/combine/vs3":[0.5,11],
"2/1/combine/lead0":[-0.5,17],
"2/3/unit9/lead0":[0,14],
"2/3/flank/lead0":[-2,20],
"2/0/barracks/vs4":[0,2],
"2/0/barracks/lead-1":[0,9],
"2/4/combine/vs0":[0,10],
"2/4/alternate/vs0":[1,6],
"2/4/unit7/vs0":[2,11],
"2/5/flank/vs6":[1,11],
"2/5/powers/vs6":[0,10],
"2/6/flank/vs5":[1,10],
"2/6/unit8/vs5":[0,6],
"2/6/unit8/lead-1":[1,13],
"2/6/path0/vs5":[0,8],
"2/7/path1/vs3":[0,8],
"2/3/alternate/vs7":[0,10],
"2/3/basic/vs7":[0,6],
"2/4/defend/vs2":[0,10],
"2/4/alternate/vs2":[1,13],
"2/4/alternate/lead-1":[1,23],
"2/2/unit9/vs4":[-3,10],
"2/5/basic/vs1":[0,10],
"2/5/defend/vs1":[0,9],
"2/1/unit6/vs5":[0,9],
"2/6/powers/vs0":[0,8],
"2/6/powers/lead-1":[1,17],
"2/6/unit8/vs0":[0,9],
"2/0/unit6/vs6":[-1,10],
"2/0/barracks/vs6":[0,21],
"2/0/unit9/vs6":[-2,15],
"2/0/unit9/lead0":[-2,14],
"2/0/unit6/lead0":[-1.5,15],
"2/0/unit8/lead0":[-1,14],
"2/6/basic/vs0":[0,8],
"2/6/powers/lead0":[0,14],
"2/6/path0/lead0":[0,13],
"2/7/basic/vs4":[0,15],
"2/7/powers":[-1,54],
"2/7/powers/vs4":[-2,13],
"2/7/powers/lead1":[1,22],
"2/7/powers/rank-1":[-1,54],
"2/4/unit9/vs7":[-2,15],
"2/4/powers/vs7":[-2,13],
"2/7/basic/lead-1":[0,28],
"2/7/powers/lead-1":[-1,22],
"2/5/defend/vs3":[0,10],
"2/5/unit9/vs3":[-5,12],
"2/3/basic/vs5":[0,4],
"2/3/unit9/vs5":[0,17],
"2/6/barracks/vs2":[-1,16],
"2/2/barracks/vs6":[-1,5],
"2/0/unit7/vs1":[-1,10],
"2/0/unit8/vs1":[-1,7],
"2/1/basic/vs0":[1,9],
"2/1/combine/vs0":[1,10],
"2/1/path2/vs0":[-2,5],
"2/0/path0/lead0":[0,2],
"2/0/barracks/lead0":[1.5,16],
"2/0/unit7/lead0":[-1,12],
"2/7/defend/vs5":[0,10],
"2/7/defend/lead0":[0,15],
"2/7/basic/vs5":[-1,8],
"2/5/path2/lead0":[-1,12],
"2/5/unit6/lead0":[0,11],
"2/6/unit8/vs4":[-1,5],
"2/6/unit8/lead0":[-1,8],
"2/4/basic/lead0":[0,5],
"2/4/powers/vs6":[0,10],
"2/4/path2/lead0":[0,10],
"2/4/basic/vs-1":[0,1],
"2/4/powers/vs-1":[0,1],
"2/4/unit8/vs-1":[0,3],
"2/4/path2/vs-1":[0,4],
"2/0/barracks/vs3":[0.5,14],
"2/0/defend/vs3":[0,12],
"2/0/unit9/vs3":[2,10],
"2/3/path0/vs0":[0.5,9],
"2/1/path1/vs2":[0,3],
"2/1/unit9/rank3":[0,12],
"2/1/barracks/vs2":[0,10],
"2/1/powers/vs2":[0,11],
"2/2/barracks/vs1":[0,14],
"2/2/path2/vs1":[0,6],
"2/2/defend/vs1":[0,16],
"2/2/combine/vs1":[0,18],
"2/7/combine/vs6":[0,8],
"2/7/powers/vs6":[0,8],
"2/6/unit6/vs7":[-5,14],
"2/6/path1/vs7":[-1,9],
"2/6/powers/vs7":[-2,5],
"2/6/unit9/vs7":[-3,10],
"2/6/flank/vs7":[2,18],
"2/7/combine/lead0":[0,11],
"2/7/powers/lead0":[-1,10],
"2/0/unit9/vs5":[-2,14],
"2/0/unit8/vs5":[0,8],
"2/5/unit8/vs0":[-2,14],
"2/1/barracks/vs4":[0,13],
"2/1/basic/vs4":[0,10],
"2/4/alternate/vs1":[0,12],
"2/4/unit8/vs1":[-1,9],
"2/1/combine/vs4":[-1,10],
"2/1/path2/vs4":[0,6],
"2/2/basic/vs3":[-1,10],
"2/2/unit7/vs3":[-1,10],
"2/2/barracks/vs3":[-2,9],
"2/2/barracks/lead1":[-3,19],
"2/3/alternate/vs2":[-1,12],
"2/3/unit6/vs2":[-7,10],
"2/7/barracks/vs0":[1,16],
"2/7/unit9/vs0":[-3,8],
"2/0/alternate/vs7":[2,12],
"2/0/unit6/vs7":[-5,13],
"2/0/unit8/vs7":[-1,15],
"2/0/powers/vs7":[-1,4],
"2/1/unit8/vs6":[-1,6],
"2/1/unit8/rank3":[-1,4],
"2/1/flank/vs6":[-1,11],
"2/6/defend/vs1":[0,13],
"2/6/defend/lead-1":[0,15],
"2/1/path0/vs6":[0,6],
"2/1/unit7/vs6":[-6,9],
"2/2/unit6/vs5":[0,9],
"2/2/unit7/vs5":[0,10],
"2/2/powers/vs5":[0,9],
"2/2/defend/vs5":[0,7],
"2/5/combine/vs-1":[0,1],
"2/5/unit9/vs-1":[0,1],
"2/5/defend/vs-1":[0,1],
"2/5/unit8/vs-1":[0,1],
"2/5/unit8/rank2":[0,9],
"2/5/combine/vs2":[0,5],
"2/5/defend/vs2":[0,7],
"2/5/unit8/vs2":[0,9],
"2/3/unit6/vs4":[-5,15],
"2/3/unit7/lead0":[-3,19],
"2/3/path2/vs4":[-1,6],
"2/3/path2/lead0":[2,11],
"2/4/barracks/vs3":[1,11],
"2/4/alternate/lead0":[1,11],
"2/7/flank/vs1":[0,12],
"2/7/unit9/vs1":[0,8],
"2/7/unit9/lead0":[-1,9],
"2/7/basic/vs1":[0,8],
"2/1/flank/vs7":[0,17],
"2/2/unit8/vs0":[-1,5],
"2/2/path0/vs0":[0,14],
"2/0/path1/vs2":[-1,10],
"2/0/unit6/vs2":[-3,10],
"2/0/basic/vs2":[1,16],
"2/2/path2/vs0":[0,2],
"2/3/barracks/vs6":[0,7],
"2/3/combine/vs6":[-1,7],
"2/6/unit9/vs3":[-1,8],
"2/6/defend/vs3":[0,8],
"2/3/barracks/lead0":[4.5,14],
"2/5/unit6/vs4":[-1,6],
"2/5/unit9/vs4":[-2,17],
"1/7/unit8/vs4":[-7,14],
"1/4/unit6/vs7":[-5,27],
"1/3/combine/vs5":[-1,16],
"1/5/powers/lead1":[1,2],
"1/5/path1/lead1":[1,2],
"1/5/flank/lead1":[1,3],
"1/5/combine/lead1":[0,5],
"1/1/unit9/vs0":[-2,27],
"1/7/flank/vs5":[0,22],
"1/5/unit6/vs7":[0,25],
"1/6/path2/vs4":[-5,21],
"1/0/path0/lead-1":[0,2],
"1/0/unit7/lead-1":[0,7],
"1/3/unit6/vs0":[0,20],
"1/3/alternate/lead1":[0,10],
"1/1/powers/vs2":[-1,19],
"1/7/powers/vs6":[1,22],
"1/7/powers/lead-1":[1,18],
"1/6/path2/vs7":[4,14],
"1/5/combine/vs0":[-2,17],
"1/4/flank/vs1":[0,11],
"1/1/alternate/lead1":[0,4],
"1/1/flank/lead1":[0,11],
"1/1/defend/lead1":[-1,11],
"1/2/path2/lead1":[0,8],
"1/1/unit8/rank1":[0,8],
"1/5/unit8/vs2":[0,20],
"1/5/unit8/rank0":[0,20],
"1/3/unit8/vs4":[-1,18],
"1/4/powers/vs3":[0.5,22],
"1/4/unit6/vs3":[-6.5,18],
"1/7/basic/vs1":[-2,18],
"1/0/flank/vs2":[-2,24],
"1/3/basic/vs6":[-4,18],
"1/3/path2/vs6":[0,28],
"1/3/flank/vs6":[1,12],
"1/6/unit7/vs3":[0,32],
"1/5/path0/vs4":[-4,15],
"1/5/path2/vs4":[-1,9],
"1/7/defend/vs2":[0,26],
"1/2/basic/vs7":[0,16],
"1/3/basic/vs1":[-2.5,20],
"1/3/basic/lead1":[-1,8],
"1/3/barracks/lead1":[-2.5,9],
"1/1/defend/vs3":[-5,26],
"1/0/unit6/vs-1":[0,2],
"1/0/unit6/rank1":[0,8],
"1/0/powers/vs-1":[0,4],
"1/0/flank/vs-1":[0,2],
"1/0/unit7/vs-1":[-3,3],
"1/0/unit6/vs4":[0,11],
"1/5/unit7/vs6":[0,18],
"1/5/unit9/vs6":[-21,28],
"1/7/basic/vs3":[0,18],
"1/7/unit7/vs3":[0,20],
"1/3/unit8/vs7":[0,17],
"1/3/powers/vs7":[0,18],
"1/7/basic/lead1":[0,5],
"1/4/unit7/vs2":[0,20],
"1/5/unit6/vs1":[0,21],
"1/1/unit6/vs5":[-9,23],
"1/1/unit8/vs5":[-6,21],
"1/5/path2/vs1":[2,19],
"1/6/powers/vs0":[-2,19],
"1/6/defend/vs0":[3,13],
"3/6/alternate/vs4":[0,7],
"3/6/path0/vs4":[1,6],
"3/4/alternate/vs6":[1,9],
"3/4/alternate/lead-1":[0,16],
"3/4/powers/vs6":[0.5,10],
"3/4/unit9/vs6":[0,5],
"3/0/barracks/vs3":[1,9],
"3/3/combine/vs0":[-0.5,9],
"3/3/combine/lead1":[-1.5,25],
"3/3/unit6/vs0":[1,9],
"3/3/barracks/vs0":[0.5,9],
"3/6/unit7/vs7":[0,7],
"3/6/path0/vs7":[0,8],
"3/6/path0/lead0":[0,11],
"3/6/defend/vs7":[-1,8],
"3/6/path1/vs7":[0,5],
"3/7/defend/vs-1":[0,1],
"3/7/defend/lead0":[0,10],
"3/7/path2/vs-1":[0,1],
"3/7/path2/lead0":[0,6],
"3/7/path0/vs-1":[0,2],
"3/7/combine/vs-1":[0,1],
"3/5/path2/vs0":[0,4],
"3/5/path2/lead-1":[0,12],
"3/5/unit6/vs0":[-1,6],
"3/0/flank/vs5":[-1,11],
"3/0/defend/vs5":[0,8],
"3/0/defend/lead1":[1,37],
"3/1/combine/vs4":[-1,13],
"3/1/alternate/vs4":[0,10],
"3/1/alternate/lead0":[0,9],
"3/1/path0/lead0":[1,11],
"3/4/unit6/vs1":[0,16],
"3/4/unit8/vs1":[0,6],
"3/4/unit8/lead0":[-2,8],
"3/4/path2/lead0":[-0.5,7],
"3/4/unit6/lead-1":[2,17],
"3/1/path1/vs4":[0,2],
"3/2/alternate/vs3":[0,7],
"3/2/combine/vs3":[0,12],
"3/3/basic/vs2":[-1,9],
"3/3/unit7/vs2":[-2,7],
"3/7/combine/vs0":[1,10],
"3/7/path2/vs0":[-2,8],
"3/7/alternate/vs0":[0,7],
"3/7/alternate/lead-1":[0,12],
"3/7/path0/vs0":[1,6],
"3/0/barracks/vs7":[1,8],
"3/0/basic/vs7":[2,8],
"3/0/defend/vs7":[0,13],
"3/6/flank/vs1":[1,10],
"3/6/unit8/vs1":[2,3],
"3/1/combine/lead-1":[2,18],
"3/5/unit9/vs2":[0,3],
"3/5/defend/vs2":[0,1],
"3/5/unit8/vs2":[0,2],
"3/5/unit8/rank3":[0,2],
"3/5/unit6/vs2":[0,1],
"3/5/unit6/lead1":[-1,7],
"3/5/unit6/rank-1":[0,1],
"3/2/powers/vs5":[0,1],
"3/2/unit8/vs5":[0,1],
"3/2/alternate/vs5":[0,2],
"3/2/unit9/vs5":[0,2],
"3/3/unit9/vs4":[0,11],
"3/3/unit9/lead-1":[-0.5,27],
"3/3/combine/vs4":[0,8],
"3/3/combine/lead-1":[-4,30],
"3/3/flank/vs4":[0,10],
"3/4/basic/vs3":[1,8],
"3/5/alternate/vs4":[0,2],
"3/5/alternate/lead1":[0,10],
"3/5/flank/vs4":[0,1],
"3/5/combine/vs4":[0,1],
"3/5/combine/lead1":[0,12],
"3/5/path2/vs4":[0,2],
"3/4/path2/vs5":[0,1],
"3/7/basic/vs2":[-1,9],
"3/7/path2/vs2":[0,3],
"3/2/alternate/vs7":[-1,6],
"3/2/unit7/vs7":[1,8],
"3/2/basic/vs7":[0,7],
"3/1/powers/lead-1":[-2,14],
"3/1/unit6/vs3":[1.5,6],
"3/1/defend/lead-1":[-2,14],
"3/5/unit7/vs6":[0,5],
"3/5/unit7/lead0":[0,9],
"3/5/path2/vs6":[0,3],
"3/5/path2/lead0":[0,4],
"3/5/barracks":[0,30],
"3/5/barracks/vs6":[0,9],
"3/5/barracks/lead0":[0,6],
"3/5/barracks/rank-1":[0,30],
"3/6/basic/vs5":[0,6],
"3/6/unit8/rank-1":[0,5],
"3/5/unit7/lead1":[0,8],
"3/5/barracks/lead1":[0,8],
"3/7/combine/vs3":[0,10],
"3/3/alternate/vs7":[0,9],
"3/3/unit9/vs7":[0,5],
"3/1/unit9/vs5":[0,2],
"3/1/path2/vs5":[0,2],
"3/1/combine/vs5":[0,2],
"3/1/flank/vs5":[0,2],
"3/5/alternate/vs1":[0,4],
"3/5/flank/vs1":[-1,6],
"3/5/unit8/vs1":[-1,6],
"3/5/combine/vs1":[0,3],
"3/6/unit7/vs0":[0,12],
"3/6/unit8/vs0":[0,4],
"3/0/defend/vs6":[1,11],
"3/0/defend/lead-1":[1,4],
"3/4/alternate/vs7":[1,8],
"3/4/powers/vs7":[-1,4],
"3/4/basic/vs7":[-1,6],
"3/0/path1/vs1":[-1,4],
"3/0/unit8/vs1":[0,6],
"3/1/alternate/vs0":[0,6],
"1/7/path0/vs0":[-4,16],
"1/2/defend/vs5":[0,21],
"1/7/unit8/vs1":[-3,22],
"1/1/unit8/vs7":[-20,27],
"1/7/powers/vs2":[0,18],
"1/2/unit8/vs7":[0,12],
"1/2/unit6/vs7":[0,14],
"1/3/path0/vs1":[-2,9],
"1/5/path2/lead-1":[-1,10],
"1/5/unit9/lead-1":[-14,22],
"1/7/unit6/vs3":[0,16],
"1/5/defend/vs1":[-2,19],
"1/1/defend/vs5":[-3,18],
"1/7/barracks/vs4":[-3,20],
"1/5/unit9/vs3":[-11,17],
"1/6/unit8/vs-1":[0,3],
"1/6/powers/vs-1":[1,3],
"1/5/path2/vs7":[1,14],
"1/3/basic/vs0":[2,20],
"1/3/path2/vs0":[2,8],
"1/2/defend/vs1":[1,22],
"1/4/unit9/vs1":[0,17],
"1/4/path0/vs1":[0,15],
"1/1/barracks/lead1":[0,11],
"1/1/powers/lead1":[0,7],
"1/1/combine/lead1":[0,7],
"1/3/defend/vs2":[-4,24],
"2/7/alternate/vs1":[0,6],
"2/7/path1/vs1":[-1,8],
"2/1/alternate/vs7":[0,7],
"2/1/unit7/vs7":[-5,13],
"2/1/unit6/vs7":[-1,5],
"2/2/defend/vs0":[0,10],
"2/0/combine/vs2":[1,5],
"2/3/unit8/vs6":[0,5],
"2/6/powers/vs3":[-1,6],
"2/4/barracks/vs5":[2,9],
"2/4/path1/vs5":[0,1],
"2/3/unit7/vs1":[-2,15],
"2/3/basic/vs1":[-1,11],
"2/3/alternate/vs1":[4,6],
"2/3/alternate/lead0":[4,13],
"2/1/unit7/vs3":[-3,14],
"2/1/basic/vs3":[1,11],
"2/1/alternate/vs3":[2,17],
"2/1/defend/vs3":[-0.5,15],
"2/0/unit8/vs4":[2,5],
"2/0/defend/vs4":[-1,11],
"2/0/flank/vs4":[1,14],
"2/4/unit6/vs0":[-1,5],
"2/6/path1/vs5":[0,3],
"2/6/defend/vs5":[0,9],
"2/7/flank/vs3":[0,10],
"2/7/unit9/vs3":[-1,12],
"2/7/unit9/lead1":[-5,26],
"2/7/powers/vs3":[0,12],
"2/4/barracks/vs2":[-1,7],
"2/2/unit8/vs4":[0,10],
"2/2/unit8/lead0":[0,5],
"2/2/barracks/vs4":[0,8],
"2/2/barracks/lead0":[1,6],
"2/2/unit8/lead1":[-1,15],
"2/5/path2/vs1":[0,9],
"2/1/path0/vs5":[0,12],
"2/1/path1/vs5":[0,6],
"2/0/defend/vs6":[-1,8],
"2/0/powers/vs6":[0,4],
"2/0/defend/lead-1":[1,10],
"2/7/path2/vs4":[-1,8],
"2/4/barracks/vs7":[-1,13],
"2/5/barracks/vs3":[0,8],
"2/6/unit6/vs2":[-2,8],
"2/6/unit7/vs2":[-1,10],
"2/6/basic/vs2":[1,6],
"2/0/unit9/vs1":[0,12],
"2/1/barracks/vs0":[1,4],
"2/1/flank/vs0":[0,9],
"2/1/powers/vs0":[0,17],
"2/7/unit9/vs5":[-3,10],
"2/7/unit6/vs5":[0,6],
"2/5/unit7/vs7":[1,4],
"2/6/powers/vs4":[2,18],
"2/4/alternate/vs6":[-0.5,7],
"2/3/barracks/vs0":[1.5,14],
"2/0/unit7/rank3":[3,8],
"2/1/combine/vs2":[0,13],
"2/1/unit6/vs2":[0,6],
"2/2/flank/vs1":[0,6],
"2/7/basic/vs6":[0,8],
"2/0/defend/lead0":[-2,14],
"2/0/combine/lead0":[-2,10],
"2/0/barracks/vs5":[0,8],
"2/1/defend/vs4":[0,16],
"2/4/basic/vs1":[0,6],
"2/2/unit8/vs3":[-1,3],
"2/3/basic/vs2":[-1,15],
"2/2/path0/vs3":[-1,12],
"2/7/alternate/vs0":[-1,6],
"2/0/combine/vs7":[-1,16],
"2/0/unit9/vs7":[1,2],
"2/6/path2/vs1":[1,14],
"2/6/path0/vs1":[2,10],
"2/2/unit9/vs5":[0,10],
"2/2/barracks/vs5":[0,6],
"2/5/basic/vs2":[0,10],
"2/5/unit7/vs2":[0,8],
"2/5/unit7/lead1":[1,28],
"2/5/path2/vs2":[0,8],
"2/4/path1/vs3":[1,3],
"1/7/flank/vs3":[0,18],
"1/2/path1/vs4":[-3,16],
"1/4/path2/vs7":[0,9],
"1/5/basic/vs3":[2,13],
"1/3/basic/vs5":[-4,22],
"1/3/path1/vs5":[-1,20],
"1/5/unit7/lead1":[3,5],
"1/5/unit6/lead1":[0,3],
"1/5/basic/lead1":[0,2],
"1/6/unit7/vs2":[0,23],
"1/2/basic/vs6":[0,14],
"1/1/defend/vs0":[-1,17],
"1/4/basic/vs6":[-2.5,19],
"1/3/powers/vs0":[2,24],
"1/3/unit7/lead1":[-1,4],
"1/0/defend/lead-1":[0,2],
"1/5/combine/lead-1":[0,15],
"1/1/unit9/vs4":[0,16],
"1/2/path0/vs3":[2,20],
"1/3/powers/vs2":[-1,12],
"1/7/unit6/rank0":[0,4],
"1/6/powers/vs1":[-5,20],
"1/2/barracks/vs5":[0,19],
"1/3/unit6/vs4":[-5,14],
"1/7/powers/vs1":[-1,20],
"1/1/basic/vs3":[-5,12],
"1/1/unit9/vs3":[1,17],
"3/7/flank/vs4":[0,16],
"3/7/unit7/rank-1":[1,9],
"3/7/combine/vs4":[-2,14],
"3/5/barracks/vs3":[0,5],
"3/5/unit7/vs3":[0,6],
"3/5/unit7/rank1":[0,15],
"3/3/defend/vs5":[-1,4],
"3/3/basic/vs5":[-1,6],
"3/3/alternate/vs5":[0,5],
"3/3/combine/vs5":[-1,9],
"3/3/defend/vs-1":[0,1],
"3/3/basic/vs-1":[0,4],
"3/3/alternate/vs-1":[0,1],
"3/3/combine/vs-1":[-1,4],
"3/0/flank/vs1":[0,9],
"3/1/alternate/lead-1":[-1,15],
"3/0/basic/lead0":[-0.5,12],
"3/0/alternate/lead0":[-1,7],
"3/0/flank/lead0":[-1,7],
"3/5/unit9/vs7":[0,6],
"3/5/path2/vs7":[0,6],
"3/7/defend/vs5":[0,9],
"3/7/combine/vs5":[0,8],
"3/7/powers/vs5":[0,5],
"3/4/defend/vs6":[0,2],
"3/4/barracks/vs6":[-3.5,9],
"3/4/unit6/vs6":[0,10],
"3/4/unit6/rank3":[0,10],
"3/6/path0/vs-1":[1,2],
"3/6/powers/vs-1":[0,2],
"3/6/unit9/vs-1":[0,2],
"3/6/basic/vs-1":[1,1],
"3/0/basic/vs3":[-1.5,14],
"3/0/defend/vs3":[-1,6],
"3/3/path2/vs0":[0,3],
"3/3/unit8/vs0":[-5,10],
"3/3/unit8/rank-1":[-7,18],
"3/0/unit9/vs3":[0.5,7],
"3/2/powers/vs1":[0,5],
"3/2/unit9/vs1":[0,3],
"3/2/path2/vs1":[0,6],
"3/2/flank/vs1":[0,4],
"3/7/path1/lead0":[0,5],
"3/7/combine/vs6":[0,9],
"3/7/powers/vs6":[0,10],
"3/7/unit6/vs6":[0,11],
"3/6/path2/vs7":[0,3],
"3/0/unit9/vs5":[-1,11],
"3/0/path1/vs5":[0,7],
"3/0/path1/lead1":[1,18],
"3/5/barracks/vs0":[0,4],
"3/5/barracks/lead-1":[0,16],
"3/5/basic/vs0":[0,5],
"3/5/combine/vs0":[0,4],
"3/0/path2/vs5":[0,7],
"3/1/path2/lead0":[0,7],
"3/1/powers/vs4":[0,8],
"3/4/defend/vs1":[0,18],
"3/4/flank/vs1":[0,6],
"3/4/flank/lead1":[0,21],
"3/3/unit6/vs2":[-5,13],
"3/2/unit6/vs3":[0,6],
"3/2/unit6/lead1":[-1,9],
"3/2/basic/vs3":[0,7],
"3/2/basic/lead1":[0,5],
"3/7/powers/vs0":[1,7],
"3/0/alternate/vs7":[0,8],
"3/1/basic/vs-1":[0,2],
"3/1/combine/vs-1":[0,1],
"3/1/path2/vs-1":[0,1],
"3/1/powers/vs-1":[-1,1],
"3/1/powers/vs6":[1,6],
"3/3/powers/vs4":[0,2],
"3/3/alternate/vs4":[0,7],
"3/7/basic/lead0":[-1,5],
"3/7/unit9/vs1":[0,6],
"3/7/unit8/vs1":[0,4],
"3/7/unit8/lead0":[0,11],
"3/1/powers/vs7":[-1,7],
"3/1/unit7/vs7":[-2,6],
"3/2/powers/vs0":[2,7],
"3/0/basic/vs2":[1,5],
"3/0/defend/vs2":[-1,5],
"3/0/flank/vs2":[-3,6],
"3/2/basic/rank2":[0,2],
"3/2/powers/lead1":[-1,8],
"3/6/defend/vs3":[-1,6],
"3/6/path0/vs3":[-1,3],
"3/6/path0/lead-1":[0,12],
"3/6/path2/lead0":[1,6],
"3/3/barracks/vs6":[-2,4],
"3/4/unit9/vs5":[1,4],
"3/4/flank/vs5":[0,5],
"3/4/combine/vs5":[0,2],
"3/7/flank/vs2":[0,9],
"3/7/alternate/vs2":[0,5],
"3/7/barracks/vs2":[1,7],
"3/2/unit9/vs7":[-1,11],
"3/2/path2/vs7":[0,6],
"3/2/unit9/lead1":[-1,11],
"3/2/alternate/lead1":[0,10],
"3/2/path2/lead1":[0,6],
"3/1/alternate/vs3":[0,10],
"3/1/unit9/vs3":[0,11],
"3/1/unit8/vs3":[-2,9],
"3/1/unit8/lead-1":[-3,13],
"3/1/flank/vs3":[-1,2],
"3/0/basic/vs4":[0,4],
"3/0/defend/vs4":[1,4],
"3/5/unit8/vs6":[-2,13],
"3/5/combine/vs6":[0,14],
"3/6/barracks/vs5":[1,9],
"3/6/flank/vs5":[1,10],
"3/3/flank/vs7":[0,5],
"3/3/basic/vs7":[0,6],
"3/3/unit8/lead0":[1,11],
"3/3/unit8/rank2":[0,6],
"3/4/barracks/vs2":[1,8],
"3/4/basic/vs2":[0,3],
"3/4/powers/vs2":[-2,6],
"3/4/unit8/vs2":[0,1],
"3/5/basic/vs1":[0,5],
"3/5/unit6/vs1":[-1,1],
"3/5/path2/vs1":[-1,2],
"3/6/unit6/vs0":[0,10],
"3/6/unit6/lead0":[-1,12],
"3/6/unit6/rank-1":[-1.5,52],
"3/6/powers/lead0":[0,7],
"3/6/path0/vs0":[0,10],
"3/0/path2/vs6":[0,12],
"1/2/defend/vs0":[1,20],
"1/0/path0/vs2":[1,6],
"1/0/unit6/rank0":[0,4],
"1/5/combine/vs6":[-1,23],
"1/1/powers/vs5":[-1,18],
"1/0/basic/lead-1":[0,4],
"1/0/alternate/lead-1":[-1,3],
"1/7/basic/vs4":[0,6],
"1/2/unit9/vs6":[-1,21],
"1/0/unit9/vs1":[-3,14],
"1/0/unit8/rank0":[0,26],
"1/7/flank/lead-1":[0,13],
"1/6/path0/vs7":[1,18],
"1/6/barracks/vs7":[0,21],
"1/2/path0/lead1":[1,7],
"1/7/unit7/vs0":[-5,14],
"1/6/alternate/vs1":[-2,28],
"2/2/flank/vs7":[0,4],
"2/3/defend/lead1":[2,4],
"2/3/unit6/lead1":[1,10],
"2/3/powers/lead1":[0,7],
"2/3/path2/lead1":[2,7],
"2/4/basic/vs0":[-1,5],
"2/4/path0/vs0":[-1,5],
"2/0/flank/lead-1":[1,8],
"2/0/unit8/lead-1":[1,5],
"2/4/barracks/vs0":[0.5,9],
"2/5/unit9/vs6":[-1,5],
"2/5/combine/vs6":[0,11],
"2/7/path2/vs3":[0,4],
"2/7/path2/lead0":[1,13],
"2/7/barracks/vs3":[0,5],
"2/4/path0/vs2":[0,9],
"2/2/basic/vs4":[-1,6],
"2/5/flank/vs1":[0,9],
"2/5/combine/vs1":[-1,8],
"2/5/unit7/vs1":[0,7],
"2/1/unit8/vs5":[-1,10],
"2/6/unit6/vs0":[0,5],
"2/7/barracks/vs4":[0,7],
"2/4/unit7/vs7":[1,8],
"2/4/unit7/lead-1":[2,33],
"2/4/path0/vs7":[1,5],
"2/5/path2/vs3":[-2,16],
"2/5/unit7/vs3":[2,12],
"2/3/combine/vs5":[2,8],
"2/6/path2/vs2":[0,7],
"2/0/defend/vs1":[-1,7],
"2/0/unit7/rank-1":[-5.5,24],
"2/0/path1/vs1":[-1,5],
"2/0/path1/lead0":[-3,5],
"2/7/path1/vs5":[0,8],
"2/5/unit8/vs7":[0,7],
"2/5/path1/vs7":[0,7],
"2/5/powers/vs7":[0,4],
"2/5/flank/lead0":[0,7],
"2/5/path1/lead0":[0,4],
"2/4/flank/vs6":[-0.5,7],
"2/4/unit7/vs6":[5.5,12],
"2/4/unit7/rank0":[3,4],
"2/0/powers/vs3":[0,10],
"2/1/flank/vs-1":[0,1],
"2/1/path2/vs-1":[0,1],
"2/1/path2/vs2":[0,10],
"2/7/path2/vs6":[1,16],
"2/7/unit6/vs6":[0,6],
"2/7/defend/vs6":[3,8],
"2/6/alternate/vs7":[-1,5],
"2/0/powers/vs5":[-1,14],
"2/5/flank/vs0":[0,8],
"2/5/path2/vs0":[-1,6],
"2/5/combine/lead0":[0,13],
"2/1/powers/vs4":[0,7],
"2/4/powers/vs1":[1,7],
"2/4/unit9/vs1":[0,6],
"2/4/unit9/rank0":[1,6],
"2/2/path1":[1,26],
"2/2/path1/vs3":[-1,7],
"2/2/path1/lead1":[0,16],
"2/2/path1/rank-1":[1,26],
"2/7/basic/vs0":[0,8],
"2/7/powers/vs0":[0,3],
"2/5/unit8/rank1":[0,1],
"2/5/alternate/vs2":[0,5],
"2/3/powers/vs4":[1,16],
"2/3/unit9/vs4":[-1,5],
"2/7/barracks/vs1":[-1,12],
"2/7/powers/vs1":[1,12],
"2/1/unit9/vs7":[0,11],
"2/1/basic/vs7":[0,8],
"2/2/unit9/vs0":[0,14],
"2/2/powers/vs0":[0,7],
"2/6/flank/vs3":[0,9],
"2/4/unit7/vs5":[-1,11],
"2/4/unit7/rank2":[0,13],
"2/5/unit8/vs4":[-1,8],
"1/5/path0/vs3":[5,21],
"1/5/path0/lead1":[2,5],
"1/6/path0/vs2":[1,15],
"1/1/basic/vs4":[2,17],
"1/4/unit6/vs1":[2,14],
"1/1/basic/lead1":[-1,8],
"1/7/alternate/vs0":[-2,18],
"1/5/basic/vs2":[0,22],
"1/2/path1/vs0":[0,1],
"1/3/flank/lead1":[-1,4],
"1/6/combine/lead-1":[0,4],
"1/6/unit8/lead-1":[0,3],
"3/7/path0/vs5":[0,2],
"3/7/unit7/vs5":[0,8],
"3/7/flank/vs5":[0,5],
"3/7/flank/lead0":[0,7],
"3/5/unit7/vs7":[0,8],
"3/5/powers/vs7":[0,3],
"3/5/alternate/lead0":[-1,9],
"3/5/flank/vs7":[0,2],
"3/5/barracks/vs7":[0,6],
"3/6/defend/vs4":[-2,9],
"3/6/path2/vs4":[-0.5,4],
"3/6/unit7/vs4":[0,8],
"3/4/path2/vs6":[0,6],
"3/0/unit9/rank1":[0,2],
"3/7/unit8/vs6":[-1,6],
"3/7/flank/vs6":[0,8],
"3/0/unit6/vs5":[-1,4],
"3/0/unit6/rank-1":[-3,15],
"3/0/basic/vs5":[0,5],
"3/0/powers/vs5":[-1,8],
"3/0/powers/lead0":[-2,8],
"3/5/combine/lead0":[0,11],
"3/5/alternate/vs0":[-1,11],
"3/4/combine/vs1":[0,11],
"3/3/combine/vs2":[-1,17],
"3/3/unit8/vs2":[0,8],
"3/0/path2/vs7":[2,10],
"3/0/path1/vs7":[0,3],
"3/1/basic/rank2":[0,3],
"3/1/unit9/vs6":[1,7],
"3/6/path0/vs1":[0,8],
"3/6/unit6/lead-1":[-0.5,15],
"3/1/unit8/vs-1":[0,1],
"3/1/unit9/vs-1":[0,1],
"3/1/flank/vs-1":[0,1],
"3/4/powers/vs3":[0,7],
"3/4/barracks/vs3":[-1,6],
"3/2/defend/vs0":[0,4],
"3/0/path1/vs2":[2,5],
"3/0/alternate/vs2":[2,7],
"3/3/unit7/vs6":[-3,8],
"3/6/barracks/vs3":[-2,6],
"3/6/flank/lead0":[-1,9],
"3/3/unit9/lead0":[-2,12],
"3/1/path0/vs3":[1,9],
"3/1/unit7/lead-1":[-6,18],
"3/6/unit6/vs5":[1,11],
"3/5/alternate/vs6":[0,8],
"3/5/path0/vs6":[0,5],
"3/3/barracks/vs7":[0,8],
"3/3/combine/vs7":[0,5],
"3/4/path0/vs2":[0,4],
"3/4/path0/lead-1":[-2,10],
"3/4/combine/vs2":[-1,6],
"3/4/unit6/vs2":[1,5],
"3/4/flank/vs2":[0,4],
"3/4/flank/lead-1":[1,8],
"3/2/powers/vs4":[0,4],
"3/2/basic/vs4":[0,2],
"3/2/combine/vs4":[1,5],
"3/2/unit7/vs4":[-1,6],
"3/6/basic/vs0":[0,8],
"3/0/unit6/vs6":[0,6],
"3/4/flank/vs7":[0,9],
"3/7/unit8/vs4":[-2,6],
"3/7/path2/vs4":[1,7],
"3/6/unit9/vs2":[-3,6],
"3/2/unit7/vs6":[1,6],
"3/6/flank/vs2":[-1,5],
"3/0/barracks/vs1":[1,6],
"3/0/unit7/rank-1":[-4,14],
"3/1/unit6/vs0":[0,2],
"3/1/defend/vs0":[0,7],
"3/1/unit8/vs0":[-2,5],
"1/4/alternate/vs-1":[1,1],
"1/4/path1/vs-1":[1,1],
"1/4/path2/vs-1":[1,2],
"1/4/unit9/vs-1":[1,1],
"1/1/path2/vs7":[1,9],
"1/3/powers/vs6":[0,15],
"1/7/unit6/vs2":[0,20],
"1/5/path2/vs-1":[0,1],
"1/5/unit9/vs-1":[0,1],
"1/5/powers/vs-1":[0,1],
"1/5/alternate/vs-1":[0,1],
"1/2/unit8/vs4":[-6,15],
"1/0/path0/vs6":[0,8],
"1/3/defend/vs5":[-3,12],
"1/3/unit6/rank0":[0,5],
"1/3/path1/vs2":[-2,12],
"2/1/combine/vs7":[-1,6],
"2/2/basic/lead0":[0,7],
"2/2/defend/lead0":[0,7],
"2/2/unit6/lead0":[2,7],
"2/6/path0/vs3":[0,5],
"2/4/path2/vs5":[0,3],
"2/4/unit8/rank0":[0,1],
"2/7/barracks/vs2":[-1,8],
"2/7/combine/vs2":[0,8],
"2/3/barracks/vs1":[0,11],
"2/5/path1/vs6":[0,4],
"2/5/unit7/vs6":[0,6],
"2/5/path2/vs6":[0,12],
"2/6/powers/vs5":[0,10],
"2/6/path2/vs5":[0,10],
"2/3/flank/vs7":[0,10],
"2/4/path0/vs-1":[0,2],
"2/4/unit7/vs-1":[0,3],
"2/4/combine/vs-1":[-1,3],
"2/2/path1/vs4":[2,9],
"2/1/alternate/vs5":[0,12],
"2/0/path1/vs6":[0,3],
"2/0/path0/vs6":[0,1],
"2/7/defend/vs4":[0,4],
"2/7/alternate/vs4":[-1,9],
"2/7/path0/vs4":[0,1],
"2/7/combine/vs4":[0,7],
"2/2/combine/vs6":[0,8],
"2/0/unit8/rank2":[0,9],
"2/0/unit6/vs1":[1,15],
"2/7/powers/vs5":[0,5],
"2/5/combine/vs7":[0,13],
"2/6/unit6/vs4":[0,3],
"2/3/unit7/vs0":[-2,6],
"2/1/path0/vs2":[0,4],
"2/2/unit6/vs1":[0,6],
"2/0/path1/vs5":[-1,5],
"2/5/defend/vs0":[-1,6],
"2/5/path0/vs0":[0,10],
"2/4/path2/vs1":[0,9],
"2/4/unit6/vs1":[0,12],
"2/7/unit6/vs0":[0,12],
"2/7/flank/vs0":[0,10],
"2/1/path1/vs6":[0,4],
"2/2/path2/vs5":[0,11],
"2/3/combine/vs4":[0,11],
"2/4/unit9/vs3":[0,10],
"2/3/alternate/lead1":[3,6],
"2/3/combine/lead1":[4,10],
"1/1/path2/vs5":[0,20],
"1/1/path2/vs4":[-1,4],
"1/1/path2/lead1":[0,3],
"1/2/barracks/lead1":[1,14],
"1/5/path2/vs2":[0,8],
"1/6/path0/vs-1":[0,2],
"1/6/defend/vs-1":[1,4],
"1/5/path1/vs4":[-2,10],
"1/0/path1/lead-1":[0,1],
"3/3/unit6/vs5":[0,6],
"3/6/unit6/vs-1":[0,1],
"3/2/barracks/vs6":[0,4],
"3/6/unit6/vs2":[0,2],
"3/6/powers/vs2":[1,3],
"3/1/combine/vs0":[1,12],
"3/5/path0/vs7":[0,3],
"3/7/basic/vs5":[0,5],
"3/3/flank/vs0":[0,3],
"3/2/combine/vs1":[0,1],
"3/2/defend/vs1":[0,4],
"3/2/defend/lead1":[0,8],
"3/2/barracks/vs1":[0,5],
"3/2/barracks/lead1":[1,8],
"3/5/unit9/vs0":[-2,8],
"3/4/alternate/vs1":[0,5],
"3/2/alternate/lead0":[0,4],
"3/2/powers/vs3":[-1,9],
"3/2/powers/lead0":[1,9],
"3/7/defend/vs0":[0,10],
"3/0/flank/vs7":[2,8],
"3/0/unit9/rank2":[-1.5,4],
"3/1/path1/vs6":[-1,4],
"3/6/unit7/vs1":[-1,5],
"3/0/unit7/vs2":[1,3],
"3/3/flank/vs-1":[0,4],
"3/3/barracks/vs-1":[0,4],
"3/3/unit9/vs-1":[1,4],
"3/6/unit8/vs3":[1,7],
"3/6/unit9/vs3":[0,1],
"3/7/barracks/lead0":[1,7],
"3/7/defend/vs2":[0,7],
"3/7/unit8/vs2":[0,4],
"3/2/basic/lead0":[0,5],
"3/2/unit9/lead0":[0,2],
"3/3/path2/vs1":[2,5],
"3/3/path2/lead0":[1,3],
"3/3/unit9/vs1":[-3.5,13],
"3/4/combine/vs0":[-2,7],
"3/4/barracks/vs0":[-1,5],
"3/4/path2/vs0":[-0.5,1],
"3/0/alternate/vs4":[-1,3],
"3/0/unit8/vs4":[-2.5,6],
"3/0/unit8/lead0":[-2,3],
"3/6/path0/vs5":[1,7],
"3/7/path2/vs3":[0,5],
"3/4/unit7/vs2":[0,1],
"3/2/path0/vs4":[1,2],
"3/2/flank/vs4":[1,1],
"3/2/barracks/vs4":[3,5],
"3/2/unit9/vs4":[1,8],
"1/7/unit9/vs1":[-6,16],
"1/6/path1/lead-1":[0,1],
"1/6/path2/lead-1":[0,1],
"1/0/path1/vs1":[-1,13],
"1/6/combine/vs4":[2,13],
"1/0/flank/vs3":[0.5,14],
"1/7/path2/vs6":[-1,18],
"1/0/unit7/vs7":[0,7],
"2/7/unit6/vs2":[0,6],
"2/4/unit9/vs2":[-1,6],
"2/4/unit7/vs2":[-1,9],
"2/2/combine/vs4":[0,5],
"2/5/path1/vs1":[0,6],
"2/2/unit9/vs6":[0,10],
"2/2/unit9/lead0":[1,7],
"2/4/combine/vs6":[2,11],
"2/4/defend/vs6":[1.5,7],
"2/6/unit8/vs-1":[0,1],
"2/6/unit6/vs-1":[0,1],
"2/6/combine/vs-1":[1,2],
"2/6/basic/vs-1":[0,1],
"2/0/basic/rank2":[1.5,14],
"2/0/alternate/vs3":[-0.5,10],
"2/3/powers/vs0":[-1,4],
"2/7/path1/vs6":[2,8],
"2/0/path0/vs5":[1,2],
"2/1/unit8/vs4":[-1,8],
"2/4/unit9/vs-1":[-1,3],
"2/4/flank/vs-1":[0,3],
"2/7/path1/vs0":[-1,8],
"2/0/basic/vs7":[-1,10],
"2/2/basic/vs5":[0,5],
"2/1/powers/vs7":[0,8],
"2/0/defend/vs2":[0,10],
"2/0/path0/vs2":[0,1],
"2/4/flank/vs5":[-2,7],
"1/1/path0/vs2":[0,5],
"1/5/path0/vs0":[-2,15],
"1/1/unit9/lead1":[-1,3],
"1/3/alternate/vs6":[1,17],
"3/6/unit6/vs4":[-1.5,8],
"3/4/unit8/vs6":[-3,8],
"3/4/unit8/rank0":[0,2],
"3/2/alternate/vs1":[0,3],
"3/2/basic/vs1":[0,3],
"3/1/unit6/vs2":[0,1],
"3/1/combine/vs2":[0,2],
"3/1/unit8/vs2":[0,1],
"3/1/flank/vs2":[0,2],
"3/6/barracks/vs7":[0,3],
"3/6/unit6/vs7":[0,11],
"3/0/unit8/rank2":[0,3],
"3/5/powers/vs0":[-2,11],
"3/4/unit6/rank1":[0,1],
"3/2/unit6/rank2":[0,5],
"3/2/unit6/vs5":[0,1],
"3/2/path2/vs5":[0,1],
"3/2/combine/vs5":[0,1],
"3/5/combine/vs2":[0,1],
"3/5/unit7/vs2":[0,1],
"3/5/powers/vs2":[0,1],
"3/4/unit6/vs3":[-1,4],
"3/3/combine/vs6":[0,6],
"3/3/alternate/vs6":[-1,2],
"3/6/unit6/vs3":[0,2],
"3/5/unit8/vs4":[0,2],
"3/3/unit8/vs1":[-2,8],
"3/1/basic/vs3":[1,11],
"3/4/flank/vs0":[0,1],
"3/4/path1/vs0":[0,1],
"3/4/path1/lead1":[-1,4],
"3/4/alternate/vs0":[0,3],
"3/5/unit6/vs6":[0,3],
"3/6/combine/vs5":[0,3],
"3/7/path0/vs3":[0,5],
"3/3/path1/vs7":[0,2],
"3/4/defend/vs2":[0,5],
"3/2/unit6/vs4":[0,3],
"3/2/alternate/vs4":[1,7],
"3/2/unit7/lead0":[1,7],
"3/2/path1/vs4":[0,7],
"3/2/path1/lead0":[0,4],
"3/2/path1/lead1":[-1,8],
"3/4/unit9/vs2":[-2,3],
"3/4/alternate/vs2":[-1,8],
"3/0/unit7/rank2":[0,5],
"3/7/path1/vs4":[1,5],
"3/3/barracks/vs5":[-1,4],
"3/5/unit6/vs3":[0,4],
"3/5/combine/vs3":[0,4],
"1/3/unit6/rank2":[0,1],
"1/0/unit8/rank1":[-5,16],
"2/3/unit7/vs-1":[-1,1],
"2/3/unit7/lead1":[-1,6],
"2/3/powers/vs-1":[0,1],
"2/3/alternate/vs-1":[0,1],
"2/3/unit9/vs-1":[0,1],
"2/3/unit9/lead1":[1,7],
"2/2/unit6/vs7":[1,8],
"2/3/unit8/lead1":[-0.5,8],
"2/3/basic/lead1":[2,9],
"2/0/unit7/vs4":[-1,6],
"2/5/alternate/vs6":[1,8],
"2/7/defend/vs3":[0,5],
"2/6/defend/vs0":[0,7],
"2/4/basic/vs7":[2,4],
"2/3/barracks/vs5":[0,6],
"2/6/alternate/vs2":[0,6],
"2/6/alternate/vs4":[-1,7],
"2/3/unit9/vs0":[-3,11],
"2/3/barracks/lead1":[-1,10],
"2/0/combine/lead-1":[0,7],
"2/0/unit7/vs7":[2,11],
"2/1/unit8/rank2":[0,2],
"2/6/barracks/vs1":[-1,3],
"2/6/alternate/vs1":[1,4],
"2/6/powers/vs1":[-1,5],
"2/5/barracks/vs2":[0,8],
"2/5/flank/vs2":[0,6],
"2/2/combine/lead0":[0,3],
"2/3/unit8/rank0":[0,1],
"1/7/path0/vs3":[0,12],
"1/6/unit7/vs-1":[0,4],
"1/0/barracks/vs-1":[0,1],
"1/0/path2/vs-1":[0,1],
"1/0/alternate/vs-1":[0,1],
"1/1/path0/vs6":[-1,7],
"3/7/unit9/vs4":[-1,6],
"3/7/alternate/vs4":[0,2],
"3/3/unit8/vs5":[0,5],
"3/3/unit9/vs5":[0,4],
"3/3/path2/vs-1":[1,1],
"3/3/unit8/vs-1":[1,3],
"3/3/unit6/vs-1":[-1,2],
"3/0/path2/vs1":[1,3],
"3/0/path2/lead0":[0,3],
"3/7/unit6/vs5":[0,6],
"3/5/defend/vs7":[0,6],
"3/5/path1/vs7":[0,7],
"3/5/unit8/vs7":[0,5],
"3/5/defend/lead0":[0,5],
"3/5/unit8/lead0":[-2,7],
"3/5/unit6/lead0":[-1,5],
"3/6/flank/vs4":[-2,8],
"3/7/path0/vs6":[0,5],
"3/5/path1/vs0":[1,5],
"3/2/unit9/vs3":[0,7],
"3/7/basic/vs0":[0,7],
"3/7/barracks/vs0":[-1,8],
"3/1/defend/vs6":[-1,6],
"3/4/unit9/vs3":[0,5],
"3/1/basic/vs7":[0,5],
"3/1/path2/vs7":[-1,7],
"3/0/unit9/rank0":[0,1],
"3/3/path1/vs-1":[0,1],
"3/6/basic/vs3":[-2,5],
"3/5/barracks/vs4":[0,2],
"3/4/defend/vs5":[0,2],
"3/4/powers/vs5":[0,1],
"3/2/defend/vs7":[0,3],
"3/2/unit8/vs7":[0,4],
"3/6/path2/vs5":[0,6],
"3/7/unit7/vs-1":[0,1],
"3/7/unit6/vs-1":[0,1],
"3/7/barracks/vs-1":[0,1],
"3/3/path0/vs7":[0,3],
"3/2/defend/vs4":[0,4],
"3/4/path2/vs2":[-1,6],
"3/5/path0/vs1":[0,2],
"3/5/path1/vs1":[0,1],
"3/5/path1/lead1":[0,4],
"3/5/unit7/vs1":[0,3],
"3/5/barracks/vs1":[0,3],
"3/6/path2/vs0":[0,1],
"3/0/unit8/vs6":[-1,6],
"1/7/unit6/lead1":[0,4],
"1/0/powers/lead-1":[0,1],
"1/7/powers/vs5":[0,12],
"1/0/path1/vs3":[-1,4],
"2/2/path2/lead0":[0,4],
"2/3/path1/lead0":[1,5],
"2/2/unit9/vs-1":[0,1],
"2/2/defend/vs-1":[0,1],
"2/2/flank/vs-1":[0,1],
"2/2/path1/vs-1":[0,1],
"2/4/path2/vs2":[-1,4],
"2/0/unit7/vs6":[0,8],
"2/6/path1/vs2":[0,6],
"2/6/powers/vs-1":[1,1],
"2/6/alternate/vs-1":[0,1],
"2/6/flank/vs-1":[0,1],
"2/0/unit7/lead-1":[0.5,5],
"2/4/path0/vs3":[-1,3],
"2/4/combine/vs5":[0,8],
"1/6/unit6/vs2":[-15,19],
"3/5/path0/vs0":[1,4],
"3/0/path0/vs5":[-1,2],
"3/2/path0/lead1":[0,3],
"3/7/unit6/vs0":[1,3],
"3/7/flank/vs1":[0,5],
"3/0/unit6/vs2":[-1,5],
"3/7/path1/vs2":[0,6],
"3/7/powers/vs2":[0,3],
"3/2/powers/vs7":[0,5],
"3/3/barracks/vs1":[0,9],
"3/7/powers/vs3":[0,5],
"3/4/path1/vs2":[-2,4],
"3/5/unit9/vs1":[0,2],
"3/5/defend/vs1":[0,4],
"3/1/unit6/vs5":[0,4],
"3/1/powers/vs5":[0,4],
"3/1/unit7/vs5":[-1,3],
"3/4/path0/vs7":[0,4],
"3/4/barracks/vs7":[0,6],
"3/6/path1/vs2":[1,4],
"3/6/defend/vs2":[-1,6],
"1/4/combine/vs-1":[0,1],
"1/4/basic/vs-1":[0,1],
"1/5/alternate/lead1":[-1,3],
"1/4/path1/vs7":[0,3],
"1/6/path0/lead-1":[0,3],
"2/3/path2/vs6":[0,8],
"2/6/basic/vs3":[-1,4],
"2/5/combine/vs4":[0,8],
"2/7/unit9/vs2":[-4,10],
"2/3/unit6/vs5":[-1,9],
"2/6/flank/vs4":[1.5,7],
"2/4/path0/vs6":[0,3],
"2/3/path0/lead1":[2.5,4],
"2/6/basic/vs7":[1,6],
"2/0/barracks/vs7":[2,4],
"3/5/defend/vs3":[0,2],
"3/5/path1/vs3":[0,4],
"3/6/path2/vs2":[1,2],
"3/6/powers/vs4":[-1,7],
"3/0/unit7/vs5":[-1,4],
"3/1/unit7/vs4":[-2,7],
"3/1/defend/vs4":[-2,12],
"3/3/defend/vs2":[0,7],
"3/2/path1/vs0":[-1,2],
"3/3/flank/vs6":[-1,4],
"3/1/path0/vs5":[0,3],
"3/1/unit8/vs5":[0,1],
"1/5/unit9/lead1":[0,1],
"2/1/flank/vs3":[1,6],
"2/0/unit6/rank1":[0,1],
"2/0/combine/vs-1":[0,1],
"2/0/basic/vs-1":[0,1],
"2/0/path1/vs-1":[0,1],
"2/0/flank/vs-1":[0,1],
"2/3/flank/lead1":[2,4],
"2/7/alternate/vs5":[0,4],
"2/7/unit8/vs6":[0,4],
"2/5/alternate/vs0":[0,4],
"2/2/unit6/rank1":[0,2],
"2/3/path0/vs4":[0,2],
"2/3/path1/vs4":[0,2],
"2/4/basic/vs5":[0,2],
"1/4/unit7/rank0":[0,3],
"3/5/unit6/rank2":[0,2],
"3/0/unit6/vs3":[0,7],
"3/3/powers/vs0":[1,7],
"3/0/basic/rank3":[-1,2],
"3/7/defend/vs6":[-1,5],
"3/7/unit6/rank2":[0,1],
"3/7/unit7/vs0":[1,4],
"3/1/alternate/vs6":[1,6],
"3/7/path2/vs1":[0,3],
"3/1/flank/vs7":[1,4],
"3/7/unit7/vs2":[1,8],
"3/1/path2/vs3":[2,8],
"3/7/unit7/vs3":[0,2],
"3/1/alternate/vs5":[0,3],
"3/1/defend/vs5":[0,3],
"3/6/flank/vs0":[0,3],
"3/5/alternate/vs3":[0,2],
"3/6/alternate/vs2":[2,5],
"3/2/flank/vs6":[0,4],
"2/7/combine/vs1":[0,10],
"2/2/barracks/vs7":[0,10],
"2/4/path1/vs0":[-1,4],
"2/2/flank/lead0":[-1,3],
"2/6/path1/lead0":[0,5],
"2/0/unit8/rank1":[0,3],
"3/2/unit9/vs6":[0,4],
"3/2/combine/vs6":[0,2],
"3/2/unit6/vs1":[0,2],
"3/4/path0/vs1":[0,3],
"3/2/path2/vs3":[0,4],
"3/2/unit7/rank-1":[0,4],
"3/6/powers/vs1":[-1,4],
"3/5/barracks/vs2":[0,1],
"3/5/alternate/vs2":[0,1],
"3/3/unit6/vs4":[0,3],
"3/7/barracks/vs1":[1,7],
"3/2/path0/vs0":[0,2],
"3/0/path0/vs2":[0,2],
"3/2/alternate/vs0":[1,3],
"3/2/unit8/lead0":[0,4],
"3/3/path1/vs1":[0,2],
"3/0/powers/vs4":[-2,3],
"3/5/path1/vs6":[0,2],
"3/1/path1/vs5":[0,1],
"3/0/path1/vs6":[0,2],
"1/3/path0/lead1":[-2,3],
"1/6/unit9/vs-1":[0,3],
"1/6/unit6/vs-1":[-0.5,3],
"1/1/path1/vs4":[0,1],
"1/1/path1/lead1":[0,1],
"1/6/path1/vs-1":[1,3],
"2/0/combine/vs4":[-1,5],
"2/6/barracks/vs0":[0,2],
"2/4/unit6/vs-1":[-1,1],
"2/4/barracks/vs-1":[-1,1],
"2/2/unit8/vs1":[0,4],
"2/3/path1/vs2":[1,3],
"2/1/alternate/vs6":[-1,1],
"2/6/unit9/vs1":[-1,3],
"2/5/path0/vs2":[0,4],
"2/2/path0/vs5":[0,5],
"2/7/unit6/rank3":[1,2],
"3/3/path0/vs2":[0,4],
"3/1/unit7/vs6":[-1,2],
"3/2/path2/vs4":[0,1],
"3/1/basic/vs5":[0,1],
"3/0/unit8/rank3":[-1,10],
"2/3/unit7/vs6":[-1,1],
"2/3/path1/vs7":[0,1],
"2/2/path1/lead-1":[1,9],
"3/7/path1/vs5":[0,3],
"3/7/alternate/vs5":[0,3],
"3/4/path1/vs6":[0,2],
"3/4/path0/vs6":[-1,2],
"3/4/path1/lead0":[0,2],
"3/1/unit9/rank-1":[0,1],
"3/3/path0/vs-1":[0,1],
"3/3/unit7/vs-1":[0,1],
"3/1/path0/vs7":[0,1],
"3/2/path2/vs0":[0,1],
"3/2/path2/lead0":[0,1],
"3/3/basic/rank2":[0,2],
"3/5/defend/vs4":[0,2],
"3/4/path0/vs5":[0,1],
"3/3/path0/vs1":[-1,2],
"3/2/defend/lead0":[0,3],
"3/2/unit8/vs4":[0,1],
"1/6/path2/vs-1":[0,1],
"1/1/path1/vs6":[0,3],
"2/4/alternate/vs-1":[-1,2],
"2/4/defend/vs-1":[0,1],
"2/2/path1/vs6":[0,2],
"2/2/path1/vs1":[0,2],
"2/3/path0/vs6":[0,3],
"3/7/alternate/vs6":[0,3],
"3/2/path0/vs7":[0,3],
"3/3/path1/lead0":[0,2],
"3/2/path1/vs6":[0,1],
"2/2/path1/vs7":[0,2],
"2/2/path1/lead0":[0,1],
"2/2/path0/vs6":[0,1],
"2/0/basic/vs5":[0,4],
"2/5/path1/vs0":[0,2],
"1/2/defend/vs-1":[-1,1],
"1/2/unit7/vs-1":[0,1],
"1/2/barracks/vs-1":[0,1],
"3/4/unit7/rank2":[0,1],
"3/4/unit7/rank1":[0,1],
"3/2/unit7/vs1":[0,2],
"3/2/path0/vs1":[0,2],
"3/1/alternate/vs2":[0,1],
"3/1/defend/vs2":[0,1],
"3/2/path0/vs5":[0,1],
"3/2/path1/vs5":[0,1],
"3/2/basic/vs5":[0,1],
"3/4/path1/vs3":[0,1],
"3/3/path2/vs4":[0,1],
"3/5/powers/vs1":[0,2],
"3/1/barracks/vs5":[0,1],
"2/5/path0/vs3":[0,2],
"2/7/defend/vs-1":[0,1],
"2/7/barracks/vs-1":[0,1],
"2/7/path1/vs-1":[0,1],
"2/7/powers/vs-1":[0,1],
"1/4/barracks/vs-1":[0,1],
"1/4/defend/vs-1":[0,1],
"3/1/path0/vs6":[1,1],
"3/4/basic/vs0":[0,1],
"3/0/path0/vs1":[0,1],
"3/0/path0/lead0":[0,1],
"2/2/path1/vs0":[0,1],
"2/2/path1/vs5":[0,2],
"1/0/path0/vs-1":[0,1],
"1/0/unit8/vs-1":[0,1],
"3/3/powers/vs-1":[0,1],
"3/4/unit8/vs3":[0,1],
"3/5/flank/vs-1":[0,1],
"3/5/path2/vs-1":[0,1],
"3/5/alternate/vs-1":[0,1],
"3/5/defend/vs-1":[0,1]},"threshold":0.035,"steps":42472};
return [
  {name:"Klassisch", play:classic()},
  {name:"Strategie", play:trained(null)},
  {name:"RL 6", play:trained(mc6), hard:true},
  {name:"RL 9", play:trained(mc9), hard:true}
];
})();

// Matches without a menu selection keep the engine default (e.g. offline tests).
const engineAI = ai;
ai = function selectedAI(game, side=1, level=game.level) {
  const profile=aiVersions[game.aiVersions?.[side]];
  return (profile?.play ?? engineAI)(game,side,level);
};
