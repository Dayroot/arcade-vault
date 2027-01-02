// Port de references/started-games/04-arkanoid/game.js. Canvas lógico de 800×600.

import type { SkinId } from "@/lib/games";

export type ArkanoidState = {
  score: number;
  lives: number;
  level: number;
  status: "playing" | "gameover";
};

const W = 800;
const H = 600;
const ASSETS = "/games/arkanoid";
const PADDLE_SPEED = 400;
const PADDLE_Y = 560;
const PADDLE_W = 81;
const PADDLE_H = 14;
const BALL = 16;
const BASE_BALL_VX = 200;
const BASE_BALL_VY = -300;
const COLS = 10;
const ROWS = 6;
const BLOCK_W = 64;
const BLOCK_H = 24;
const BLOCKS_X = (W - COLS * BLOCK_W) / 2;
const BLOCKS_Y = 80;
const BLOCK_POINTS = 10;
const EXPLOSION_DURATION = 0.15;
const EXPLOSION_FRAMES = 4;
const LEVEL_BREAK = 2; // segundos del aviso entre niveles
const GAME_KEYS = ["ArrowLeft", "ArrowRight"];

type Ctx = CanvasRenderingContext2D;
type BlockColor =
  "red" | "yellow" | "cyan" | "magenta" | "hotpink" | "green" | "gray";
type Block = { x: number; y: number; color: BlockColor };
type Explosion = Block & { elapsed: number };
type Level = {
  speed: number;
  colorAt: (col: number, row: number) => BlockColor | null;
};

// Posición en el spritesheet: [x, y, ancho, alto].
const PADDLE_SPRITE = [32, 112, 162, 14] as const;
const BALL_SPRITE = [32, 32, 16, 16] as const;
const BLOCK_SPRITE_Y: Record<BlockColor, number> = {
  red: 176,
  cyan: 192,
  green: 208,
  magenta: 224,
  yellow: 240,
  hotpink: 256,
  gray: 288,
};
// El bloque gris no tiene explosión propia: usa la roja, como en el original.
const explosionY = (color: BlockColor) =>
  BLOCK_SPRITE_Y[color === "gray" ? "red" : color];

const ROWS_1: BlockColor[] = [
  "red",
  "yellow",
  "cyan",
  "magenta",
  "hotpink",
  "green",
];
const ROWS_2: BlockColor[] = [
  "gray",
  "cyan",
  "hotpink",
  "yellow",
  "magenta",
  "green",
];
const ROWS_4: BlockColor[] = [
  "cyan",
  "magenta",
  "green",
  "yellow",
  "hotpink",
  "red",
];
const PYRAMID_START = [4, 3, 2, 1, 0, 0];
const GAPS_4 = [
  [2, 5, 8],
  [0, 4, 7, 9],
  [1, 3, 6],
  [2, 5, 8, 9],
  [0, 4, 7],
  [1, 3, 6, 9],
];

const LEVELS: Level[] = [
  { speed: 1, colorAt: (_, row) => ROWS_1[row] },
  {
    speed: 1.1,
    colorAt: (col, row) =>
      col >= PYRAMID_START[row] && col < COLS - PYRAMID_START[row]
        ? ROWS_2[row]
        : null,
  },
  {
    speed: 1.21,
    colorAt: (col, row) =>
      (col + row) % 2 ? null : row < 3 ? "yellow" : "magenta",
  },
  {
    speed: 1.33,
    colorAt: (col, row) => (GAPS_4[row].includes(col) ? null : ROWS_4[row]),
  },
  {
    speed: 1.46,
    colorAt: (col, row) => {
      if (col === 0 || col === COLS - 1 || row === 0 || row === ROWS - 1)
        return "cyan";
      return col === 4 || row === 2 ? "hotpink" : null;
    },
  },
];

export const ARKANOID_LEVELS = LEVELS.length;

function buildBlocks({ colorAt }: Level) {
  const blocks: Block[] = [];
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const color = colorAt(col, row);
      if (color)
        blocks.push({
          x: BLOCKS_X + col * BLOCK_W,
          y: BLOCKS_Y + row * BLOCK_H,
          color,
        });
    }
  }
  return blocks;
}

/** Dibujo de un skin. El motor decide qué se ve y dónde; el skin, solo cómo. */
type Skin = {
  background: () => void;
  blocks: (list: Block[]) => void;
  explosion: (block: Block, step: number) => void; // step: de 0 a EXPLOSION_FRAMES - 1
  paddle: (x: number) => void;
  ball: (x: number, y: number) => void;
  life: (x: number, y: number) => void; // hueco de BALL × BALL
  dim: () => void; // oscurece la partida terminada
  text: (
    text: string,
    x: number,
    y: number,
    opts?: {
      size?: number;
      bold?: boolean;
      align?: "left" | "center";
      accent?: boolean;
    },
  ) => void;
};

/** CLÁSICO: los sprites de ladrillo macizo y paleta de cápsula. Es el aspecto original del juego. */
function clasicoSkin(
  ctx: Ctx,
  color: (name: string) => string,
  sheet: HTMLImageElement,
): Skin {
  const accentColor = color("--yellow");
  const sprite = (
    [sx, sy, sw, sh]: readonly [number, number, number, number],
    x: number,
    y: number,
    w: number,
    h: number,
  ) => ctx.drawImage(sheet, sx, sy, sw, sh, x, y, w, h);
  const ball = (x: number, y: number) => sprite(BALL_SPRITE, x, y, BALL, BALL);

  return {
    background() {
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, W, H);
    },
    blocks(list) {
      for (const b of list)
        sprite(
          [32, BLOCK_SPRITE_Y[b.color], 32, 16],
          b.x,
          b.y,
          BLOCK_W,
          BLOCK_H,
        );
    },
    explosion(b, step) {
      sprite(
        [256 + step * 32, explosionY(b.color), 32, 16],
        b.x,
        b.y,
        BLOCK_W,
        BLOCK_H,
      );
    },
    paddle(x) {
      sprite(PADDLE_SPRITE, x, PADDLE_Y, PADDLE_W, PADDLE_H);
    },
    ball,
    life: ball,
    dim() {
      ctx.fillStyle = "rgba(0,0,0,0.6)";
      ctx.fillRect(0, 0, W, H);
    },
    text(text, x, y, { size = 18, bold = true, align = "left", accent } = {}) {
      ctx.fillStyle = accent ? accentColor : "#fff";
      ctx.font = `${bold ? "bold " : ""}${size}px monospace`;
      ctx.textAlign = align;
      ctx.fillText(text, x, y);
    },
  };
}

/** NEÓN: un rótulo de tubos de vidrio. Cada ladrillo es un tubo hueco y el marco se abre por donde cae la pelota. */
function neonSkin(ctx: Ctx, color: (name: string) => string): Skin {
  const cyan = color("--cyan");
  const magenta = color("--magenta");
  const yellow = color("--yellow");
  const tubes: Record<BlockColor, string> = {
    red: "#ff6a1a",
    yellow,
    cyan,
    magenta,
    hotpink: "#a45cff",
    green: color("--green"),
    gray: "#c9d4ff",
  };

  // Halo, vidrio y gas encendido: tres pasadas sobre el mismo path, mucho más baratas que shadowBlur.
  const glow = (style: string, width = 2.5, paint = () => ctx.stroke()) => {
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.strokeStyle = style;
    for (const [scale, alpha] of [
      [3.4, 0.14],
      [2, 0.25],
      [1, 1],
    ]) {
      ctx.lineWidth = width * scale;
      ctx.globalAlpha = alpha;
      paint();
    }
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = width * 0.35;
    ctx.globalAlpha = 0.75;
    paint();
    ctx.globalAlpha = 1;
    ctx.lineJoin = "miter";
    ctx.lineCap = "butt";
  };
  const tube = (b: Block) =>
    ctx.roundRect(b.x + 4, b.y + 4, BLOCK_W - 8, BLOCK_H - 8, 6);
  const ball = (x: number, y: number) => {
    const circle = (radius: number, style: string, alpha: number) => {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = style;
      ctx.beginPath();
      ctx.arc(x + BALL / 2, y + BALL / 2, radius, 0, Math.PI * 2);
      ctx.fill();
    };
    circle(BALL * 0.85, yellow, 0.16);
    circle(BALL / 2, yellow, 1);
    circle(BALL * 0.3, "#fff", 1);
  };

  return {
    background() {
      ctx.fillStyle = "#07040f";
      ctx.fillRect(0, 0, W, H);
      ctx.beginPath();
      ctx.moveTo(2, H);
      ctx.lineTo(2, 2);
      ctx.lineTo(W - 2, 2);
      ctx.lineTo(W - 2, H);
      glow("#3a36c8", 2);
    },
    blocks(list) {
      for (const [name, style] of Object.entries(tubes)) {
        ctx.beginPath();
        for (const b of list) if (b.color === name) tube(b);
        ctx.globalAlpha = 0.14;
        ctx.fillStyle = style;
        ctx.fill();
        glow(style);
      }
    },
    explosion(b, step) {
      // El tubo se parte en trozos cada vez más cortos.
      ctx.setLineDash([14 - step * 4, 4 + step * 5]);
      ctx.beginPath();
      tube(b);
      glow(step ? tubes[b.color] : "#fff");
      ctx.setLineDash([]);
    },
    paddle(x) {
      const y = PADDLE_Y + 2;
      const h = PADDLE_H - 4;
      ctx.beginPath();
      ctx.roundRect(x + 2, y, PADDLE_W - 4, h, h / 2);
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = cyan;
      ctx.fill();
      glow(cyan);
      ctx.beginPath();
      for (const px of [x + 16, x + PADDLE_W - 16]) {
        ctx.moveTo(px, y);
        ctx.lineTo(px, y + h);
      }
      glow(magenta, 3);
    },
    ball,
    life: ball,
    dim() {
      ctx.fillStyle = "rgba(7,4,15,0.7)";
      ctx.fillRect(0, 0, W, H);
    },
    text(text, x, y, { size = 18, bold = true, align = "left", accent } = {}) {
      ctx.font = `${bold ? "bold " : ""}${size}px monospace`;
      ctx.textAlign = align;
      if (size > 40) {
        glow(accent ? yellow : magenta, 2.5, () => ctx.strokeText(text, x, y));
      } else {
        ctx.fillStyle = "#e6f7ff";
        ctx.fillText(text, x, y);
      }
    },
  };
}

const CELL = 4; // lado del píxel de RETRO
const AMBER = ["#1b0e00", "#6b3a00", "#c47600", "#ffb52e"]; // de fondo a brillo máximo
const BRICK_COLS = BLOCK_W / CELL - 1; // el último píxel es la junta
const BRICK_ROWS = BLOCK_H / CELL - 1;
const isEdge = (i: number, j: number) =>
  !i || !j || i === BRICK_COLS - 1 || j === BRICK_ROWS - 1;
// Con un solo color, cada tipo de ladrillo se reconoce por su trama: [tono, píxeles encendidos].
const TEXTURES: Record<
  BlockColor,
  [number, (i: number, j: number) => boolean]
> = {
  red: [3, () => true], // macizo
  yellow: [3, (i) => i % 6 < 3], // barrotes
  cyan: [3, isEdge], // hueco
  magenta: [3, (i, j) => (i + j) % 2 === 0], // ajedrez
  hotpink: [3, (_, j) => j % 2 === 0], // franjas
  green: [3, (i, j) => (i + j) % 5 < 2], // diagonales
  gray: [
    2,
    (i, j) => j !== 2 && i !== (j < 2 ? 7 : 3) && i !== (j < 2 ? 7 : 11),
  ], // muro
};

/** RETRO: monitor de fósforo ámbar. Píxeles gruesos, pelota cuadrada y tramas en vez de colores. */
function retroSkin(ctx: Ctx, color: (name: string) => string): Skin {
  const font = color("--pixel");
  const snap = (v: number) => Math.round(v / 2) * 2;

  // Una fila por tipo: el ladrillo entero y los pasos de su explosión.
  const names = Object.keys(TEXTURES) as BlockColor[];
  const bricks = document.createElement("canvas");
  bricks.width = BLOCK_W * (EXPLOSION_FRAMES + 1);
  bricks.height = BLOCK_H * names.length;
  const brickCtx = bricks.getContext("2d")!;
  names.forEach((name, row) => {
    const [tone, lit] = TEXTURES[name];
    for (let frame = 0; frame <= EXPLOSION_FRAMES; frame++)
      for (let j = 0; j < BRICK_ROWS; j++)
        for (let i = 0; i < BRICK_COLS; i++) {
          // Se deshace píxel a píxel, en un desorden fijo.
          if ((i * 7 + j * 11 + i * j * 3) % (EXPLOSION_FRAMES + 1) < frame)
            continue;
          brickCtx.fillStyle = AMBER[lit(i, j) ? tone : 1];
          brickCtx.fillRect(
            frame * BLOCK_W + 2 + i * CELL,
            row * BLOCK_H + 2 + j * CELL,
            CELL,
            CELL,
          );
        }
  });
  const brick = (b: Block, frame: number) =>
    ctx.drawImage(
      bricks,
      frame * BLOCK_W,
      names.indexOf(b.color) * BLOCK_H,
      BLOCK_W,
      BLOCK_H,
      b.x,
      b.y,
      BLOCK_W,
      BLOCK_H,
    );

  // Ajedrez del color del fondo: apaga la mitad de los píxeles sin usar transparencia.
  const tile = document.createElement("canvas");
  tile.width = tile.height = CELL * 2;
  const tileCtx = tile.getContext("2d")!;
  tileCtx.fillStyle = AMBER[0];
  tileCtx.fillRect(0, 0, CELL, CELL);
  tileCtx.fillRect(CELL, CELL, CELL, CELL);
  const dither = ctx.createPattern(tile, "repeat")!;

  return {
    background() {
      ctx.fillStyle = AMBER[0];
      ctx.fillRect(0, 0, W, H);
      // Muros de bloques en los tres lados donde rebota la pelota.
      ctx.fillStyle = AMBER[1];
      for (let x = 0; x < W; x += CELL * 4) ctx.fillRect(x, 0, CELL * 3, CELL);
      for (let y = 0; y < H; y += CELL * 4) {
        ctx.fillRect(0, y, CELL, CELL * 3);
        ctx.fillRect(W - CELL, y, CELL, CELL * 3);
      }
    },
    blocks(list) {
      for (const b of list) brick(b, 0);
    },
    explosion(b, step) {
      brick(b, step + 1);
    },
    paddle(x) {
      const left = Math.round(x);
      ctx.fillStyle = AMBER[3];
      ctx.fillRect(left, PADDLE_Y, PADDLE_W, PADDLE_H);
      ctx.fillStyle = AMBER[1];
      ctx.fillRect(left + 8, PADDLE_Y, CELL, PADDLE_H);
      ctx.fillRect(left + PADDLE_W - 8 - CELL, PADDLE_Y, CELL, PADDLE_H);
    },
    ball(x, y) {
      ctx.fillStyle = AMBER[3];
      ctx.fillRect(snap(x), snap(y), BALL, BALL);
    },
    life(x, y) {
      ctx.fillStyle = AMBER[3];
      ctx.fillRect(x + 2, y + 2, BALL - 4, BALL - 4);
    },
    dim() {
      ctx.fillStyle = dither;
      ctx.fillRect(0, 0, W, H);
    },
    text(text, x, y, { size = 18, align = "left" } = {}) {
      // Múltiplos de 8: la fuente cae en píxeles enteros. Es más ancha, así que el título baja a 32.
      ctx.font = `${Math.min(Math.round(size / 8) * 8, 32)}px ${font}`;
      ctx.textAlign = align;
      // Borde del color del fondo: se lee aunque pase la pelota por debajo.
      ctx.strokeStyle = AMBER[0];
      ctx.lineWidth = 4;
      ctx.strokeText(text, x, y);
      ctx.fillStyle = AMBER[3];
      ctx.fillText(text, x, y);
    },
  };
}

export function createArkanoid(
  canvas: HTMLCanvasElement,
  callbacks: {
    onStateChange: (state: ArkanoidState) => void; // al iniciar y cada vez que cambia un valor
  },
) {
  const ctx = canvas.getContext("2d")!;
  const css = getComputedStyle(canvas);
  const color = (name: string) => css.getPropertyValue(name).trim();
  const sheet = new Image();
  const skins: Record<SkinId, Skin> = {
    neon: neonSkin(ctx, color),
    retro: retroSkin(ctx, color),
    clasico: clasicoSkin(ctx, color, sheet),
  };
  let skin = skins.clasico;
  const bounceSound = new Audio(`${ASSETS}/ball-bounce.mp3`);
  const breakSound = new Audio(`${ASSETS}/break-sound.mp3`);

  const keys: Record<string, boolean> = {};
  const ball = { x: 0, y: 0, vx: 0, vy: 0 };
  let paddleX: number;
  let blocks: Block[];
  let explosions: Explosion[];
  let score: number;
  let lives: number;
  let level: number;
  let status: ArkanoidState["status"];
  let won: boolean;
  let levelBreak: number;
  let paused = false;
  let sent = "";

  function emit() {
    const state = { score, lives, level, status };
    const key = JSON.stringify(state);
    if (key === sent) return;
    sent = key;
    callbacks.onStateChange(state);
  }

  function clearKeys() {
    for (const code of GAME_KEYS) keys[code] = false;
  }

  function play(sound: HTMLAudioElement) {
    sound.currentTime = 0;
    // El navegador puede bloquearlo hasta la primera interacción: el juego sigue sin sonido.
    sound.play().catch(() => {});
  }

  function movePaddle(x: number) {
    paddleX = Math.max(0, Math.min(W - PADDLE_W, x));
  }

  function launchBall() {
    const { speed } = LEVELS[level - 1];
    ball.x = paddleX + (PADDLE_W - BALL) / 2;
    ball.y = PADDLE_Y - BALL;
    ball.vx = BASE_BALL_VX * speed;
    ball.vy = BASE_BALL_VY * speed;
  }

  function loadLevel(n: number) {
    level = n;
    blocks = buildBlocks(LEVELS[n - 1]);
    explosions = [];
    levelBreak = 0;
    launchBall();
  }

  function initGame() {
    paddleX = (W - PADDLE_W) / 2;
    score = 0;
    lives = 3;
    status = "playing";
    won = false;
    loadLevel(1);
  }

  function hitBlock() {
    const i = blocks.findIndex(
      (b) =>
        ball.x < b.x + BLOCK_W &&
        ball.x + BALL > b.x &&
        ball.y < b.y + BLOCK_H &&
        ball.y + BALL > b.y,
    );
    if (i < 0) return;
    const [block] = blocks.splice(i, 1); // uno por frame
    explosions.push({ ...block, elapsed: 0 });
    score += BLOCK_POINTS;
    ball.vy = -ball.vy;
    play(breakSound);
    if (blocks.length) return;
    if (level < LEVELS.length) {
      loadLevel(level + 1);
      levelBreak = LEVEL_BREAK;
    } else {
      won = true;
      status = "gameover";
    }
  }

  function update(dt: number) {
    if (status === "gameover") return;

    if (keys.ArrowLeft) movePaddle(paddleX - PADDLE_SPEED * dt);
    if (keys.ArrowRight) movePaddle(paddleX + PADDLE_SPEED * dt);

    // Aviso de nivel superado: la pelota espera sobre la paleta.
    if (levelBreak > 0) {
      levelBreak -= dt;
      launchBall();
      return;
    }

    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    if (ball.x <= 0) {
      ball.x = 0;
      ball.vx = Math.abs(ball.vx);
      play(bounceSound);
    }
    if (ball.x + BALL >= W) {
      ball.x = W - BALL;
      ball.vx = -Math.abs(ball.vx);
      play(bounceSound);
    }
    if (ball.y <= 0) {
      ball.y = 0;
      ball.vy = Math.abs(ball.vy);
      play(bounceSound);
    }

    const bottom = ball.y + BALL;
    if (
      ball.vy > 0 &&
      ball.x + BALL > paddleX &&
      ball.x < paddleX + PADDLE_W &&
      bottom >= PADDLE_Y &&
      bottom <= PADDLE_Y + PADDLE_H + 8
    ) {
      ball.y = PADDLE_Y - BALL;
      ball.vy = -Math.abs(ball.vy);
      play(bounceSound);
    }

    hitBlock();

    explosions.forEach((e) => (e.elapsed += dt));
    explosions = explosions.filter((e) => e.elapsed < EXPLOSION_DURATION);

    if (ball.y > H) {
      lives--;
      if (lives > 0) launchBall();
      else status = "gameover";
    }
  }

  function draw() {
    skin.background();
    skin.blocks(blocks);
    for (const e of explosions) {
      const step = Math.min(
        Math.floor((e.elapsed / EXPLOSION_DURATION) * EXPLOSION_FRAMES),
        EXPLOSION_FRAMES - 1,
      );
      skin.explosion(e, step);
    }
    skin.paddle(paddleX);
    skin.ball(ball.x, ball.y);

    skin.text(`SCORE  ${score}`, 14, 26);
    skin.text(`NIVEL ${level}`, W / 2, 26, { align: "center" });
    for (let i = 0; i < lives; i++) skin.life(W - 30 - i * 20, 12);

    if (levelBreak > 0 && status === "playing") {
      skin.text(`¡NIVEL ${level - 1} SUPERADO!`, W / 2, 350, {
        size: 46,
        align: "center",
        accent: true,
      });
      skin.text(`PREPÁRATE PARA EL NIVEL ${level}`, W / 2, 395, {
        size: 22,
        bold: false,
        align: "center",
      });
    }

    if (status === "gameover") {
      skin.dim();
      skin.text(
        won ? "¡COMPLETASTE EL JUEGO!" : "GAME OVER",
        W / 2,
        H / 2 - 18,
        { size: 46, align: "center" },
      );
      skin.text(`PUNTAJE: ${score}`, W / 2, H / 2 + 22, {
        bold: false,
        align: "center",
      });
    }
  }

  function onKeyDown(e: KeyboardEvent) {
    if (!GAME_KEYS.includes(e.code) || paused || status === "gameover") return;
    if (e.ctrlKey || e.metaKey || e.altKey) return; // Alt+← es del navegador
    if (
      e.target instanceof HTMLElement &&
      e.target.closest("input, textarea, select, [contenteditable]")
    )
      return;
    e.preventDefault();
    keys[e.code] = true;
  }
  function onKeyUp(e: KeyboardEvent) {
    keys[e.code] = false;
  }
  function onMouseMove(e: MouseEvent) {
    if (paused || status === "gameover") return;
    const rect = canvas.getBoundingClientRect();
    movePaddle(((e.clientX - rect.left) * W) / rect.width - PADDLE_W / 2);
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
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", clearKeys);
  canvas.addEventListener("mousemove", onMouseMove);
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
  sheet.src = `${ASSETS}/spritesheet-breakout.png`;

  return {
    setSkin(id: SkinId) {
      skin = skins[id];
    },
    setPaused(value: boolean) {
      paused = value;
      clearKeys();
    },
    setMuted(value: boolean) {
      bounceSound.muted = breakSound.muted = value;
    },
    end() {
      paused = false;
      status = "gameover";
      clearKeys();
      emit();
    },
    restart() {
      paused = false;
      clearKeys();
      initGame();
      emit();
    },
    /** Salta a un nivel con los puntos a 0: repetir niveles no puede inflar el ranking. */
    goToLevel(n: number) {
      if (status === "gameover") return;
      paused = false;
      clearKeys();
      score = 0;
      loadLevel(n);
      emit();
    },
    destroy() {
      cancelAnimationFrame(frame);
      sheet.onload = sheet.onerror = null;
      bounceSound.pause();
      breakSound.pause();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clearKeys);
      canvas.removeEventListener("mousemove", onMouseMove);
    },
  };
}
