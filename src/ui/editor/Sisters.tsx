/** The parts of a pin that go to the sibling sites and back: a puzzle in Daedalus, and an inscription in Stele. */
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { longest, type Details } from '../../engine/pins';
import { DAEDALUS, fitsRoom, newPuzzleLink, PUZZLES, readPuzzleLink, type PuzzleLink, type Size } from '../../sisters/daedalus';
import { JABBERWOCK, SATOR } from '../../sisters/others';
import { LETTERINGS, MATERIALS, readSteleLink, STELE, steleLink, type Inscription } from '../../sisters/stele';

/** Something that takes a moment to work out, such as a link being packed: undefined until it's done. It's worked out again when `of` changes. */
function useMade<T>(make: () => Promise<T>, of: string): T | undefined {
  const [made, setMade] = useState<{ of: string; value: T } | undefined>(undefined);
  useEffect(() => {
    let current = true;
    make().then((value) => current && setMade({ of, value }));
    return () => {
      current = false;
    };
  }, [of]);
  // What was made before is no use, as it opens what was there before.
  return made?.of === of ? made.value : undefined;
}

/** A link that opens a sibling site beside this one. */
function Outside({ href, primary = false, children }: { href: string | undefined; primary?: boolean; children: ReactNode }) {
  return (
    <a className={primary ? 'button primary' : 'button'} href={href} aria-disabled={href === undefined} target="_blank" rel="noopener">
      {children}
    </a>
  );
}

/** Somewhere to paste a link from a sibling site. It empties itself once it's understood one. */
function PasteLink<T>({ site, read, onRead }: { site: string; read(text: string): Promise<T | null>; onRead(found: T): void }) {
  const id = useId();
  const [text, setText] = useState('');
  const [wrong, setWrong] = useState(false);
  const latest = useRef('');
  async function take(value: string) {
    latest.current = value;
    setText(value);
    setWrong(false);
    if (value.trim() === '') return;
    const found = await read(value);
    // It may have been typed over while it was being read.
    if (latest.current !== value) return;
    if (found) setText('');
    else setWrong(true);
    if (found) onRead(found);
  }
  return (
    <div className="field">
      <label htmlFor={id}>Paste a link from {site}</label>
      <input id={id} value={text} autoComplete="off" placeholder="https://" onChange={(event) => void take(event.target.value)} />
      {wrong && <span className="warning">That isn’t a link to anything made in {site}.</span>}
    </div>
  );
}

const isFrom = (link: string, ...sites: string[]) => sites.some((site) => link.startsWith(site));

interface PuzzlePartProps {
  details: Details['puzzle'];
  /** What to call it there, and what to say first. */
  title: string;
  intro: string;
  /** The size of the room it's in, if it's in one made of squares. */
  room: Size | null;
  onWrite(change: Partial<Details['puzzle']>, field: string): void;
  /** A link's been pasted. */
  onLink(link: PuzzleLink): void;
}

/** A puzzle made in Daedalus: starting one, and keeping its links. */
export function PuzzlePart({ details, title, intro, room, onWrite, onLink }: PuzzlePartProps) {
  const id = useId();
  const [said, setSaid] = useState('');
  const { puzzle } = details;
  // A file can say anything's a link to Daedalus.
  const maker = isFrom(details.maker, DAEDALUS) ? details.maker : '';
  const player = isFrom(details.player, DAEDALUS, 'https://is.gd/') ? details.player : '';
  const known = PUZZLES.some((each) => each.id === puzzle);
  const fresh = useMade(() => newPuzzleLink(puzzle, { title, intro, room }), JSON.stringify([puzzle, title, intro, room]));
  async function copy() {
    try {
      await navigator.clipboard.writeText(player);
      setSaid('Copied. It never holds the answer.');
    } catch {
      setSaid('Couldn’t copy it. Open it, and copy its address.');
    }
  }
  return (
    <>
      <div className="field">
        <label htmlFor={`${id}-kind`}>Kind of puzzle</label>
        <select id={`${id}-kind`} value={known ? puzzle : ''} onChange={(event) => onWrite({ puzzle: event.target.value }, 'puzzle')}>
          <option value="">Not chosen</option>
          {PUZZLES.map((each) => (
            <option key={each.id} value={each.id}>
              {each.name}
            </option>
          ))}
        </select>
      </div>
      {known && !maker && (
        <>
          <div className="row">
            <Outside href={fresh} primary={!player}>
              Make it in Daedalus
            </Outside>
          </div>
          <p className="hint">
            It opens with this title and what’s read aloud already in{room && fitsRoom(puzzle, room) && `, ${room.width} by ${room.height} squares like the room`}. When it’s made, bring back its player link, and its own link to
            change it later.
          </p>
        </>
      )}
      {player && (
        <div className="row">
          <button type="button" className="primary" onClick={() => void copy()}>
            Copy the player link
          </button>
          <Outside href={player}>See it as a player</Outside>
          <button type="button" className="link-button" onClick={() => onWrite({ player: '' }, 'forget player')}>
            Forget it
          </button>
        </div>
      )}
      {said && (
        <p className="hint" role="status">
          {said}
        </p>
      )}
      {maker && (
        <>
          <div className="row">
            <Outside href={maker}>Change it in Daedalus</Outside>
            <button type="button" className="link-button" onClick={() => onWrite({ maker: '' }, 'forget maker')}>
              Forget it
            </button>
          </div>
          <p className="hint">That link holds the answer, so keep it to yourself. If you change the puzzle there, paste its new links here.</p>
        </>
      )}
      <PasteLink site="Daedalus" read={readPuzzleLink} onRead={onLink} />
    </>
  );
}

interface InscriptionPartProps {
  details: Details['inscription'];
  /** The material this kind of place usually has. */
  usual: string;
  onWrite(change: Partial<Details['inscription']>, field: string): void;
}

/** Something written on something, which Stele can show. */
export function InscriptionPart({ details, usual, onWrite }: InscriptionPartProps) {
  const id = useId();
  const { words, lettering } = details;
  const material = details.material || usual;
  const carved = isFrom(details.carved, STELE) ? details.carved : '';
  const fresh = useMade(() => steleLink({ words, material, lettering }), JSON.stringify([words, material, lettering]));
  const there = useMade(() => readSteleLink(carved), carved);
  const differs = carved !== '' && there != null && there.words.trim() !== words.trim();
  const onLink = ({ link, ...inscription }: Inscription & { link: string }) => onWrite({ ...inscription, words: inscription.words || words, carved: link }, 'carved');
  return (
    <>
      <div className="field">
        <label htmlFor={`${id}-words`}>What’s written</label>
        <textarea id={`${id}-words`} rows={3} value={words} maxLength={longest('words')} placeholder="Turn back, or pay as we paid" onChange={(event) => onWrite({ words: event.target.value }, 'words')} />
      </div>
      {!carved && (
        <div className="row pair">
          <div className="field">
            <label htmlFor={`${id}-material`}>On</label>
            <select id={`${id}-material`} value={material} onChange={(event) => onWrite({ material: event.target.value }, 'material')}>
              {MATERIALS.map((each) => (
                <option key={each.id} value={each.id}>
                  {each.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor={`${id}-lettering`}>Lettering</label>
            <select id={`${id}-lettering`} value={lettering} onChange={(event) => onWrite({ lettering: event.target.value }, 'lettering')}>
              <option value="">Its usual one</option>
              {LETTERINGS.map((each) => (
                <option key={each.id} value={each.id}>
                  {each.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
      <div className="row">
        <Outside href={carved || fresh} primary>
          Open in Stele
        </Outside>
        {carved && (
          <button type="button" className="link-button" title="Open these words in Stele afresh instead" onClick={() => onWrite({ carved: '' }, 'forget carved')}>
            Forget how it looks
          </button>
        )}
      </div>
      {carved ? (
        <p className={differs ? 'warning' : 'hint'}>
          {differs ? 'What’s written in Stele is different now. Change it there and paste its new link, or forget how it looks and start again from these words.' : 'It opens as you left it in Stele. If you change it there, paste its new link here.'}
        </p>
      ) : (
        <p className="hint">It opens already written. To keep how you’ve made it look there, bring back its link.</p>
      )}
      <PasteLink site="Stele" read={readSteleLink} onRead={onLink} />
      <p className="hint">
        For words in a made-up language, there’s{' '}
        <a href={JABBERWOCK} target="_blank" rel="noopener">
          Jabberwock
        </a>
        , and for anagrams,{' '}
        <a href={SATOR} target="_blank" rel="noopener">
          Sator
        </a>
        .
      </p>
    </>
  );
}
