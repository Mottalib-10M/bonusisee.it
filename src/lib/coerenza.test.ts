/**
 * Testeurs naïfs du 2026-11-14 : pour ISEE 20.000 € et 2 figli, l'assegno unico valait 446,10 € (page 2027)
 * et 382,30 € (page pagamento), parce que les outils comptaient d'office la maggiorazione « genitori entrambi
 * lavoratori » et pas les mini-calculs ni les textes. Même cas, même montant de base, sur toutes les pages.
 */
import { describe, expect, it } from 'vitest';
import { getTool } from './tool-specs';
import { getSpec } from './mini-specs';

const defaults = (inputs: Array<{ id: string; def: number }>) => Object.fromEntries(inputs.map((i) => [i.id, i.def]));
const val = (rows: Array<[string, string] | [string, string, boolean]>, label: string) => rows.find((r) => r[0].startsWith(label))?.[1];

describe('assegno unico : même cas, même montant', () => {
  it('page 2027 (rinnovo) = pagamento (quota) pour ISEE 20.000 € et 2 figli', () => {
    const t = getTool('rinnovo', 'it');
    const r = t.run({ ...defaults(t.inputs), isee: 20000, minori: 2 }, {});
    const q = getSpec('quota', 'it');
    const m = q.run({ ...defaults(q.inputs), isee: 20000, minori: 2 });
    expect(val(r.rows, 'Al mese con l’ISEE')).toBe(val(m.rows, 'Assegno del nucleo'));
  });
  it('senza ISEE : « fino a X in più » = écart du tableau (ISEE basso − senza ISEE)', () => {
    const t = getTool('auu', 'it', { senza: true, confronto: true });
    const r = t.run({ ...defaults(t.inputs), minori: 2 }, {});
    expect(r.alert).toContain('291');
  });
  it('la maggiorazione n’est comptée que si on répond « Sì », et elle est affichée à part sinon', () => {
    const t = getTool('rinnovo', 'it');
    const v = { ...defaults(t.inputs), isee: 20000, minori: 2 };
    const no = t.run(v, {}), si = t.run({ ...v, lavorano: 1 }, {});
    expect(val(no.rows, 'In più se lavorano')).toBeDefined();
    expect(val(si.rows, 'In più se lavorano')).toBeUndefined();
  });
});

/**
 * Testeurs naïfs du 2026-11-14, tour 2 : sur l'accueil, pour le même ISEE de 18.000 €, le calculateur disait
 * « Bonus nuovi nati: no » (l'enfant a 1 an) et l'outil des seuils « Bonus nuovi nati e bonus nido 3.600 €: sì » ;
 * « Assegno unico, importo pieno: no » face à 4.827 € d'assegno unico. L'outil des seuils ne répond plus par oui/non,
 * dit qu'il ne regarde que l'ISEE, et quand les autres conditions sont remplies il donne la même réponse que le calculateur.
 */
describe('accueil : calculateur et outil des seuils ne se contredisent pas', () => {
  const d = getTool('diritto', 'it');
  const s = getSpec('soglie', 'it');
  const soglia = (isee: number, prefisso: string) => val(s.run({ isee }).rows, prefisso);
  const ISEE = [0, 5000, 8230.81, 9000, 10140, 12000, 17468.51, 18000, 25000.99, 30000, 40000, 40001, 46582.71, 60000];

  it('les valeurs de l’exemple sont les mêmes (18.000 €)', () => {
    expect(defaults(s.inputs).isee).toBe(defaults(d.inputs).isee);
  });
  it('l’outil des seuils ne répond jamais « sì » ou « no », et dit qu’il ne regarde que l’ISEE', () => {
    for (const isee of ISEE) {
      const r = s.run({ isee });
      for (const [, x] of r.rows) expect(x).not.toMatch(/^(sì|no)$/i);
      expect(r.alert).toMatch(/solo il valore ISEE/);
    }
  });
  it('assegno unico : jamais présenté comme perdu', () => {
    for (const isee of ISEE) for (const p of ['Assegno unico al massimo', 'Assegno unico sopra il minimo']) expect(soglia(isee, p)).toMatch(/sotto la soglia|non perso/);
  });
  it('enfant né en 2026 : nuovi nati, nido 3.600 € et carta acquisti donnent la même réponse que le calculateur', () => {
    for (const isee of ISEE) {
      const r = d.run({ ...defaults(d.inputs), isee, piccolo: 0, nido: 500 }, {});
      const nn = val(r.rows, 'Bonus nuovi nati')!;
      expect(nn.startsWith('no')).toBe(soglia(isee, 'Bonus nuovi nati') !== 'sotto la soglia');
      const nido = val(r.rows, 'Bonus asilo nido')!;
      expect(nido.includes('3.600')).toBe(soglia(isee, 'Bonus nido 3.600') === 'sotto la soglia');
      const ca = val(r.rows, 'Carta acquisti')!;
      expect(ca.startsWith('no')).toBe(soglia(isee, 'Carta acquisti') !== 'sotto la soglia');
    }
  });
  it('chaque « no » du calculateur dit pourquoi', () => {
    for (const isee of ISEE) for (const piccolo of [0, 1, 2, 3, 4]) for (const hai of [0, 1]) {
      const r = d.run({ ...defaults(d.inputs), isee, piccolo, hai }, {});
      for (const [, x] of r.rows) if (/^no\b/i.test(x)) expect(x).toMatch(/^no: .{8,}/);
    }
  });
  it('exemple de l’accueil : le « no » du bonus nuovi nati donne la raison (nato prima del 2026)', () => {
    const r = d.run(defaults(d.inputs), {});
    expect(val(r.rows, 'Bonus nuovi nati')).toMatch(/^no: .*non è nato nel 2026/);
    expect(soglia(18000, 'Bonus nuovi nati')).toBe('sotto la soglia');
  });
});
