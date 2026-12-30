/** The game master's lists of creatures, on the page and kept in this browser. */
import { readRoster, type Roster } from '../engine/stock/rosters';
import { rosterShelf } from '../kit/library';
import { listStore } from './lists';

export const rosters = listStore<Roster>(rosterShelf, readRoster, 'Unnamed list');
