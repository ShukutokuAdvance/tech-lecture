const R1 = 70;
const R2 = 50;

let c1 = { x: 200, y: 210 };
let c2 = { x: 400, y: 190 };

let dragging = null; // "c1" | "c2" | null
let dragOffsetX = 0;
let dragOffsetY = 0;

// 半径線分を中心線から平行にずらす（重ならない程度）
const RADIUS_OFFSET = 6;

function setup() {
  createCanvas(600, 400);
}

function draw() {
  background("#FFFFFF");

  const d = dist(c1.x, c1.y, c2.x, c2.y);
  const sumR = R1 + R2;
  const hit = d <= sumR;

  // 円（ヒット時は薄い緑で塗りつぶし）
  stroke(40);
  strokeWeight(2);
  fill(hit ? color(120, 200, 140, 90) : color(255));
  circle(c1.x, c1.y, R1 * 2);
  circle(c2.x, c2.y, R2 * 2);

  // 中心点
  noStroke();
  fill(40);
  circle(c1.x, c1.y, 6);
  circle(c2.x, c2.y, 6);

  if (d > 0.5) {
    const angle = atan2(c2.y - c1.y, c2.x - c1.x);
    const ux = cos(angle);
    const uy = sin(angle);
    // 中心線に直交する方向（画面下寄りにずらす）
    let px = -sin(angle);
    let py = cos(angle);
    if (py < 0) {
      px = -px;
      py = -py;
    }
    const ox = px * RADIUS_OFFSET;
    const oy = py * RADIUS_OFFSET;

    // 中心間距離 d（赤）: 中心を結ぶ線
    stroke(220, 50, 50);
    strokeWeight(2.5);
    line(c1.x, c1.y, c2.x, c2.y);
    drawLabelAlong(c1.x, c1.y, c2.x, c2.y, "d", color(220, 50, 50), 1);

    // 半径 r1（青）: 中心線と平行に、わずかにずらして描く
    const r1x1 = c1.x + ox;
    const r1y1 = c1.y + oy;
    const r1x2 = c1.x + ux * R1 + ox;
    const r1y2 = c1.y + uy * R1 + oy;
    stroke(40, 100, 220);
    strokeWeight(3);
    line(r1x1, r1y1, r1x2, r1y2);
    drawLabelAlong(r1x1, r1y1, r1x2, r1y2, "r1", color(40, 100, 220), -1);

    // 半径 r2（緑）: 中心線と平行に、わずかにずらして描く
    const r2x1 = c2.x + ox;
    const r2y1 = c2.y + oy;
    const r2x2 = c2.x - ux * R2 + ox;
    const r2y2 = c2.y - uy * R2 + oy;
    stroke(40, 160, 80);
    strokeWeight(3);
    line(r2x1, r2y1, r2x2, r2y2);
    drawLabelAlong(r2x1, r2y1, r2x2, r2y2, "r2", color(40, 160, 80), -1);
  }

  drawInfo(d, sumR);
}

// side: 1 = 線の上側寄り, -1 = 下側寄り
function drawLabelAlong(x1, y1, x2, y2, label, col, side) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const angle = atan2(y2 - y1, x2 - x1);
  const offset = 14;
  let nx = -sin(angle) * offset;
  let ny = cos(angle) * offset;
  // 画面上方向を「上側」とする
  if (ny > 0) {
    nx = -nx;
    ny = -ny;
  }
  nx *= side;
  ny *= side;

  noStroke();
  fill(col);
  textSize(16);
  textStyle(BOLD);
  textAlign(CENTER, CENTER);
  text(label, mx + nx, my + ny);
  textStyle(NORMAL);
}

function drawInfo(d, sumR) {
  const pad = 14;
  const boxW = 200;
  const boxH = 108;
  const x = width - boxW - 16;
  const y = 16;

  noStroke();
  fill(255, 240);
  stroke(220);
  strokeWeight(1);
  rect(x, y, boxW, boxH, 6);

  noStroke();
  textSize(14);
  textAlign(LEFT, TOP);
  textStyle(NORMAL);

  const cmp = d <= sumR ? "≤" : ">";
  const lines = [
    { text: `r1 = ${R1}`, color: color(40, 100, 220) },
    { text: `r2 = ${R2}`, color: color(40, 160, 80) },
    { text: `r1 + r2 = ${sumR}`, color: color(40) },
    { text: `d  = ${nf(d, 1, 1)}  ${cmp}  r1+r2`, color: color(220, 50, 50) },
  ];

  let ty = y + pad;
  for (const line of lines) {
    fill(line.color);
    text(line.text, x + pad, ty);
    ty += 22;
  }
}

function pickCircle(mx, my) {
  const d1 = dist(mx, my, c1.x, c1.y);
  const d2 = dist(mx, my, c2.x, c2.y);
  const in1 = d1 <= R1;
  const in2 = d2 <= R2;
  if (in1 && in2) return d1 <= d2 ? "c1" : "c2";
  if (in1) return "c1";
  if (in2) return "c2";
  return null;
}

function mousePressed() {
  const which = pickCircle(mouseX, mouseY);
  if (!which) return;
  dragging = which;
  const c = which === "c1" ? c1 : c2;
  dragOffsetX = c.x - mouseX;
  dragOffsetY = c.y - mouseY;
}

function mouseDragged() {
  if (!dragging) return;
  const c = dragging === "c1" ? c1 : c2;
  c.x = mouseX + dragOffsetX;
  c.y = mouseY + dragOffsetY;
}

function mouseReleased() {
  dragging = null;
}

function mouseMoved() {
  cursor(pickCircle(mouseX, mouseY) ? MOVE : ARROW);
}
