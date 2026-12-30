import type { Contents } from '../../engine/stock/contents';
import { alsoDoing, BUILT_CACHES, BUILT_CHALLENGES, BUILT_SIGHTS, BUILT_TRAPS, CHALLENGES, CHARACTERS, COINS, FINDS, INSCRIPTIONS, ROOM_SIGHTS, VALUABLES } from './common';

export const ship: Contents = {
  settings: { traps: 30, others: 60 },
  traps: [
    ...BUILT_TRAPS.filter(({ title }) => /Poisoned lock|Darts/.test(title)),
    { title: 'Loose cargo', icon: 'barrel', passage: 'too', noticed: 'There’s a dent in the bulkhead at each side, just as high as a barrel ({Investigation}).', setOff: 'The next big wave.', does: 'Half a ton of barrels comes across the deck: {damage} bludgeoning damage, or half on a {Dexterity save}. It’ll come back again with the wave after.', disarmed: 'Chock the first barrel as it stops ({Athletics}).' },
    { title: 'The boom', icon: 'sail', passage: 'too', noticed: 'Every sailor ducks at that spot, without looking up ({Perception}).', setOff: 'Standing up straight as the ship comes about.', does: 'A spar as thick as a waist swings across: {attack}, {damage} bludgeoning damage, and a {Dexterity save} not to go over the side.', disarmed: 'Do as the sailors do. Or lash it ({Athletics}).' },
    { title: 'Hatch', icon: 'floor-hatch', passage: 'too', noticed: 'The hatch cover’s only resting on one edge ({Perception}).', setOff: 'Treading on it.', does: 'Down a deck, and on to whatever’s stowed there: {damage} damage, or half on a {Dexterity save}.', disarmed: 'Kick it square, and it’s just a floor.' },
    { title: 'Lamp on a hook', icon: 'lantern-flame', rooms: 'store|hold|cabin|cargo|locker', noticed: 'The lamp hangs over a tray of straw, by a hook that’s been bent almost straight ({Investigation}).', setOff: 'Slamming the door.', does: 'The lamp falls, and the straw goes up: {damage} fire damage to anyone in the room, or half on a {Dexterity save}. Fire on a ship’s everybody’s business, and they’ll all come.', disarmed: 'Unhook the lamp, and blow it out.' },
    { title: 'Against boarders', icon: 'ballista', passage: 'too', noticed: 'There’s a peephole in the door at the end of the passage, and the walls on the way there are full of small holes ({Perception}).', setOff: 'Coming at the captain’s door with a weapon out.', does: 'Somebody behind it lets off a bow full of nails: {attack}, {damage} piercing damage, to everyone in the passage in turn.', disarmed: 'Put something in front of the peephole. A hat will do ({Stealth} to get there).' },
  ],
  challenges: [
    ...CHALLENGES.filter(({ title }) => /surface/.test(title)),
    ...BUILT_CHALLENGES.filter(({ title }) => /guard|oil/.test(title)),
    { title: 'Weather', icon: 'big-wave', stands: 'The deck’s the wall, and then it’s the deck again. Everything that isn’t nailed down is going the other way.', ways: [{ how: 'Move when she’s level, and hold on when she isn’t', by: 'Acrobatics' }, { how: 'Rig a line to hold', by: 'Survival', is: 'easy' }, { how: 'Keep dinner down', by: 'Constitution' }] },
    { title: 'Up the mast', icon: 'crow-nest', rooms: 'gangway|watch|deck|sail|rope|benches', stands: 'What’s wanted is at the top. There are ninety feet of rope ladder, wet, and it isn’t the ladder that’s moving.', ways: [{ how: 'Climb, and don’t look down', by: 'Athletics' }, { how: 'Go up in the bosun’s chair, if there’s somebody to haul', by: 'Persuasion', is: 'easy' }, { how: 'Bring it down with one good shot', by: 'Dexterity', is: 'hard' }] },
    { title: 'She’s taking on water', icon: 'sinking-ship', stands: 'Water’s coming in between the planks, in a row of neat little fountains, and the row’s getting longer.', ways: [{ how: 'Stop it with canvas and tallow', by: 'Survival' }, { how: 'Pump, and keep pumping', by: 'Constitution' }, { how: 'Shift the cargo, so that the hole’s out of the water', by: 'Athletics', is: 'hard' }] },
    { title: 'The crew’s had a vote', icon: 'pirate-flag', stands: 'A dozen of the crew are standing across the passage. They’ve got a black spot on a piece of paper, and nobody wants to be the one holding it.', ways: [{ how: 'Take the captain’s part', by: 'Persuasion', is: 'hard' }, { how: 'Take theirs, and mean it' , by: 'Insight' }, { how: 'Promise them dry land by Friday', by: 'Deception' }] },
  ],
  features: [
    ...ROOM_SIGHTS.filter(({ title }) => /hearth|altar|weapon|Beds|Scratches|Barrels|Trophies|Straw|forge/.test(title)),
    ...BUILT_SIGHTS.filter(({ title }) => !/height|painted|Footprints/.test(title)),
    { title: 'Hammocks, swinging', icon: 'night-sleep', rooms: 'crew|quarters|mess|deck|benches', readAloud: 'Forty hammocks swing together with the ship. One’s swinging the other way.', notes: 'It’s got something in it, wrapped in sailcloth, with the last stitch still to be sewn.' },
    { title: 'Log book, last page', icon: 'notebook', rooms: 'captain|chart|navigator|officer|wardroom|great', weight: 2, readAloud: 'The ship’s log lies open. “Day 41. Wind fair. All well. Day 42. Wind fair. All well. Day 43. We have been here before.”', notes: 'There are forty more pages, and they say the same three things over and over ({Investigation}). The handwriting gets better.' },
    { title: 'Something on the hull', icon: 'tentacle-strike', rooms: 'hold|bilge|leaking|cargo|chain|rope', readAloud: 'From outside, below the water line, comes a slow scrape. It goes along the whole length of the ship. Then it comes back.', notes: 'It’s an old whale, with an itch. Or that’s what the crew say, and they’ve all agreed to say it.' },
    { title: 'Salt in a circle', icon: 'powder', rooms: 'cabin|cargo|nobody|locked|passenger|strong', readAloud: 'Somebody’s poured salt round one crate, in an unbroken ring. The rats’ footprints go up to it, and turn back.', notes: 'It’s addressed to the next port. The last three ships to carry it are on the wreckers’ list ({History}).' },
    { title: 'A mermaid, stuffed', icon: 'mermaid', rooms: 'captain|trophy|wardroom|great|mess', readAloud: 'Over the door there’s a mermaid, in a glass case. She’s half a monkey and half a cod, and the join shows.', notes: 'The captain knows. It’s there so that visitors laugh at that, and don’t look at what’s in the next case along.' },
    { title: 'Biscuits, walking', icon: 'maggot', rooms: 'bread|galley|mess|store', readAloud: 'A tray of ship’s biscuit is going slowly across the table, by itself.', notes: 'It’s weevils. The cook’s got two that he races, and he’ll take bets.' },
    { title: 'Music through the wall', icon: 'violin', readAloud: 'Someone’s playing a fiddle, softly, on the other side of the planking. There’s nothing on the other side of it but the sea.' },
    { title: 'The compass', icon: 'compass', rooms: 'chart|captain|navigator|officer|wardroom', readAloud: 'A brass compass swings in its box. The needle isn’t pointing north. It’s pointing at one of the party.', notes: 'It points at whatever the last person to hold it wanted most. That was the captain, and she’s after something that they’re carrying.' },
  ],
  characters: [
    ...CHARACTERS.filter(({ title }) => /cage|Ashgrove|Hallow|child/.test(title)),
    { title: 'Bosun Tarrant', icon: 'pirate-hook', readAloud: 'A woman with an iron hook’s splicing a rope, using the hook to do it. “If you’re going to be sick,” she says, “it’s that side.”', notes: 'She runs the ship, whatever the captain thinks. She knows there’s somebody aboard who didn’t come up the gangway, and she’s asking everyone.' },
    { title: 'A stowaway, with a crown', icon: 'queen-crown', readAloud: 'A barrel says “Ow.” After a while its lid comes up, with a pair of eyes under it, and a crown on top.', notes: 'She’s eleven, and a queen, as of last week. Her uncle’s hired this ship to look for her.' },
    { title: 'Surgeon Leech', icon: 'hand-saw', readAloud: 'A thin man in an apron’s sharpening a saw, and humming. He looks at everybody’s legs, one after another.', notes: 'He’s very good, and he’s very bored. He’s been keeping a list of what the captain says in her sleep.' },
    { title: 'The passenger in number six', icon: 'cloak-dagger', readAloud: 'The door opens an inch. A gloved hand puts a plate out on the floor. The dinner’s been taken off it, and the knife and fork have been bent into a small horse.', notes: 'They’ve not come out since port. They’ve paid for the trip there, and not for the trip back.' },
  ],
  inscriptions: [
    ...INSCRIPTIONS.filter(({ title }) => !/door|mason/.test(title)),
    { title: 'Carved on the wheel', icon: 'ship-wheel', words: 'She knows the way. Leave her be.', notes: 'If nobody’s steering, the ship turns a little to the west, and goes on turning.' },
    { title: 'Under a bunk', icon: 'bed', words: 'Nights without sleep: IIII IIII IIII. It stands by the door until dawn.' },
    { title: 'On the ship’s bell', icon: 'ringing-bell', words: 'Raised from forty fathoms. Do not ring at night.' },
  ],
  caches: [
    ...BUILT_CACHES.filter(({ title }) => /chest|purse/.test(title)),
    { title: 'The captain’s bunk', icon: 'locked-box', rooms: 'captain|great|officer|strong', weight: 3, kept: 'In a locker beneath it, that opens only when the ship leans to the left ({thieves’ tools}, or wait).' },
    { title: 'Behind the planking', icon: 'wood-beam', weight: 2, kept: 'Between the inner skin and the outer one, on a string ({Investigation}). The inspectors never look there twice.' },
    { title: 'Not on the manifest', icon: 'wooden-crate', rooms: 'hold|cargo|smuggler|store|nobody', weight: 3, kept: 'In a crate of oranges, under the first layer. The oranges are real, and rather good.' },
    { title: 'A sea chest', icon: 'locked-chest', rooms: 'crew|quarters|cabin|bosun|surgeon|navigator', weight: 2, kept: 'All that somebody owns, with a lock that wouldn’t stop a child, and a picture of a child inside the lid.' },
  ],
  finds: [...FINDS.filter((find) => !/loaf|boot polish/.test(find)), 'A ship’s biscuit, with a bite out of it and a tooth in the bite', 'A tarred pigtail', 'A sailmaker’s palm', 'A lemon', 'A scrap of flag', 'A sounding lead, on forty fathoms of line', 'A whalebone button', 'A bottle with a letter in it, not yet thrown', 'A pipe, bitten through', 'A chart, with a hole burned in the middle', 'A good-luck penny, nailed to a bit of mast'],
  valuables: [...VALUABLES, ['A gold-mounted telescope', 80, 1000], ['A cask of old brandy', 20, 200], ['A captain’s sword, for show', 60, 900], ['A chart of somewhere that isn’t there', 50, 1200], ['A jade sea serpent', 100, 2400]],
  coins: [...COINS, 'Prize money, in shares', 'Coins with weed on them'],
  doing: alsoDoing({ people: { any: ['Swabbing the deck, round something that won’t come out', 'Looking over the side, at nothing, for too long'], several: ['Hauling on a rope, and singing something rude', 'Drawing lots', 'Getting a boat ready, very quietly'] }, undead: { any: ['On watch, as they were when she went down', 'Hauling on a rope that isn’t there any more'] }, beast: { any: ['Chewing through a mooring rope'] }, monster: { any: ['Coming in by way of the anchor chain'] } }),
};
