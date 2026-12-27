// 光遇季节星河贺卡合成：把当前 3D 画面截图与红金文字排版合成一张 PNG。
// 全程本地 Canvas 2D 绘制；光之翼徽记优先加载 SKY_WING_URL，失败则绘制金色四角星兜底。

import { SKY_WING_URL } from '../config/skyAssets';

export interface PosterOptions {
  /** 祝福语（通常取最新许愿星文案） */
  message: string;
  /** 日期文案，例如 2026.12.27 */
  dateText: string;
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('画面截取失败'));
    img.src = dataUrl;
  });
}

function loadWingImage(): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = SKY_WING_URL;
  });
}

function drawFourPointStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const radius = i % 2 === 0 ? r : r * 0.28;
    const a = (Math.PI / 4) * i - Math.PI / 2;
    const px = cx + Math.cos(a) * radius;
    const py = cy + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const ch of Array.from(text)) {
    const next = line + ch;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = ch;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

export async function composePoster(screenshotDataUrl: string, opts: PosterOptions): Promise<Blob> {
  const img = await loadImage(screenshotDataUrl);
  const W = 1080;
  const H = Math.round((W * img.height) / img.width) || 1080;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('浏览器不支持 Canvas 2D');

  ctx.drawImage(img, 0, 0, W, H);

  // 酒红渐变压暗，保证文字可读
  const topGrad = ctx.createLinearGradient(0, 0, 0, H * 0.36);
  topGrad.addColorStop(0, 'rgba(28, 7, 11, 0.82)');
  topGrad.addColorStop(1, 'rgba(28, 7, 11, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, W, H * 0.36);

  const bottomGrad = ctx.createLinearGradient(0, H * 0.64, 0, H);
  bottomGrad.addColorStop(0, 'rgba(28, 7, 11, 0)');
  bottomGrad.addColorStop(1, 'rgba(18, 4, 7, 0.88)');
  ctx.fillStyle = bottomGrad;
  ctx.fillRect(0, H * 0.64, W, H * 0.36);

  // 双层金线边框
  ctx.strokeStyle = 'rgba(255, 216, 117, 0.82)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(24, 24, W - 48, H - 48);
  ctx.strokeStyle = 'rgba(255, 226, 150, 0.30)';
  ctx.lineWidth = 1;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  // 顶部光之翼徽记（失败则画金色四角星兜底）
  const wingSize = Math.round(W * 0.11);
  const wingCx = W / 2;
  const wingCy = H * 0.085;
  const wing = await loadWingImage();
  ctx.save();
  ctx.shadowColor = 'rgba(255, 216, 117, 0.7)';
  ctx.shadowBlur = 22;
  if (wing) {
    ctx.drawImage(wing, wingCx - wingSize / 2, wingCy - wingSize / 2, wingSize, wingSize);
  } else {
    ctx.fillStyle = '#ffd875';
    drawFourPointStar(ctx, wingCx, wingCy, wingSize * 0.42);
    ctx.fill();
  }
  ctx.restore();

  // 主标题：光遇 · 季节星河（金色渐变，衬线 / 宋体感）
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const titleSize = Math.round(W * 0.064);
  ctx.font = `700 ${titleSize}px "Noto Serif SC", "Songti SC", "SimSun", Georgia, serif`;
  ctx.shadowColor = 'rgba(255, 214, 117, 0.85)';
  ctx.shadowBlur = 28;
  const gold = ctx.createLinearGradient(W * 0.2, 0, W * 0.8, 0);
  gold.addColorStop(0, '#fff4cf');
  gold.addColorStop(0.5, '#ffd875');
  gold.addColorStop(1, '#e9a83a');
  ctx.fillStyle = gold;
  ctx.fillText('光遇 · 季节星河', W / 2, H * 0.175);
  ctx.shadowBlur = 0;

  // 副标题
  ctx.font = '500 23px "PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif';
  ctx.fillStyle = 'rgba(255, 236, 192, 0.82)';
  ctx.fillText('SKY · SEASON STAR TREE · 一路有光', W / 2, H * 0.175 + titleSize * 0.92);

  // 底部祝福语
  const msgSize = 40;
  ctx.font = `600 ${msgSize}px "PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif`;
  const lines = wrapText(ctx, opts.message, W - 190);
  const lineH = msgSize * 1.42;
  const baseY = H - 112 - (lines.length - 1) * lineH;
  ctx.shadowColor = 'rgba(255, 214, 117, 0.55)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ffe9b0';
  lines.forEach((line, i) => ctx.fillText(line, W / 2, baseY + i * lineH));
  ctx.shadowBlur = 0;

  // 日期角标 + 左下星愿寄语
  ctx.font = '500 22px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255, 232, 186, 0.72)';
  ctx.fillText(opts.dateText, W - 52, H - 58);
  ctx.textAlign = 'left';
  ctx.fillText('✦ 一路有光', 52, H - 58);

  // 四角星饰 + 暖金星点
  ctx.fillStyle = 'rgba(255, 226, 150, 0.9)';
  drawFourPointStar(ctx, 24, 24, 16);
  ctx.fill();
  drawFourPointStar(ctx, W - 24, 24, 16);
  ctx.fill();
  drawFourPointStar(ctx, 24, H - 24, 16);
  ctx.fill();
  drawFourPointStar(ctx, W - 24, H - 24, 16);
  ctx.fill();

  let seed = 20261227;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 46; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const r = 0.8 + rand() * 2.2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 216, 117, ${0.12 + rand() * 0.34})`;
    ctx.fill();
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('贺卡导出失败'));
    }, 'image/png');
  });
}
