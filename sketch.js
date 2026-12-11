let treeCanvas;
let apples = [];
let branchTips = [];
let fruitHitAreas = [];
let fallingLeaves = [];
let shakeStartedAt = -1000;
const TREE_DESIGN_WIDTH = 600;
const TREE_DESIGN_HEIGHT = 500;

function setup() {
  const holder = document.getElementById('tree-canvas-holder');
  pixelDensity(1);
  treeCanvas = createCanvas(holder.clientWidth, holder.clientHeight);
  treeCanvas.parent(holder);
}

function draw() {
  background('#d9eff4');
  branchTips = [];
  fruitHitAreas = [];

  const shakeAge = millis() - shakeStartedAt;
  const shakePower = shakeAge < 700 ? 1 - shakeAge / 700 : 0;
  const breeze = sin(millis() / 1600) * 2;
  const shakeOffset = (sin(shakeAge / 35) * 7 * shakePower) + breeze;
  const treeScale = Math.min(width / TREE_DESIGN_WIDTH, height / TREE_DESIGN_HEIGHT);
  const treeOffsetX = (width - TREE_DESIGN_WIDTH * treeScale) / 2;
  const treeOffsetY = (height - TREE_DESIGN_HEIGHT * treeScale) / 2;
  drawGarden();
  push();
  translate(treeOffsetX + shakeOffset, treeOffsetY);
  scale(treeScale);

  strokeCap(ROUND);
  drawTree(TREE_DESIGN_WIDTH, TREE_DESIGN_HEIGHT);

  apples.forEach((apple, index) => {
    if (branchTips.length === 0) return;
    const tip = branchTips[(index * 5 + 2) % branchTips.length];
    const fruitX = constrain(tip.x + sin(index * 2.4) * 8, 24, TREE_DESIGN_WIDTH - 24);
    const fruitY = constrain(tip.y + 4, 24, TREE_DESIGN_HEIGHT * 0.7);
    const progress = min(1, (millis() - apple.createdAt) / 500);
    const scaleIn = 1 - pow(1 - progress, 3);
    drawApple(fruitX, fruitY, scaleIn);
    fruitHitAreas.push({
      x: treeOffsetX + shakeOffset + fruitX * treeScale,
      y: treeOffsetY + fruitY * treeScale,
      radius: 22 * treeScale,
      question: apple.question
    });
  });

  drawFallingLeaves();
  pop();

  document.getElementById('apple-count').textContent = String(apples.length);
  document.getElementById('leaf-count').textContent = String(fallingLeaves.length);
  document.getElementById('tree-answer-count').textContent = String(apples.length + fallingLeaves.length);

  const hoveredFruit = fruitHitAreas.find(fruit => dist(mouseX, mouseY, fruit.x, fruit.y) < fruit.radius);
  if (hoveredFruit) drawFruitTooltip(hoveredFruit.question, mouseX, mouseY);
}

function drawGarden() {
  const sunX = width * 0.84;
  const sunY = height * 0.14;
  const sunPulse = sin(millis() / 900) * 2;
  noStroke();
  fill('#fff0a8');
  circle(sunX, sunY, 62 + sunPulse);
  fill('#f5c957');
  circle(sunX, sunY, 48 + sunPulse);
  fill('#6d6538');
  circle(sunX - 7, sunY - 2, 3);
  circle(sunX + 7, sunY - 2, 3);
  noFill();
  stroke('#6d6538');
  strokeWeight(1.5);
  arc(sunX, sunY + 1, 13, 9, 0, PI);
  noStroke();

  drawCloud(width * 0.22 + sin(millis() / 5000) * 8, height * 0.16, 1);
  drawCloud(width * 0.57 - sin(millis() / 6200) * 7, height * 0.27, 0.72);

  fill('#b7d9a5');
  ellipse(width * 0.18, height * 0.79, width * 0.72, height * 0.34);
  fill('#9fc98b');
  ellipse(width * 0.84, height * 0.82, width * 0.72, height * 0.38);
  fill('#83b873');
  rect(0, height * 0.87, width, height * 0.13);
  ellipse(width * 0.5, height * 0.88, width * 1.2, height * 0.12);

  for (let index = 0; index < 11; index += 1) {
    const flowerX = width * (0.06 + index * 0.088);
    const flowerY = height * (0.91 + (index % 2) * 0.025);
    const sway = sin(millis() / 500 + index) * 2;
    stroke('#538c53');
    strokeWeight(2);
    line(flowerX, flowerY + 12, flowerX + sway, flowerY);
    noStroke();
    fill(index % 3 === 0 ? '#fff1be' : index % 3 === 1 ? '#fff9f0' : '#f6c6a9');
    for (let petal = 0; petal < 5; petal += 1) {
      const angle = TWO_PI * petal / 5;
      circle(flowerX + sway + cos(angle) * 5, flowerY + sin(angle) * 5, 6);
    }
    fill('#e5b844');
    circle(flowerX + sway, flowerY, 5);
  }
}

function drawCloud(x, y, scaleFactor) {
  push();
  translate(x, y);
  scale(scaleFactor);
  noStroke();
  fill('#f8ffff');
  ellipse(0, 5, 72, 26);
  circle(-20, 0, 27);
  circle(-3, -9, 35);
  circle(17, 0, 28);
  pop();
}

function drawTree(treeWidth, treeHeight) {
  const centerX = treeWidth / 2;
  const baseY = treeHeight * 0.89;
  const topY = treeHeight * 0.42;
  const baseHalfWidth = treeWidth * 0.075;
  const topHalfWidth = treeWidth * 0.027;
  const limbs = [
    [centerX - treeWidth * 0.02, treeHeight * 0.61, centerX - treeWidth * 0.1, treeHeight * 0.56, centerX - treeWidth * 0.2, treeHeight * 0.39, centerX - treeWidth * 0.3, treeHeight * 0.34, Math.max(7, treeWidth * 0.024)],
    [centerX + treeWidth * 0.02, treeHeight * 0.61, centerX + treeWidth * 0.1, treeHeight * 0.56, centerX + treeWidth * 0.2, treeHeight * 0.39, centerX + treeWidth * 0.3, treeHeight * 0.34, Math.max(7, treeWidth * 0.024)],
    [centerX - treeWidth * 0.015, treeHeight * 0.68, centerX - treeWidth * 0.12, treeHeight * 0.64, centerX - treeWidth * 0.23, treeHeight * 0.51, centerX - treeWidth * 0.34, treeHeight * 0.47, Math.max(6, treeWidth * 0.018)],
    [centerX + treeWidth * 0.015, treeHeight * 0.68, centerX + treeWidth * 0.12, treeHeight * 0.64, centerX + treeWidth * 0.23, treeHeight * 0.51, centerX + treeWidth * 0.34, treeHeight * 0.47, Math.max(6, treeWidth * 0.018)],
    [centerX - treeWidth * 0.01, treeHeight * 0.52, centerX - treeWidth * 0.04, treeHeight * 0.43, centerX - treeWidth * 0.12, treeHeight * 0.31, centerX - treeWidth * 0.18, treeHeight * 0.26, Math.max(5, treeWidth * 0.012)],
    [centerX + treeWidth * 0.01, treeHeight * 0.52, centerX + treeWidth * 0.04, treeHeight * 0.43, centerX + treeWidth * 0.12, treeHeight * 0.31, centerX + treeWidth * 0.18, treeHeight * 0.26, Math.max(5, treeWidth * 0.012)]
  ];
  limbs.forEach(([startX, startY, controlOneX, controlOneY, controlTwoX, controlTwoY, endX, endY, weight]) => {
    stroke('#765238');
    strokeWeight(weight);
    noFill();
    bezier(startX, startY, controlOneX, controlOneY, controlTwoX, controlTwoY, endX, endY);
  });

  noStroke();
  fill('#765238');
  beginShape();
  vertex(centerX - baseHalfWidth, baseY);
  bezierVertex(centerX - baseHalfWidth * 0.72, baseY - treeHeight * 0.2, centerX - topHalfWidth * 1.8, topY + treeHeight * 0.15, centerX - topHalfWidth, topY);
  vertex(centerX + topHalfWidth, topY);
  bezierVertex(centerX + topHalfWidth * 1.6, topY + treeHeight * 0.17, centerX + baseHalfWidth * 0.78, baseY - treeHeight * 0.19, centerX + baseHalfWidth, baseY);
  endShape(CLOSE);

  drawCanopy(treeWidth, treeHeight);
  stroke('#a77752');
  strokeWeight(Math.max(2, treeWidth * 0.004));
  noFill();
  bezier(centerX - treeWidth * 0.012, treeHeight * 0.84, centerX - treeWidth * 0.028, treeHeight * 0.76, centerX + treeWidth * 0.018, treeHeight * 0.68, centerX + treeWidth * 0.008, treeHeight * 0.58);
  bezier(centerX + treeWidth * 0.025, treeHeight * 0.83, centerX + treeWidth * 0.012, treeHeight * 0.75, centerX + treeWidth * 0.04, treeHeight * 0.69, centerX + treeWidth * 0.032, treeHeight * 0.62);
  branchTips = limbs.map(limb => ({ x: limb[6], y: limb[7] }));
}

function drawCanopy(treeWidth, treeHeight) {
  const drift = sin(millis() / 1100) * 2;
  const clusters = [
    [-0.23, 0.36, 0.28, 0.24], [-0.1, 0.24, 0.34, 0.36],
    [0.08, 0.25, 0.34, 0.36], [0.23, 0.38, 0.28, 0.25],
    [-0.19, 0.46, 0.29, 0.24], [0, 0.41, 0.34, 0.29],
    [0.19, 0.47, 0.29, 0.24]
  ];
  noStroke();
  clusters.forEach((cluster, index) => {
    const [offsetX, offsetY, spanX, spanY] = cluster;
    const leafSway = sin(millis() / 1200 + index) * 2;
    fill(index % 2 === 0 ? '#6cae67' : '#79b96d');
    ellipse(treeWidth * (0.5 + offsetX) + drift + leafSway, treeHeight * offsetY, treeWidth * spanX, treeHeight * spanY);
  });
  fill('#91c77a');
  for (let index = 0; index < 16; index += 1) {
    const leafX = treeWidth * (0.34 + (index % 4) * 0.105) + drift;
    const leafY = treeHeight * (0.28 + floor(index / 4) * 0.095);
    push();
    translate(leafX, leafY + sin(millis() / 1000 + index) * 1.5);
    rotate(index % 2 === 0 ? -0.45 : 0.45);
    ellipse(0, 0, 17, 8);
    pop();
  }
}

function drawApple(x, y, scaleIn) {
  push();
  translate(x, y);
  scale(scaleIn);
  noStroke();
  fill('#c93432');
  ellipse(0, 1, 28, 27);
  fill('#ef7770');
  ellipse(-5, -4, 7, 6);
  fill('#fff7e8');
  circle(-4, 1, 3);
  circle(4, 1, 3);
  fill('#5d382e');
  circle(-4, 1, 1.4);
  circle(4, 1, 1.4);
  noFill();
  stroke('#713e36');
  strokeWeight(1.2);
  arc(0, 4, 7, 5, 0, PI);
  stroke('#64452e');
  strokeWeight(2.2);
  line(0, -11, 1, -18);
  noStroke();
  fill('#4b8a47');
  ellipse(7, -15, 12, 6);
  pop();
}

function drawFallingLeaves() {
  const now = millis();
  const landingY = TREE_DESIGN_HEIGHT * 0.84;
  fallingLeaves.forEach((leaf, index) => {
    const age = now - leaf.createdAt;
    const fallProgress = min(1, age / 1800);
    const leafSlot = index % 8;
    const leafRow = floor(index / 8);
    const landingX = map(leafSlot, 0, 7, TREE_DESIGN_WIDTH * 0.18, TREE_DESIGN_WIDTH * 0.82);
    const targetY = landingY - leafRow * 12;
    const leafX = lerp(leaf.x, landingX, fallProgress) + sin(age / 120 + index) * 10 * (1 - fallProgress);
    const leafY = lerp(leaf.y, targetY, fallProgress);
    push();
    translate(leafX, leafY);
    rotate((leafSlot % 2 === 0 ? 1 : -1) * 0.7 * fallProgress + sin(age / 130 + index) * 0.4 * (1 - fallProgress));
    noStroke();
    fill('#b97958');
    ellipse(0, 0, 15, 8);
    stroke('#875b45');
    strokeWeight(1);
    line(-5, 0, 5, 0);
    pop();
  });
}

function drawFruitTooltip(question, x, y) {
  const boxWidth = min(230, width - 16);
  const tooltipText = question || '答對的題目';
  const charactersPerLine = max(8, floor((boxWidth - 18) / 17));
  const lineCount = ceil(tooltipText.length / charactersPerLine);
  const boxHeight = min(height - 16, max(64, lineCount * 22 + 16));
  const boxX = constrain(x + 14, 8, width - boxWidth - 8);
  const boxY = constrain(y - boxHeight - 12, 8, height - boxHeight - 8);
  push();
  noStroke();
  fill('#294c3c');
  rect(boxX, boxY, boxWidth, boxHeight, 5);
  fill('#fff');
  textSize(16);
  textAlign(LEFT, TOP);
  text(tooltipText, boxX + 9, boxY + 8, boxWidth - 18, boxHeight - 12);
  pop();
}

function mousePressed() {
  if (mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height) {
    shakeStartedAt = millis();
  }
}

function windowResized() {
  const holder = document.getElementById('tree-canvas-holder');
  if (treeCanvas && holder) {
    resizeCanvas(holder.clientWidth, holder.clientHeight);
  }
}

window.addAnswerToTree = function (record) {
  if (record.correct) {
    apples.push({ createdAt: millis(), question: record.question });
  } else {
    const tip = branchTips[(fallingLeaves.length * 3 + 1) % Math.max(branchTips.length, 1)] || {
      x: width / 2,
      y: height * 0.45
    };
    fallingLeaves.push({ x: tip.x, y: tip.y, createdAt: millis() });
  }
};

if (Array.isArray(window.pendingTreeAnswers)) {
  window.pendingTreeAnswers.splice(0).forEach(window.addAnswerToTree);
}

window.resetKnowledgeTree = function () {
  apples = [];
  fallingLeaves = [];
};
