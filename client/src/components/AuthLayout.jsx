import { Link } from 'react-router-dom';

export default function AuthLayout({ title, subtitle, footer, children }) {
  return (
    <main className="landing-scope flex min-h-screen items-center justify-center bg-cream p-4 md:p-8">
      <div className="float-surface-lg mx-auto flex w-full max-w-6xl flex-col overflow-hidden rounded-[32px] border-[1.5px] border-forest/25 bg-ivory p-2.5 md:flex-row">
        <section className="relative flex min-h-[280px] flex-1 flex-col justify-between overflow-hidden rounded-[24px] bg-[var(--color-panel-dark)] p-8 text-[var(--color-panel-dark-fg)] md:min-h-[660px] md:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-pink/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-20 -left-16 h-72 w-72 rounded-full bg-forest/20 blur-3xl"
          />

          <div className="relative z-10 flex items-center justify-between gap-3">
            <Link to="/" className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight">
              <span
                aria-hidden="true"
                className="relative grid h-8 w-8 place-items-center rounded-xl bg-[var(--color-panel-dark-fg)] text-[var(--color-panel-dark)]"
              >
                <span className="h-3.5 w-3.5 rounded-full border-[3px] border-current border-t-transparent" />
                <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[var(--color-panel-dark)] bg-pink" />
              </span>
              <span>AccessFlow</span>
            </Link>

            <Link
              to="/"
              className="inline-flex min-h-[38px] items-center rounded-full border border-white/20 bg-white/10 px-3.5 text-xs font-semibold transition-colors hover:bg-white/20"
            >
              ← Home
            </Link>
          </div>

          <div className="relative z-10 my-8 md:my-0">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-pink" />
              WCAG 2.2 · Playwright + axe-core
            </span>
            <p className="mt-4 max-w-md font-display text-4xl leading-[1.06] md:text-5xl">
              Calm, accurate accessibility engineering.
            </p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed opacity-80">
              Scan live web pages, understand what blocks real users, and ship verified fixes with
              complete data control.
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap gap-2 text-xs opacity-85">
            <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1">36-Rule Audit</span>
            <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1">No-AI Privacy Mode</span>
            <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1">VPAT Ready</span>
          </div>
        </section>

        <section className="flex flex-1 flex-col items-center justify-between p-6 sm:p-10">
          <div className="flex w-full items-center justify-between md:justify-center">
            <Link to="/" className="inline-flex items-center gap-2 text-sm font-bold text-forest md:hidden">
              ← Home
            </Link>
            <span className="rounded-full bg-cream-deep px-3 py-1 text-xs font-semibold text-forest-soft">
              Workspace Access
            </span>
          </div>

          <div className="my-auto w-full max-w-sm py-8">
            <h1 className="text-center font-display text-4xl text-forest sm:text-5xl">{title}</h1>
            <p className="mt-2 text-center text-sm text-forest-soft">{subtitle}</p>
            {children}
          </div>

          <p className="text-sm text-forest-soft">{footer}</p>
        </section>
      </div>
    </main>
  );
}
