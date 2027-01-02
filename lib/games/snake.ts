// Juego original de Arcade Vault, sin referencia (specs/09). Canvas lógico de 800×600.

import type { SkinId } from "@/lib/games";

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
  [34, 110],
  [186, 150],
  [378, 110],
  [540, 130],
  [712, 130],
  [894, 110],
  [1066, 110],
  [1228, 130],
  [1400, 130],
  [1582, 110],
  [1734, 150],
  [1906, 150],
  [2068, 170],
  [2250, 140],
  [2432, 130],
  [2604, 130],
  [2786, 110],
  [2948, 130],
  [3110, 150],
  [3302, 110],
  [3454, 150],
  [3637, 130],
];

type Cell = { x: number; y: number };

const UP = { x: 0, y: -1 };
const DOWN = { x: 0, y: 1 };
const LEFT = { x: -1, y: 0 };
const RIGHT = { x: 1, y: 0 };
const DIRECTIONS: Record<string, Cell> = {
  ArrowUp: UP,
  ArrowDown: DOWN,
  ArrowLeft: LEFT,
  ArrowRight: RIGHT,
  KeyW: UP,
  KeyS: DOWN,
  KeyA: LEFT,
  KeyD: RIGHT,
};

const same = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;
const center = ({ x, y }: Cell) => ({
  x: BOARD_X + (x + 0.5) * CELL,
  y: BOARD_Y + (y + 0.5) * CELL,
});

/** Dibujo de un skin. El motor decide qué se ve y dónde; el skin, solo cómo. */
type Skin = {
  board: () => void; // fondo, casillas y muros
  fruit: (sprite: number, x: number, y: number) => void;
  snake: (centers: Cell[], dir: Cell) => void; // centros en píxeles, la cabeza primero
  stat: (
    label: string,
    value: number,
    x: number,
    align: "left" | "center" | "right",
  ) => void;
  hint: (text: string) => void;
  gameOver: (title: string, points: string) => void;
};

type Ctx = CanvasRenderingContext2D;
type Color = (name: string) => string;

const HUD_Y = 46;
const HINT_Y = 220;

function newCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext("2d")! };
}

function disc(ctx: Ctx, x: number, y: number, radius: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

/** Centros de los dos ojos: `ahead` hacia delante y `apart` hacia cada lado. */
const eyes = ({ x, y }: Cell, dir: Cell, ahead: number, apart: number) =>
  [-1, 1].map((side) => ({
    x: x + dir.x * ahead - dir.y * side * apart,
    y: y + dir.y * ahead + dir.x * side * apart,
  }));

/** NEÓN: tubo verde sobre negro y muro de una línea cian. Es el aspecto original del juego. */
function neonSkin(ctx: Ctx, sheet: HTMLImageElement, color: Color): Skin {
  const green = color("--green");
  const cyan = color("--cyan");

  return {
    board() {
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, W, H);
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
      ctx.lineJoin = "round";
      ctx.strokeRect(
        BOARD_X - 1,
        BOARD_Y - 1,
        COLS * CELL + 2,
        ROWS * CELL + 2,
      );
    },
    fruit(sprite, x, y) {
      const [sx, sw] = FRUITS[sprite];
      const scale = CELL / Math.max(sw, FRUIT_H);
      const w = sw * scale;
      const h = FRUIT_H * scale;
      ctx.drawImage(
        sheet,
        sx,
        FRUIT_Y,
        sw,
        FRUIT_H,
        x - w / 2,
        y - h / 2,
        w,
        h,
      );
    },
    snake(centers, dir) {
      ctx.strokeStyle = green;
      ctx.lineWidth = CELL - 8;
      ctx.lineCap = ctx.lineJoin = "round";
      ctx.beginPath();
      for (const { x, y } of centers) ctx.lineTo(x, y);
      ctx.stroke();

      const { x, y } = centers[0];
      disc(ctx, x, y, CELL / 2 - 2, green);
      disc(ctx, x, y, CELL / 2 - 2, "rgba(255,255,255,0.45)"); // cabeza más clara
      for (const eye of eyes(centers[0], dir, 5, 6))
        disc(ctx, eye.x, eye.y, 3, "#000");
    },
    stat(label, value, x, align) {
      ctx.fillStyle = "#fff";
      ctx.font = "bold 22px monospace";
      ctx.textAlign = align;
      ctx.fillText(`${label} ${value}`, x, HUD_Y);
    },
    hint(text) {
      ctx.fillStyle = "#fff";
      ctx.font = "bold 24px monospace";
      ctx.textAlign = "center";
      ctx.fillText(text, W / 2, HINT_Y);
    },
    gameOver(title, points) {
      ctx.fillStyle = "rgba(0,0,0,0.6)";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.font = "bold 46px monospace";
      ctx.fillText(title, W / 2, H / 2 - 18);
      ctx.font = "18px monospace";
      ctx.fillText(points, W / 2, H / 2 + 22);
    },
  };
}

const PAPER = "#c7f0d8";
const INK = "#2b3a2c";
const PX = 2; // lado del píxel de RETRO
const ART = 10; // lado de un píxel del dibujo en fruits.png

/** RETRO: pantalla de teléfono de los 90. Un solo tono de tinta, encendido o apagado, en píxeles de 2. */
function retroSkin(ctx: Ctx, sheet: HTMLImageElement, color: Color): Skin {
  const font = color("--pixel");

  // Cuadrado centrado en x, y. Las casillas caen en coordenadas pares: nada se suaviza.
  const block = (x: number, y: number, w: number, h = w) =>
    ctx.fillRect(x - w / 2, y - h / 2, w, h);
  const text = (
    value: string,
    x: number,
    y: number,
    size: number,
    align: CanvasTextAlign,
  ) => {
    ctx.fillStyle = INK;
    ctx.font = `${size}px ${font}`;
    ctx.textAlign = align;
    ctx.fillText(value, x, y);
  };
  // Cartel de papel con marco, para que el texto no pise el dibujo.
  const sign = (y: number, w: number, h: number) => {
    ctx.fillStyle = PAPER;
    ctx.fillRect(W / 2 - w / 2 - 8, y - 8, w + 16, h + 16);
    ctx.fillStyle = INK;
    ctx.fillRect(W / 2 - w / 2, y, w, h);
    ctx.fillStyle = PAPER;
    ctx.fillRect(W / 2 - w / 2 + 4, y + 4, w - 8, h - 8);
  };

  // Ajedrez de píxeles de papel: borra la mitad del dibujo al terminar.
  const tile = newCanvas(PX * 2, PX * 2);
  tile.ctx.fillStyle = PAPER;
  tile.ctx.fillRect(0, 0, PX, PX);
  tile.ctx.fillRect(PX, PX, PX, PX);
  const veil = ctx.createPattern(tile.canvas, "repeat")!;

  // Fruta a un bit: contorno y sombras en tinta, el resto en papel.
  const bake = (sprite: number) => {
    const [sx, sw] = FRUITS[sprite];
    const cols = sw / ART;
    const rows = FRUIT_H / ART;
    const out = newCanvas(cols * PX, rows * PX);
    out.ctx.imageSmoothingEnabled = false;
    out.ctx.drawImage(sheet, sx, FRUIT_Y, sw, FRUIT_H, 0, 0, cols, rows);
    const { data } = out.ctx.getImageData(0, 0, cols, rows);
    const solid = (c: number, r: number) =>
      c >= 0 &&
      c < cols &&
      r >= 0 &&
      r < rows &&
      data[(r * cols + c) * 4 + 3] > 128;
    const light = (c: number, r: number) => {
      const i = (r * cols + c) * 4;
      return data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11;
    };
    const cells: Cell[] = [];
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++)
        if (solid(c, r)) cells.push({ x: c, y: r });
    const mean =
      cells.reduce((sum, { x, y }) => sum + light(x, y), 0) / cells.length;
    out.ctx.clearRect(0, 0, out.canvas.width, out.canvas.height);
    for (const { x, y } of cells) {
      // Dos píxeles de grosor: en móvil un contorno de uno se pierde.
      const edge =
        !solid(x - 2, y) ||
        !solid(x + 2, y) ||
        !solid(x, y - 2) ||
        !solid(x, y + 2);
      out.ctx.fillStyle = edge || light(x, y) < mean - 8 ? INK : PAPER;
      out.ctx.fillRect(x * PX, y * PX, PX, PX);
    }
    return out.canvas;
  };
  const fruits: HTMLCanvasElement[] = [];

  return {
    board() {
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = INK;
      const w = COLS * CELL;
      const h = ROWS * CELL;
      // Muro: marco doble, el interior pegado a las casillas.
      for (const [gap, style] of [
        [12, INK],
        [8, PAPER],
        [4, INK],
        [0, PAPER],
      ] as const) {
        ctx.fillStyle = style;
        ctx.fillRect(BOARD_X - gap, BOARD_Y - gap, w + gap * 2, h + gap * 2);
      }
      ctx.fillStyle = INK;
      for (let r = 1; r < ROWS; r++)
        for (let c = 1; c < COLS; c++)
          block(BOARD_X + c * CELL, BOARD_Y + r * CELL, PX);
    },
    fruit(sprite, x, y) {
      const image = (fruits[sprite] ??= bake(sprite));
      ctx.drawImage(image, x - image.width / 2, y - image.height / 2);
    },
    snake(centers, dir) {
      // Eslabones macizos unidos por un cuello más fino: los giros y las filas pegadas se leen bien.
      ctx.fillStyle = INK;
      centers.forEach(({ x, y }, i) => {
        block(x, y, i === centers.length - 1 ? CELL - 16 : CELL - 8);
        const next = centers[i + 1];
        if (next) block((x + next.x) / 2, (y + next.y) / 2, CELL / 2);
      });
      ctx.fillStyle = PAPER;
      for (const { x, y } of centers.slice(1, -1)) {
        block(x, y, 8, 4);
        block(x, y, 4, 8);
      }
      // Cabeza más ancha, con las esquinas comidas y ojos de papel.
      const head = centers[0];
      ctx.fillStyle = INK;
      block(head.x, head.y, CELL - 4, CELL - 12);
      block(head.x, head.y, CELL - 12, CELL - 4);
      ctx.fillStyle = PAPER;
      for (const eye of eyes(head, dir, 4, 6)) block(eye.x, eye.y, 6);
    },
    stat(label, value, x, align) {
      text(`${label} ${value}`, x, HUD_Y, 16, align);
    },
    hint(value) {
      sign(HINT_Y - 34, 512, 52);
      text(value, W / 2, HINT_Y, 16, "center");
    },
    gameOver(title, points) {
      ctx.fillStyle = veil;
      ctx.fillRect(0, 0, W, H);
      sign(H / 2 - 76, 752, 124);
      text(title, W / 2, H / 2 - 14, 40, "center");
      text(points, W / 2, H / 2 + 24, 16, "center");
    },
  };
}

/** CLÁSICO: recreativa de los 80. Huerto a cuadros con muro de ladrillo y serpiente de coral rellena. */
function clasicoSkin(ctx: Ctx, sheet: HTMLImageElement, color: Color): Skin {
  const font = color("--pixel");
  const OUTLINE = "#1a0f0a";

  // El escenario no cambia: se dibuja una vez.
  const scene = newCanvas(W, H);
  {
    const c = scene.ctx;
    c.fillStyle = "#000";
    c.fillRect(0, 0, W, H);
    // Ladrillos en los 16 px que rodean el tablero, con hiladas de 8.
    c.fillStyle = "#4a1710";
    c.fillRect(0, BOARD_Y - 16, W, H - BOARD_Y + 16);
    for (let row = 0; BOARD_Y - 16 + row * 8 < H; row++) {
      for (let x = row % 2 ? -8 : 0; x < W; x += 16) {
        const y = BOARD_Y - 16 + row * 8;
        c.fillStyle = "#b5432a";
        c.fillRect(x, y, 15, 7);
        c.fillStyle = "#e0744a";
        c.fillRect(x, y, 15, 2);
      }
    }
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const left = BOARD_X + x * CELL;
        const top = BOARD_Y + y * CELL;
        c.fillStyle = (x + y) % 2 ? "#2c7434" : "#256a2e";
        c.fillRect(left, top, CELL, CELL);
        // Una brizna por casilla, siempre en el mismo sitio.
        c.fillStyle = "#3b8a3f";
        const bx = left + 4 + ((x * 7 + y * 13) % 11) * 2;
        const by = top + 6 + ((x * 11 + y * 5) % 9) * 2;
        c.fillRect(bx, by, 2, 6);
        c.fillRect(bx + 4, by + 2, 2, 4);
      }
    }
    c.strokeStyle = OUTLINE;
    c.lineWidth = 2;
    c.strokeRect(BOARD_X - 1, BOARD_Y - 1, COLS * CELL + 2, ROWS * CELL + 2);
  }

  // Fruta con borde claro: las verdes también destacan sobre la hierba.
  const bake = (sprite: number) => {
    const [sx, sw] = FRUITS[sprite];
    const scale = (CELL - 3) / Math.max(sw, FRUIT_H);
    const w = sw * scale;
    const h = FRUIT_H * scale;
    const left = (CELL - w) / 2;
    const top = (CELL - h) / 2;
    const out = newCanvas(CELL, CELL);
    const c = out.ctx;
    const stamp = (dx: number, dy: number) =>
      c.drawImage(sheet, sx, FRUIT_Y, sw, FRUIT_H, left + dx, top + dy, w, h);
    for (const dx of [-1.5, 0, 1.5])
      for (const dy of [-1.5, 0, 1.5]) stamp(dx, dy);
    c.globalCompositeOperation = "source-in";
    c.fillStyle = "#fff6d8";
    c.fillRect(0, 0, CELL, CELL);
    c.globalCompositeOperation = "source-over";
    stamp(0, 0);
    return out.canvas;
  };
  const fruits: HTMLCanvasElement[] = [];

  const text = (
    value: string,
    x: number,
    y: number,
    size: number,
    fill: string,
    align: CanvasTextAlign,
  ) => {
    ctx.font = `${size}px ${font}`;
    ctx.textAlign = align;
    ctx.lineJoin = "miter";
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#000";
    ctx.strokeText(value, x, y);
    ctx.fillStyle = fill;
    ctx.fillText(value, x, y);
  };

  return {
    board() {
      ctx.drawImage(scene.canvas, 0, 0);
    },
    fruit(sprite, x, y) {
      ctx.drawImage(
        (fruits[sprite] ??= bake(sprite)),
        x - CELL / 2,
        y - CELL / 2,
      );
    },
    snake(centers, dir) {
      ctx.lineJoin = "round";
      ctx.beginPath();
      for (const { x, y } of centers) ctx.lineTo(x, y);
      const pass = (style: string, width: number, cap: CanvasLineCap) => {
        ctx.strokeStyle = style;
        ctx.lineWidth = width;
        ctx.lineCap = cap;
        ctx.stroke();
      };
      pass(OUTLINE, CELL - 6, "round");
      pass("#ffc928", CELL - 11, "round");
      // Un anillo por casilla, en la unión con la siguiente: nunca cae en la esquina de un giro.
      ctx.setLineDash([12, CELL - 12]);
      ctx.lineDashOffset = -10;
      pass("#d8321f", CELL - 11, "butt");
      ctx.setLineDash([4, CELL - 4]);
      ctx.lineDashOffset = -14;
      pass(OUTLINE, CELL - 11, "butt");
      ctx.setLineDash([]);
      ctx.lineDashOffset = 0;

      const { x, y } = centers[0];
      disc(ctx, x, y, CELL / 2 - 1, OUTLINE);
      disc(ctx, x, y, CELL / 2 - 3.5, "#ffc928");
      for (const eye of eyes(centers[0], dir, 4, 6)) {
        disc(ctx, eye.x, eye.y, 5.5, OUTLINE);
        disc(ctx, eye.x, eye.y, 4.5, "#fff");
        disc(ctx, eye.x + dir.x * 1.5, eye.y + dir.y * 1.5, 2.2, "#000");
      }
    },
    stat(label, value, x, align) {
      // Rótulo rojo y cifra blanca, como en los marcadores de la época.
      ctx.font = `16px ${font}`;
      const labelWidth = ctx.measureText(`${label} `).width;
      const width = labelWidth + ctx.measureText(String(value)).width;
      const left =
        align === "left"
          ? x
          : align === "right"
            ? x - width
            : Math.round(x - width / 2);
      text(label, left, HUD_Y - 4, 16, "#ff4b3a", "left");
      text(String(value), left + labelWidth, HUD_Y - 4, 16, "#fff", "left");
    },
    hint(value) {
      text(value, W / 2, HINT_Y, 24, "#ffe14d", "center");
    },
    gameOver(title, points) {
      // Franja negra de lado a lado entre dos hiladas amarillas.
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#ffc928";
      ctx.fillRect(0, H / 2 - 84, W, 140);
      ctx.fillStyle = "#000";
      ctx.fillRect(0, H / 2 - 80, W, 132);
      text(title, W / 2, H / 2 - 14, 40, "#ff4b3a", "center");
      text(points, W / 2, H / 2 + 24, 16, "#fff", "center");
    },
  };
}

export function createSnake(
  canvas: HTMLCanvasElement,
  callbacks: {
    onStateChange: (state: SnakeState) => void; // al iniciar y cada vez que cambia un valor
  },
) {
  const ctx = canvas.getContext("2d")!;
  const css = getComputedStyle(canvas);
  const color = (name: string) => css.getPropertyValue(name).trim();
  const sheet = new Image();
  const skins: Record<SkinId, Skin> = {
    neon: neonSkin(ctx, sheet, color),
    retro: retroSkin(ctx, sheet, color),
    clasico: clasicoSkin(ctx, sheet, color),
  };
  let skin = skins.neon;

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
    snake = Array.from({ length: START_LENGTH }, (_, i) => ({
      x: START_COL - i,
      y: START_ROW,
    }));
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
    const hitWall =
      head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS;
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

  function draw() {
    skin.board();
    if (!won) {
      const { x, y } = center(fruit);
      skin.fruit(fruit.sprite, x, y);
    }
    skin.snake(snake.map(center), dir);

    skin.stat("SCORE", score, BOARD_X + 8, "left");
    skin.stat("NIVEL", level, W / 2, "center");
    skin.stat("LONGITUD", snake.length, W - BOARD_X - 8, "right");

    if (!started && status === "playing")
      skin.hint("PULSA UNA FLECHA PARA EMPEZAR");
    if (status === "gameover")
      skin.gameOver(
        won ? "¡TABLERO COMPLETO!" : "GAME OVER",
        `PUNTAJE: ${score}`,
      );
  }

  // Cada pulsación guarda un giro: no hay teclas mantenidas que limpiar al pausar.
  function onKeyDown(e: KeyboardEvent) {
    if (!Object.hasOwn(DIRECTIONS, e.code) || paused || status === "gameover")
      return;
    if (e.ctrlKey || e.metaKey || e.altKey) return; // Ctrl+S y similares son del navegador
    if (
      e.target instanceof HTMLElement &&
      e.target.closest("input, textarea, select, [contenteditable]")
    )
      return;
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
    ctx.fillText(
      "No se pudo cargar el juego. Recarga la página.",
      W / 2,
      H / 2,
    );
  };
  sheet.src = "/games/snake/fruits.png";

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
      sheet.onload = sheet.onerror = null;
      window.removeEventListener("keydown", onKeyDown);
    },
  };
}
