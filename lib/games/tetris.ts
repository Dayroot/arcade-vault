// Port de references/started-games/03-tetris/game.js. Canvas lógico de 800×600.

import type { SkinId } from "@/lib/games";

export type TetrisState = {
  score: number;
  lines: number;
  level: number;
  status: "playing" | "gameover";
};

const W = 800;
const H = 600;
const COLS = 10;
const ROWS = 20;
const BLOCK = 30;
const BOARD_X = (W - COLS * BLOCK) / 2;
const LINE_SCORES = [0, 100, 300, 500, 800];
const KICKS = [0, -1, 1, -2, 2];
const GAME_KEYS = [
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "KeyX",
  "Space",
];

type Shape = number[][];
type Piece = { shape: Shape; x: number; y: number };

// Cada celda guarda el índice de su color.
const PIECES: Shape[] = [
  [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ], // I
  [
    [2, 2],
    [2, 2],
  ], // O
  [
    [0, 3, 0],
    [3, 3, 3],
    [0, 0, 0],
  ], // T
  [
    [0, 4, 4],
    [4, 4, 0],
    [0, 0, 0],
  ], // S
  [
    [5, 5, 0],
    [0, 5, 5],
    [0, 0, 0],
  ], // Z
  [
    [6, 0, 0],
    [6, 6, 6],
    [0, 0, 0],
  ], // J
  [
    [0, 0, 7],
    [7, 7, 7],
    [0, 0, 0],
  ], // L
  [
    [8, 8, 8],
    [8, 0, 8],
    [8, 8, 8],
  ], // tuerca
];

const CONTROLS = ["← →  MOVER", "↑ X  ROTAR", "↓  BAJAR", "ESPACIO  SOLTAR"];

function randomPiece(): Piece {
  const shape = PIECES[Math.floor(Math.random() * PIECES.length)];
  return {
    shape,
    x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2),
    y: 0,
  };
}

const rotateCW = (shape: Shape): Shape =>
  shape[0].map((_, c) => shape.map((row) => row[c]).reverse());

/** Segundos por fila. */
const dropInterval = (level: number) =>
  Math.max(100, 1000 - (level - 1) * 90) / 1000;

type Ctx = CanvasRenderingContext2D;
type TextRole = "label" | "value" | "hint" | "title" | "final";

/** Dibujo de un skin. El motor decide qué se ve y dónde; el skin, solo cómo. */
type Skin = {
  background: () => void; // fondo, tablero vacío y marco
  cell: (id: number, x: number, y: number, ghost: boolean) => void; // x, y: esquina de la celda
  overlay: () => void; // fondo del aviso de fin de partida
  text: (text: string, x: number, y: number, role: TextRole) => void; // centrado en x
};

/** Canvas auxiliar dibujado una sola vez. */
function prerender(width: number, height: number, paint: (ctx: Ctx) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d")!);
  return canvas;
}

/** NEÓN: bloques planos con los colores de la plataforma. Es el aspecto original del juego. */
function neonSkin(ctx: Ctx, color: (name: string) => string): Skin {
  const accent = color("--cyan");
  // Índice 0: celda vacía.
  const colors = [
    "",
    accent,
    color("--yellow"),
    "#aa00ff",
    color("--green"),
    color("--magenta"),
    "#4d7cff",
    "#ff7700",
    "#9e9e9e",
  ];
  const styles: Record<TextRole, [font: string, fill: string]> = {
    label: ["18px monospace", accent],
    value: ["bold 32px monospace", "#fff"],
    hint: ["17px monospace", "rgba(255,255,255,0.7)"],
    title: ["bold 46px monospace", "#fff"],
    final: ["18px monospace", "#fff"],
  };

  return {
    background() {
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(255,255,255,0.1)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let c = 1; c < COLS; c++) {
        ctx.moveTo(BOARD_X + c * BLOCK, 0);
        ctx.lineTo(BOARD_X + c * BLOCK, H);
      }
      for (let r = 1; r < ROWS; r++) {
        ctx.moveTo(BOARD_X, r * BLOCK);
        ctx.lineTo(W - BOARD_X, r * BLOCK);
      }
      ctx.stroke();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.strokeRect(BOARD_X - 1, 1, COLS * BLOCK + 2, H - 2);
    },
    cell(id, x, y, ghost) {
      ctx.globalAlpha = ghost ? 0.2 : 1;
      ctx.fillStyle = colors[id];
      ctx.fillRect(x + 1, y + 1, BLOCK - 2, BLOCK - 2);
      ctx.fillStyle = "rgba(255,255,255,0.25)";
      ctx.fillRect(x + 1, y + 1, BLOCK - 2, 4);
      ctx.globalAlpha = 1;
    },
    overlay() {
      ctx.fillStyle = "rgba(0,0,0,0.75)";
      ctx.fillRect(BOARD_X, H / 2 - 80, COLS * BLOCK, 130);
    },
    text(text, x, y, role) {
      [ctx.font, ctx.fillStyle] = styles[role];
      ctx.fillText(text, x, y);
    },
  };
}

const AMBER = ["#160b00", "#6b3a00", "#c27400", "#ffb52e"]; // de fondo a máximo brillo
const DOT = 4; // lado del píxel de RETRO

// Con un solo color, cada pieza se reconoce por su trama. «#»: brillo máximo; «+»: medio.
const TEXTURES = [
  "", // celda vacía
  "##...## #.....# #.....# #.....# #.....# #.....# ##...##", // I: corchetes
  "####### ####### ####### ####### ####### ####### #######", // O: lisa
  "#.#.#.# .#.#.#. #.#.#.# .#.#.#. #.#.#.# .#.#.#. #.#.#.#", // T: ajedrez
  "+++++++ +++++++ ++###++ ++###++ ++###++ +++++++ +++++++", // S: medio brillo con centro encendido
  "####### ....... ####### ....... ####### ....... #######", // Z: rayas
  "####### #.....# #.###.# #.###.# #.###.# #.....# #######", // J: diana
  "##...## ###...# .###... ..###.. ...###. #...### ##...##", // L: diagonal
  "..+++.. .+++++. +++.+++ ++...++ +++.+++ .+++++. ..+++..", // tuerca: anillo
];

/** RETRO: terminal de texto de fósforo ámbar, como los ordenadores donde nació el género. */
function retroSkin(ctx: Ctx, color: (name: string) => string): Skin {
  const styles: Record<TextRole, [font: string, fill: string]> = {
    label: [`16px ${color("--pixel")}`, AMBER[2]],
    value: [`24px ${color("--pixel")}`, AMBER[3]],
    hint: [`bold 17px ${color("--mono")}`, AMBER[2]],
    title: [`32px ${color("--pixel")}`, AMBER[0]],
    final: [`16px ${color("--pixel")}`, AMBER[0]],
  };

  const tile = (texture: string, bright: string) =>
    prerender(BLOCK, BLOCK, (c) => {
      // Tapa lo que haya debajo: los huecos de la trama no dejan ver la pieza fantasma.
      c.fillStyle = AMBER[0];
      c.fillRect(0, 0, BLOCK, BLOCK);
      texture.split(" ").forEach((row, j) =>
        [...row].forEach((dot, i) => {
          if (dot === ".") return;
          c.fillStyle = dot === "#" ? bright : AMBER[2];
          c.fillRect(1 + i * DOT, 1 + j * DOT, DOT, DOT);
        }),
      );
    });
  const tiles = TEXTURES.map((texture) => tile(texture, AMBER[3]));
  const ghostTile = tile(TEXTURES[1], AMBER[2]);

  const screen = prerender(W, H, (c) => {
    c.fillStyle = AMBER[0];
    c.fillRect(0, 0, W, H);
    c.fillStyle = AMBER[1];
    for (let row = 0; row < ROWS; row++)
      for (let col = 0; col < COLS; col++)
        c.fillRect(BOARD_X + col * BLOCK + 13, row * BLOCK + 13, DOT, DOT);
    // Muros «<!» y «!>»
    for (let row = 0; row < ROWS; row++)
      for (const [dx, dy] of [
        [14, 12],
        [18, 8],
        [18, 16],
        [22, 4],
        [22, 20],
      ]) {
        c.fillRect(BOARD_X - 8 - 26 + dx, row * BLOCK + dy, DOT, DOT);
        c.fillRect(W - BOARD_X + 8 + 26 - DOT - dx, row * BLOCK + dy, DOT, DOT);
      }
    c.fillStyle = AMBER[3];
    c.fillRect(BOARD_X - 6, 0, DOT, H);
    c.fillRect(W - BOARD_X + 2, 0, DOT, H);
  });

  return {
    background() {
      ctx.drawImage(screen, 0, 0);
    },
    cell(id, x, y, ghost) {
      ctx.drawImage(ghost ? ghostTile : tiles[id], x, y);
    },
    overlay() {
      // Vídeo inverso
      ctx.fillStyle = AMBER[0];
      ctx.fillRect(BOARD_X, H / 2 - 88, COLS * BLOCK, 146);
      ctx.fillStyle = AMBER[3];
      ctx.fillRect(BOARD_X, H / 2 - 80, COLS * BLOCK, 130);
    },
    text(text, x, y, role) {
      [ctx.font, ctx.fillStyle] = styles[role];
      ctx.fillText(text, x, y);
    },
  };
}

/** CLÁSICO: recreativa de salón. Bloques con bisel y ventanas negras sobre un muro de piedra. */
function clasicoSkin(ctx: Ctx, color: (name: string) => string): Skin {
  const colors = [
    "",
    "#d62f2a",
    "#2f5fe0",
    "#a5642a",
    "#2aa745",
    "#1fb3bd",
    "#dcdcdc",
    "#c43bcb",
    "#e8b521",
  ];
  const styles: Record<TextRole, [font: string, fill: string]> = {
    label: [`16px ${color("--pixel")}`, "#f2c230"],
    value: [`24px ${color("--pixel")}`, "#fff"],
    hint: [`bold 17px ${color("--mono")}`, "#fff"],
    title: [`32px ${color("--pixel")}`, "#f2c230"],
    final: [`16px ${color("--pixel")}`, "#fff"],
  };

  /** Marco con luz desde arriba a la izquierda; `sunken` la invierte. */
  const bevel = (
    c: Ctx,
    x: number,
    y: number,
    w: number,
    h: number,
    size: number,
    sunken = false,
  ) => {
    const side = (
      fill: string,
      corner: [number, number],
      inner: [number, number],
    ) => {
      c.fillStyle = fill;
      c.beginPath();
      c.moveTo(x, y + h);
      c.lineTo(...corner);
      c.lineTo(x + w, y);
      c.lineTo(x + w - size, y + size);
      c.lineTo(...inner);
      c.lineTo(x + size, y + h - size);
      c.fill();
    };
    const light = "rgba(255,255,255,0.5)";
    const dark = "rgba(0,0,0,0.5)";
    side(sunken ? dark : light, [x, y], [x + size, y + size]);
    side(sunken ? light : dark, [x + w, y + h], [x + w - size, y + h - size]);
  };
  const panel = (c: Ctx, x: number, y: number, w: number, h: number) => {
    c.fillStyle = "#000";
    c.fillRect(x, y, w, h);
    bevel(c, x - 5, y - 5, w + 10, h + 10, 5, true);
  };

  const tiles = colors.map((fill) =>
    prerender(BLOCK, BLOCK, (c) => {
      c.fillStyle = fill || "#000";
      c.fillRect(0, 0, BLOCK, BLOCK);
      bevel(c, 0, 0, BLOCK, BLOCK, 6);
    }),
  );

  const screen = prerender(W, H, (c) => {
    for (let row = 0; row < H / 20; row++)
      for (let x = row % 2 ? -25 : 0; x < W; x += 50) {
        c.fillStyle = ["#56617a", "#4d5870", "#5d6882"][
          (row * 2 + Math.ceil(x / 50)) % 3
        ];
        c.fillRect(x, row * 20, 50, 20);
        bevel(c, x, row * 20, 50, 20, 2);
      }
    // El muro queda en penumbra para que destaquen las piezas.
    c.fillStyle = "rgba(8,10,24,0.45)";
    c.fillRect(0, 0, W, H);
    for (const y of [70, 170, 270])
      panel(c, BOARD_X / 2 - 100, y - 28, 200, 76);
    panel(c, W - BOARD_X / 2 - 100, 42, 200, 158);
    panel(c, W - BOARD_X / 2 - 100, 412, 200, 142);
    // El pozo ocupa todo el alto: las columnas alternas ayudan a alinear sin rejilla.
    panel(c, BOARD_X, -5, COLS * BLOCK, H + 10);
    c.fillStyle = "#12141c";
    for (let col = 1; col < COLS; col += 2)
      c.fillRect(BOARD_X + col * BLOCK, 0, BLOCK, H);
  });

  return {
    background() {
      ctx.drawImage(screen, 0, 0);
    },
    cell(id, x, y, ghost) {
      if (!ghost) return ctx.drawImage(tiles[id], x, y);
      ctx.strokeStyle = colors[id];
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 3, y + 3, BLOCK - 6, BLOCK - 6);
    },
    overlay() {
      panel(ctx, BOARD_X, H / 2 - 80, COLS * BLOCK, 130);
    },
    text(text, x, y, role) {
      ctx.font = styles[role][0];
      if (role === "title") {
        ctx.fillStyle = "#b3201c";
        ctx.fillText(text, x + 3, y + 3);
      }
      ctx.fillStyle = styles[role][1];
      ctx.fillText(text, x, y);
    },
  };
}

export function createTetris(
  canvas: HTMLCanvasElement,
  callbacks: {
    onStateChange: (state: TetrisState) => void; // al iniciar y cada vez que cambia un valor
  },
) {
  const ctx = canvas.getContext("2d")!;
  const css = getComputedStyle(canvas);
  const color = (name: string) => css.getPropertyValue(name).trim();
  const skins: Record<SkinId, Skin> = {
    neon: neonSkin(ctx, color),
    retro: retroSkin(ctx, color),
    clasico: clasicoSkin(ctx, color),
  };
  let skin = skins.neon;

  let board: number[][];
  let current: Piece;
  let next: Piece;
  let score: number;
  let lines: number;
  let level: number;
  let status: TetrisState["status"];
  let dropAccum: number;
  let paused = false;
  let sent = "";

  function emit() {
    const state = { score, lines, level, status };
    const key = JSON.stringify(state);
    if (key === sent) return;
    sent = key;
    callbacks.onStateChange(state);
  }

  function collide(shape: Shape, ox: number, oy: number) {
    return shape.some((row, r) =>
      row.some((cell, c) => {
        if (!cell) return false;
        const x = ox + c;
        const y = oy + r;
        return x < 0 || x >= COLS || y >= ROWS || board[y][x] !== 0;
      }),
    );
  }

  function spawn() {
    current = next;
    next = randomPiece();
    if (collide(current.shape, current.x, current.y)) status = "gameover";
  }

  function initGame() {
    board = Array.from({ length: ROWS }, () => new Array<number>(COLS).fill(0));
    score = 0;
    lines = 0;
    level = 1;
    status = "playing";
    dropAccum = 0;
    next = randomPiece();
    spawn();
  }

  function clearLines() {
    const kept = board.filter((row) => row.includes(0));
    const cleared = ROWS - kept.length;
    if (!cleared) return;
    board = [
      ...Array.from({ length: cleared }, () => new Array<number>(COLS).fill(0)),
      ...kept,
    ];
    lines += cleared;
    score += LINE_SCORES[cleared] * level;
    level = Math.floor(lines / 10) + 1;
  }

  function lockPiece() {
    current.shape.forEach((row, r) =>
      row.forEach((cell, c) => {
        if (cell) board[current.y + r][current.x + c] = cell;
      }),
    );
    clearLines();
    spawn();
  }

  function move(dx: number) {
    if (!collide(current.shape, current.x + dx, current.y)) current.x += dx;
  }

  function rotate() {
    const shape = rotateCW(current.shape);
    const kick = KICKS.find((k) => !collide(shape, current.x + k, current.y));
    if (kick === undefined) return;
    current.shape = shape;
    current.x += kick;
  }

  /** Baja una fila o fija la pieza; devuelve si bajó. */
  function stepDown() {
    if (collide(current.shape, current.x, current.y + 1)) {
      lockPiece();
      return false;
    }
    current.y++;
    return true;
  }

  function ghostY() {
    let y = current.y;
    while (!collide(current.shape, current.x, y + 1)) y++;
    return y;
  }

  function hardDrop() {
    const y = ghostY();
    score += (y - current.y) * 2;
    current.y = y;
    lockPiece();
  }

  function update(dt: number) {
    if (status === "gameover") return;
    dropAccum += dt;
    // Basta un paso por frame: dt no pasa de 0.05 s y el intervalo mínimo es 0.1 s.
    const interval = dropInterval(level);
    if (dropAccum >= interval) {
      dropAccum -= interval;
      stepDown();
    }
  }

  function drawShape(shape: Shape, px: number, py: number, ghost = false) {
    shape.forEach((row, r) =>
      row.forEach((cell, c) => {
        if (cell) skin.cell(cell, px + c * BLOCK, py + r * BLOCK, ghost);
      }),
    );
  }

  function drawStat(label: string, value: number, y: number) {
    skin.text(label, BOARD_X / 2, y, "label");
    skin.text(String(value), BOARD_X / 2, y + 36, "value");
  }

  function drawHUD() {
    const right = W - BOARD_X / 2;
    drawStat("SCORE", score, 70);
    drawStat("LÍNEAS", lines, 170);
    drawStat("NIVEL", level, 270);

    skin.text("SIGUIENTE", right, 70, "label");
    // Centrada por sus filas ocupadas: las matrices traen filas vacías.
    const rows = next.shape.filter((row) => row.some(Boolean));
    drawShape(
      rows,
      right - (rows[0].length * BLOCK) / 2,
      145 - (rows.length * BLOCK) / 2,
    );

    CONTROLS.forEach((text, i) => skin.text(text, right, 440 + i * 32, "hint"));
  }

  function draw() {
    ctx.textAlign = "center";
    skin.background();
    drawShape(board, BOARD_X, 0);
    const x = BOARD_X + current.x * BLOCK;
    if (status === "playing")
      drawShape(current.shape, x, ghostY() * BLOCK, true);
    drawShape(current.shape, x, current.y * BLOCK);

    drawHUD();

    if (status === "gameover") {
      skin.overlay();
      skin.text("GAME OVER", W / 2, H / 2 - 18, "title");
      skin.text(`PUNTAJE: ${score}`, W / 2, H / 2 + 22, "final");
    }
  }

  // Cada pulsación actúa al momento, como en el original: no hay teclas que limpiar al pausar.
  function onKeyDown(e: KeyboardEvent) {
    if (!GAME_KEYS.includes(e.code) || paused || status === "gameover") return;
    if (e.ctrlKey || e.metaKey || e.altKey) return; // Ctrl+X y similares son del navegador
    if (
      e.target instanceof HTMLElement &&
      e.target.closest("input, textarea, select, [contenteditable]")
    )
      return;
    e.preventDefault();
    if (e.code === "ArrowLeft") move(-1);
    else if (e.code === "ArrowRight") move(1);
    else if (e.code === "ArrowDown") {
      if (stepDown()) score++;
    } else if (e.code === "Space") {
      if (!e.repeat) hardDrop(); // mantenerla pulsada no suelta varias piezas
    } else rotate();
  }

  let frame = 0;
  let lastTime: number | null = null;

  function loop(ts: number) {
    const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05);
    lastTime = ts;
    if (!paused) update(dt);
    draw();
    emit();
    frame = requestAnimationFrame(loop);
  }

  window.addEventListener("keydown", onKeyDown);
  initGame();
  emit();
  frame = requestAnimationFrame(loop);

  return {
    setSkin(id: SkinId) {
      skin = skins[id];
    },
    setPaused(value: boolean) {
      paused = value;
    },
    end() {
      paused = false;
      status = "gameover";
      emit();
    },
    restart() {
      paused = false;
      initGame();
      emit();
    },
    destroy() {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
    },
  };
}
