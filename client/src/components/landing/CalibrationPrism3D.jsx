import { useEffect, useId, useRef, useState } from 'react';
import * as THREE from 'three';
import { useTheme } from '../../context/ThemeContext';

const FACES_BY_THEME = {
  light: [
    {
      id: 'contrast',
      label: 'Contrast',
      eyebrow: 'WCAG 1.4.3',
      headline: '12.9 : 1',
      sub: 'AAA Verified',
      bg: '#faf6ec',
      fg: '#143528',
      badgeBg: '#fce8f1',
      badgeFg: '#b81157',
      dot: '#e42374',
      frame: 'rgba(20,53,40,0.14)',
      detail: 'Audits text and UI component contrast against live rendered backgrounds—not static CSS guesses.',
    },
    {
      id: 'focus',
      label: 'Focus Order',
      eyebrow: 'WCAG 2.4.3',
      headline: 'TAB 1 → 2',
      sub: 'Zero Traps',
      bg: '#143528',
      fg: '#faf6ec',
      badgeBg: '#b81157',
      badgeFg: '#ffffff',
      dot: '#e42374',
      frame: 'rgba(250,246,236,0.18)',
      detail: 'Traces real DOM focus progression across interactive controls, dialogs, and skip links.',
    },
    {
      id: 'patch',
      label: 'Code Fix',
      eyebrow: 'REMEDIATION',
      headline: '<button>',
      sub: '0 Violations',
      bg: '#faf6ec',
      fg: '#143528',
      badgeBg: '#143528',
      badgeFg: '#faf6ec',
      dot: '#e42374',
      frame: 'rgba(20,53,40,0.14)',
      detail: 'Delivers exact selector matches and semantic HTML diffs you can re-verify immediately.',
    },
    {
      id: 'privacy',
      label: 'No-AI Mode',
      eyebrow: 'PRIVACY',
      headline: 'LOCAL ONLY',
      sub: '0 External Calls',
      bg: '#143528',
      fg: '#faf6ec',
      badgeBg: '#fce8f1',
      badgeFg: '#b81157',
      dot: '#e42374',
      frame: 'rgba(250,246,236,0.18)',
      detail: 'Switch to zero-LLM mode anytime—keeping every DOM snippet strictly inside your MySQL database.',
    },
  ],
  dark: [
    {
      id: 'contrast',
      label: 'Contrast',
      eyebrow: 'WCAG 1.4.3',
      headline: '11.8 : 1',
      sub: 'Celadon AAA',
      bg: '#14183b',
      fg: '#afe1af',
      badgeBg: '#232a6b',
      badgeFg: '#afe1af',
      dot: '#7ed9ab',
      frame: 'rgba(175,225,175,0.22)',
      detail: 'Audits text and UI component contrast against live rendered backgrounds—not static CSS guesses.',
    },
    {
      id: 'focus',
      label: 'Focus Order',
      eyebrow: 'WCAG 2.4.3',
      headline: 'TAB 1 → 2',
      sub: 'Zero Traps',
      bg: '#1b2152',
      fg: '#eaf6ec',
      badgeBg: '#afe1af',
      badgeFg: '#0d0f26',
      dot: '#7ed9ab',
      frame: 'rgba(175,225,175,0.25)',
      detail: 'Traces real DOM focus progression across interactive controls, dialogs, and skip links.',
    },
    {
      id: 'patch',
      label: 'Code Fix',
      eyebrow: 'REMEDIATION',
      headline: '<button>',
      sub: '0 Violations',
      bg: '#14183b',
      fg: '#afe1af',
      badgeBg: '#afe1af',
      badgeFg: '#0d0f26',
      dot: '#7ed9ab',
      frame: 'rgba(175,225,175,0.22)',
      detail: 'Delivers exact selector matches and semantic HTML diffs you can re-verify immediately.',
    },
    {
      id: 'privacy',
      label: 'No-AI Mode',
      eyebrow: 'PRIVACY',
      headline: 'LOCAL ONLY',
      sub: '0 External Calls',
      bg: '#1b2152',
      fg: '#eaf6ec',
      badgeBg: '#272f75',
      badgeFg: '#afe1af',
      dot: '#7ed9ab',
      frame: 'rgba(175,225,175,0.25)',
      detail: 'Switch to zero-LLM mode anytime—keeping every DOM snippet strictly inside your MySQL database.',
    },
  ],
};

function paintFace(canvas, face) {
  const x = canvas.getContext('2d');
  x.fillStyle = face.bg;
  x.fillRect(0, 0, 512, 512);

  x.strokeStyle = face.frame;
  x.lineWidth = 4;
  x.strokeRect(24, 24, 464, 464);

  x.fillStyle = face.badgeBg;
  x.beginPath();
  x.roundRect(146, 76, 220, 52, 26);
  x.fill();

  x.fillStyle = face.badgeFg;
  x.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(face.eyebrow, 256, 103);

  x.fillStyle = face.fg;
  x.font = '900 72px "Archivo", system-ui, sans-serif';
  x.fillText(face.headline, 256, 262);

  x.fillStyle = face.fg;
  x.globalAlpha = 0.85;
  x.font = '600 30px "Plus Jakarta Sans", system-ui, sans-serif';
  x.fillText(face.sub, 256, 360);
  x.globalAlpha = 1;

  x.fillStyle = face.dot;
  x.beginPath();
  x.arc(256, 422, 9, 0, Math.PI * 2);
  x.fill();
}

export default function CalibrationPrism3D() {
  const { theme } = useTheme();
  const baseId = useId();
  const canvasRef = useRef(null);
  const threeRefs = useRef(null);
  const [selected, setSelected] = useState(0);
  const [webglOk, setWebglOk] = useState(true);
  const targetRotY = useRef(0);
  const dragState = useRef({ active: false, lastX: 0, lastY: 0, velX: 0, rotX: 0.16, rotY: 0 });

  const faces = FACES_BY_THEME[theme === 'dark' ? 'dark' : 'light'];

  useEffect(() => {
    targetRotY.current = -selected * (Math.PI / 2);
  }, [selected]);

  // Repaint 3D textures and studio materials cleanly when theme switches
  useEffect(() => {
    const refs = threeRefs.current;
    if (!refs) return;
    const activeFaces = FACES_BY_THEME[theme === 'dark' ? 'dark' : 'light'];
    const order = [activeFaces[1], activeFaces[3], null, null, activeFaces[0], activeFaces[2]];
    order.forEach((f, idx) => {
      if (f && refs.faceCanvases[idx]) {
        paintFace(refs.faceCanvases[idx], f);
        refs.faceTextures[idx].needsUpdate = true;
      }
    });
    const isDark = theme === 'dark';
    refs.coreMat.color.set(isDark ? 0x181d47 : 0x143528);
    refs.capMat.color.set(isDark ? 0x232a6b : 0xfaf6ec);
    refs.roomMat.color.set(isDark ? 0x1b2152 : 0x3b4d42);
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      setWebglOk(false);
      return undefined;
    }

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0.15, 4.3);

    const env = new THREE.Scene();
    const roomMat = new THREE.MeshBasicMaterial({ color: 0x3b4d42, side: THREE.BackSide });
    const room = new THREE.Mesh(new THREE.SphereGeometry(30, 24, 12), roomMat);
    env.add(room);
    const addLightBox = (w, h, pos, mult) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(mult), side: THREE.DoubleSide })
      );
      m.position.set(...pos);
      m.lookAt(0, 0, 0);
      env.add(m);
    };
    addLightBox(18, 8, [-6, 10, 8], 3.8);
    addLightBox(8, 18, [12, 0, 6], 1.8);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(env, 0.04);
    scene.environment = envRT.texture;
    scene.add(new THREE.DirectionalLight(0xffffff, 1.1).translateX(-2).translateY(3).translateZ(4));

    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0x143528,
      roughness: 0.28,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.2,
    });
    const capMat = new THREE.MeshPhysicalMaterial({
      color: 0xfaf6ec,
      roughness: 0.35,
      clearcoat: 0.8,
    });

    const initialFaces = FACES_BY_THEME[theme === 'dark' ? 'dark' : 'light'];
    const faceOrder = [initialFaces[1], initialFaces[3], null, null, initialFaces[0], initialFaces[2]];
    const faceCanvases = {};
    const faceTextures = {};
    const materials = faceOrder.map((face, idx) => {
      if (!face) return idx === 2 ? capMat : coreMat;
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      paintFace(c, face);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      faceCanvases[idx] = c;
      faceTextures[idx] = tex;
      return new THREE.MeshPhysicalMaterial({
        map: tex,
        roughness: 0.34,
        clearcoat: 0.9,
        clearcoatRoughness: 0.12,
      });
    });

    threeRefs.current = { faceCanvases, faceTextures, coreMat, capMat, roomMat };

    const cube = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.75, 1.75), materials);
    scene.add(cube);

    const resize = () => {
      const w = canvas.clientWidth || 320;
      const h = canvas.clientHeight || 320;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let visible = true;
    let raf = 0;
    let alive = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf && alive) raf = requestAnimationFrame(tick);
    });
    io.observe(canvas);

    function tick() {
      raf = 0;
      if (!visible || !alive) return;
      const d = dragState.current;
      if (!d.active) {
        if (reduced) {
          d.rotY = targetRotY.current;
          d.rotX = 0.16;
        } else {
          d.rotY += (targetRotY.current + d.velX - d.rotY) * 0.12;
          d.velX *= 0.92;
          d.rotX += (0.16 - d.rotX) * 0.08;
        }
      }
      cube.rotation.set(d.rotX, d.rotY, 0);
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);

    const onDown = (e) => {
      dragState.current.active = true;
      dragState.current.lastX = e.clientX;
      dragState.current.lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e) => {
      const d = dragState.current;
      if (!d.active) return;
      const dx = e.clientX - d.lastX;
      const dy = e.clientY - d.lastY;
      d.lastX = e.clientX;
      d.lastY = e.clientY;
      d.rotY += dx * 0.01;
      d.rotX = Math.max(-0.55, Math.min(0.65, d.rotX + dy * 0.008));
      d.velX = dx * 0.025;
    };
    const onUp = () => {
      dragState.current.active = false;
    };

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);

    return () => {
      alive = false;
      threeRefs.current = null;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      Object.values(faceTextures).forEach((t) => t.dispose());
      coreMat.dispose();
      capMat.dispose();
      roomMat.dispose();
      cube.geometry.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTabKeyDown = (e, idx) => {
    let next = idx;
    if (e.key === 'ArrowRight') next = (idx + 1) % faces.length;
    else if (e.key === 'ArrowLeft') next = (idx - 1 + faces.length) % faces.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = faces.length - 1;
    else return;
    e.preventDefault();
    setSelected(next);
    document.getElementById(`${baseId}-tab-${next}`)?.focus();
  };

  const active = faces[selected];

  return (
    <div className="float-surface-lg grid items-center gap-8 rounded-[28px] border-[1.5px] border-forest/25 bg-ivory p-6 md:p-10 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <div className="relative mx-auto aspect-square max-w-[290px] overflow-hidden rounded-2xl border-[1.5px] border-forest/20 bg-cream">
          {webglOk ? (
            <canvas
              ref={canvasRef}
              aria-label={`Interactive 3D accessibility calibration cube showing ${active.label}`}
              className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
            />
          ) : (
            <div className="grid h-full place-items-center p-6 text-center">
              <div>
                <p className="font-mono text-xs font-bold uppercase text-pink-deep">{active.eyebrow}</p>
                <p className="mt-2 font-display text-4xl text-forest">{active.headline}</p>
                <p className="mt-1 text-xs text-forest-soft">{active.sub}</p>
              </div>
            </div>
          )}
          <span className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-forest/20 bg-ivory/95 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-forest">
            Drag to rotate 3D
          </span>
        </div>
      </div>

      <div className="lg:col-span-7">
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-pink-deep">
          02 · Live 3D Inspector
        </p>
        <h2 className="mt-2 font-display text-4xl leading-tight text-forest">
          Four checks on every release.
        </h2>

        <div role="tablist" aria-label="Calibration cube faces" className="mt-5 flex flex-wrap gap-2">
          {faces.map((face, idx) => {
            const isSelected = selected === idx;
            return (
              <button
                key={face.id}
                id={`${baseId}-tab-${idx}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls={`${baseId}-panel`}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setSelected(idx)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className={`min-h-[40px] rounded-full px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                  isSelected
                    ? 'bg-forest text-[var(--color-btn-fg)] shadow-[2px_2px_0_rgba(11,31,23,0.45)]'
                    : 'border border-forest/20 bg-cream text-forest hover:bg-cream-deep'
                }`}
              >
                {face.label}
              </button>
            );
          })}
        </div>

        <div
          id={`${baseId}-panel`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${selected}`}
          className="mt-5 rounded-2xl border border-forest/15 bg-cream/75 p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold text-ink">{active.label}</span>
            <span className="rounded-full border border-pink-deep/20 bg-pink-soft px-3 py-0.5 font-mono text-[11px] font-bold text-pink-deep">
              {active.eyebrow} · {active.sub}
            </span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-forest-soft">{active.detail}</p>
        </div>
      </div>
    </div>
  );
}
