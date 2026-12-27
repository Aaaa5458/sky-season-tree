import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SEASONS, type Season } from './gallery/seasons';
import './App.css';

function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${y}.${m}.${d}`;
}

function daysBetween(start: string, end: string): number {
  const a = Date.parse(`${start}T00:00:00Z`);
  const b = Date.parse(`${end}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

function shortEn(nameEn: string): string {
  return nameEn.replace(/^Season of /, '').replace(/^Season /, '');
}

function SeasonBadge({ season, big = false }: { season: Season; big?: boolean }) {
  return (
    <span className={big ? 'badge-frame badge-frame--big' : 'badge-frame'}>
      <span className="badge-halo" aria-hidden="true" />
      <span className="badge-ring" aria-hidden="true" />
      <img
        className="badge-img"
        src={season.icon}
        alt={`${season.nameZh}季节项链徽章`}
        width={192}
        height={192}
        loading={big ? 'eager' : 'lazy'}
        decoding="async"
        draggable={false}
      />
    </span>
  );
}

function SeasonDetail({
  season,
  index,
  onClose,
  onStep,
}: {
  season: Season;
  index: number;
  onClose: () => void;
  onStep: (delta: number) => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const days = daysBetween(season.start, season.end);

  useEffect(() => {
    closeRef.current?.focus();
  }, [index]);

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <article
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="season-modal-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="modal-glow" aria-hidden="true" />
        <button ref={closeRef} type="button" className="modal-close" onClick={onClose} aria-label="关闭详情">
          <span aria-hidden="true">×</span>
        </button>

        <header className="modal-head">
          <div className="modal-badge-col">
            <SeasonBadge season={season} big />
            <span className="modal-order">
              第 {String(season.id).padStart(2, '0')} 季 <i>/</i> {SEASONS.length}
            </span>
          </div>
          <div className="modal-title-col">
            <span className="season-chip">
              <span className="chip-dot" aria-hidden="true" />
              {season.year} · 国际服
            </span>
            <h2 id="season-modal-title">{season.nameZh}</h2>
            <p className="modal-en">{season.nameEn}</p>
            {season.aliasZh ? <p className="modal-alias">又称：{season.aliasZh}</p> : null}
            <dl className="fact-grid">
              <div>
                <dt>上线时间</dt>
                <dd>
                  {formatDate(season.start)} — {formatDate(season.end)}
                </dd>
              </div>
              <div>
                <dt>季节时长</dt>
                <dd>约 {days} 天（{Math.round(days / 7)} 周）</dd>
              </div>
              <div>
                <dt>上线年份</dt>
                <dd>{season.year} 年</dd>
              </div>
              <div>
                <dt>季节场景</dt>
                <dd>{season.location}</dd>
              </div>
            </dl>
          </div>
        </header>

        <div className="modal-body">
          <section className="detail-block">
            <h3>
              <span className="h3-mark" aria-hidden="true">✦</span>
              季节主题
            </h3>
            <p className="theme-text">{season.theme}</p>
          </section>

          <section className="detail-block">
            <h3>
              <span className="h3-mark" aria-hidden="true">✦</span>
              特色亮点
            </h3>
            <ul className="highlight-list">
              {season.highlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section className="detail-block">
            <h3>
              <span className="h3-mark" aria-hidden="true">✦</span>
              {season.spirits.length ? '代表先灵 / 向导' : '季节向导与说明'}
            </h3>
            {season.spirits.length ? (
              <div className="spirit-tags">
                {season.spirits.map((s) => (
                  <span className="spirit-tag" key={s}>
                    {s}
                  </span>
                ))}
              </div>
            ) : null}
            {season.spiritNote ? <p className={season.spirits.length ? 'spirit-note' : 'spirit-note spirit-note--solo'}>{season.spiritNote}</p> : null}
          </section>
        </div>

        <footer className="modal-foot">
          <button type="button" className="nav-btn" onClick={() => onStep(-1)}>
            <span aria-hidden="true">←</span> 上一季
          </button>
          <span className="foot-note">时间按国际服记录 · 中文名为国服常用名</span>
          <button type="button" className="nav-btn" onClick={() => onStep(1)}>
            下一季 <span aria-hidden="true">→</span>
          </button>
        </footer>
      </article>
    </div>
  );
}

export default function App() {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const lastFocusRef = useRef<number | null>(null);

  const open = useCallback((index: number) => {
    lastFocusRef.current = index;
    setActiveIndex(index);
  }, []);

  const close = useCallback(() => {
    setActiveIndex(null);
    const target = lastFocusRef.current;
    if (target != null) {
      window.setTimeout(() => {
        document.querySelector<HTMLButtonElement>(`[data-season="${target}"]`)?.focus({ preventScroll: true });
      }, 0);
    }
  }, []);

  const step = useCallback((delta: number) => {
    setActiveIndex((cur) => (cur == null ? cur : (cur + delta + SEASONS.length) % SEASONS.length));
  }, []);

  useEffect(() => {
    if (activeIndex == null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [activeIndex, close, step]);

  const activeSeason = activeIndex == null ? null : SEASONS[activeIndex];
  const yearRange = useMemo(() => {
    const years = SEASONS.map((s) => s.year);
    return `${Math.min(...years)} — ${Math.max(...years)}`;
  }, []);

  return (
    <div className="gallery-page">
      <div className="starfield starfield--far" aria-hidden="true" />
      <div className="starfield starfield--near" aria-hidden="true" />
      <div className="aurora aurora--left" aria-hidden="true" />
      <div className="aurora aurora--right" aria-hidden="true" />

      <header className="hero">
        <div className="wing-stage">
          <span className="wing-orbit wing-orbit--outer" aria-hidden="true" />
          <span className="wing-orbit wing-orbit--inner" aria-hidden="true" />
          <span className="wing-glow" aria-hidden="true" />
          <img className="wing-img" src="./sky/icons/wing.webp" alt="光遇光之翼" width={256} height={256} />
          <span className="spark spark--1" aria-hidden="true" />
          <span className="spark spark--2" aria-hidden="true" />
          <span className="spark spark--3" aria-hidden="true" />
        </div>
        <p className="hero-eyebrow">SKY · CHILDREN OF THE LIGHT</p>
        <h1 className="hero-title">光遇季节图鉴</h1>
        <p className="hero-sub">一路有光 · 所遇皆星河</p>
        <p className="hero-desc">循着季节项链上的徽记，重温从第一个季节到今天的每一段旅程。</p>
        <div className="hero-stats" aria-label="图鉴概览">
          <span><b>{SEASONS.length}</b> 个季节</span>
          <i aria-hidden="true" />
          <span><b>{yearRange}</b></span>
          <i aria-hidden="true" />
          <span>按上线时间由早到晚</span>
        </div>
      </header>

      <main className="gallery-main">
        <div className="section-rule" aria-hidden="true">
          <span />
          <b>✦</b>
          <span />
        </div>
        <div className="grid-head">
          <h2>季节徽章 · 全部季节</h2>
          <p>点击任意徽章，查看该季节的详细档案</p>
        </div>

        <section className="season-grid" aria-label="光遇季节列表">
          {SEASONS.map((season, index) => (
            <button
              key={season.id}
              type="button"
              className="season-card"
              data-season={index}
              aria-label={`第 ${season.id} 季 ${season.nameZh} ${season.year}，点击查看详情`}
              onClick={() => open(index)}
            >
              <span className="card-shine" aria-hidden="true" />
              <span className="card-no">{String(season.id).padStart(2, '0')}</span>
              <SeasonBadge season={season} />
              <span className="card-text">
                <span className={season.nameZh.length > 5 ? 'card-name card-name--long' : 'card-name'}>{season.nameZh}</span>
                <span className="card-meta">
                  <span className="card-year">{season.year}</span>
                  <span className="card-en">{shortEn(season.nameEn)}</span>
                </span>
              </span>
              <span className="card-cue" aria-hidden="true">查看详情 →</span>
            </button>
          ))}
        </section>

        <footer className="page-foot">
          <div className="foot-wing" aria-hidden="true">✦</div>
          <p>共收录 {SEASONS.length} 个季节 · {yearRange}</p>
          <p className="foot-small">
            季节顺序与上线时间依据 Sky 官方公告及公开 Wiki 核对整理，时间以国际服为准；中文名采用国服 / 华语玩家常用名。
          </p>
        </footer>
      </main>

      {activeSeason && activeIndex != null ? (
        <SeasonDetail season={activeSeason} index={activeIndex} onClose={close} onStep={step} />
      ) : null}
    </div>
  );
}
