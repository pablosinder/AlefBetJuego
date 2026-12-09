// Págs. 28 y 39 "צְבִיעָה — צִבְעוּ לַהֲנָאַתְכֶם": pintar libre. Se elige un color y se toca una parte del dibujo.
import { useEffect, useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { EndScreen, GameShell, PrimaryButton, SpeakButton } from '../../components/ui';
import { t, TODDLER as T } from '../../strings';
import { COLORS } from '../../data/sheets';
import { sample } from '../../lib/hebrew';
import { useQuiz } from '../../lib/useQuiz';
import { say } from '../../lib/audio';
import { juice } from '../../lib/juice';
import { sfx } from '../../lib/sfx';

const ACCENT = '#a855f7';
const EDGE = '#7e22ce';
const TOTAL = 3;
const PALETTE = ['red', 'orange', 'yellow', 'green', 'lightblue', 'blue', 'purple', 'pink', 'brown'] as const;

type Shape =
  | { k: 'path'; d: string }
  | { k: 'circle'; cx: number; cy: number; r: number }
  | { k: 'rect'; x: number; y: number; w: number; h: number; rx?: number }
  | { k: 'ellipse'; cx: number; cy: number; rx: number; ry: number };

/** Dibujos simples de trazo grueso: cada figura es una zona para pintar. Coordenadas en 300×300. */
const DRAWINGS: { id: string; shapes: Shape[] }[] = [
  {
    id: 'house',
    shapes: [
      { k: 'rect', x: 0, y: 235, w: 300, h: 65 }, // pasto
      { k: 'circle', cx: 250, cy: 50, r: 30 }, // sol
      { k: 'rect', x: 60, y: 130, w: 170, h: 120 }, // pared
      { k: 'path', d: 'M40 135 L145 50 L250 135 Z' }, // techo
      { k: 'rect', x: 125, y: 180, w: 40, h: 70, rx: 4 }, // puerta
      { k: 'rect', x: 75, y: 150, w: 35, h: 35, rx: 4 }, // ventana
      { k: 'rect', x: 180, y: 150, w: 35, h: 35, rx: 4 }, // ventana
    ],
  },
  {
    id: 'flower',
    shapes: [
      { k: 'rect', x: 0, y: 260, w: 300, h: 40 },
      { k: 'rect', x: 142, y: 150, w: 16, h: 115 }, // tallo
      { k: 'ellipse', cx: 110, cy: 215, rx: 32, ry: 14 }, // hoja
      { k: 'ellipse', cx: 190, cy: 195, rx: 32, ry: 14 }, // hoja
      { k: 'circle', cx: 150, cy: 55, r: 32 },
      { k: 'circle', cx: 200, cy: 90, r: 32 },
      { k: 'circle', cx: 180, cy: 145, r: 32 },
      { k: 'circle', cx: 120, cy: 145, r: 32 },
      { k: 'circle', cx: 100, cy: 90, r: 32 },
      { k: 'circle', cx: 150, cy: 102, r: 28 }, // centro
    ],
  },
  {
    id: 'fish',
    shapes: [
      { k: 'path', d: 'M0 230 Q75 200 150 230 T300 230 L300 300 L0 300 Z' }, // agua
      { k: 'path', d: 'M215 130 L285 80 L285 180 Z' }, // cola
      { k: 'ellipse', cx: 140, cy: 130, rx: 95, ry: 60 }, // cuerpo
      { k: 'path', d: 'M120 75 Q150 30 185 80 Z' }, // aleta
      { k: 'circle', cx: 85, cy: 115, r: 14 }, // ojo
      { k: 'circle', cx: 40, cy: 45, r: 14 }, // burbuja
      { k: 'circle', cx: 70, cy: 25, r: 9 },
    ],
  },
  {
    id: 'balloons',
    shapes: [
      { k: 'path', d: 'M95 150 L150 270 M150 150 L150 270 M205 150 L150 270' },
      { k: 'ellipse', cx: 95, cy: 100, rx: 45, ry: 55 },
      { k: 'ellipse', cx: 205, cy: 100, rx: 45, ry: 55 },
      { k: 'ellipse', cx: 150, cy: 85, rx: 45, ry: 55 },
      { k: 'rect', x: 120, y: 255, w: 60, h: 35, rx: 8 }, // regalo
    ],
  },
  {
    id: 'car',
    shapes: [
      { k: 'rect', x: 0, y: 250, w: 300, h: 50 }, // calle
      { k: 'path', d: 'M80 120 L110 70 L200 70 L230 120 Z' }, // techo
      { k: 'rect', x: 30, y: 120, w: 240, h: 80, rx: 20 }, // cuerpo
      { k: 'path', d: 'M115 80 L150 80 L150 115 L95 115 Z' }, // ventana
      { k: 'path', d: 'M160 80 L195 80 L215 115 L160 115 Z' }, // ventana
      { k: 'circle', cx: 85, cy: 205, r: 30 }, // rueda
      { k: 'circle', cx: 215, cy: 205, r: 30 }, // rueda
    ],
  },
];

export default function FreeColorGame({ onBack }: { onBack: () => void }) {
  const [seed, setSeed] = useState(0);
  const drawings = useMemo(() => sample(DRAWINGS, TOTAL), [seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const q = useQuiz('t-free', TOTAL);
  const d = drawings[Math.min(q.round, TOTAL - 1)];
  const [brush, setBrush] = useState<(typeof PALETTE)[number]>('red');
  const [fills, setFills] = useState<Record<number, string>>({});

  useEffect(() => {
    setFills({});
    if (!q.done) void say(T.freeAsk);
  }, [q.round, seed]); // eslint-disable-line react-hooks/exhaustive-deps

  const paint = (i: number) => {
    setFills((f) => ({ ...f, [i]: COLORS[brush].hex }));
    juice.collect();
  };

  const finish = () => {
    q.good();
    setTimeout(q.next, 2000);
  };

  if (q.done) {
    return (
      <GameShell title={T.gFree} onBack={onBack} accent={ACCENT}>
        <EndScreen
          stars={q.stars}
          correct={q.correct}
          total={TOTAL}
          onAgain={() => {
            q.reset();
            setSeed((s) => s + 1);
          }}
          onMenu={onBack}
        />
      </GameShell>
    );
  }

  const anyPainted = Object.keys(fills).length > 0;

  return (
    <GameShell title={T.gFree} onBack={onBack} accent={ACCENT} progress={{ current: q.round, total: TOTAL }}>
      <div className="flex items-center justify-center gap-2">
        <p className="text-xl sm:text-2xl font-bold text-center">{T.freeAsk}</p>
        <SpeakButton text={T.freeAsk} size="sm" />
      </div>

      <div className="flex flex-wrap justify-center gap-2 my-4">
        {PALETTE.map((c) => (
          <button
            key={c}
            onClick={() => {
              setBrush(c);
              sfx.tap();
              void say(COLORS[c].name);
            }}
            aria-label={COLORS[c].name}
            aria-pressed={brush === c}
            className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full border-4 transition ${brush === c ? 'scale-125 border-[#3a3a48]' : 'border-white'}`}
            style={{ background: COLORS[c].hex, boxShadow: '0 3px 0 rgba(0,0,0,0.15)' }}
          />
        ))}
      </div>

      <svg
        key={`${seed}-${q.round}`}
        viewBox="0 0 300 300"
        className="anim-pop mx-auto w-full max-w-md bg-white rounded-3xl border-2 border-[#e9d5ff] shadow-[0_6px_0_#ddc7fb]"
      >
        {d.shapes.map((s, i) => {
          const common = {
            key: i,
            onClick: () => paint(i),
            fill: fills[i] ?? '#ffffff',
            stroke: '#3a3a48',
            strokeWidth: 4,
            strokeLinejoin: 'round' as const,
            style: { cursor: 'pointer', transition: 'fill 0.25s' },
          };
          if (s.k === 'circle') return <circle {...common} cx={s.cx} cy={s.cy} r={s.r} />;
          if (s.k === 'ellipse') return <ellipse {...common} cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} />;
          if (s.k === 'rect') return <rect {...common} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx} />;
          return <path {...common} d={s.d} />;
        })}
      </svg>

      <div className="mt-5">
        <PrimaryButton onClick={finish} disabled={!anyPainted || q.feedback === 'good'} color={ACCENT} edge={EDGE}>
          <Check className="w-6 h-6" /> {t.done}
        </PrimaryButton>
      </div>
    </GameShell>
  );
}
