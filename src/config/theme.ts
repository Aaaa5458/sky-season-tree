// 光遇 · 季节星河树 —— 统一主题色板（红金 · 星夜 · 暖光）
// 所有组件优先从这里取色，避免各模块各写一套颜色。

export const SKY_THEME = {
  // 夜空与底色
  bg: '#1c070b',
  bgDeep: '#120407',
  bgWine: '#350b12',

  // 红
  crimson: '#8f1b26',
  red: '#d9323f',
  redBright: '#ff5548',
  coral: '#ff6f61',
  rose: '#ff9aa2',

  // 金
  gold: '#ffd36e',
  goldBright: '#ffeab4',
  goldDeep: '#d99a2b',
  champagne: '#f6cf8a',
  ivory: '#fff7e6',
  amber: '#ffb35c',
  ember: '#ff7a4d',

  // 光之翼
  wingGlow: '#fff2c2',

  // 通用数组（粒子 / 灯珠 / 彩带）
  lights: ['#fff8e6', '#ffe3a1', '#ffd36e', '#ffffff', '#ffb37a', '#ff8f80', '#ff9aa2', '#ffcf8a'],
  goldGlow: ['#fff7e6', '#ffeab4', '#ffd36e', '#ffb35c', '#ff8a6b', '#ffffff'],
  ribbon: ['#ffd36e', '#f0b04a', '#e8464f', '#ff7a5c', '#ffeab4'],
} as const;

export const SKY_BRAND = {
  title: '光遇 · 季节星河树',
  titleMain: '光遇 · 季节星河树',
  shortTitle: '季节星河树',
  subtitle: 'SKY · SEASON STAR TREE',
  tagline: '一路有光 · 所遇皆星河',
  footer: '光遇 · 季节星河树',
  storagePrefix: 'sky-season',
} as const;
