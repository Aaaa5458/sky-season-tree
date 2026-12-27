import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.resolve(__dirname, '..');
const distDir = path.join(projectDir, 'dist-standalone');
const artifactsDir = path.join(projectDir, 'artifacts');
const outFile = path.join(artifactsDir, '光遇季节星河树-离线单文件.html');

const viteBin = path.join(projectDir, 'node_modules', 'vite', 'bin', 'vite.js');

execFileSync(process.execPath, [viteBin, 'build'], {
  cwd: projectDir,
  env: { ...process.env, STANDALONE: '1', STANDALONE_EMBED: '1' },
  stdio: 'inherit',
});

const htmlPath = path.join(distDir, 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');

// 移除外部 favicon / manifest / modulepreload 链接，保证 file:// 离线打开零 404
html = html
  .replace(/<link[^>]+rel=["'](?:icon|manifest|apple-touch-icon)["'][^>]*>\s*/gi, '')
  .replace(/<link[^>]+rel=["']modulepreload["'][^>]*>\s*/gi, '')
  .replace(/<link[^>]+rel=["']preload["'][^>]*>\s*/gi, '');

// 内联样式表
html = html.replace(/<link[^>]+rel=["']stylesheet["'][^>]*href=["']([^"']+)["'][^>]*>/gi, (_m, href) => {
  const assetPath = path.join(distDir, href.replace(/^\.?\//, ''));
  const css = fs.readFileSync(assetPath, 'utf8');
  return `<style>\n${css}\n</style>`;
});

// 内联模块脚本
html = html.replace(/<script[^>]*type=["']module["'][^>]*src=["']([^"']+)["'][^>]*><\/script>/gi, (_m, src) => {
  const assetPath = path.join(distDir, src.replace(/^\.?\//, ''));
  const js = fs.readFileSync(assetPath, 'utf8').replace(/<\/script/gi, '<\\/script');
  return `<script type="module">\n${js}\n</script>`;
});

fs.mkdirSync(artifactsDir, { recursive: true });
fs.writeFileSync(outFile, html, 'utf8');
fs.rmSync(distDir, { recursive: true, force: true });

const sizeMb = (fs.statSync(outFile).size / (1024 * 1024)).toFixed(2);
console.log(`Standalone HTML generated: ${outFile} (${sizeMb} MB)`);
