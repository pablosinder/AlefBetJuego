// Juego genérico de "elegir la opción correcta", pensado para 2 años:
// la consigna se dice en voz alta, las opciones son grandes y equivocarse solo hace temblar la tarjeta.
import { ReactNode, useEffect, useMemo, useState } from 'react';
import { EndScreen, Feedback, GameShell, SpeakButton } from '../../components/ui';
import { useQuiz } from '../../lib/useQuiz';
import { say } from '../../lib/audio';

export interface PickOption {
  node: ReactNode;
  ok: boolean;
  label: string; // para accesibilidad
}

export interface PickRound {
  ask: string;
  stage?: ReactNode; // lo que se mira (la pregunta)
  options: PickOption[];
  /** Lo que se muestra en el escenario después de acertar (p. ej. la figura completa). */
  solved?: ReactNode;
  cols?: number;
}

export default function PickGame({
  id,
  title,
  accent,
  edge,
  soft,
  total,
  makeRounds,
  onBack,
}: {
  id: string;
  title: string;
  accent: string;
  edge: string;
  soft: string;
  total: number;
  makeRounds: () => PickRound[];
  onBack: () => void;
}) {
  const [seed, setSeed] = useState(0);
  const rounds = useMemo(() => makeRounds(), [seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const q = useQuiz(id, total);
  const r = rounds[Math.min(q.round, rounds.length - 1)];
  const [wrong, setWrong] = useState<number[]>([]);
  const [right, setRight] = useState<number | null>(null);

  useEffect(() => {
    setWrong([]);
    setRight(null);
    if (!q.done) void say(r.ask);
  }, [q.round, seed]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (i: number) => {
    if (right !== null || wrong.includes(i)) return;
    if (r.options[i].ok) {
      setRight(i);
      q.good();
      setTimeout(q.next, 1900);
    } else {
      setWrong((w) => [...w, i]);
      q.bad(r.ask);
    }
  };

  if (q.done) {
    return (
      <GameShell title={title} onBack={onBack} accent={accent}>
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

  const cols = r.cols ?? Math.min(r.options.length, 3);

  return (
    <GameShell title={title} onBack={onBack} accent={accent} progress={{ current: q.round, total }}>
      <div className="flex items-center justify-center gap-2">
        <p className="text-xl sm:text-2xl font-bold text-center">{r.ask}</p>
        <SpeakButton text={r.ask} size="sm" />
      </div>

      <Feedback kind={q.feedback} id={q.fbId} text={q.feedbackText} />

      {r.stage && (
        <div
          key={`stage-${q.round}`}
          className="anim-pop mx-auto mb-5 w-fit max-w-full rounded-3xl border-2 p-3 sm:p-4 flex items-center justify-center bg-white"
          style={{ borderColor: `${accent}55`, boxShadow: `0 6px 0 ${accent}33` }}
        >
          {right !== null && r.solved ? r.solved : r.stage}
        </div>
      )}

      <div
        key={`opts-${q.round}`}
        className="anim-pop grid gap-3 sm:gap-4 mx-auto w-full max-w-xl"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        dir="rtl"
      >
        {r.options.map((o, i) => {
          const isRight = right === i;
          const isWrong = wrong.includes(i);
          return (
            <button
              key={i}
              onClick={() => pick(i)}
              aria-label={o.label}
              className={`chunky min-h-[7rem] p-2 flex items-center justify-center overflow-hidden ${
                isWrong ? 'anim-shake opacity-40' : ''
              } ${isRight ? 'anim-pop' : ''}`}
              style={{
                background: isRight ? soft : '#fff',
                borderColor: isRight ? accent : '#eadfcf',
                ['--chunk' as string]: isRight ? edge : '#e2d6c2',
              }}
            >
              {o.node}
            </button>
          );
        })}
      </div>
    </GameShell>
  );
}

/** Un emoji grande, entero o recortado: mitad derecha/izquierda o un cuarto (0 = arriba a la izquierda). */
export function EmojiPart({
  emoji,
  size,
  part = 'all',
  flip = false,
}: {
  emoji: string;
  size: number;
  part?: 'all' | 'left' | 'right' | 0 | 1 | 2 | 3;
  flip?: boolean;
}) {
  const full = (
    <span
      className="absolute inset-0 flex items-center justify-center leading-none select-none"
      style={{ fontSize: size * 0.82, transform: flip ? 'scaleX(-1)' : undefined }}
      aria-hidden
    >
      {emoji}
    </span>
  );
  if (part === 'all') {
    return (
      <div className="relative" style={{ width: size, height: size }} dir="ltr">
        {full}
      </div>
    );
  }
  const half = part === 'left' || part === 'right';
  const w = half ? size / 2 : size / 2;
  const h = half ? size : size / 2;
  const x = part === 'right' || part === 1 || part === 3 ? -size / 2 : 0;
  const y = part === 2 || part === 3 ? -size / 2 : 0;
  return (
    <div className="relative overflow-hidden" style={{ width: w, height: h }} dir="ltr">
      <div className="absolute" style={{ width: size, height: size, left: x, top: y }}>
        {full}
      </div>
    </div>
  );
}
