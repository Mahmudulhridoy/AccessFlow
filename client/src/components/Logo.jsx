export default function Logo({ light = false, collapsed = false }) {
  return (
    <span
      className={`inline-flex items-center gap-2.5 text-lg font-bold tracking-tight ${
        light ? 'text-[var(--color-sidebar-fg)]' : 'text-forest'
      }`}
    >
      <span
        aria-hidden="true"
        className={`relative grid h-8 w-8 shrink-0 place-items-center rounded-xl ${
          light
            ? 'bg-[var(--color-panel-dark-fg)] text-[var(--color-sidebar)]'
            : 'bg-forest text-[var(--color-btn-fg)]'
        }`}
      >
        <span className="h-3.5 w-3.5 rounded-full border-[2.5px] border-current border-t-transparent" />
        <span
          className={`absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border-2 bg-[var(--color-pink)] ${
            light ? 'border-[var(--color-sidebar)]' : 'border-cream'
          }`}
        />
      </span>
      {!collapsed && <span>AccessFlow</span>}
    </span>
  );
}
