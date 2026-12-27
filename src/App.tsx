import { useCallback, useEffect, useRef, useState, type ChangeEvent, type MutableRefObject } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Environment, Lightformer, PerspectiveCamera } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { defaultMediaItems, backgroundVideoItems, type MediaItem } from 'virtual:photo-manifest';
import {
  QUALITY_PROFILES,
  TREE_CONFIG,
  detectIsMobileDevice,
  type QualityPreset,
  type ResolvedQuality,
  type TreeMode,
} from './config/treeConfig';
import { SKY_BOOT_ASSETS, SKY_HERO_URL, SKY_ORIGINAL_URL } from './config/skyAssets';
import { CosmicBackdrop } from './components/CosmicBackdrop';
import { WarmWinterVideoBackdrop } from './components/WarmWinterVideoBackdrop';
import { CosmicGenesisFX } from './components/CosmicGenesisFX';
import { TreeFoliage } from './components/TreeFoliage';
import { OpticalFlares } from './components/OpticalFlares';
import { TopStar } from './components/TopStar';
import { FairyLights, ChristmasElements, TreeBaseGifts } from './components/TreeDecorations';
import { PhotoOrnaments } from './components/PhotoOrnaments';
import { CameraDirector } from './components/CameraDirector';
import { GestureController } from './components/GestureController';
import {
  loadMediaSlot,
  saveMediaSlot,
  type StoredMediaRecord,
} from './utils/localMediaStore';
import {
  exportAndShareGiftBox,
  parseGiftBoxFile,
  type GiftBoxMediaFile,
} from './utils/giftBox';
import { WishStars, type WishItem } from './components/WishStars';
import { BlessingBurst } from './components/BlessingBurst';
import { WishEditor } from './components/WishEditor';
import { startMusicBox, stopMusicBox } from './utils/musicBox';
import { composePoster } from './utils/poster';

const WISH_STORAGE_KEY = 'sky-season-wish-stars-v1';
const MAX_WISHES = 12;
const WISH_MAX_CHARS = 24;
const DEFAULT_WISHES: WishItem[] = [
  { id: 'seed-1', text: '一路有光 · 所遇皆星河' },
  { id: 'seed-2', text: '愿你在云野遇见温柔' },
  { id: 'seed-3', text: '愿所有等待都有回音' },
  { id: 'seed-4', text: '愿每一次牵手都不落空' },
  { id: 'seed-5', text: '光落在你肩上 · 岁岁常安' },
  { id: 'seed-6', text: '愿蜡烛常亮 · 好友常在' },
  { id: 'seed-7', text: '霞谷的风会记得你' },
  { id: 'seed-8', text: '愿我们终在星空下重逢' },
];
const LEGACY_SEED_TEXTS = DEFAULT_WISHES.slice(0, 3).map((w) => w.text);

const BOOT_TOTAL = SKY_BOOT_ASSETS.length;

function makeWishId() {
  return `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function loadWishes(): WishItem[] {
  try {
    const raw = window.localStorage.getItem(WISH_STORAGE_KEY);
    if (!raw) return DEFAULT_WISHES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const list = parsed
        .filter((it) => it && typeof it.text === 'string' && it.text.trim().length > 0)
        .slice(0, MAX_WISHES)
        .map((it, i) => ({
          id: typeof it.id === 'string' ? it.id : `w-${Date.now()}-${i}`,
          text: String(it.text).trim().slice(0, WISH_MAX_CHARS),
        }));
      if (list.length === 0) return DEFAULT_WISHES;
      // 旧版本只存了 3 条默认星愿时，自动升级到完整默认清单（不覆盖用户自定义内容）
      const legacyIds = list.map((w) => w.id).join(',');
      const legacyTexts = list.map((w) => w.text);
      const isLegacySeeds =
        legacyIds === 'seed-1,seed-2,seed-3' &&
        legacyTexts.length === LEGACY_SEED_TEXTS.length &&
        legacyTexts.every((t, i) => t === LEGACY_SEED_TEXTS[i]);
      if (isLegacySeeds) return DEFAULT_WISHES;
      return list;
    }
  } catch {
    // 无痕模式 / 禁用存储时退回默认星愿
  }
  return DEFAULT_WISHES;
}

/**
 * 单张星火素材预加载：首轮有限次退避重试；首轮用尽后转入后台每 4.5s 静默重试，
 * 不阻塞进入星河。settled 回调无论成功失败都会触发一次，用于驱动进度。
 */
function preloadBootAsset(url: string, onSettled: (ok: boolean) => void): void {
  let attempts = 0;
  const maxFirstRound = 3;

  const run = () => {
    const img = new Image();
    let done = false;
    const finish = (ok: boolean) => {
      if (done) return;
      done = true;
      onSettled(ok);
    };
    img.onload = () => finish(true);
    img.onerror = () => {
      attempts += 1;
      if (attempts <= maxFirstRound) {
        const delay = Math.min(4000, 300 * Math.pow(1.7, attempts));
        window.setTimeout(run, delay);
      } else {
        // 后台静默重试：失败不影响首屏进度与进入流程
        const backgroundRetry = () => {
          const bg = new Image();
          bg.onload = () => undefined;
          bg.onerror = () => window.setTimeout(backgroundRetry, 4500);
          bg.src = url;
        };
        window.setTimeout(backgroundRetry, 4500);
        finish(false);
      }
    };
    img.src = url;
  };
  run();
}

/** 把当前 WebGL 画布帧导出为 PNG dataURL——必须在 gl.render 之后同一任务内取帧 */
function FrameCapture({ grabRef }: { grabRef: MutableRefObject<(() => string) | null> }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    grabRef.current = () => {
      gl.render(scene, camera);
      return gl.domElement.toDataURL('image/png');
    };
    return () => {
      grabRef.current = null;
    };
  }, [gl, scene, camera, grabRef]);
  return null;
}

interface SceneProps {
  mode: TreeMode;
  quality: ResolvedQuality;
  lite: boolean;
  introTimeRef: MutableRefObject<number>;
  freezeIntro: boolean;
  rotationSpeed: number;
  pitchSpeed: number;
  mediaItems: MediaItem[];
  bgMediaItems: MediaItem[];
  bgVideoEnabled: boolean;
  selectedCardIndex: number | null;
  wishes: WishItem[];
  frameGrabRef: MutableRefObject<(() => string) | null>;
  onIntroComplete: () => void;
  onSelectCard: (idx: number | null) => void;
  onPhotoProgress: (p: { done: number; total: number; okCount: number }) => void;
}

function SkySeasonExperience({
  mode,
  quality,
  lite,
  introTimeRef,
  freezeIntro,
  rotationSpeed,
  pitchSpeed,
  mediaItems,
  bgMediaItems,
  bgVideoEnabled,
  selectedCardIndex,
  wishes,
  frameGrabRef,
  onIntroComplete,
  onSelectCard,
  onPhotoProgress,
}: SceneProps) {
  return (
    <>
      <PerspectiveCamera
        makeDefault
        position={[
          TREE_CONFIG.camera.heroPos.x,
          TREE_CONFIG.camera.heroPos.y,
          TREE_CONFIG.camera.heroPos.z,
        ]}
        fov={TREE_CONFIG.camera.fov}
        near={0.2}
        far={420}
      />

      <CameraDirector
        mode={mode}
        introTimeRef={introTimeRef}
        freezeIntro={freezeIntro}
        pauseAutoRotate={selectedCardIndex !== null}
        rotationSpeed={rotationSpeed}
        pitchSpeed={pitchSpeed}
        onIntroComplete={onIntroComplete}
      />

      <CosmicBackdrop introTimeRef={introTimeRef} quality={quality} />
      <WarmWinterVideoBackdrop
        introTimeRef={introTimeRef}
        videos={bgMediaItems}
        enabled={bgVideoEnabled}
      />
      {/* Procedural offline-safe cosmic studio reflections: zero CDN stall, warm gold sheen */}
      <Environment resolution={256} frames={1}>
        <Lightformer form="ring" intensity={2.2} color="#fff2db" scale={18} position={[0, 14, 8]} target={[0, 0, 0]} />
        <Lightformer form="circle" intensity={1.6} color="#ffc9a8" scale={12} position={[-18, 8, -10]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.7} color="#ffe6b5" scale={[24, 6, 1]} position={[14, -6, 16]} target={[0, 0, 0]} />
      </Environment>

      <ambientLight intensity={0.62} color="#5a3a3a" />
      <pointLight position={[28, 26, 28]} intensity={95} color="#ffebd0" />
      <pointLight position={[-28, 14, -22]} intensity={58} color="#ffb9a8" />
      <pointLight position={[0, -14, 18]} intensity={48} color="#ffd59e" />

      {/* Unified tree group: genesis FX, sculpted foliage, flares, lights, ornaments, gifts, memories & orb */}
      <group position={[0, TREE_CONFIG.tree.yOffset, 0]}>
        <CosmicGenesisFX mode={mode} introTimeRef={introTimeRef} />
        <TreeFoliage mode={mode} introTimeRef={introTimeRef} quality={quality} />
        <OpticalFlares mode={mode} introTimeRef={introTimeRef} />
        <FairyLights mode={mode} introTimeRef={introTimeRef} />
        <ChristmasElements mode={mode} introTimeRef={introTimeRef} />
        <TreeBaseGifts mode={mode} introTimeRef={introTimeRef} />
        <PhotoOrnaments
          mode={mode}
          introTimeRef={introTimeRef}
          mediaItems={mediaItems}
          lazyVideos={quality === 'smooth'}
          selectedCardIndex={selectedCardIndex}
          onSelectCard={onSelectCard}
          onPhotoProgress={onPhotoProgress}
        />
        <WishStars mode={mode} wishes={wishes} />
        <TopStar mode={mode} introTimeRef={introTimeRef} />
      </group>

      <FrameCapture grabRef={frameGrabRef} />

      {/* 省电模式跳过后期泛光，直接输出；否则使用辉光 + 暗角电影后期 */}
      {!lite && (
        <EffectComposer
          key={quality}
          frameBufferType={quality === 'smooth' ? THREE.HalfFloatType : THREE.FloatType}
          multisampling={0}
        >
          <Bloom
            luminanceThreshold={0.76}
            luminanceSmoothing={0.38}
            intensity={0.82}
            radius={0.58}
            mipmapBlur
          />
          <Vignette eskil={false} offset={0.22} darkness={0.76} />
        </EffectComposer>
      )}
    </>
  );
}

function getInitialParams() {
  const params = new URLSearchParams(window.location.search);
  const clean = params.get('clean') === '1';
  const skipIntro = params.get('skipIntro') === '1';
  const freeze = params.get('freeze') === '1';
  const lite = params.get('lite') === '1';
  const seekRaw = params.get('t');
  const seekTime = seekRaw !== null ? Number.parseFloat(seekRaw) : NaN;
  return {
    clean,
    skipIntro,
    freeze,
    lite,
    seekTime: Number.isFinite(seekTime) && seekTime >= 0 ? seekTime : null,
  };
}

export default function App() {
  const initParams = useRef(getInitialParams()).current;
  const [mode, setMode] = useState<TreeMode>(() => {
    if (initParams.skipIntro) return 'FORMED';
    if (initParams.seekTime !== null && initParams.seekTime >= TREE_CONFIG.intro.totalDuration) {
      return 'FORMED';
    }
    return 'INTRO';
  });

  const introTimeRef = useRef<number>(
    initParams.skipIntro
      ? TREE_CONFIG.intro.totalDuration + 3.0
      : initParams.seekTime !== null
        ? initParams.seekTime
        : 0
  );

  const [mediaItems, setMediaItems] = useState<MediaItem[]>(defaultMediaItems);
  const uploadedBlobUrlsRef = useRef<string[]>([]);
  const [bgMediaItems, setBgMediaItems] = useState<MediaItem[]>(backgroundVideoItems);
  const uploadedBgBlobUrlsRef = useRef<string[]>([]);
  const customTreeFilesRef = useRef<GiftBoxMediaFile[]>([]);
  const customBgFilesRef = useRef<GiftBoxMediaFile[]>([]);
  const [hasCustomMedia, setHasCustomMedia] = useState(false);
  const [giftBusy, setGiftBusy] = useState(false);
  const [giftStatus, setGiftStatus] = useState('');
  // 许愿星 / 音乐盒 / 贺卡 状态
  const [wishes, setWishes] = useState<WishItem[]>(() => loadWishes());
  const [wishEditorOpen, setWishEditorOpen] = useState(false);
  const [burstNonce, setBurstNonce] = useState(0);
  const [musicOn, setMusicOn] = useState(false);
  const musicOnRef = useRef(false);
  const [posterBusy, setPosterBusy] = useState(false);
  const [posterStatus, setPosterStatus] = useState('');
  const frameGrabRef = useRef<(() => string) | null>(null);
  const [selectedCardIndex, setSelectedCardIndex] = useState<number | null>(null);
  const [isMobile, setIsMobile] = useState(() => detectIsMobileDevice());
  const [liteMode, setLiteMode] = useState(initParams.lite);
  const [qualityPreset, setQualityPreset] = useState<QualityPreset>('auto');
  const resolvedQuality: ResolvedQuality = liteMode
    ? 'smooth'
    : qualityPreset === 'auto'
      ? isMobile
        ? 'smooth'
        : 'high'
      : qualityPreset;
  const [gestureEnabled, setGestureEnabled] = useState(false);
  const [debugMode, setDebugMode] = useState(false);
  const [aiStatus, setAiStatus] = useState('手势未开启');
  const [bgVideoEnabled, setBgVideoEnabled] = useState(true);
  const [panelOpen, setPanelOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [rotationSpeed, setRotationSpeed] = useState(0);
  const [pitchSpeed, setPitchSpeed] = useState(0);
  const [hudHidden, setHudHidden] = useState(initParams.clean);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bgFileInputRef = useRef<HTMLInputElement>(null);
  const giftBoxInputRef = useRef<HTMLInputElement>(null);

  // 首屏加载门：预加载 33 项星火素材（主视觉 + 光之翼 + 31 枚季节印记）。
  // 未就绪前 Canvas 冻结、开场动画与破屏祝福不激活；遮罩卸载 120ms 后再启动 3D 渲染循环。
  const bootGateRequired = !initParams.skipIntro && initParams.seekTime === null;
  const [bootReady, setBootReady] = useState(() => !bootGateRequired);
  const bootReadyRef = useRef(!bootGateRequired);
  const [sceneStarted, setSceneStarted] = useState(() => !bootGateRequired);
  const [bootDone, setBootDone] = useState(0);
  const [bootOk, setBootOk] = useState(0);
  const [bootDisplayDone, setBootDisplayDone] = useState(0);

  const enterExperience = useCallback(() => {
    if (bootReadyRef.current) return;
    bootReadyRef.current = true;
    setBootReady(true);
  }, []);

  const bootTapGuardRef = useRef(0);
  const handleBootSkip = useCallback(() => {
    // 遮罩在 pointerdown 瞬间卸载，抬手时浏览器可能把同一次触摸的 ghost click 落到画布上；
    // 记录跳过关卡时间，短暂忽略卡片选择，避免误触打开回忆卡片。
    bootTapGuardRef.current = performance.now();
    enterExperience();
  }, [enterExperience]);

  useEffect(() => {
    if (!bootGateRequired) return;
    if (!bootReady) {
      setSceneStarted(false);
      return;
    }
    // 先让加载遮罩立即从 DOM 消失、露出破屏祝福首帧，下一拍再启动 3D 渲染循环，
    // 避免 WebGL 首帧编译卡住主线程导致遮罩迟迟不消失。
    const timer = window.setTimeout(() => setSceneStarted(true), 120);
    return () => window.clearTimeout(timer);
  }, [bootGateRequired, bootReady]);

  const handlePhotoProgress = useCallback(() => {
    // 上传回忆的加载骨架与重试由 PhotoOrnaments 自行处理，不阻塞首屏加载门。
  }, []);

  useEffect(() => {
    if (!bootGateRequired) return;
    let cancelled = false;
    let settled = 0;
    SKY_BOOT_ASSETS.forEach((url) => {
      preloadBootAsset(url, (ok) => {
        if (cancelled) return;
        settled += 1;
        setBootDone(settled);
        if (ok) {
          setBootOk((n) => n + 1);
        }
      });
    });
    // 极端弱网兜底：最多等 10 秒，随后自动进入星河，未就绪星火由后台继续静默重试。
    const capTimer = window.setTimeout(() => enterExperience(), 10_000);
    return () => {
      cancelled = true;
      window.clearTimeout(capTimer);
    };
  }, [bootGateRequired, enterExperience]);

  // 显示用进度平滑递增，避免素材几十毫秒内同时就绪导致进度条一闪而过。
  useEffect(() => {
    if (!bootGateRequired || bootReady) return;
    if (bootDisplayDone >= bootDone) return;
    const timer = window.setTimeout(() => {
      setBootDisplayDone((d) => Math.min(bootDone, d + 1));
    }, 55);
    return () => window.clearTimeout(timer);
  }, [bootGateRequired, bootReady, bootDisplayDone, bootDone]);

  useEffect(() => {
    if (!bootGateRequired || bootReady) return;
    if (bootDone >= BOOT_TOTAL && bootDisplayDone >= BOOT_TOTAL) {
      // 让用户看清就绪状态后再自动进入开场
      const autoTimer = window.setTimeout(() => enterExperience(), 420);
      return () => window.clearTimeout(autoTimer);
    }
  }, [bootGateRequired, bootReady, bootDone, bootDisplayDone, enterExperience]);

  useEffect(() => {
    const onResize = () => setIsMobile(detectIsMobileDevice());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // 首次用户手势：若音乐未开启则尝试自动启动；被浏览器自动播放策略拦截则保持关闭，不报错。
  useEffect(() => {
    const onPointer = () => {
      if (musicOnRef.current) return;
      startMusicBox()
        .then(() => {
          if (musicOnRef.current) return;
          musicOnRef.current = true;
          setMusicOn(true);
        })
        .catch(() => undefined);
    };
    window.addEventListener('pointerdown', onPointer);
    return () => window.removeEventListener('pointerdown', onPointer);
  }, []);

  const handleCycleQuality = useCallback(() => {
    setQualityPreset((prev) => (prev === 'auto' ? 'smooth' : prev === 'smooth' ? 'high' : 'auto'));
  }, []);

  const handleSelectCard = useCallback((idx: number | null) => {
    if (performance.now() - bootTapGuardRef.current < 650) return;
    setSelectedCardIndex((prev) => (idx === null || prev === idx ? null : idx));
  }, []);

  const handleIntroComplete = useCallback(() => {
    setMode('FORMED');
  }, []);

  const handleReplayIntro = useCallback(() => {
    setSelectedCardIndex(null);
    introTimeRef.current = 0;
    setBurstNonce((n) => n + 1);
    setMode('INTRO');
  }, []);

  const handleToggleDisperse = useCallback(() => {
    setSelectedCardIndex(null);
    if (mode === 'INTRO') {
      introTimeRef.current = TREE_CONFIG.intro.totalDuration + 2.0;
      setMode('FORMED');
      return;
    }
    setMode((prev) => (prev === 'CHAOS' ? 'FORMED' : 'CHAOS'));
  }, [mode]);

  const handleGestureState = useCallback((next: 'CHAOS' | 'FORMED') => {
    setMode((prev) => (prev === 'INTRO' ? prev : next));
  }, []);

  const handleGestureMove = useCallback((az: number, pol: number) => {
    setRotationSpeed(az);
    setPitchSpeed(pol);
  }, []);

  const handleUploadMedia = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    uploadedBlobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    const { urls, items, storable } = filesToMediaItems(files);
    uploadedBlobUrlsRef.current = urls;
    customTreeFilesRef.current = storable.map((s) => ({
      blob: s.file,
      kind: s.kind,
      label: s.label,
    }));
    setSelectedCardIndex(null);
    setMediaItems(items);
    setHasCustomMedia(true);
    setGiftStatus('');
    saveMediaSlot('tree', storable).catch(() => {});
    e.target.value = '';
  }, []);

  const handleUploadBackdrop = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    uploadedBgBlobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    const { urls, items, storable } = filesToMediaItems(files);
    uploadedBgBlobUrlsRef.current = urls;
    customBgFilesRef.current = storable.map((s) => ({
      blob: s.file,
      kind: s.kind,
      label: s.label,
    }));
    setBgMediaItems(items);
    setBgVideoEnabled(true);
    setHasCustomMedia(true);
    setGiftStatus('');
    saveMediaSlot('backdrop', storable).catch(() => {});
    e.target.value = '';
  }, []);

  const handleClearMemories = useCallback(() => {
    uploadedBlobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    uploadedBgBlobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    uploadedBlobUrlsRef.current = [];
    uploadedBgBlobUrlsRef.current = [];
    customTreeFilesRef.current = [];
    customBgFilesRef.current = [];
    setSelectedCardIndex(null);
    setMediaItems([]);
    setBgMediaItems([]);
    setHasCustomMedia(false);
    setGiftStatus('');
  }, []);

  const handleExportGiftBox = useCallback(async () => {
    if (giftBusy) return;
    const treeFiles = customTreeFilesRef.current;
    const backdropFiles = customBgFilesRef.current;
    if (treeFiles.length === 0 && backdropFiles.length === 0) {
      setGiftStatus('请先上传光遇回忆，再导出星愿礼盒');
      return;
    }

    setGiftBusy(true);
    try {
      const res = await exportAndShareGiftBox({
        treeFiles,
        backdropFiles,
        onProgress: (msg) => setGiftStatus(msg),
      });
      const sizeMb = (res.size / (1024 * 1024)).toFixed(1);
      setGiftStatus(
        res.method === 'download'
          ? `已下载星愿礼盒（${sizeMb} MB），发给对方后在 App/网页点导入即可`
          : `已生成星愿礼盒（${sizeMb} MB）并打开分享`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setGiftStatus(`导出失败：${msg}`);
    } finally {
      setGiftBusy(false);
    }
  }, [giftBusy]);

  const handleImportGiftBox = useCallback(async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || giftBusy) return;

    setGiftBusy(true);
    setGiftStatus('正在读取星愿礼盒...');
    try {
      const { treeFiles, backdropFiles } = await parseGiftBoxFile(file);
      if (treeFiles.length > 0) {
        const { urls, items } = recordsToMediaItems(treeFiles);
        uploadedBlobUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
        uploadedBlobUrlsRef.current = urls;
        customTreeFilesRef.current = treeFiles;
        setSelectedCardIndex(null);
        setMediaItems(items);
        saveMediaSlot(
          'tree',
          treeFiles.map((f) => ({ file: f.blob, kind: f.kind, label: f.label }))
        ).catch(() => {});
      }
      if (backdropFiles.length > 0) {
        const { urls, items } = recordsToMediaItems(backdropFiles);
        uploadedBgBlobUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
        uploadedBgBlobUrlsRef.current = urls;
        customBgFilesRef.current = backdropFiles;
        setBgMediaItems(items);
        setBgVideoEnabled(true);
        saveMediaSlot(
          'backdrop',
          backdropFiles.map((f) => ({ file: f.blob, kind: f.kind, label: f.label }))
        ).catch(() => {});
      }
      setHasCustomMedia(true);
      setGiftStatus(
        `已导入星愿礼盒（${treeFiles.length} 回忆 · ${backdropFiles.length} 背景），已自动保存`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setGiftStatus(`导入失败：${msg}`);
    } finally {
      setGiftBusy(false);
    }
  }, [giftBusy]);

  useEffect(() => {
    try {
      const filled = wishes
        .map((w) => ({ ...w, text: w.text.trim().replace(/\s+/g, ' ') }))
        .filter((w) => w.text.length > 0);
      window.localStorage.setItem(WISH_STORAGE_KEY, JSON.stringify(filled));
    } catch {
      // 存储不可用则仅本次会话生效
    }
  }, [wishes]);

  const openWishEditor = useCallback(() => {
    setPanelOpen(false);
    setWishEditorOpen(true);
  }, []);

  const handleChangeWish = useCallback((id: string, text: string) => {
    setWishes((prev) => prev.map((w) => (w.id === id ? { ...w, text } : w)));
  }, []);

  const handleAddWishRow = useCallback((): boolean => {
    if (wishes.length >= MAX_WISHES) return false;
    setWishes((prev) =>
      prev.length >= MAX_WISHES ? prev : [...prev, { id: makeWishId(), text: '' }]
    );
    return true;
  }, [wishes.length]);

  const handleDeleteWish = useCallback((id: string) => {
    setWishes((prev) => prev.filter((w) => w.id !== id));
  }, []);

  const handleResetWishes = useCallback(() => {
    setWishes(DEFAULT_WISHES);
  }, []);

  const handleCloseWishEditor = useCallback(() => {
    setWishes((prev) => {
      const cleaned = prev
        .map((w) => ({ ...w, text: w.text.trim().replace(/\s+/g, ' ') }))
        .filter((w) => w.text.length > 0);
      return cleaned.length > 0 ? cleaned : DEFAULT_WISHES;
    });
    setWishEditorOpen(false);
  }, []);

  const handleCopyWishes = useCallback(async (): Promise<boolean> => {
    const text = wishes
      .map((w) => w.text.trim())
      .filter((t) => t.length > 0)
      .map((t) => `✦ ${t}`)
      .join('\n');
    if (!text) return false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // 无剪贴板权限时走下面的兜底复制
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', 'true');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }, [wishes]);

  const filledWishes = wishes.filter((w) => w.text.trim().length > 0);

  const handleToggleMusic = useCallback(() => {
    setMusicOn((prev) => {
      const next = !prev;
      musicOnRef.current = next;
      if (next) {
        startMusicBox().catch(() => {});
      } else {
        stopMusicBox();
      }
      return next;
    });
  }, []);

  useEffect(() => {
    return () => {
      stopMusicBox();
    };
  }, []);

  const handleSavePoster = useCallback(async () => {
    if (posterBusy) return;
    const grab = frameGrabRef.current;
    if (!grab) {
      setPosterStatus('画面还在准备中，请稍后再试');
      return;
    }
    setPosterBusy(true);
    setPosterStatus('正在生成贺卡...');
    try {
      const shot = grab();
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const dateText = `${now.getFullYear()}.${pad(now.getMonth() + 1)}.${pad(now.getDate())}`;
      const dateFileName = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
      const message = filledWishes.length > 0 ? filledWishes[filledWishes.length - 1].text : DEFAULT_WISHES[0].text;
      const blob = await composePoster(shot, { message, dateText });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `光遇季节星河树-贺卡-${dateFileName}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
      setPosterStatus(`贺卡已保存（${(blob.size / 1024).toFixed(0)} KB PNG）`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setPosterStatus(`贺卡生成失败：${msg}`);
    } finally {
      setPosterBusy(false);
    }
  }, [posterBusy, filledWishes]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [treeRecords, bgRecords] = await Promise.all([
        loadMediaSlot('tree'),
        loadMediaSlot('backdrop'),
      ]);
      if (cancelled) return;

      let restored = false;
      if (treeRecords.length > 0) {
        const { urls, items } = recordsToMediaItems(treeRecords);
        uploadedBlobUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
        uploadedBlobUrlsRef.current = urls;
        customTreeFilesRef.current = treeRecords.map((r) => ({
          blob: r.blob,
          kind: r.kind,
          label: r.label,
        }));
        setMediaItems(items);
        restored = true;
      }

      if (bgRecords.length > 0) {
        const { urls, items } = recordsToMediaItems(bgRecords);
        uploadedBgBlobUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
        uploadedBgBlobUrlsRef.current = urls;
        customBgFilesRef.current = bgRecords.map((r) => ({
          blob: r.blob,
          kind: r.kind,
          label: r.label,
        }));
        setBgMediaItems(items);
        setBgVideoEnabled(true);
        restored = true;
      }

      if (restored) setHasCustomMedia(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      uploadedBlobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      uploadedBgBlobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  // Keyboard shortcuts: R = Replay, Space = Disperse/Assemble, H = hide HUD,
  // Esc = shrink card / close gallery, M = music box, S = save poster
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!bootReadyRef.current) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        if (e.key === 'Escape') (target as HTMLInputElement).blur();
        return;
      }
      if (e.key === 'Escape') {
        setGalleryOpen(false);
        setSelectedCardIndex(null);
      } else if (e.key === 'h' || e.key === 'H') {
        setHudHidden((v) => !v);
      } else if (e.key === 'r' || e.key === 'R') {
        handleReplayIntro();
      } else if (e.key === 'w' || e.key === 'W') {
        setPanelOpen(false);
        setWishEditorOpen(true);
      } else if (e.key === 'm' || e.key === 'M') {
        handleToggleMusic();
      } else if (e.key === 's' || e.key === 'S') {
        void handleSavePoster();
      } else if (e.code === 'Space') {
        e.preventDefault();
        handleToggleDisperse();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleReplayIntro, handleToggleDisperse, handleToggleMusic, handleSavePoster]);

  const isIntro = mode === 'INTRO';
  const bootPct =
    BOOT_TOTAL > 0
      ? Math.min(100, Math.max(0, Math.round((bootDisplayDone / BOOT_TOTAL) * 100)))
      : 0;
  const bootAllDone = bootDone >= BOOT_TOTAL && bootDisplayDone >= BOOT_TOTAL;
  const bootStatusText = bootAllDone
    ? bootOk < BOOT_TOTAL
      ? '部分星火稍后自动点亮，即将进入星河…'
      : '星火已就绪，即将进入星河…'
    : `正在点亮季节星火 ${bootDisplayDone}/${BOOT_TOTAL}…`;
  const memoryImageCount = mediaItems.filter((m) => m.kind === 'image').length;
  const memoryVideoCount = mediaItems.filter((m) => m.kind === 'video').length;
  const qualityLabel =
    qualityPreset === 'auto'
      ? `画质：自动(${resolvedQuality === 'smooth' ? '高清' : '极致'})`
      : qualityPreset === 'smooth'
        ? '画质：标准高清'
        : '画质：极致';

  return (
    <div style={{ width: '100vw', height: '100dvh', backgroundColor: TREE_CONFIG.colors.bg, position: 'relative', overflow: 'hidden', touchAction: 'none' }}>
      <div style={{ width: '100%', height: '100%', position: 'absolute', inset: 0, zIndex: 1 }}>
        {/* 加载门显示期间不挂载 3D 场景：避免 WebGL 首帧编译/几何构建阻塞主线程，拖慢加载进度与遮罩卸载 */}
        {sceneStarted && (
        <Canvas
          frameloop={sceneStarted ? 'always' : 'never'}
          onPointerMissed={() => setSelectedCardIndex(null)}
          dpr={liteMode ? 1 : QUALITY_PROFILES[resolvedQuality].dpr}
          gl={{
            antialias: !liteMode && !isMobile && resolvedQuality === 'high',
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.02,
          }}
        >
          <SkySeasonExperience
            mode={mode}
            quality={resolvedQuality}
            lite={liteMode}
            introTimeRef={introTimeRef}
            freezeIntro={initParams.freeze || !sceneStarted}
            rotationSpeed={rotationSpeed}
            pitchSpeed={pitchSpeed}
            mediaItems={mediaItems}
            bgMediaItems={bgMediaItems}
            bgVideoEnabled={bgVideoEnabled}
            selectedCardIndex={selectedCardIndex}
            wishes={wishes}
            frameGrabRef={frameGrabRef}
            onIntroComplete={handleIntroComplete}
            onSelectCard={handleSelectCard}
            onPhotoProgress={handlePhotoProgress}
          />
        </Canvas>
        )}
      </div>

      <BlessingBurst
        active={bootReady && mode === 'INTRO' && introTimeRef.current < 0.3}
        wishes={wishes}
        nonce={burstNonce}
      />

      {bootGateRequired && !bootReady && (
        <div
          role="status"
          aria-live="polite"
          aria-label={`正在点亮季节星火 ${bootDisplayDone}/${BOOT_TOTAL}`}
          data-boot-loading="1"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            handleBootSkip();
          }}
          onTouchStart={(e) => {
            e.preventDefault();
            e.stopPropagation();
            handleBootSkip();
          }}
          onClick={(e) => {
            e.stopPropagation();
            handleBootSkip();
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 90,
            cursor: 'pointer',
            touchAction: 'manipulation',
            userSelect: 'none',
            background: '#120407',
            color: '#f7ebd2',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 'calc(24px + env(safe-area-inset-top, 0px)) 24px calc(24px + env(safe-area-inset-bottom, 0px))',
            overflow: 'hidden',
            fontFamily:
              '"PingFang SC","Hiragino Sans GB","Noto Sans CJK SC","Microsoft YaHei",sans-serif',
          }}
        >
          <style>{`
@keyframes skyBootTwinkle{0%,100%{opacity:.25;transform:scale(.8)}50%{opacity:1;transform:scale(1.2)}}
@keyframes skyBootPulse{0%,100%{opacity:.55}50%{opacity:1}}
@keyframes skyBootShimmer{0%{transform:translateX(-100%)}100%{transform:translateX(260%)}}
.sky-boot-star{position:absolute;color:#ffe6ae;pointer-events:none;animation:skyBootTwinkle 2.6s ease-in-out infinite;}
.sky-boot-bar-fill{position:relative;overflow:hidden;transition:width .32s ease;}
.sky-boot-bar-fill::after{content:"";position:absolute;inset:0;width:38%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.75),transparent);animation:skyBootShimmer 1.35s linear infinite;}
`}</style>

          {/* 主视觉：模糊同图铺底 + contain 居中；横屏 cover 铺满 */}
          <img
            src={SKY_HERO_URL}
            alt=""
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              filter: 'blur(30px) brightness(0.62) saturate(1.15)',
              transform: 'scale(1.18)',
            }}
          />
          <img
            src={SKY_HERO_URL}
            alt=""
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              padding: '12% 8%',
            }}
          />
          {/* 酒红暗角叠加 */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'radial-gradient(circle at 50% 30%, rgba(53,11,18,0.30) 0%, rgba(28,7,11,0.78) 55%, rgba(18,4,7,0.94) 100%)',
            }}
          />

          {/* 装饰星点 */}
          {[
            [10, 14, 15, 0],
            [22, 72, 11, 0.7],
            [82, 18, 14, 1.2],
            [89, 62, 12, 0.4],
            [15, 46, 9, 1.6],
            [74, 82, 10, 0.9],
            [48, 9, 9, 1.9],
            [63, 34, 8, 1.4],
          ].map(([left, top, size, delay], i) => (
            <span
              key={i}
              className="sky-boot-star"
              style={{
                left: `${left}%`,
                top: `${top}%`,
                fontSize: size,
                animationDelay: `${delay}s`,
              }}
              aria-hidden="true"
            >
              ✦
            </span>
          ))}

          <div
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: 360,
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 14,
            }}
          >
            <div
              style={{
                fontSize: 11,
                letterSpacing: 3.2,
                color: 'rgba(255,216,117,0.86)',
                fontWeight: 600,
              }}
            >
              SKY · SEASON STAR TREE
            </div>
            <div
              style={{
                fontSize: isMobile ? 28 : 34,
                lineHeight: 1.15,
                fontWeight: 800,
                letterSpacing: 3,
                background: 'linear-gradient(135deg, #fff6dc 0%, #ffd875 52%, #f4b85a 100%)',
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                color: 'transparent',
                filter: 'drop-shadow(0 0 18px rgba(255,196,96,0.35))',
              }}
            >
              光遇 · 季节星河树
            </div>
            <div style={{ fontSize: 13, letterSpacing: 1.6, color: 'rgba(255,236,192,0.82)' }}>
              一路有光 · 所遇皆星河
            </div>

            <div
              style={{
                marginTop: 4,
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'center',
                gap: 4,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              <span
                data-boot-done="1"
                style={{
                  fontSize: isMobile ? 58 : 64,
                  lineHeight: 1,
                  fontWeight: 800,
                  color: '#ffe6ae',
                  textShadow: '0 0 26px rgba(255,190,80,0.5)',
                }}
              >
                {bootDisplayDone}
              </span>
              <span style={{ fontSize: 22, color: 'rgba(247,235,210,0.62)', fontWeight: 700 }}>
                / {BOOT_TOTAL}
              </span>
            </div>

            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={BOOT_TOTAL}
              aria-valuenow={bootDisplayDone}
              style={{
                width: 'min(246px, 74vw)',
                height: 6,
                borderRadius: 999,
                background: 'rgba(255,255,255,0.12)',
                overflow: 'hidden',
                marginTop: 2,
              }}
            >
              <div
                className="sky-boot-bar-fill"
                style={{
                  width: `${bootPct}%`,
                  height: '100%',
                  borderRadius: 999,
                  background: 'linear-gradient(90deg, #ffcf6e, #fff2cc)',
                  boxShadow: '0 0 16px rgba(255,205,110,0.6)',
                }}
              />
            </div>

            <div
              data-boot-status="1"
              style={{
                fontSize: 14,
                lineHeight: 1.5,
                color: '#ffe6ae',
                minHeight: 21,
                letterSpacing: 0.4,
              }}
            >
              {bootStatusText}
            </div>

            <div
              style={{
                marginTop: 6,
                padding: '10px 20px',
                borderRadius: 999,
                border: '1px solid rgba(255,216,117,0.34)',
                background: 'rgba(28,7,11,0.46)',
                fontSize: 12,
                letterSpacing: 0.8,
                color: 'rgba(247,235,210,0.88)',
                animation: bootAllDone ? undefined : 'skyBootPulse 2.2s ease-in-out infinite',
              }}
            >
              {bootAllDone ? '马上进入星河 ✦' : '轻触屏幕 · 直接进入星河'}
            </div>
          </div>
        </div>
      )}

      <GestureController
        enabled={gestureEnabled}
        debugMode={debugMode}
        onGesture={handleGestureState}
        onMove={handleGestureMove}
        onStatus={setAiStatus}
      />

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/mp4,video/webm,video/quicktime"
        multiple
        onChange={handleUploadMedia}
        style={{ display: 'none' }}
      />
      <input
        ref={bgFileInputRef}
        type="file"
        accept="image/*,video/mp4,video/webm,video/quicktime"
        multiple
        onChange={handleUploadBackdrop}
        style={{ display: 'none' }}
      />
      <input
        ref={giftBoxInputRef}
        type="file"
        accept="*/*"
        onChange={handleImportGiftBox}
        style={{ display: 'none' }}
      />

      {/* Collapsed discreet corner drawer HUD (H key hides even the corner pill) */}
      {!hudHidden && (
        <>
          {panelOpen && (
            <div
              style={{
                position: 'absolute',
                bottom: 'calc(64px + env(safe-area-inset-bottom, 0px))',
                right: 'calc(16px + env(safe-area-inset-right, 0px))',
                width: isMobile ? 'min(290px, calc(100vw - 32px))' : 272,
                maxWidth: 'calc(100vw - 32px)',
                maxHeight: 'calc(100dvh - 90px - env(safe-area-inset-bottom, 0px))',
                overflowY: 'auto',
                zIndex: 20,
                padding: 14,
                borderRadius: 12,
                background: 'rgba(28, 7, 11, 0.82)',
                border: '1px solid rgba(255, 216, 117, 0.34)',
                backdropFilter: 'blur(12px)',
                boxShadow: '0 16px 40px rgba(0, 0, 0, 0.48)',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                userSelect: 'none',
              }}
            >
              <div>
                <div style={{ fontSize: 10, letterSpacing: 2.0, color: 'rgba(255,216,117,0.82)', textTransform: 'uppercase' }}>
                  SKY · SEASON STAR TREE
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#ffe39c', marginTop: 2 }}>
                  {memoryImageCount > 0 || memoryVideoCount > 0
                    ? `回忆 ${memoryImageCount}图${memoryVideoCount > 0 ? ` · ${memoryVideoCount}视频` : ''}`
                    : '默认不显示照片卡 · 上传你的光遇回忆后会挂在树上'}{' '}
                  <span style={{ fontSize: 11, fontWeight: 400, color: 'rgba(245,239,224,0.65)' }}>
                    · {TREE_CONFIG.counts.ornaments} 挂卡
                  </span>
                </div>
              </div>

              <button
                onClick={handleToggleDisperse}
                style={{ ...btnPrimaryStyle, width: '100%', minHeight: isMobile ? 40 : undefined }}
              >
                {isIntro
                  ? '跳过开场'
                  : mode === 'CHAOS'
                    ? isMobile ? '聚合星河树' : '聚合星河树 (Space)'
                    : isMobile ? '散开星空' : '散开星空 (Space)'}
              </button>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
                <button
                  onClick={handleReplayIntro}
                  style={btnStyle(false, isMobile)}
                  title={isMobile ? undefined : '快捷键 R'}
                >
                  {isMobile ? '重播开场' : '重播开场 (R)'}
                </button>

                <button
                  onClick={() => setBgVideoEnabled((prev) => !prev)}
                  style={btnStyle(bgVideoEnabled, isMobile)}
                >
                  背景轮播：{bgVideoEnabled ? '开' : '关'}
                </button>

                <button onClick={() => fileInputRef.current?.click()} style={btnStyle(false, isMobile)}>
                  上传光遇回忆 ({mediaItems.length})
                </button>

                <button onClick={() => bgFileInputRef.current?.click()} style={btnStyle(false, isMobile)}>
                  上传背景图/视频 ({bgMediaItems.length})
                </button>

                <button
                  onClick={handleCycleQuality}
                  style={btnStyle(qualityPreset !== 'auto', isMobile)}
                >
                  {qualityLabel}
                </button>

                <button
                  onClick={() => setLiteMode((v) => !v)}
                  style={btnStyle(liteMode, isMobile)}
                  title={isMobile ? undefined : '低配设备 / 省电：关闭后期泛光'}
                >
                  {liteMode ? '省电模式：开' : '省电模式：关'}
                </button>

                <button
                  onClick={() => {
                    setGestureEnabled((prev) => {
                      const next = !prev;
                      if (!next) setDebugMode(false);
                      return next;
                    });
                  }}
                  style={btnStyle(gestureEnabled, isMobile)}
                >
                  {gestureEnabled ? '关闭手势' : '开启手势'}
                </button>

                {gestureEnabled && (
                  <button onClick={() => setDebugMode((v) => !v)} style={btnStyle(debugMode, isMobile)}>
                    {debugMode ? '隐藏画面' : '摄像头预览'}
                  </button>
                )}

                <button
                  onClick={() => {
                    setPanelOpen(false);
                    setHudHidden(true);
                  }}
                  style={{ ...btnStyle(false, isMobile), gridColumn: gestureEnabled ? '1 / -1' : 'auto' }}
                >
                  {isMobile ? '隐藏全部 UI' : '隐藏全部 UI (H)'}
                </button>

                {hasCustomMedia && (
                  <button
                    onClick={handleClearMemories}
                    style={{ ...btnStyle(false, isMobile), gridColumn: '1 / -1' }}
                  >
                    清除已上传回忆
                  </button>
                )}

                <button
                  disabled={giftBusy}
                  onClick={handleExportGiftBox}
                  style={{ ...btnPrimaryStyle, padding: '8px 10px', opacity: giftBusy ? 0.65 : 1 }}
                >
                  导出星愿礼盒
                </button>

                <button
                  disabled={giftBusy}
                  onClick={() => giftBoxInputRef.current?.click()}
                  style={{ ...btnStyle(false, isMobile), opacity: giftBusy ? 0.65 : 1 }}
                >
                  导入星愿礼盒
                </button>

                <button
                  disabled={posterBusy}
                  onClick={() => void handleSavePoster()}
                  style={{ ...btnPrimaryStyle, padding: '8px 10px', opacity: posterBusy ? 0.65 : 1 }}
                  title={isMobile ? undefined : '快捷键 S'}
                >
                  {isMobile ? '💌 保存贺卡' : '💌 保存贺卡 (S)'}
                </button>

                <button
                  onClick={handleToggleMusic}
                  style={btnStyle(musicOn, isMobile)}
                  title={isMobile ? undefined : '快捷键 M'}
                >
                  ♪ 星铃音乐盒：{musicOn ? '开' : '关'}
                </button>

                <button
                  onClick={() => setGalleryOpen(true)}
                  style={btnStyle(false, isMobile)}
                >
                  🖼 项链图鉴
                </button>
              </div>

              <div
                style={{
                  borderTop: '1px solid rgba(255,216,117,0.18)',
                  paddingTop: 9,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 700, color: '#ffe39c', letterSpacing: 0.6 }}>
                  ✦ 许愿星 · 已有 {filledWishes.length} 条祝福
                </div>
                <div style={{ fontSize: 11, color: 'rgba(245,239,224,0.64)', lineHeight: 1.5 }}>
                  祝福会挂在季节星河树上，也会在开场时破屏而出；点下方按钮随时改。
                </div>
                <button
                  onClick={openWishEditor}
                  style={{ ...btnPrimaryStyle, padding: '10px 10px', width: '100%', minHeight: 42 }}
                >
                  ✍ 写祝福 / 编辑祝福
                </button>
                {wishes.length > 0 && (
                  <button
                    onClick={handleResetWishes}
                    style={{ ...btnStyle(false, isMobile), padding: '6px 8px', fontSize: 11 }}
                  >
                    恢复默认星愿
                  </button>
                )}
              </div>

              {posterStatus && (
                <div style={{ fontSize: 11, color: '#ffe39c', lineHeight: 1.35, textAlign: 'center' }}>
                  {posterStatus}
                </div>
              )}

              {giftStatus && (
                <div style={{ fontSize: 11, color: '#ffe39c', lineHeight: 1.35, textAlign: 'center' }}>
                  {giftStatus}
                </div>
              )}

              {gestureEnabled && (
                <div style={{ fontSize: 11, color: '#ffd875', lineHeight: 1.35 }}>
                  {aiStatus}
                </div>
              )}

              <div style={{ fontSize: 10.5, color: 'rgba(245,239,224,0.58)', textAlign: 'center', paddingTop: 2 }}>
                {isMobile ? '单指旋转 · 双指缩放 · 点击卡片放大' : '拖拽旋转 · 滚轮缩放 · W 写祝福 · M 音乐盒 · S 贺卡'}
              </div>
            </div>
          )}

          <button
            onClick={() => setPanelOpen((v) => !v)}
            style={{
              position: 'absolute',
              bottom: 'calc(18px + env(safe-area-inset-bottom, 0px))',
              right: 'calc(18px + env(safe-area-inset-right, 0px))',
              zIndex: 21,
              padding: isMobile ? '9px 15px' : '7px 13px',
              minHeight: isMobile ? 38 : undefined,
              borderRadius: 999,
              border: '1px solid rgba(255, 216, 117, 0.40)',
              background: panelOpen ? 'rgba(255, 216, 117, 0.92)' : 'rgba(28, 7, 11, 0.56)',
              color: panelOpen ? '#1b1106' : '#f7ebd2',
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: 0.8,
              cursor: 'pointer',
              backdropFilter: 'blur(8px)',
              opacity: panelOpen ? 0.96 : isMobile ? 0.68 : 0.48,
              transition: 'opacity 0.25s ease, background 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.opacity = '0.96';
            }}
            onMouseLeave={(e) => {
              if (!panelOpen) e.currentTarget.style.opacity = isMobile ? '0.68' : '0.48';
            }}
          >
            {panelOpen ? '× 收起' : '⚙ 控制'}
          </button>

          <button
            onClick={() => setGalleryOpen(true)}
            aria-label="项链图鉴"
            title="光遇的季节项链"
            style={{
              position: 'absolute',
              bottom: 'calc(18px + env(safe-area-inset-bottom, 0px))',
              right: 'calc(96px + env(safe-area-inset-right, 0px))',
              zIndex: 21,
              padding: isMobile ? '11px 15px' : '9px 14px',
              minHeight: isMobile ? 44 : undefined,
              borderRadius: 999,
              border: '1px solid rgba(255, 232, 170, 0.55)',
              background: 'rgba(28, 7, 11, 0.56)',
              color: '#ffe39c',
              fontSize: isMobile ? 13 : 12,
              fontWeight: 700,
              letterSpacing: 0.8,
              cursor: 'pointer',
              backdropFilter: 'blur(8px)',
              opacity: isMobile ? 0.86 : 0.62,
            }}
          >
            🖼 项链图鉴
          </button>

          <button
            onClick={openWishEditor}
            aria-label="写祝福 / 编辑祝福"
            title={isMobile ? undefined : '写祝福 / 编辑祝福（快捷键 W）'}
            style={{
              position: 'absolute',
              bottom: 'calc(18px + env(safe-area-inset-bottom, 0px))',
              left: 'calc(18px + env(safe-area-inset-left, 0px))',
              zIndex: 21,
              padding: isMobile ? '11px 18px' : '9px 16px',
              minHeight: isMobile ? 44 : undefined,
              borderRadius: 999,
              border: '1px solid rgba(255, 232, 170, 0.95)',
              background: 'linear-gradient(135deg, #fff0c4 0%, #ffd57a 55%, #ffc253 100%)',
              color: '#241505',
              fontSize: isMobile ? 14 : 13,
              fontWeight: 800,
              letterSpacing: 1.2,
              cursor: 'pointer',
              boxShadow: '0 6px 26px rgba(255, 190, 80, 0.45), 0 0 0 1px rgba(255, 240, 200, 0.35) inset',
              transition: 'transform 0.18s ease, box-shadow 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px) scale(1.03)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'none';
            }}
          >
            ✍ 写祝福
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            aria-label="上传回忆"
            title="上传你的光遇回忆"
            style={{
              position: 'absolute',
              bottom: 'calc(18px + env(safe-area-inset-bottom, 0px))',
              left: 'calc(150px + env(safe-area-inset-left, 0px))',
              zIndex: 21,
              padding: isMobile ? '11px 15px' : '9px 14px',
              minHeight: isMobile ? 44 : undefined,
              borderRadius: 999,
              border: '1px solid rgba(255, 232, 170, 0.55)',
              background: 'rgba(53, 11, 18, 0.62)',
              color: '#ffe39c',
              fontSize: isMobile ? 13 : 12,
              fontWeight: 700,
              letterSpacing: 0.8,
              cursor: 'pointer',
              backdropFilter: 'blur(8px)',
              opacity: isMobile ? 0.86 : 0.62,
            }}
          >
            ＋ 上传回忆
          </button>
        </>
      )}

      {/* 项链图鉴全屏遮罩：盖过 3D 画布与其它 HUD，点遮罩 / Esc 关闭 */}
      {galleryOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="光遇的季节项链"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setGalleryOpen(false);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 80,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 'calc(20px + env(safe-area-inset-top, 0px)) 18px calc(20px + env(safe-area-inset-bottom, 0px))',
            background: 'rgba(18, 4, 7, 0.92)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
          }}
        >
          <div
            style={{
              width: 'min(680px, 100%)',
              maxHeight: 'calc(100dvh - 40px)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <div style={{ fontSize: 19, fontWeight: 800, color: '#ffe39c', letterSpacing: 1 }}>
              光遇的季节项链
            </div>
            <div style={{ fontSize: 12, color: 'rgba(245, 239, 224, 0.72)', lineHeight: 1.5 }}>
              31 枚季节印记与光之翼 · 主视觉原图
            </div>
            <div
              style={{
                position: 'relative',
                width: '100%',
                flex: '1 1 auto',
                minHeight: 0,
                overflow: 'hidden',
                borderRadius: 14,
                border: '1px solid rgba(255, 216, 117, 0.42)',
                background: 'rgba(53, 11, 18, 0.5)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <img
                src={SKY_ORIGINAL_URL}
                alt="光遇的季节项链主视觉原图"
                style={{
                  maxWidth: '100%',
                  maxHeight: '100%',
                  objectFit: 'contain',
                  borderRadius: 10,
                }}
                onError={(e) => {
                  const el = e.currentTarget;
                  el.style.display = 'none';
                }}
              />
            </div>
            <button
              onClick={() => setGalleryOpen(false)}
              aria-label="关闭图鉴"
              style={{
                padding: '10px 22px',
                minHeight: 42,
                borderRadius: 999,
                border: '1px solid rgba(255, 216, 117, 0.82)',
                background: 'linear-gradient(135deg, #fff0c4 0%, #ffd57a 55%, #ffc253 100%)',
                color: '#241505',
                fontSize: 13,
                fontWeight: 800,
                letterSpacing: 1,
                cursor: 'pointer',
              }}
            >
              关闭
            </button>
          </div>
        </div>
      )}

      <WishEditor
        open={wishEditorOpen}
        wishes={wishes}
        maxWishes={MAX_WISHES}
        onClose={handleCloseWishEditor}
        onChange={handleChangeWish}
        onAdd={handleAddWishRow}
        onDelete={handleDeleteWish}
        onReset={handleResetWishes}
        onCopy={handleCopyWishes}
      />

    </div>
  );
}

function recordsToMediaItems(records: StoredMediaRecord[]): { urls: string[]; items: MediaItem[] } {
  const urls: string[] = [];
  const items: MediaItem[] = records.map((rec) => {
    const url = URL.createObjectURL(rec.blob);
    urls.push(url);
    return { url, kind: rec.kind, label: rec.label };
  });
  return { urls, items };
}

function filesToMediaItems(files: FileList): {
  urls: string[];
  items: MediaItem[];
  storable: Array<{ file: Blob; kind: 'image' | 'video'; label: string }>;
} {
  const urls: string[] = [];
  const storable: Array<{ file: Blob; kind: 'image' | 'video'; label: string }> = [];
  const items: MediaItem[] = Array.from(files).map((f) => {
    const url = URL.createObjectURL(f);
    urls.push(url);
    const isVideo = f.type.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(f.name);
    const kind = isVideo ? 'video' : 'image';
    const label = f.name.replace(/\.[^.]+$/, '');
    storable.push({ file: f, kind, label });
    return { url, kind, label };
  });
  return { urls, items, storable };
}

function btnStyle(active: boolean, isMobile = false) {
  return {
    padding: isMobile ? '9px 10px' : '8px 10px',
    minHeight: isMobile ? 38 : undefined,
    borderRadius: 8,
    border: active ? '1px solid #ffd875' : '1px solid rgba(255, 216, 117, 0.36)',
    background: active ? 'rgba(255, 216, 117, 0.90)' : 'rgba(28, 7, 11, 0.60)',
    color: active ? '#1b1106' : '#f7ebd2',
    fontSize: 12,
    fontWeight: 600,
    letterSpacing: 0.4,
    cursor: 'pointer',
    backdropFilter: 'blur(8px)',
  } as const;
}

const btnPrimaryStyle = {
  padding: '8px 18px',
  borderRadius: 8,
  border: '1px solid rgba(255, 216, 117, 0.82)',
  background: 'linear-gradient(135deg, rgba(217, 50, 72, 0.36), rgba(255, 214, 117, 0.28))',
  color: '#ffe39c',
  fontSize: 12,
  fontWeight: 700,
  letterSpacing: 1.6,
  cursor: 'pointer',
  backdropFilter: 'blur(8px)',
} as const;
