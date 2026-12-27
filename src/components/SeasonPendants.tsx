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
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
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
 * 季节项链圆章挂饰：
 * 31 枚 SKY_SEASON_ICON_URLS 纹理以 Sprite（始终面向镜头）形式分层环绕在 11 层树体上；
 * 开场随 upwardGrow 由下至上依次浮现，成树后缓慢呼吸浮动、轻微旋转与明暗闪烁；
 * INTRO / FORMED / CHAOS 三种模式兼容，CHAOS 下散开为环绕星尘。
 */
const tmpChaosPos = new THREE.Vector3();
const tmpFormedPos = new THREE.Vector3();
const tmpPos = new THREE.Vector3();

export function SeasonPendants({ mode, introTimeRef }: SeasonPendantsProps) {
  const groupRef = useRef<THREE.Group>(null);
  const chaosRef = useRef(0);

  const entries = useMemo<PendantEntry[]>(() => {
    const rand = createSeededRandom(20260713);
    const h = TREE_CONFIG.tree.height;
    const tiers = TREE_CONFIG.tree.tiers;
    const list: PendantEntry[] = [];

    for (let i = 0; i < SKY_SEASON_ICON_COUNT; i++) {
      // 11 层均匀分配 31 枚：层内错开角度与高度，避免同层重叠
      const tier = Math.floor((i / SKY_SEASON_ICON_COUNT) * tiers);
      const tierFrac = ((i / SKY_SEASON_ICON_COUNT) * tiers) % 1;
      const normY = 0.08 + ((tier + tierFrac) / tiers) * 0.84;
      const y = normY * h - h / 2;

      // 黄金角环绕 + 每层角度偏移，使相邻圆章在水平方向彼此错开
      const baseAngle = i * 2.399963 + tier * 0.52 + (rand() - 0.5) * 0.22;
      const envR = getTreeEnvelopeRadius(normY, baseAngle);
      // 略外扩，保证圆章不埋进树体粒子
      const r = envR + 0.55 + rand() * 0.28;

      const basePos = new THREE.Vector3(r * Math.cos(baseAngle), y, r * Math.sin(baseAngle));
      const size = 1.12 + rand() * 0.34;

      const mat = new THREE.SpriteMaterial({
        transparent: true,
        depthWrite: false,
        opacity: 0,
        blending: THREE.AdditiveBlending,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      sprite.scale.set(size, size, 1);

      list.push({
        sprite,
        mat,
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

    entries.forEach((entry, idx) => {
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

      // 呼吸缩放与明暗：同层相位交错，避免整排同时闪烁
      const breath = 0.5 + 0.5 * Math.sin(elapsed * 0.62 - i * 1.05 + entry.breathPhase);
      const prominence = 0.55 + 0.45 * Math.pow(breath, 1.4);
      const scale = entry.size * Math.max(0.0001, reveal * prominence) * (1 - chaos * 0.15);
      entry.sprite.scale.set(scale, scale, 1);

      // 透明度：开场随浮现渐入，CHAOS 下保持柔和可见
      const opacity = Math.min(1, reveal * prominence * (1 - chaos * 0.18) * 0.96);
      entry.mat.opacity = opacity;

      entry.sprite.visible = reveal > 0.005;
    }
  });

  return (
    <group ref={groupRef}>
      {entries.map((entry, idx) => (
        <primitive key={idx} object={entry.sprite} />
      ))}
    </group>
  );
}
