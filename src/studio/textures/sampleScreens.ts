import * as THREE from 'three';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

const DESKTOP_W = 1440;
const DESKTOP_H = 900;
const DESKTOP_SIDE_W = 240;
const DESKTOP_MAIN_X = DESKTOP_SIDE_W + 40;
const DESKTOP_MAIN_W = DESKTOP_W - DESKTOP_MAIN_X - 40;
const DESKTOP_CARD_GAP = 22;
const DESKTOP_CARD_W = (DESKTOP_MAIN_W - DESKTOP_CARD_GAP * 2) / 3;

const MOBILE_W = 640;
const MOBILE_H = 1380;

function renderStaticDesktop(ctx: CanvasRenderingContext2D): void {
  const w = DESKTOP_W;
  const h = DESKTOP_H;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#0c1018');
  bg.addColorStop(0.55, '#101624');
  bg.addColorStop(1, '#090c12');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const glow = ctx.createRadialGradient(w * 0.72, h * 0.24, 20, w * 0.72, h * 0.24, w * 0.45);
  glow.addColorStop(0, 'rgba(82, 148, 255, 0.22)');
  glow.addColorStop(1, 'rgba(82, 148, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Left sidebar
  ctx.fillStyle = 'rgba(20, 25, 36, 0.85)';
  ctx.fillRect(0, 0, DESKTOP_SIDE_W, h);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(DESKTOP_SIDE_W, 0);
  ctx.lineTo(DESKTOP_SIDE_W, h);
  ctx.stroke();

  // Sidebar brand mark
  ctx.fillStyle = '#5294ff';
  drawRoundedRect(ctx, 28, 30, 32, 32, 9);
  ctx.fill();
  ctx.fillStyle = '#f3f5f8';
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('PrismPulse', 72, 53);

  const navItems = ['Overview', 'Deployments', 'Edge Nodes', 'Telemetry', 'Billing', 'Settings'];
  navItems.forEach((label, idx) => {
    const ny = 104 + idx * 52;
    if (idx === 0) {
      ctx.fillStyle = 'rgba(82, 148, 255, 0.16)';
      drawRoundedRect(ctx, 18, ny - 26, DESKTOP_SIDE_W - 36, 40, 10);
      ctx.fill();
      ctx.fillStyle = '#8cb9ff';
    } else {
      ctx.fillStyle = '#8e98aa';
    }
    ctx.font = '500 17px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(label, 38, ny);
  });

  // Main header
  ctx.fillStyle = '#f3f5f8';
  ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Global Edge Throughput', DESKTOP_MAIN_X, 62);
  ctx.fillStyle = '#8e98aa';
  ctx.font = '400 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('38 regions active · zero packet loss across last 24h', DESKTOP_MAIN_X, 90);

  // Action pill top right
  ctx.fillStyle = '#5294ff';
  drawRoundedRect(ctx, w - 188, 36, 148, 40, 10);
  ctx.fill();
  ctx.fillStyle = '#061124';
  ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Deploy Build', w - 162, 62);

  // Static KPI card containers + static labels/deltas
  const cards = [
    { label: 'Requests / sec', staticVal: null, delta: '+18.4%' },
    { label: 'P99 Latency', staticVal: null, delta: '-2.1 ms' },
    { label: 'Cache Hit Rate', staticVal: '99.42%', delta: '+0.18%' },
  ];
  cards.forEach((card, i) => {
    const cx = DESKTOP_MAIN_X + i * (DESKTOP_CARD_W + DESKTOP_CARD_GAP);
    const cy = 122;
    ctx.fillStyle = 'rgba(24, 30, 44, 0.9)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    drawRoundedRect(ctx, cx, cy, DESKTOP_CARD_W, 118, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#9aa3b2';
    ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(card.label, cx + 22, cy + 36);

    if (card.staticVal) {
      ctx.fillStyle = '#f5f7fa';
      ctx.font = '700 32px "JetBrains Mono", monospace';
      ctx.fillText(card.staticVal, cx + 22, cy + 82);
    }

    ctx.fillStyle = '#38d388';
    ctx.font = '500 15px "JetBrains Mono", monospace';
    ctx.fillText(card.delta, cx + DESKTOP_CARD_W - 86, cy + 82);
  });

  // Main spline chart container & grid lines
  const chartX = DESKTOP_MAIN_X;
  const chartY = 266;
  const chartW = DESKTOP_MAIN_W;
  const chartH = 338;
  ctx.fillStyle = 'rgba(22, 27, 40, 0.92)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  drawRoundedRect(ctx, chartX, chartY, chartW, chartH, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#e7ecf5';
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Realtime Bandwidth Stream', chartX + 24, chartY + 38);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.lineWidth = 1;
  for (let g = 1; g <= 4; g++) {
    const gy = chartY + 56 + g * 58;
    ctx.beginPath();
    ctx.moveTo(chartX + 24, gy);
    ctx.lineTo(chartX + chartW - 24, gy);
    ctx.stroke();
  }

  // Bottom bar row container
  const rowY = 628;
  const rowH = h - rowY - 34;
  ctx.fillStyle = 'rgba(22, 27, 40, 0.92)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  drawRoundedRect(ctx, DESKTOP_MAIN_X, rowY, DESKTOP_MAIN_W, rowH, 16);
  ctx.fill();
  ctx.stroke();
}

function renderDynamicDesktop(
  ctx: CanvasRenderingContext2D,
  staticCanvas: HTMLCanvasElement,
  timeSec: number
): void {
  const h = DESKTOP_H;
  ctx.drawImage(staticCanvas, 0, 0);

  // Dynamic KPI text (Cards 0 & 1)
  ctx.fillStyle = '#f5f7fa';
  ctx.font = '700 32px "JetBrains Mono", monospace';
  const reqVal = `${(142.8 + Math.sin(timeSec * 1.4) * 3.2).toFixed(1)}k`;
  const latVal = `${(11.4 + Math.cos(timeSec * 1.1) * 0.4).toFixed(1)} ms`;
  ctx.fillText(reqVal, DESKTOP_MAIN_X + 22, 122 + 82);
  ctx.fillText(latVal, DESKTOP_MAIN_X + (DESKTOP_CARD_W + DESKTOP_CARD_GAP) + 22, 122 + 82);

  // Flowing spline chart curve
  const chartX = DESKTOP_MAIN_X;
  const chartY = 266;
  const chartW = DESKTOP_MAIN_W;
  const chartH = 338;
  const steps = 42;
  const plotX = chartX + 28;
  const plotW = chartW - 56;
  const plotBottom = chartY + chartH - 28;
  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const px = plotX + u * plotW;
    const wave =
      Math.sin(u * 8.5 - timeSec * 2.2) * 34 +
      Math.cos(u * 4.2 + timeSec * 1.1) * 22 +
      Math.sin(u * 13.0 - timeSec * 3.1) * 10;
    const py = chartY + 185 - u * 48 - wave;
    pts.push([px, py]);
  }

  const areaGrad = ctx.createLinearGradient(0, chartY + 70, 0, plotBottom);
  areaGrad.addColorStop(0, 'rgba(82, 148, 255, 0.42)');
  areaGrad.addColorStop(1, 'rgba(82, 148, 255, 0.0)');

  ctx.beginPath();
  ctx.moveTo(pts[0][0], plotBottom);
  for (const [px, py] of pts) {
    ctx.lineTo(px, py);
  }
  ctx.lineTo(pts[pts.length - 1][0], plotBottom);
  ctx.closePath();
  ctx.fillStyle = areaGrad;
  ctx.fill();

  ctx.beginPath();
  pts.forEach(([px, py], idx) => {
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.strokeStyle = '#68a4ff';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Animated bottom equalizer bars
  const rowY = 628;
  const rowH = h - rowY - 34;
  const barCount = 28;
  const barSlot = (DESKTOP_MAIN_W - 56) / barCount;
  for (let b = 0; b < barCount; b++) {
    const bx = DESKTOP_MAIN_X + 28 + b * barSlot;
    const bh = 38 + Math.abs(Math.sin(b * 0.45 + timeSec * 2.0)) * (rowH - 74);
    ctx.fillStyle = b % 5 === 0 ? '#5294ff' : 'rgba(140, 185, 255, 0.35)';
    drawRoundedRect(ctx, bx, rowY + rowH - 22 - bh, barSlot * 0.62, bh, 4);
    ctx.fill();
  }
}

function renderStaticMobile(ctx: CanvasRenderingContext2D): void {
  const w = MOBILE_W;
  const h = MOBILE_H;

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0b0e17');
  bg.addColorStop(0.5, '#111829');
  bg.addColorStop(1, '#090b12');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#f3f5f8';
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('9:41', 42, 62);

  ctx.fillStyle = '#9aa3b2';
  ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Portfolio Balance', 40, 146);

  ctx.fillStyle = '#38d388';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText('+14.8% this month', 40, 252);

  // Hero card
  const cardX = 34;
  const cardY = 290;
  const cardW = w - 68;
  const cardH = 380;
  const cardGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
  cardGrad.addColorStop(0, 'rgba(82, 148, 255, 0.24)');
  cardGrad.addColorStop(1, 'rgba(30, 42, 68, 0.72)');
  ctx.fillStyle = cardGrad;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 28);
  ctx.fill();
  ctx.stroke();

  // Action rows
  const items = [
    { name: 'Edge Compute Pool', sub: 'Auto-scaled · US-West', tag: '+$1,840' },
    { name: 'Zero-Egress Storage', sub: 'R2 Bucket Sync', tag: '99.99%' },
    { name: 'GPU Render Queue', sub: '4K Export Ready', tag: '12 ms' },
  ];
  items.forEach((item, idx) => {
    const iy = 710 + idx * 144;
    ctx.fillStyle = 'rgba(24, 30, 46, 0.9)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    drawRoundedRect(ctx, 34, iy, w - 68, 120, 22);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f3f5f8';
    ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(item.name, 62, iy + 52);

    ctx.fillStyle = '#9aa3b2';
    ctx.font = '400 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(item.sub, 62, iy + 86);

    ctx.fillStyle = '#68a4ff';
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText(item.tag, w - 166, iy + 68);
  });

  // Home indicator pill
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  drawRoundedRect(ctx, w / 2 - 90, h - 38, 180, 9, 5);
  ctx.fill();
}

function renderDynamicMobile(
  ctx: CanvasRenderingContext2D,
  staticCanvas: HTMLCanvasElement,
  timeSec: number
): void {
  ctx.drawImage(staticCanvas, 0, 0);

  const amount = (48290 + Math.sin(timeSec * 1.5) * 340).toFixed(2);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 54px "JetBrains Mono", monospace';
  ctx.fillText(`$${amount}`, 40, 212);

  const cardX = 34;
  const cardY = 290;
  const cardW = MOBILE_W - 68;
  ctx.beginPath();
  for (let i = 0; i <= 30; i++) {
    const u = i / 30;
    const px = cardX + 28 + u * (cardW - 56);
    const py =
      cardY +
      230 -
      u * 90 -
      Math.sin(u * 7.2 - timeSec * 2.4) * 28 -
      Math.cos(u * 3.5 + timeSec * 1.3) * 16;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = '#7bb2ff';
  ctx.lineWidth = 5;
  ctx.stroke();
}

export class SampleScreenController {
  readonly desktopCanvas: HTMLCanvasElement;
  readonly mobileCanvas: HTMLCanvasElement;
  readonly desktopTexture: THREE.CanvasTexture;
  readonly mobileTexture: THREE.CanvasTexture;
  private desktopStaticCanvas: HTMLCanvasElement;
  private mobileStaticCanvas: HTMLCanvasElement;
  private desktopCtx: CanvasRenderingContext2D | null;
  private mobileCtx: CanvasRenderingContext2D | null;
  private lastDesktopDrawTime = -1;
  private lastMobileDrawTime = -1;

  constructor(maxAnisotropy: number) {
    this.desktopStaticCanvas = document.createElement('canvas');
    this.desktopStaticCanvas.width = DESKTOP_W;
    this.desktopStaticCanvas.height = DESKTOP_H;
    const dStaticCtx = this.desktopStaticCanvas.getContext('2d');
    if (dStaticCtx) {
      renderStaticDesktop(dStaticCtx);
    }

    this.mobileStaticCanvas = document.createElement('canvas');
    this.mobileStaticCanvas.width = MOBILE_W;
    this.mobileStaticCanvas.height = MOBILE_H;
    const mStaticCtx = this.mobileStaticCanvas.getContext('2d');
    if (mStaticCtx) {
      renderStaticMobile(mStaticCtx);
    }

    this.desktopCanvas = document.createElement('canvas');
    this.desktopCanvas.width = DESKTOP_W;
    this.desktopCanvas.height = DESKTOP_H;
    this.desktopCtx = this.desktopCanvas.getContext('2d');

    this.mobileCanvas = document.createElement('canvas');
    this.mobileCanvas.width = MOBILE_W;
    this.mobileCanvas.height = MOBILE_H;
    this.mobileCtx = this.mobileCanvas.getContext('2d');

    this.desktopTexture = new THREE.CanvasTexture(this.desktopCanvas);
    this.desktopTexture.colorSpace = THREE.SRGBColorSpace;
    this.desktopTexture.anisotropy = maxAnisotropy;
    this.desktopTexture.minFilter = THREE.LinearMipmapLinearFilter;
    this.desktopTexture.magFilter = THREE.LinearFilter;

    this.mobileTexture = new THREE.CanvasTexture(this.mobileCanvas);
    this.mobileTexture.colorSpace = THREE.SRGBColorSpace;
    this.mobileTexture.anisotropy = maxAnisotropy;
    this.mobileTexture.minFilter = THREE.LinearMipmapLinearFilter;
    this.mobileTexture.magFilter = THREE.LinearFilter;

    this.update(0.85, true);
  }

  update(
    timeSec: number,
    force = false,
    slots: { desktop: boolean; mobile: boolean } = { desktop: true, mobile: true }
  ): void {
    if (
      slots.desktop &&
      this.desktopCtx &&
      (force || Math.abs(timeSec - this.lastDesktopDrawTime) >= 0.042)
    ) {
      this.lastDesktopDrawTime = timeSec;
      renderDynamicDesktop(this.desktopCtx, this.desktopStaticCanvas, timeSec);
      this.desktopTexture.needsUpdate = true;
    }

    if (
      slots.mobile &&
      this.mobileCtx &&
      (force || Math.abs(timeSec - this.lastMobileDrawTime) >= 0.042)
    ) {
      this.lastMobileDrawTime = timeSec;
      renderDynamicMobile(this.mobileCtx, this.mobileStaticCanvas, timeSec);
      this.mobileTexture.needsUpdate = true;
    }
  }

  dispose(): void {
    this.desktopTexture.dispose();
    this.mobileTexture.dispose();
  }
}
