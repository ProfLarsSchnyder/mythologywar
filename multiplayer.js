// Only public project credentials belong here. Offline modes never load the SDK.
const onlineConfig = {
  url: "https://xvgbisxwptnfupibcbpg.supabase.co",
  key: "sb_publishable_WF742ZbvUE8BzCTT2MZw2w_K2wFvYyt",
};
let mp = null,
  onlineClient,
  sdkReady;
const sessionLive = () => !!mp?.playing && G && G.winner < 0;

let nickname = "";
function cleanName(value) {
  return typeof value === "string"
    ? value
        .normalize("NFC")
        .replace(/[^\p{L}\p{N} ._'-]/gu, "")
        .replace(/ +/g, " ")
        .slice(0, 16)
        .trim()
    : "";
}
function nameMenu() {
  leaveOnline();
  mainMenu();
  mp = {};
  try {
    nickname ||= cleanName(localStorage.getItem("mwNickname"));
  } catch {}
  netMenu(
    '<h2><label for="nick">Dein Spielername</label></h2><input id="nick" maxlength="16" placeholder="Spielername" autocomplete="nickname" aria-describedby="nickHint"><p id="nickHint">Bis zu 16 Zeichen · Dein Gegner sieht diesen Namen im Raum.</p>' +
      btn("enterLobby", "Zur Lobby", "gold"),
  );
  const input = $("nick");
  input.value = nickname;
  input.onkeydown = (e) => {
    if (e.key === "Enter" && !e.isComposing) {
      e.preventDefault();
      onlineAction("enterLobby");
    }
  };
  input.focus();
  input.select();
}
function drawFactions(choices, random = Math.random) {
  return choices.map((f) => (f < 0 ? floor(random() * factions.length) : f));
}
function playerName(side) {
  return side ? mp.peer?.name || "Gegner" : mp.name;
}

async function multiplayerClient() {
  if (onlineClient) return onlineClient;
  if (!onlineConfig.url || !onlineConfig.key) throw Error("setup");
  if (!window.supabase) {
    sdkReady ??= new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "vendor/supabase.js";
      script.onload = resolve;
      script.onerror = () => {
        sdkReady = null;
        reject(Error("sdk"));
      };
      document.head.append(script);
    });
    await sdkReady;
  }
  const client = window.supabase.createClient(
    onlineConfig.url,
    onlineConfig.key,
    {
      auth: { storageKey: "mythology-war-player", detectSessionInUrl: false },
    },
  );
  let {
    data: { session },
  } = await client.auth.getSession();
  if (!session) {
    const result = await client.auth.signInAnonymously();
    if (result.error) throw result.error;
    session = result.data.session;
  }
  await client.realtime.setAuth(session.access_token);
  return (onlineClient = client);
}
async function roomRPC(op, room = null) {
  const { data, error } = await onlineClient.rpc("mw_room", { op, room });
  if (error) throw error;
  return data;
}
function netMenu(body) {
  $("menu").innerHTML =
    '<div id="returnMenu">' +
    btn("main", "‹ Hauptmenü") +
    "</div>" +
    '<section class="steel onlineBox"><div class="label rule">Mythology War</div>' +
    body +
    "</section>";
}
function leaveOnline(notify = true) {
  const m = mp;
  if (!m) return;
  mp = null;
  clearInterval(m.poll);
  clearInterval(m.timer);
  if (m.room) {
    if (notify) netSend(m, { type: "leave" });
    roomRPC("leave", m.room.id).catch(() => {});
  }
  if (m.channel) onlineClient.removeChannel(m.channel).catch(() => {});
  $("netStatus")?.remove();
}
async function lobby(message = "") {
  leaveOnline();
  mainMenu();
  const m = (mp = { rooms: [], busy: false, name: nickname });
  netMenu("<h2>Multiplayer</h2><p>Verbinde mit der Lobby …</p>");
  try {
    await multiplayerClient();
    if (mp !== m) return;
    netMenu(
      '<h2>Offene Räume</h2><div class="row between">' +
        btn("online", m.name + " · Ändern") +
        btn("netInfo", "Völker ansehen") +
        btn("createRoom", "Raum erstellen", "gold") +
        '</div><p id="netNote"></p><div id="roomList"></div>',
    );
    $("netNote").textContent = message;
    const update = async () => {
      if (m.busy || mp !== m || m.loading) return;
      m.loading = true;
      try {
        const list = (await roomRPC("list")).reverse();
        if (mp !== m || m.busy || !$("roomList")) return;
        if (
          JSON.stringify(m.rooms) !== JSON.stringify(list) ||
          !$("roomList").innerHTML
        ) {
          m.rooms = list;
          $("roomList").innerHTML = list.length
            ? list
                .map(
                  ({ id }, i) =>
                    '<div class="row between"><h3>' +
                    "Raum " +
                    (i + 1) +
                    "</h3><small>1 von 2</small>" +
                    btn("joinRoom:" + i, "Beitreten") +
                    "</div>",
                )
                .join("")
            : "<p>Gerade ist kein Raum offen. Erstelle einen Raum, damit dein Gegner beitreten kann.</p>";
        }
      } catch {
        if (mp === m && $("netNote"))
          $("netNote").textContent =
            "Lobby nicht erreichbar. Neuer Versuch läuft …";
      } finally {
        m.loading = false;
      }
    };
    m.poll = setInterval(update, 3500);
    update();
  } catch (e) {
    if (mp === m)
      netMenu(
        "<h2>Multiplayer</h2><p>" +
          (e.message === "setup"
            ? "Der Online-Modus ist noch nicht eingerichtet."
            : "Verbindung fehlgeschlagen. Prüfe deine Internetverbindung.") +
          "</p>" +
          btn("online", "Erneut versuchen"),
      );
  }
}
async function enterRoom(id) {
  const m = mp;
  if (!m || m.busy) return;
  m.busy = true;
  try {
    const r = await roomRPC(id ? "join" : "create", id);
    if (!r) return mp === m && lobby("Dieser Raum ist nicht mehr frei.");
    if (mp !== m) {
      await roomRPC("leave", r.id);
      return;
    }
    clearInterval(m.poll);
    Object.assign(m, {
      room: r,
      host: r.host,
      choice: -1,
      ready: false,
      peer: null,
      last: Date.now(),
      seq: 0,
      ack: 0,
      pending: [],
      serial: 0,
      received: 0,
      lease: Date.now(),
      pulse: Date.now(),
      seen: 0,
    });
    renderRoom();
    m.channel = onlineClient.channel("mw:" + r.id, {
      config: { private: true, broadcast: { self: false } },
    });
    m.channel
      .on("broadcast", { event: "game" }, ({ payload }) => {
        if (mp === m && payload?.host === !m.host) receiveNet(m, payload);
      })
      .subscribe((status) => {
        if (mp !== m) return;
        m.connected = status === "SUBSCRIBED";
        if (m.connected) networkStep(m);
        if (!m.playing && !countdown) renderRoom();
      });
    m.timer = setInterval(() => networkStep(m), 100);
  } catch (e) {
    if (mp === m)
      lobby(
        String(e.message).includes("already seated")
          ? "Du bist bereits in einem Raum. Schliesse den anderen Tab oder warte bis zu 90 Sekunden."
          : "Raum konnte nicht geöffnet werden.",
      );
  }
}
function renderRoom() {
  const m = mp;
  const options = [...factions, "Zufall"];
  const playerBox = (mine, p) =>
    '<article class="profile"><div class="label">' +
    (p
      ? p.name + (mine ? " · Du" : "") + (mine === m.host ? " · Gastgeber" : "")
      : "Gegner") +
    "</div>" +
    (p
      ? '<div class="netCiv">' +
        (p.choice < 0 ? '<span class="emblem">?</span>' : badge(p.choice)) +
        "<h3>" +
        (factions[p.choice] || "Zufall") +
        "</h3></div><p>" +
        (p.ready ? "Bereit" : "Wählt ein Volk …") +
        "</p>"
      : "<p>Warte auf Beitritt …</p>") +
    "</article>";
  netMenu(
    "<h2>" +
      "Spielraum" +
      '</h2><div class="netDuel">' +
      playerBox(true, m) +
      playerBox(false, m.peer) +
      "</div>" +
      '<div class="netChoices">' +
      options
        .map((name, i) => {
          const f = i === factions.length ? -1 : i;
          return btn(
            "netPick:" + f,
            name,
            f === m.choice ? "selected" : "",
            m.ready,
          );
        })
        .join("") +
      "</div><p>" +
      (m.connected
        ? m.peer
          ? m.ready && m.peer.ready
            ? m.host
              ? "Beide sind bereit. Du kannst die Schlacht starten."
              : "Beide sind bereit. Warte auf den Start durch den Gastgeber."
            : "Wählt eure Völker und bestätigt mit Bereit."
          : "Dein Gegner findet diesen Raum in der Lobby."
        : "Verbindung wird hergestellt …") +
      "</p>" +
      '<div class="row center">' +
      btn("rooms", "Verlassen") +
      btn("netInfo", "Völker ansehen") +
      btn(
        "ready",
        m.ready ? "Bereit zurücknehmen" : "Bereit",
        m.ready ? "" : "gold",
        !m.connected || !m.peer,
      ) +
      (m.host
        ? btn(
            "netStart",
            "Starten",
            "gold",
            !m.connected || !m.ready || !m.peer?.ready,
          )
        : "") +
      "</div>",
  );
}
function netSend(m, data) {
  if (m.connected)
    m.channel
      .send({
        type: "broadcast",
        event: "game",
        payload: { ...data, host: m.host, v: 1 },
      })
      .catch(() => {});
}
function netStatus(message) {
  let el = $("netStatus");
  if (!el) {
    el = document.createElement("div");
    el.id = "netStatus";
    $("app").append(el);
  }
  el.hidden = !message;
  el.textContent = message;
}
function networkStep(m) {
  if (mp !== m) return;
  const now = Date.now();
  if (now - m.pulse >= 15000) {
    m.pulse = now;
    roomRPC("pulse", m.room.id)
      .then((r) => {
        if (mp !== m) return;
        if (!r && !m.finished)
          return lobby("Raum geschlossen oder abgelaufen.");
        m.lease = Date.now();
      })
      .catch(() => {});
  }
  if (m.finished) {
    if (m.host && !m.confirmed && now - m.finished < 15000) sendState(m);
    return;
  }
  if (
    now - m.lease > 80000 ||
    ((m.peer || !m.host || !m.connected) && now - m.last > 30000)
  )
    return lobby("Verbindung unterbrochen. Der Raum wurde geschlossen.");
  if (m.playing || countdown) {
    m.stalled = !m.connected || now - m.last > 2300;
    netStatus(
      m.stalled
        ? "Verbindung unterbrochen · warte auf Gegner …"
        : m.paused
          ? "Spiel pausiert · Esc für Menü"
          : m.ask
            ? "Pause angefragt · Esc für Menü"
            : "",
    );
    if (m.host) {
      if (countdown)
        netSend(m, { type: "start", choices: m.chosen, left: countdown.left });
      else if (!m.paused || now - m.seen >= 500) {
        m.seen = now;
        sendState(m);
      }
    } else if (m.pending.length || now - m.seen >= 500) {
      m.seen = now;
      netSend(
        m,
        m.playing
          ? { type: "inputs", commands: m.pending.slice(0, 24) }
          : { type: "waiting" },
      );
    }
  } else if (now - m.seen > 450) {
    m.seen = now;
    netSend(m, {
      type: "ready",
      name: m.name,
      choice: m.choice,
      ready: m.ready,
    });
  }
}

// Only the host advances the engine. Commands are retried until acknowledged.
function netCommand(kind, value = 0) {
  const m = mp;
  if (!sessionLive() || m.host) return false;
  if (m.pending.length >= 24) {
    toast("Warte auf Verbindung …");
    return true;
  }
  m.pending.push([++m.seq, kind, value]);
  netSend(m, { type: "inputs", commands: m.pending.slice() });
  return true;
}
function selectLane(lane) {
  if (sessionLive() && (mp.paused || mp.stalled)) return;
  G.ps[0].lane = lane;
  netCommand("lane", lane);
}
function applyInputs(m, commands) {
  if (!Array.isArray(commands)) return;
  const p = G.ps[1];
  for (const c of commands.slice(0, 24)) {
    if (!Array.isArray(c) || c[0] !== m.ack + 1 || !Number.isInteger(c[2]))
      continue;
    const [seq, k, i] = c;
    m.ack = seq;
    if (k === "pause") {
      changePause(m, 2);
      continue;
    }
    if (m.paused || m.stalled || G.winner >= 0) continue;
    if (k === "lane" && i >= 0 && i < 7) p.lane = i;
    if (k === "unit" && Number.isInteger(i) && i >= 0 && i <= 10) urTrain(p,i);
    if (k === "buy" && i >= 0 && i <= 17 && !buy(G, 1, i)) m.failed = seq;
    if (k === "cast" && (i === 0 || i === 1) && !cast(G, 1, i)) m.failed = seq;
  }
}
function changePause(m, side) {
  if (m.paused || m.ask === side) {
    m.paused = false;
    m.ask = 0;
  } else if (m.ask) {
    m.paused = true;
    m.ask = 0;
  } else m.ask = side;
  if (panel === "pause") pause();
}
function pauseLabel() {
  return mp.paused
    ? "Spiel fortsetzen"
    : !mp.ask
      ? "Pause anfragen"
      : mp.ask === (mp.host ? 1 : 2)
        ? "Anfrage zurücknehmen"
        : "Pause annehmen";
}
function onlineAction(a, i) {
  if (a === "online") {
    nameMenu();
    return true;
  }
  if (a === "enterLobby") {
    const input = $("nick");
    if (!input) return true;
    nickname = cleanName(input.value);
    if (!/[\p{L}\p{N}]/u.test(nickname)) {
      $("nickHint").textContent =
        "Gib einen Spielernamen mit Buchstaben oder Zahlen ein.";
      input.focus();
      return true;
    }
    try {
      localStorage.setItem("mwNickname", nickname);
    } catch {}
    lobby();
    return true;
  }
  const m = mp;
  if (!m) return false;
  if (a === "main" || a === "home") {
    leaveOnline();
    mainMenu();
    return true;
  }
  if (!G && !countdown) {
    if (a === "netInfo" || a === "netBrowse") {
      m.inspect =
        a === "netBrowse"
          ? (m.inspect + i + factions.length) % factions.length
          : m.choice >= 0
            ? m.choice
            : 0;
      book(a === "netBrowse" ? index : 10);
      return true;
    }
    if (panel === "inspect" && ["close", "unit", "god"].includes(a))
      return false;
    if (a === "netStart") {
      if (
        m.host &&
        m.connected &&
        m.ready &&
        m.peer?.ready &&
        Date.now() - m.last < 2300
      ) {
        m.chosen = drawFactions([m.choice, m.peer.choice]);
        beginCountdown();
        networkStep(m);
      }
      return true;
    }
  }
  if (a === "rooms") {
    lobby();
    return true;
  }
  if (a === "createRoom") {
    enterRoom(null);
    return true;
  }
  if (a === "joinRoom") {
    if (m.rooms[i]) enterRoom(m.rooms[i].id);
    return true;
  }
  if (a === "netPick" || a === "ready") {
    if (a === "netPick" && !m.ready) m.choice = i;
    if (a === "ready") m.ready = !m.ready;
    renderRoom();
    m.seen = 0;
    networkStep(m);
    return true;
  }
  if (a === "netPause") {
    if (m.host) changePause(m, 1);
    else netCommand("pause");
    closePanel();
    return true;
  }
  if (!m.playing) return true;
  if (
    (m.paused || m.stalled) &&
    ["power", "confirm", "buy", "commitPath", "path"].includes(a)
  ) {
    toast("Die Schlacht ist unterbrochen.");
    return true;
  }
  return false;
}
const mirrorPoint = (o) => ({ x: 1000 - o.x, lane: o.lane });
const visibleFields =
  "id f t l lane x hp h v r m p dodge counter hex torn distance age walk swing flash shield shieldMax heads aim kind summoned guardFlash chains gripRank gripStart wrapStart frostTime frost sunBlessing sigil bear wolf dive flightUntil jumpAnim retreating stone stun slow ice poison fire blind fear root fury rage sun shout offering blood doom spirit iron mark stacks curse omen prophecy haste melody eyeUntil judgmentUntil oldHeads grew echoUntil bleed venom wolfRush waiting burst birds bite execs toLane artCode gateShield grief returned".split(
    " ",
  );
function guestUnit(u) {
  const a = { s: 1 - u.s };
  for (const key of visibleFields) {
    const v = u[key];
    if (
      v ||
      ["x", "t", "f", "l", "lane", "m", "p", "distance", "aim"].includes(key)
    )
      a[key] =
        typeof v === "number"
          ? Math.round(v * 100) / 100
          : typeof v === "object"
            ? !!v
            : v;
  }
  if(u.urn)a.urn=u.urn.map(e=>({side:e.side==null?undefined:1-e.side}));
  a.x = 1000 - a.x;
  if (u.biteTargets && u.bite != null)
    a.biteTargets = u.biteTargets.map(v => ({...mirrorPoint(v), id:v.id}));
  if (u.aim != null) a.aim = 1000 - u.aim;
  if (u.prey) a.prey = mirrorPoint(u.prey);
  if (u.stoneShot)
    a.stoneShot = {
      ...u.stoneShot,
      x: 1000 - u.stoneShot.x,
      q: mirrorPoint(u.stoneShot.q),
    };
  if (u.lift) a.lift = { q: mirrorPoint(u.lift.q), left: u.lift.left };
  if (u.carrier?.lift)
    a.carrier = { s: 1 - u.carrier.s, lift: { left: u.carrier.lift.left } };
  if (u.wrap) {
    a.wrap = { ids:u.wrap.targets.filter(v=>v.coil===u && live(v)).map(v=>v.id) };
    a.wrapStart = u.wrapStart;
  }
  if (u.root && u.rootedBy) {
    a.rootedBy = mirrorPoint(u.rootedBy);
    a.gripStart = u.gripStart;
  }
  if (u.wind >= 0) a.wind = u.wind;
  if (u.coil) a.coil = true;
  if (u.soulMarks) a.soulMarks = u.soulMarks.map(({ until }) => ({ until }));
  return a;
}
function guestPlayer(p, own, final) {
  const a = {};
  for (const k of "f levels paths path faith barracks div ult lost mythLost stormStart skyUntil freezeUntil portal mist gates gateCount goddess ascend".split(
    " ",
  ))
    a[k] = p[k];
  if (own || final)
    for (const k of "g lane t productionTicks cd kills passed bonus basicLosses".split(
      " ",
    ))
      a[k] = p[k];
  if (final) a.matchStats = p.matchStats;
  a.fallen = p.fallen.map(mirrorPoint);
  a.wrapped = p.wrapped.map(({ u }) => ({ u: mirrorPoint(u) }));
  return a;
}
const effectIDs = new WeakMap();
let effectIndex = 0;
function guestView(g) {
  const final = g.winner >= 0;
  return {
    time: g.time,
    ticks: g.ticks,
    id: g.id,
    bar: 100 - g.bar,
    winner: final ? 1 - g.winner : -1,
    ps: [guestPlayer(g.ps[1], true, final), guestPlayer(g.ps[0], false, final)],
    units: g.units.map(guestUnit),
    embers:g.embers?.map(e=>({...e,x:1000-e.x,side:e.side==null?undefined:1-e.side})),
    zones: g.zones.map((z) => ({
      start: 1000 - z.start,
      end: 1000 - z.end,
      lane: z.lane,
    })),
    fx: g.fx.map((e) => {
      if (!effectIDs.has(e)) effectIDs.set(e, ++effectIndex);
      const a = { ...e, x: 1000 - e.x, s: 1 - e.s, eid: effectIDs.get(e) };
      delete a.heard;
      if (e.end != null) a.end = 1000 - e.end;
      if (e.type === "score") a.text = e.text.split("   ")[0];
      return a;
    }),
    history: final
      ? g.history.map((h) => ({ time: h.time, bar: 100 - h.bar }))
      : undefined,
  };
}
function sendState(m) {
  if (!G || !m.connected) return;
  netSend(m, {
    type: "state",
    n: ++m.serial,
    ack: m.ack,
    failed: m.failed,
    ask: m.ask || 0,
    paused: !!m.paused,
    game: guestView(G),
  });
}
function guestSnapshot(m, d) {
  if (!Number.isSafeInteger(d.n) || d.n <= m.received || !d.game) return;
  // Remote data never supplies markup to the existing HUD and results screens.
  if (/[<>]/.test(JSON.stringify(d.game))) return;
  const g = d.game;
  if (
    !Array.isArray(g.ps) ||
    g.ps.length !== 2 ||
    !g.ps.every((p) => Number.isInteger(p.f) && factions[p.f])
  )
    return;
  if (!m.playing) {
    if (!m.ready) return;
    countdown = null;
    $("menu").classList.remove("counting");
    m.chosen = g.ps.map((p) => p.f);
    start();
  }
  const old = new Map(G.units.map((u) => [u.id, u])),
    heard = new Set(G.fx.map((e) => e.eid));
  for (const u of g.units) {
    const b = old.get(u.id);
    u.prevX = b ? b.prevX + ((b.x - b.prevX) * acc) / step : u.x;
    u.prevDistance = b ? b.distance || 0 : u.distance || 0;
    u.depth = b?.depth || 0;
    u.lastDraw = b?.lastDraw;
  }
  for (const e of g.fx) e.heard = heard.has(e.eid);
  if (g.id !== G.id) beep(215, 0.09, 0.022);
  const refresh = m.ask !== d.ask || m.paused !== d.paused;
  const accepted = m.pending.filter((c) => c[0] <= d.ack);
  m.pending = m.pending.filter((c) => c[0] > d.ack);
  for (const [seq, k] of accepted) {
    if (seq === d.failed)
      toast(
        k === "cast"
          ? "Kraft noch nicht bereit oder kein gültiges Ziel."
          : "Kauf nicht möglich.",
      );
    else if (k === "cast" || k === "buy") beep(600, 0.2);
  }
  for (const [, k, i] of m.pending) {
    if (k === "lane") g.ps[0].lane = i;
    if (k === "unit") g.ps[0].t = i;
  }
  G = g;
  acc = 0;
  m.arrived = performance.now();
  m.received = d.n;
  m.ask = d.ask;
  m.paused = d.paused;
  if (g.winner >= 0) {
    finishOnline(m);
    return;
  }
  if (refresh && panel === "pause") pause();
  if (accepted.some((c) => c[1] === "buy")) refreshNetPanel();
}
function refreshNetPanel() {
  const y = overlay.firstElementChild?.scrollTop || 0;
  if (panel === "upgrade") book(index);
  else if (panel === "faith") faith();
  else if (panel === "training") trainingPanel();
  else if (panel === "opponent") opponentPage();
  else return;
  overlay.firstElementChild.scrollTop = y;
}
function finishOnline(m) {
  if (m.finished) return;
  m.finished = Date.now();
  netStatus("");
  if (m.host) sendState(m);
  else netSend(m, { type: "done" });
  end();
}
function receiveNet(m, d) {
  if (d.v !== 1) return;
  m.last = Date.now();
  if (m.finished) {
    if (d.type === "done") m.confirmed = true;
    if (!m.host && d.type === "state") netSend(m, { type: "done" });
    return;
  }
  if (m.host && countdown && d.type === "ready" && d.ready === false) {
    countdown = null;
    $("menu").classList.remove("counting");
    netStatus("");
  }
  if (d.type === "leave") return lobby("Dein Gegner hat den Raum verlassen.");
  if (
    d.type === "ready" &&
    !m.playing &&
    !countdown &&
    Number.isInteger(d.choice) &&
    d.choice >= -1 &&
    d.choice < factions.length
  ) {
    const name = cleanName(d.name) || "Gegner";
    const changed =
      !m.peer ||
      m.peer.name !== name ||
      m.peer.choice !== d.choice ||
      m.peer.ready !== d.ready;
    m.peer = { name, choice: d.choice, ready: d.ready === true };
    if (changed) renderRoom();
  }
  if (
    !m.host &&
    d.type === "start" &&
    !m.playing &&
    m.ready &&
    Array.isArray(d.choices) &&
    d.choices.length === 2 &&
    d.choices.every((f) => Number.isInteger(f) && factions[f])
  ) {
    m.chosen = d.choices.slice().reverse();
    if (!countdown) beginCountdown();
    countdown.left = clamp(d.left, 1, 5000);
  }
  if (m.host && m.playing && d.type === "inputs") applyInputs(m, d.commands);
  if (!m.host && d.type === "state") guestSnapshot(m, d);
}
function onlineTick(now, dt) {
  const m = mp;
  if (m.host) {
    if (!m.paused && !m.stalled) acc = advance(G, min(0.25, dt), false);
  } else acc = step * clamp((now - (m.arrived || now)) / 100, 0, 1);
  if (panel && now - (m.panelAt || 0) > 800) {
    m.panelAt = now;
    const key = JSON.stringify(
      G.ps.map((p) => [
        floor(p.g),
        p.levels,
        p.div,
        p.paths,
        p.barracks,
        p.ult,
        p.lost,
        p.mythLost,
      ]),
    );
    if (key !== m.panelKey) {
      m.panelKey = key;
      refreshNetPanel();
    }
  }
}
