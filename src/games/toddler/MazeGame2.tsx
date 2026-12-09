// Págs. 32 y 44 "מָבוֹךְ": llevar al personaje hasta su meta tocando (o arrastrando) por el camino.
import { useEffect, useMemo, useRef, useState } from 'react';
import { EndScreen, Feedback, GameShell, SpeakButton } from '../../components/ui';
import { TODDLER as T } from '../../strings';
import { shuffle } from '../../lib/hebrew';
import { useQuiz } from '../../lib/useQuiz';
import { say } from '../../lib/audio';
import { juice } from '../../lib/juice';

const ACCENT = '#ef4444';
const EDGE = '#b91c1c';
const SIZES = [3, 4, 5]; // el laberinto crece en cada ronda

const PAIRS = [
  { who: '🚒', goal: '🔥', ask: T.mazeFire },
  { who: '🐟', goal: '🌊', ask: T.mazeFish },
  { who: '🐶', goal: '🦴', ask: T.mazeDog },
  { who: '🐝', goal: '🌸', ask: T.mazeBee },
  { who: '🐭', goal: '🧀', ask: T.mazeMouse },
  { who: '🐈', goal: '😺', ask: T.mazeCat },
];

interface Maze {
  n: number;
  open: Set<string>; // pasos permitidos "a-b"
}

/** Laberinto perfecto (un solo camino entre dos casillas) con búsqueda en profundidad. */
function makeMaze(n: number): Maze {
  const open = new Set<string>();
  const seen = new Set([0]);
  const stack = [0];
  while (stack.length) {
    const c = stack[stack.length - 1];
    const r = Math.floor(c / n);
    const k = c % n;
    const near = shuffle([
      r > 0 ? c - n : -1,
      r < n - 1 ? c + n : -1,
      k > 0 ? c - 1 : -1,
      k < n - 1 ? c + 1 : -1,
    ]).filter((x) => x >= 0 && !seen.has(x));
    if (!near.length) {
      stack.pop();
      continue;
    }
    const nx = near[0];
    seen.add(nx);
    open.add(`${c}-${nx}`).add(`${nx}-${c}`);
    stack.push(nx);
  }
  return { n, open };
}

export default function MazeGame2({ onBack }: { onBack: () => void }) {
  const [seed, setSeed] = useState(0);
  const rounds = useMemo(
    () => shuffle(PAIRS).slice(0, SIZES.length).map((p, i) => ({ ...p, maze: makeMaze(SIZES[i]) })),
    [seed], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const total = rounds.length;
  const q = useQuiz('t-maze', total);
  const r = rounds[Math.min(q.round, total - 1)];
  const { n, open } = r.maze;
  // Empieza arriba a la derecha y la meta está abajo a la izquierda (como en el cuaderno).
  const start = n - 1;
  const end = n * (n - 1);
  const [pos, setPos] = useState(start);
  const [trail, setTrail] = useState<number[]>([start]);
  const [won, setWon] = useState(false);
  const dragging = useRef(false);

  useEffect(() => {
    setPos(n - 1);
    setTrail([n - 1]);
    setWon(false);
    if (!q.done) void say(r.ask);
  }, [q.round, seed]); // eslint-disable-line react-hooks/exhaustive-deps

  const step = (i: number) => {
    if (won || i === pos) return;
    if (!open.has(`${pos}-${i}`)) return; // pared o casilla lejana: no pasa nada
    // Volver atrás está permitido: se recorta el rastro.
    const back = trail.indexOf(i);
    const nt = back >= 0 ? trail.slice(0, back + 1) : [...trail, i];
    setTrail(nt);
    setPos(i);
    if (i === end) {
      setWon(true);
      q.good();
      setTimeout(q.next, 2200);
    } else if (back < 0) juice.collect();
  };

  const cellAt = (x: number, y: number) => {
    const el = document.elementFromPoint(x, y) as HTMLElement | null;
    const v = el?.closest('[data-cell]')?.getAttribute('data-cell');
    return v == null ? null : Number(v);
  };

  if (q.done) {
    return (
      <GameShell title={T.gMaze} onBack={onBack} accent={ACCENT}>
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

  const wall = '6px solid #7c6f5d';
  const none = '6px solid transparent';

  return (
    <GameShell title={T.gMaze} onBack={onBack} accent={ACCENT} progress={{ current: q.round, total }}>
      <div className="flex items-center justify-center gap-2">
        <p className="text-xl sm:text-2xl font-bold text-center">{r.ask}</p>
        <SpeakButton text={r.ask} size="sm" />
      </div>
      <Feedback kind={q.feedback} id={q.fbId} text={q.feedbackText} />

      <div
        key={`${seed}-${q.round}`}
        className="anim-pop mx-auto w-full max-w-md grid bg-[#fffaf0] rounded-2xl touch-none select-none"
        style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, border: wall }}
        dir="ltr"
        onPointerDown={(e) => {
          dragging.current = true;
          const c = cellAt(e.clientX, e.clientY);
          if (c != null) step(c);
        }}
        onPointerMove={(e) => {
          if (!dragging.current) return;
          const c = cellAt(e.clientX, e.clientY);
          if (c != null) step(c);
        }}
        onPointerUp={() => (dragging.current = false)}
        onPointerLeave={() => (dragging.current = false)}
      >
        {Array.from({ length: n * n }, (_, i) => {
          const row = Math.floor(i / n);
          const col = i % n;
          const here = pos === i;
          const been = trail.includes(i);
          const canGo = !won && open.has(`${pos}-${i}`) && !been;
          return (
            <div
              key={i}
              data-cell={i}
              className="relative aspect-square flex items-center justify-center"
              style={{
                background: been ? '#fde68a' : undefined,
                borderTop: row > 0 && !open.has(`${i}-${i - n}`) ? wall : none,
                borderLeft: col > 0 && !open.has(`${i}-${i - 1}`) ? wall : none,
                marginTop: row > 0 ? -3 : 0,
                marginLeft: col > 0 ? -3 : 0,
              }}
            >
              {canGo && i !== end && (
                <span className="w-5 h-5 rounded-full anim-pulse-soft" style={{ background: `${EDGE}55` }} aria-hidden />
              )}
              {i === end && !here && (
                <span className="text-4xl sm:text-5xl anim-floaty" aria-hidden>
                  {r.goal}
                </span>
              )}
              {here && (
                <span className="text-4xl sm:text-5xl anim-pop" aria-hidden>
                  {r.who}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </GameShell>
  );
}
