// Port de references/started-games/02-asteroids/game.js. Canvas lógico de 800×600.

import type { SkinId } from "@/lib/games";

export type AsteroidsState = {
  score: number;
  lives: number;
  level: number;
  status: "playing" | "dead" | "gameover";
};

const W = 800;
const H = 600;
const POWERUP_DROP_CHANCE = 0.15;
const POWERUP_DURATION = 5;
const POWERUP_TTL = 12;
const TRIPLE_SPREAD = 0.18;
const RADII = [0, 16, 30, 50]; // por tamaño 1, 2, 3
const SPEEDS = [0, 85, 55, 32];
const POINTS = [0, 100, 50, 20];
const GAME_KEYS = ["ArrowLeft", "ArrowRight", "ArrowUp", "Space"];

type Ctx = CanvasRenderingContext2D;
type Keys = Record<string, boolean>;
type Point = [number, number];

const wrap = (v: number, max: number) => ((v % max) + max) % max;
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);
const rand = (min: number, max: number) => min + Math.random() * (max - min);
const randInt = (min: number, max: number) => Math.floor(rand(min, max + 1));

class Bullet {
  vx: number;
  vy: number;
  ttl = 1.1;
  radius = 2;
  dead = false;

  constructor(
    public x: number,
    public y: number,
    angle: number,
  ) {
    const SPEED = 520;
    this.vx = Math.cos(angle) * SPEED;
    this.vy = Math.sin(angle) * SPEED;
  }

  update(dt: number) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }
}

class Asteroid {
  radius: number;
  dead = false;
  vx: number;
  vy: number;
  rotSpeed = rand(-1.2, 1.2);
  rot = rand(0, Math.PI * 2);
  verts: Point[] = [];

  constructor(
    public x: number,
    public y: number,
    public size = 3,
  ) {
    this.radius = RADII[size];
    const angle = rand(0, Math.PI * 2);
    const speed = SPEEDS[size] + rand(-15, 15);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;

    // Polígono irregular
    const n = randInt(8, 13);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = this.radius * rand(0.6, 1.0);
      this.verts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }

  update(dt: number) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.rot += this.rotSpeed * dt;
  }

  split() {
    if (this.size <= 1) return [];
    return [
      new Asteroid(this.x, this.y, this.size - 1),
      new Asteroid(this.x, this.y, this.size - 1),
    ];
  }
}

class PowerUp {
  vx: number;
  vy: number;
  radius = 12;
  ttl = POWERUP_TTL;
  dead = false;

  constructor(
    public x: number,
    public y: number,
  ) {
    const angle = rand(0, Math.PI * 2);
    const speed = rand(20, 40);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
  }

  update(dt: number) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  // Parpadea antes de desaparecer
  get visible() {
    return this.ttl >= 2 || Math.floor(this.ttl * 8) % 2 !== 0;
  }
}

class Ship {
  x = W / 2;
  y = H / 2;
  angle = -Math.PI / 2;
  vx = 0;
  vy = 0;
  radius = 12;
  thrusting = false;
  invincible = 3;
  shootCooldown = 0;
  tripleShot = 0;
  dead = false;

  // El triple disparo sobrevive a la reaparición, como en el original.
  reset() {
    Object.assign(this, new Ship(), { tripleShot: this.tripleShot });
  }

  update(dt: number, keys: Keys) {
    if (this.dead) return;
    if (this.invincible > 0) this.invincible -= dt;
    if (this.shootCooldown > 0) this.shootCooldown -= dt;
    if (this.tripleShot > 0) this.tripleShot -= dt;

    const ROT = 3.5; // rad/s
    const THRUST = 260; // px/s²
    const DRAG = 0.987;

    if (keys.ArrowLeft) this.angle -= ROT * dt;
    if (keys.ArrowRight) this.angle += ROT * dt;

    this.thrusting = !!keys.ArrowUp;
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * THRUST * dt;
      this.vy += Math.sin(this.angle) * THRUST * dt;
    }

    this.vx *= DRAG;
    this.vy *= DRAG;
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
  }

  tryShoot() {
    if (this.shootCooldown > 0 || this.dead) return [];
    this.shootCooldown = 0.2;
    const NOSE = 21;
    const ox = this.x + Math.cos(this.angle) * NOSE;
    const oy = this.y + Math.sin(this.angle) * NOSE;
    const spread =
      this.tripleShot > 0 ? [-TRIPLE_SPREAD, 0, TRIPLE_SPREAD] : [0];
    return spread.map((s) => new Bullet(ox, oy, this.angle + s));
  }

  // Parpadeo durante invencibilidad de reaparición
  get visible() {
    return (
      !this.dead &&
      (this.invincible <= 0 || Math.floor(this.invincible * 8) % 2 !== 0)
    );
  }
}

class Particle {
  vx: number;
  vy: number;
  life = rand(0.4, 1.1);
  ttl = this.life;
  dead = false;

  constructor(
    public x: number,
    public y: number,
  ) {
    const angle = rand(0, Math.PI * 2);
    const speed = rand(30, 130);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
  }

  update(dt: number) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }
}

/** Dibujo de un skin. El motor decide qué se ve y dónde; el skin, solo cómo. */
type Skin = {
  background: () => void;
  particles: (list: Particle[]) => void;
  rocks: (list: Asteroid[]) => void;
  powerUp: (p: PowerUp, pulse: number) => void; // pulse: de 0.7 a 1
  bullets: (list: Bullet[]) => void;
  ship: (ship: Ship, flame: number) => void; // flame: largo de la llama, 0 si no se ve
  life: (x: number, y: number) => void;
  text: (
    text: string,
    x: number,
    y: number,
    opts?: { size?: number; align?: "left" | "center"; accent?: boolean },
  ) => void;
};

// Silueta clásica: triángulo con muesca trasera
const SHIP: Point[] = [
  [20, 0],
  [-12, -9],
  [-7, 0],
  [-12, 9],
];
const LIFE: Point[] = [
  [9, 0],
  [-6, -5],
  [-3, 0],
  [-6, 5],
];
const flameShape = (length: number): Point[] => [
  [-8, -4],
  [-8 - length, 0],
  [-8, 4],
];

/** Añade al path actual una figura girada y trasladada. */
function trace(
  ctx: Ctx,
  points: Point[],
  x: number,
  y: number,
  angle: number,
  close = true,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  points.forEach(([px, py], i) =>
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py),
  );
  if (close) ctx.closePath();
  ctx.restore();
}

/** NEÓN: contornos finos con los colores de la plataforma. Es el aspecto original del juego. */
function neonSkin(ctx: Ctx, color: (name: string) => string): Skin {
  const shipColor = color("--cyan");
  const rockColor = color("--magenta");
  const shotColor = color("--yellow");

  const stroke = (
    style: string,
    width: number,
    ...shape: [Point[], number, number, number, boolean?]
  ) => {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.lineJoin = "round";
    ctx.beginPath();
    trace(ctx, ...shape);
    ctx.stroke();
  };

  return {
    background() {
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, W, H);
    },
    particles(list) {
      ctx.lineWidth = 1;
      for (const p of list) {
        ctx.strokeStyle = `rgba(255,255,255,${(p.ttl / p.life).toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05);
        ctx.stroke();
      }
    },
    rocks(list) {
      for (const a of list) stroke(rockColor, 1.5, a.verts, a.x, a.y, a.rot);
    },
    powerUp(p, pulse) {
      const r = p.radius * pulse;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.PI / 4);
      ctx.strokeStyle = shotColor;
      ctx.lineWidth = 2;
      ctx.lineJoin = "miter";
      ctx.strokeRect(-r, -r, r * 2, r * 2);
      ctx.restore();
      ctx.fillStyle = shotColor;
      ctx.font = "bold 12px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("3x", p.x, p.y);
      ctx.textBaseline = "alphabetic";
    },
    bullets(list) {
      ctx.fillStyle = shotColor;
      for (const b of list) {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    ship({ x, y, angle }, flame) {
      stroke(shipColor, 1.5, SHIP, x, y, angle);
      if (flame)
        stroke(
          "rgba(255, 130, 0, 0.85)",
          1.5,
          flameShape(flame),
          x,
          y,
          angle,
          false,
        );
    },
    life(x, y) {
      stroke(shipColor, 1.2, LIFE, x, y, -Math.PI / 2);
    },
    text(text, x, y, { size = 15, align = "left", accent } = {}) {
      ctx.fillStyle = accent ? shotColor : "#fff";
      ctx.font = `${size > 20 ? "bold " : ""}${size}px monospace`;
      ctx.textAlign = align;
      ctx.fillText(text, x, y);
    },
  };
}

const CELL = 3; // lado del píxel de RETRO
const LCD = ["#a9bb4b", "#7f9639", "#40622f", "#12301b"]; // de fondo a tinta
const LIFE_SPRITE = [
  "...#...",
  "...#...",
  "..###..",
  "..###..",
  ".#####.",
  ".##.##.",
  "##...##",
];
const TRIPLE_SPRITE = ["###....", "..#.#.#", ".##..#.", "..#.#.#", "###...."];

/** RETRO: consola portátil de cuatro tonos. Tinta oscura sobre LCD claro, píxeles gruesos y trama. */
function retroSkin(ctx: Ctx, color: (name: string) => string): Skin {
  const font = color("--pixel");

  // Trama de ajedrez alineada con la rejilla; los huecos son transparentes.
  const tile = document.createElement("canvas");
  tile.width = tile.height = CELL * 2;
  const tileCtx = tile.getContext("2d")!;
  tileCtx.fillStyle = LCD[1];
  tileCtx.fillRect(0, 0, CELL, CELL);
  tileCtx.fillRect(CELL, CELL, CELL, CELL);
  const dither = ctx.createPattern(tile, "repeat")!;

  const cell = (x: number, y: number, size = 1) =>
    ctx.fillRect(
      Math.floor(x) * CELL,
      Math.floor(y) * CELL,
      CELL * size,
      CELL * size,
    );

  // El canvas suaviza los bordes, así que los polígonos se rellenan fila a fila en la rejilla.
  const toCells = (points: Point[], x: number, y: number, angle: number) => {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return points.map(([px, py]): Point => [
      (x + px * cos - py * sin) / CELL,
      (y + px * sin + py * cos) / CELL,
    ]);
  };
  const edges = (points: Point[]) =>
    points.map((p, i) => [p, points[(i + 1) % points.length]]);

  const fill = (points: Point[]) => {
    const ys = points.map((p) => p[1]);
    for (let row = Math.floor(Math.min(...ys)); row <= Math.max(...ys); row++) {
      const mid = row + 0.5;
      const xs: number[] = [];
      for (const [a, b] of edges(points))
        if (a[1] <= mid !== b[1] <= mid)
          xs.push(a[0] + ((mid - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const from = Math.round(xs[i]);
        const width = Math.round(xs[i + 1]) - from;
        ctx.fillRect(from * CELL, row * CELL, width * CELL, CELL);
      }
    }
  };
  const outline = (points: Point[]) => {
    for (const [a, b] of edges(points)) {
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy), 1));
      for (let i = 0; i < steps; i++)
        cell(a[0] + (dx * i) / steps, a[1] + (dy * i) / steps);
    }
  };
  // Centrado en x, y; con píxeles de 2, como los de la fuente.
  const sprite = (rows: string[], x: number, y: number) => {
    const left = Math.round(x) - rows[0].length;
    const top = Math.round(y) - rows.length;
    rows.forEach((row, j) =>
      [...row].forEach((c, i) => {
        if (c === "#") ctx.fillRect(left + i * 2, top + j * 2, 2, 2);
      }),
    );
  };

  return {
    background() {
      ctx.fillStyle = LCD[0];
      ctx.fillRect(0, 0, W, H);
    },
    particles(list) {
      for (const p of list) {
        ctx.fillStyle = p.ttl / p.life > 0.5 ? LCD[2] : LCD[1];
        cell(p.x / CELL, p.y / CELL);
      }
    },
    rocks(list) {
      const shapes = list.map((a) => toCells(a.verts, a.x, a.y, a.rot));
      // Primero las tramas: una roca nunca tapa el contorno de otra.
      ctx.fillStyle = dither;
      shapes.forEach(fill);
      ctx.fillStyle = LCD[3];
      shapes.forEach(outline);
    },
    powerUp(p, pulse) {
      const r = pulse > 0.85 ? p.radius : p.radius - 2;
      ctx.fillStyle = LCD[3];
      ctx.fillRect(Math.round(p.x) - r, Math.round(p.y) - r, r * 2, r * 2);
      ctx.fillStyle = LCD[0];
      sprite(TRIPLE_SPRITE, p.x, p.y);
    },
    bullets(list) {
      ctx.fillStyle = LCD[3];
      for (const b of list) cell(b.x / CELL - 0.5, b.y / CELL - 0.5, 2);
    },
    ship({ x, y, angle }, flame) {
      if (flame) {
        ctx.fillStyle = LCD[2];
        outline(toCells(flameShape(flame), x, y, angle));
      }
      const shape = toCells(SHIP, x, y, angle);
      ctx.fillStyle = LCD[3];
      fill(shape);
      outline(shape);
    },
    life(x, y) {
      ctx.fillStyle = LCD[3];
      sprite(LIFE_SPRITE, x, y);
    },
    text(text, x, y, { size = 15, align = "left" } = {}) {
      // Múltiplos de 8: la fuente cae en píxeles enteros.
      ctx.font = `${Math.round(size / 8) * 8}px ${font}`;
      ctx.textAlign = align;
      // Borde del color del fondo: se lee aunque pase una roca por debajo.
      ctx.strokeStyle = LCD[0];
      ctx.lineWidth = 4;
      ctx.lineJoin = "miter";
      ctx.strokeText(text, x, y);
      ctx.fillStyle = LCD[3];
      ctx.fillText(text, x, y);
    },
  };
}

// Letras de trazos en una rejilla de 4×6: cada grupo es una línea; cada par de cifras, un punto xy.
const GLYPHS: Record<string, string> = {
  A: "0602204246 0444",
  C: "40000646",
  E: "40000646 0333",
  G: "424000064644 2444",
  I: "0040 2026 0646",
  J: "40462604",
  L: "000646",
  M: "0600224046",
  N: "06004640",
  O: "0006464000",
  P: "0600404303",
  R: "0600404303 1346",
  S: "400003434606",
  T: "0040 2026",
  U: "00064640",
  V: "002640",
  // En minúscula: la S mayúscula es igual al 5 y «3.7s» se leería «3.75».
  s: "321214343616",
  x: "1236 3216",
  "0": "0006464000",
  "1": "2026",
  "2": "004043030646",
  "3": "00404606 0343",
  "4": "000343 4046",
  "5": "400003434606",
  "6": "000646430343",
  "7": "004046",
  "8": "0006464000 0343",
  "9": "4303004046",
  ".": "2526",
  ":": "2122 2425",
};

/** CLÁSICO: monitor vectorial de recreativa. Un solo haz blanco con resplandor y vértices quemados. */
function clasicoSkin(ctx: Ctx): Skin {
  const BEAM = "#dce8ff";

  // Dos pasadas sobre el mismo path, mucho más baratas que shadowBlur.
  const beam = (width = 1.5, alpha = 1) => {
    ctx.strokeStyle = BEAM;
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.globalAlpha = alpha * 0.22;
    ctx.lineWidth = width * 3;
    ctx.stroke();
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineCap = "butt";
  };
  const dots = (points: Point[], radius: number) => {
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    for (const [x, y] of points) {
      ctx.moveTo(x + radius, y);
      ctx.arc(x, y, radius, 0, Math.PI * 2);
    }
    ctx.fill();
  };
  // Nave en «A»: la misma silueta, abierta por detrás y con travesaño.
  const traceShip = (x: number, y: number, angle: number, scale = 1) => {
    const shape = (points: Point[]) =>
      points.map(([px, py]): Point => [px * scale, py * scale]);
    trace(ctx, shape([SHIP[1], SHIP[0], SHIP[3]]), x, y, angle, false);
    trace(
      ctx,
      shape([
        [-7, -7.6],
        [-7, 7.6],
      ]),
      x,
      y,
      angle,
      false,
    );
  };
  const traceText = (text: string, x: number, y: number, unit: number) => {
    [...text].forEach((char, i) => {
      for (const line of GLYPHS[char]?.split(" ") ?? [])
        for (let j = 0; j < line.length; j += 2) {
          const px = x + (i * 6 + Number(line[j])) * unit;
          const py = y + (Number(line[j + 1]) - 6) * unit;
          if (j) ctx.lineTo(px, py);
          else ctx.moveTo(px, py);
        }
    });
  };
  const textWidth = (text: string, unit: number) =>
    (text.length * 6 - 2) * unit;

  return {
    background() {
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, W, H);
    },
    particles(list) {
      for (const p of list) {
        ctx.globalAlpha = p.ttl / p.life;
        dots([[p.x, p.y]], 1.6);
      }
      ctx.globalAlpha = 1;
    },
    rocks(list) {
      ctx.beginPath();
      for (const a of list) trace(ctx, a.verts, a.x, a.y, a.rot);
      beam(1.5, 0.75);
      // El haz se detiene en cada vértice y lo deja más brillante.
      dots(
        list.flatMap((a) => {
          const cos = Math.cos(a.rot);
          const sin = Math.sin(a.rot);
          return a.verts.map(([x, y]): Point => [
            a.x + x * cos - y * sin,
            a.y + x * sin + y * cos,
          ]);
        }),
        1.6,
      );
    },
    powerUp(p, pulse) {
      const unit = 1.3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * pulse + 2, 0, Math.PI * 2);
      traceText("3x", p.x - textWidth("3x", unit) / 2, p.y + 3 * unit, unit);
      beam();
    },
    bullets(list) {
      const points = list.map((b): Point => [b.x, b.y]);
      ctx.globalAlpha = 0.3;
      dots(points, 5);
      ctx.globalAlpha = 1;
      dots(points, 2);
    },
    ship({ x, y, angle }, flame) {
      ctx.beginPath();
      traceShip(x, y, angle);
      if (flame) trace(ctx, flameShape(flame), x, y, angle, false);
      beam(1.8);
    },
    life(x, y) {
      ctx.beginPath();
      traceShip(x, y, -Math.PI / 2, 0.5);
      beam(1.2);
    },
    text(text, x, y, { size = 15, align = "left" } = {}) {
      const unit = size * 0.105;
      const left = align === "center" ? x - textWidth(text, unit) / 2 : x;
      ctx.beginPath();
      traceText(text, left, y, unit);
      beam(size > 20 ? 2.5 : 1.2);
    },
  };
}

export function createAsteroids(
  canvas: HTMLCanvasElement,
  callbacks: {
    onStateChange: (state: AsteroidsState) => void; // al iniciar y cada vez que cambia un valor
  },
) {
  const ctx = canvas.getContext("2d")!;
  const css = getComputedStyle(canvas);
  const color = (name: string) => css.getPropertyValue(name).trim();
  const skins: Record<SkinId, Skin> = {
    neon: neonSkin(ctx, color),
    retro: retroSkin(ctx, color),
    clasico: clasicoSkin(ctx),
  };
  let skin = skins.neon;

  const keys: Keys = {};
  const justPressed: Keys = {};
  let paused = false;

  let ship: Ship;
  let bullets: Bullet[];
  let asteroids: Asteroid[];
  let particles: Particle[];
  let powerUps: PowerUp[];
  let score: number;
  let lives: number;
  let level: number;
  let status: AsteroidsState["status"];
  let deadTimer = 0;
  let powerUpSpawned: boolean;
  let killsSinceSpawn: number;
  let sent = "";

  function emit() {
    const state = { score, lives, level, status };
    const key = JSON.stringify(state);
    if (key === sent) return;
    sent = key;
    callbacks.onStateChange(state);
  }

  function pressed(code: string) {
    const val = justPressed[code];
    justPressed[code] = false;
    return val;
  }

  function clearKeys() {
    for (const code of GAME_KEYS) keys[code] = justPressed[code] = false;
  }

  function spawnAsteroids(count: number) {
    const SAFE_DIST = 130;
    for (let i = 0; i < count; i++) {
      let x: number, y: number;
      do {
        x = rand(0, W);
        y = rand(0, H);
      } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
      asteroids.push(new Asteroid(x, y, 3));
    }
  }

  function initGame() {
    ship = new Ship();
    bullets = [];
    asteroids = [];
    particles = [];
    powerUps = [];
    powerUpSpawned = false;
    killsSinceSpawn = 0;
    score = 0;
    lives = 3;
    level = 1;
    status = "playing";
    spawnAsteroids(4);
  }

  function nextLevel() {
    level++;
    bullets = [];
    particles = [];
    powerUps = [];
    powerUpSpawned = false;
    killsSinceSpawn = 0;
    ship.reset();
    spawnAsteroids(3 + level);
  }

  function explode(x: number, y: number, count = 8) {
    for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
  }

  function killShip() {
    explode(ship.x, ship.y, 14);
    ship.dead = true;
    lives--;
    if (lives <= 0) {
      status = "gameover";
    } else {
      status = "dead";
      deadTimer = 2;
    }
  }

  function updateParticles(dt: number) {
    particles.forEach((p) => p.update(dt));
    particles = particles.filter((p) => !p.dead);
  }

  function update(dt: number) {
    if (status === "gameover") {
      updateParticles(dt);
      return;
    }

    if (status === "dead") {
      deadTimer -= dt;
      updateParticles(dt);
      asteroids.forEach((a) => a.update(dt));
      if (deadTimer <= 0) {
        status = "playing";
        ship.reset();
      }
      return;
    }

    if (pressed("Space")) bullets.push(...ship.tryShoot());

    ship.update(dt, keys);
    bullets.forEach((b) => b.update(dt));
    asteroids.forEach((a) => a.update(dt));
    updateParticles(dt);
    powerUps.forEach((p) => p.update(dt));

    bullets = bullets.filter((b) => !b.dead);
    powerUps = powerUps.filter((p) => !p.dead);

    for (const p of powerUps) {
      if (!p.dead && dist(ship, p) < ship.radius + p.radius) {
        p.dead = true;
        ship.tripleShot = POWERUP_DURATION;
      }
    }

    // Bala vs asteroide
    const newAsteroids: Asteroid[] = [];
    for (const b of bullets) {
      for (const a of asteroids) {
        if (!a.dead && !b.dead && dist(b, a) < a.radius) {
          b.dead = true;
          a.dead = true;
          score += POINTS[a.size];
          explode(a.x, a.y, a.size * 5);
          newAsteroids.push(...a.split());
          if (!powerUpSpawned) {
            killsSinceSpawn++;
            const guaranteed = killsSinceSpawn >= 5;
            if (guaranteed || Math.random() < POWERUP_DROP_CHANCE) {
              powerUps.push(new PowerUp(a.x, a.y));
              powerUpSpawned = true;
            }
          }
        }
      }
    }
    asteroids = asteroids.filter((a) => !a.dead).concat(newAsteroids);
    bullets = bullets.filter((b) => !b.dead);

    // Nave vs asteroide
    if (ship.invincible <= 0) {
      for (const a of asteroids) {
        if (dist(ship, a) < ship.radius + a.radius * 0.82) {
          killShip();
          break;
        }
      }
    }

    // Nivel completado (no si la nave acaba de gastar la última vida)
    if (asteroids.length === 0 && lives > 0) nextLevel();
  }

  function draw() {
    skin.background();
    skin.particles(particles);
    skin.rocks(asteroids);
    const pulse = 0.85 + Math.sin(performance.now() / 150) * 0.15;
    for (const p of powerUps) if (p.visible) skin.powerUp(p, pulse);
    skin.bullets(bullets);
    if (ship.visible) {
      const flame = ship.thrusting && Math.random() > 0.35 ? rand(6, 14) : 0;
      skin.ship(ship, flame);
    }

    skin.text(`SCORE  ${score}`, 14, 26);
    skin.text(`NIVEL ${level}`, W / 2, 26, { align: "center" });
    for (let i = 0; i < lives; i++) skin.life(W - 16 - i * 22, 18);
    if (ship.tripleShot > 0)
      skin.text(`3x  ${ship.tripleShot.toFixed(1)}s`, 14, 46, { accent: true });

    if (status === "gameover") {
      skin.text("GAME OVER", W / 2, H / 2 - 18, { size: 46, align: "center" });
      skin.text(`PUNTAJE: ${score}`, W / 2, H / 2 + 22, {
        size: 18,
        align: "center",
      });
    }
  }

  function onKeyDown(e: KeyboardEvent) {
    if (!GAME_KEYS.includes(e.code) || paused || status === "gameover") return;
    if (
      e.target instanceof HTMLElement &&
      e.target.closest("input, textarea, select, [contenteditable]")
    )
      return;
    e.preventDefault();
    if (!keys[e.code]) justPressed[e.code] = true;
    keys[e.code] = true;
  }
  function onKeyUp(e: KeyboardEvent) {
    keys[e.code] = false;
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
  initGame();
  emit();
  frame = requestAnimationFrame(loop);

  return {
    setSkin(id: SkinId) {
      skin = skins[id];
    },
    setPaused(value: boolean) {
      paused = value;
      clearKeys();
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
    destroy() {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clearKeys);
    },
  };
}
