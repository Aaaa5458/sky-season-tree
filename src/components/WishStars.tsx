import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TREE_CONFIG, getTreeEnvelopeRadius, type TreeMode } from '../config/treeConfig';

export interface WishItem {
  id: string;
  text: string;
}

const TEX_W = 1024;
const TEX_H = 256;
const STAR_GLOW = 'rgba(255, 216, 117, 0.95)';
const FONT_STACK = '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", "Noto Serif SC", sans-serif';

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const radius = i % 2 === 0 ? r : r * 0.36;
    const a = (Math.PI / 4) * i - Math.PI / 2;
    const px = cx + Math.cos(a) * radius;
    const py = cy + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function wrapWishText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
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
  return lines.slice(0, 2);
}

/** 按字数自适应字号：短句更大更醒目，长句自动缩小并折成两行 */
function pickFontSize(len: number): number {
  if (len <= 6) return 104;
  if (len <= 10) return 88;
  if (len <= 14) return 72;
  return 58;
}

function makeWishTexture(text: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = TEX_W;
  canvas.height = TEX_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  // 酒红底牌面 + 金色描边与辉光
  ctx.shadowColor = STAR_GLOW;
  ctx.shadowBlur = 34;
  roundRect(ctx, 12, 20, TEX_W - 24, TEX_H - 40, 56);
  const bg = ctx.createLinearGradient(0, 0, TEX_W, 0);
  bg.addColorStop(0, 'rgba(53, 11, 18, 0.90)');
  bg.addColorStop(0.5, 'rgba(143, 27, 38, 0.88)');
  bg.addColorStop(1, 'rgba(53, 11, 18, 0.90)');
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.shadowBlur = 16;
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(255, 216, 117, 0.95)';
  ctx.stroke();
  ctx.shadowBlur = 0;

  // 内层细金线
  roundRect(ctx, 26, 34, TEX_W - 52, TEX_H - 68, 44);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255, 226, 150, 0.42)';
  ctx.stroke();

  // 左侧星饰
  ctx.fillStyle = '#ffd875';
  ctx.shadowColor = 'rgba(255, 216, 117, 0.9)';
  ctx.shadowBlur = 16;
  drawStar(ctx, 58, TEX_H / 2, 24);
  ctx.fill();
  ctx.shadowBlur = 0;

  // 文字（最多两行，字号按字数自适应）
  const chars = Array.from(text);
  const fontSize = pickFontSize(chars.length);
  ctx.font = `800 ${fontSize}px ${FONT_STACK}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const textX = 102;
  const maxTextWidth = TEX_W - textX - 38;
  const lines = wrapWishText(ctx, text, maxTextWidth);
  const lineHeight = Math.round(fontSize * 1.14);
  const startY = TEX_H / 2 - ((lines.length - 1) * lineHeight) / 2;
  ctx.fillStyle = '#ffeab4';
  ctx.shadowColor = 'rgba(255, 211, 110, 0.85)';
  ctx.shadowBlur = 12;
  lines.forEach((line, i) => {
    // 轻微暖金渐变让文字更有立体感
    const grad = ctx.createLinearGradient(0, startY + i * lineHeight - fontSize / 2, 0, startY + i * lineHeight + fontSize / 2);
    grad.addColorStop(0, '#fffbe8');
    grad.addColorStop(0.55, '#ffe9ae');
    grad.addColorStop(1, '#ffd27a');
    ctx.fillStyle = grad;
    ctx.fillText(line, textX, startY + i * lineHeight);
  });
  ctx.shadowBlur = 0;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

interface WishEntry {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  tex: THREE.Texture;
  baseAngle: number;
  y: number;
  envRadius: number;
  offset: number;
  phase: number;
  ring: 0 | 1;
  width: number;
}

/**
 * 许愿星：把祝福语做成发光大牌，分内外两环绕树漂浮旋转（最多 12 条）。
 * 每条分别做呼吸式明暗起伏，同一时刻 3~4 条最亮、其余隐约可见，层次分明不糊成一团。
 */
export function WishStars({ mode, wishes }: { mode: TreeMode; wishes: WishItem[] }) {
  const entries = useMemo<WishEntry[]>(() => {
    const valid = wishes.filter((w) => w.text.trim().length > 0);
    const count = valid.length;
    if (count === 0) return [];

    const entriesOut: WishEntry[] = [];
    const rings: WishItem[][] = [[], []];
    valid.forEach((w, i) => rings[i % 2].push(w));

    let order = 0;
    rings.forEach((group, ringIdx) => {
      const ring = ringIdx as 0 | 1;
      const m = group.length;
      group.forEach((wish, j) => {
        const tex = makeWishTexture(wish.text.trim());
        const mat = new THREE.SpriteMaterial({
          map: tex,
          transparent: true,
          depthWrite: false,
          opacity: 0,
        });
        const sprite = new THREE.Sprite(mat);
        // 内环在树身中段、外环从底到顶铺满整棵树并更靠外，纵向拉开减少互相遮挡
        const frac = m <= 1 ? 0.55 : j / (m - 1);
        const y = ring === 0 ? -2.2 + frac * 9.6 : -5.2 + frac * 12.8;
        const normY = (y + TREE_CONFIG.tree.height * 0.5) / TREE_CONFIG.tree.height;
        entriesOut.push({
          sprite,
          mat,
          tex,
          baseAngle: (j / Math.max(1, m)) * Math.PI * 2 + (ring === 0 ? 0.55 : 1.35),
          y,
          envRadius: getTreeEnvelopeRadius(normY),
          offset: ring === 0 ? 3.5 : 6.8,
          phase: order * 1.27 + ring * 0.7,
          ring,
          width: ring === 0 ? 10.6 : 9.2,
        });
        order++;
      });
    });
    return entriesOut;
  }, [wishes]);

  // 卸载/重建时释放旧纹理与材质，避免显存泄漏
  useEffect(() => {
    return () => {
      entries.forEach((e) => {
        e.tex.dispose();
        e.mat.dispose();
      });
    };
  }, [entries]);

  const revealRef = useRef(0);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const target = mode === 'FORMED' ? 1 : 0;
    // 平滑显现/淡出，避免散开星空时忽然闪烁
    revealRef.current += (target - revealRef.current) * Math.min(1, delta * 4.2);
    const reveal = revealRef.current;
    // 竖屏窄视口自动缩放：手机上的牌更小、轨道更收紧，避免超出屏幕被裁掉
    const aspect = state.size.width / Math.max(1, state.size.height);
    const fit = Math.min(1, Math.max(0.58, 0.42 + 0.44 * Math.min(aspect, 1.6)));
    const envScale = 0.4 + 0.6 * fit;
    entries.forEach((e, i) => {
      const ang = e.baseAngle + t * (e.ring === 0 ? 0.15 : 0.10) + i * 0.02;
      const pulse = 1 + 0.055 * Math.pow(0.5 + 0.5 * Math.sin(t * 0.62 - i * 1.05 + e.ring * 1.4), 2);
      const w = e.width * fit * pulse;
      // 竖屏下把半径限制在视口可视宽度内（右侧留出边缘余量）
      const portraitHalfWidth = 8.4 * envScale + 1.2;
      const maxR = Math.max(3.4, portraitHalfWidth - w / 2);
      const rawR = e.envRadius * envScale + e.offset * fit;
      const rBase = fit < 0.95 ? Math.min(rawR, maxR) : rawR;
      const r = rBase + Math.sin(t * 0.7 + e.phase) * 0.5 * fit;
      e.sprite.position.set(
        Math.cos(ang) * r,
        e.y + Math.sin(t * 1.05 + e.phase) * 0.36,
        Math.sin(ang) * r * 0.84
      );
      // 分层呼吸：每条按相位交错亮起，形成"轮流浮现"的层次
      const breath = 0.5 + 0.5 * Math.sin(t * 0.62 - i * 1.05 + e.ring * 1.4);
      const prominence = 0.34 + 0.66 * Math.pow(breath, 1.5);
      e.sprite.scale.set(w, w / 4, 1);
      e.mat.opacity = Math.min(1, 0.96 * reveal * prominence);
      e.sprite.visible = reveal > 0.01;
    });
  });

  return (
    <group>
      {entries.map((e) => (
        <primitive key={e.sprite.uuid} object={e.sprite} />
      ))}
    </group>
  );
}
