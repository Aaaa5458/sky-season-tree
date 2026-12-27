// 光遇 · 季节星河树 —— 静态素材契约
// 所有 public 下的素材路径集中定义，组件与加载门都从这里引用。

export const SKY_SEASON_ICON_COUNT = 31;

export const SKY_HERO_URL = 'sky/hero.webp';
export const SKY_ORIGINAL_URL = 'sky/season-necklace.jpg';
export const SKY_WING_URL = 'sky/icons/wing.webp';

/** 31 枚季节项链圆章，按从上到下、从左到右编号 season-01 … season-31 */
export const SKY_SEASON_ICON_URLS: string[] = Array.from(
  { length: SKY_SEASON_ICON_COUNT },
  (_, i) => `sky/icons/season-${String(i + 1).padStart(2, '0')}.webp`,
);

/**
 * 首屏加载门需要预加载的核心素材（主视觉 + 光之翼 + 31 枚季节项链圆章）。
 * 全部为站点同源小图，正常网络下首访 1 秒内即可就绪。
 */
export const SKY_BOOT_ASSETS: string[] = [SKY_HERO_URL, SKY_WING_URL, ...SKY_SEASON_ICON_URLS];

/** 兼容旧模板的 MediaItem 形状（默认没有任何内置照片/视频） */
export interface SkyMediaItem {
  kind: 'image' | 'video';
  url: string;
  posterUrl?: string;
}
