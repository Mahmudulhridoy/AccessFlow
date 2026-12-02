import { useEffect, useId, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { homeFor } from '../utils/home';
import PendulumHero from './landing/PendulumHero';
import CalibrationPrism3D from './landing/CalibrationPrism3D';
import heroWorkspaceImg from '../assets/landing/hero-workspace.jpg';

const HERO_BASE = {
  questions: [
    { text: 'Low contrast?', link: '#calibration' },
    { text: 'Focus traps?', link: '#calibration' },
    { text: 'Missing alt?', link: '#audit' },
    { text: 'Broken ARIA?', link: '#calibration' },
    { text: 'Need VPAT?', link: '#trust' },
  ],
  answer: 'We got you.',
  answerLink: '#audit',
  wipe: true,
  speed: 1,
  tileScale: 1,
  uppercase: true,
};

const HERO_COLORS = {
  light: {
    bg: '#faf6ec',
    bg2: '#143528',
    ink: '#7c9484',
    paper: '#143528',
    tile: '#143528',
    ring: '#faf6ec',
    accent: '#e42374',
  },
  dark: {
    bg: '#12152e',
    bg2: '#1d224a',
    ink: '#7480ba',
    paper: '#a8d8b0',
    tile: '#1d224a',
    ring: '#a8d8b0',
    accent: '#87d6ad',
  },
};

const STEPS = [
  {
    num: '01',
    title: 'Render real DOM',
    text: 'Playwright loads live pages safely via SSRF-guarded URL checks.',
  },
  {
    num: '02',
    title: 'Prioritize barriers',
    text: '36 axe-core rules ranked by user impact—with deterministic fallback.',
  },
  {
    num: '03',
    title: 'Verify & ship',
    text: 'Actionable HTML diffs, scan-to-scan tracking, and VPAT export.',
  },
];

const CORE_PILLARS = [
  {
    tag: 'Real DOM Audit',
    title: 'Built for engineering & SQA alignment',
    text: 'Points straight to exact CSS selectors and separates scanner severity from user-blocking priority.',
  },
  {
    tag: 'No-AI Mode',
    title: 'Strict local privacy when needed',
    text: 'Disable external LLM calls in one click—keeping every snippet inside your own MySQL database.',
  },
  {
    tag: 'Honest Limits',
    title: 'Zero fake one-line overlay promises',
    text: 'Automated audits catch structural barriers fast; our QA Workbench guides manual keyboard & AT sign-off.',
  },
];

function BrandMark() {
  return (
    <span className="inline-flex items-center gap-2.5 text-base font-bold tracking-tight text-forest">
      <span
        aria-hidden="true"
        className="relative grid h-7 w-7 place-items-center rounded-lg bg-forest text-[var(--color-btn-fg)]"
      >
        <span className="h-3 w-3 rounded-full border-[2.5px] border-current border-t-transparent" />
        <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border-2 border-cream bg-pink" />
      </span>
      <span>AccessFlow</span>
    </span>
  );
}

export default function LandingPage() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const heroInputId = useId();
  const [sampleUrl, setSampleUrl] = useState('https://example.com');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const prev = document.title;
    document.title = 'AccessFlow — Web Accessibility, Verified Clearly';
    return () => {
      document.title = prev;
    };
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen]);

  const handleQuickStart = (e) => {
    e.preventDefault();
    const cleaned = sampleUrl.trim();
    if (user) {
      navigate(cleaned ? `/projects/new?url=${encodeURIComponent(cleaned)}` : '/projects/new');
      return;
    }
    navigate('/register', { state: { targetUrl: cleaned } });
  };

  const primaryCtaPath = user ? homeFor(user) : '/register';
  const primaryCtaLabel = user ? 'Open Dashboard' : 'Start Free Audit';
  const heroColors = HERO_COLORS[theme === 'dark' ? 'dark' : 'light'];

  return (
    <div className="landing-scope min-h-screen bg-cream text-ink antialiased">
      <a
        href="#main-content"
        className="visually-hidden fixed left-4 top-4 z-50 rounded-full bg-forest px-5 py-3 text-sm font-bold text-[var(--color-btn-fg)] shadow-xl"
      >
        Skip to main content
      </a>

      {/* FLOATING RETRO-EDITORIAL PILL HEADER */}
      <div className="fixed inset-x-0 top-4 z-40 mx-auto max-w-6xl px-4">
        <header className="float-surface rounded-full border-[1.5px] border-forest/25 bg-ivory/95 px-4 py-2 backdrop-blur-md md:px-6">
          <div className="flex items-center justify-between gap-4">
            <Link to="/" className="inline-flex min-h-[42px] items-center rounded-full px-1">
              <BrandMark />
            </Link>

            <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
              {[
                ['#audit', 'Audit'],
                ['#calibration', '3D Check'],
                ['#trust', 'Trust & Privacy'],
              ].map(([href, label]) => (
                <a
                  key={href}
                  href={href}
                  className="inline-flex min-h-[40px] items-center rounded-full px-4 text-sm font-medium text-forest-soft transition-colors hover:bg-cream hover:text-forest"
                >
                  {label}
                </a>
              ))}
            </nav>

            <div className="hidden items-center gap-2 md:flex">
              {!user && (
                <Link
                  to="/login"
                  className="inline-flex min-h-[40px] items-center rounded-full border border-sage-line bg-cream/70 px-4 text-sm font-semibold text-forest transition-colors hover:bg-cream-deep"
                >
                  Sign In
                </Link>
              )}
              <Link
                to={primaryCtaPath}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-forest px-5 text-sm font-semibold text-[var(--color-btn-fg)] transition-colors hover:bg-forest-mid"
              >
                <span>{primaryCtaLabel}</span>
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-pink" />
              </Link>
            </div>

            <div className="flex items-center gap-2 md:hidden">
              <button
                type="button"
                aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-nav-drawer"
                onClick={() => setMobileMenuOpen((o) => !o)}
                className="grid h-10 w-10 place-items-center rounded-full border border-sage-line bg-cream text-forest"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 stroke-current" fill="none" strokeWidth="2">
                  {mobileMenuOpen ? (
                    <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
                  ) : (
                    <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
                  )}
                </svg>
              </button>
            </div>
          </div>
        </header>

        {mobileMenuOpen && (
          <div
            id="mobile-nav-drawer"
            className="float-surface-lg mt-2 rounded-3xl border border-sage-line bg-ivory p-4 md:hidden"
          >
            <nav aria-label="Mobile" className="flex flex-col gap-1">
              {[
                ['#audit', 'Audit'],
                ['#calibration', '3D Check'],
                ['#trust', 'Trust & Privacy'],
              ].map(([href, label]) => (
                <a
                  key={href}
                  href={href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-[44px] items-center rounded-2xl px-4 text-sm font-semibold text-forest hover:bg-cream"
                >
                  {label}
                </a>
              ))}
            </nav>
            <div className="mt-3 flex flex-col gap-2 border-t border-sage-line pt-3">
              {!user && (
                <Link
                  to="/login"
                  className="flex min-h-[44px] items-center justify-center rounded-full border border-sage-line bg-cream px-4 text-sm font-semibold text-forest"
                >
                  Sign In
                </Link>
              )}
              <Link
                to={primaryCtaPath}
                className="flex min-h-[44px] items-center justify-center rounded-full bg-forest px-4 text-sm font-bold text-[var(--color-btn-fg)]"
              >
                {primaryCtaLabel}
              </Link>
            </div>
          </div>
        )}
      </div>

      <main>
        {/* 1. SWINGING 3D PENDULUM HERO */}
        <PendulumHero
          {...HERO_BASE}
          colors={heroColors}
          font="var(--font-archivo), system-ui, sans-serif"
          tracking="-0.035em"
        >
          <a
            href="#audit"
            className="inline-flex items-center gap-2.5 rounded-full border-[1.5px] border-forest bg-ivory px-5 py-2.5 text-xs font-bold text-forest shadow-[3px_3px_0_color-mix(in_oklab,var(--color-forest)_85%,transparent)] transition-colors hover:bg-cream-deep"
          >
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-pink" />
            <span>Grab &amp; swing · or start an audit ↓</span>
          </a>
        </PendulumHero>

        {/* 2. FLOATING QUICK AUDIT & 3-STEP WORKFLOW */}
        <section id="audit" className="mx-auto max-w-6xl px-4 pt-16 pb-10 md:px-8 md:pt-20">
          <div className="float-surface-lg rounded-[28px] border-[1.5px] border-forest/25 bg-ivory p-6 md:p-10">
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-pink-deep">
                  01 · Playwright + 36 WCAG Rules
                </p>
                <h2 className="mt-2 font-display text-4xl leading-[1.08] text-forest md:text-5xl">
                  Spot real barriers. Fix them cleanly.
                </h2>
              </div>

              <form
                onSubmit={handleQuickStart}
                className="flex flex-col gap-2.5 rounded-2xl border-[1.5px] border-forest/20 bg-cream p-2.5 sm:flex-row sm:items-center lg:col-span-6"
              >
                <div className="flex-1 px-2.5">
                  <label
                    htmlFor={heroInputId}
                    className="block font-mono text-[10px] font-bold uppercase tracking-wider text-forest-soft"
                  >
                    Public URL to Inspect
                  </label>
                  <input
                    id={heroInputId}
                    type="url"
                    value={sampleUrl}
                    onChange={(e) => setSampleUrl(e.target.value)}
                    placeholder="https://your-product.com"
                    required
                    className="mt-0.5 h-9 w-full bg-transparent text-sm font-medium text-ink placeholder:text-forest-soft/60 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-xl bg-forest px-5 text-sm font-bold text-[var(--color-btn-fg)] shadow-[2px_2px_0_rgba(11,31,23,0.45)] transition-colors hover:bg-forest-mid"
                >
                  <span>{user ? 'New Scan' : 'Start Audit'}</span>
                  <span aria-hidden="true">→</span>
                </button>
              </form>
            </div>

            <div className="mt-10 grid gap-6 border-t border-forest/15 pt-8 md:grid-cols-3">
              {STEPS.map((s) => (
                <div key={s.num}>
                  <span className="inline-block rounded-full border border-forest/15 bg-cream-deep px-3 py-1 font-mono text-xs font-bold text-forest">
                    {s.num}
                  </span>
                  <h3 className="mt-3 text-base font-bold text-ink">{s.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-forest-soft">{s.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. INTERACTIVE 3D CALIBRATION CUBE */}
        <section id="calibration" className="mx-auto max-w-6xl px-4 py-10 md:px-8">
          <CalibrationPrism3D />
        </section>

        {/* 4. SINGLE CURATED PHOTO + TRUST & PRIVACY STRIP */}
        <section id="trust" className="mx-auto max-w-6xl px-4 py-10 md:px-8 md:py-16">
          <h2 className="visually-hidden">Trust and Privacy</h2>
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <figure className="float-surface-lg overflow-hidden rounded-[28px] border-[1.5px] border-forest/25 bg-ivory p-2.5">
                <img
                  src={heroWorkspaceImg}
                  alt="Two engineers reviewing web contrast ratios together on a laptop at a sunlit studio desk"
                  className="aspect-[4/3] w-full rounded-[20px] object-cover"
                />
              </figure>
            </div>

            <div className="space-y-4 lg:col-span-6">
              {CORE_PILLARS.map((item, idx) => (
                <div
                  key={item.title}
                  className={`float-surface rounded-3xl border-[1.5px] p-6 ${
                    idx === 1
                      ? 'border-forest/35 bg-[var(--color-panel-dark)] text-[var(--color-panel-dark-fg)]'
                      : 'border-forest/20 bg-ivory text-ink'
                  }`}
                >
                  <span
                    className={`inline-block rounded-full px-3 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${
                      idx === 1
                        ? 'bg-pink-soft text-pink-deep border border-pink-deep/25'
                        : 'bg-pink-soft text-pink-deep'
                    }`}
                  >
                    {item.tag}
                  </span>
                  <h3 className="mt-2.5 text-lg font-bold">{item.title}</h3>
                  <p
                    className={`mt-1.5 text-sm leading-relaxed ${
                      idx === 1 ? 'opacity-85' : 'text-forest-soft'
                    }`}
                  >
                    {item.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* FLOATING MINIMAL FOOTER */}
      <footer className="mx-auto max-w-6xl px-4 pt-6 pb-12 md:px-8">
        <div className="float-surface flex flex-col justify-between gap-6 rounded-[24px] border-[1.5px] border-forest/25 bg-ivory p-7 sm:flex-row sm:items-center">
          <div>
            <BrandMark />
            <p className="mt-2 text-xs text-forest-soft">
              Playwright + axe-core + QA Workbench · Built for genuine web accessibility.
            </p>
          </div>

          <nav aria-label="Footer" className="flex flex-wrap items-center gap-5 text-sm font-medium text-forest-soft">
            <a href="#audit" className="hover:text-forest">Audit</a>
            <a href="#calibration" className="hover:text-forest">3D Check</a>
            <a href="#trust" className="hover:text-forest">Privacy</a>
            <Link to="/login" className="hover:text-forest">Sign in</Link>
            <Link to={primaryCtaPath} className="font-bold text-forest hover:text-pink-deep">
              {primaryCtaLabel}
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
