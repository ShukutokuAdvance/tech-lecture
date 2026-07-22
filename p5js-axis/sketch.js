const ORIGIN_X = 50;
const ORIGIN_Y = 50;

function setup() {
    createCanvas(600, 400);
}

function draw() {
    background("#FFFFFF");

    // x軸（右向き矢印）
    drawAxisArrow(ORIGIN_X, ORIGIN_Y, width - 20, ORIGIN_Y);

    // y軸（下向き矢印）
    drawAxisArrow(ORIGIN_X, ORIGIN_Y, ORIGIN_X, height - 20);

    // 原点を (ORIGIN_X, ORIGIN_Y) とした座標（マイナスにはしない）
    const x = max(0, mouseX - ORIGIN_X);
    const y = max(0, mouseY - ORIGIN_Y);
    const px = ORIGIN_X + x;
    const py = ORIGIN_Y + y;

    // マウスから各軸へ点線の垂線
    stroke(150);
    strokeWeight(1);
    drawingContext.setLineDash([4, 4]);
    line(px, py, px, ORIGIN_Y); // x軸への垂線
    line(px, py, ORIGIN_X, py); // y軸への垂線
    drawingContext.setLineDash([]);

    // 軸上に座標の値を表示（x軸は軸の上）
    fill(0);
    noStroke();
    textSize(18);
    textAlign(CENTER, BOTTOM);
    text(x, px, ORIGIN_Y - 5);

    textAlign(RIGHT, CENTER);
    text(y, ORIGIN_X - 5, py);
}

// 始点から終点へ、先が矢の形の軸を描く
function drawAxisArrow(x1, y1, x2, y2) {
    stroke(0);
    strokeWeight(1);
    fill(0);
    line(x1, y1, x2, y2);

    const angle = atan2(y2 - y1, x2 - x1);
    const size = 10;
    push();
    translate(x2, y2);
    rotate(angle);
    triangle(0, 0, -size, -size / 2, -size, size / 2);
    pop();
}
