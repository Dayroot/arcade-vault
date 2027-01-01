// Port de references/started-games/04-arkanoid/game.js. Canvas lógico de 800×600.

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

type BlockColor = "red" | "yellow" | "cyan" | "magenta" | "hotpink" | "green" | "gray";
type Block = { x: number; y: number; color: BlockColor };
type Explosion = Block & { elapsed: number };
type Level = { speed: number; colorAt: (col: number, row: number) => BlockColor | null };

// Posición en el spritesheet: [x, y, ancho, alto].
const PADDLE_SPRITE = [32, 112, 162, 14] as const;
const BALL_SPRITE = [32, 32, 16, 16] as const;
const BLOCK_SPRITE_Y: Record<BlockColor, number> = {
  red: 176, cyan: 192, green: 208, magenta: 224, yellow: 240, hotpink: 256, gray: 288,
};
// El bloque gris no tiene explosión propia: usa la roja, como en el original.
const explosionY = (color: BlockColor) => BLOCK_SPRITE_Y[color === "gray" ? "red" : color];

const ROWS_1: BlockColor[] = ["red", "yellow", "cyan", "magenta", "hotpink", "green"];
const ROWS_2: BlockColor[] = ["gray", "cyan", "hotpink", "yellow", "magenta", "green"];
const ROWS_4: BlockColor[] = ["cyan", "magenta", "green", "yellow", "hotpink", "red"];
const PYRAMID_START = [4, 3, 2, 1, 0, 0];
const GAPS_4 = [[2, 5, 8], [0, 4, 7, 9], [1, 3, 6], [2, 5, 8, 9], [0, 4, 7], [1, 3, 6, 9]];

const LEVELS: Level[] = [
  { speed: 1, colorAt: (_, row) => ROWS_1[row] },
  {
    speed: 1.1,
    colorAt: (col, row) => (col >= PYRAMID_START[row] && col < COLS - PYRAMID_START[row] ? ROWS_2[row] : null),
  },
  { speed: 1.21, colorAt: (col, row) => ((col + row) % 2 ? null : row < 3 ? "yellow" : "magenta") },
  { speed: 1.33, colorAt: (col, row) => (GAPS_4[row].includes(col) ? null : ROWS_4[row]) },
  {
    speed: 1.46,
    colorAt: (col, row) => {
      if (col === 0 || col === COLS - 1 || row === 0 || row === ROWS - 1) return "cyan";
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
      if (color) blocks.push({ x: BLOCKS_X + col * BLOCK_W, y: BLOCKS_Y + row * BLOCK_H, color });
    }
  }
  return blocks;
}

export function createArkanoid(
  canvas: HTMLCanvasElement,
  callbacks: {
    onStateChange: (state: ArkanoidState) => void; // al iniciar y cada vez que cambia un valor
  },
) {
  const ctx = canvas.getContext("2d")!;
  const accent = getComputedStyle(canvas).getPropertyValue("--yellow").trim();
  const sheet = new Image();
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
      (b) => ball.x < b.x + BLOCK_W && ball.x + BALL > b.x && ball.y < b.y + BLOCK_H && ball.y + BALL > b.y,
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

  function drawSprite([sx, sy, sw, sh]: readonly [number, number, number, number], x: number, y: number, w: number, h: number) {
    ctx.drawImage(sheet, sx, sy, sw, sh, x, y, w, h);
  }

  function drawHUD() {
    ctx.fillStyle = "#fff";
    ctx.font = "bold 18px monospace";
    ctx.textAlign = "left";
    ctx.fillText(`SCORE  ${score}`, 14, 26);
    ctx.textAlign = "center";
    ctx.fillText(`NIVEL ${level}`, W / 2, 26);
    for (let i = 0; i < lives; i++) drawSprite(BALL_SPRITE, W - 30 - i * 20, 12, BALL, BALL);
  }

  function draw() {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);

    for (const b of blocks) drawSprite([32, BLOCK_SPRITE_Y[b.color], 32, 16], b.x, b.y, BLOCK_W, BLOCK_H);
    for (const e of explosions) {
      const step = Math.min(Math.floor((e.elapsed / EXPLOSION_DURATION) * EXPLOSION_FRAMES), EXPLOSION_FRAMES - 1);
      drawSprite([256 + step * 32, explosionY(e.color), 32, 16], e.x, e.y, BLOCK_W, BLOCK_H);
    }
    drawSprite(PADDLE_SPRITE, paddleX, PADDLE_Y, PADDLE_W, PADDLE_H);
    drawSprite(BALL_SPRITE, ball.x, ball.y, BALL, BALL);

    drawHUD();

    if (levelBreak > 0 && status === "playing") {
      ctx.textAlign = "center";
      ctx.fillStyle = accent;
      ctx.font = "bold 46px monospace";
      ctx.fillText(`¡NIVEL ${level - 1} SUPERADO!`, W / 2, 350);
      ctx.fillStyle = "#fff";
      ctx.font = "22px monospace";
      ctx.fillText(`PREPÁRATE PARA EL NIVEL ${level}`, W / 2, 395);
    }

    if (status === "gameover") {
      ctx.fillStyle = "rgba(0,0,0,0.6)";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 46px monospace";
      ctx.fillText(won ? "¡COMPLETASTE EL JUEGO!" : "GAME OVER", W / 2, H / 2 - 18);
      ctx.font = "18px monospace";
      ctx.fillText(`PUNTAJE: ${score}`, W / 2, H / 2 + 22);
    }
  }

  function onKeyDown(e: KeyboardEvent) {
    if (!GAME_KEYS.includes(e.code) || paused || status === "gameover") return;
    if (e.ctrlKey || e.metaKey || e.altKey) return; // Alt+← es del navegador
    if (e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [contenteditable]")) return;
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
    ctx.fillText("No se pudo cargar el juego. Recarga la página.", W / 2, H / 2);
  };
  sheet.src = `${ASSETS}/spritesheet-breakout.png`;

  return {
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
