'use strict';

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const W = 800;
const H = 600;

// ── Input ─────────────────────────────────────────────────────────────────────
const keys = {};
const justPressed = {};

window.addEventListener('keydown', e => {
  justPressed[e.code] = !keys[e.code];
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'BracketLeft', 'BracketRight'].includes(e.code))
    e.preventDefault();
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

function pressed(code) {
  const val = justPressed[code];
  justPressed[code] = false;
  return val;
}

// ── Utils ─────────────────────────────────────────────────────────────────────
const wrap  = (v, max) => ((v % max) + max) % max;
const dist  = (a, b)   => Math.hypot(a.x - b.x, a.y - b.y);
const rand  = (min, max) => min + Math.random() * (max - min);
const randInt = (min, max) => Math.floor(rand(min, max + 1));

// ── Skins ─────────────────────────────────────────────────────────────────────
const SKIN_STORAGE_KEY = 'asteroids-ship-skin';
const SKINS = [
  {
    id: 'classic',
    name: 'CLASSIC',
    path: [[20, 0], [-12, -9], [-7, 0], [-12, 9]],
    flame: [-8, -4, -8, 4],
  },
  {
    id: 'arrow',
    name: 'ARROW',
    path: [[22, 0], [-14, -6], [-10, 0], [-14, 6]],
    flame: [-10, -3, -10, 3],
  },
  {
    id: 'delta',
    name: 'DELTA',
    path: [[16, 0], [-10, -12], [-6, 0], [-10, 12]],
    flame: [-6, -4, -6, 4],
  },
  {
    id: 'scout',
    name: 'SCOUT',
    path: [[18, 0], [2, -8], [-12, -5], [-8, 0], [-12, 5], [2, 8]],
    flame: [-8, -3.5, -8, 3.5],
  },
  {
    id: 'viper',
    name: 'VIPER',
    path: [[20, -4], [8, 0], [20, 4], [-4, 8], [-12, 5], [-8, 0], [-12, -5], [-4, -8]],
    flame: [-8, -3.5, -8, 3.5],
  },
];

let skinIndex = 0;
let skinHintTtl = 0;

function loadSkinIndex() {
  try {
    const id = localStorage.getItem(SKIN_STORAGE_KEY);
    const i = SKINS.findIndex(s => s.id === id);
    if (i >= 0) skinIndex = i;
  } catch (_) { /* ignore */ }
}

function saveSkinIndex() {
  try {
    localStorage.setItem(SKIN_STORAGE_KEY, SKINS[skinIndex].id);
  } catch (_) { /* ignore */ }
}

function currentSkin() {
  return SKINS[skinIndex];
}

function cycleSkin(dir) {
  skinIndex = (skinIndex + dir + SKINS.length) % SKINS.length;
  saveSkinIndex();
  skinHintTtl = 1.5;
}

function strokeSkinPath(skin, scale = 1) {
  const pts = skin.path;
  ctx.beginPath();
  ctx.moveTo(pts[0][0] * scale, pts[0][1] * scale);
  for (let i = 1; i < pts.length; i++)
    ctx.lineTo(pts[i][0] * scale, pts[i][1] * scale);
  ctx.closePath();
  ctx.stroke();
}

loadSkinIndex();

// ── Bullet ────────────────────────────────────────────────────────────────────
class Bullet {
  constructor(x, y, angle) {
    this.x = x;
    this.y = y;
    const SPEED = 520;
    this.vx = Math.cos(angle) * SPEED;
    this.vy = Math.sin(angle) * SPEED;
    this.ttl  = 1.1;
    this.radius = 2;
    this.dead = false;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ── Asteroid ──────────────────────────────────────────────────────────────────
const RADII  = [0, 16, 30, 50];   // por tamaño 1, 2, 3
const SPEEDS = [0, 85, 55, 32];   // velocidad base por tamaño
const POINTS = [0, 100, 50, 20];  // puntos por tamaño

class Asteroid {
  constructor(x, y, size = 3) {
    this.x    = x;
    this.y    = y;
    this.size = size;
    this.radius = RADII[size];
    this.dead = false;

    const angle = rand(0, Math.PI * 2);
    const speed = SPEEDS[size] + rand(-15, 15);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rotSpeed = rand(-1.2, 1.2);
    this.rot = rand(0, Math.PI * 2);

    const n = randInt(8, 13);
    this.verts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = this.radius * rand(0.6, 1.0);
      this.verts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }

  update(dt) {
    this.x   = wrap(this.x + this.vx * dt, W);
    this.y   = wrap(this.y + this.vy * dt, H);
    this.rot += this.rotSpeed * dt;
  }

  split() {
    if (this.size <= 1) return [];
    return [
      new Asteroid(this.x, this.y, this.size - 1),
      new Asteroid(this.x, this.y, this.size - 1),
    ];
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

// ── Estrella fugaz ────────────────────────────────────────────────────────────
class ShootingStar {
  constructor() {
    this.radius = 10;
    this.dead = false;
    this.life = rand(4, 6);
    this.ttl  = this.life;
    this.kind = 'star';

    const speed = rand(280, 400);
    const edge = randInt(0, 3);
    if (edge === 0) { this.x = 0; this.y = rand(0, H); }
    else if (edge === 1) { this.x = W; this.y = rand(0, H); }
    else if (edge === 2) { this.x = rand(0, W); this.y = 0; }
    else { this.x = rand(0, W); this.y = H; }

    const towardX = W / 2 + rand(-120, 120);
    const towardY = H / 2 + rand(-90, 90);
    const angle = Math.atan2(towardY - this.y, towardX - this.x);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rot = angle;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    const alpha = Math.min(1, this.ttl / 0.6);
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const glyphs = [
      { ch: 'ж', x:  10, y:  0, size: 18, a: 1.00 },
      { ch: '*', x:   2, y: -7, size: 11, a: 0.90 },
      { ch: '0', x:  -4, y:  5, size: 10, a: 0.85 },
      { ch: 'o', x: -12, y: -3, size:  9, a: 0.70 },
      { ch: '≈', x: -22, y:  2, size: 12, a: 0.55 },
      { ch: '·', x: -30, y: -5, size: 14, a: 0.40 },
      { ch: 'o', x: -36, y:  4, size:  7, a: 0.30 },
      { ch: '.', x: -42, y: -1, size: 16, a: 0.22 },
    ];

    for (const g of glyphs) {
      ctx.font = `${g.size}px monospace`;
      ctx.fillStyle = `rgba(255, 236, 150, ${(g.a * alpha).toFixed(2)})`;
      ctx.fillText(g.ch, g.x, g.y);
    }

    ctx.restore();
  }
}

// ── Ship ──────────────────────────────────────────────────────────────────────
class Ship {
  constructor() { this.reset(); }

  reset() {
    this.x      = W / 2;
    this.y      = H / 2;
    this.angle  = -Math.PI / 2;
    this.vx     = 0;
    this.vy     = 0;
    this.radius = 12;
    this.thrusting     = false;
    this.invincible    = 3;
    this.shootCooldown = 0;
    this.speedBoost    = 0;
    this.shieldTime    = 0;
    this.shieldCharges = 0;
    if (this.tripleShot == null) this.tripleShot = 0;
    this.dead          = false;
  }

  update(dt) {
    if (this.dead) return;
    if (this.invincible    > 0) this.invincible    -= dt;
    if (this.shootCooldown > 0) this.shootCooldown -= dt;
    if (this.speedBoost    > 0) this.speedBoost    -= dt;
    if (this.tripleShot    > 0) this.tripleShot    -= dt;
    if (this.shieldTime    > 0) {
      this.shieldTime -= dt;
      if (this.shieldTime <= 0) this.shieldCharges = 0;
    }

    const ROT    = 3.5;
    const THRUST = 260;
    const DRAG   = 0.987;
    const speedMul = this.speedBoost > 0 ? 2 : 1;

    if (keys['ArrowLeft'])  this.angle -= ROT * dt;
    if (keys['ArrowRight']) this.angle += ROT * dt;

    this.thrusting = !!keys['ArrowUp'];
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * THRUST * speedMul * dt;
      this.vy += Math.sin(this.angle) * THRUST * speedMul * dt;
    }

    this.vx *= DRAG;
    this.vy *= DRAG;
    this.x = wrap(this.x + this.vx * speedMul * dt, W);
    this.y = wrap(this.y + this.vy * speedMul * dt, H);
  }

  tryShoot() {
    if (this.shootCooldown > 0 || this.dead) return [];
    this.shootCooldown = 0.2;
    const offsets = this.tripleShot > 0 ? [21, 70, 119] : [21];
    return offsets.map(d => new Bullet(
      this.x + Math.cos(this.angle) * d,
      this.y + Math.sin(this.angle) * d,
      this.angle,
    ));
  }

  draw() {
    if (this.dead) return;
    if (this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0) return;

    const skin = currentSkin();

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.strokeStyle = this.speedBoost > 0 ? '#4cf'
      : this.tripleShot > 0 ? '#fc4' : '#fff';
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';

    strokeSkinPath(skin);

    if (this.thrusting && Math.random() > 0.35) {
      const [fy1, fy2] = [skin.flame[1], skin.flame[3]];
      const fx = skin.flame[0];
      ctx.beginPath();
      ctx.moveTo(fx, fy1);
      ctx.lineTo(fx - rand(6, 14), 0);
      ctx.lineTo(fx, fy2);
      ctx.strokeStyle = 'rgba(255, 130, 0, 0.85)';
      ctx.stroke();
    }

    ctx.restore();

    if (this.shieldCharges > 0) {
      const pulse = 0.55 + 0.35 * Math.sin(performance.now() / 180);
      ctx.save();
      ctx.strokeStyle = `rgba(80, 220, 255, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}

// ── Power-ups ─────────────────────────────────────────────────────────────────
class PowerUp {
  constructor(x, y, kind = 'speed') {
    this.x = x;
    this.y = y;
    this.kind = kind;
    this.radius = kind === 'triple' ? 16 : 11;
    this.dead = false;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(18, 40);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rot = 0;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.rot += 2.2 * dt;
  }

  draw() {
    const color = this.kind === 'triple' ? '#fc4'
      : this.kind === 'shield' ? '#8cf' : '#4cf';
    const letter = this.kind === 'triple' ? 'T'
      : this.kind === 'shield' ? 'H' : 'S';
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (this.kind === 'shield') {
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
    } else {
      const s = this.kind === 'triple' ? 14 : 10;
      ctx.moveTo(0, -s);
      ctx.lineTo(s, 0);
      ctx.lineTo(0, s);
      ctx.lineTo(-s, 0);
      ctx.closePath();
    }
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = color;
    ctx.font = this.kind === 'triple' ? '13px monospace' : '10px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter, this.x, this.y);
    ctx.textBaseline = 'alphabetic';
  }
}

function maybeDropPowerUp(x, y) {
  if (Math.random() >= 0.18) return;
  const kinds = ['speed', 'triple', 'shield'].filter(k => !powerups.some(p => p.kind === k));
  if (kinds.length === 0) return;
  powerups.push(new PowerUp(x, y, kinds[randInt(0, kinds.length - 1)]));
}

// ── Partículas (explosión) ────────────────────────────────────────────────────
class Particle {
  constructor(x, y) {
    this.x  = x;
    this.y  = y;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(30, 130);
    this.vx   = Math.cos(angle) * speed;
    this.vy   = Math.sin(angle) * speed;
    this.life = rand(0.4, 1.1);
    this.ttl  = this.life;
    this.dead = false;
  }

  update(dt) {
    this.x  += this.vx * dt;
    this.y  += this.vy * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    const alpha = this.ttl / this.life;
    ctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 0.05, this.y - this.vy * 0.05);
    ctx.stroke();
  }
}

// ── Estado del juego ──────────────────────────────────────────────────────────
let ship, bullets, asteroids, particles, powerups, stars;
let score, lives, level;
let state;
let deadTimer;
let starTimer;

function spawnAsteroids(count) {
  const SAFE_DIST = 130;
  for (let i = 0; i < count; i++) {
    let x, y;
    do {
      x = rand(0, W);
      y = rand(0, H);
    } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
    asteroids.push(new Asteroid(x, y, 3));
  }
}

function initGame() {
  ship      = new Ship();
  bullets   = [];
  asteroids = [];
  particles = [];
  powerups  = [];
  stars     = [];
  score  = 0;
  lives  = 3;
  level  = 1;
  state  = 'playing';
  starTimer = rand(8, 14);
  spawnAsteroids(4);
}

function nextLevel() {
  level++;
  bullets   = [];
  particles = [];
  powerups  = [];
  stars     = [];
  ship.reset();
  starTimer = rand(8, 14);
  spawnAsteroids(3 + level);
}

function explode(x, y, count = 8) {
  for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
}

function killShip() {
  explode(ship.x, ship.y, 14);
  ship.dead = true;
  lives--;
  if (lives <= 0) {
    state = 'gameover';
  } else {
    state     = 'dead';
    deadTimer = 2;
  }
}

function applyPowerUp(p) {
  if (p.kind === 'triple') ship.tripleShot = 5;
  else if (p.kind === 'shield') {
    ship.shieldTime = 8;
    ship.shieldCharges = 3;
  } else {
    ship.speedBoost = 5;
  }
}

// ── Update ────────────────────────────────────────────────────────────────────
function update(dt) {
  if (pressed('BracketLeft'))  cycleSkin(-1);
  if (pressed('BracketRight')) cycleSkin(1);
  if (skinHintTtl > 0) skinHintTtl -= dt;

  if (state === 'gameover') {
    if (pressed('Space')) initGame();
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    return;
  }

  if (state === 'dead') {
    deadTimer -= dt;
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    asteroids.forEach(a => a.update(dt));
    powerups.forEach(p => p.update(dt));
    stars.forEach(s => s.update(dt));
    stars = stars.filter(s => !s.dead);
    if (deadTimer <= 0) { state = 'playing'; ship.reset(); }
    return;
  }

  if (keys['Space']) {
    bullets.push(...ship.tryShoot());
  }

  ship.update(dt);
  bullets.forEach(b => b.update(dt));
  asteroids.forEach(a => a.update(dt));
  particles.forEach(p => p.update(dt));
  powerups.forEach(p => p.update(dt));
  stars.forEach(s => s.update(dt));

  starTimer -= dt;
  if (starTimer <= 0 && stars.length === 0) {
    stars.push(new ShootingStar());
    starTimer = rand(12, 20);
  }

  bullets   = bullets.filter(b => !b.dead);
  particles = particles.filter(p => !p.dead);
  stars     = stars.filter(s => !s.dead);

  const newAsteroids = [];
  for (const b of bullets) {
    for (const a of asteroids) {
      if (!a.dead && !b.dead && dist(b, a) < a.radius) {
        b.dead = true;
        a.dead = true;
        score += POINTS[a.size];
        explode(a.x, a.y, a.size * 5);
        newAsteroids.push(...a.split());
        maybeDropPowerUp(a.x, a.y);
      }
    }
  }
  asteroids = asteroids.filter(a => !a.dead).concat(newAsteroids);
  bullets   = bullets.filter(b => !b.dead);

  for (const b of bullets) {
    for (const s of stars) {
      if (!s.dead && !b.dead && dist(b, s) < s.radius) {
        b.dead = true;
        s.dead = true;
        score += 200;
        explode(s.x, s.y, 10);
      }
    }
  }
  stars   = stars.filter(s => !s.dead);
  bullets = bullets.filter(b => !b.dead);

  for (const p of powerups) {
    if (!p.dead && dist(ship, p) < ship.radius + p.radius) {
      p.dead = true;
      applyPowerUp(p);
    }
  }
  powerups = powerups.filter(p => !p.dead);

  if (ship.invincible <= 0) {
    const newFromShield = [];
    for (const a of asteroids) {
      if (a.dead) continue;
      if (dist(ship, a) < ship.radius + a.radius * 0.82) {
        if (ship.shieldCharges > 0) {
          a.dead = true;
          ship.shieldCharges--;
          if (ship.shieldCharges <= 0) ship.shieldTime = 0;
          score += POINTS[a.size];
          explode(a.x, a.y, a.size * 5);
          newFromShield.push(...a.split());
        } else {
          killShip();
          break;
        }
      }
    }
    asteroids = asteroids.filter(a => !a.dead).concat(newFromShield);
    if (!ship.dead) {
      for (const s of stars) {
        if (dist(ship, s) < ship.radius + s.radius) {
          if (ship.shieldCharges > 0) {
            s.dead = true;
            ship.shieldCharges--;
            if (ship.shieldCharges <= 0) ship.shieldTime = 0;
            score += 200;
            explode(s.x, s.y, 10);
          } else {
            killShip();
            break;
          }
        }
      }
      stars = stars.filter(s => !s.dead);
    }
  }

  if (asteroids.length === 0) nextLevel();
}

// ── Draw ──────────────────────────────────────────────────────────────────────
function drawLifeIcon(x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth   = 1.2;
  ctx.lineJoin    = 'round';
  strokeSkinPath(currentSkin(), 0.45);
  ctx.restore();
}

function drawHUD() {
  ctx.fillStyle = '#fff';
  ctx.font = '15px monospace';

  ctx.textAlign = 'left';
  ctx.fillText(`SCORE  ${score}`, 14, 26);

  ctx.textAlign = 'center';
  ctx.fillText(`NIVEL ${level}`, W / 2, 26);

  for (let i = 0; i < lives; i++)
    drawLifeIcon(W - 16 - i * 22, 18);

  let hudY = 46;
  if (ship && ship.speedBoost > 0) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#4cf';
    ctx.fillText(`SPEED  ${ship.speedBoost.toFixed(1)}s`, 14, hudY);
    hudY += 20;
  }
  if (ship && ship.tripleShot > 0) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fc4';
    ctx.fillText(`TRIPLE  ${ship.tripleShot.toFixed(1)}s`, 14, hudY);
    hudY += 20;
  }
  if (ship && ship.shieldCharges > 0) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8cf';
    ctx.fillText(`SHIELD  ${ship.shieldCharges}  ${Math.max(0, ship.shieldTime).toFixed(1)}s`, 14, hudY);
  }

  if (skinHintTtl > 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = `rgba(255,255,255,${Math.min(1, skinHintTtl).toFixed(2)})`;
    ctx.font = '14px monospace';
    ctx.fillText(`SKIN  ${currentSkin().name}   [  ]`, W / 2, H - 22);
  }
}

function drawOverlay(title, sub) {
  ctx.textAlign   = 'center';
  ctx.fillStyle   = '#fff';
  ctx.font        = 'bold 46px monospace';
  ctx.fillText(title, W / 2, H / 2 - 18);
  ctx.font        = '18px monospace';
  ctx.fillStyle   = 'rgba(255,255,255,0.65)';
  ctx.fillText(sub, W / 2, H / 2 + 22);
}

function draw() {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  particles.forEach(p => p.draw());
  asteroids.forEach(a => a.draw());
  stars.forEach(s => s.draw());
  powerups.forEach(p => p.draw());
  bullets.forEach(b => b.draw());
  ship.draw();

  drawHUD();

  if (state === 'gameover')
    drawOverlay('GAME OVER', `PUNTAJE: ${score}   —   ESPACIO PARA REINICIAR`);
}

// ── Loop principal ────────────────────────────────────────────────────────────
let lastTime = null;

function loop(ts) {
  const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05);
  lastTime = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

initGame();
requestAnimationFrame(loop);
