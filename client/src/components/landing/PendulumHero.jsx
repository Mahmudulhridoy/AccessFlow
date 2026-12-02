import { useEffect, useRef, useState } from 'react';
import { createPendulum } from '../../lib/pendulum/engine';
import '../../lib/pendulum/pendulum.css';

const textOf = (q) => (typeof q === 'string' ? q : q.text);

export default function PendulumHero({ font, tracking, className = '', children, ...options }) {
  const ref = useRef(null);
  const engine = useRef(null);
  const [first] = useState(options);
  const latest = useRef(options);

  useEffect(() => {
    if (!ref.current) return undefined;
    const p = createPendulum(ref.current, latest.current);
    engine.current = p;
    return () => {
      p.destroy();
      engine.current = null;
    };
  }, []);

  const key = JSON.stringify(options);
  useEffect(() => {
    latest.current = options;
    engine.current?.update(options);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return (
    <section
      ref={ref}
      className={`pd pd-upper${first.wipe ? ' pd-wipe-on' : ''}${className ? ` ${className}` : ''}`}
      style={{
        ...(font ? { '--pd-font': font } : {}),
        ...(tracking ? { '--pd-track': tracking } : {}),
      }}
    >
      <div className="pd-wipe" aria-hidden="true" />
      <div className="pd-glow" aria-hidden="true" />
      <h1 id="main-content" tabIndex={-1} className="pd-sr" data-sr>
        {`${first.questions.map(textOf).join(' ')} ${first.answer}`}
      </h1>
      <div className="pd-lines" aria-hidden="true">
        <p className="pd-line pd-q">
          <span data-q>{textOf(first.questions[0] ?? 'Low contrast?')}</span>
        </p>
        <p className="pd-line pd-a">
          <span data-a>{first.answer}</span>
        </p>
      </div>
      <a className="pd-hit" href={first.answerLink || '#'} aria-label={first.answer} />
      <div className="pd-shadow" aria-hidden="true" />
      <svg className="pd-cord" aria-hidden="true">
        <line />
        <circle r="3.4" />
      </svg>
      <canvas className="pd-gl" aria-hidden="true" />
      <span className="pd-grab" aria-hidden="true" />
      {children ? <div className="pd-foot">{children}</div> : null}
    </section>
  );
}
