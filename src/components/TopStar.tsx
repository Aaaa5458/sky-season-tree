import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import * as THREE from 'three';
import { MathUtils } from 'three';
import {
  TREE_CONFIG,
  computeIntroMetrics,
  createSeededRandom,
  smoothstep,
  type TreeMode,
} from '../config/treeConfig';
import { SKY_THEME } from '../config/theme';
import { SKY_WING_URL } from '../config/skyAssets';
import { loadTextureWithRetry } from '../utils/resilientMedia';

// --- 1. 光之翼徽记 billboard 平面：纹理加载失败时由程序化金色光翼兜底 ---
const WING_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const WING_FRAGMENT = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uHasMap;
  uniform float uIgnite;
  uniform float uTime;
  varying vec2 vUv;

  // 程序化金色光翼兜底：对称双翼 + 暖金光晕
  vec3 proceduralWing(vec2 uv) {
    vec2 p = uv - 0.5;
    p.x *= 1.0;
    float wingL = smoothstep(0.0, 0.34, -p.x) * smoothstep(0.0, 0.30, p.y + 0.12);
    float wingR = smoothstep(0.0, 0.34, p.x) * smoothstep(0.0, 0.30, p.y + 0.12);
    float wing = max(wingL, wingR);
    float glow = exp(-length(p) * 2.4);
    vec3 gold = vec3(1.0, 0.83, 0.43);
    vec3 ivory = vec3(0.98, 0.95, 0.86);
    return mix(gold, ivory, glow) * wing;
  }

  void main() {
    vec4 texCol = texture2D(uMap, vUv);
    vec3 wingCol = uHasMap > 0.5 ? texCol.rgb : proceduralWing(vUv);
    float alpha = uHasMap > 0.5 ? texCol.a : smoothstep(0.0, 0.18, proceduralWing(vUv).r);

    // 暖金自发光叠加，深红背景上保持明亮醒目
    vec3 glowCol = vec3(1.0, 0.85, 0.55) * (0.35 + 0.65 * uIgnite);
    vec3 col = wingCol + glowCol * 0.25;
    col = clamp(col * (1.0 + 0.35 * uIgnite), 0.0, 1.6);
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
  }
`;

// --- 2. 暖金星芒 flare：横向 / 纵向 / 对角十字光束 + 边缘光晕 ---
const ORB_FLARE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ORB_FLARE_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uSurge;
  uniform float uSteady;
  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0 || (uSurge + uSteady) <= 0.002) discard;

    float edgeFade = smoothstep(0.98, 0.22, r);
    float outsideOrb = smoothstep(0.14, 0.24, r);
    float rimHalo = exp(-pow((r - 0.19) * 26.0, 2.0)) * 0.48;

    float horizStreak = exp(-abs(p.y) * 44.0) * exp(-abs(p.x) * 2.1) * outsideOrb;
    float vertStreak = exp(-abs(p.x) * 50.0) * exp(-abs(p.y) * 3.4) * outsideOrb;

    vec2 d = vec2(p.x + p.y, p.x - p.y) * 0.7071;
    float diag1 = exp(-abs(d.y) * 58.0) * exp(-abs(d.x) * 4.2) * outsideOrb;
    float diag2 = exp(-abs(d.x) * 58.0) * exp(-abs(d.y) * 4.2) * outsideOrb;

    vec2 kissP = p - vec2(0.0, -0.17);
    float kissR = length(kissP);
    float kissGlow = exp(-kissR * kissR * 82.0) + exp(-kissR * kissR * 24.0) * 0.16;

    float rayStrength = uSteady * 0.58 + uSurge * 0.44;
    vec3 goldHot = vec3(1.38, 1.18, 0.72);
    vec3 champagneWhite = vec3(1.35, 1.18, 0.90);
    vec3 ivoryWarm = vec3(1.28, 1.22, 1.05);

    vec3 col = goldHot * (horizStreak * 1.0 + vertStreak * 0.72 + (diag1 + diag2) * 0.50) * rayStrength;
    col += ivoryWarm * rimHalo * (0.48 + 0.26 * uSurge);
    col += champagneWhite * kissGlow * (uSurge * 0.32 + uSteady * 0.14);

    col = clamp(col, 0.0, 1.55);
    float alpha = clamp(
      (rimHalo * 0.44 + kissGlow * (uSurge * 0.28 + uSteady * 0.14) +
        (horizStreak * 0.80 + vertStreak * 0.54 + (diag1 + diag2) * 0.40) * rayStrength) * edgeFade,
      0.0,
      0.76
    );
    gl_FragColor = vec4(col, alpha);
  }
`;

// --- 3. 环绕徽记的细碎星火 corona ---
const CORONA_VERTEX = /* glsl */ `
  attribute float aPhase;
  attribute float aSize;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uScale;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float twinkle = 0.40 + 0.60 * sin(uTime * 3.2 + aPhase * 6.2831);
    vec3 pos = position * (1.0 + 0.03 * sin(uTime * 1.7 + aPhase * 6.2831));
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = clamp((aSize * uScale * 128.0) / max(1.5, -mvPos.z), 1.2, 11.0);
    vColor = aColor * (0.95 + 0.65 * twinkle);
    vAlpha = twinkle * 0.86;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const CORONA_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float r = length(p);
    if (r > 0.5) discard;
    float core = exp(-r * r * 24.0);
    float crossSpark = (exp(-abs(p.y) * 32.0) * exp(-abs(p.x) * 6.5) + exp(-abs(p.x) * 32.0) * exp(-abs(p.y) * 6.5)) * 0.42;
    float v = clamp(core + crossSpark, 0.0, 1.0);
    gl_FragColor = vec4(clamp(vColor * v, 0.0, 1.6), clamp(v * vAlpha * 0.82, 0.0, 0.78));
  }
`;

interface TopStarProps {
  mode: TreeMode;
  introTimeRef: MutableRefObject<number>;
}

export function TopStar({ mode, introTimeRef }: TopStarProps) {
  const groupRef = useRef<THREE.Group>(null);
  const wingPlaneRef = useRef<THREE.Mesh>(null);
  const wingMatRef = useRef<THREE.ShaderMaterial>(null);
  const coronaRef = useRef<THREE.Points>(null);
  const coronaMatRef = useRef<THREE.ShaderMaterial>(null);
  const flareRef = useRef<THREE.Mesh>(null);
  const flareMatRef = useRef<THREE.ShaderMaterial>(null);
  const chaosRef = useRef(0);
  const wingTexRef = useRef<THREE.Texture | null>(null);
  const hasMapRef = useRef(0);

  const wingUniforms = useMemo(
    () => ({ uMap: { value: null }, uHasMap: { value: 0 }, uIgnite: { value: 0 }, uTime: { value: 0 } }),
    []
  );
  const flareUniforms = useMemo(() => ({ uTime: { value: 0 }, uSurge: { value: 0 }, uSteady: { value: 0 } }), []);
  const coronaUniforms = useMemo(() => ({ uTime: { value: 0 }, uScale: { value: 1 } }), []);

  // 加载光之翼纹理：失败自动退避重试；全部失败则保持程序化金色光翼兜底
  useEffect(() => {
    const loader = new THREE.TextureLoader();
    let cancelled = false;
    loadTextureWithRetry(loader, SKY_WING_URL, {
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
        wingTexRef.current = tex;
        hasMapRef.current = 1;
        if (wingMatRef.current) {
          wingMatRef.current.uniforms.uMap.value = tex;
          wingMatRef.current.uniforms.uHasMap.value = 1;
        }
      })
      .catch(() => {
        // 保留程序化兜底，不显示占位卡片
        hasMapRef.current = 0;
      });

    return () => {
      cancelled = true;
      wingTexRef.current?.dispose();
    };
  }, []);

  // 环绕徽记的细碎星火
  const { coronaPos, coronaColors, coronaSizes, coronaPhases } = useMemo(() => {
    const rand = createSeededRandom(10102026);
    const count = 650;
    const coronaPos = new Float32Array(count * 3);
    const coronaColors = new Float32Array(count * 3);
    const coronaSizes = new Float32Array(count);
    const coronaPhases = new Float32Array(count);

    const palette = [
      new THREE.Color(SKY_THEME.ivory),
      new THREE.Color(SKY_THEME.goldBright),
      new THREE.Color(SKY_THEME.gold),
      new THREE.Color(SKY_THEME.champagne),
      new THREE.Color(SKY_THEME.rose),
    ];

    for (let i = 0; i < count; i++) {
      const u = rand() * 2 - 1;
      const phi = rand() * Math.PI * 2;
      const horiz = Math.sqrt(Math.max(0, 1 - u * u));
      const r = 1.98 + Math.pow(rand(), 1.65) * 0.67;
      coronaPos[i * 3] = r * horiz * Math.cos(phi);
      coronaPos[i * 3 + 1] = r * u;
      coronaPos[i * 3 + 2] = r * horiz * Math.sin(phi);

      const c = palette[Math.floor(rand() * palette.length)];
      coronaColors[i * 3] = c.r;
      coronaColors[i * 3 + 1] = c.g;
      coronaColors[i * 3 + 2] = c.b;
      coronaSizes[i] = 0.38 + Math.pow(rand(), 1.85) * 0.88;
      coronaPhases[i] = rand();
    }
    return { coronaPos, coronaColors, coronaSizes, coronaPhases };
  }, []);

  useFrame((state, delta) => {
    const metrics = computeIntroMetrics(introTimeRef.current);
    const t = metrics.t;
    const elapsed = state.clock.elapsedTime;
    const { upwardGrowEnd, orbBloomEnd, totalDuration } = TREE_CONFIG.intro;

    const targetChaos = mode === 'CHAOS' ? 1 : 0;
    chaosRef.current = MathUtils.damp(chaosRef.current, targetChaos, 3.0, delta);
    const scale = metrics.orbIgnite * (1 - chaosRef.current);

    if (groupRef.current) {
      groupRef.current.scale.setScalar(Math.max(0.0001, scale));
      groupRef.current.visible = scale > 0.005;
    }

    // 10.2–11.8s 点亮：orbIgnite 时间窗对应 upwardGrowEnd(10.2) → orbBloomEnd(11.8)
    const ignitionPeak =
      smoothstep(upwardGrowEnd - 0.15, upwardGrowEnd + 0.65, t) *
      (1 - smoothstep(orbBloomEnd - 0.1, totalDuration - 0.5, t));
    const steadyGlow = smoothstep(upwardGrowEnd - 0.35, upwardGrowEnd + 0.6, t) * (1 - chaosRef.current);

    if (wingMatRef.current) {
      wingMatRef.current.uniforms.uTime.value = elapsed;
      wingMatRef.current.uniforms.uIgnite.value = ignitionPeak;
      wingMatRef.current.uniforms.uHasMap.value = hasMapRef.current;
    }
    // billboard：徽记平面始终复制相机朝向，保证任意视角正面可见
    if (wingPlaneRef.current) {
      wingPlaneRef.current.quaternion.copy(state.camera.quaternion);
    }

    if (coronaRef.current && coronaMatRef.current) {
      coronaRef.current.rotation.y += delta * 0.20;
      coronaRef.current.rotation.z += delta * 0.07;
      coronaMatRef.current.uniforms.uTime.value = elapsed;
      coronaMatRef.current.uniforms.uScale.value = scale;
    }

    if (flareRef.current && flareMatRef.current) {
      flareRef.current.quaternion.copy(state.camera.quaternion);
      const flareScale = 20.0 + ignitionPeak * 5.5;
      flareRef.current.scale.setScalar(flareScale);
      flareMatRef.current.uniforms.uTime.value = elapsed;
      flareMatRef.current.uniforms.uSurge.value = ignitionPeak * (1 - chaosRef.current);
      flareMatRef.current.uniforms.uSteady.value = steadyGlow;
    }
  });

  return (
    <group ref={groupRef} position={[0, TREE_CONFIG.tree.height / 2 + 1.85, 0]}>
      <mesh ref={flareRef} renderOrder={1}>
        <planeGeometry args={[1, 1]} />
        <shaderMaterial
          ref={flareMatRef}
          vertexShader={ORB_FLARE_VERTEX}
          fragmentShader={ORB_FLARE_FRAGMENT}
          uniforms={flareUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      <Float speed={1.5} rotationIntensity={0.04} floatIntensity={0.11}>
        {/* 光之翼徽记 billboard 平面：宽约 4.2 世界单位，始终面向镜头 */}
        <mesh ref={wingPlaneRef} renderOrder={2}>
          <planeGeometry args={[4.2, 4.2]} />
          <shaderMaterial
            ref={wingMatRef}
            vertexShader={WING_VERTEX}
            fragmentShader={WING_FRAGMENT}
            uniforms={wingUniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>

        <points ref={coronaRef} renderOrder={3}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[coronaPos, 3]} />
            <bufferAttribute attach="attributes-aColor" args={[coronaColors, 3]} />
            <bufferAttribute attach="attributes-aSize" args={[coronaSizes, 1]} />
            <bufferAttribute attach="attributes-aPhase" args={[coronaPhases, 1]} />
          </bufferGeometry>
          <shaderMaterial
            ref={coronaMatRef}
            vertexShader={CORONA_VERTEX}
            fragmentShader={CORONA_FRAGMENT}
            uniforms={coronaUniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </points>
      </Float>
    </group>
  );
}
