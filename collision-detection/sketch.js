let paddleX = 70;
let paddleY = 280;
let paddleWidth = 280;
let ballRadius = 64;

let ballX = 200;
let ballY = 230;

const INIT_PADDLE_X = 70;
const INIT_PADDLE_Y = 280;
const INIT_PADDLE_WIDTH = 280;
const INIT_BALL_RADIUS = 64;
const INIT_BALL_X = 200;
const INIT_BALL_Y = 230;
const PADDLE_H = 34; // パドル本体の高さ（world）

const EDITABLE_VARS = ["paddleX", "paddleY", "paddleWidth", "ballRadius", "ballX", "ballY"];

let dragging = false; // ボールをドラッグ中
let paddleDragging = false; // パドルをドラッグ中
let panning = false; // 全体をドラッグ中
let dragOffsetX = 0;
let dragOffsetY = 0;
let padOffsetX = 0;
let padOffsetY = 0;
let lastPanX = 0; // パン用に前回のマウス位置を保持
let lastPanY = 0;

let selectedIds = [];
let hoveredId = null;

// 全体移動オフセット（画面ピクセル）
let viewX = 0;
let viewY = 0;

// world 原点(0,0) を初期状態で置く画面座標
const BASE_AXIS_X = 260;
const BASE_X_AXIS_Y = 120;
const GAP = 100; // x軸と当たり判定ゾーン上辺の world 距離

const HIT_RADIUS = 18;
const AXIS_COLOR = 150; // 軸の色（控えめなグレー）
const LABEL_COLOR = 60;
const GRID_STEP = 50;
// 基準サイズ（旧 1.5× 相当を 1.0× とする）
const FONT = {
  axisName: 27,
  axisVal: 21,
  dim: 22.5,
};

const FONT_SCALE_MIN = 0.5;
const FONT_SCALE_MAX = 1.8;
const FONT_SCALE_STEP = 0.1;

// 描画パネルの文字サイズ倍率（詳細パネルで変更）
let fontScale = 1;

function fs(base) {
  return base * fontScale;
}

function setFontScale(value) {
  const stepped = Math.round(value / FONT_SCALE_STEP) * FONT_SCALE_STEP;
  fontScale = Math.min(FONT_SCALE_MAX, Math.max(FONT_SCALE_MIN, stepped));
  fontScale = Math.round(fontScale * 10) / 10;

  const slider = document.getElementById("font-slider");
  const label = document.getElementById("font-value");
  const minus = document.getElementById("font-minus");
  const plus = document.getElementById("font-plus");
  if (slider) slider.value = String(fontScale);
  if (label) label.textContent = `${fontScale.toFixed(1)}×`;
  if (minus) minus.disabled = fontScale <= FONT_SCALE_MIN;
  if (plus) plus.disabled = fontScale >= FONT_SCALE_MAX;
  redraw();
}

// 座標系の基準は初期値で固定（パドル・ボール半径を変えても軸はズレない）
function xAxisWorldY() {
  return INIT_PADDLE_Y - INIT_BALL_RADIUS - GAP;
}

function setup() {
  const holder = document.getElementById("canvas-container");
  const c = createCanvas(holder.offsetWidth, holder.offsetHeight);
  c.parent("canvas-container");
  document.getElementById("clear-btn").addEventListener("click", clearSelection);
  document.getElementById("reset-btn").addEventListener("click", resetView);

  const slider = document.getElementById("font-slider");
  if (slider) {
    slider.addEventListener("input", () => setFontScale(parseFloat(slider.value)));
  }
  document.getElementById("font-minus")?.addEventListener("click", () => {
    setFontScale(fontScale - FONT_SCALE_STEP);
  });
  document.getElementById("font-plus")?.addEventListener("click", () => {
    setFontScale(fontScale + FONT_SCALE_STEP);
  });
  setFontScale(1);

  for (const name of EDITABLE_VARS) {
    const input = document.getElementById(`in-${name}`);
    if (!input) continue;
    input.addEventListener("input", () => {
      const v = parseFloat(input.value);
      if (Number.isFinite(v)) {
        setVar(name, v);
        redraw();
      }
    });
  }

  syncInputs(true);
  syncTable();
  noLoop();
}

function windowResized() {
  const holder = document.getElementById("canvas-container");
  resizeCanvas(holder.offsetWidth, holder.offsetHeight);
  redraw();
}

function clearSelection() {
  selectedIds = [];
  redraw();
}

function resetView() {
  viewX = 0;
  viewY = 0;
  ballX = INIT_BALL_X;
  ballY = INIT_BALL_Y;
  paddleX = INIT_PADDLE_X;
  paddleY = INIT_PADDLE_Y;
  paddleWidth = INIT_PADDLE_WIDTH;
  ballRadius = INIT_BALL_RADIUS;
  syncInputs(true);
  redraw();
}

function getVar(name) {
  switch (name) {
    case "paddleX": return paddleX;
    case "paddleY": return paddleY;
    case "paddleWidth": return paddleWidth;
    case "ballRadius": return ballRadius;
    case "ballX": return ballX;
    case "ballY": return ballY;
  }
}

function setVar(name, v) {
  switch (name) {
    case "paddleX": paddleX = v; break;
    case "paddleY": paddleY = v; break;
    case "paddleWidth": paddleWidth = Math.max(1, v); break;
    case "ballRadius": ballRadius = Math.max(1, v); break;
    case "ballX": ballX = v; break;
    case "ballY": ballY = v; break;
  }
}

function draw() {
  background(250);
  drawGrid();

  drawCollisionZone();
  drawPaddle();
  drawBall();
  drawDimensionGuides();

  const points = getPoints();
  drawPoints(points);

  const selected = points.filter((p) => selectedIds.includes(p.id));
  if (selected.length > 0) drawProjections(selected);

  drawAxes();
  syncTable();
}

function getPoints() {
  return [
    { id: "zoneTL", x: paddleX, y: paddleY - ballRadius, xExpr: "paddleX", yExpr: "paddleY − ballRadius" },
    { id: "zoneTR", x: paddleX + paddleWidth, y: paddleY - ballRadius, xExpr: "paddleX + paddleWidth", yExpr: "paddleY − ballRadius" },
    { id: "zoneBL", x: paddleX, y: paddleY, xExpr: "paddleX", yExpr: "paddleY" },
    { id: "zoneBR", x: paddleX + paddleWidth, y: paddleY, xExpr: "paddleX + paddleWidth", yExpr: "paddleY" },
    { id: "ballCenter", x: ballX, y: ballY, xExpr: "ballX", yExpr: "ballY" },
    { id: "ballTop", x: ballX, y: ballY - ballRadius, xExpr: "ballX", yExpr: "ballY − ballRadius" },
    { id: "ballBottom", x: ballX, y: ballY + ballRadius, xExpr: "ballX", yExpr: "ballY + ballRadius" },
    { id: "ballLeft", x: ballX - ballRadius, y: ballY, xExpr: "ballX − ballRadius", yExpr: "ballY" },
    { id: "ballRight", x: ballX + ballRadius, y: ballY, xExpr: "ballX + ballRadius", yExpr: "ballY" },
  ];
}

function isHit() {
  return (
    ballX >= paddleX &&
    ballX <= paddleX + paddleWidth &&
    ballY >= paddleY - ballRadius &&
    ballY <= paddleY
  );
}

function axisScreenX() {
  return BASE_AXIS_X + viewX;
}

function axisScreenY() {
  return BASE_X_AXIS_Y + viewY;
}

function sx(x) {
  return axisScreenX() + x;
}

function sy(y) {
  return axisScreenY() + (y - xAxisWorldY());
}

function toWorld(mx, my) {
  return {
    x: mx - axisScreenX(),
    y: my - axisScreenY() + xAxisWorldY(),
  };
}

function axisExtents() {
  const ox = axisScreenX();
  const oy = axisScreenY();
  return {
    xMax: width - 40 - ox,
    yMax: xAxisWorldY() + (height - 40 - oy),
  };
}

function drawGrid() {
  const ox = axisScreenX();
  const oy = axisScreenY();
  stroke(30, 16);
  strokeWeight(1);

  let x0 = ox - Math.floor(ox / GRID_STEP) * GRID_STEP;
  for (let x = x0; x <= width; x += GRID_STEP) line(x, 0, x, height);

  let y0 = oy - Math.floor(oy / GRID_STEP) * GRID_STEP;
  for (let y = y0; y <= height; y += GRID_STEP) line(0, y, width, y);
}

function drawArrowHead(x, y, angle) {
  const s = 11;
  push();
  fill(AXIS_COLOR);
  noStroke();
  translate(x, y);
  rotate(angle);
  triangle(0, 0, -s, -s * 0.45, -s, s * 0.45);
  pop();
}

function drawAxes() {
  const { xMax, yMax } = axisExtents();
  const ox = axisScreenX();
  const oy = axisScreenY();
  const xTip = sx(xMax);
  const yTip = sy(yMax);

  stroke(AXIS_COLOR);
  strokeWeight(3);

  line(ox, oy, xTip, oy);
  drawArrowHead(xTip, oy, 0);

  line(ox, oy, ox, yTip);
  drawArrowHead(ox, yTip, HALF_PI);

  fill(AXIS_COLOR);
  noStroke();
  circle(ox, oy, 7);

  fill(LABEL_COLOR);
  textStyle(BOLD);
  textSize(fs(FONT.axisName));
  textAlign(LEFT, CENTER);
  text("x", xTip + 12, oy);
  textAlign(CENTER, TOP);
  text("y", ox, yTip + 12);
  textStyle(NORMAL);
}

function drawCollisionZone() {
  const hit = isHit();
  noStroke();
  fill(hit ? color(120, 200, 140, 200) : color(168, 212, 240, 200));
  rect(sx(paddleX), sy(paddleY - ballRadius), paddleWidth, ballRadius);
}

function drawPaddle() {
  fill(255);
  stroke(40);
  strokeWeight(2);
  rect(sx(paddleX), sy(paddleY), paddleWidth, 34, 2);
}

function drawBall() {
  fill(255);
  stroke(40);
  strokeWeight(2);
  circle(sx(ballX), sy(ballY), ballRadius * 2);
}

function drawDimensionGuides() {
  stroke(150);
  strokeWeight(1.5);
  fill(90);

  const pwY = sy(paddleY) + 50;
  drawDoubleArrow(sx(paddleX), pwY, sx(paddleX + paddleWidth), pwY);
  noStroke();
  textSize(fs(FONT.dim));
  textAlign(CENTER, TOP);
  text("paddleWidth", sx(paddleX + paddleWidth / 2), pwY + 8);

  stroke(150);
  const brX = sx(paddleX + paddleWidth) + 34;
  drawDoubleArrow(brX, sy(paddleY - ballRadius), brX, sy(paddleY));
  noStroke();
  push();
  translate(brX + 16, sy(paddleY - ballRadius / 2));
  rotate(HALF_PI);
  textAlign(CENTER, CENTER);
  text("ballRadius", 0, 0);
  pop();
}

function drawDoubleArrow(x1, y1, x2, y2) {
  line(x1, y1, x2, y2);
  const a = atan2(y2 - y1, x2 - x1);
  const s = 7;
  line(x1, y1, x1 + cos(a + 0.4) * s, y1 + sin(a + 0.4) * s);
  line(x1, y1, x1 + cos(a - 0.4) * s, y1 + sin(a - 0.4) * s);
  line(x2, y2, x2 - cos(a + 0.4) * s, y2 - sin(a + 0.4) * s);
  line(x2, y2, x2 - cos(a - 0.4) * s, y2 - sin(a - 0.4) * s);
}

function drawPoints(points) {
  for (const pt of points) {
    const isSelected = selectedIds.includes(pt.id);
    const isHovered = pt.id === hoveredId;
    if (!isSelected && !isHovered) continue;

    const px = sx(pt.x);
    const py = sy(pt.y);

    if (isSelected) {
      noFill();
      stroke(40, 70);
      strokeWeight(1.5);
      circle(px, py, 24);

      fill(40);
      stroke(255);
      strokeWeight(2);
      circle(px, py, 16);
    } else {
      fill(255);
      stroke(60);
      strokeWeight(2);
      circle(px, py, 15);
    }
  }
}

function dedupeLabels(selected, axis) {
  const map = new Map();
  for (const pt of selected) {
    const label =
      axis === "x"
        ? `${pt.xExpr} = ${nf(pt.x, 0, 0)}`
        : `${pt.yExpr} = ${nf(pt.y, 0, 0)}`;
    if (!map.has(label)) {
      map.set(label, { label, px: sx(pt.x), py: sy(pt.y) });
    }
  }
  return [...map.values()];
}

function drawProjections(selected) {
  const ox = axisScreenX();
  const oy = axisScreenY();

  stroke(70, 130, 210, 220);
  strokeWeight(1.6);
  drawingContext.setLineDash([6, 4]);
  for (const pt of selected) {
    const px = sx(pt.x);
    const py = sy(pt.y);
    line(px, py, ox, py);
    line(px, py, px, oy);
  }
  drawingContext.setLineDash([]);

  textSize(fs(FONT.axisVal));
  const yItems = dedupeLabels(selected, "y").sort((a, b) => a.py - b.py);
  const lineH = 19;
  let last = -Infinity;
  for (const it of yItems) {
    it.ly = Math.max(it.py, last + lineH);
    last = it.ly;
  }
  fill(LABEL_COLOR);
  noStroke();
  textAlign(RIGHT, CENTER);
  for (const it of yItems) {
    text(it.label, ox - 16, it.ly);
    if (abs(it.ly - it.py) > 1) {
      stroke(70, 130, 210, 160);
      strokeWeight(1);
      line(ox - 12, it.ly, ox - 4, it.py);
      noStroke();
    }
  }

  const xItems = dedupeLabels(selected, "x").sort((a, b) => a.px - b.px);
  const placed = [];
  for (const it of xItems) {
    const w = textWidth(it.label);
    let row = 0;
    while (
      placed.some((p) => p.row === row && abs(it.px - p.px) < (w + p.w) / 2 + 12)
    ) {
      row++;
    }
    it.row = row;
    placed.push({ px: it.px, w, row });
  }
  fill(LABEL_COLOR);
  textAlign(CENTER, BOTTOM);
  for (const it of xItems) {
    text(it.label, it.px, oy - 10 - it.row * 20);
  }
}

// 入力欄へ現在値を反映（編集中の欄は上書きしない）
function syncInputs(force) {
  for (const name of EDITABLE_VARS) {
    const input = document.getElementById(`in-${name}`);
    if (!input) continue;
    if (!force && document.activeElement === input) continue;
    input.value = Math.round(getVar(name));
  }
}

function syncTable() {
  syncInputs(false);

  const el = document.getElementById("status-value");
  if (el) {
    const hit = isHit();
    el.textContent = hit ? "ヒット" : "ミス";
    el.className = "status-value " + (hit ? "hit" : "miss");
  }
}

function findPointAt(worldX, worldY) {
  for (const pt of getPoints()) {
    if (dist(worldX, worldY, pt.x, pt.y) < HIT_RADIUS) return pt;
  }
  return null;
}

// パドル本体＋当たり判定ゾーンの領域
function onPaddle(worldX, worldY) {
  return (
    worldX >= paddleX &&
    worldX <= paddleX + paddleWidth &&
    worldY >= paddleY - ballRadius &&
    worldY <= paddleY + PADDLE_H
  );
}

function toggleSelection(id) {
  const idx = selectedIds.indexOf(id);
  if (idx >= 0) selectedIds.splice(idx, 1);
  else selectedIds.push(id);
}

function insideCanvas(mx, my) {
  return mx >= 0 && mx <= width && my >= 0 && my <= height;
}

function mousePressed() {
  if (!insideCanvas(mouseX, mouseY)) return;
  const world = toWorld(mouseX, mouseY);

  const pt = findPointAt(world.x, world.y);
  if (pt) {
    toggleSelection(pt.id);
    redraw();
    return;
  }

  if (dist(world.x, world.y, ballX, ballY) < ballRadius + 6) {
    dragging = true;
    dragOffsetX = ballX - world.x;
    dragOffsetY = ballY - world.y;
    return;
  }

  if (onPaddle(world.x, world.y)) {
    paddleDragging = true;
    padOffsetX = paddleX - world.x;
    padOffsetY = paddleY - world.y;
    return;
  }

  panning = true;
  lastPanX = mouseX;
  lastPanY = mouseY;
}

function mouseDragged() {
  if (dragging) {
    const world = toWorld(mouseX, mouseY);
    ballX = world.x + dragOffsetX;
    ballY = world.y + dragOffsetY;
    redraw();
  } else if (paddleDragging) {
    const world = toWorld(mouseX, mouseY);
    paddleX = world.x + padOffsetX;
    paddleY = world.y + padOffsetY;
    redraw();
  } else if (panning) {
    viewX += mouseX - lastPanX;
    viewY += mouseY - lastPanY;
    lastPanX = mouseX;
    lastPanY = mouseY;
    redraw();
  }
}

function mouseReleased() {
  dragging = false;
  paddleDragging = false;
  panning = false;
  redraw();
}

function touchStarted() {
  if (touches.length === 1) {
    mouseX = touches[0].x;
    mouseY = touches[0].y;
    mousePressed();
    return false;
  }
}

function touchMoved() {
  if (touches.length === 1 && (dragging || paddleDragging || panning)) {
    mouseX = touches[0].x;
    mouseY = touches[0].y;
    mouseDragged();
    return false;
  }
}

function touchEnded() {
  mouseReleased();
  return false;
}

function mouseMoved() {
  if (!insideCanvas(mouseX, mouseY)) return;
  const world = toWorld(mouseX, mouseY);
  const pt = findPointAt(world.x, world.y);
  const found = pt ? pt.id : null;

  const onBall = !found && dist(world.x, world.y, ballX, ballY) < ballRadius + 6;
  const overPaddle = !found && !onBall && onPaddle(world.x, world.y);
  cursor(found ? HAND : onBall || overPaddle ? MOVE : ARROW);

  if (found !== hoveredId) {
    hoveredId = found;
    redraw();
  }
}
