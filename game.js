
const canvas = document.getElementById("road");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const coinsEl = document.getElementById("coins");
const overlay = document.getElementById("overlay");
const message = document.getElementById("message");
const startBtn = document.getElementById("start");

let W, H, roadLeft, roadWidth, laneWidth;
let player, traffic, pickups;
let score = 0, coins = 0, best = 0;
let running = false;
let lastTime = 0, spawnTimer = 0, coinTimer = 0;
let roadOffset = 0;
let speed = 300;
let animationId = 0;

try {
  best = Number(localStorage.getItem("streetBest")) || 0;
} catch (e) {}
bestEl.textContent = best;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  canvas.style.width = W + "px";
  canvas.style.height = H + "px";
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  roadWidth = Math.min(W * 0.82, 420);
  roadLeft = (W - roadWidth) / 2;
  laneWidth = roadWidth / 3;

  if (player) {
    player.y = H * 0.76;
    player.x = laneCenter(player.lane);
  }
  draw();
}

function laneCenter(lane) {
  return roadLeft + laneWidth * (lane + 0.5);
}

function newGame() {
  cancelAnimationFrame(animationId);
  score = 0;
  coins = 0;
  speed = 300;
  spawnTimer = 0;
  coinTimer = 0;
  roadOffset = 0;
  traffic = [];
  pickups = [];

  player = {
    lane: 1,
    x: laneCenter(1),
    y: H * 0.76,
    width: laneWidth * 0.48,
    height: laneWidth * 0.85
  };

  scoreEl.textContent = "0";
  coinsEl.textContent = "0";
  overlay.style.display = "none";
  running = true;
  lastTime = performance.now();
  animationId = requestAnimationFrame(loop);
}

function move(direction) {
  if (!running) return;
  player.lane = Math.max(0, Math.min(2, player.lane + direction));
  player.x = laneCenter(player.lane);
}

document.getElementById("left").addEventListener("pointerdown", e => {
  e.preventDefault();
  move(-1);
});

document.getElementById("right").addEventListener("pointerdown", e => {
  e.preventDefault();
  move(1);
});

document.addEventListener("keydown", e => {
  if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") move(-1);
  if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") move(1);
  if (e.key === " " && !running) newGame();
});

let touchStartX = 0;
canvas.addEventListener("touchstart", e => {
  touchStartX = e.changedTouches[0].clientX;
}, { passive: true });

canvas.addEventListener("touchend", e => {
  const dx = e.changedTouches[0].clientX - touchStartX;
  if (Math.abs(dx) > 30) move(dx > 0 ? 1 : -1);
}, { passive: true });

startBtn.addEventListener("click", newGame);

function spawnTraffic() {
  const lane = Math.floor(Math.random() * 3);
  const colors = ["#e53935", "#2879e8", "#f2a900", "#8e44ad"];
  traffic.push({
    lane,
    x: laneCenter(lane),
    y: -90,
    width: laneWidth * 0.48,
    height: laneWidth * 0.85,
    color: colors[Math.floor(Math.random() * colors.length)]
  });
}

function spawnCoin() {
  const lane = Math.floor(Math.random() * 3);
  pickups.push({
    lane,
    x: laneCenter(lane),
    y: -30,
    radius: Math.max(9, laneWidth * 0.12)
  });
}

function drawCar(x, y, width, height, color, isPlayer) {
  ctx.fillStyle = "#0008";
  ctx.fillRect(x - width / 2 + 3, y - height / 2 + 5, width, height);

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x - width / 2, y - height / 2, width, height, 9);
  ctx.fill();

  ctx.fillStyle = isPlayer ? "#a9e7ff" : "#d5e9ff";
  ctx.fillRect(x - width * 0.31, y - height * 0.25, width * 0.62, height * 0.24);

  ctx.fillStyle = "#222";
  ctx.fillRect(x - width * 0.34, y + height * 0.2, width * 0.68, height * 0.2);

  ctx.fillStyle = "#fff3a6";
  ctx.fillRect(x - width * 0.38, y - height * 0.46, width * 0.2, 5);
  ctx.fillRect(x + width * 0.18, y - height * 0.46, width * 0.2, 5);
}

function draw() {
  if (!ctx || !W || !H) return;

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#245b32";
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "#34383e";
  ctx.fillRect(roadLeft, 0, roadWidth, H);

  ctx.fillStyle = "#f3f3f3";
  ctx.fillRect(roadLeft, 0, 5, H);
  ctx.fillRect(roadLeft + roadWidth - 5, 0, 5, H);

  ctx.strokeStyle = "#ddd";
  ctx.lineWidth = 3;
  ctx.setLineDash([30, 25]);
  ctx.lineDashOffset = -roadOffset;

  for (let i = 1; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(roadLeft + laneWidth * i, 0);
    ctx.lineTo(roadLeft + laneWidth * i, H);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  if (pickups) {
    for (const coin of pickups) {
      ctx.fillStyle = "#ffd700";
      ctx.beginPath();
      ctx.arc(coin.x, coin.y, coin.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fff2a3";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = "#8a5b00";
      ctx.font = "bold 13px Arial";
      ctx.textAlign = "center";
      ctx.fillText("$", coin.x, coin.y + 5);
    }
  }

  if (traffic) {
    for (const car of traffic) {
      drawCar(car.x, car.y, car.width, car.height, car.color, false);
    }
  }

  if (player) {
    drawCar(player.x, player.y, player.width, player.height, "#00c8ff", true);
  }
}

function overlaps(a, b) {
  return Math.abs(a.x - b.x) < (a.width + b.width) * 0.38 &&
         Math.abs(a.y - b.y) < (a.height + b.height) * 0.38;
}

function endGame() {
  running = false;
  cancelAnimationFrame(animationId);

  if (Math.floor(score) > best) {
    best = Math.floor(score);
    bestEl.textContent = best;
    try {
      localStorage.setItem("streetBest", best);
    } catch (e) {}
  }

  message.textContent = "Race over! Score: " + Math.floor(score) +
    " | Coins: " + coins;
  startBtn.textContent = "RACE AGAIN";
  overlay.style.display = "flex";
  draw();
}

function loop(time) {
  if (!running) return;

  const dt = Math.min((time - lastTime) / 1000, 0.04);
  lastTime = time;

  score += dt * 10;
  speed = 300 + Math.min(score * 2, 300);
  roadOffset = (roadOffset + speed * dt) % 55;

  spawnTimer += dt;
  coinTimer += dt;

  if (spawnTimer > Math.max(0.48, 1.05 - score / 400)) {
    spawnTraffic();
    spawnTimer = 0;
  }

  if (coinTimer > 1.5) {
    spawnCoin();
    coinTimer = 0;
  }

  for (const car of traffic) car.y += speed * dt;
  for (const coin of pickups) coin.y += speed * dt;

  traffic = traffic.filter(car => car.y < H + 100);
  pickups = pickups.filter(coin => coin.y < H + 50);

  const playerBox = {
    x: player.x,
    y: player.y,
    width: player.width * 0.8,
    height: player.height * 0.8
  };

  for (const car of traffic) {
    if (overlaps(playerBox, car)) {
      endGame();
      return;
    }
  }

  pickups = pickups.filter(coin => {
    const hit = Math.abs(coin.x - player.x) < player.width * 0.6 &&
                Math.abs(coin.y - player.y) < player.height * 0.6;
    if (hit) {
      coins++;
      coinsEl.textContent = coins;
      score += 25;
    }
    return !hit;
  });

  scoreEl.textContent = Math.floor(score);
  draw();
  animationId = requestAnimationFrame(loop);
}

window.addEventListener("resize", resize);
resize();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
