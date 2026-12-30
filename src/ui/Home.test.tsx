// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SITE_NAME } from '../kit/site';
import { Home } from './Home';

afterEach(cleanup);

describe('Home', () => {
  it('names the site, and links to the sibling tools and the source', () => {
    render(<Home />);
    expect(screen.getByRole('heading', { level: 1, name: SITE_NAME })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Daedalus' })).toHaveAttribute('href', 'https://daedalus.invigoro.me/');
    expect(screen.getByRole('link', { name: 'Stele' })).toHaveAttribute('href', 'https://stele.invigoro.me/');
    expect(screen.getByRole('link', { name: 'Sator' })).toHaveAttribute('href', 'https://sator.invigoro.me/');
    expect(screen.getByRole('link', { name: 'Jabberwock' })).toHaveAttribute('href', 'https://jabberwock.invigoro.me/');
    expect(screen.getByRole('link', { name: 'Source on GitHub' })).toHaveAttribute('href', 'https://github.com/invigoro/dm-dungeon-builder');
  });
});
