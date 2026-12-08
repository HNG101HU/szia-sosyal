import fs from 'node:fs';
import { allVocab, units } from '../src/content/index';
import { PHRASEBOOK, PHRASEBOOK_CATEGORIES, buildPhraseSourceIndex, resolvePhraseRef } from '../src/content/phrasebook';
import { sounds } from '../src/content/sounds';
import { turulIconSvg, turulSvg } from '../src/components/brand/turulPaths';

const unitCefr = new Map(units.map((u) => [u.id, u.cefr]));
const vocab = allVocab.filter((v) => !v.needs_review).map((v) => ({
  id: v.id, hu: v.hu, tr: v.tr, okunus: v.pronunciation_tr, ornek_hu: v.example_hu, ornek_tr: v.example_tr,
  ortak: v.is_cognate, ortak_not: v.cognate_note_tr, donem: v.cognate_era, seviye: unitCefr.get(v.unitId),
}));
const idx = buildPhraseSourceIndex(units);
const cat = new Map(PHRASEBOOK_CATEGORIES.map((c) => [c.id, c.title_tr]));
const cumleler = PHRASEBOOK.map((p: any) => {
  const r: any = resolvePhraseRef(p.ref ?? p, idx);
  return r ? { hu: r.hu ?? p.hu, tr: r.tr, okunus: r.pronunciation_tr, kategori: cat.get(p.category) } : null;
}).filter(Boolean);
const vb = new Map(allVocab.map((v) => [v.id, v]));
const harfler = (sounds.alphabet as any[]).map((a) => ({ ...a, ornek: a.example ? { hu: vb.get(a.example)?.hu, tr: vb.get(a.example)?.tr } : null }));
const tuzaklar = (sounds.traps as any[]).map((t) => ({ ...t, ornekler: t.examples.map((e: string) => ({ hu: vb.get(e)?.hu, tr: vb.get(e)?.tr, okunus: vb.get(e)?.pronunciation_tr })) }));
const out = process.argv[2];
fs.writeFileSync(`${out}/data/icerik.json`, JSON.stringify({ kaynak: 'HNG101HU/szia release/1.3', kelimeler: vocab, cumleler, harfler, tuzaklar }, null, 1));
fs.writeFileSync(`${out}/marka/turul-ikon.svg`, turulIconSvg({ variant: 'A' }));
fs.writeFileSync(`${out}/marka/turul-siluet.svg`, turulIconSvg({ variant: 'A', background: null, symbolColor: '#F3EFE8' }));
fs.writeFileSync(`${out}/marka/turul.svg`, turulSvg({}));
console.log(vocab.length, vocab.filter((v) => v.ortak).length, cumleler.length, harfler.length, tuzaklar.length);
