import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

// Every chart repeats its numbers as text underneath, so the information is not only in the picture.

export function ChartCard({ title, subtitle, children }) {
  return (
    <figure className="m-0 rounded-2xl border border-line bg-white p-5 shadow-sm">
      <figcaption>
        <p className="text-[15px] font-bold">{title}</p>
        {subtitle && <p className="text-[12px] text-muted">{subtitle}</p>}
      </figcaption>
      {children}
    </figure>
  );
}

function Legend({ data }) {
  return (
    <ul className="mt-3 grid gap-1.5 text-[13px]">
      {data.map((d) => (
        <li key={d.name} className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: d.color }} aria-hidden="true" />
          <span className="text-muted">{d.name}</span>
          <b className="ml-auto">{d.value}</b>
        </li>
      ))}
    </ul>
  );
}

export function Donut({ data, centerValue, centerLabel }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const shown = total === 0 ? [{ name: 'None', value: 1, color: 'var(--color-cream-deep)' }] : data.filter((d) => d.value > 0);
  return (
    <>
      <div className="relative mx-auto mt-2 h-44 w-full max-w-[220px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={shown} dataKey="value" nameKey="name" innerRadius="64%" outerRadius="92%" paddingAngle={total ? 2 : 0} stroke="none" isAnimationActive={false}>
              {shown.map((d) => <Cell key={d.name} fill={d.color} />)}
            </Pie>
            {total > 0 && <Tooltip />}
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center" aria-hidden="true">
          <div>
            <p className="text-3xl font-bold leading-none">{centerValue}</p>
            <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-muted">{centerLabel}</p>
          </div>
        </div>
      </div>
      <Legend data={data} />
    </>
  );
}

export function HBars({ data, height = 170 }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <>
      <div className="mt-2" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, bottom: 0, left: 0 }}>
            <XAxis type="number" hide allowDecimals={false} />
            <YAxis type="category" dataKey="name" width={108} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'var(--color-muted)' }} />
            <Tooltip cursor={{ fill: 'var(--color-page)' }} />
            <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={14} background={{ fill: 'var(--color-cream-deep)', radius: 6 }}>
              {data.map((d) => <Cell key={d.name} fill={d.color} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-[12px] text-muted">
        {total === 0 ? 'Nothing to show.' : data.map((d) => `${d.name}: ${d.value}`).join(' · ')}
      </p>
    </>
  );
}

export function TrendBars({ data }) {
  return (
    <>
      <div className="mt-2 h-40">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
            <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'var(--color-muted)' }} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'var(--color-muted)' }} />
            <Tooltip cursor={{ fill: 'var(--color-page)' }} />
            <Bar dataKey="issues" fill="var(--color-forest)" radius={[6, 6, 0, 0]} maxBarSize={36} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-1 text-[12px] text-muted">{data.map((d) => `${d.name}: ${d.issues}`).join(' · ')}</p>
    </>
  );
}
