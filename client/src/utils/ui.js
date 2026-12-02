export const card =
  'rounded-2xl border border-sage-line bg-ivory p-5 shadow-[0_3px_0_rgba(20,53,40,0.08)]';
export const label = 'text-[13px] font-semibold text-ink';
export const input =
  'mt-2 h-12 w-full rounded-xl border border-sage-line bg-page px-3.5 text-ink focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/25';
export const btnDark =
  'inline-flex min-h-12 items-center justify-center rounded-full bg-forest px-6 font-semibold text-[var(--color-btn-fg)] shadow-[0_2px_0_rgba(11,31,23,0.35)] transition-colors hover:bg-forest-mid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink disabled:opacity-60';
export const btnLight =
  'inline-flex min-h-11 items-center justify-center rounded-full border border-sage-line bg-ivory px-5 font-semibold text-ink transition-colors hover:bg-cream-deep';
export const btnDanger =
  'inline-flex min-h-11 items-center justify-center rounded-full border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-5 font-semibold text-[var(--color-danger-fg)] transition-colors hover:brightness-95 disabled:opacity-60';
export const alertBox =
  'rounded-xl border border-[var(--color-danger-border)] bg-[var(--color-danger-soft)] p-3 text-sm text-[var(--color-danger-soft-fg)]';
export const iconBubble =
  'grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-sage-line bg-cream-deep text-forest';

export function authErrorMessage(err) {
  const apiMessage = err?.response?.data?.error;
  if (apiMessage) return apiMessage;
  if (!err?.response || err.response.status >= 500) {
    return 'Cannot reach the API server (port 4000). Start the backend server and try again.';
  }
  return 'Something went wrong, try again';
}
