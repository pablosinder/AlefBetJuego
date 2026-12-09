// Juegos de 2 años del tipo "elegir": salen del cuaderno (páginas 30–47).
import PickGame, { EmojiPart, PickRound } from './PickGame';
import { TODDLER as T } from '../../strings';
import { pick, sample, shuffle } from '../../lib/hebrew';

type Back = { onBack: () => void };

// Dibujos con formas claras, que se reconocen aunque se vea solo una parte.
const PICTURES = ['🐶', '🐱', '🦁', '🐸', '🐵', '🐷', '🐮', '🐰', '🐻', '🐼', '🐔', '🐞', '🦋', '🐳', '🍎', '🍓', '🍉', '🌻', '🌈', '⛄', '🎈', '🍦', '🏠', '🚗'];
const VEHICLES = ['🚗', '🚌', '🚒', '🚑', '🚓', '🚕', '🚜', '🚂', '🚁', '🚢', '✈️', '🚲'];
const KITCHEN = ['🫖', '🍳', '🥄', '🍴', '🥛', '☕', '🍽️', '🧁'];
const ANIMALS = ['🐘', '🐬', '🦆', '🐦', '🐔', '🐢', '🦒'];
const VEGGIES = ['🍅', '🥬', '🧅', '🫑', '🍆', '🥕', '🍎'];

// Págs. 37 y 47 "תְּמוּנָה שְׁלֵמָה": falta un cuarto del dibujo; hay que elegir la pieza.
function wholeRounds(): PickRound[] {
  return sample(PICTURES, 5).map((emoji, i) => {
    const missing = pick([0, 1, 2, 3] as const);
    const others = sample(
      PICTURES.filter((p) => p !== emoji),
      i < 2 ? 1 : 2,
    );
    const S = 150;
    const piece = (e: string) => <EmojiPart emoji={e} size={S} part={missing} />;
    const grid = (showAll: boolean) => (
      <div className="grid grid-cols-2 gap-1" dir="ltr">
        {([0, 1, 2, 3] as const).map((q) =>
          q === missing && !showAll ? (
            <div key={q} className="rounded-lg bg-[#d9d2c4] flex items-center justify-center text-4xl font-black text-white" style={{ width: S / 2, height: S / 2 }}>
              ?
            </div>
          ) : (
            <div key={q} className="rounded-lg bg-[#fffaf0]">
              <EmojiPart emoji={emoji} size={S} part={q} />
            </div>
          ),
        )}
      </div>
    );
    return {
      ask: T.wholeAsk,
      stage: grid(false),
      solved: grid(true),
      options: shuffle([
        { node: piece(emoji), ok: true, label: emoji },
        ...others.map((e) => ({ node: piece(e), ok: false, label: e })),
      ]),
    };
  });
}

// Págs. 30 y 45 "אֵיפֹה הַחֵצִי הַשֵּׁנִי שֶׁלִּי?": medio dibujo; hay que encontrar la otra mitad.
function halfRounds(): PickRound[] {
  const pool = shuffle([...VEHICLES, ...KITCHEN, ...ANIMALS, ...VEGGIES]);
  return pool.slice(0, 5).map((emoji, i) => {
    const S = 160;
    const others = sample(
      pool.filter((p) => p !== emoji),
      i < 2 ? 1 : 2,
    );
    return {
      ask: T.halfAsk,
      stage: (
        <div className="flex items-center gap-1" dir="ltr">
          <EmojiPart emoji={emoji} size={S} part="left" />
          <div className="rounded-xl border-4 border-dashed border-[#d9d2c4] flex items-center justify-center text-5xl text-[#cfc6b4]" style={{ width: S / 2, height: S }}>
            ?
          </div>
        </div>
      ),
      solved: <EmojiPart emoji={emoji} size={S} />,
      options: shuffle([
        { node: <EmojiPart emoji={emoji} size={S} part="right" />, ok: true, label: emoji },
        ...others.map((e) => ({ node: <EmojiPart emoji={e} size={S} part="right" />, ok: false, label: e })),
      ]),
    };
  });
}

// Págs. 34 y 46 "מְצְאוּ אֶת הַהֶבְדֵּלִים": dos filas iguales salvo una cosa (para 2 años, un solo cambio).
function diffRounds(): PickRound[] {
  return Array.from({ length: 5 }, (_, i) => {
    const n = i < 2 ? 3 : 4;
    const items = sample(PICTURES, n);
    const at = Math.floor(Math.random() * n);
    const changed = pick(PICTURES.filter((p) => !items.includes(p)));
    const below = items.map((e, j) => (j === at ? changed : e));
    return {
      ask: T.diffAsk,
      cols: n,
      stage: (
        <div className="flex gap-2 sm:gap-3" dir="rtl">
          {items.map((e, j) => (
            <EmojiPart key={j} emoji={e} size={70} />
          ))}
        </div>
      ),
      options: below.map((e, j) => ({ node: <EmojiPart emoji={e} size={74} />, ok: j === at, label: e })),
    };
  });
}

// Págs. 33 y 43 "גָּדוֹל קָטָן בֵּינוֹנִי": el mismo dibujo en tres tamaños.
const SIZE_THINGS = ['🍦', '🎂', '🍭', '🧁', '🎩', '🎈', '🪁', '🐘', '🍎', '⭐', '🦈', '🐠', '🐳', '🐙', '🧸', '🚗'];
function sizeRounds(): PickRound[] {
  const asks: ('big' | 'small' | 'mid')[] = ['big', 'small', 'big', 'small', 'mid', 'mid'];
  const things = shuffle(SIZE_THINGS);
  return asks.map((which, i) => {
    const emoji = things[i];
    const sizes = which === 'mid' || i > 1 ? [44, 76, 112] : [50, 112];
    const target = which === 'big' ? Math.max(...sizes) : which === 'small' ? Math.min(...sizes) : 76;
    return {
      ask: which === 'big' ? T.bigAsk : which === 'small' ? T.smallAsk : T.midAsk,
      cols: sizes.length,
      options: shuffle(sizes).map((s) => ({
        node: (
          <div className="flex items-end justify-center" style={{ height: 120 }}>
            <EmojiPart emoji={emoji} size={s} />
          </div>
        ),
        ok: s === target,
        label: `${s}`,
      })),
    };
  });
}

// Pág. 42 "פְּתוּחִים סְגוּרִים": el mismo objeto abierto y cerrado.
const OPEN_CLOSED: [string, string][] = [
  ['☂️', '🌂'],
  ['📖', '📕'],
  ['🔓', '🔒'],
  ['✋', '✊'],
  ['📂', '📁'],
  ['😮', '🤐'],
  ['👀', '😑'],
];
function openRounds(): PickRound[] {
  return shuffle(OPEN_CLOSED)
    .slice(0, 6)
    .map(([open, closed], i) => {
      const wantOpen = i % 2 === 0;
      return {
        ask: wantOpen ? T.openAsk : T.closedAsk,
        cols: 2,
        options: shuffle([
          { node: <EmojiPart emoji={open} size={120} />, ok: wantOpen, label: open },
          { node: <EmojiPart emoji={closed} size={120} />, ok: !wantOpen, label: closed },
        ]),
      };
    });
}

// Pág. 35 "זִהוּי תְּמוּנוֹת": encontrar el dibujo igual. A partir de la 3.ª ronda, uno de los
// distractores es el mismo dibujo dado vuelta (como la cometa sin cara del cuaderno).
function sameRounds(): PickRound[] {
  return sample(PICTURES, 5).map((emoji, i) => {
    const n = i < 2 ? 1 : 2;
    const others = sample(
      PICTURES.filter((p) => p !== emoji),
      n,
    ).map((e) => ({ node: <EmojiPart emoji={e} size={100} />, ok: false, label: e }));
    if (i >= 3) others[0] = { node: <EmojiPart emoji={emoji} size={100} flip />, ok: false, label: `${emoji} ↔` };
    return {
      ask: T.sameAsk,
      stage: <EmojiPart emoji={emoji} size={120} />,
      options: shuffle([{ node: <EmojiPart emoji={emoji} size={100} />, ok: true, label: emoji }, ...others]),
    };
  });
}

// Págs. 8 y 20 "מְעַטִּים וְרַבִּים": un grupo con pocos y otro con muchos.
const FEW_MANY = ['🥐', '🍦', '🍹', '☕', '🧂', '🍴', '🍲', '🍪', '🧁', '🍓'];
function fewRounds(): PickRound[] {
  const things = shuffle(FEW_MANY);
  return Array.from({ length: 6 }, (_, i) => {
    const emoji = things[i];
    const wantMany = i % 2 === 0;
    const few = 1 + Math.floor(Math.random() * 2);
    const many = 4 + Math.floor(Math.random() * 3);
    const group = (n: number) => (
      <div className="flex flex-wrap justify-center gap-1 max-w-[10rem] py-2" dir="ltr">
        {Array.from({ length: n }, (_, j) => (
          <EmojiPart key={j} emoji={emoji} size={46} />
        ))}
      </div>
    );
    return {
      ask: wantMany ? T.manyAsk : T.fewAsk,
      cols: 2,
      options: shuffle([
        { node: group(many), ok: wantMany, label: `${many}` },
        { node: group(few), ok: !wantMany, label: `${few}` },
      ]),
    };
  });
}

const PINK = { accent: '#ec4899', edge: '#be185d', soft: '#fde7f2' };
const ORANGE = { accent: '#f97316', edge: '#c2560c', soft: '#ffedd5' };
const BLUE = { accent: '#3b82f6', edge: '#1d4ed8', soft: '#dbeafe' };
const GREEN = { accent: '#16a34a', edge: '#15803d', soft: '#dcfce7' };
const PURPLE = { accent: '#8b5cf6', edge: '#6d28d9', soft: '#ede9fe' };
const TEAL = { accent: '#0d9488', edge: '#0f766e', soft: '#ccfbf1' };

export const WholeGame = ({ onBack }: Back) => <PickGame id="t-whole" title={T.gWhole} total={5} makeRounds={wholeRounds} onBack={onBack} {...BLUE} />;
export const HalfGame = ({ onBack }: Back) => <PickGame id="t-half" title={T.gHalf} total={5} makeRounds={halfRounds} onBack={onBack} {...ORANGE} />;
export const DiffGame = ({ onBack }: Back) => <PickGame id="t-diff" title={T.gDiff} total={5} makeRounds={diffRounds} onBack={onBack} {...PURPLE} />;
export const SizeGame = ({ onBack }: Back) => <PickGame id="t-size" title={T.gSize} total={6} makeRounds={sizeRounds} onBack={onBack} {...GREEN} />;
export const OpenGame = ({ onBack }: Back) => <PickGame id="t-open" title={T.gOpen} total={6} makeRounds={openRounds} onBack={onBack} {...TEAL} />;
export const FewManyGame = ({ onBack }: Back) => <PickGame id="t-few" title={T.gFew} total={6} makeRounds={fewRounds} onBack={onBack} accent="#f59e0b" edge="#b45309" soft="#fef3c7" />;
export const SameGame = ({ onBack }: Back) => <PickGame id="t-same" title={T.gSame} total={5} makeRounds={sameRounds} onBack={onBack} {...PINK} />;
