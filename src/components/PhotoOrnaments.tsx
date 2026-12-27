import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { MathUtils } from 'three';
import type { MediaItem } from 'virtual:photo-manifest';
import {
  loadTextureWithRetry,
  loadVideoWithRetry,
} from '../utils/resilientMedia';
import {
  TREE_CONFIG,
  clamp01,
  computeIntroMetrics,
  createSeededRandom,
  getTreeEnvelopeRadius,
  smootherstep,
  smoothstep,
  type TreeMode,
} from '../config/treeConfig';
import { SKY_THEME } from '../config/theme';

interface LoadedMediaTexture {
  texture: THREE.Texture;
  aspect: number;
  item: MediaItem;
}

type PlaceholderKind = 'imageLoading' | 'videoLoading' | 'retrying' | 'failed';

/** 中文占位卡：酒红底 + 金边 + 四角星，不使用任何英文占位文案 */
function createPlaceholderTexture(kind: PlaceholderKind): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#350b12');
    grad.addColorStop(1, '#1c070b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // 金色细边框
    ctx.strokeStyle = 'rgba(255, 211, 110, 0.72)';
    ctx.lineWidth = 6;
    ctx.strokeRect(22, 22, 468, 468);

    // 四角星装饰
    const drawStar = (cx: number, cy: number, r: number) => {
      ctx.fillStyle = 'rgba(255, 234, 180, 0.85)';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI / 4) * i;
        const rr = i % 2 === 0 ? r : r * 0.38;
        const x = cx + Math.cos(a) * rr;
        const y = cy + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    };
    drawStar(64, 64, 22);
    drawStar(448, 64, 22);
    drawStar(64, 448, 22);
    drawStar(448, 448, 22);

    // 骨架条
    ctx.fillStyle = 'rgba(255, 247, 230, 0.12)';
    ctx.fillRect(96, 108, 320, 32);
    ctx.fillRect(128, 164, 256, 24);

    const title =
      kind === 'imageLoading'
        ? '正在加载回忆…'
        : kind === 'videoLoading'
          ? '正在加载画面…'
          : kind === 'retrying'
            ? '网络波动，正在重试…'
            : '暂时未加载成功';
    ctx.fillStyle = SKY_THEME.goldBright;
    ctx.font =
      kind === 'retrying'
        ? 'bold 36px "PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif'
        : 'bold 44px "PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 322);
    if (kind === 'retrying' || kind === 'failed') {
      ctx.fillStyle = 'rgba(255, 230, 174, 0.78)';
      ctx.font = '28px "PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(kind === 'failed' ? '回忆马上就来' : '回忆马上就来', 256, 372);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function useDynamicMediaTextures(
  items: MediaItem[],
  lazyVideos: boolean,
  onPhotoProgress?: (p: { done: number; total: number; okCount: number }) => void
): LoadedMediaTexture[] {
  const placeholders = useMemo(
    () => ({
      imageLoading: createPlaceholderTexture('imageLoading'),
      videoLoading: createPlaceholderTexture('videoLoading'),
      retrying: createPlaceholderTexture('retrying'),
      failed: createPlaceholderTexture('failed'),
    }),
    []
  );

  const [entries, setEntries] = useState<LoadedMediaTexture[]>([]);

  useEffect(() => {
    if (items.length === 0) {
      setEntries([]);
      // 空列表：进度报告 total 0，不渲染任何卡片或占位
      onPhotoProgress?.({ done: 0, total: 0, okCount: 0 });
      return;
    }

    let cancelled = false;
    const loader = new THREE.TextureLoader();
    const ownedTextures: THREE.Texture[] = [];
    const ownedVideos: HTMLVideoElement[] = [];
    const retryTimers = new Set<number>();

    const tryPlayVideos = () => {
      for (const vid of ownedVideos) {
        if (vid.paused) {
          vid.play().catch(() => {});
        }
      }
    };
    window.addEventListener('pointerdown', tryPlayVideos, { once: true });
    window.addEventListener('touchstart', tryPlayVideos, { once: true, passive: true });

    // 先立刻铺上中文骨架占位卡，再逐个替换为真实照片/视频/封面
    setEntries(
      items.map((item) => ({
        texture: item.kind === 'video' ? placeholders.videoLoading : placeholders.imageLoading,
        aspect: item.kind === 'video' ? 16 / 9 : 0.8,
        item,
      }))
    );

    const patchEntry = (idx: number, patch: Partial<LoadedMediaTexture>) => {
      if (cancelled) return;
      setEntries((prev) => {
        if (prev.length !== items.length) return prev;
        const cur = prev[idx];
        if (!cur || cur.item !== items[idx]) return prev;
        const next = prev.slice();
        next[idx] = { ...cur, ...patch };
        return next;
      });
    };

    const photoTotal = items.filter((it) => it.kind === 'image').length;
    const photoReady = new Set<number>();
    onPhotoProgress?.({ done: 0, total: photoTotal, okCount: 0 });

    const scheduleRetry = (fn: () => void, ms: number) => {
      let id = 0;
      id = window.setTimeout(() => {
        retryTimers.delete(id);
        if (!cancelled) fn();
      }, ms);
      retryTimers.add(id);
    };

    const startImageEntry = (
      idx: number,
      url: string,
      loadingKind: 'imageLoading' | 'videoLoading',
      fallbackAspect: number
    ) => {
      let round = 0;
      const run = () => {
        if (cancelled || !url) return;
        patchEntry(idx, {
          texture: round === 0 ? placeholders[loadingKind] : placeholders.retrying,
        });
        loadTextureWithRetry(loader, url, {
          retries: 4,
          baseDelayMs: 500,
          timeoutMs: 15000,
          maxDelayMs: 4000,
          onRetry: () => patchEntry(idx, { texture: placeholders.retrying }),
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
            const img = tex.image as HTMLImageElement | undefined;
            const aspect =
              img && img.naturalWidth > 0 && img.naturalHeight > 0
                ? img.naturalWidth / img.naturalHeight
                : fallbackAspect;
            patchEntry(idx, { texture: tex, aspect });
            if (items[idx]?.kind === 'image' && !photoReady.has(idx)) {
              photoReady.add(idx);
              onPhotoProgress?.({
                done: photoReady.size,
                total: photoTotal,
                okCount: photoReady.size,
              });
            }
          })
          .catch(() => {
            if (cancelled) return;
            patchEntry(idx, { texture: placeholders.failed });
            round++;
            scheduleRetry(run, 4500);
          });
      };
      run();
    };

    const startVideoEntry = (idx: number, item: MediaItem) => {
      if (lazyVideos && item.posterUrl) {
        startImageEntry(idx, item.posterUrl, 'videoLoading', 16 / 9);
        return;
      }

      const video = document.createElement('video');
      video.crossOrigin = 'anonymous';
      video.loop = true;
      video.muted = true;
      video.playsInline = true;
      video.setAttribute('playsinline', '');
      video.setAttribute('webkit-playsinline', '');
      video.setAttribute('x5-playsinline', 'true');
      video.setAttribute('x5-video-player-type', 'h5');
      video.autoplay = true;
      video.preload = 'auto';
      ownedVideos.push(video);

      const vTex = new THREE.VideoTexture(video);
      vTex.colorSpace = THREE.SRGBColorSpace;
      vTex.minFilter = THREE.LinearFilter;
      vTex.magFilter = THREE.LinearFilter;
      vTex.generateMipmaps = false;
      ownedTextures.push(vTex);

      let round = 0;
      const run = () => {
        if (cancelled || !item.url) return;
        patchEntry(idx, {
          texture: round === 0 ? placeholders.videoLoading : placeholders.retrying,
        });
        loadVideoWithRetry(video, item.url, {
          retries: 4,
          baseDelayMs: 500,
          maxDelayMs: 4000,
          timeoutMs: 12000,
          onRetry: () => patchEntry(idx, { texture: placeholders.retrying }),
        }).then(({ ok, aspect }) => {
          if (cancelled) return;
          if (ok) {
            patchEntry(idx, { texture: vTex, aspect });
            video.play().catch(() => {});
            tryPlayVideos();
          } else {
            patchEntry(idx, { texture: placeholders.failed });
            video.pause();
            round++;
            scheduleRetry(run, 4500);
          }
        });
      };
      run();
    };

    items.forEach((item, idx) => {
      if (item.kind === 'video') {
        startVideoEntry(idx, item);
      } else {
        startImageEntry(idx, item.url, 'imageLoading', 1);
      }
    });

    return () => {
      cancelled = true;
      window.removeEventListener('pointerdown', tryPlayVideos);
      window.removeEventListener('touchstart', tryPlayVideos);
      retryTimers.forEach((id) => window.clearTimeout(id));
      retryTimers.clear();
      ownedVideos.forEach((v) => {
        v.pause();
        v.removeAttribute('src');
        v.load();
      });
      ownedTextures.forEach((t) => t.dispose());
    };
  }, [items, lazyVideos, placeholders, onPhotoProgress]);

  useEffect(() => {
    return () => {
      Object.values(placeholders).forEach((tex) => tex.dispose());
    };
  }, [placeholders]);

  return entries;
}

function getPolaroidDimensions(rawAspect: number) {
  const aspect = Math.min(1.85, Math.max(0.54, rawAspect));
  const targetArea = 1.48;
  let photoW = Math.sqrt(targetArea * aspect);
  let photoH = photoW / aspect;
  const scaleClamp = Math.min(1, 1.52 / photoH, 1.62 / photoW);
  photoW *= scaleClamp;
  photoH *= scaleClamp;
  const borderW = photoW + 0.16;
  const borderH = photoH + 0.34;
  const borderOffsetY = -0.085;
  return { photoW, photoH, borderW, borderH, borderOffsetY };
}

interface PhotoOrnamentsProps {
  mode: TreeMode;
  introTimeRef: MutableRefObject<number>;
  mediaItems: MediaItem[];
  lazyVideos?: boolean;
  selectedCardIndex: number | null;
  onSelectCard: (idx: number | null) => void;
  onPhotoProgress?: (p: { done: number; total: number; okCount: number }) => void;
}

interface SpotlightSlot {
  cardIndex: number;
  startTime: number;
  duration: number;
  peakScale: number;
  nextReadyOffset: number;
}

const lookTarget = new THREE.Vector3();
const tmpTreePos = new THREE.Vector3();
const tmpChaosPos = new THREE.Vector3();
const tmpCamLocal = new THREE.Vector3();
const tmpBasePos = new THREE.Vector3();
const tmpToCam = new THREE.Vector3();
const tmpEnlargedPos = new THREE.Vector3();

export function PhotoOrnaments({
  mode,
  introTimeRef,
  mediaItems,
  lazyVideos = false,
  selectedCardIndex,
  onSelectCard,
  onPhotoProgress,
}: PhotoOrnamentsProps) {
  const entries = useDynamicMediaTextures(mediaItems, lazyVideos, onPhotoProgress);
  const groupRef = useRef<THREE.Group>(null);
  const chaosBlendRef = useRef(0);
  const count = TREE_CONFIG.counts.ornaments;

  const [activeVideoOverlay, setActiveVideoOverlay] = useState<{
    cardIndex: number;
    texture: THREE.VideoTexture;
  } | null>(null);
  const lazyPlayerRef = useRef<{
    video: HTMLVideoElement;
    texture: THREE.VideoTexture;
  } | null>(null);

  const spotlightsRef = useRef<SpotlightSlot[]>([
    { cardIndex: -1, startTime: -999, duration: 5.0, peakScale: 1.5, nextReadyOffset: 0.4 },
    { cardIndex: -1, startTime: -999, duration: 5.0, peakScale: 1.48, nextReadyOffset: 2.0 },
    { cardIndex: -1, startTime: -999, duration: 5.0, peakScale: 1.52, nextReadyOffset: 3.6 },
  ]);
  const galleryStartElapsedRef = useRef<number | null>(null);
  const cardFocusRef = useRef<Float32Array>(new Float32Array(count));
  const cardSelectRef = useRef<Float32Array>(new Float32Array(count));

  useEffect(() => {
    if (!lazyVideos || selectedCardIndex === null || entries.length === 0) {
      if (lazyPlayerRef.current) {
        lazyPlayerRef.current.video.pause();
      }
      setActiveVideoOverlay(null);
      return;
    }

    const entry = entries[selectedCardIndex % entries.length];
    if (!entry || entry.item.kind !== 'video' || !entry.item.url) {
      if (lazyPlayerRef.current) {
        lazyPlayerRef.current.video.pause();
      }
      setActiveVideoOverlay(null);
      return;
    }

    let player = lazyPlayerRef.current;
    if (!player) {
      const video = document.createElement('video');
      video.crossOrigin = 'anonymous';
      video.loop = true;
      video.muted = true;
      video.playsInline = true;
      video.setAttribute('playsinline', '');
      video.setAttribute('webkit-playsinline', '');
      video.setAttribute('x5-playsinline', 'true');
      video.setAttribute('x5-video-player-type', 'h5');
      video.preload = 'auto';

      const texture = new THREE.VideoTexture(video);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.generateMipmaps = false;

      player = { video, texture };
      lazyPlayerRef.current = player;
    }

    let cancelled = false;
    const { video, texture } = player;
    const entryUrl = entry.item.url;

    const activate = () => {
      if (cancelled) return;
      setActiveVideoOverlay({ cardIndex: selectedCardIndex, texture });
    };

    if (video.readyState >= 2 && video.dataset.loadedUrl === entryUrl) {
      activate();
    } else {
      setActiveVideoOverlay(null);
      video.dataset.loadedUrl = entryUrl;
      loadVideoWithRetry(video, entryUrl).then(({ ok }) => {
        if (cancelled || !ok) return;
        activate();
        video.play().catch(() => {});
      });
    }

    return () => {
      cancelled = true;
      video.removeEventListener('loadeddata', activate);
    };
  }, [lazyVideos, selectedCardIndex, entries]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
      const player = lazyPlayerRef.current;
      if (player) {
        player.video.pause();
        player.video.removeAttribute('src');
        player.video.load();
        player.texture.dispose();
        lazyPlayerRef.current = null;
      }
    };
  }, []);

  const unitPlane = useMemo(() => new THREE.PlaneGeometry(1, 1), []);

  const cards = useMemo(() => {
    const rand = createSeededRandom(12252026);
    const h = TREE_CONFIG.tree.height;
    return Array.from({ length: count }, (_, i) => {
      const u = (i + 0.5) / count;
      const normY = 0.10 + 0.76 * (0.45 * u + 0.55 * (1 - Math.sqrt(1 - u)));
      const y = normY * h - h / 2;
      const theta = i * 2.399963 + (rand() - 0.5) * 0.12;
      const r = getTreeEnvelopeRadius(normY, theta) + 0.78;

      const targetPos = new THREE.Vector3(r * Math.cos(theta), y, r * Math.sin(theta));
      const innerPos = new THREE.Vector3(
        r * 0.72 * Math.cos(theta),
        y,
        r * 0.72 * Math.sin(theta)
      );
      const radialLen = Math.max(0.001, Math.hypot(targetPos.x, targetPos.z));

      const ring = i % 2;
      const chaosR = ring === 0 ? 19.5 + rand() * 3.5 : 28.5 + rand() * 4.5;
      const chaosTheta = (i / count) * Math.PI * 2 + ring * 0.35;
      const chaosY = -6.5 + (i / Math.max(1, count - 1)) * 19.0 + (rand() - 0.5) * 1.4;
      const chaosOrbitSpeed = ring === 0 ? 0.05 : -0.035;

      const isFeatured = i % 6 === 0;
      const baseScale = isFeatured ? 1.16 : 0.88 + rand() * 0.22;

      return {
        normY,
        targetPos,
        innerPos,
        radialDirX: targetPos.x / radialLen,
        radialDirZ: targetPos.z / radialLen,
        chaosR,
        chaosTheta,
        chaosY,
        chaosOrbitSpeed,
        baseScale,
        wobbleOffset: rand() * Math.PI * 2,
        wobbleSpeed: 0.55 + rand() * 0.45,
      };
    });
  }, [count]);

  useFrame((state, delta) => {
    const root = groupRef.current;
    if (!root) return;

    const metrics = computeIntroMetrics(introTimeRef.current);
    const targetChaos = mode === 'CHAOS' ? 1 : 0;
    chaosBlendRef.current = MathUtils.damp(chaosBlendRef.current, targetChaos, 2.2, delta);
    const chaosBlend = chaosBlendRef.current;
    const elapsed = state.clock.elapsedTime;

    if (entries.length === 0) return;

    // Manage 3 staggered front-facing breathing spotlight slots in FORMED mode
    const spotlightsActive = mode === 'FORMED' && metrics.upwardGrow > 0.95;
    if (!spotlightsActive) {
      galleryStartElapsedRef.current = null;
      for (const slot of spotlightsRef.current) {
        slot.cardIndex = -1;
      }
    } else {
      if (galleryStartElapsedRef.current === null) {
        galleryStartElapsedRef.current = elapsed;
      }
      const camLen = Math.max(0.001, Math.hypot(state.camera.position.x, state.camera.position.z));
      const camDirX = state.camera.position.x / camLen;
      const camDirZ = state.camera.position.z / camLen;
      const slots = spotlightsRef.current;

      for (let sIdx = 0; sIdx < slots.length; sIdx++) {
        const slot = slots[sIdx];
        const readyToPick =
          slot.cardIndex < 0
            ? elapsed >= galleryStartElapsedRef.current + slot.nextReadyOffset
            : elapsed >= slot.startTime + slot.duration;

        if (!readyToPick) continue;

        const used = new Set<number>();
        if (selectedCardIndex !== null) used.add(selectedCardIndex);
        for (let k = 0; k < slots.length; k++) {
          if (k !== sIdx && slots[k].cardIndex >= 0) used.add(slots[k].cardIndex);
        }

        const collectCandidates = (minDist: number) => {
          const list: number[] = [];
          for (let cIdx = 0; cIdx < count; cIdx++) {
            if (used.has(cIdx)) continue;
            const c = cards[cIdx];
            const dot = c.radialDirX * camDirX + c.radialDirZ * camDirZ;
            if (dot <= 0.25) continue;
            let farEnough = true;
            for (const otherIdx of used) {
              if (c.targetPos.distanceTo(cards[otherIdx].targetPos) < minDist) {
                farEnough = false;
                break;
              }
            }
            if (farEnough) list.push(cIdx);
          }
          return list;
        };

        let candidates = collectCandidates(4.5);
        if (candidates.length === 0) candidates = collectCandidates(0);

        if (candidates.length > 0) {
          const weighted: number[] = [];
          for (const cIdx of candidates) {
            const entry = entries[cIdx % entries.length];
            const reps = entry?.item.kind === 'image' ? 3 : 1;
            for (let r = 0; r < reps; r++) weighted.push(cIdx);
          }
          const chosen = weighted[Math.floor(Math.random() * weighted.length)];
          slot.cardIndex = chosen;
          slot.startTime = elapsed + 0.15;
          slot.duration = 4.6 + Math.random() * 1.2;
          slot.peakScale = 1.44 + Math.random() * 0.14;
        }
      }
    }

    tmpCamLocal.set(
      state.camera.position.x,
      state.camera.position.y - TREE_CONFIG.tree.yOffset,
      state.camera.position.z
    );

    for (let i = 0; i < root.children.length; i++) {
      const cardGroup = root.children[i];
      const item = cards[i];
      const entry = entries[i % entries.length];
      const videoBoost = entry?.item.kind === 'video' ? 1.14 : 1.0;

      const unfurl = smoothstep(
        item.normY * 0.54 + 0.06,
        item.normY * 0.54 + 0.36,
        metrics.upwardGrow
      );
      cardGroup.visible = unfurl > 0.005;
      if (!cardGroup.visible) continue;

      let targetFocus = 0;
      let peakScale = 1.48;
      if (spotlightsActive && selectedCardIndex !== i) {
        for (const slot of spotlightsRef.current) {
          if (slot.cardIndex === i && elapsed >= slot.startTime && elapsed <= slot.startTime + slot.duration) {
            const prog = clamp01((elapsed - slot.startTime) / slot.duration);
            const rise = smootherstep(0.0, 0.34, prog);
            const fall = 1 - smootherstep(0.62, 1.0, prog);
            targetFocus = rise * fall;
            peakScale = slot.peakScale;
            break;
          }
        }
      }
      const focus = MathUtils.damp(cardFocusRef.current[i], targetFocus, 5.5, delta);
      cardFocusRef.current[i] = focus;

      const isSelected = selectedCardIndex === i && mode !== 'INTRO';
      const selBlend = MathUtils.damp(cardSelectRef.current[i], isSelected ? 1 : 0, 7.0, delta);
      cardSelectRef.current[i] = selBlend;

      tmpTreePos.lerpVectors(item.innerPos, item.targetPos, unfurl);
      tmpTreePos.x += item.radialDirX * 1.75 * focus;
      tmpTreePos.z += item.radialDirZ * 1.75 * focus;

      if (chaosBlend > 0.001) {
        const th = item.chaosTheta + elapsed * item.chaosOrbitSpeed;
        const bob = Math.sin(elapsed * 0.9 + item.wobbleOffset) * 0.45;
        tmpChaosPos.set(
          item.chaosR * Math.cos(th),
          item.chaosY + bob,
          item.chaosR * Math.sin(th)
        );
        tmpBasePos.lerpVectors(tmpTreePos, tmpChaosPos, chaosBlend);
      } else {
        tmpBasePos.copy(tmpTreePos);
      }

      const focusScale = 1 + (peakScale - 1) * focus * (1 - chaosBlend);
      const baseScaleVal = item.baseScale * videoBoost * unfurl * (1 + chaosBlend * 0.25) * focusScale;

      if (selBlend > 0.001) {
        tmpToCam.subVectors(tmpCamLocal, tmpBasePos);
        const distToCam = Math.max(0.001, tmpToCam.length());
        tmpToCam.divideScalar(distToCam);

        const camLen = Math.max(0.001, tmpCamLocal.length());
        const proj =
          (tmpBasePos.x * tmpCamLocal.x +
            tmpBasePos.y * tmpCamLocal.y +
            tmpBasePos.z * tmpCamLocal.z) /
          camLen;
        const pullDist = Math.max(0, Math.min(distToCam - 12, Math.max(4.5, 12.2 - proj)));
        tmpEnlargedPos.copy(tmpBasePos).addScaledVector(tmpToCam, pullDist);
        cardGroup.position.lerpVectors(tmpBasePos, tmpEnlargedPos, selBlend);

        const enlargedDist = Math.max(8, distToCam - pullDist);
        const fovDeg = (state.camera as THREE.PerspectiveCamera).fov ?? TREE_CONFIG.camera.fov;
        const viewAspect = state.size.width / Math.max(1, state.size.height);
        const isPortrait = viewAspect < 1.0;
        const visH = 2 * enlargedDist * Math.tan(THREE.MathUtils.degToRad(fovDeg) * 0.5);
        const visW = visH * viewAspect;
        const dims = getPolaroidDimensions(entry.aspect);
        const cardArea = Math.max(0.5, dims.borderW * dims.borderH);
        const targetAreaFrac = isPortrait ? 0.105 : 0.095;
        const maxHFrac = isPortrait ? 0.30 : 0.42;
        const maxWFrac = isPortrait ? 0.48 : 0.34;
        const areaScale = Math.sqrt((targetAreaFrac * visW * visH) / cardArea);
        const maxHScale = (maxHFrac * visH) / Math.max(0.2, dims.borderH);
        const maxWScale = (maxWFrac * visW) / Math.max(0.2, dims.borderW);
        const enlargedScale = Math.min(areaScale, maxHScale, maxWScale);
        cardGroup.scale.setScalar(MathUtils.lerp(baseScaleVal, enlargedScale, selBlend));
      } else {
        cardGroup.position.copy(tmpBasePos);
        cardGroup.scale.setScalar(baseScaleVal);
      }

      lookTarget.set(tmpBasePos.x * 2.18, tmpBasePos.y + 0.36, tmpBasePos.z * 2.18);
      if (chaosBlend < 0.5) {
        lookTarget.lerp(tmpCamLocal, (0.24 + 0.30 * focus) * (1 - chaosBlend));
      }
      cardGroup.lookAt(lookTarget);

      const swayAmp = (0.035 + chaosBlend * 0.025) * (1 - 0.65 * focus) * (1 - selBlend);
      cardGroup.rotation.x += Math.sin(elapsed * item.wobbleSpeed + item.wobbleOffset) * swayAmp;
      cardGroup.rotation.z += Math.cos(elapsed * item.wobbleSpeed * 0.8 + item.wobbleOffset) * swayAmp;
      if (selBlend > 0.001) {
        cardGroup.quaternion.slerp(state.camera.quaternion, selBlend);
      }
    }
  });

  const handleCardClick = (e: ThreeEvent<MouseEvent>, idx: number) => {
    if (e.delta > 8 || mode === 'INTRO' || entries.length === 0) return;
    const entry = entries[idx % entries.length];
    if (!entry.item.url) return;
    e.stopPropagation();
    onSelectCard(idx);
  };

  // 空列表：不渲染任何卡片或占位
  if (mediaItems.length === 0) {
    return <group ref={groupRef} />;
  }

  return (
    <group ref={groupRef}>
      {cards.map((_, i) => {
        const entry = entries[i % entries.length];
        if (!entry) return null;
        const cardTex =
          activeVideoOverlay?.cardIndex === i ? activeVideoOverlay.texture : entry.texture;
        const isVideo = entry.item.kind === 'video';
        const { photoW, photoH, borderW, borderH, borderOffsetY } = getPolaroidDimensions(
          entry.aspect
        );
        // 香槟金 / 暖象牙白卡框，去除旧冷白边配色
        const frameColor = isVideo ? SKY_THEME.champagne : SKY_THEME.ivory;
        const frameEmissive = isVideo ? SKY_THEME.champagne : SKY_THEME.ivory;
        const frameEmissiveIntensity = isVideo ? 0.22 : 0.14;

        return (
          <group
            key={i}
            visible={false}
            onClick={(e) => handleCardClick(e, i)}
            onPointerOver={(e) => {
              if (mode === 'INTRO') return;
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto';
            }}
          >
            {/* Front face */}
            <group position={[0, 0, 0.018]}>
              <mesh geometry={unitPlane} scale={[photoW, photoH, 1]}>
                <meshStandardMaterial
                  map={cardTex}
                  color="#d8d4cc"
                  roughness={0.88}
                  metalness={0}
                  emissive="#ffffff"
                  emissiveMap={cardTex}
                  emissiveIntensity={0.44}
                  side={THREE.FrontSide}
                />
              </mesh>
              <mesh
                geometry={unitPlane}
                position={[0, borderOffsetY, -0.006]}
                scale={[borderW, borderH, 1]}
              >
                <meshStandardMaterial
                  color={frameColor}
                  emissive={frameEmissive}
                  emissiveIntensity={frameEmissiveIntensity}
                  roughness={0.76}
                  metalness={isVideo ? 0.12 : 0.04}
                  side={THREE.FrontSide}
                />
              </mesh>
              <mesh
                geometry={unitPlane}
                position={[0, borderOffsetY, -0.012]}
                scale={[borderW + 0.05, borderH + 0.05, 1]}
              >
                <meshStandardMaterial
                  color={SKY_THEME.gold}
                  emissive={SKY_THEME.gold}
                  emissiveIntensity={0.28}
                  roughness={0.28}
                  metalness={0.72}
                  side={THREE.FrontSide}
                />
              </mesh>
            </group>
            {/* Back face */}
            <group position={[0, 0, -0.018]} rotation={[0, Math.PI, 0]}>
              <mesh geometry={unitPlane} scale={[photoW, photoH, 1]}>
                <meshStandardMaterial
                  map={cardTex}
                  color="#d8d4cc"
                  roughness={0.88}
                  metalness={0}
                  emissive="#ffffff"
                  emissiveMap={cardTex}
                  emissiveIntensity={0.44}
                  side={THREE.FrontSide}
                />
              </mesh>
              <mesh
                geometry={unitPlane}
                position={[0, borderOffsetY, -0.006]}
                scale={[borderW, borderH, 1]}
              >
                <meshStandardMaterial
                  color={frameColor}
                  emissive={frameEmissive}
                  emissiveIntensity={frameEmissiveIntensity}
                  roughness={0.76}
                  metalness={isVideo ? 0.12 : 0.04}
                  side={THREE.FrontSide}
                />
              </mesh>
              <mesh
                geometry={unitPlane}
                position={[0, borderOffsetY, -0.012]}
                scale={[borderW + 0.05, borderH + 0.05, 1]}
              >
                <meshStandardMaterial
                  color={SKY_THEME.gold}
                  emissive={SKY_THEME.gold}
                  emissiveIntensity={0.28}
                  roughness={0.28}
                  metalness={0.72}
                  side={THREE.FrontSide}
                />
              </mesh>
            </group>
          </group>
        );
      })}
    </group>
  );
}
