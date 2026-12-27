import * as THREE from 'three';

/**
 * 素材加载的容错工具：CDN/GitHub Pages 边缘缓存切换、短暂 503/404 时
 * 自动退避重试（带 cache-bust 查询参数绕过坏缓存），避免一次失败就永久退回占位卡。
 */

export interface RetryOptions {
  /** 首次失败后的重试次数（默认 3） */
  retries?: number;
  /** 首次重试等待毫秒数（后续按 1.7 倍退避，默认 450ms） */
  baseDelayMs?: number;
  /** 单次尝试超时毫秒数（默认 20000ms） */
  timeoutMs?: number;
  /** 退避间隔上限毫秒数（默认 4000ms） */
  maxDelayMs?: number;
  /** 每次失败即将重试时回调（attempt 为刚失败的尝试序号，从 1 开始） */
  onRetry?: (attempt: number, error?: unknown) => void;
}

const DEFAULT_RETRY: Required<Omit<RetryOptions, 'onRetry'>> = {
  retries: 3,
  baseDelayMs: 450,
  timeoutMs: 20000,
  maxDelayMs: 4000,
};


function backoffMs(base: number, failedAttempt: number, maxDelayMs: number): number {
  return Math.min(maxDelayMs, base * Math.pow(1.7, failedAttempt - 1)) + Math.random() * 140;
}

function isInlineUrl(url: string): boolean {
  return /^(data|blob):/i.test(url);
}

/** 第 0 次用原始地址；重试时附加 cache-bust 参数，绕过边缘节点缓存的错误响应 */
export function toRetryUrl(url: string, attempt: number): string {
  if (attempt <= 0 || isInlineUrl(url)) return url;
  const clean = url.split('#')[0];
  const sep = clean.includes('?') ? '&' : '?';
  return `${clean}${sep}media_retry=${attempt}&t=${Date.now()}`;
}

export function loadImageWithRetry(
  url: string,
  opts: RetryOptions = {}
): Promise<HTMLImageElement> {
  const { retries, baseDelayMs, timeoutMs, maxDelayMs, onRetry } = { ...DEFAULT_RETRY, ...opts };
  return new Promise((resolve, reject) => {
    let attempt = 0;
    let settled = false;

    const run = () => {
      const img = new Image();
      if (!isInlineUrl(url)) img.crossOrigin = 'anonymous';
      let attemptDone = false;

      const finishFail = () => {
        if (attemptDone || settled) return;
        attemptDone = true;
        window.clearTimeout(timer);
        img.onload = null;
        img.onerror = null;
        attempt += 1;
        if (attempt <= retries) {
          onRetry?.(attempt);
          window.setTimeout(() => {
            if (!settled) run();
          }, backoffMs(baseDelayMs, attempt, maxDelayMs));
        } else if (!settled) {
          settled = true;
          reject(new Error(`image load failed after ${retries + 1} attempts: ${url}`));
        }
      };

      const timer = window.setTimeout(() => {
        if (!attemptDone) {
          try {
            img.src = '';
          } catch {}
          finishFail();
        }
      }, timeoutMs);

      img.onload = () => {
        if (attemptDone || settled) return;
        attemptDone = true;
        window.clearTimeout(timer);
        settled = true;
        resolve(img);
      };
      img.onerror = finishFail;
      img.src = toRetryUrl(url, attempt);
    };

    run();
  });
}

export function loadTextureWithRetry(
  loader: THREE.TextureLoader,
  url: string,
  opts: RetryOptions = {}
): Promise<THREE.Texture> {
  const { retries, baseDelayMs, timeoutMs, maxDelayMs, onRetry } = { ...DEFAULT_RETRY, ...opts };
  return new Promise((resolve, reject) => {
    let attempt = 0;
    let settled = false;

    const run = () => {
      let attemptDone = false;

      const finishFail = (err?: unknown) => {
        if (attemptDone || settled) return;
        attemptDone = true;
        window.clearTimeout(timer);
        attempt += 1;
        if (attempt <= retries) {
          onRetry?.(attempt, err);
          window.setTimeout(() => {
            if (!settled) run();
          }, backoffMs(baseDelayMs, attempt, maxDelayMs));
        } else if (!settled) {
          settled = true;
          reject(
            err instanceof Error
              ? err
              : new Error(`texture load failed after ${retries + 1} attempts: ${url}`)
          );
        }
      };

      const timer = window.setTimeout(() => finishFail(new Error('texture load timeout')), timeoutMs);

      loader.load(
        toRetryUrl(url, attempt),
        (tex) => {
          if (attemptDone || settled) {
            // 超时后才返回的纹理直接释放，避免显存泄漏
            tex.dispose();
            return;
          }
          attemptDone = true;
          window.clearTimeout(timer);
          settled = true;
          resolve(tex);
        },
        undefined,
        (err) => finishFail(err)
      );
    };

    run();
  });
}

export interface VideoLoadResult {
  ok: boolean;
  aspect: number;
}

/**
 * 给已存在的 <video> 赋 src 并在 transient 错误时重试。
 * 返回 loadedmetadata 时的宽高比；全部失败返回 { ok:false, aspect:16/9 }。
 */
export function loadVideoWithRetry(
  video: HTMLVideoElement,
  url: string,
  opts: RetryOptions = {}
): Promise<VideoLoadResult> {
  const { retries, baseDelayMs, timeoutMs, maxDelayMs, onRetry } = {
    ...DEFAULT_RETRY,
    timeoutMs: 12000,
    ...opts,
  };
  return new Promise((resolve) => {
    let attempt = 0;
    let settled = false;

    let pending = false;
    let timer = 0;

    const finish = (result: VideoLoadResult) => {
      if (settled) return;
      settled = true;
      video.removeEventListener('loadedmetadata', onLoaded);
      video.removeEventListener('error', onError);
      resolve(result);
    };

    const onLoaded = () => {
      if (settled || !pending) return;
      pending = false;
      window.clearTimeout(timer);
      const asp =
        video.videoWidth > 0 && video.videoHeight > 0 ? video.videoWidth / video.videoHeight : 16 / 9;
      finish({ ok: true, aspect: asp });
    };

    const onError = () => {
      if (settled || !pending) return;
      pending = false;
      window.clearTimeout(timer);
      retryNext();
    };

    const retryNext = () => {
      attempt += 1;
      if (attempt <= retries) {
        onRetry?.(attempt);
        window.setTimeout(() => {
          if (!settled) run();
        }, backoffMs(baseDelayMs, attempt, maxDelayMs));
      } else {
        finish({ ok: false, aspect: 16 / 9 });
      }
    };

    const run = () => {
      pending = true;
      timer = window.setTimeout(() => {
        if (settled || !pending) return;
        pending = false;
        retryNext();
      }, timeoutMs);
      video.src = toRetryUrl(url, attempt);
      video.load();
    };

    video.addEventListener('loadedmetadata', onLoaded);
    video.addEventListener('error', onError);
    run();
  });
}
