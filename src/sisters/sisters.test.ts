import { describe, expect, it } from 'vitest';
import { pack, unpack } from '../kit/packing';
import { PRESETS } from '../presets';
import { DAEDALUS, fitsRoom, newPuzzleLink, PUZZLES, readPuzzleLink } from './daedalus';
import { cutTo, linkIn } from './links';
import { LETTERINGS, MATERIALS, readSteleLink, STELE, steleLink } from './stele';

/** Made on the sites themselves on 2026-12-29: a word guess's maker's address, the player link it gave, and an inscription. */
const REAL = {
  maker:
    'https://daedalus.invigoro.me/#m=PVBLasMwEL2KeOtpsCltQCfoonQVQreTaLCEbcloxjYhGHqNXq8nKS6hy_fl8e5Y4FtCn3KAx1pqeOpmUQUhsDH8_eHYJd2hJRsEHqcoLkroxHVsAkLKVgs83oUXUbfGpJNUx-puZXYTqx5A0Pl63fv3Arafr291yQ7YCJx1lQqPWGq-CI8gDGImdXdzvoFwqcK9wludhWA1icK_Ekaufcod_H-CEFM2hW8IZTZ4fBSLKXcu8jRJVnKcg8sPcixV3JqG4W-jSIBvN0LaX3mu7WeznOLx7UXOx6nB9gs',
  player:
    'https://daedalus.invigoro.me/#p=PZJbb6pAFIX_ClnPY-OlCvLm9VRUKl441caQEUYYGS4yIGLjf2_oac7jvuTLWnvtL9ygtwhCHnvQUSaZ1_ALJiUIPJpT6F-_G_VI1mXOc8GgYxswJWCezxSf5gwEPM6zBDoWjN6YVMqAy5RlCpVKlRRKSqV8AYEsXLfm68CTQAY0ZdA_tSNBnnEmofcIJBU5dNxH7vw02p-HPTbsPPYBCGgsS5ZBx7K_WEdaOBr8eazYe3OWhsbh3QdBRLPwR2cqqFvzPtHzdnnPPLvNV28avo0LEEzndv8chB-H4s6ucy0EwUyYebu_sLPGLgh2PQ6Cuba5asulfX1o7XHnfALBaXJX2dqOeyMj2-bxHQQXdRb1lhUf7CfbabcT1SYPq2yUvo4nanaTTbcFgupgcLH4sM0udVcqP-BI4CZFnP9InC3skoaV1RXWePrerxlm6fhvs1bbqbbL_ma_A8F2ERlG1olWTkEXYfMMgr-7aMfYhnbCNh9UJwsEjnDS_ckRg2axa68uKxAEw9OEqi3Vv-ydyaq4gkDc-VV2My1kqeFZRm3k_mYPw_naNbn9qHgS4fgkCPg_iUcCyahgXn1bfoOOlsidyVUt71q6_LjcrP8vg0ha602pXq1GJ6nMkWDphjX3r_2mTOxhg8_MaG45ZZ1_UtRBm0ke8NhXApqmLJZEobGnxL_NKMmYUnIhXvB8fgM',
  carved:
    'https://stele.invigoro.me/#s=RVBNb-MgEP0r1jujyjau03Lf4552b1UPE5jYU2OIgCTdjfLfK5xGPaHH-9RccYbpFFZ2clphMCUKUhgKZ0pCoWx__A9VU-boYGApndlBIc90ZBgktoXC5Ktt76NdMszbFVLFK0mAQoqefxB5mUJN4lA4QWGRUMWFPwvU_TH4O3OT5MypKbRwbi4zlUZKI7mJF3aqoeCaNaZae4jbVCvhP_uKfbzAHMhnvr3fE385KexgSjqxQtx_sC1_LNVdnUJJFPKREteczafgaKWJYdon_QC_5RPmCjvLMVfiWWGfmJYHsInsHQwKXuzM4RvkQhI2Rt8UDuS24L4SKS5cT_ZeLdNcYMLJe4XM7HKtW6lwEvIw_dB27a4fx1Fhpno03Q9a74bdMP4M1l2rX17aZz0-mrQeuv613bX97fYF',
};

const packedIn = (link: string) => unpack(link.slice(link.indexOf('=') + 1));

describe('links in what’s pasted', () => {
  it('are found alone, among words, or as Discord takes them', () => {
    const link = `${DAEDALUS}#p=abc-_1`;
    for (const text of [link, `  ${link}\n`, `[The gate](${link})`, `Try this: <${link}>`, `https://example.com/ ${link}`]) expect(linkIn(text, DAEDALUS)).toBe(link);
    for (const text of ['', 'daedalus', 'https://daedalus.invigoro.me.example.com/#p=abc', `javascript:alert("${DAEDALUS}`.replace('https', 'http'), 'http://daedalus.invigoro.me/#p=abc']) expect(linkIn(text, DAEDALUS)).toBeNull();
  });

  it('cut words to fit, between them where they can', () => {
    expect(cutTo('  a short one ', 40)).toBe('a short one');
    expect(cutTo('one two three four', 12)).toBe('one two…');
    expect(cutTo('a verylongwordindeed', 12)).toBe('a verylongw…');
    expect(cutTo('x'.repeat(50), 10)).toHaveLength(10);
  });
});

describe('Daedalus', () => {
  // What a link holds is Daedalus's to say. This is what its readers take (src/kit/route.ts, and each kind's design.ts).
  it('opens a new puzzle with its words in, and at a room’s size where it’s a floor', async () => {
    const link = await newPuzzleLink('maze', { title: ' The hedge ', intro: 'Leaves whisper.', room: { width: 8, height: 6 } });
    expect(link.startsWith('https://daedalus.invigoro.me/#m=')).toBe(true);
    expect(await packedIn(link)).toEqual({ v: 1, kind: 'maze', data: { v: 1, words: { title: 'The hedge', intro: 'Leaves whisper.' }, width: 8, height: 6 } });
    for (const [kind, room] of [['maze', { width: 3, height: 9 }], ['cipher', { width: 8, height: 6 }], ['trapped-floor', null]] as const) {
      expect(await packedIn(await newPuzzleLink(kind, { title: '', intro: '', room }))).toEqual({ v: 1, kind, data: { v: 1, words: { title: '', intro: '' } } });
    }
    expect(fitsRoom('trapped-floor', { width: 3, height: 20 })).toBe(true);
    expect(fitsRoom('trapped-floor', { width: 3, height: 21 })).toBe(false);
  });

  it('is never sent more words than it takes, as it would drop them all', async () => {
    const { data } = (await packedIn(await newPuzzleLink('discs', { title: 't'.repeat(300), intro: 'word '.repeat(400) }))) as { data: { words: { title: string; intro: string } } };
    expect(data.words.title.length).toBeLessThanOrEqual(100);
    expect(data.words.intro.length).toBeLessThanOrEqual(600);
  });

  it('is read back from either of its links, and from a short one', async () => {
    for (const { id } of PUZZLES) {
      const maker = await newPuzzleLink(id, { title: 'The gate', intro: '' });
      expect(await readPuzzleLink(maker)).toEqual({ side: 'maker', link: maker, kind: id, title: 'The gate' });
    }
    const player = `${DAEDALUS}#p=${await pack({ v: 1, kind: 'word-guess', data: { words: { title: 'Password' } } })}`;
    expect(await readPuzzleLink(`[Password](${player})`)).toEqual({ side: 'player', link: player, kind: 'word-guess', title: 'Password' });
    expect(await readPuzzleLink('https://is.gd/a1B2c3')).toEqual({ side: 'player', link: 'https://is.gd/a1B2c3', kind: '', title: '' });
  });

  it('is read from links the site itself has made', async () => {
    expect(await readPuzzleLink(REAL.maker)).toMatchObject({ side: 'maker', kind: 'word-guess', title: 'The hedge gate' });
    expect(await readPuzzleLink(REAL.player)).toMatchObject({ side: 'player', kind: 'word-guess', title: 'The hedge gate' });
  });

  it('gives nothing for anything else', async () => {
    const wrong = [
      'the password',
      DAEDALUS,
      `${DAEDALUS}#maze`,
      `${DAEDALUS}#m=nonsense`,
      `${DAEDALUS}#p=${await pack({ v: 2, kind: 'maze', data: {} })}`,
      `${DAEDALUS}#p=${await pack({ v: 1, kind: '<b>', data: {} })}`,
      `${DAEDALUS}#p=${await pack([1])}`,
      'https://is.gd/create.php?url=x',
      await steleLink({ words: 'Hail', material: 'marble', lettering: '' }),
    ];
    for (const text of wrong) expect(await readPuzzleLink(text)).toBeNull();
  });
});

describe('Stele', () => {
  // As Stele's own reader takes them (src/share.ts).
  it('opens an inscription as it’s described', async () => {
    const holds = async (...inscription: Parameters<typeof steleLink>) => packedIn(await steleLink(...inscription));
    const block = { id: 'main', kind: 'text', role: 'main' };
    expect(await holds({ words: ' Speak, friend ', material: 'granite', lettering: '' })).toEqual({ v: 1, medium: 'granite', textEdited: true, blocks: [{ ...block, text: 'Speak, friend' }] });
    expect(await holds({ words: 'Hail', material: 'wood', lettering: 'futhorc' })).toMatchObject({ blocks: [{ script: 'futhorc', font: 'noto-sans-runic' }] });
    expect(await holds({ words: 'Hail', material: 'clay', lettering: '' })).toMatchObject({ blocks: [{ script: 'cuneiform', font: 'noto-sans-cuneiform' }] });
    expect(await holds({ words: 'Hail', material: 'clay', lettering: 'cinzel' })).toMatchObject({ blocks: [{ font: 'cinzel' }] });
    expect(await holds({ words: 'Dear all', material: 'paper', lettering: 'zeyada' })).toEqual({ v: 1, medium: 'paper', textEdited: true, blocks: [{ ...block, text: 'Dear all', font: 'zeyada', flow: true }] });
    expect(await holds({ words: ' ', material: 'bark', lettering: '' })).toEqual({ v: 1, medium: 'bark' });
    expect(await holds({ words: 'Hail', material: 'cheese', lettering: 'crayon' })).toMatchObject({ medium: 'marble' });
  });

  it('is read back', async () => {
    for (const { id: material } of MATERIALS) {
      for (const { id: lettering } of LETTERINGS) {
        const link = await steleLink({ words: 'Speak, friend', material, lettering });
        expect(await readSteleLink(`<${link}>`)).toEqual({ link, words: 'Speak, friend', material, lettering });
      }
    }
    const two = `${STELE}#s=${await pack({ v: 1, medium: 'paper', blocks: [{ kind: 'picture' }, { kind: 'text', text: 'Dear all' }, null, { kind: 'text', role: 'signature', text: 'Wren', font: 'pinyon-script' }] })}`;
    expect(await readSteleLink(two)).toMatchObject({ words: 'Dear all\n\nWren', lettering: '' });
    for (const text of ['', STELE, `${STELE}#s=x`, `${STELE}#s=${await pack({ medium: 'cheese' })}`, await newPuzzleLink('maze', { title: '', intro: '' })]) expect(await readSteleLink(text)).toBeNull();
  });

  it('is read from a link the site itself has made', async () => {
    expect(await readSteleLink(REAL.carved)).toEqual({ link: REAL.carved, words: 'The river takes what it is owed, and more', material: 'granite', lettering: 'cinzel' });
  });

  it('has the material each kind of place uses', () => {
    for (const { material } of PRESETS) expect(MATERIALS.map(({ id }) => id)).toContain(material);
  });
});
