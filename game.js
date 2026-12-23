(() => {
  "use strict";

  const COLS = 8;
  const ROWS = 6;
  const TURN_LIMIT = 5;
  const DIRECTIONS = [
    { name: "Up", short: "↑", dx: 0, dy: -1 },
    { name: "Right", short: "→", dx: 1, dy: 0 },
    { name: "Down", short: "↓", dx: 0, dy: 1 },
    { name: "Left", short: "←", dx: -1, dy: 0 }
  ];
  const LEVELS = [
    {
      id: 1,
      name: "The First Page",
      chapter: "PAGE I · A GENTLE BEGINNING",
      ink: 22,
      goal: 34,
      lanes: [{ name: "The First Door", hot: "cinder", cold: "rime", goal: 34, x0: 0, x1: 7, y0: 0, y1: 5 }],
      cells: [
        { id: "cinder", kind: "hot", x: 0, y: 2, temp: 100, dir: 1, label: "Sun ember" },
        { id: "rime", kind: "cold", x: 6, y: 2, temp: 0, dir: 3, label: "Frost ember" }
      ],
      walls: [],
      note: "A cool breath waits beyond the gap."
    },
    {
      id: 2,
      name: "The Divided Chapter",
      chapter: "PAGE II · TWO CIRCUITS",
      ink: 16,
      goal: 64,
      lanes: [
        { name: "West Door", hot: "cinder-west", cold: "rime-west", goal: 32, x0: 0, x1: 3, y0: 0, y1: 5 },
        { name: "East Door", hot: "cinder-east", cold: "rime-east", goal: 32, x0: 4, x1: 7, y0: 0, y1: 5 }
      ],
      cells: [
        { id: "cinder-west", kind: "hot", x: 0, y: 1, temp: 100, dir: 1, label: "West sun" },
        { id: "rime-west", kind: "cold", x: 3, y: 1, temp: 0, dir: 3, label: "West frost" },
        { id: "cinder-east", kind: "hot", x: 4, y: 4, temp: 100, dir: 0, label: "East sun" },
        { id: "rime-east", kind: "cold", x: 7, y: 4, temp: 0, dir: 1, label: "East frost" }
      ],
      walls: [{ x: 3.5, y: 0, vertical: true }],
      note: "Two lanes. Neither door opens alone."
    }
  ];

  const byId = id => document.getElementById(id);
  const screens = ["landing-screen", "howto-screen", "select-screen", "game-screen"].map(byId);
  const canvas = byId("game-canvas");
  const ctx = canvas.getContext("2d");
  const state = {
    level: null,
    cells: [],
    laneEnergy: [],
    actions: 0,
    cycleActions: 0,
    gravity: 2,
    ink: 0,
    selected: null,
    cursor: { x: 0, y: 0 },
    paused: false,
    completed: [false, false],
    sound: true,
    audio: null,
    particles: [],
    links: [],
    pointer: null,
    toastTimer: 0,
    score: 0,
    ended: false
  };
  let board = { x: 0, y: 0, w: 0, h: 0, cell: 0 };
  let howtoReturnToGame = false;

  function switchScreen(name) {
    screens.forEach(screen => screen.classList.toggle("hidden", screen.id !== name));
    byId("pause-button").classList.toggle("hidden", name !== "game-screen");
    if (name === "game-screen") resizeCanvas();
  }

  function openHowTo(fromGame = false) {
    howtoReturnToGame = fromGame;
    if (fromGame) {
      state.paused = true;
      updateHud();
      byId("howto-begin").textContent = "Return to the page";
    } else {
      byId("howto-begin").innerHTML = 'Choose a page <span aria-hidden="true">→</span>';
    }
    pageTransition(() => switchScreen("howto-screen"));
  }

  function returnFromHowTo() {
    if (howtoReturnToGame) {
      howtoReturnToGame = false;
      switchScreen("game-screen");
      showEndModal("pause");
    } else {
      switchScreen("landing-screen");
    }
  }

  function pageTransition(callback) {
    const flash = byId("page-flash");
    flash.classList.remove("turn");
    void flash.offsetWidth;
    flash.classList.add("turn");
    window.setTimeout(callback, 245);
  }

  function updateLevelCards() {
    const open = state.completed[0];
    const card = byId("level-two-button");
    card.classList.toggle("locked", !open);
    card.setAttribute("aria-disabled", String(!open));
    byId("level-two-status").innerHTML = open
      ? 'Page revealed <span>→</span>'
      : 'Complete the first page to open <span>⌑</span>';
    byId("level-one-status").innerHTML = state.completed[0]
      ? 'Read again <span>↻</span>'
      : 'Ready to read <span>→</span>';
  }

  function startLevel(index) {
    if (index === 1 && !state.completed[0]) return;
    const level = LEVELS[index];
    state.level = level;
    state.cells = level.cells.map(cell => ({ ...cell }));
    state.laneEnergy = level.lanes.map(() => 0);
    state.actions = 0;
    state.cycleActions = 0;
    state.gravity = 2;
    state.ink = level.ink;
    state.selected = null;
    state.cursor = { x: 0, y: 0 };
    state.paused = false;
    state.ended = false;
    state.score = 0;
    state.particles = [];
    state.links = [];
    byId("game-chapter").textContent = level.chapter;
    byId("game-level-name").textContent = level.name;
    byId("board-note").textContent = level.note;
    byId("modal-layer").classList.add("hidden");
    updateHud();
    switchScreen("game-screen");
    pageTransition(() => {
      canvas.focus({ preventScroll: true });
      showToast(index === 0
        ? "Move the sun ember five spaces. The page will show you what gravity can do."
        : "Join both pairs, then tend each circuit until both doors wake.");
    });
    playTone(390, 0.08, "sine");
  }

  function cellAt(x, y) {
    return state.cells.find(cell => cell.x === x && cell.y === y) || null;
  }

  function selectedCell() {
    return state.cells.find(cell => cell.id === state.selected) || null;
  }

  function inBounds(x, y) {
    return x >= 0 && x < COLS && y >= 0 && y < ROWS;
  }

  function inCellLane(cell, x, y) {
    const lane = state.level.lanes.find(item => item.hot === cell.id || item.cold === cell.id);
    return x >= lane.x0 && x <= lane.x1 && y >= lane.y0 && y <= lane.y1;
  }

  function canMove(cell, x, y) {
    if (!cell || !inBounds(x, y) || cellAt(x, y) || !inCellLane(cell, x, y)) return false;
    return Math.abs(x - cell.x) + Math.abs(y - cell.y) === 1;
  }

  function selectCell(cell) {
    state.selected = cell ? cell.id : null;
    if (cell) state.cursor = { x: cell.x, y: cell.y };
    updateHud();
  }

  function activateOrSelect() {
    if (!state.level || state.paused || state.ended) return;
    if (connectedLanes().length) {
      stokeHeat();
      return;
    }
    if (state.selected) {
      selectCell(null);
      return;
    }
    const cell = cellAt(state.cursor.x, state.cursor.y);
    if (cell) selectCell(cell);
    else stokeHeat();
  }

  function connectedLanes() {
    return state.level.lanes.map((lane, index) => {
      const hot = state.cells.find(cell => cell.id === lane.hot);
      const cold = state.cells.find(cell => cell.id === lane.cold);
      const direction = DIRECTIONS[hot.dir];
      const facing = hot.x + direction.dx === cold.x && hot.y + direction.dy === cold.y &&
        cold.x + DIRECTIONS[cold.dir].dx === hot.x && cold.y + DIRECTIONS[cold.dir].dy === hot.y;
      return facing ? { index, lane, hot, cold } : null;
    }).filter(Boolean);
  }

  function moveSelected(dx, dy) {
    const cell = selectedCell();
    if (!cell) {
      state.cursor.x = Math.max(0, Math.min(COLS - 1, state.cursor.x + dx));
      state.cursor.y = Math.max(0, Math.min(ROWS - 1, state.cursor.y + dy));
      const under = cellAt(state.cursor.x, state.cursor.y);
      if (under) selectCell(under);
      draw();
      return false;
    }
    const x = cell.x + dx;
    const y = cell.y + dy;
    if (!canMove(cell, x, y)) {
      playTone(130, 0.045, "triangle");
      state.cursor = { x: cell.x, y: cell.y };
      draw();
      return false;
    }
    cell.x = x;
    cell.y = y;
    state.cursor = { x, y };
    state.score += 10;
    validAction();
    playTone(cell.kind === "hot" ? 250 : 510, 0.055, cell.kind === "hot" ? "sine" : "triangle");
    updateHud();
    return true;
  }

  function rotateSelected() {
    const cell = selectedCell();
    if (!cell) {
      restartLevel();
      return;
    }
    cell.dir = (cell.dir + 1) % 4;
    state.score += 5;
    validAction();
    playTone(460 + cell.dir * 65, 0.07, "sine");
    updateHud();
  }

  function stokeHeat() {
    if (!state.level || state.paused || state.ended) return;
    if (connectedLanes().length === 0) {
      showToast("First bring a hot and cold pair together, rune to rune.");
      playTone(140, 0.06, "triangle");
      return;
    }
    state.score += 15;
    validAction();
    if (connectedLanes().length) playTone(620, 0.11, "sine");
    updateHud();
  }

  function validAction() {
    if (state.paused || state.ended) return;
    state.actions += 1;
    state.cycleActions += 1;
    state.ink -= 1;
    flowHeat();
    if (state.cycleActions >= TURN_LIMIT) {
      state.cycleActions = 0;
      state.gravity = (state.gravity + 1) % 4;
      applyGravity();
      showToast(`Gravity turns ${DIRECTIONS[state.gravity].short} ${DIRECTIONS[state.gravity].name.toLowerCase()}. The embers shift.`);
      playTone(210, 0.22, "triangle");
    }
    updateHud();
    checkEndConditions();
  }

  function flowHeat() {
    const active = connectedLanes();
    const newLinks = [];
    active.forEach(({ index, lane, hot, cold }) => {
      const difference = Math.max(0, hot.temp - cold.temp);
      const transfer = Math.min(difference * 0.24, difference / 2);
      if (transfer < 0.02) return;
      hot.temp -= transfer;
      cold.temp += transfer;
      state.laneEnergy[index] += transfer;
      newLinks.push({ hot: { x: hot.x, y: hot.y }, cold: { x: cold.x, y: cold.y }, lane: index });
      const laneCharge = state.laneEnergy[index];
      if (laneCharge >= lane.goal) state.laneEnergy[index] = lane.goal;
    });
    state.links = newLinks;
    newLinks.forEach(link => spawnSparks(link.hot, link.cold, link.lane));
    if (newLinks.length) {
      state.score += Math.round(newLinks.reduce((sum, link) => sum + 4, 0));
      if (state.laneEnergy.every((charge, index) => charge >= state.level.lanes[index].goal)) {
        state.laneEnergy = state.level.lanes.map(lane => lane.goal);
      }
    }
    if (state.laneEnergy.every((charge, index) => charge >= state.level.lanes[index].goal) && !state.ended) {
      state.ended = true;
      state.score += state.ink * 20;
      updateHud();
      window.setTimeout(() => showEndModal("victory"), 450);
      playTone(790, 0.35, "sine");
    }
  }

  function applyGravity() {
    const direction = DIRECTIONS[state.gravity];
    const ordered = [...state.cells].sort((a, b) => {
      const aDepth = a.x * direction.dx + a.y * direction.dy;
      const bDepth = b.x * direction.dx + b.y * direction.dy;
      return bDepth - aDepth;
    });
    const moved = [];
    ordered.forEach(cell => {
      const x = cell.x + direction.dx;
      const y = cell.y + direction.dy;
      if (canMove(cell, x, y)) {
        cell.x = x;
        cell.y = y;
        moved.push(cell);
      }
    });
    if (moved.length) {
      state.particles.push({ kind: "dust", x: board.x + board.w / 2, y: board.y + board.h / 2, life: 0.5 });
    }
  }

  function checkEndConditions() {
    if (state.ended) return;
    if (state.ink <= 0) {
      state.ink = 0;
      state.ended = true;
      updateHud();
      window.setTimeout(() => showEndModal("failure"), 260);
      playTone(145, 0.35, "sawtooth");
      return;
    }
    const impossible = state.level.lanes.some((lane, index) => {
      const hot = state.cells.find(cell => cell.id === lane.hot);
      const cold = state.cells.find(cell => cell.id === lane.cold);
      const remainingPotential = Math.max(0, hot.temp - cold.temp) / 2;
      return state.laneEnergy[index] + remainingPotential + 0.01 < lane.goal;
    });
    if (impossible) {
      state.ended = true;
      window.setTimeout(() => showEndModal("failure", true), 260);
    }
  }

  function updateHud() {
    if (!state.level) return;
    const total = state.laneEnergy.reduce((sum, value) => sum + value, 0);
    byId("ink-value").textContent = state.ink;
    const inkPercent = Math.max(0, state.ink / state.level.ink * 100);
    byId("ink-fill").style.width = `${inkPercent}%`;
    byId("ink-fill").classList.toggle("low", inkPercent < 30);
    byId("energy-value").innerHTML = `${Math.floor(total)}<span> / ${state.level.goal}</span>`;
    byId("gravity-value").textContent = DIRECTIONS[state.gravity].name;
    byId("gravity-icon").textContent = DIRECTIONS[state.gravity].short;
    byId("action-value").innerHTML = `${state.cycleActions} <span>/ ${TURN_LIMIT}</span>`;
    byId("door-list").innerHTML = state.level.lanes.map((lane, index) => {
      const charge = state.laneEnergy[index];
      const percent = Math.min(100, charge / lane.goal * 100);
      const open = percent >= 100;
      return `<div class="door-row ${open ? "open" : ""}"><span>${lane.name}</span><strong>${open ? "AWAKE" : `${Math.floor(charge)} / ${lane.goal}`}</strong><div class="door-progress"><i style="width:${percent}%"></i></div></div>`;
    }).join("");
    const cell = selectedCell();
    byId("selected-name").textContent = cell ? cell.label : "Nothing selected";
    byId("selected-details").textContent = cell
      ? `${cell.kind === "hot" ? "Hot" : "Cool"} · ${Math.round(cell.temp)}° · port ${DIRECTIONS[cell.dir].short}`
      : "Click a glowing cell to begin.";
    byId("tend-button").disabled = connectedLanes().length === 0 || state.paused || state.ended;
    byId("score-value").innerHTML = `PAGE SCORE&nbsp; ${state.score.toLocaleString()}`;
    byId("context-hint").textContent = getContextHint();
    draw();
  }

  function getContextHint() {
    const connected = connectedLanes();
    if (!connected.length) {
      if (state.level.id === 1 && state.actions < 5) return `Move the sun ember toward the frost ember. ${5 - state.actions} small step${5 - state.actions === 1 ? "" : "s"} until gravity turns.`;
      return "Touch each hot/cold pair, then face their rune ports toward one another.";
    }
    const incomplete = connected.find(({ index, lane }) => state.laneEnergy[index] < lane.goal);
    if (incomplete) return `The ${incomplete.lane.name.toLowerCase()} is warming. Tend the heat to send more power to its door.`;
    return "Every door on this page is awake.";
  }

  function showEndModal(result, unwinnable = false) {
    const layer = byId("modal-layer");
    const actions = byId("modal-actions");
    actions.replaceChildren();
    if (result === "pause") {
      setModal("A moment of stillness", "The page is paused.", "The ink will wait while you gather your thoughts.", "Ⅱ");
      actions.append(
        makeButton("Return to the page", "button-primary", resumeGame),
        makeButton("Restart this page", "button-quiet", restartLevel),
        makeButton("Choose another page", "button-quiet", returnToPages)
      );
    } else if (result === "victory") {
      const final = state.level.id === 2;
      if (!final) state.completed[0] = true;
      if (final) state.completed[1] = true;
      saveProgress();
      updateLevelCards();
      setModal(final ? "The manuscript remembers" : "A door remembers its warmth", final ? "The last page is whole." : "The First Page is awake.", final ? `Both doors are open. You restored the shifting manuscript with ${state.score.toLocaleString()} page points.` : `You found the first circuit. ${state.ink} strokes of ink remain; the second page is now yours.`, "✦");
      if (final) {
        actions.append(makeButton("Play again from the beginning", "button-primary", () => startLevel(0)));
        actions.append(makeButton("Return to the page", "button-quiet", closeModal));
      } else {
        actions.append(makeButton("Turn to the next page", "button-primary", () => startLevel(1)));
        actions.append(makeButton("Read this page again", "button-quiet", () => startLevel(0)));
        actions.append(makeButton("Choose a page", "button-quiet", returnToPages));
      }
    } else {
      setModal("The margin is blank", unwinnable ? "The thermal song has gone quiet." : "The ink has faded away.", unwinnable ? "Too little heat remains to wake every door. Turn back and try a different arrangement." : "The page slipped away before every door could wake. A new reading begins with fresh embers.", "⌁");
      actions.append(makeButton("Try this page again", "button-primary", restartLevel));
      actions.append(makeButton("Choose a page", "button-quiet", returnToPages));
    }
    layer.classList.remove("hidden");
    const firstButton = actions.querySelector("button");
    if (firstButton) firstButton.focus({ preventScroll: true });
  }

  function setModal(eyebrow, title, copy, sigil) {
    byId("modal-eyebrow").textContent = eyebrow;
    byId("modal-title").textContent = title;
    byId("modal-copy").textContent = copy;
    byId("modal-sigil").textContent = sigil;
  }

  function makeButton(text, className, action) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `button ${className}`;
    button.textContent = text;
    button.addEventListener("click", action, { once: true });
    return button;
  }

  function pauseGame() {
    if (!state.level || state.ended || state.paused) return;
    state.paused = true;
    updateHud();
    showEndModal("pause");
  }

  function resumeGame() {
    state.paused = false;
    byId("modal-layer").classList.add("hidden");
    updateHud();
    canvas.focus({ preventScroll: true });
  }

  function closeModal() {
    byId("modal-layer").classList.add("hidden");
    state.paused = false;
    updateHud();
  }

  function restartLevel() {
    if (!state.level) return;
    const index = state.level.id - 1;
    startLevel(index);
  }

  function returnToPages() {
    state.paused = false;
    byId("modal-layer").classList.add("hidden");
    updateLevelCards();
    switchScreen("select-screen");
  }

  function saveProgress() {
    try {
      localStorage.setItem("emberbound-progress", JSON.stringify(state.completed));
    } catch (error) {
      showToast("Progress could not be saved on this browser. You can still keep playing.");
    }
  }

  function loadProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem("emberbound-progress") || "[]");
      if (Array.isArray(saved)) state.completed = [saved[0] === true, saved[1] === true];
    } catch (error) {
      state.completed = [false, false];
    }
    updateLevelCards();
  }

  function showToast(message) {
    const toast = byId("toast");
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2700);
  }

  function playTone(frequency, duration, type) {
    if (!state.sound) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!state.audio) state.audio = new AudioContextClass();
      if (state.audio.state === "suspended") state.audio.resume();
      const oscillator = state.audio.createOscillator();
      const gain = state.audio.createGain();
      oscillator.type = type || "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, state.audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.045, state.audio.currentTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, state.audio.currentTime + duration);
      oscillator.connect(gain);
      gain.connect(state.audio.destination);
      oscillator.start();
      oscillator.stop(state.audio.currentTime + duration + 0.02);
    } catch (error) {
      showToast("Sound could not start. Use the sound button to try again.");
    }
  }

  function toggleSound() {
    state.sound = !state.sound;
    byId("sound-toggle").textContent = state.sound ? "♫" : "♪";
    byId("sound-toggle").title = state.sound ? "Sound on" : "Sound off";
    byId("sound-toggle").setAttribute("aria-label", state.sound ? "Turn sound off" : "Turn sound on");
    if (state.sound) playTone(520, 0.08, "sine");
  }

  function showLesson(topic) {
    const lessons = {
      cells: {
        symbol: "☼", kicker: "The living circuit", heading: "Make the runes meet.",
        copy: "Select a cell, then move it one space at a time. Hot and cold cells exchange heat only when they touch and their little ports face one another. Each exchange feeds that page’s door.",
        demo: '<span class="demo-cell hot-demo">H <i>›</i></span><span class="demo-flow">···</span><span class="demo-cell cold-demo"><i>‹</i> C</span>',
        label: "Diagram: hot and cold cells facing one another"
      },
      gravity: {
        symbol: "⟳", kicker: "The page has its own pull", heading: "Every fifth action, gravity turns.",
        copy: "A move, rune turn, or heat-tending stroke counts as one action. At five, the pull turns clockwise and nudges every cell one space in that direction. Keep pairs together—or use the new pull to your advantage.",
        demo: '<span class="demo-cell hot-demo">☼</span><span class="demo-flow">↓ &nbsp; ↙</span><span class="demo-cell cold-demo">❄</span>',
        label: "Diagram: gravity turns and shifts the cells"
      },
      ink: {
        symbol: "⌁", kicker: "An old page cannot wait forever", heading: "Spend each stroke with care.",
        copy: "The ink counts down with every valid move, rune turn, and heat-tending stroke. The First Page gives you room to learn; the Divided Chapter is tighter. Open every required door before the last mark disappears.",
        demo: '<span class="demo-cell hot-demo">✦</span><span class="demo-flow">━━━━</span><span class="demo-cell cold-demo">⌑</span>',
        label: "Diagram: ink runs down as actions are spent"
      }
    };
    const lesson = lessons[topic];
    byId("lesson-symbol").textContent = lesson.symbol;
    byId("lesson-kicker").textContent = lesson.kicker;
    byId("lesson-heading").textContent = lesson.heading;
    byId("lesson-copy").textContent = lesson.copy;
    byId("lesson-demo").innerHTML = lesson.demo;
    byId("lesson-demo").setAttribute("aria-label", lesson.label);
    document.querySelectorAll(".lesson-tab").forEach(button => button.classList.toggle("active", button.dataset.lesson === topic));
  }

  function resizeCanvas() {
    if (!canvas || byId("game-screen").classList.contains("hidden")) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const width = rect.width;
    const height = rect.height;
    const cell = Math.min((width - 54) / COLS, (height - 44) / ROWS);
    board = { x: (width - cell * COLS) / 2, y: (height - cell * ROWS) / 2, w: cell * COLS, h: cell * ROWS, cell };
    draw();
  }

  function roundedRect(context, x, y, width, height, radius) {
    context.beginPath();
    context.roundRect(x, y, width, height, radius);
  }

  function draw() {
    if (!ctx || !canvas.width || !canvas.height || !state.level) return;
    const ratio = canvas.width / canvas.getBoundingClientRect().width;
    const width = canvas.width / ratio;
    const height = canvas.height / ratio;
    ctx.clearRect(0, 0, width, height);
    const c = board.cell;
    if (!c) return;

    const paper = ctx.createLinearGradient(board.x, board.y, board.x + board.w, board.y + board.h);
    paper.addColorStop(0, "#d9c49a");
    paper.addColorStop(.48, "#cbb387");
    paper.addColorStop(1, "#b99d6d");
    roundedRect(ctx, board.x - 8, board.y - 8, board.w + 16, board.h + 16, 4);
    ctx.fillStyle = "#31251a";
    ctx.fill();
    roundedRect(ctx, board.x - 5, board.y - 5, board.w + 10, board.h + 10, 3);
    ctx.fillStyle = "#a98655";
    ctx.fill();
    ctx.fillRect(board.x - 1, board.y - 1, board.w + 2, board.h + 2);
    ctx.fillStyle = paper;
    ctx.fillRect(board.x, board.y, board.w, board.h);

    ctx.save();
    ctx.beginPath();
    ctx.rect(board.x, board.y, board.w, board.h);
    ctx.clip();
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const px = board.x + x * c;
        const py = board.y + y * c;
        ctx.fillStyle = (x + y) % 2 ? "rgba(76,51,29,.025)" : "rgba(255,246,215,.045)";
        ctx.fillRect(px, py, c, c);
        ctx.strokeStyle = "rgba(91,64,35,.17)";
        ctx.lineWidth = 1;
        ctx.strokeRect(px, py, c, c);
        drawTileRune(px, py, c, x, y);
      }
    }
    drawLaneDoor();
    drawWalls();
    drawLinks();
    drawCells();
    drawCursor();
    drawParticles();
    ctx.restore();
    drawFrameGlyphs();
  }

  function drawTileRune(x, y, size, col, row) {
    if ((col * 3 + row * 5) % 7 !== 0) return;
    ctx.save();
    ctx.globalAlpha = .13;
    ctx.strokeStyle = "#685133";
    ctx.lineWidth = 1;
    const cx = x + size / 2, cy = y + size / 2, r = size * .11;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.moveTo(cx - r * 1.4, cy); ctx.lineTo(cx + r * 1.4, cy);
    ctx.moveTo(cx, cy - r * 1.4); ctx.lineTo(cx, cy + r * 1.4);
    ctx.stroke();
    ctx.restore();
  }

  function drawLaneDoor() {
    state.level.lanes.forEach((lane, index) => {
      const energy = state.laneEnergy[index];
      const open = energy >= lane.goal;
      const x = board.x + (lane.x1 + .5) * board.cell;
      const y = board.y + (lane.y0 + .5) * board.cell;
      const doorW = Math.min(30, board.cell * .38);
      const doorH = Math.min(36, board.cell * .48);
      const doorY = y - doorH / 2;
      ctx.save();
      ctx.fillStyle = open ? "rgba(249,195,103,.4)" : "rgba(61,43,29,.54)";
      ctx.strokeStyle = open ? "#ffe0a0" : "rgba(93,67,42,.72)";
      ctx.lineWidth = 2;
      roundedRect(ctx, x - doorW / 2, doorY, doorW, doorH, 8);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, doorY + doorH * .2, doorW * .3, Math.PI, 0);
      ctx.strokeStyle = open ? "#fff0b2" : "rgba(215,183,124,.56)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = open ? "#fff0b2" : "rgba(219,187,129,.62)";
      ctx.font = `${Math.max(10, board.cell * .21)}px Georgia`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(open ? "✧" : "⌑", x, doorY + doorH * .62);
      if (!open) {
        ctx.strokeStyle = "rgba(95,59,35,.75)";
        ctx.beginPath(); ctx.moveTo(x - doorW * .44, doorY + doorH * .45); ctx.lineTo(x + doorW * .44, doorY + doorH * .45); ctx.stroke();
      }
      ctx.restore();
    });
  }

  function drawWalls() {
    state.level.walls.forEach(wall => {
      if (wall.vertical) {
        const x = board.x + wall.x * board.cell;
        ctx.save();
        ctx.strokeStyle = "rgba(74,52,33,.7)";
        ctx.lineWidth = 3;
        ctx.setLineDash([board.cell * .19, board.cell * .11]);
        ctx.beginPath(); ctx.moveTo(x, board.y + wall.y * board.cell + 5); ctx.lineTo(x, board.y + board.h - 5); ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = "rgba(241,205,133,.3)";
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x - 3, board.y + 5); ctx.lineTo(x - 3, board.y + board.h - 5); ctx.stroke();
        ctx.restore();
      }
    });
  }

  function drawLinks() {
    state.level.lanes.forEach((lane, index) => {
      const hot = state.cells.find(cell => cell.id === lane.hot);
      const cold = state.cells.find(cell => cell.id === lane.cold);
      const port = DIRECTIONS[hot.dir];
      const isAdjacent = hot.x + port.dx === cold.x && hot.y + port.dy === cold.y &&
        cold.x + DIRECTIONS[cold.dir].dx === hot.x && cold.y + DIRECTIONS[cold.dir].dy === hot.y;
      if (!isAdjacent) return;
      const midpointX = board.x + (hot.x + cold.x + 1) * board.cell / 2;
      const midpointY = board.y + (hot.y + cold.y + 1) * board.cell / 2;
      ctx.save();
      ctx.globalAlpha = .45 + Math.sin(performance.now() / 170 + index) * .17;
      ctx.shadowBlur = 14; ctx.shadowColor = "#ffb650";
      ctx.strokeStyle = "#ffe0a0"; ctx.lineWidth = 3;
      ctx.beginPath();
      const hx = board.x + (hot.x + .5) * board.cell, hy = board.y + (hot.y + .5) * board.cell;
      const cx = board.x + (cold.x + .5) * board.cell, cy = board.y + (cold.y + .5) * board.cell;
      ctx.moveTo(hx + port.dx * board.cell * .28, hy + port.dy * board.cell * .28);
      ctx.lineTo(cx - port.dx * board.cell * .28, cy - port.dy * board.cell * .28);
      ctx.stroke();
      for (let bead = 0; bead < 3; bead++) {
        const t = (performance.now() / 700 + bead / 3) % 1;
        ctx.beginPath();
        ctx.arc(hx + (cx - hx) * t, hy + (cy - hy) * t, Math.max(1.5, board.cell * .035), 0, Math.PI * 2);
        ctx.fillStyle = bead % 2 ? "#a9e2ef" : "#fff1bc";
        ctx.fill();
      }
      ctx.restore();
    });
  }

  function drawCells() {
    state.cells.forEach(cell => {
      const size = board.cell;
      const cx = board.x + (cell.x + .5) * size;
      const cy = board.y + (cell.y + .5) * size;
      const radius = size * .31;
      const hot = cell.kind === "hot";
      const selected = cell.id === state.selected;
      ctx.save();
      if (selected) {
        ctx.beginPath(); ctx.arc(cx, cy, radius + size * .14, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255,235,182,.8)"; ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([]);
      }
      ctx.shadowBlur = hot ? 17 : 13;
      ctx.shadowColor = hot ? "rgba(237,91,41,.52)" : "rgba(67,158,200,.5)";
      const gradient = ctx.createRadialGradient(cx - radius * .35, cy - radius * .4, 1, cx, cy, radius * 1.15);
      if (hot) {
        gradient.addColorStop(0, "#fff0bb"); gradient.addColorStop(.2, "#ffc269");
        gradient.addColorStop(.59, "#ed733c"); gradient.addColorStop(1, "#9d412c");
      } else {
        gradient.addColorStop(0, "#e6faff"); gradient.addColorStop(.25, "#a9e0ef");
        gradient.addColorStop(.63, "#5dabc8"); gradient.addColorStop(1, "#326783");
      }
      ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.fillStyle = gradient; ctx.fill();
      ctx.strokeStyle = hot ? "rgba(255,224,160,.9)" : "rgba(208,244,252,.83)";
      ctx.lineWidth = 1.4; ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.beginPath(); ctx.arc(cx, cy, radius * .72, 0, Math.PI * 2);
      ctx.strokeStyle = hot ? "rgba(106,48,30,.45)" : "rgba(32,81,103,.45)"; ctx.lineWidth = 1; ctx.stroke();
      ctx.save();
      ctx.translate(cx, cy); ctx.rotate(cell.dir * Math.PI / 2);
      ctx.beginPath(); ctx.moveTo(radius * .1, 0); ctx.lineTo(radius * .56, 0);
      ctx.lineTo(radius * .39, -radius * .16); ctx.moveTo(radius * .56, 0); ctx.lineTo(radius * .39, radius * .16);
      ctx.strokeStyle = hot ? "#622b20" : "#19495d"; ctx.lineWidth = 2; ctx.lineCap = "round"; ctx.stroke();
      ctx.restore();
      const tempY = cy + radius * .22;
      ctx.fillStyle = hot ? "#713522" : "#164b63";
      ctx.font = `600 ${Math.max(9, size * .18)}px Georgia`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(`${Math.round(cell.temp)}°`, cx, tempY);
      ctx.restore();
    });
  }

  function drawCursor() {
    if (state.selected) return;
    const x = board.x + (state.cursor.x + .5) * board.cell;
    const y = board.y + (state.cursor.y + .5) * board.cell;
    ctx.save(); ctx.strokeStyle = "rgba(255,246,214,.5)"; ctx.lineWidth = 1; ctx.setLineDash([3, 4]);
    ctx.beginPath(); ctx.arc(x, y, board.cell * .36, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }

  function drawParticles() {
    state.particles = state.particles.filter(particle => particle.life > 0);
    state.particles.forEach(particle => {
      particle.life -= .025;
      if (particle.kind === "dust") {
        ctx.save(); ctx.globalAlpha = particle.life;
        ctx.fillStyle = "#f4dcaa";
        for (let i = 0; i < 7; i++) {
          const angle = i * Math.PI * 2 / 7 + particle.life * 4;
          ctx.beginPath(); ctx.arc(particle.x + Math.cos(angle) * (1 - particle.life) * 25, particle.y + Math.sin(angle) * (1 - particle.life) * 18, 2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      } else {
        ctx.save(); ctx.globalAlpha = Math.max(0, particle.life);
        ctx.fillStyle = particle.color;
        ctx.beginPath(); ctx.arc(particle.x, particle.y, Math.max(1, particle.life * 3), 0, Math.PI * 2); ctx.fill();
        particle.x += particle.vx; particle.y += particle.vy;
        ctx.restore();
      }
    });
  }

  function spawnSparks(hot, cold) {
    for (let i = 0; i < 4; i++) {
      const t = Math.random();
      const startX = board.x + (hot.x + .5) * board.cell;
      const startY = board.y + (hot.y + .5) * board.cell;
      const endX = board.x + (cold.x + .5) * board.cell;
      const endY = board.y + (cold.y + .5) * board.cell;
      state.particles.push({
        kind: "spark", life: .7 + Math.random() * .3,
        x: startX + (endX - startX) * t, y: startY + (endY - startY) * t,
        vx: (Math.random() - .5) * .5, vy: (Math.random() - .5) * .5,
        color: i % 2 ? "#b6ecf4" : "#fff0bc"
      });
    }
  }

  function drawFrameGlyphs() {
    const px = 13, py = 12;
    ctx.save(); ctx.fillStyle = "rgba(255,230,181,.67)";
    ctx.font = "16px Georgia"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("✧", px, py); ctx.fillText("✧", canvas.clientWidth - px, py);
    ctx.fillText("✧", px, canvas.clientHeight - py); ctx.fillText("✧", canvas.clientWidth - px, canvas.clientHeight - py);
    ctx.restore();
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function cellFromPoint(point) {
    const x = Math.floor((point.x - board.x) / board.cell);
    const y = Math.floor((point.y - board.y) / board.cell);
    return inBounds(x, y) ? { x, y } : null;
  }

  canvas.addEventListener("pointerdown", event => {
    if (!state.level || state.paused || state.ended) return;
    const point = canvasPoint(event);
    const tile = cellFromPoint(point);
    if (!tile) return;
    canvas.setPointerCapture(event.pointerId);
    const cell = cellAt(tile.x, tile.y);
    state.pointer = { id: event.pointerId, start: tile, cellId: cell ? cell.id : null, moved: false, point };
    if (cell) selectCell(cell.id === state.selected ? null : cell);
    draw();
  });

  canvas.addEventListener("pointermove", event => {
    if (!state.pointer || state.pointer.id !== event.pointerId) return;
    const point = canvasPoint(event);
    if (Math.hypot(point.x - state.pointer.point.x, point.y - state.pointer.point.y) > 7) state.pointer.moved = true;
  });

  canvas.addEventListener("pointerup", event => {
    if (!state.pointer || state.pointer.id !== event.pointerId) return;
    const pointer = state.pointer;
    state.pointer = null;
    if (pointer.cellId && pointer.moved) {
      const destination = cellFromPoint(canvasPoint(event));
      const cell = state.cells.find(item => item.id === pointer.cellId);
      if (destination && canMove(cell, destination.x, destination.y)) {
        selectCell(cell);
        moveSelected(destination.x - cell.x, destination.y - cell.y);
      }
    } else if (!pointer.cellId) {
      const destination = cellFromPoint(canvasPoint(event));
      const cell = destination && cellAt(destination.x, destination.y);
      if (cell) selectCell(cell);
      else if (state.selected && destination) {
        const active = selectedCell();
        const dx = destination.x - active.x, dy = destination.y - active.y;
        if (Math.abs(dx) + Math.abs(dy) === 1) moveSelected(dx, dy);
        else showToast("Cells move one neighboring space at a time.");
      } else if (destination) {
        state.cursor = destination;
        draw();
      }
    }
  });

  canvas.addEventListener("pointercancel", () => { state.pointer = null; });

  document.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();
    if (!byId("game-screen").classList.contains("hidden") &&
      ["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
    if (byId("howto-screen").classList.contains("hidden") === false && key === "escape") {
      returnFromHowTo();
      return;
    }
    if (!byId("game-screen").classList.contains("hidden")) {
      if (key === "p" || key === "escape") {
        if (state.paused) resumeGame(); else pauseGame();
        return;
      }
      if (state.paused || state.ended) return;
      if (key === "arrowup" || key === "w") moveSelected(0, -1);
      else if (key === "arrowdown" || key === "s") moveSelected(0, 1);
      else if (key === "arrowleft" || key === "a") moveSelected(-1, 0);
      else if (key === "arrowright" || key === "d") moveSelected(1, 0);
      else if (key === "r") rotateSelected();
      else if (key === " " || key === "enter") activateOrSelect();
    }
  });

  byId("start-button").addEventListener("click", () => { updateLevelCards(); pageTransition(() => switchScreen("select-screen")); });
  byId("landing-help-button").addEventListener("click", () => openHowTo());
  byId("help-button").addEventListener("click", () => {
    const fromGame = !byId("game-screen").classList.contains("hidden") && !state.paused && !state.ended;
    openHowTo(fromGame);
  });
  byId("howto-back").addEventListener("click", returnFromHowTo);
  byId("howto-begin").addEventListener("click", () => {
    if (howtoReturnToGame) {
      returnFromHowTo();
    } else {
      updateLevelCards();
      pageTransition(() => switchScreen("select-screen"));
    }
  });
  document.querySelectorAll(".lesson-tab").forEach(button => button.addEventListener("click", () => showLesson(button.dataset.lesson)));
  byId("level-one-button").addEventListener("click", () => pageTransition(() => startLevel(0)));
  byId("level-two-button").addEventListener("click", () => {
    if (!state.completed[0]) return;
    pageTransition(() => startLevel(1));
  });
  byId("select-back").addEventListener("click", () => pageTransition(() => switchScreen("landing-screen")));
  byId("sound-toggle").addEventListener("click", toggleSound);
  byId("pause-button").addEventListener("click", pauseGame);
  byId("restart-button").addEventListener("click", restartLevel);
  byId("game-menu-button").addEventListener("click", returnToPages);
  byId("tend-button").addEventListener("click", stokeHeat);
  byId("modal-layer").addEventListener("click", event => {
    if (event.target === byId("modal-layer") && state.paused) resumeGame();
  });
  document.querySelectorAll(".mobile-controls [data-move]").forEach(button => {
    button.addEventListener("click", () => {
      const vector = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] }[button.dataset.move];
      moveSelected(vector[0], vector[1]);
    });
  });
  document.querySelector('.mobile-controls [data-action="select"]').addEventListener("click", activateOrSelect);

  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("orientationchange", () => window.setTimeout(resizeCanvas, 150));
  function animationFrame() {
    if (!byId("game-screen").classList.contains("hidden") && !state.paused && !state.ended) draw();
    window.requestAnimationFrame(animationFrame);
  }

  if (new URLSearchParams(window.location.search).get("test") === "1") {
    window.__emberboundTest = Object.freeze({
      reset() {
        state.completed = [false, false];
        state.level = null;
        state.cells = [];
        state.laneEnergy = [];
        state.actions = 0;
        state.cycleActions = 0;
        state.gravity = 2;
        state.ink = 0;
        state.selected = null;
        state.paused = false;
        state.ended = false;
        state.score = 0;
        state.particles = [];
        state.links = [];
        byId("modal-layer").classList.add("hidden");
        localStorage.removeItem("emberbound-progress");
        updateLevelCards();
        switchScreen("landing-screen");
      },
      unlockFirstPage() {
        state.completed[0] = true;
        updateLevelCards();
      },
      start(index) {
        if (index === 1 && !state.completed[0]) throw new Error("The second page is locked.");
        startLevel(index);
      },
      select(id) {
        const cell = state.cells.find(item => item.id === id);
        if (!cell) throw new Error(`No ember cell named ${id}.`);
        selectCell(cell);
      },
      move(dx, dy) {
        return moveSelected(dx, dy);
      },
      rotate() {
        rotateSelected();
      },
      tend() {
        stokeHeat();
      },
      pause() {
        pauseGame();
      },
      resume() {
        resumeGame();
      },
      restart() {
        restartLevel();
      },
      press(key) {
        document.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
      },
      snapshot() {
        return {
          level: state.level ? state.level.id : null,
          ink: state.ink,
          actions: state.actions,
          cycleActions: state.cycleActions,
          gravity: state.gravity,
          energies: [...state.laneEnergy],
          cells: state.cells.map(({ id, x, y, temp, dir }) => ({ id, x, y, temp, dir })),
          selected: state.selected,
          connectedLanes: connectedLanes().map(item => item.index),
          paused: state.paused,
          ended: state.ended,
          completed: [...state.completed]
        };
      }
    });
  }

  loadProgress();
  resizeCanvas();
  animationFrame();
})();
