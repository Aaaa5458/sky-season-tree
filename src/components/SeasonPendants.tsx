import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MathUtils } from 'three';
import {
  TREE_CONFIG,
  computeIntroMetrics,
  createSeededRandom,
  getTreeEnvelopeRadius,
  smoothstep,
  type TreeMode,
} from '../config/treeConfig';
import { SKY_SEASON_ICON_URLS, SKY_SEASON_ICON_COUNT } from '../config/skyAssets';
import { loadTextureWithRetry } from '../utils/resilientMedia';

interface SeasonPendantsProps {
  mode: TreeMode;
  introTimeRef: MutableRefObject<number>;
}

interface PendantEntry {
  /** 圆章本体 sprite（NormalBlending，保留图标真实颜色） */
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  /** 背后金色光晕 / 外环 sprite（AdditiveBlending，分离红金丝带背景） */
  haloSprite: THREE.Sprite;
  haloMat: THREE.SpriteMaterial;
  tex: THREE.Texture | null;
  /** 基础位置（世界坐标，相对树组原点） */
  basePos: THREE.Vector3;
  /** 树体归一化高度 0..1，用于分层浮现 */
  normY: number;
  /** 环绕基准角 */
  baseAngle: number;
  /** 浮动相位 */
  phase: number;
  /** 呼吸相位偏移 */
  breathPhase: number;
  /** 圆章直径（世界单位） */
  size: number;
}

/** 程序化金色圆章兜底纹理：纹理重试全部失败时使用，不显示占位卡片 */
function makeFallbackMedallionTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = 96;
    const cy = 96;
    const radial = ctx.createRadialGradient(cx, cy, 12, cx, cy, 92);
    radial.addColorStop(0, '#fff2c2');
    radial.addColorStop(0.55, '#ffd36e');
    radial.addColorStop(1, '#d99a2b');
    ctx.fillStyle = radial;
    ctx.beginPath();
    ctx.arc(cx, cy, 90, 0, Math.PI * 2);
    ctx.fill();

    // 金色外环
    ctx.strokeStyle = '#ffeab4';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx, cy, 82, 0, Math.PI * 2);
    ctx.stroke();

    // 中央四角星
    ctx.fillStyle = '#fff7e6';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI / 4) * i;
      const r = i % 2 === 0 ? 34 : 13;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * 共享的金色光晕 / 双环背光纹理（程序化生成一次并缓存）：
 * 外圈柔金光晕 + 两道暖金 / 象牙白描边环，让圆章在红底与金丝带之间轮廓清晰。
 */
let haloTextureCache: THREE.CanvasTexture | null = null;

function getSharedHaloTexture(): THREE.CanvasTexture {
  if (haloTextureCache) return haloTextureCache;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = 128;
    const cy = 128;
    const R = 128;

    // 外层柔金光晕：中心近透明，外环附近提亮，边缘渐隐
    const glow = ctx.createRadialGradient(cx, cy, R * 0.18, cx, cy, R * 0.98);
    glow.addColorStop(0, 'rgba(255, 242, 194, 0.10)');
    glow.addColorStop(0.55, 'rgba(255, 211, 110, 0.30)');
    glow.addColorStop(0.74, 'rgba(255, 234, 180, 0.55)');
    glow.addColorStop(0.9, 'rgba(255, 179, 92, 0.22)');
    glow.addColorStop(1, 'rgba(255, 179, 92, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();

    // 主描边环（厚，象牙金）
    ctx.strokeStyle = 'rgba(255, 234, 180, 0.95)';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.76, 0, Math.PI * 2);
    ctx.stroke();

    // 细外环（暖金）
    ctx.strokeStyle = 'rgba(255, 211, 110, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.88, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  haloTextureCache = tex;
  return tex;
}

/**
 * 季节项链圆章挂饰：
 * 31 枚 SKY_SEASON_ICON_URLS 纹理以 Sprite（始终面向镜头）形式分层环绕在 11 层树体上；
 * 开场随 upwardGrow 由下至上依次浮现，成树后缓慢呼吸浮动、轻微旋转与明暗闪烁；
 * INTRO / FORMED / CHAOS 三种模式兼容，CHAOS 下散开为环绕星尘。
 *
 * 分布：前侧偏爱（相机默认 +z 方向附近集中过半圆章），半径在树体包络外明显外扩，
 * 避免被树体粒子与丝带遮挡；高度方向均匀错层、同层角向错开。
 */
const tmpChaosPos = new THREE.Vector3();
const tmpFormedPos = new THREE.Vector3();
const tmpPos = new THREE.Vector3();

// 相机默认位于 +z（heroPos z=47），前侧方向对应 theta = π/2
const FRONT_CENTER = Math.PI / 2;
const BACK_CENTER = -Math.PI / 2;

export function SeasonPendants({ mode, introTimeRef }: SeasonPendantsProps) {
  const groupRef = useRef<THREE.Group>(null);
  const chaosRef = useRef(0);

  const entries = useMemo<PendantEntry[]>(() => {
    const rand = createSeededRandom(20260713);
    const h = TREE_CONFIG.tree.height;
    const tiers = TREE_CONFIG.tree.tiers;
    const count = SKY_SEASON_ICON_COUNT;
    const list: PendantEntry[] = [];

    // 前侧偏爱：约 55% 圆章面向相机前方扇区，但与前/后/高度交错分配（不按前后连续分段），
    // 保证从树顶到树底、左半边到右半边都有圆章可见。
    const frontCount = Math.ceil(count * 0.55);
    const backCount = count - frontCount;
    let frontSeen = 0;
    let backSeen = 0;

    for (let i = 0; i < count; i++) {
      // 偶数位 + 一个中段补位归前侧 → 17 前 / 14 后，前后沿高度交错
      const isFront = i % 2 === 0 || i === 15;
      // 11 层均匀分配 31 枚：高度与序号单调对应，前后交错后前侧也覆盖全树高
      const tier = Math.floor((i / count) * tiers);
      const tierFrac = ((i / count) * tiers) % 1;
      const normY = 0.1 + ((tier + tierFrac) / tiers) * 0.78;
      const y = normY * h - h / 2;

      const groupCount = isFront ? frontCount : backCount;
      const k = isFront ? frontSeen++ : backSeen++;
      // 角度与高度解耦：在各自扇区内按确定性打散顺序展开（斐波那契式步长），
      // 相邻高度的圆章左右交替分布，避免排成一条斜带。
      const angleMult = isFront ? 7 : 5;
      const angleRank = ((k * angleMult) % groupCount) / (groupCount - 1);
      const radialMult = isFront ? 5 : 3;
      const radialRank = ((k * radialMult) % groupCount) / (groupCount - 1);
      const sectorHalfWidth = isFront ? 1.18 : 0.98;
      const baseAngle =
        (isFront ? FRONT_CENTER : BACK_CENTER) +
        (angleRank - 0.5) * sectorHalfWidth * 2 +
        (rand() - 0.5) * 0.12;

      const envR = getTreeEnvelopeRadius(normY, baseAngle);
      // 明显外扩：包络系数 1.10 + 1.55~2.30 世界单位余量；径向按打散序号交错，避免相邻圆章同半径叠压
      const r = envR * 1.1 + 1.55 + radialRank * 0.7 + (rand() - 0.5) * 0.12;

      const basePos = new THREE.Vector3(r * Math.cos(baseAngle), y, r * Math.sin(baseAngle));
      // 直径 1.95~2.80 世界单位（最小值 ≥1.9）
      const size = 1.95 + rand() * 0.85;

      const mat = new THREE.SpriteMaterial({
        transparent: true,
        depthWrite: false,
        opacity: 0,
        blending: THREE.NormalBlending,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      sprite.renderOrder = 2;
      sprite.scale.set(size, size, 1);

      const haloMat = new THREE.SpriteMaterial({
        transparent: true,
        depthWrite: false,
        opacity: 0,
        blending: THREE.AdditiveBlending,
      });
      const haloSprite = new THREE.Sprite(haloMat);
      haloSprite.visible = false;
      haloSprite.renderOrder = 1;
      haloSprite.scale.set(size * 1.32, size * 1.32, 1);

      list.push({
        sprite,
        mat,
        haloSprite,
        haloMat,
        tex: null,
        basePos,
        normY,
        baseAngle,
        phase: rand() * Math.PI * 2,
        breathPhase: rand() * Math.PI * 2,
        size,
      });
    }
    return list;
  }, []);

  // 加载 31 枚纹理：失败自动退避重试；全部重试失败后挂程序化兜底圆章，不显示占位卡片
  useEffect(() => {
    const loader = new THREE.TextureLoader();
    let cancelled = false;
    const ownedTextures: THREE.Texture[] = [];
    const fallbackTex = makeFallbackMedallionTexture();
    ownedTextures.push(fallbackTex);
    const haloTex = getSharedHaloTexture();

    entries.forEach((entry, idx) => {
      entry.haloMat.map = haloTex;
      entry.haloMat.needsUpdate = true;

      const url = SKY_SEASON_ICON_URLS[idx];
      loadTextureWithRetry(loader, url, {
        retries: 4,
        baseDelayMs: 500,
        timeoutMs: 15000,
        maxDelayMs: 4000,
      })
        .then((tex) => {
          if (cancelled) {
            tex.dispose();
            return;
          }
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.anisotropy = 4;
          ownedTextures.push(tex);
          entry.tex = tex;
          entry.mat.map = tex;
          entry.mat.needsUpdate = true;
        })
        .catch(() => {
          if (cancelled) return;
          entry.tex = fallbackTex;
          entry.mat.map = fallbackTex;
          entry.mat.needsUpdate = true;
        });
    });

    return () => {
      cancelled = true;
      ownedTextures.forEach((t) => t.dispose());
      entries.forEach((e) => {
        e.mat.dispose();
        e.haloMat.dispose();
      });
    };
  }, [entries]);

  useFrame((state, delta) => {
    const root = groupRef.current;
    if (!root) return;

    const metrics = computeIntroMetrics(introTimeRef.current);
    const elapsed = state.clock.elapsedTime;

    const targetChaos = mode === 'CHAOS' ? 1 : 0;
    chaosRef.current = MathUtils.damp(chaosRef.current, targetChaos, 2.2, delta);
    const chaos = chaosRef.current;

    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];

      // 分层浮现：下层先出现，向上逐层点亮，与树体生长节奏一致
      const reveal = smoothstep(entry.normY * 0.5, entry.normY * 0.5 + 0.34, metrics.upwardGrow);

      // CHAOS 散开位置：环绕更大半径的随机轨道
      const chaosAngle = entry.baseAngle + elapsed * 0.12;
      const chaosR = 20 + (i % 3) * 5;
      tmpChaosPos.set(
        chaosR * Math.cos(chaosAngle),
        -6.5 + entry.normY * 19 + Math.sin(elapsed * 0.8 + entry.phase) * 0.5,
        chaosR * Math.sin(chaosAngle)
      );

      // 成树后的呼吸浮动：轻微上下漂浮 + 径向摆动
      const bobY = Math.sin(elapsed * 1.05 + entry.phase) * 0.34;
      const radialSway = Math.sin(elapsed * 0.72 + entry.breathPhase) * 0.22;
      tmpFormedPos.set(
        entry.basePos.x + Math.cos(entry.baseAngle) * radialSway,
        entry.basePos.y + bobY,
        entry.basePos.z + Math.sin(entry.baseAngle) * radialSway
      );

      tmpPos.lerpVectors(tmpFormedPos, tmpChaosPos, chaos);
      entry.sprite.position.copy(tmpPos);
      entry.haloSprite.position.copy(tmpPos);

      // 呼吸缩放与明暗：prominence 谷底 ≥0.78，成树稳定态不明显缩小；
      // 同层相位交错，避免整排同时闪烁
      const breath = 0.5 + 0.5 * Math.sin(elapsed * 0.62 - i * 1.05 + entry.breathPhase);
      const prominence = 0.78 + 0.22 * Math.pow(breath, 1.4);
      const scale = entry.size * Math.max(0.0001, reveal * prominence) * (1 - chaos * 0.15);
      entry.sprite.scale.set(scale, scale, 1);
      entry.haloSprite.scale.set(scale * 1.32, scale * 1.32, 1);

      // 透明度：成树稳定态 ≥0.95，开场随浮现渐入，CHAOS 下保持柔和可见
      const medallionOpacity = Math.min(
        1,
        reveal * (0.95 + 0.05 * prominence) * (1 - chaos * 0.18)
      );
      entry.mat.opacity = medallionOpacity;
      entry.haloMat.opacity = medallionOpacity * 0.8;

      entry.sprite.visible = reveal > 0.005;
      entry.haloSprite.visible = reveal > 0.005;
    }
  });

  return (
    <group ref={groupRef}>
      {entries.map((entry, idx) => (
        <group key={idx}>
          <primitive object={entry.haloSprite} />
          <primitive object={entry.sprite} />
        </group>
      ))}
    </group>
  );
}
