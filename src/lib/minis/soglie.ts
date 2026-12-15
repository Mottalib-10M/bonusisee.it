/**
 * Con questo ISEE, sotto quali soglie stai ? Une ligne par seuil compté (testeurs naïfs du 2026-11-14 : « 4 / 6 » avec 4 lignes).
 *
 * Tour 2 (2026-11-14) : l'outil répondait « sì / no » comme s'il s'agissait d'un droit, et contredisait le calculateur
 * du haut pour le même ISEE (« Bonus nuovi nati… sì » contre « no » en haut, l'enfant ayant 1 an ; « Assegno unico,
 * importo pieno: no » face à 4.827 € d'assegno unico). L'outil ne regarde que l'ISEE : il le dit, chaque ligne nomme
 * aussi l'autre condition (année de naissance, âge), et la réponse est « sotto / sopra la soglia », jamais « sì / no ».
 * Test : src/lib/coerenza.test.ts.
 */
import { T, eur, eur2, type L } from './_kit';
import { P } from '../engine/params';
import type { MiniSpec } from '../mini-types';

export interface Soglia { id: string; x: number; it: string; en: string; sopraIt?: string; sopraEn?: string }
export const SOGLIE: Soglia[] = [
  { id: 'auuPieno', x: P.auu.soglia_min, it: 'Assegno unico al massimo, %MAX% per figlio', en: 'Child allowance at the top rate, %MAX% per child', sopraIt: 'sopra: assegno più basso, non perso', sopraEn: 'above: lower allowance, not lost' },
  { id: 'auuMin', x: P.auu.soglia_max, it: 'Assegno unico sopra il minimo', en: 'Child allowance above the minimum', sopraIt: 'sopra: assegno al minimo, non perso', sopraEn: 'above: minimum allowance, not lost' },
  { id: 'nidoNuovi', x: P.nido.nuovi_soglia, it: 'Bonus nido %NIDO%, per i nati dal 2024', en: 'Nursery bonus %NIDO%, children born from 2024' },
  { id: 'nidoPrima', x: P.nido.fascia1_soglia, it: 'Bonus nido %NIDO1%, per i nati prima del 2024', en: 'Nursery bonus %NIDO1%, children born before 2024' },
  { id: 'nuoviNati', x: P.nuovi_nati.soglia, it: 'Bonus nuovi nati %NN%, per i nati dal 2025, da chiedere entro 120 giorni dalla nascita', en: 'Newborn bonus %NN%, children born from 2025, to claim within 120 days of the birth' },
  { id: 'carta', x: P.carta_acquisti.isee_max, it: 'Carta acquisti, con un figlio sotto i 3 anni o una persona con più di 65 anni', en: 'Shopping card, with a child under 3 or someone aged 65 or over' },
  { id: 'adi', x: P.adi.isee_max, it: 'Assegno di inclusione', en: 'Inclusion allowance' },
];

const testo = (s: string, l: L) => s
  .replace('%MAX%', eur2(P.auu.minore_max, l))
  .replace('%NIDO%', eur(P.nido.nuovi_importo, l))
  .replace('%NIDO1%', eur(P.nido.fascia1_importo, l))
  .replace('%NN%', eur(P.nuovi_nati.importo, l));

/** « sotto la soglia » si l'ISEE ne dépasse pas le seuil (même règle « ≤ » que le moteur). */
export const sotto = (isee: number, x: number) => isee <= x;

export default (l: L): MiniSpec => ({
  title: T(l, 'Sotto quali soglie ISEE stai (conta solo il valore ISEE)', 'Which ISEE limits you are under (only the ISEE value counts)'),
  cta: T(l, 'A cosa ho diritto, misura per misura', 'What I am entitled to, measure by measure'),
  // Même ISEE que le calculateur principal de l'accueil (18.000 €).
  exemple: T(l, 'Esempio con ISEE di 18.000 €, come il calcolo in cima alla pagina', 'Example with a €18,000 ISEE, as in the calculator at the top of the page'),
  inputs: [{ id: 'isee', label: T(l, 'Il tuo ISEE', 'Your ISEE'), def: 18000, unit: '€', max: 200000 }],
  run: (v) => {
    const ok = SOGLIE.filter((s) => sotto(v.isee, s.x)).length;
    return {
      head: [T(l, 'Soglie ISEE sotto cui stai', 'ISEE limits you are under'), T(l, `${ok} su ${SOGLIE.length}`, `${ok} of ${SOGLIE.length}`)],
      alert: T(l, 'Qui conta solo il valore ISEE. Età dei figli, anno di nascita e lavoro li controlla il calcolo in cima alla pagina: stare sotto una soglia non basta per avere il bonus.',
        'Only the ISEE value counts here. Children’s ages, year of birth and work are checked by the calculator at the top of the page: being under a limit is not enough to get the bonus.'),
      rows: SOGLIE.map((s) => [
        T(l, `${testo(s.it, l)} (ISEE fino a ${eur2(s.x, l)})`, `${testo(s.en, l)} (ISEE up to ${eur2(s.x, l)})`),
        sotto(v.isee, s.x) ? T(l, 'sotto la soglia', 'under the limit') : T(l, s.sopraIt ?? 'sopra la soglia', s.sopraEn ?? 'over the limit'),
      ]),
    };
  },
});
