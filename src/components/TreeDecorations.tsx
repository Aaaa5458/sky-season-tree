import { useMemo, useRef, type MutableRefObject } from 'react';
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
import { SKY_THEME } from '../config/theme';
import { SeasonPendants } from './SeasonPendants';

interface DecorationsProps {
  mode: TreeMode;
  introTimeRef: MutableRefObject<number>;
}

// --- 星火灯珠：暖金 / 珊瑚红 / 象牙白，随螺旋枝叶上升闪烁 ---
const FAIRY_VERTEX = /* glsl */ `
  attribute vec3 aGalaxyPos;
  attribute vec3 aChaosPos;
  attribute vec3 aColor;
  attribute vec4 aInfo; // x: normY, y: speed, z: phase, w: size

  uniform float uTime;
  uniform float uDisk;
  uniform float uGrow;
  uniform float uChaos;
  uniform float uBaseY;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vTwinkle;

  mat2 rot2(float a) {
    float s = sin(a);
    float c = cos(a);
    return mat2(c, -s, s, c);
  }

  void main() {
    float normY = aInfo.x;
    float speed = aInfo.y;
    float phase = aInfo.z;
    float size = aInfo.w;

    vec3 singPos = vec3(0.0, uBaseY + 0.5, 0.0);
    vec3 galPos = aGalaxyPos;
    float galR = length(galPos.xz);
    galPos.xz = rot2((uDisk * 0.45 + uTime * 0.085) * (1.2 / (0.65 + galR * 0.065))) * galPos.xz;
    vec3 diskPos = mix(singPos, galPos, uDisk);

    float tierStart = normY * 0.50;
    float lGrow = smoothstep(tierStart, tierStart + 0.34, uGrow);
    float eGrow = lGrow * lGrow * lGrow * (lGrow * (lGrow * 6.0 - 15.0) + 10.0);
    float liftArc = sin(eGrow * 3.14159265);

    vec3 formedPos = mix(diskPos, position, eGrow);
    float spiralGlide = liftArc * (1.35 + 0.85 * normY);
    formedPos.xz = rot2(spiralGlide) * formedPos.xz;
    formedPos.xz *= 1.0 - 0.18 * liftArc * smoothstep(0.05, 0.85, normY);

    float chaosEase = uChaos * uChaos * (3.0 - 2.0 * uChaos);
    vec3 pos = mix(formedPos, aChaosPos, chaosEase);

    float twinkle = 0.44 + 0.56 * sin(uTime * speed + phase);
    vTwinkle = twinkle;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    float dist = max(1.8, -mvPos.z);

    float appear = smoothstep(0.04, 0.32, uDisk) * mix(0.35, 1.0, eGrow);
    float ptSize = (size * 145.0 / dist) * (0.76 + 0.38 * twinkle) * appear;
    gl_PointSize = clamp(ptSize, 0.0, 18.0);

    vColor = clamp(aColor * (0.82 + 0.65 * twinkle), 0.0, 1.85);
    vAlpha = clamp(appear * (0.42 + 0.46 * twinkle) * (1.0 - chaosEase * 0.25), 0.0, 0.78);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FAIRY_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vTwinkle;

  void main() {
    if (vAlpha <= 0.005) discard;
    vec2 p = gl_PointCoord - 0.5;
    float r = length(p);
    if (r > 0.5) discard;

    float glow = exp(-r * r * 26.0);
    float starX = exp(-abs(p.y) * 38.0) * exp(-abs(p.x) * 6.0);
    float starY = exp(-abs(p.x) * 38.0) * exp(-abs(p.y) * 6.0);
    float shape = clamp(glow + (starX + starY) * 0.44 * vTwinkle, 0.0, 1.0);

    gl_FragColor = vec4(clamp(vColor * shape, 0.0, 1.85), clamp(shape * vAlpha, 0.0, 0.80));
  }
`;

// --- 星环云舟底座：金色光环 + 云纹星盘 + 漂浮星灯光球 ---
const BASE_DISK_VERTEX = /* glsl */ `
  varying vec2 vPosXZ;
  varying vec3 vNormal;

  void main() {
    vPosXZ = position.xz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const BASE_DISK_FRAGMENT = /* glsl */ `
  uniform float uTime;
  varying vec2 vPosXZ;
  varying vec3 vNormal;

  void main() {
    float r = length(vPosXZ);
    float rNorm = clamp(r / 19.0, 0.0, 1.0);
    float edgeFade = smoothstep(1.0, 0.62, rNorm);
    if (edgeFade <= 0.004) discard;

    vec3 N = normalize(vNormal);
    vec3 keyDir = normalize(vec3(0.45, 0.85, 0.55));
    float diff = 0.55 + 0.45 * max(0.0, dot(N, keyDir));

    // 云纹星盘：酒红底盘 + 暖金同心环 + 缓慢旋转的云丝
    vec3 wineBase = vec3(0.21, 0.05, 0.08);
    vec3 goldWarm = vec3(1.0, 0.83, 0.43);
    vec3 ivoryGlow = vec3(0.98, 0.95, 0.86);

    float ring = smoothstep(0.04, 0.0, abs(fract(rNorm * 5.0 - uTime * 0.03) - 0.5) - 0.42);
    vec3 col = mix(wineBase, goldWarm, diff * 0.5);
    col = mix(col, ivoryGlow, ring * 0.35);

    float centerGlow = exp(-r * r * 0.016);
    col = mix(col, goldWarm, centerGlow * 0.42);

    gl_FragColor = vec4(clamp(col, 0.0, 0.72), edgeFade * 0.94);
  }
`;

export function FairyLights({ mode, introTimeRef }: DecorationsProps) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const chaosRef = useRef(0);
  const count = TREE_CONFIG.counts.lights;
  const baseY = -TREE_CONFIG.tree.height * 0.5;

  const { positions, galaxyPositions, chaosPositions, colors, infos } = useMemo(() => {
    const rand = createSeededRandom(90125);
    const h = TREE_CONFIG.tree.height;
    const positions = new Float32Array(count * 3);
    const galaxyPositions = new Float32Array(count * 3);
    const chaosPositions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const infos = new Float32Array(count * 4);
    const c = new THREE.Color();

    // 暖金 / 珊瑚红 / 象牙白灯珠色板
    const lightPalette = [SKY_THEME.gold, SKY_THEME.goldBright, SKY_THEME.ivory, SKY_THEME.coral, SKY_THEME.rose, SKY_THEME.amber];

    for (let i = 0; i < count; i++) {
      const mixY = rand() < 0.22 ? rand() * 0.90 : (1 - Math.sqrt(1 - (i + rand() * 0.7) / count)) * 0.90;
      const normY = 0.03 + mixY;
      const y = normY * h - h / 2;
      const theta = i * 2.399963 + (rand() - 0.5) * 0.35;
      const r = getTreeEnvelopeRadius(normY, theta) + 0.14 + (rand() - 0.5) * 0.20;

      positions[i * 3] = r * Math.cos(theta);
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = r * Math.sin(theta);

      const armIndex = i % 4;
      const galRadius = 1.2 + Math.pow(rand(), 0.95) * 32.0;
      const spiralAngle =
        (armIndex / 4) * Math.PI * 2 +
        galRadius * 0.19 +
        (rand() - 0.5) * (0.50 + galRadius * 0.02);
      const diskThick = (0.26 + galRadius * 0.03) * (rand() + rand() - 1);
      galaxyPositions[i * 3] = galRadius * Math.cos(spiralAngle);
      galaxyPositions[i * 3 + 1] = baseY + 0.25 + diskThick;
      galaxyPositions[i * 3 + 2] = galRadius * Math.sin(spiralAngle);

      chaosPositions[i * 3] = (rand() - 0.5) * 62;
      chaosPositions[i * 3 + 1] = (rand() - 0.5) * 56;
      chaosPositions[i * 3 + 2] = (rand() - 0.5) * 62;

      c.set(lightPalette[Math.floor(rand() * lightPalette.length)]);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;

      infos[i * 4] = normY;
      infos[i * 4 + 1] = 2.0 + rand() * 3.4;
      infos[i * 4 + 2] = rand() * Math.PI * 2;
      infos[i * 4 + 3] = 0.60 + rand() * 0.90;
    }
    return { positions, galaxyPositions, chaosPositions, colors, infos };
  }, [count, baseY]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uDisk: { value: 0 },
      uGrow: { value: 0 },
      uChaos: { value: 0 },
      uBaseY: { value: baseY },
    }),
    [baseY]
  );

  useFrame((state, delta) => {
    const mat = matRef.current;
    if (!mat) return;
    const metrics = computeIntroMetrics(introTimeRef.current);
    const targetChaos = mode === 'CHAOS' ? 1 : 0;
    chaosRef.current = MathUtils.damp(chaosRef.current, targetChaos, 2.0, delta);

    mat.uniforms.uTime.value = state.clock.elapsedTime;
    mat.uniforms.uDisk.value = metrics.diskExpand;
    mat.uniforms.uGrow.value = metrics.upwardGrow;
    mat.uniforms.uChaos.value = chaosRef.current;
  });

  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aGalaxyPos" args={[galaxyPositions, 3]} />
        <bufferAttribute attach="attributes-aChaosPos" args={[chaosPositions, 3]} />
        <bufferAttribute attach="attributes-aColor" args={[colors, 3]} />
        <bufferAttribute attach="attributes-aInfo" args={[infos, 4]} />
      </bufferGeometry>
      <shaderMaterial
        ref={matRef}
        vertexShader={FAIRY_VERTEX}
        fragmentShader={FAIRY_FRAGMENT}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

const dummyObj = new THREE.Object3D();

interface OrnamentItem {
  normY: number;
  theta: number;
  targetPos: THREE.Vector3;
  chaosPos: THREE.Vector3;
  currentPos: THREE.Vector3;
  color: THREE.Color;
  baseScale: number;
  rot: THREE.Euler;
  rotSpeed: THREE.Vector3;
}

/**
 * 枝头星饰：暖金 / 红 / 玫红亮面彩球 + 镀金星饰 + 小星灯光球；
 * 并内嵌渲染 31 枚季节项链圆章挂饰（SeasonPendants）。
 */
export function ChristmasElements({ mode, introTimeRef }: DecorationsProps) {
  const baublesRef = useRef<THREE.InstancedMesh>(null);
  const starsRef = useRef<THREE.InstancedMesh>(null);
  const glowOrbsRef = useRef<THREE.InstancedMesh>(null);

  const baubleCount = 110;
  const starCount = 42;
  const orbCount = 36;

  const { baubles, stars, glowOrbs } = useMemo(() => {
    const rand = createSeededRandom(314159);
    const h = TREE_CONFIG.tree.height;

    const baublePalette = [SKY_THEME.red, SKY_THEME.gold, SKY_THEME.rose, SKY_THEME.champagne, SKY_THEME.ivory, SKY_THEME.coral];
    const starPalette = [SKY_THEME.gold, SKY_THEME.goldBright, SKY_THEME.ivory];
    const orbPalette = [SKY_THEME.goldBright, SKY_THEME.ivory, SKY_THEME.amber];

    const makeItems = (
      n: number,
      offset: number,
      palette: string[],
      minS: number,
      maxS: number,
      minY = 0.06,
      maxY = 0.90,
      rMin = 0.90,
      rSpan = 0.14
    ): OrnamentItem[] =>
      Array.from({ length: n }, (_, i) => {
        const normY = minY + (maxY - minY) * (1 - Math.sqrt(1 - (i + 0.5) / n));
        const y = normY * h - h / 2;
        const theta = (i + offset) * 2.399963 + (rand() - 0.5) * 0.36;
        const r = getTreeEnvelopeRadius(normY, theta) * (rMin + rand() * rSpan);

        const targetPos = new THREE.Vector3(r * Math.cos(theta), y, r * Math.sin(theta));
        const chaosPos = new THREE.Vector3(
          (rand() - 0.5) * 58,
          (rand() - 0.5) * 52,
          (rand() - 0.5) * 58
        );
        const color = new THREE.Color(palette[Math.floor(rand() * palette.length)]);

        return {
          normY,
          theta,
          targetPos,
          chaosPos,
          currentPos: targetPos.clone(),
          color,
          baseScale: minS + rand() * (maxS - minS),
          rot: new THREE.Euler((rand() - 0.5) * 0.25, -theta + Math.PI * 0.5, (rand() - 0.5) * 0.22),
          rotSpeed: new THREE.Vector3((rand() - 0.5) * 0.5, (rand() - 0.5) * 0.75, (rand() - 0.5) * 0.5),
        };
      });

    return {
      baubles: makeItems(baubleCount, 17, baublePalette, 0.22, 0.38, 0.05, 0.92, 0.86, 0.18),
      stars: makeItems(starCount, 93, starPalette, 0.22, 0.34, 0.07, 0.92, 0.90, 0.14),
      glowOrbs: makeItems(orbCount, 53, orbPalette, 0.18, 0.30, 0.07, 0.86, 0.90, 0.12),
    };
  }, [baubleCount, starCount, orbCount]);

  const initializedColorsRef = useRef(false);

  useFrame((_, delta) => {
    const metrics = computeIntroMetrics(introTimeRef.current);
    const isChaos = mode === 'CHAOS';

    const updateBaubles = () => {
      const mesh = baublesRef.current;
      if (!mesh) return;
      for (let i = 0; i < baubles.length; i++) {
        const item = baubles[i];
        const unfurl = smoothstep(item.normY * 0.50, item.normY * 0.50 + 0.34, metrics.upwardGrow);
        item.currentPos.lerp(isChaos ? item.chaosPos : item.targetPos, Math.min(1, delta * (isChaos ? 1.8 : 2.2)));
        item.rot.y += delta * item.rotSpeed.y * (isChaos ? 1.4 : 0.35);
        const s = unfurl < 0.04 ? 0 : item.baseScale * unfurl;
        dummyObj.position.copy(item.currentPos);
        dummyObj.rotation.copy(item.rot);
        dummyObj.scale.setScalar(s);
        dummyObj.updateMatrix();
        mesh.setMatrixAt(i, dummyObj.matrix);
        if (!initializedColorsRef.current) mesh.setColorAt(i, item.color);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (!initializedColorsRef.current && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    };

    const updateStars = () => {
      const mesh = starsRef.current;
      if (!mesh) return;
      for (let i = 0; i < stars.length; i++) {
        const item = stars[i];
        const unfurl = smoothstep(item.normY * 0.50, item.normY * 0.50 + 0.34, metrics.upwardGrow);
        item.currentPos.lerp(isChaos ? item.chaosPos : item.targetPos, Math.min(1, delta * (isChaos ? 1.8 : 2.2)));
        item.rot.y += delta * (isChaos ? 1.2 : 0.48);
        const s = unfurl < 0.04 ? 0 : item.baseScale * unfurl;
        dummyObj.position.copy(item.currentPos);
        dummyObj.rotation.copy(item.rot);
        dummyObj.scale.set(s * 1.15, s * 1.35, s * 0.65);
        dummyObj.updateMatrix();
        mesh.setMatrixAt(i, dummyObj.matrix);
        if (!initializedColorsRef.current) mesh.setColorAt(i, item.color);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (!initializedColorsRef.current && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    };

    const updateGlowOrbs = () => {
      const mesh = glowOrbsRef.current;
      if (!mesh) return;
      for (let i = 0; i < glowOrbs.length; i++) {
        const item = glowOrbs[i];
        const unfurl = smoothstep(item.normY * 0.50, item.normY * 0.50 + 0.34, metrics.upwardGrow);
        item.currentPos.lerp(isChaos ? item.chaosPos : item.targetPos, Math.min(1, delta * (isChaos ? 1.8 : 2.2)));
        item.rot.y += delta * item.rotSpeed.y * (isChaos ? 1.1 : 0.25);
        const s = unfurl < 0.04 ? 0 : item.baseScale * unfurl;
        dummyObj.position.copy(item.currentPos);
        dummyObj.rotation.copy(item.rot);
        dummyObj.scale.setScalar(s);
        dummyObj.updateMatrix();
        mesh.setMatrixAt(i, dummyObj.matrix);
        if (!initializedColorsRef.current) mesh.setColorAt(i, item.color);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (!initializedColorsRef.current && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    };

    updateBaubles();
    updateStars();
    updateGlowOrbs();
    initializedColorsRef.current = true;
  });

  useMemo(() => {
    initializedColorsRef.current = false;
  }, [baubles, stars, glowOrbs]);

  return (
    <group>
      <instancedMesh ref={baublesRef} args={[undefined, undefined, baubleCount]} frustumCulled={false}>
        <sphereGeometry args={[1, 16, 16]} />
        <meshPhysicalMaterial
          emissive={SKY_THEME.gold}
          emissiveIntensity={0.14}
          roughness={0.14}
          metalness={0.62}
          clearcoat={1.0}
          clearcoatRoughness={0.05}
        />
      </instancedMesh>
      <instancedMesh ref={starsRef} args={[undefined, undefined, starCount]} frustumCulled={false}>
        <octahedronGeometry args={[1.05, 0]} />
        <meshPhysicalMaterial
          emissive={SKY_THEME.gold}
          emissiveIntensity={0.58}
          roughness={0.08}
          metalness={0.86}
          clearcoat={1.0}
          clearcoatRoughness={0.04}
        />
      </instancedMesh>
      <instancedMesh ref={glowOrbsRef} args={[undefined, undefined, orbCount]} frustumCulled={false}>
        <sphereGeometry args={[1, 14, 14]} />
        <meshStandardMaterial
          emissive={SKY_THEME.goldBright}
          emissiveIntensity={0.55}
          roughness={0.35}
          metalness={0.18}
          transparent
          depthWrite={false}
        />
      </instancedMesh>
      {/* 季节项链圆章挂饰：31 枚分层环绕发光圆章 */}
      <SeasonPendants mode={mode} introTimeRef={introTimeRef} />
    </group>
  );
}

interface BaseOrbSpec {
  pos: [number, number, number];
  rotY: number;
  size: [number, number, number];
  color: string;
  stagger: number;
}

/**
 * 星环云舟底座：金色光环 / 云纹星盘 + 漂浮星灯与光球，替代原先的树底堆放物。
 */
export function TreeBaseGifts({ mode, introTimeRef }: DecorationsProps) {
  const groupRef = useRef<THREE.Group>(null);
  const diskRef = useRef<THREE.Mesh>(null);
  const diskMatRef = useRef<THREE.ShaderMaterial>(null);
  const chaosHideRef = useRef(1);
  const floorY = -TREE_CONFIG.tree.height * 0.5 - 0.15;

  const diskGeo = useMemo(() => {
    const radialSegs = 64;
    const ringSegs = 24;
    const maxR = 19.0;
    const vertsPerRing = radialSegs + 1;
    const positions = new Float32Array((ringSegs + 1) * vertsPerRing * 3);
    const indices: number[] = [];

    for (let ir = 0; ir <= ringSegs; ir++) {
      const rn = ir / ringSegs;
      const r = rn * maxR;
      const moundH = 0.32 * Math.pow(1 - rn, 1.45);
      for (let ia = 0; ia <= radialSegs; ia++) {
        const theta = ia === radialSegs ? 0 : (ia / radialSegs) * Math.PI * 2;
        const ripple = 0.07 * Math.sin(theta * 5.0 + rn * 4.0) * rn * (1 - rn);
        const idx = ir * vertsPerRing + ia;
        positions[idx * 3] = r * Math.cos(theta);
        positions[idx * 3 + 1] = moundH + ripple;
        positions[idx * 3 + 2] = r * Math.sin(theta);
      }
    }

    for (let ir = 0; ir < ringSegs; ir++) {
      for (let ia = 0; ia < radialSegs; ia++) {
        const a = ir * vertsPerRing + ia;
        const b = a + 1;
        const c = (ir + 1) * vertsPerRing + ia;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return geom;
  }, []);

  // 漂浮在星盘上的星灯 / 光球
  const orbs = useMemo<BaseOrbSpec[]>(() => {
    const rand = createSeededRandom(122599);
    const palette = [SKY_THEME.gold, SKY_THEME.goldBright, SKY_THEME.ivory, SKY_THEME.coral, SKY_THEME.amber];
    const items: BaseOrbSpec[] = [];
    const total = 18;

    for (let i = 0; i < total; i++) {
      const isFront = i < 12;
      let chosenX = 0;
      let chosenZ = 0;

      for (let attempt = 0; attempt < 24; attempt++) {
        const baseTh = isFront
          ? -0.15 * Math.PI + (i / 11) * 1.30 * Math.PI + (rand() - 0.5) * 0.16
          : 1.22 * Math.PI + ((i - 12) / 5) * 0.56 * Math.PI + (rand() - 0.5) * 0.16;
        const r = 10.6 + rand() * 4.6;
        const cx = r * Math.cos(baseTh);
        const cz = r * Math.sin(baseTh);
        const tooClose = items.some((g) => Math.hypot(g.pos[0] - cx, g.pos[2] - cz) < 2.05);
        chosenX = cx;
        chosenZ = cz;
        if (!tooClose) break;
      }

      const sizePreset: [number, number, number] = [0.55 + rand() * 0.5, 0.55 + rand() * 0.5, 0.55 + rand() * 0.5];
      const scheme = palette[Math.floor(rand() * palette.length)];

      items.push({
        pos: [chosenX, floorY + sizePreset[1] * 0.5, chosenZ],
        rotY: rand() * Math.PI * 2,
        size: sizePreset,
        color: scheme,
        stagger: (i / total) * 0.14,
      });
    }
    return items;
  }, [floorY]);

  useFrame((state, delta) => {
    const root = groupRef.current;
    if (!root) return;

    const metrics = computeIntroMetrics(introTimeRef.current);
    const targetHide = mode === 'CHAOS' ? 0 : 1;
    chaosHideRef.current = MathUtils.damp(chaosHideRef.current, targetHide, 3.2, delta);

    if (diskRef.current && diskMatRef.current) {
      const diskScale = smoothstep(0.06, 0.36, metrics.upwardGrow) * chaosHideRef.current;
      diskRef.current.visible = diskScale > 0.005;
      diskRef.current.scale.setScalar(Math.max(0.001, diskScale));
      diskMatRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }

    let anyVisible = false;
    for (let i = 0; i < root.children.length; i++) {
      const child = root.children[i];
      const spec = orbs[i];
      if (!spec) continue;
      const reveal = smoothstep(0.10 + spec.stagger, 0.46 + spec.stagger, metrics.upwardGrow);
      const s = reveal * chaosHideRef.current;
      child.visible = s > 0.005;
      if (child.visible) {
        anyVisible = true;
        child.scale.setScalar(s);
      }
    }
    root.visible = anyVisible;
  });

  return (
    <group>
      {/* 云纹星盘底座 */}
      <mesh ref={diskRef} geometry={diskGeo} position={[0, floorY - 0.02, 0]} renderOrder={-1} visible={false}>
        <shaderMaterial
          ref={diskMatRef}
          vertexShader={BASE_DISK_VERTEX}
          fragmentShader={BASE_DISK_FRAGMENT}
          uniforms={{ uTime: { value: 0 } }}
          transparent
          depthWrite={false}
          blending={THREE.NormalBlending}
        />
      </mesh>
      <group ref={groupRef}>
        {orbs.map((g, idx) => {
          const [w, h, d] = g.size;
          return (
            <group key={idx} position={g.pos} rotation={[0, g.rotY, 0]} visible={false}>
              <mesh scale={[w, h, d]}>
                <sphereGeometry args={[1, 18, 18]} />
                <meshStandardMaterial
                  color={g.color}
                  emissive={g.color}
                  emissiveIntensity={0.42}
                  roughness={0.22}
                  metalness={0.55}
                />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}
