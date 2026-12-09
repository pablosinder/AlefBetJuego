// Pág. 36 "הַשְׁלָמַת קַוִּים — עִבְרוּ בְּכֵיף עַל הַקַּוִּים": pasar el dedo por la línea punteada.
import { useEffect, useMemo, useRef, useState } from 'react';
import { EndScreen, Feedback, GameShell, SpeakButton } from '../../components/ui';
import { TODDLER as T } from '../../strings';
import { useQuiz } from '../../lib/useQuiz';
import { say } from '../../lib/audio';
import { juice } from '../../lib/juice';

const ACCENT = '#06b6d4';
const EDGE = '#0e7490';
const V = 300; // viewBox
const RADIUS = 28; // qué tan cerca del punto hay que pasar
const NEED = 0.8; // parte del camino que hay que cubrir

type Pt = [number, number];

/** Caminos de más fácil a más difícil, con un dibujo al final para darles sentido. */
const PATHS: { pts: Pt[]; from: string; to: string }[] = [
  { pts: line([40, 150], [260, 150]), from: '🐛', to: '🍎' },
  { pts: line([150, 40], [150, 260]), from: '🌧️', to: '🌷' },
  { pts: line([50, 250], [250, 50]), from: '🚀', to: '⭐' },
  { pts: wave(), from: '🐟', to: '🐚' },
  { pts: zigzag(), from: '🐝', to: '🌻' },
  { pts: circle(), from: '☀️', to: '☀️' },
];

function line(a: Pt, b: Pt, n = 24): Pt[] {
  return Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
}
function wave(): Pt[] {
  return Array.from({ length: 41 }, (_, i) => [30 + i * 6, 150 + 45 * Math.sin((i / 40) * Math.PI * 3)]);
}
function zigzag(): Pt[] {
  const corners: Pt[] = [
    [30, 110],
    [90, 190],
    [150, 110],
    [210, 190],
    [270, 110],
  ];
  return corners.slice(1).flatMap((c, i) => line(corners[i], c, 10).slice(i ? 1 : 0));
}
function circle(): Pt[] {
  return Array.from({ length: 49 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2 - Math.PI / 2;
    return [150 + 95 * Math.cos(a), 150 + 95 * Math.sin(a)];
  });
}

const toD = (pts: Pt[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');

export default function TraceGame({ onBack }: { onBack: () => void }) {
  const [seed, setSeed] = useState(0);
  const total = PATHS.length;
  const q = useQuiz('t-trace', total);
  const p = PATHS[Math.min(q.round, total - 1)];
  const [strokes, setStrokes] = useState<Pt[][]>([]);
  const [hit, setHit] = useState<Set<number>>(new Set());
  const [solved, setSolved] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const drawing = useRef(false);
  const hitRef = useRef(new Set<number>());
  const solvedRef = useRef(false);
  const guide = useMemo(() => toD(p.pts), [p]);

  useEffect(() => {
    setStrokes([]);
    hitRef.current = new Set();
    solvedRef.current = false;
    setHit(new Set());
    setSolved(false);
    if (!q.done) void say(T.traceAsk);
  }, [q.round, seed]); // eslint-disable-line react-hooks/exhaustive-deps

  const toLocal = (e: React.PointerEvent): Pt | null => {
    const r = svg.current?.getBoundingClientRect();
    if (!r) return null;
    return [((e.clientX - r.left) / r.width) * V, ((e.clientY - r.top) / r.height) * V];
  };

  const add = (pt: Pt) => {
    setStrokes((s) => {
      const c = s.slice();
      c[c.length - 1] = [...(c[c.length - 1] ?? []), pt];
      return c;
    });
    let changed = false;
    p.pts.forEach((g, i) => {
      if (!hitRef.current.has(i) && Math.hypot(g[0] - pt[0], g[1] - pt[1]) < RADIUS) {
        hitRef.current.add(i);
        changed = true;
      }
    });
    if (!changed) return;
    const n = hitRef.current.size;
    setHit(new Set(hitRef.current));
    if (!solvedRef.current && n / p.pts.length >= NEED) {
      solvedRef.current = true;
      setSolved(true);
      q.good();
      setTimeout(q.next, 2200);
    } else if (n % 6 === 0) juice.collect();
  };

  if (q.done) {
    return (
      <GameShell title={T.gTrace} onBack={onBack} accent={ACCENT}>
        <EndScreen
          stars={q.stars}
          correct={q.correct}
          total={total}
          onAgain={() => {
            q.reset();
            setSeed((s) => s + 1);
          }}
          onMenu={onBack}
        />
      </GameShell>
    );
  }

  const first = p.pts[0];
  const last = p.pts[p.pts.length - 1];
  const progress = hit.size / p.pts.length;

  return (
    <GameShell title={T.gTrace} onBack={onBack} accent={ACCENT} progress={{ current: q.round, total }}>
      <div className="flex items-center justify-center gap-2">
        <p className="text-xl sm:text-2xl font-bold text-center">{T.traceAsk}</p>
        <SpeakButton text={T.traceAsk} size="sm" />
      </div>
      <Feedback kind={q.feedback} id={q.fbId} text={q.feedbackText} />

      <svg
        ref={svg}
        key={`${seed}-${q.round}`}
        viewBox={`0 0 ${V} ${V}`}
        className="anim-pop mx-auto w-full max-w-md bg-white rounded-3xl border-2 border-[#a5f3fc] shadow-[0_6px_0_#8be6f5] touch-none select-none"
        onPointerDown={(e) => {
          drawing.current = true;
          (e.target as Element).setPointerCapture?.(e.pointerId);
          setStrokes((s) => [...s, []]);
          const pt = toLocal(e);
          if (pt) add(pt);
        }}
        onPointerMove={(e) => {
          if (!drawing.current) return;
          const pt = toLocal(e);
          if (pt) add(pt);
        }}
        onPointerUp={() => (drawing.current = false)}
        onPointerCancel={() => (drawing.current = false)}
      >
        <path d={guide} fill="none" stroke={solved ? ACCENT : '#b8c4cc'} strokeWidth={solved ? 14 : 10} strokeDasharray={solved ? undefined : '4 14'} strokeLinecap="round" strokeLinejoin="round" />
        {strokes.map((s, i) => (
          <path key={i} d={toD(s)} fill="none" stroke={ACCENT} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" opacity={0.85} />
        ))}
        <text x={first[0]} y={first[1] + 14} fontSize="42" textAnchor="middle" style={{ pointerEvents: 'none' }}>
          {p.from}
        </text>
        {(last[0] !== first[0] || last[1] !== first[1]) && (
          <text x={last[0]} y={last[1] + 14} fontSize="42" textAnchor="middle" style={{ pointerEvents: 'none' }}>
            {p.to}
          </text>
        )}
      </svg>

      <div className="mx-auto mt-4 h-4 w-full max-w-md rounded-full bg-[#e6f7fa] overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(100, (progress / NEED) * 100)}%`, background: EDGE }} />
      </div>
    </GameShell>
  );
}
