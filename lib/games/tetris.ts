// Port de references/started-games/03-tetris/game.js. Canvas lógico de 800×600.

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
const GAME_KEYS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "KeyX", "Space"];

type Shape = number[][];
type Piece = { shape: Shape; x: number; y: number };

// Cada celda guarda el índice de su color.
const PIECES: Shape[] = [
  [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]], // I
  [[2, 2], [2, 2]], // O
  [[0, 3, 0], [3, 3, 3], [0, 0, 0]], // T
  [[0, 4, 4], [4, 4, 0], [0, 0, 0]], // S
  [[5, 5, 0], [0, 5, 5], [0, 0, 0]], // Z
  [[6, 0, 0], [6, 6, 6], [0, 0, 0]], // J
  [[0, 0, 7], [7, 7, 7], [0, 0, 0]], // L
  [[8, 8, 8], [8, 0, 8], [8, 8, 8]], // tuerca
];

const CONTROLS = ["← →  MOVER", "↑ X  ROTAR", "↓  BAJAR", "ESPACIO  SOLTAR"];

function randomPiece(): Piece {
  const shape = PIECES[Math.floor(Math.random() * PIECES.length)];
  return { shape, x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2), y: 0 };
}

const rotateCW = (shape: Shape): Shape => shape[0].map((_, c) => shape.map((row) => row[c]).reverse());

/** Segundos por fila. */
const dropInterval = (level: number) => Math.max(100, 1000 - (level - 1) * 90) / 1000;

export function createTetris(
  canvas: HTMLCanvasElement,
  callbacks: {
    onStateChange: (state: TetrisState) => void; // al iniciar y cada vez que cambia un valor
  },
) {
  const ctx = canvas.getContext("2d")!;
  const css = getComputedStyle(canvas);
  const color = (name: string) => css.getPropertyValue(name).trim();
  const accent = color("--cyan");
  // Índice 0: celda vacía.
  const colors = [
    "", accent, color("--yellow"), "#aa00ff", color("--green"), color("--magenta"), "#4d7cff", "#ff7700", "#9e9e9e",
  ];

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
    board = [...Array.from({ length: cleared }, () => new Array<number>(COLS).fill(0)), ...kept];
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

  function drawShape(shape: Shape, px: number, py: number, alpha = 1) {
    ctx.globalAlpha = alpha;
    shape.forEach((row, r) =>
      row.forEach((cell, c) => {
        if (!cell) return;
        const x = px + c * BLOCK + 1;
        const y = py + r * BLOCK + 1;
        ctx.fillStyle = colors[cell];
        ctx.fillRect(x, y, BLOCK - 2, BLOCK - 2);
        ctx.fillStyle = "rgba(255,255,255,0.25)";
        ctx.fillRect(x, y, BLOCK - 2, 4);
      }),
    );
    ctx.globalAlpha = 1;
  }

  function drawGrid() {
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
  }

  function drawStat(label: string, value: number, y: number) {
    ctx.fillStyle = accent;
    ctx.font = "18px monospace";
    ctx.fillText(label, BOARD_X / 2, y);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 32px monospace";
    ctx.fillText(String(value), BOARD_X / 2, y + 36);
  }

  function drawHUD() {
    const right = W - BOARD_X / 2;
    ctx.textAlign = "center";
    drawStat("SCORE", score, 70);
    drawStat("LÍNEAS", lines, 170);
    drawStat("NIVEL", level, 270);

    ctx.fillStyle = accent;
    ctx.font = "18px monospace";
    ctx.fillText("SIGUIENTE", right, 70);
    // Centrada por sus filas ocupadas: las matrices traen filas vacías.
    const rows = next.shape.filter((row) => row.some(Boolean));
    drawShape(rows, right - (rows[0].length * BLOCK) / 2, 145 - (rows.length * BLOCK) / 2);

    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.font = "17px monospace";
    CONTROLS.forEach((text, i) => ctx.fillText(text, right, 440 + i * 32));
  }

  function draw() {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);

    drawGrid();
    drawShape(board, BOARD_X, 0);
    const x = BOARD_X + current.x * BLOCK;
    if (status === "playing") drawShape(current.shape, x, ghostY() * BLOCK, 0.2);
    drawShape(current.shape, x, current.y * BLOCK);

    drawHUD();

    if (status === "gameover") {
      ctx.fillStyle = "rgba(0,0,0,0.75)";
      ctx.fillRect(BOARD_X, H / 2 - 80, COLS * BLOCK, 130);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 46px monospace";
      ctx.fillText("GAME OVER", W / 2, H / 2 - 18);
      ctx.font = "18px monospace";
      ctx.fillText(`PUNTAJE: ${score}`, W / 2, H / 2 + 22);
    }
  }

  // Cada pulsación actúa al momento, como en el original: no hay teclas que limpiar al pausar.
  function onKeyDown(e: KeyboardEvent) {
    if (!GAME_KEYS.includes(e.code) || paused || status === "gameover") return;
    if (e.ctrlKey || e.metaKey || e.altKey) return; // Ctrl+X y similares son del navegador
    if (e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [contenteditable]")) return;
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
