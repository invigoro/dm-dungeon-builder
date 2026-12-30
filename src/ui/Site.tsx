import type { ReactNode } from 'react';
import { SITE_NAME, SOURCE_URL } from '../kit/site';

/** The frame of the site's pages: its name, the page, and links to the sibling tools. */
export function Site({ children }: { children: ReactNode }) {
  return (
    <div className="site">
      <header className="brand">
        <h1>{SITE_NAME}</h1>
      </header>
      <main>{children}</main>
      <About />
    </div>
  );
}

/** The sibling tools, each with what it's for. */
const SIBLINGS = [
  { name: 'Daedalus', url: 'https://daedalus.invigoro.me/', says: 'Make a puzzle for a room, and send it to your players, with' },
  { name: 'Stele', url: 'https://stele.invigoro.me/', says: 'Carve an inscription in stone, or write it in an old letter, with' },
  { name: 'Sator', url: 'https://sator.invigoro.me/', says: 'Scramble a password into an anagram with' },
  { name: 'Jabberwock', url: 'https://jabberwock.invigoro.me/', says: 'Write text in made-up languages with' },
] as const;

function About() {
  return (
    <footer className="about">
      {SIBLINGS.map(({ name, url, says }) => (
        <p key={name}>
          {says}{' '}
          <a href={url} target="_blank" rel="noopener">
            {name}
          </a>
          .
        </p>
      ))}
      <p>
        <a href={SOURCE_URL} target="_blank" rel="noopener">
          Source on GitHub
        </a>
      </p>
      <Credits />
    </footer>
  );
}

const LICENSE = 'https://creativecommons.org/licenses/by/4.0/legalcode';
const link = (url: string) => (
  <a href={url} target="_blank" rel="noopener">
    {url}
  </a>
);

/** What the creatures, magic items and rules are from. Each document asks for its own statement, word for word. */
export function Credits() {
  return (
    <div className="credits">
      <p>
        This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at {link('https://dnd.wizards.com/resources/systems-reference-document')}. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at {link(LICENSE)}.
      </p>
      <p>
        This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at {link('https://www.dndbeyond.com/srd')}. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at {link(LICENSE)}.
      </p>
    </div>
  );
}
