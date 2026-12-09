// Págs. 31 y 41 "מִסְפָּר לַצֶּבַע": cada zona tiene un número y cada crayón dice qué número pinta.
// Para 2 años: dibujos de 6×6, solo los números 1, 2 y 3 y zonas grandes.
import { PaintByKey } from '../ColorGame';
import { TODDLER as T, NUMBER_NAMES } from '../../strings';
import { PaintPicture } from '../../data/sheets';

const PICTURES: PaintPicture[] = [
  {
    id: 'sun',
    rows: ['222222', '221122', '211112', '211112', '221122', '333333'],
    key: { '1': { letter: '1', color: 'yellow' }, '2': { letter: '2', color: 'lightblue' }, '3': { letter: '3', color: 'green' } },
  },
  {
    id: 'heart',
    rows: ['211211', '111111', '111111', '211112', '221122', '222222'],
    key: { '1': { letter: '1', color: 'red' }, '2': { letter: '2', color: 'yellow' } },
  },
  {
    id: 'tree',
    rows: ['221122', '211112', '111111', '223322', '223322', '333333'],
    key: { '1': { letter: '1', color: 'green' }, '2': { letter: '2', color: 'lightblue' }, '3': { letter: '3', color: 'brown' } },
  },
  {
    id: 'icecream',
    rows: ['221122', '211112', '211112', '223322', '223322', '222322'],
    key: { '1': { letter: '1', color: 'pink' }, '2': { letter: '2', color: 'lightblue' }, '3': { letter: '3', color: 'orange' } },
  },
  {
    id: 'fish',
    rows: ['222222', '211223', '111133', '111133', '211223', '222222'],
    key: { '1': { letter: '1', color: 'orange' }, '2': { letter: '2', color: 'blue' }, '3': { letter: '3', color: 'yellow' } },
  },
];

export default function NumberColorGame({ onBack }: { onBack: () => void }) {
  return (
    <PaintByKey
      id="t-numcolor"
      title={T.gNumColor}
      ask={T.numColorAsk}
      askSay={T.numColorAsk}
      pictures={PICTURES}
      nameOf={(n) => NUMBER_NAMES[Number(n) - 1] ?? n}
      onBack={onBack}
    />
  );
}
