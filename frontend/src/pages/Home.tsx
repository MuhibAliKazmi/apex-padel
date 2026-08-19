import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { api, fmtMoney, todayLocal } from '../lib/api';
import type { Court } from '../lib/types';
import { IMG } from '../lib/images';
import { useReveal } from '../lib/useReveal';

gsap.registerPlugin(ScrollTrigger);

const FRAMES = [
  {
    no: '01',
    title: 'The serve',
    caption: 'Four championship courts, booked in seconds. The rest is up to you.',
  },
  {
    no: '02',
    title: 'The rally',
    caption: 'Glass walls, premium turf, even lighting. Built so the ball keeps coming back.',
  },
  {
    no: '03',
    title: 'The point',
    caption: 'Your slot is held server-side the moment you pick it. Paid and confirmed before you walk in.',
  },
  {
    no: '04',
    title: 'The match',
    caption: 'Floodlit until 23:00, seven days a week. Bring your game.',
  },
];

export function Home() {
  const root = useReveal<HTMLDivElement>();
  const [courts, setCourts] = useState<Court[]>([]);
  const [nextSlot, setNextSlot] = useState<{ courtName: string; time: string; price: string } | null>(null);
  const [frameIdx, setFrameIdx] = useState(0);
  const [showSticky, setShowSticky] = useState(false);

  useEffect(() => {
    Promise.all([api.availability.get(todayLocal(), 60), api.courts.list()])
      .then(([avail, list]) => {
        setCourts(list);
        const open = avail.filter((a) => !a.blocked && a.slots.length > 0);
        if (!open.length) return;
        const first = open
          .map((a) => ({ a, slot: a.slots[0] }))
          .sort((x, y) => x.slot.startUtc.localeCompare(y.slot.startUtc))[0];
        const court = list.find((c) => c.id === first.a.court.id);
        setNextSlot({
          courtName: court?.name ?? first.a.court.name,
          time: new Date(first.slot.startUtc).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }),
          price: fmtMoney(first.slot.price, first.slot.currency),
        });
      })
      .then(() => {
        requestAnimationFrame(() => ScrollTrigger.refresh());
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add('(min-width: 768px)', () => {
        const heroSt = {
          trigger: '#hero',
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        };
        gsap.to('.hero-media', { yPercent: 16, scale: 1.1, ease: 'none', scrollTrigger: heroSt });
        gsap.to('#hero-type', { autoAlpha: 0, y: -60, ease: 'none', scrollTrigger: heroSt });

        ScrollTrigger.batch('[data-rv]', {
          start: 'top 92%',
          once: true,
          onEnter: (els: Element[]) =>
            gsap.fromTo(
              els,
              { autoAlpha: 0, y: 26 },
              { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power2.out', stagger: 0.08 },
            ),
        });

        gsap.utils.toArray<HTMLElement>('[data-para]').forEach((wrap) => {
          const img = wrap.querySelector('img');
          if (!img) return;
          gsap.fromTo(
            img,
            { yPercent: -10 },
            {
              yPercent: 10,
              ease: 'none',
              scrollTrigger: { trigger: wrap, start: 'top bottom', end: 'bottom top', scrub: true },
            },
          );
        });

        const frames = gsap.utils.toArray<HTMLElement>('.game-frame');
        frames.forEach((f, i) => gsap.set(f, { autoAlpha: i === 0 ? 1 : 0, scale: i === 0 ? 1 : 1.05 }));

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: '#the-game',
            start: 'top top',
            end: '+=260%',
            pin: true,
            scrub: 1,
            anticipatePin: 1,
          },
        });
        for (let i = 1; i < frames.length; i++) {
          tl.to(frames[i], { autoAlpha: 1, scale: 1, duration: 0.14, ease: 'none' }, i * 0.2 - 0.02)
            .to(frames[i - 1], { autoAlpha: 0, scale: 1.06, duration: 0.14, ease: 'none' }, i * 0.2)
            .call(() => setFrameIdx(i), [], i * 0.2);
        }
      });

      mm.add('(max-width: 767px)', () => {
        gsap.set('[data-rv]', { autoAlpha: 1, y: 0 });
      });
    }, root);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    // Signature court-line draw: scroll-driven, rect math measured per frame so
    // late-rendered court rows can never desync the draw zone.
    const section = document.getElementById('the-court');
    const line = document.getElementById('court-line');
    if (!section || !line) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(min-width: 768px)').matches) return;
    let raf = 0;
    const draw = () => {
      raf = 0;
      const vh = window.innerHeight;
      const t = Math.min(1, Math.max(0, (vh * 0.8 - section.getBoundingClientRect().top) / (vh * 0.6)));
      line.style.strokeDashoffset = String(1 - t);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };
    draw();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    const bookEl = document.getElementById('book');
    let io: IntersectionObserver | undefined;
    const onScroll = () => setShowSticky(window.scrollY > window.innerHeight * 0.9);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    if (bookEl && 'IntersectionObserver' in window) {
      io = new IntersectionObserver(([e]) => {
        if (e.isIntersecting) setShowSticky(false);
      }, { rootMargin: '-15% 0px 0px 0px' });
      io.observe(bookEl);
    }
    return () => {
      window.removeEventListener('scroll', onScroll);
      io?.disconnect();
    };
  }, []);

  const frame = FRAMES[frameIdx];

  return (
    <div ref={root}>
      {/* ── 01 · HERO — full-bleed court at dusk, typography across the image ── */}
      <section id="hero" className="relative h-[100svh] min-h-[560px] overflow-hidden bg-forest">
        <div className="media-crop hero-media absolute inset-0">
          <img
            src={IMG.hero}
            srcSet={`${IMG.heroMobile} 600w, ${IMG.hero} 1920w`}
            sizes="100vw"
            alt="Apex Padel court under floodlights at dusk"
            className="opacity-80"
          />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-forest via-forest/40 to-forest/70" />

        <div id="hero-type" className="relative mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-16 sm:px-6">
          <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <p className="eyebrow mb-5 text-dusk">Est. Karachi — Four Courts</p>
              <h1 className="display-hero text-dusk">
                Play
                <br />
                without
                <br />
                <span className="text-court-400">limits.</span>
              </h1>
            </div>
            <div className="flex flex-col gap-8 lg:pb-2 lg:text-right">
              <Link to="/book" className="btn-primary px-7 py-4">
                Book a court <span className="cta-arrow">→</span>
              </Link>
              <p className="meta hidden text-duskm lg:block">08:00–23:00 · PKT · floodlit nights</p>
            </div>
          </div>

          <div className="mt-10 flex items-end justify-between border-t border-dusk/20 pt-5">
            <p className="meta text-duskm">Four courts · glass walls · premium turf</p>
            <p className="meta text-duskm">Scroll</p>
          </div>
        </div>
      </section>

      {/* ── 02 · MANIFESTO — paper chapter, line-masked statement ── */}
      <section className="bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-28 sm:px-6 sm:py-40">
          <p className="eyebrow" data-rv>01 — The club</p>
          <h2 className="display-big mt-8">
            <span className="block overflow-hidden" data-lm><span className="block lm-line">Padel, played</span></span>
            <span className="block overflow-hidden" data-lm><span className="block lm-line">properly.</span></span>
          </h2>
          <div className="mt-12 grid gap-8 lg:grid-cols-2">
            <p className="max-w-lg text-lg leading-relaxed text-slate-300" data-rv>
              Apex is four championship courts in one place: premium turf, glass
              walls, even lighting, and a booking system that holds your slot the
              second you pick it.
            </p>
            <div className="lg:text-right" data-rv>
              <Link to="/courts" className="btn-outline">
                View the courts <span className="cta-arrow">→</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── 03 · THE GAME — pinned scroll story, forest chapter ── */}
      <section id="the-game" className="relative flex min-h-screen flex-col justify-center overflow-hidden bg-forest text-dusk">
        <div className="relative mx-auto w-full max-w-7xl px-4 py-20 sm:px-6">
          <p className="eyebrow">02 — The game</p>
          <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1.4fr] lg:items-center">
            <div>
              <span className="font-display text-6xl font-extrabold leading-none text-court-400">
                {frame.no}
              </span>
              <h3 className="display-big mt-3 text-dusk">{frame.title}</h3>
              <p className="mt-4 max-w-sm text-duskm">{frame.caption}</p>
              <div className="mt-8 flex gap-2">
                {FRAMES.map((f, i) => (
                  <span
                    key={f.no}
                    className={
                      'h-px flex-1 transition-colors duration-500 ' +
                      (i <= frameIdx ? 'bg-court-400' : 'bg-line')
                    }
                  />
                ))}
              </div>
            </div>
            <div className="media-crop relative h-[44vh] min-h-[300px] bg-forest-2">
              {FRAMES.map((f, i) => (
                <div key={f.no} className="game-frame">
                  <img src={IMG.game[i]} alt={f.title} loading="lazy" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── 04 · THE COURT — the signature court-line draw + live court index ── */}
      <section id="the-court" className="bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-28 sm:px-6">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr] lg:items-end">
            <div>
              <p className="eyebrow" data-rv>03 — The court</p>
              <h2 className="display-big mt-8">
                <span className="block overflow-hidden" data-lm><span className="block lm-line">Four courts.</span></span>
                <span className="block overflow-hidden" data-lm><span className="block lm-line">Live availability.</span></span>
                <span className="text-court-400">
                  <span className="block overflow-hidden" data-lm><span className="block lm-line">You pick.</span></span>
                </span>
              </h2>
            </div>
            <svg
              viewBox="0 0 400 60"
              className="w-full max-w-lg"
              aria-hidden="true"
              preserveAspectRatio="none"
            >
              <path
                id="court-line"
                d="M0 8 H400 M0 30 H400 M0 52 H400 M32 8 V52 M368 8 V52 M400 30 C 320 22, 240 38, 200 30 C 160 22, 80 38, 0 30"
                fill="none"
                stroke="var(--color-court-400)"
                strokeWidth="1.5"
                pathLength={1}
                strokeDasharray="1"
                strokeDashoffset="1"
              />
            </svg>
          </div>

          {courts.length === 0 && (
            <div className="card mt-14 p-10 text-center text-slate-400">Loading courts…</div>
          )}
          <div className="mt-14 border-t border-surface-3">
            {courts.map((c, i) => (
              <Link
                to="/book"
                key={c.id}
                className="group grid gap-3 border-b border-surface-3 py-7 transition-colors hover:bg-surface-2/50 sm:grid-cols-[96px_1fr_auto_auto] sm:items-center"
                data-rv
              >
                <div className="relative h-16 w-24 overflow-hidden sm:h-14 sm:w-24">
                  <img
                    src={c.imageUrl ?? IMG.courtThumbs[i % IMG.courtThumbs.length]}
                    alt={c.name}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute bottom-0 left-0 bg-surface/80 px-1.5 py-0.5 font-display text-lg font-extrabold leading-none text-white">
                    {String(c.courtNo).padStart(2, '0')}
                  </span>
                </div>
                <div>
                  <p className="font-display text-2xl font-bold uppercase tracking-tight text-white">
                    {c.name}
                  </p>
                  <p className="mt-1 line-clamp-1 text-sm text-slate-500">{c.description}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {c.features.slice(0, 3).map((f) => (
                    <span key={f} className="meta">{f}</span>
                  ))}
                </div>
                <div className="flex items-center justify-end gap-4">
                  <span
                    className={
                      'chip ' +
                      (c.status === 'AVAILABLE'
                        ? 'border-court-800 bg-court-950/40 text-court-400'
                        : 'border-rose-900 bg-rose-950/30 text-rose-300')
                    }
                  >
                    {c.status === 'AVAILABLE' ? 'Available today' : 'Maintenance'}
                  </span>
                  <span className="cta-arrow hidden text-slate-500 transition-colors group-hover:text-court-400 sm:inline">→</span>
                </div>
              </Link>
            ))}
          </div>
          <p className="mt-6 text-xs text-slate-600" data-rv>
            Status is live from the club. Click any court to book it.
          </p>
        </div>
      </section>

      {/* ── 05 · EXPERIENCE — quiet editorial interlude ── */}
      <section className="relative overflow-hidden">
        <div className="media-crop absolute inset-0" data-para>
          <img src={IMG.experience} alt="Padel players on court" loading="lazy" />
        </div>
        <div className="absolute inset-0 bg-surface/60" />
        <div className="relative mx-auto max-w-7xl px-4 py-36 sm:px-6 sm:py-48">
          <p className="eyebrow" data-rv>04 — The experience</p>
          <h2 className="display-big mt-8 max-w-3xl">
            Come for the game.
            <br />
            Stay for the <span className="text-court-400">floodlit night.</span>
          </h2>
          <p className="mt-8 max-w-md text-lg text-slate-300" data-rv>
            Courts open 08:00 to 23:00, every day. Booking takes seconds: pick a
            slot, pay online, walk in and play.
          </p>
        </div>
      </section>

      {/* ── 06 · BOOKING — dark climax ── */}
      <section id="book" className="bg-forest text-dusk">
        <div className="mx-auto max-w-7xl px-4 py-32 sm:px-6 sm:py-44">
          <p className="eyebrow" data-rv>05 — Book</p>
          <h2 className="display-hero mt-8 text-dusk">
            <span className="block overflow-hidden" data-lm><span className="block lm-line">Your</span></span>
            <span className="block overflow-hidden" data-lm><span className="block lm-line">court is</span></span>
            <span className="block overflow-hidden" data-lm><span className="block lm-line">waiting.</span></span>
          </h2>

          {nextSlot && (
            <div className="mt-12 inline-flex flex-wrap items-center gap-x-6 gap-y-2 border border-dusk/20 px-5 py-4" data-rv>
              <span className="meta text-court-400">Next free slot today</span>
              <span className="font-display text-xl font-bold text-dusk">{nextSlot.courtName}</span>
              <span className="text-dusk">{nextSlot.time}</span>
              <span className="meta text-dusk">{nextSlot.price}</span>
            </div>
          )}

          <div className="mt-12 flex flex-col items-start gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex gap-10" data-rv>
              <div>
                <p className="meta text-duskm">Book</p>
                <p className="hidden max-w-[220px] text-sm text-duskm">Slot held server-side for the payment window.</p>
              </div>
              <div>
                <p className="meta text-duskm">Pay</p>
                <p className="hidden max-w-[220px] text-sm text-duskm">Verified online payment — instant confirmation.</p>
              </div>
              <div>
                <p className="meta text-duskm">Play</p>
                <p className="hidden max-w-[220px] text-sm text-duskm">Walk in, grab a ball, get on court.</p>
              </div>
            </div>
            <Link to="/book" className="btn-primary px-8 py-4 text-sm" data-rv>
              Book a court <span className="cta-arrow">→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Mobile-only sticky CTA */}
      <div
        className={
          'fixed inset-x-0 bottom-0 z-40 border-t border-surface-3 bg-surface/95 p-3 backdrop-blur transition-transform duration-300 md:hidden ' +
          (showSticky ? 'translate-y-0' : 'translate-y-full')
        }
      >
        <Link to="/book" className="btn-primary w-full justify-center">Book a court <span className="cta-arrow">→</span></Link>
      </div>
    </div>
  );
}