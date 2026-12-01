import { useCallback, useEffect, useRef, useState } from "react";

/* ------------------------------------------------------------------
   Native91 hero banner. Banner only: no header, nav or other sections.
   Usage:  <Native91HeroBanner />   or   <Native91HeroBanner slides={mySlides} />
   Fonts (add once to your index.html):
   <link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700&display=swap" rel="stylesheet">

   Each slide:
   id      unique slug (also used for the #deep-link)
   brand   headline          category  small label       desc  short description
   cta     "Explore Collection" URL      link  "Discover the Brand" URL
   image   photo URL (put your files in /public/images or import them)
   alt     image alt text
   pos     desktop crop (object-position)   posm  mobile crop
   contain show the whole photo over a blurred copy (desktop only)
   z / o   optional zoom and zoom origin
------------------------------------------------------------------- */
export const DEFAULT_SLIDES = [
  { id: "rug-your-floor", brand: "Rug Your Floor", category: "Handcrafted rugs",
    desc: "Hand-knotted wool rugs where lotus and peony climb a deep orchid ground. A painted garden for the floor.",
    cta: "/collections/rug-your-floor", link: "/brands/rug-your-floor",
    image: "/images/rug-your-floor.jpg", alt: "Plum hand-knotted rug bordered with lotus and peony flowers",
    pos: "50% 50%", posm: "50% 46%", contain: true },
  { id: "neepa-hiren-jewels", brand: "Neepa Hiren Jewels", category: "Kundan and fine jewellery",
    desc: "Heirloom kundan set with ruby, emerald and polki, strung on seed pearls and green beads. Made to be worn.",
    cta: "/collections/neepa-hiren-jewels", link: "/brands/neepa-hiren-jewels",
    image: "/images/neepa-hiren-jewels.jpg", alt: "Kundan pendant necklace and earrings with green beads and pearls on marble",
    pos: "58% 60%", posm: "60% 62%" },
  { id: "art-by-heart", brand: "Art by Heart", category: "Handmade wall art",
    desc: "Thousands of threads wound by hand around fine nails, until a savannah sunset appears on the wall.",
    cta: "/collections/art-by-heart", link: "/brands/art-by-heart",
    image: "/images/art-by-heart.jpg", alt: "Three-panel string art of elephants at sunset above a cream sofa",
    pos: "50% 38%", posm: "50% 30%" },
  { id: "moomal-mahal", brand: "Moomal Mahal", category: "Heritage textiles",
    desc: "Patchwork bedcovers of appliqué, mirror-work and kantha stitch. Every square carries a different story.",
    cta: "/collections/moomal-mahal", link: "/brands/moomal-mahal",
    image: "/images/moomal-mahal.jpg", alt: "Patchwork appliqué bedcover on a dark wooden bed in a sunlit room",
    pos: "50% 52%", posm: "50% 40%" },
  { id: "koraluxury", brand: "Koraluxury", category: "Inlay and luxury home",
    desc: "Floral motifs set by hand into stone, one petal at a time. Intricate detail, lasting beauty.",
    cta: "/collections/koraluxury", link: "/brands/koraluxury",
    image: "/images/koraluxury.jpg", alt: "Marble lamp base with hand-inlaid floral motifs",
    pos: "100% 50%", posm: "100% 50%", z: 1.75, o: "100% 55%" },
];

export default function Native91HeroBanner({ slides = DEFAULT_SLIDES, interval = 7000, syncHash = true }) {
  const n = slides.length;
  const [cur, setCur] = useState(() => {
    if (!syncHash || typeof window === "undefined") return 0;
    return Math.max(0, slides.findIndex((s) => "#" + s.id === window.location.hash));
  });
  const [paused, setPaused] = useState(false);
  const [stopped, setStopped] = useState(false); // any manual interaction stops auto-rotation
  const touchX = useRef(null);

  const go = useCallback((i, user) => {
    if (user) setStopped(true);
    setCur(((i % n) + n) % n);
  }, [n]);

  // auto-rotation (respects reduced motion, hover/focus and hidden tab)
  useEffect(() => {
    if (stopped || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => { if (!document.hidden) setCur((c) => (c + 1) % n); }, interval);
    return () => clearInterval(t);
  }, [stopped, paused, interval, n]);

  // deep links
  useEffect(() => {
    if (!syncHash) return;
    try { window.history.replaceState(null, "", "#" + slides[cur].id); } catch (e) {}
  }, [cur, slides, syncHash]);
  useEffect(() => {
    if (!syncHash) return;
    const onHash = () => {
      const i = slides.findIndex((s) => "#" + s.id === window.location.hash);
      if (i > -1) go(i, true);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [slides, go, syncHash]);

  return (
    <section
      className="n91"
      aria-roledescription="carousel"
      aria-label="Featured brands on Native91"
      tabIndex={-1}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(cur - 1, true);
        if (e.key === "ArrowRight") go(cur + 1, true);
      }}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; setStopped(true); }}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 40) go(cur + (dx < 0 ? 1 : -1), true);
      }}
    >
      <style>{CSS}</style>

      {slides.map((s, i) => (
        <article
          key={s.id}
          className={"n91-slide" + (i === cur ? " on" : "") + (s.contain ? " contain" : "")}
          role="group"
          aria-roledescription="slide"
          aria-label={`${i + 1} of ${n}: ${s.brand}`}
          aria-hidden={i !== cur}
          inert={i !== cur ? "" : undefined}
          style={{ "--pos": s.pos, "--posm": s.posm || s.pos, "--z": s.z || 1, "--o": s.o || "50% 50%" }}
        >
          <div className="n91-media">
            {s.contain && <img className="n91-fill" src={s.image} alt="" />}
            <img className="n91-pic" src={s.image} alt={s.alt} />
          </div>
          <div className="n91-copy">
            <p className="n91-cat">{s.category}</p>
            <h2>{s.brand}</h2>
            <p className="n91-desc">{s.desc}</p>
            <div className="n91-cta">
              <a className="n91-btn" href={s.cta}>Explore Collection</a>
              <a className="n91-lnk" href={s.link}>Discover the Brand</a>
            </div>
          </div>
        </article>
      ))}

      <div className="n91-controls">
        <div className="n91-arrows">
          <button className="n91-arrow" aria-label="Previous brand" onClick={() => go(cur - 1, true)}>
            <svg viewBox="0 0 16 16"><path d="M10 2.5 4.5 8l5.5 5.5" /></svg>
          </button>
          <button className="n91-arrow" aria-label="Next brand" onClick={() => go(cur + 1, true)}>
            <svg viewBox="0 0 16 16"><path d="M6 2.5 11.5 8 6 13.5" /></svg>
          </button>
        </div>
        <div className="n91-dots">
          {slides.map((s, i) => (
            <button key={s.id} className="n91-dot" aria-label={`Show ${s.brand}`}
              aria-current={i === cur} onClick={() => go(i, true)} />
          ))}
        </div>
      </div>
    </section>
  );
}

const CSS = `
.n91{
  --paper:#FAF7F2;--warm:#F1DFCF;--ink:#382719;--mute:#5D4A3B;--soft:#7A6350;--gold:#B98F55;
  --serif:Georgia,"Times New Roman",Times,serif;
  --sans:"Nunito","Nunito Sans",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  --g:max(20px,calc((100vw - 1200px)/2));--mh:56%;
  position:relative;overflow:hidden;width:100%;height:min(56.25vw,100svh);min-height:520px;
  background:var(--warm);font-family:var(--sans);-webkit-font-smoothing:antialiased;box-sizing:border-box
}
.n91 *,.n91 *::before,.n91 *::after{box-sizing:inherit}
.n91 :focus-visible{outline:2px solid var(--gold);outline-offset:3px}
.n91-slide{position:absolute;inset:0;display:flex;align-items:center;background:var(--warm);opacity:0;visibility:hidden;transition:opacity .9s ease,visibility 0s .9s}
.n91-slide.on{opacity:1;visibility:visible;transition:opacity .9s ease,visibility 0s}
.n91-media{position:absolute;top:0;bottom:0;right:0;width:70%;overflow:hidden;-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 26%);mask-image:linear-gradient(90deg,transparent 0,#000 26%)}
.n91-media img{position:absolute;inset:0;width:100%;height:100%;display:block}
.n91-pic{object-fit:cover;object-position:var(--pos);transform-origin:var(--o);transform:scale(calc(var(--z)*1.07));transition:transform 2.6s cubic-bezier(.2,.6,.2,1)}
.on .n91-pic{transform:scale(var(--z))}
.n91-fill{inset:-8%!important;width:116%!important;height:116%!important;object-fit:cover;filter:blur(38px) saturate(1.1)}
.contain .n91-pic{object-fit:contain}
.n91-copy{position:relative;z-index:2;width:46%;padding:0 2vw 0 var(--g)}
.n91-copy>*{opacity:0;transform:translateY(14px);transition:opacity .8s ease,transform .8s ease}
.on .n91-copy>*{opacity:1;transform:none}
.on .n91-copy>:nth-child(1){transition-delay:.35s}.on .n91-copy>:nth-child(2){transition-delay:.45s}
.on .n91-copy>:nth-child(3){transition-delay:.55s}.on .n91-copy>:nth-child(4){transition-delay:.65s}
.n91-cat{display:flex;align-items:center;gap:14px;margin:0 0 20px;font:600 14px/1 var(--sans);color:var(--soft)}
.n91-cat::before{content:"";width:32px;height:1px;background:var(--gold)}
.n91 h2{margin:0;font:400 clamp(42px,5.2vw,86px)/1.05 var(--serif);letter-spacing:-.015em;color:var(--ink);text-wrap:balance}
.n91-desc{margin:24px 0 36px;max-width:34ch;font:400 clamp(15px,1.15vw,17px)/1.7 var(--sans);color:var(--mute)}
.n91-cta{display:flex;flex-wrap:wrap;align-items:center;gap:16px 28px}
.n91-btn{display:inline-block;padding:16px 30px;background:var(--ink);color:var(--paper);border-radius:6px;text-decoration:none;font:700 15px/1 var(--sans);transition:background .3s}
.n91-btn:hover{background:#56402c}
.n91-lnk{font:700 15px/1 var(--sans);color:var(--ink);text-decoration:none;padding-bottom:6px;background:linear-gradient(var(--gold),var(--gold)) 0 100%/100% 1.5px no-repeat;transition:background .3s}
.n91-lnk:hover{background-size:0 1.5px;background-position:100% 100%}
.n91-controls{position:absolute;z-index:6;left:var(--g);bottom:clamp(22px,5vh,46px);display:flex;align-items:center;gap:28px}
.n91-arrows{display:flex;gap:10px}
.n91-arrow{width:46px;height:46px;border-radius:50%;border:1px solid rgba(56,39,25,.4);background:rgba(250,247,242,.4);color:var(--ink);display:grid;place-items:center;cursor:pointer;padding:0;transition:background .3s,color .3s,border-color .3s}
.n91-arrow:hover{background:var(--ink);color:var(--paper);border-color:var(--ink)}
.n91-arrow svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.6}
.n91-dots{display:flex;gap:10px}
.n91-dot{width:24px;height:20px;padding:0;border:0;background:none;cursor:pointer;position:relative}
.n91-dot::after{content:"";position:absolute;left:0;right:0;top:9px;height:2px;background:rgba(56,39,25,.25);transition:background .4s}
.n91-dot[aria-current="true"]::after{background:var(--ink)}

/* Mobile: separate stacked composition, photograph first */
@media (max-width:760px){
  .n91{height:clamp(560px,142vw,700px);min-height:0}
  .n91-slide{flex-direction:column;align-items:stretch}
  .n91-media{position:relative;width:100%;flex:none;height:var(--mh);-webkit-mask-image:none;mask-image:none}
  .n91-fill{display:none}.contain .n91-pic{object-fit:cover}
  .n91-pic{object-position:var(--posm)}
  .n91-copy{width:100%;flex:1;padding:22px 22px 0}
  .n91-cat{margin-bottom:10px;font-size:13px}
  .n91 h2{font-size:clamp(34px,10.4vw,46px)}
  .n91-desc{margin:12px 0 18px;font-size:15px;line-height:1.6;max-width:none;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
  .n91-controls{left:22px;right:22px;bottom:auto;top:calc(var(--mh) - 62px);justify-content:space-between}
  .n91-arrow{width:42px;height:42px;background:var(--paper);border-color:var(--paper)}
  .n91-arrow:hover{background:var(--ink)}
  .n91-dot::after{background:rgba(250,247,242,.6)}
  .n91-dot[aria-current="true"]::after{background:var(--paper)}
}
@media (prefers-reduced-motion:reduce){
  .n91-slide,.n91-slide.on{transition-duration:.01s}
  .n91-pic,.n91-copy>*{transition:none!important}.n91-copy>*{transform:none!important}
  .n91-pic{transform:scale(var(--z))!important}
}
`;
