// Juego original de Arcade Vault, sin referencia (specs/09). Canvas lógico de 800×600.

export type SnakeState = {
  score: number;
  level: number;
  length: number;
  status: "playing" | "gameover";
};

const W = 800;
const H = 600;
const COLS = 24;
const ROWS = 16;
const CELL = 32;
const BOARD_X = (W - COLS * CELL) / 2;
const BOARD_Y = 72;
const START_LENGTH = 3;
const START_COL = 6;
const START_ROW = 8;
const FIRST_FRUIT_COL = 12;
const BASE_SPEED = 5; // casillas por segundo
const MAX_SPEED = 16;
const FRUITS_PER_LEVEL = 5;
const FRUIT_POINTS = 10;
const MAX_TURNS = 2; // giros pendientes

// Recortes de la fila central de fruits.png: [x, ancho]. Los nombres de sprites.js no corresponden al dibujo.
const FRUIT_Y = 136;
const FRUIT_H = 160;
const FRUITS = [
  [34, 110], [186, 150], [378, 110], [540, 130], [712, 130], [894, 110], [1066, 110], [1228, 130],
  [1400, 130], [1582, 110], [1734, 150], [1906, 150], [2068, 170], [2250, 140], [2432, 130], [2604, 130],
  [2786, 110], [2948, 130], [3110, 150], [3302, 110], [3454, 150], [3637, 130],
];

type Cell = { x: number; y: number };

const UP = { x: 0, y: -1 };
const DOWN = { x: 0, y: 1 };
const LEFT = { x: -1, y: 0 };
const RIGHT = { x: 1, y: 0 };
const DIRECTIONS: Record<string, Cell> = {
  ArrowUp: UP, ArrowDown: DOWN, ArrowLeft: LEFT, ArrowRight: RIGHT,
  KeyW: UP, KeyS: DOWN, KeyA: LEFT, KeyD: RIGHT,
};

const same = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;
const center = ({ x, y }: Cell) => ({ x: BOARD_X + (x + 0.5) * CELL, y: BOARD_Y + (y + 0.5) * CELL });

export function createSnake(
  canvas: HTMLCanvasElement,
  callbacks: {
    onStateChange: (state: SnakeState) => void; // al iniciar y cada vez que cambia un valor
  },
) {
  const ctx = canvas.getContext("2d")!;
  const css = getComputedStyle(canvas);
  const green = css.getPropertyValue("--green").trim();
  const cyan = css.getPropertyValue("--cyan").trim();
  const sheet = new Image();

  let snake: Cell[]; // la cabeza es la primera
  let dir: Cell;
  let turns: Cell[];
  let fruit: Cell & { sprite: number };
  let score: number;
  let level: number;
  let status: SnakeState["status"];
  let started: boolean;
  let won: boolean;
  let stepAccum: number;
  let paused = false;
  let sent = "";

  function emit() {
    const state = { score, level, length: snake.length, status };
    const key = JSON.stringify(state);
    if (key === sent) return;
    sent = key;
    callbacks.onStateChange(state);
  }

  function setFruit({ x, y }: Cell) {
    fruit = { x, y, sprite: Math.floor(Math.random() * FRUITS.length) };
  }

  function initGame() {
    snake = Array.from({ length: START_LENGTH }, (_, i) => ({ x: START_COL - i, y: START_ROW }));
    dir = RIGHT;
    turns = [];
    setFruit({ x: FIRST_FRUIT_COL, y: START_ROW });
    score = 0;
    level = 1;
    status = "playing";
    started = false;
    won = false;
    stepAccum = 0;
  }

  function eat() {
    score += FRUIT_POINTS * level;
    level = Math.floor((snake.length - START_LENGTH) / FRUITS_PER_LEVEL) + 1;
    const free: Cell[] = [];
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (!snake.some((s) => s.x === x && s.y === y)) free.push({ x, y });
      }
    }
    if (free.length) {
      setFruit(free[Math.floor(Math.random() * free.length)]);
    } else {
      won = true;
      status = "gameover";
    }
  }

  function step() {
    dir = turns.shift() ?? dir;
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    const hitWall = head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS;
    // La última casilla no cuenta: la cola la deja libre en este mismo paso.
    if (hitWall || snake.slice(0, -1).some((s) => same(s, head))) {
      status = "gameover";
      return;
    }
    snake.unshift(head);
    if (same(head, fruit)) eat();
    else snake.pop();
  }

  function update(dt: number) {
    if (!started || status === "gameover") return;
    // Basta un paso por frame: dt no pasa de 0.05 s y cada casilla dura al menos 0.0625 s.
    stepAccum += dt * Math.min(MAX_SPEED, BASE_SPEED + level - 1);
    if (stepAccum >= 1) {
      stepAccum -= 1;
      step();
    }
  }

  function drawBoard() {
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 1; c < COLS; c++) {
      ctx.moveTo(BOARD_X + c * CELL, BOARD_Y);
      ctx.lineTo(BOARD_X + c * CELL, BOARD_Y + ROWS * CELL);
    }
    for (let r = 1; r < ROWS; r++) {
      ctx.moveTo(BOARD_X, BOARD_Y + r * CELL);
      ctx.lineTo(W - BOARD_X, BOARD_Y + r * CELL);
    }
    ctx.stroke();
    ctx.strokeStyle = cyan;
    ctx.lineWidth = 2;
    ctx.strokeRect(BOARD_X - 1, BOARD_Y - 1, COLS * CELL + 2, ROWS * CELL + 2);
  }

  function drawFruit() {
    const [sx, sw] = FRUITS[fruit.sprite];
    const scale = CELL / Math.max(sw, FRUIT_H);
    const w = sw * scale;
    const h = FRUIT_H * scale;
    const { x, y } = center(fruit);
    ctx.drawImage(sheet, sx, FRUIT_Y, sw, FRUIT_H, x - w / 2, y - h / 2, w, h);
  }

  function disc(x: number, y: number, radius: number, fill: string) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawSnake() {
    ctx.strokeStyle = green;
    ctx.lineWidth = CELL - 8;
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.beginPath();
    for (const cell of snake) {
      const { x, y } = center(cell);
      ctx.lineTo(x, y);
    }
    ctx.stroke();

    const { x, y } = center(snake[0]);
    disc(x, y, CELL / 2 - 2, green);
    disc(x, y, CELL / 2 - 2, "rgba(255,255,255,0.45)"); // cabeza más clara
    for (const side of [-1, 1]) {
      disc(x + dir.x * 5 - dir.y * side * 6, y + dir.y * 5 + dir.x * side * 6, 3, "#000");
    }
  }

  function drawHUD() {
    ctx.fillStyle = "#fff";
    ctx.font = "bold 22px monospace";
    ctx.textAlign = "left";
    ctx.fillText(`SCORE ${score}`, BOARD_X + 8, 46);
    ctx.textAlign = "center";
    ctx.fillText(`NIVEL ${level}`, W / 2, 46);
    ctx.textAlign = "right";
    ctx.fillText(`LONGITUD ${snake.length}`, W - BOARD_X - 8, 46);
  }

  function draw() {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);

    drawBoard();
    if (!won) drawFruit();
    drawSnake();
    drawHUD();

    ctx.textAlign = "center";
    if (!started && status === "playing") {
      ctx.fillStyle = "#fff";
      ctx.font = "bold 24px monospace";
      ctx.fillText("PULSA UNA FLECHA PARA EMPEZAR", W / 2, 220);
    }

    if (status === "gameover") {
      ctx.fillStyle = "rgba(0,0,0,0.6)";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 46px monospace";
      ctx.fillText(won ? "¡TABLERO COMPLETO!" : "GAME OVER", W / 2, H / 2 - 18);
      ctx.font = "18px monospace";
      ctx.fillText(`PUNTAJE: ${score}`, W / 2, H / 2 + 22);
    }
  }

  // Cada pulsación guarda un giro: no hay teclas mantenidas que limpiar al pausar.
  function onKeyDown(e: KeyboardEvent) {
    if (!Object.hasOwn(DIRECTIONS, e.code) || paused || status === "gameover") return;
    if (e.ctrlKey || e.metaKey || e.altKey) return; // Ctrl+S y similares son del navegador
    if (e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [contenteditable]")) return;
    e.preventDefault();
    const turn = DIRECTIONS[e.code];
    const last = turns.at(-1) ?? dir;
    if (turn.x === -last.x && turn.y === -last.y) return;
    started = true;
    if (turn !== last && turns.length < MAX_TURNS) turns.push(turn);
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
  sheet.onload = () => {
    frame = requestAnimationFrame(loop);
  };
  sheet.onerror = () => {
    ctx.fillStyle = "#fff";
    ctx.font = "18px monospace";
    ctx.textAlign = "center";
    ctx.fillText("No se pudo cargar el juego. Recarga la página.", W / 2, H / 2);
  };
  sheet.src = "/games/snake/fruits.png";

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
      sheet.onload = sheet.onerror = null;
      window.removeEventListener("keydown", onKeyDown);
    },
  };
}
