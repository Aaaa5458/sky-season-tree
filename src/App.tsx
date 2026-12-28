import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SEASONS, type GraduationGift, type Season } from './gallery/seasons';
import './App.css';

function formatDate(iso: string | null): string {
  if (!iso) return '待官方公布';
  const [y, m, d] = iso.split('-');
  return `${y}.${m}.${d}`;
}

function ClockIcon() {
  return (
    <svg className="h3-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </svg>
  );
}

function GiftIcon() {
  return (
    <svg className="h3-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="10" width="16" height="10" rx="2" />
      <path d="M12 10v10M4 10h16M12 10c-2-3.2-5-3.2-5-1.2s3 1.2 5 1.2c2 0 5 .8 5-1.2s-3-2-5 1.2" />
    </svg>
  );
}

function giftAlt(season: Season, gift: GraduationGift): string {
  return `${season.nameZh}毕业礼：${gift.name}`;
}

function GiftMedia({ season, gift, className = '' }: { season: Season; gift: GraduationGift; className?: string }) {
  if (!gift.image) {
    return (
      <span className={`gift-media gift-media--missing ${className}`.trim()} role="img" aria-label={`${gift.name}图片暂缺`}>
        <span>暂缺</span>
      </span>
    );
  }
  return (
    <img
      className={`gift-media ${className}`.trim()}
      src={`./${gift.image}`}
      alt={giftAlt(season, gift)}
      width={512}
      height={512}
      loading="lazy"
      decoding="async"
      draggable={false}
    />
  );
}

function GiftLightbox({
  season,
  gift,
  onClose,
}: {
  season: Season;
  gift: GraduationGift;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
  }, [gift.key]);

  return (
    <div className="lightbox-backdrop" role="presentation" onMouseDown={onClose}>
      <article
        className="lightbox"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gift-lightbox-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <button ref={closeRef} type="button" className="lightbox-close" onClick={onClose} aria-label="关闭放大图">
          <span aria-hidden="true">×</span>
        </button>
        <div className="lightbox-media">
          <span className="lightbox-glow" aria-hidden="true" />
          {gift.image ? (
            <img
              className="lightbox-img"
              src={`./${gift.image}`}
              alt={`${giftAlt(season, gift)} 放大图`}
              width={512}
              height={512}
              decoding="async"
              draggable={false}
            />
          ) : (
            <div className="lightbox-missing">
              <span className="lightbox-missing-mark" aria-hidden="true">?</span>
              <strong>图片暂缺</strong>
              <p>暂未找到能确认对应本件毕业礼的清晰素材，不用徽章或其他装扮代替。</p>
            </div>
          )}
        </div>
        <div className="lightbox-info">
          <span className="lightbox-season">第 {String(season.id).padStart(2, '0')} 季 · {season.nameZh}</span>
          <h3 id="gift-lightbox-title">{gift.name}</h3>
          {gift.alias ? <p className="lightbox-alias">又名：{gift.alias}</p> : null}
          <p className="lightbox-cat">{gift.category}</p>
          {gift.note ? <p className="lightbox-note">{gift.note}</p> : null}
          <button type="button" className="lightbox-btn" onClick={onClose}>关闭</button>
        </div>
      </article>
    </div>
  );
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
  onGiftZoom,
}: {
  season: Season;
  index: number;
  onClose: () => void;
  onStep: (delta: number) => void;
  onGiftZoom: (gift: GraduationGift) => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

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
              {season.year} · 国服 · {season.ongoing ? '进行中' : '已结束'}
            </span>
            <h2 id="season-modal-title">{season.nameZh}</h2>
            <p className="modal-en">{season.nameEn}</p>
            <p className="modal-range">
              国服时间 <b>{formatDate(season.start)}</b>
              <i aria-hidden="true">—</i>
              <b>{season.end ? formatDate(season.end) : '待官方公布'}</b>
              {season.ongoing && season.endExpected ? <em>官方预计</em> : null}
            </p>
          </div>
        </header>

        <div className="modal-body">
          <section className="detail-block detail-block--time">
            <h3>
              <ClockIcon />
              时间
            </h3>
            <dl className="fact-grid fact-grid--detail">
              <div>
                <dt>国服上线时间</dt>
                <dd>{formatDate(season.start)}</dd>
              </div>
              <div>
                <dt>国服结束时间</dt>
                <dd>
                  {season.end ? formatDate(season.end) : '待官方公布'}
                  {season.ongoing && season.endExpected ? <em className="fact-expected">官方预计</em> : null}
                </dd>
              </div>
              <div>
                <dt>国服状态</dt>
                <dd>{season.ongoing ? (season.end ? '进行中' : '进行中 · 待官方公布') : '已结束'}</dd>
              </div>
              <div>
                <dt>季节场景</dt>
                <dd>{season.location}</dd>
              </div>
            </dl>
          </section>

          <section className="detail-block detail-block--gifts">
            <h3>
              <GiftIcon />
              毕业礼
              <span className="h3-count">{season.gifts.length} 件</span>
            </h3>
            <div className="gift-grid">
              {season.gifts.map((gift) => (
                <button
                  key={gift.key}
                  type="button"
                  className={gift.image ? 'gift-card' : 'gift-card gift-card--missing'}
                  data-gift-key={gift.key}
                  onClick={() => onGiftZoom(gift)}
                  aria-label={`放大查看 ${season.nameZh} ${gift.name}${gift.image ? '' : '，图片暂缺'}`}
                >
                  <span className="gift-card-media">
                    <GiftMedia season={season} gift={gift} />
                    {gift.image ? <span className="gift-zoom-hint" aria-hidden="true">点击放大</span> : null}
                  </span>
                  <span className="gift-card-info">
                    <span className="gift-name">{gift.name}</span>
                    {gift.alias ? <span className="gift-alias">又名 {gift.alias}</span> : null}
                    <span className="gift-cat">
                      {gift.category}
                      {gift.image ? '' : ' · 图片暂缺'}
                    </span>
                  </span>
                </button>
              ))}
            </div>
            <p className="gift-note">毕业礼可在季节向导处用季节爱心兑换；图为对应装扮/道具图标或实拍，点击可放大查看。名称按国服向导兑换表与公开资料核对，无法确认素材的条目标注「暂缺」。</p>
          </section>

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
          <span className="foot-note">仅收录网易国服已上线季节 · 起止时间与毕业礼按国服版本记录</span>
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
  const [lightbox, setLightbox] = useState<{ season: Season; gift: GraduationGift } | null>(null);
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
        document.querySelector<HTMLButtonElement>(`[data-season="${target}"] .card-hit`)?.focus({ preventScroll: true });
      }, 0);
    }
  }, []);

  const closeLightbox = useCallback(() => {
    setLightbox(null);
  }, []);

  const openGift = useCallback((season: Season, gift: GraduationGift) => {
    setLightbox({ season, gift });
  }, []);

  const step = useCallback((delta: number) => {
    setActiveIndex((cur) => (cur == null ? cur : (cur + delta + SEASONS.length) % SEASONS.length));
  }, []);

  useEffect(() => {
    if (activeIndex == null && !lightbox) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightbox) closeLightbox();
        else close();
        return;
      }
      if (lightbox || activeIndex == null) return;
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [activeIndex, lightbox, close, closeLightbox, step]);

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
        <p className="hero-server">国服季节图鉴 · 网易国服</p>
        <p className="hero-sub">一路有光 · 所遇皆星河</p>
        <p className="hero-desc">只收录网易国服已正式上线的季节，按国服上线顺序排列；每一季均标注国服起止时间与毕业礼，从 2019 年的感恩季到 2026 年正在进行的珍珠季。</p>
        <div className="hero-stats" aria-label="图鉴概览">
          <span><b>{SEASONS.length}</b> 个国服季节</span>
          <i aria-hidden="true" />
          <span><b>{yearRange}</b></span>
          <i aria-hidden="true" />
          <span>按国服上线顺序</span>
        </div>
      </header>

      <main className="gallery-main">
        <div className="section-rule" aria-hidden="true">
          <span />
          <b>✦</b>
          <span />
        </div>
        <div className="grid-head">
          <h2>国服季节徽章 · 已上线全部季节</h2>
          <p>点击任意徽章，查看该国服季节的详细档案</p>
        </div>

        <section className="season-grid" aria-label="光遇国服季节列表">
          {SEASONS.map((season, index) => (
            <article key={season.id} className="season-card" data-season={index}>
              <button
                type="button"
                className="card-hit"
                aria-label={`第 ${season.id} 季 ${season.nameZh} ${season.year} 国服，时间 ${formatDate(season.start)} 至 ${formatDate(season.end)}，毕业礼 ${season.gifts.map((gift) => gift.name).join('、')}，点击查看详情`}
                onClick={() => open(index)}
              />
              <span className="card-shine" aria-hidden="true" />
              <span className="card-no">{String(season.id).padStart(2, '0')}</span>
              <SeasonBadge season={season} />
              <span className="card-text">
                <span className={season.nameZh.length > 5 ? 'card-name card-name--long' : 'card-name'}>{season.nameZh}</span>
                <span className="card-meta">
                  <span className="card-year">{season.year} · 国服</span>
                </span>
                <span className="card-dates" aria-label={`国服时间 ${formatDate(season.start)} 至 ${formatDate(season.end)}`}>
                  <span>{formatDate(season.start)}</span>
                  <i aria-hidden="true">—</i>
                  <span>{season.end ? formatDate(season.end) : '待官方公布'}</span>
                </span>
                {season.ongoing ? (
                  <span className="card-live">{season.end ? '进行中 · 结束日为官方预计' : '进行中 · 待官方公布'}</span>
                ) : null}
                <span className="card-gifts" aria-label={`毕业礼：${season.gifts.map((gift) => gift.name).join('、')}`}>
                  {season.gifts.map((gift) => (
                    <button
                      type="button"
                      className={gift.image ? 'card-gift' : 'card-gift card-gift--missing'}
                      key={gift.key}
                      data-gift-key={gift.key}
                      onClick={(e) => {
                        e.stopPropagation();
                        openGift(season, gift);
                      }}
                      aria-label={`放大查看 ${season.nameZh} ${gift.name}${gift.image ? '' : '，图片暂缺'}`}
                    >
                      {gift.image ? (
                        <img
                          className="card-gift-img"
                          src={`./${gift.image}`}
                          alt=""
                          width={64}
                          height={64}
                          loading="lazy"
                          decoding="async"
                          draggable={false}
                        />
                      ) : (
                        <span className="card-gift-img card-gift-img--missing" aria-hidden="true">缺</span>
                      )}
                      <span className="card-gift-name">{gift.name}</span>
                    </button>
                  ))}
                </span>
              </span>
              <span className="card-cue" aria-hidden="true">查看详情 →</span>
            </article>
          ))}
        </section>

        <footer className="page-foot">
          <div className="foot-wing" aria-hidden="true">✦</div>
          <p>共收录 {SEASONS.length} 个国服已上线季节 · {yearRange}</p>
          <p className="foot-small">
            仅收录网易国服已上线季节，按国服实际上线顺序排列；中文名、起止时间、年份与毕业礼均以国服版本核对。
          </p>
        </footer>
      </main>

      {activeSeason && activeIndex != null ? (
        <SeasonDetail
          season={activeSeason}
          index={activeIndex}
          onClose={close}
          onStep={step}
          onGiftZoom={(gift) => openGift(activeSeason, gift)}
        />
      ) : null}

      {lightbox ? (
        <GiftLightbox season={lightbox.season} gift={lightbox.gift} onClose={closeLightbox} />
      ) : null}
    </div>
  );
}
