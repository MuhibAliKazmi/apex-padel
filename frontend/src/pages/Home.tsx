import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { api, fmtMoney, todayLocal } from '../lib/api';
import type { Court } from '../lib/types';
import { IMG } from '../lib/images';
import { useReveal } from '../lib/useReveal';
import courtImg from '../media/padelcourt.jpg';

gsap.registerPlugin(ScrollTrigger);

export function Home() {
  const root = useReveal<HTMLDivElement>();
  const [courts, setCourts] = useState<Court[]>([]);
  const [nextSlot, setNextSlot] = useState<{ courtName: string; time: string; price: string } | null>(null);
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

      {/* ── 04 · THE COURT — the signature court-line draw + live court index ── */}
      <section id="the-court" className="bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-28 sm:px-6">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr] lg:items-end">
            <div>
              <p className="eyebrow" data-rv>01 — The court</p>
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
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {courts.map((c) => (
              <Link
                to={`/book?court=${c.courtNo}`}
                key={c.id}
                className="group relative flex aspect-[3/4] flex-col overflow-hidden rounded-xl border border-surface-3 bg-surface-2 shadow-lg transition duration-300 hover:border-court-600 hover:shadow-court-900/30 hover:shadow-xl"
                data-rv
              >
                <div className="relative flex-1 overflow-hidden">
                  <img
                    src={courtImg}
                    alt={c.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent transition duration-300 group-hover:from-black/90" />
                  <span className="pointer-events-none absolute top-3 left-4 font-display text-6xl font-extrabold text-white/15 transition duration-300 group-hover:text-white/25 sm:text-7xl">
                    {String(c.courtNo).padStart(2, '0')}
                  </span>
                  <span className="pointer-events-none absolute top-3 right-3">
                    {c.status === 'AVAILABLE' ? (
                      <span className="chip border-court-800 bg-court-950/60 text-court-300 backdrop-blur-sm">Open</span>
                    ) : (
                      <span className="chip border-rose-900 bg-rose-950/60 text-rose-300 backdrop-blur-sm">Maintenance</span>
                    )}
                  </span>
                </div>
                <div className="relative flex items-center justify-between px-5 py-4">
                  <h3 className="font-display text-base font-bold uppercase tracking-tight text-white sm:text-lg">
                    {c.name}
                  </h3>
                  <span className="text-xs font-medium text-court-400 transition duration-300 group-hover:text-court-300">
                    View times <span className="cta-arrow">→</span>
                  </span>
                </div>
              </Link>
            ))}
          </div>
          <p className="mt-6 text-xs text-slate-600" data-rv>
            Status is live from the club. Click any court to book it.
          </p>
        </div>
      </section>

      {/* ── 05 · BOOKING — focused CTA ── */}
      <section id="book" className="bg-forest text-dusk">
        <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 sm:py-32">
          <h2 className="display-big mt-6">
            <span className="block overflow-hidden" data-lm><span className="block lm-line">Your court is</span></span>
            <span className="text-court-400">
              <span className="block overflow-hidden" data-lm><span className="block lm-line">waiting.</span></span>
            </span>
          </h2>

          {nextSlot && (
            <p className="mt-8 max-w-lg text-lg text-duskm" data-rv>
              Next available: <span className="font-semibold text-dusk">{nextSlot.courtName}</span> at {nextSlot.time} — {nextSlot.price}
            </p>
          )}

          <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center">
            <Link to="/book" className="btn-primary px-8 py-4 text-sm" data-rv>
              Book a court <span className="cta-arrow">→</span>
            </Link>
            <p className="text-sm text-duskm">
              Slots held server-side. Pay online, walk in and play.
            </p>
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