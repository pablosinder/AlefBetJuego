// Págs. 29 y 40 "קְבוּצוֹת": contar dibujos. Para 2 años: tocar cada uno y la app cuenta en voz alta.
import { useEffect, useMemo, useState } from 'react';
import { EndScreen, Feedback, GameShell, SpeakButton } from '../../components/ui';
import { TODDLER as T, NUMBER_NAMES } from '../../strings';
import { shuffle } from '../../lib/hebrew';
import { useQuiz } from '../../lib/useQuiz';
import { say } from '../../lib/audio';
import { juice } from '../../lib/juice';

const ACCENT = '#eab308';
const EDGE = '#a16207';
const COUNTS = [2, 3, 3, 4, 5];
const THINGS = ['🍬', '❤️', '🎈', '⭐', '🦆', '🍓', '🐞', '🌸', '🐱', '🚁'];

// Lugares fijos (en %) para que los dibujos no se tapen entre sí.
const SPOTS = [
  [18, 22],
  [62, 18],
  [40, 50],
  [80, 55],
  [20, 78],
  [62, 82],
];

export default function CountGame({ onBack }: { onBack: () => void }) {
  const [seed, setSeed] = useState(0);
  const rounds = useMemo(() => {
    const things = shuffle(THINGS);
    return COUNTS.map((n, i) => ({ n, emoji: things[i], spots: shuffle(SPOTS).slice(0, n) }));
  }, [seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const total = rounds.length;
  const q = useQuiz('t-count', total);
  const r = rounds[Math.min(q.round, total - 1)];
  const [tapped, setTapped] = useState<number[]>([]);

  useEffect(() => {
    setTapped([]);
    if (!q.done) void say(T.countAsk);
  }, [q.round, seed]); // eslint-disable-line react-hooks/exhaustive-deps

  const tap = (i: number) => {
    if (tapped.includes(i) || tapped.length >= r.n) return;
    const nt = [...tapped, i];
    setTapped(nt);
    juice.collect();
    if (nt.length === r.n) {
      q.good(NUMBER_NAMES[nt.length - 1]);
      setTimeout(q.next, 2400);
    } else void say(NUMBER_NAMES[nt.length - 1]);
  };

  if (q.done) {
    return (
      <GameShell title={T.gCount} onBack={onBack} accent={ACCENT}>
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

  return (
    <GameShell title={T.gCount} onBack={onBack} accent={ACCENT} progress={{ current: q.round, total }}>
      <div className="flex items-center justify-center gap-2">
        <p className="text-xl sm:text-2xl font-bold text-center">{T.countAsk}</p>
        <SpeakButton text={T.countAsk} size="sm" />
      </div>
      <Feedback kind={q.feedback} id={q.fbId} text={q.feedbackText} />

      <div
        key={`${seed}-${q.round}`}
        className="anim-pop relative mx-auto w-full max-w-md aspect-square rounded-3xl bg-white border-2 border-[#fde68a] shadow-[0_6px_0_#f5d76e]"
      >
        {r.spots.map(([x, y], i) => {
          const k = tapped.indexOf(i);
          return (
            <button
              key={i}
              onClick={() => tap(i)}
              aria-label={`${i + 1}`}
              className={`absolute -translate-x-1/2 -translate-y-1/2 w-24 h-24 flex items-center justify-center rounded-full transition ${
                k >= 0 ? 'bg-amber-100 scale-110' : ''
              }`}
              style={{ left: `${x}%`, top: `${y}%` }}
            >
              <span className="text-6xl" aria-hidden>
                {r.emoji}
              </span>
              {k >= 0 && (
                <span
                  className="absolute -top-2 -end-2 w-10 h-10 rounded-full text-white text-2xl font-black flex items-center justify-center anim-pop"
                  style={{ background: ACCENT, boxShadow: `0 3px 0 ${EDGE}` }}
                >
                  {k + 1}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Cuántos llevamos, con números grandes */}
      <div className="flex justify-center gap-2 mt-5" dir="rtl">
        {Array.from({ length: r.n }, (_, i) => (
          <span
            key={i}
            className="w-12 h-12 rounded-full border-4 flex items-center justify-center text-2xl font-black"
            style={{
              borderColor: i < tapped.length ? EDGE : '#e7dcc7',
              background: i < tapped.length ? ACCENT : '#fff',
              color: i < tapped.length ? '#fff' : '#cbbfa8',
            }}
          >
            {i < tapped.length ? i + 1 : ''}
          </span>
        ))}
      </div>
    </GameShell>
  );
}
