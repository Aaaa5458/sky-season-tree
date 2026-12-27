import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { WishItem } from './WishStars';

interface Slot {
  dx: number; // vw
  dy: number; // vh
  sc: number;
  rot: number;
  rot2: number;
}

const BURST_MAX = 5;
const BURST_STEP = 0.78; // 每条祝福破屏的间隔（秒）
const BURST_POP = 2.45; // 单条从弹出到定格就位的时长（秒）
const BURST_TAIL_HOLD = 1.75; // 全部就位后一起定格的时长（秒）
const BURST_FADE = 0.75; // 整层淡出时长（秒）

function clamp(n: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, n));
}

function buildSlots(count: number, portrait: boolean): Slot[] {
  const slots: Slot[] = [];
  if (portrait) {
    // 手机竖屏：上下居中排成一列，不挤角落
    const spread = count <= 1 ? 0 : count === 2 ? 13 : 52 / (count - 1);
    for (let i = 0; i < count; i++) {
      const dy = (i - (count - 1) / 2) * spread;
      slots.push({
        dx: 0,
        dy,
        sc: i === count - 1 ? 1.06 : 0.94,
        rot: i % 2 === 0 ? -2.5 : 2.5,
        rot2: i % 2 === 0 ? -1.2 : 1.2,
      });
    }
    return slots;
  }
  // 桌面横屏：最后一条在正中最醒目，其余分列左右上下
  if (count === 1) {
    slots.push({ dx: 0, dy: -1, sc: 1.18, rot: 0, rot2: 0 });
    return slots;
  }
  const side = count - 1;
  for (let i = 0; i < side; i++) {
    const dy = side === 1 ? -4 : -25 + (i / (side - 1)) * 50;
    slots.push({
      dx: i % 2 === 0 ? -23 : 23,
      dy,
      sc: 0.74,
      rot: i % 2 === 0 ? -3 : 3,
      rot2: i % 2 === 0 ? -1.5 : 1.5,
    });
  }
  slots.push({ dx: 0, dy: -1, sc: 1.04, rot: 0, rot2: 0 });
  return slots;
}

function buildParticles(seed: number): Array<{ ex: number; ey: number; size: number; hue: string }> {
  const out: Array<{ ex: number; ey: number; size: number; hue: string }> = [];
  let s = seed;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
  const warmHues = ['#ffe9a8', '#ffd36e', '#ff9aa2', '#ff6f61', '#fff7e6'];
  for (let i = 0; i < 34; i++) {
    const ang = rand() * Math.PI * 2;
    const dist = 18 + rand() * 40; // vmin
    out.push({
      ex: Math.cos(ang) * dist * 1.25,
      ey: Math.sin(ang) * dist,
      size: 3 + rand() * 7,
      hue: warmHues[Math.floor(rand() * warmHues.length)],
    });
  }
  return out;
}

const BURST_CSS = `
.wb-layer{position:absolute;inset:0;z-index:30;pointer-events:none;overflow:hidden;
  font-family:"PingFang SC","Microsoft YaHei","Noto Sans SC","Noto Serif SC",sans-serif;
  animation:wbDismiss var(--wb-fade,0.75s) ease-in var(--wb-out,7s) forwards;}
@keyframes wbDismiss{0%{opacity:1}100%{opacity:0}}
.wb-item{position:absolute;left:50%;top:50%;white-space:nowrap;font-weight:800;letter-spacing:.05em;
  color:#ffeab4;
  text-shadow:0 0 12px rgba(255,211,110,.98),0 0 34px rgba(217,50,63,.85),0 0 76px rgba(255,150,48,.6);
  opacity:0;transform:translate(-50%,-50%) scale(.05);will-change:transform,opacity,filter;
  animation-name:wbPop;animation-duration:var(--wb-dur);animation-delay:var(--wb-delay);
  animation-timing-function:cubic-bezier(.22,.9,.28,1);animation-fill-mode:both;}
@keyframes wbPop{
  0%{opacity:0;transform:translate(calc(var(--wb-dx) * .16 - 50%),calc(var(--wb-dy) * .16 - 50%)) scale(.04) rotate(0deg);filter:blur(30px) brightness(3);}
  9%{opacity:1;}
  36%{opacity:1;transform:translate(-50%,-50%) scale(2.75) rotate(var(--wb-rot));filter:blur(0) brightness(1.75);}
  48%{transform:translate(-50%,-50%) scale(2.0) rotate(var(--wb-rot));filter:blur(0) brightness(1.25);}
  59%{transform:translate(-50%,-50%) scale(2.42) rotate(var(--wb-rot));filter:blur(0) brightness(1.4);}
  80%{opacity:1;transform:translate(calc(var(--wb-dx) - 50%),calc(var(--wb-dy) - 50%)) scale(var(--wb-sc)) rotate(var(--wb-rot2));filter:blur(0) brightness(1);}
  100%{opacity:1;transform:translate(calc(var(--wb-dx) - 50%),calc(var(--wb-dy) - 50%)) scale(var(--wb-sc)) rotate(var(--wb-rot2));filter:blur(0) brightness(1);}
}
.wb-flash{position:absolute;left:50%;top:50%;width:56vmin;height:56vmin;margin:-28vmin 0 0 -28vmin;border-radius:50%;
  background:radial-gradient(circle,rgba(255,250,225,.95) 0%,rgba(255,214,120,.62) 30%,rgba(255,170,70,.18) 55%,rgba(255,170,70,0) 72%);
  opacity:0;will-change:transform,opacity;animation:wbFlash 1.05s ease-out var(--wb-delay) both;}
@keyframes wbFlash{0%{opacity:0;transform:scale(.05);}12%{opacity:.95;transform:scale(.42);}100%{opacity:0;transform:scale(2.3);}}
.wb-ring{position:absolute;left:50%;top:50%;width:34vmin;height:34vmin;margin:-17vmin 0 0 -17vmin;border-radius:50%;
  border:3px solid rgba(255,228,160,.85);box-shadow:0 0 34px rgba(255,200,100,.7);opacity:0;will-change:transform,opacity;
  animation:wbRing 1.1s cubic-bezier(.16,.8,.3,1) var(--wb-delay) both;}
@keyframes wbRing{0%{opacity:0;transform:scale(.06);}14%{opacity:.9;}100%{opacity:0;transform:scale(3.4);}}
.wb-particle{position:absolute;left:50%;top:50%;border-radius:50%;opacity:0;will-change:transform,opacity;
  box-shadow:0 0 10px rgba(255,220,140,.95);animation:wbFly 1.35s cubic-bezier(.15,.75,.3,1) var(--wb-delay) both;}
@keyframes wbFly{0%{opacity:0;transform:translate(-50%,-50%) scale(.2);}10%{opacity:1;transform:translate(calc(var(--wb-ex) * .18 - 50%),calc(var(--wb-ey) * .18 - 50%)) scale(1);}100%{opacity:0;transform:translate(var(--wb-ex) - 50%,var(--wb-ey) - 50%) scale(.15);}}
`;

/**
 * 破屏开场：页面一打开，祝福语从屏幕正中心由远及近、由小到大"撞"出来，
 * 放大回弹后定格散到周围，伴随闪光、冲击环与金色粒子；手机竖屏自动改为居中竖排。
 */
export function BlessingBurst({
  active,
  wishes,
  nonce = 0,
}: {
  active: boolean;
  wishes: WishItem[];
  nonce?: number;
}) {
  const [runId, setRunId] = useState(0);
  const prevActive = useRef(false);
  const prevNonce = useRef(nonce);
  const portrait = useMemo(
    () => (typeof window !== 'undefined' ? window.innerWidth <= 640 || window.innerWidth < window.innerHeight * 0.9 : false),
    []
  );
  const reduced = useMemo(
    () => (typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false),
    []
  );

  useEffect(() => {
    const restarted = nonce !== prevNonce.current;
    if (active && (!prevActive.current || restarted)) setRunId((r) => r + 1);
    prevActive.current = active;
    prevNonce.current = nonce;
  }, [active, nonce]);

  const items = useMemo(() => {
    const valid = wishes.filter((w) => w.text.trim().length > 0).slice(-BURST_MAX);
    if (valid.length === 0) return [];
    const slots = buildSlots(valid.length, portrait);
    return valid.map((w, i) => {
      const text = w.text.trim();
      const len = Math.max(4, Array.from(text).length);
      const fontVw = portrait
        ? clamp(86 / len, 3.0, 8.2)
        : clamp(72 / len, 2.0, 6.4);
      return {
        id: w.id,
        text,
        slot: slots[i],
        delay: 0.22 + i * BURST_STEP,
        fontVw,
      };
    });
  }, [wishes, portrait]);

  const particles = useMemo(() => buildParticles(20261225 + runId * 97), [runId]);

  if (!active) return null;

  const lastDelay = items.length > 0 ? 0.22 + (items.length - 1) * BURST_STEP : 0;
  const outDelay = lastDelay + BURST_POP + BURST_TAIL_HOLD;
  const totalDur = outDelay + BURST_FADE;

  return (
    <div
      className="wb-layer"
      key={runId}
      aria-hidden="true"
      data-burst={reduced ? 'reduced' : 'on'}
      style={
        reduced
          ? { display: 'none' }
          : ({
              ['--wb-out' as string]: `${outDelay.toFixed(2)}s`,
              ['--wb-fade' as string]: `${BURST_FADE}s`,
            } as CSSProperties)
      }
    >
      <style>{BURST_CSS}</style>
      {/* 中心暖光晕，衬托破屏瞬间 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 50% 46%, rgba(255,214,130,0.20) 0%, rgba(255,180,90,0.08) 22%, rgba(255,180,90,0) 46%)',
          animation: `wbAmbient ${totalDur.toFixed(2)}s ease-in-out both`,
        }}
      />
      <style>{`@keyframes wbAmbient{0%{opacity:0}8%{opacity:1}78%{opacity:.85}100%{opacity:0}}`}</style>

      {items.map((it) => (
        <Fragment key={`fx-${it.id}`}>
          <div className="wb-flash" style={{ ['--wb-delay' as string]: `${it.delay}s` } as CSSProperties} />
          <div className="wb-ring" style={{ ['--wb-delay' as string]: `${it.delay}s` } as CSSProperties} />
        </Fragment>
      ))}

      {items.map((it) => (
        <div
          key={it.id}
          className="wb-item"
          style={
            {
              ['--wb-dx' as string]: `${it.slot.dx}vw`,
              ['--wb-dy' as string]: `${it.slot.dy}vh`,
              ['--wb-sc' as string]: `${it.slot.sc}`,
              ['--wb-rot' as string]: `${it.slot.rot}deg`,
              ['--wb-rot2' as string]: `${it.slot.rot2}deg`,
              ['--wb-delay' as string]: `${it.delay}s`,
              ['--wb-dur' as string]: `${BURST_POP}s`,
              fontSize: `clamp(${portrait ? 17 : 20}px, ${it.fontVw.toFixed(2)}vw, ${portrait ? 54 : 92}px)`,
            } as CSSProperties
          }
        >
          {it.text}
        </div>
      ))}

      {particles.map((p, i) => {
        // 粒子延迟覆盖所有破屏时刻，每个时刻都炸开一簇
        const popIndex = i % Math.max(1, items.length);
        const delay = 0.22 + popIndex * BURST_STEP + (i % 3) * 0.03;
        return (
          <span
            key={`p-${runId}-${i}`}
            className="wb-particle"
            style={
              {
                ['--wb-ex' as string]: `${p.ex.toFixed(1)}vmin`,
                ['--wb-ey' as string]: `${p.ey.toFixed(1)}vmin`,
                ['--wb-delay' as string]: `${delay}s`,
                width: p.size,
                height: p.size,
                background: p.hue,
              } as CSSProperties
            }
          />
        );
      })}
    </div>
  );
}
