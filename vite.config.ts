import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const isStandalone = process.env.STANDALONE === '1';

const MIME_BY_EXT: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  avif: 'image/avif',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
};

/**
 * 需要在单文件离线构建中内嵌的 sky/ 素材：主视觉、光之翼、31 枚季节印记圆章与项链原图。
 */
const SKY_INLINE_URLS: string[] = [
  'sky/hero.webp',
  'sky/icons/wing.webp',
  'sky/season-necklace.jpg',
  ...Array.from({ length: 31 }, (_, i) =>
    `sky/icons/season-${String(i + 1).padStart(2, '0')}.webp`
  ),
];

function skyUrlToDataUrl(rootDir: string, relUrl: string): string {
  const absPath = path.resolve(rootDir, 'public', decodeURIComponent(relUrl));
  const ext = path.extname(absPath).slice(1).toLowerCase();
  const mime = MIME_BY_EXT[ext] || 'application/octet-stream';
  return `data:${mime};base64,${fs.readFileSync(absPath).toString('base64')}`;
}

/**
 * virtual:photo-manifest —— 默认不内置任何回忆素材 / 背景视频。
 * 保留 MediaItem 类型导出与 defaultMediaItems / backgroundVideoItems 空数组导出，
 * 自定义上传的回忆由 localMediaStore（IndexedDB）在运行时注入。
 */
function photoManifestPlugin(): Plugin {
  const virtualId = 'virtual:photo-manifest';
  const resolvedVirtualId = '\0' + virtualId;
  let rootDir = process.cwd();
  const inlineData: Record<string, string> = {};

  return {
    name: 'photo-manifest-plugin',
    configResolved(config) {
      rootDir = config.root;
      if (isStandalone && process.env.STANDALONE_EMBED === '1') {
        for (const url of SKY_INLINE_URLS) {
          const absPath = path.resolve(rootDir, 'public', decodeURIComponent(url));
          if (fs.existsSync(absPath)) inlineData[url] = skyUrlToDataUrl(rootDir, url);
        }
      }
    },
    resolveId(id) {
      if (id === virtualId) return resolvedVirtualId;
    },
    load(id) {
      if (id !== resolvedVirtualId) return null;
      return [
        `export const defaultMediaItems = [];`,
        `export const backgroundVideoItems = [];`,
      ].join('\n');
    },
    // 单文件离线构建：把源码里的 sky/ 素材字符串字面量直接替换为 base64 data URL，
    // 这样其它组件（季节印记圆章等）无需额外导入即可在离线 HTML 内正常显示。
    transform(code, id) {
      if (!isStandalone || process.env.STANDALONE_EMBED !== '1') return null;
      if (!/\.(?:ts|tsx|js|jsx)$/.test(id)) return null;
      let out = code;
      for (const [url, data] of Object.entries(inlineData)) {
        const escaped = url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        // 单引号 / 双引号字面量与无插值模板字面量都替换（react 插件的 esbuild 可能改写引号风格）
        out = out.replace(new RegExp(`(['"\`])${escaped}\\1`, 'g'), JSON.stringify(data));
        out = out.replace(new RegExp('`' + escaped + '`', 'g'), JSON.stringify(data));
      }
      // skyAssets.ts 中季节圆章 URL 由模板字符串拼接生成，单独把数组改写为显式 data URL 清单。
      if (id.endsWith('config/skyAssets.ts')) {
        const seasonUrls = Array.from({ length: 31 }, (_, i) => {
          const rel = `sky/icons/season-${String(i + 1).padStart(2, '0')}.webp`;
          return inlineData[rel] ?? rel;
        });
        out = out.replace(
          /export const SKY_SEASON_ICON_URLS[\s\S]*?\);/,
          `export const SKY_SEASON_ICON_URLS = ${JSON.stringify(seasonUrls)};`
        );
      }
      return out === code ? null : { code: out, map: null };
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), photoManifestPlugin()],
  ...(isStandalone
    ? {
        build: {
          outDir: 'dist-standalone',
          emptyOutDir: true,
          cssCodeSplit: false,
          assetsInlineLimit: 100_000_000,
          rollupOptions: {
            output: {
              inlineDynamicImports: true,
            },
          },
        },
      }
    : {}),
});
