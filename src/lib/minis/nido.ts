/** Bonus nido secondo anno di nascita e ISEE minorenni. */
import { T, eur, eur2, campiIsee, iseeDi, type L } from './_kit';
import { nido } from '../engine/index';
import type { MiniSpec } from '../mini-types';
export default (l: L): MiniSpec => ({
  title: T(l, 'Il bonus nido con il tuo ISEE minorenni', 'The nursery bonus with your ISEE for minors'),
  cta: T(l, 'Il calcolo del bonus nido con la retta', 'The nursery bonus with your fee'),
  exemple: T(l, 'Esempio: bimbo nato nel 2025, ISEE minorenni di 18.000 €', 'Example: child born in 2025, ISEE for minors of €18,000'),
  inputs: [
    ...campiIsee(l, 18000, T(l, 'ISEE per i figli (sull’attestazione: «ISEE minorenni»)', 'ISEE for children (on the certificate: “ISEE minorenni”)')),
    { id: 'anno', label: T(l, 'Anno di nascita', 'Year of birth'), def: 2025, options: ['2023', '2024', '2025', '2026'].map((x) => ({ value: x, label: x })) },
  ],
  run: (v) => {
    const r = nido(v.anno, iseeDi(v), 10000, 11);
    return { head: [T(l, 'Bonus nido all’anno', 'Nursery bonus per year'), eur(r.importo, l)], rows: [[T(l, 'Rata mensile massima', 'Maximum monthly payment'), eur2(r.rata, l)]] };
  },
});
