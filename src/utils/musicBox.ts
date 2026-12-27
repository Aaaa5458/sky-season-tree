// 星铃音乐盒：完全用振荡器合成一首原创五声音阶摇篮曲（八音盒 / 风铃质感），
// 无任何外部音频文件。首次调用需在用户手势（点击）内触发，以符合浏览器自动播放策略。

type NoteName =
  | 'C4' | 'D4' | 'E4' | 'G4' | 'A4'
  | 'C5' | 'D5' | 'E5' | 'G5' | 'A5' | 'C6' | 'E6';

const FREQ: Record<NoteName, number> = {
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  G4: 392.0,
  A4: 440.0,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  G5: 783.99,
  A5: 880.0,
  C6: 1046.5,
  E6: 1318.51,
};

/** [音名 | null(休止), 拍数] —— 五声音阶 C D E G A，舒缓摇篮曲 */
const MELODY: Array<[NoteName | null, number]> = [
  // 第一段：温柔上行
  ['E5', 1], ['G5', 1], ['A5', 1], ['G5', 1],
  ['E5', 1], ['D5', 1], ['C5', 2],
  ['D5', 1], ['E5', 1], ['G5', 1], ['E5', 1],
  ['D5', 1], ['C5', 1], [null, 2],
  // 第二段：回落舒展
  ['C5', 1], ['D5', 1], ['E5', 1], ['D5', 1],
  ['C5', 1], ['A4', 1], ['G4', 2],
  ['A4', 1], ['C5', 1], ['D5', 1], ['C5', 1],
  ['A4', 2], [null, 2],
  // 第三段：月光般的高音回响
  ['E5', 1], ['A5', 1], ['G5', 1], ['E5', 1],
  ['D5', 1], ['E5', 1], ['G5', 2],
  ['D5', 1], ['C5', 1], ['A4', 1], ['G4', 1],
  ['C5', 2], [null, 2],
  // 尾段：轻轻收束
  ['G4', 1], ['A4', 1], ['C5', 1], ['D5', 1],
  ['E5', 1], ['C5', 1], [null, 2],
  [null, 1], ['E6', 2], [null, 1],
];

/** 低八度垫音，每段开头轻响，模拟风铃和鸣 */
const BASS: Array<[NoteName | null, number]> = [
  ['C4', 4], ['G4', 4],
  ['A4', 4], ['G4', 4],
  ['C4', 4], ['G4', 4],
  ['A4', 4], [null, 4],
];

const BEAT_SEC = 0.46;
const MASTER_VOLUME = 0.72;
const NOTE_GAIN = 0.14;
const BASS_GAIN = 0.07;

let audioCtx: AudioContext | null = null;
let master: GainNode | null = null;
let loopTimer: number | null = null;
let nextLoopAt = 0;
let playing = false;

function ensureContext(): AudioContext {
  if (!audioCtx) {
    const Ctor: typeof AudioContext =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = new Ctor();
    master = audioCtx.createGain();
    master.gain.value = 0;
    master.connect(audioCtx.destination);
  }
  return audioCtx;
}

/** 单个铃音音符：正弦基音 + 高八度三角波泛音，指数衰减模拟八音盒 / 风铃质感 */
function scheduleBell(time: number, freq: number, duration: number, gain: number) {
  if (!audioCtx || !master) return;
  const attack = 0.012;
  const release = Math.max(0.5, duration * 2.2);

  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, time);
  g.gain.setValueAtTime(0.0001, time);
  g.gain.linearRampToValueAtTime(gain, time + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, time + release);
  osc.connect(g);
  g.connect(master);
  osc.start(time);
  osc.stop(time + release + 0.05);

  const shimmer = audioCtx.createOscillator();
  const shimmerGain = audioCtx.createGain();
  shimmer.type = 'triangle';
  shimmer.frequency.setValueAtTime(freq * 2, time);
  shimmerGain.gain.setValueAtTime(0.0001, time);
  shimmerGain.gain.linearRampToValueAtTime(gain * 0.2, time + attack);
  shimmerGain.gain.exponentialRampToValueAtTime(0.0001, time + release * 0.6);
  shimmer.connect(shimmerGain);
  shimmerGain.connect(master);
  shimmer.start(time);
  shimmer.stop(time + release + 0.05);
}

function scheduleLoop(startAt: number): number {
  let t = startAt;
  for (const [note, beats] of MELODY) {
    const dur = beats * BEAT_SEC;
    if (note) scheduleBell(t, FREQ[note], dur, NOTE_GAIN);
    t += dur;
  }
  // 垫音与主旋律对齐排程
  let bt = startAt;
  for (const [note, beats] of BASS) {
    const dur = beats * BEAT_SEC;
    if (note) scheduleBell(bt, FREQ[note], dur, BASS_GAIN);
    bt += dur;
  }
  return t;
}

function tick() {
  if (!audioCtx || !playing) return;
  const now = audioCtx.currentTime;
  if (nextLoopAt < now + 1.2) {
    nextLoopAt = scheduleLoop(Math.max(nextLoopAt, now + 0.08));
  }
  loopTimer = window.setTimeout(tick, 400);
}

export async function startMusicBox(): Promise<void> {
  const ctx = ensureContext();
  if (ctx.state === 'suspended') await ctx.resume();
  if (!master) return;
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setTargetAtTime(MASTER_VOLUME, ctx.currentTime, 0.12);
  if (!playing) {
    playing = true;
    nextLoopAt = ctx.currentTime + 0.15;
    tick();
  }
}

export function stopMusicBox(): void {
  playing = false;
  if (loopTimer !== null) {
    window.clearTimeout(loopTimer);
    loopTimer = null;
  }
  if (audioCtx && master) {
    // 换掉旧 master：已排期的音符随旧节点淡出并断开，重开时不会与新一轮旋律叠加
    const old = master;
    old.gain.cancelScheduledValues(audioCtx.currentTime);
    old.gain.setTargetAtTime(0, audioCtx.currentTime, 0.05);
    window.setTimeout(() => {
      try {
        old.disconnect();
      } catch {
        // 已断开则忽略
      }
    }, 700);
    master = audioCtx.createGain();
    master.gain.value = 0;
    master.connect(audioCtx.destination);
  }
}
