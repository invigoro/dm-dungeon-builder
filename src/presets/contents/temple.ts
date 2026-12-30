import type { Contents } from '../../engine/stock/contents';
import { alsoDoing, BUILT_CACHES, BUILT_CHALLENGES, BUILT_SIGHTS, BUILT_TRAPS, CHALLENGES, CHARACTERS, COINS, FINDS, INSCRIPTIONS, ROOM_SIGHTS, VALUABLES } from './common';

export const temple: Contents = {
  settings: { traps: 40, others: 60 },
  traps: [
    ...BUILT_TRAPS.filter(({ title }) => !/rug|crossbow/.test(title)),
    { title: 'Kneel, or be struck', icon: 'wire-coil', rooms: 'altar|chapel|sanctum|shrine|nave', noticed: 'The step’s been worn hollow by knees, and a groove runs along the wall at the height of a standing person’s neck ({Religion}).', setOff: 'Walking up to the altar on two feet.', does: 'A wire snaps across: {attack}, {damage} slashing damage to whoever’s still upright.', disarmed: 'Kneel, and go forward like that. Or cut the wire where it’s coiled, behind the lamp ({thieves’ tools}).' },
    { title: 'Water that isn’t holy', icon: 'acid', noticed: 'There’s no dust on the water in the basin, and the marble under it is pitted ({Medicine}).', setOff: 'Dipping a hand in, as anyone devout would.', does: 'It burns: {a little damage} acid damage, and that hand’s no use for an hour without a {Constitution save}.', disarmed: 'Tip the basin over from a distance. What should be in it is kept in the vestry.' },
    { title: 'Under the great bell', icon: 'ringing-bell', noticed: 'Candle wax has been dripped on the floor in a wide ring. There are candles outside it, and none inside ({Perception}).', setOff: 'Stepping into the ring.', does: 'A bell as big as a cart drops over whoever’s there (a {Dexterity save} to leap clear), and then somebody strikes it. The din does {damage} damage, and nobody under it can hear for an hour.', disarmed: 'Tie off the chain that comes down beside the door ({Athletics}).' },
    { title: 'The poor box', icon: 'locked-box', noticed: 'The slot’s wide enough for a hand, and has brown stains round it ({Investigation}).', setOff: 'Putting a hand in to take, rather than a coin in to give.', does: 'Teeth close on the wrist: {damage} piercing damage, and it holds on until it’s opened ({thieves’ tools}) or broken ({Athletics}).', disarmed: 'Drop in a coin. It lets go for as long as it takes to count to ten.' },
  ],
  challenges: [
    ...CHALLENGES,
    ...BUILT_CHALLENGES.filter(({ title }) => !/oil/.test(title)),
    { title: 'A congregation', icon: 'prayer', rooms: 'nave|hall|choir|chapel|altar', stands: 'Forty people kneel with their backs to the door, chanting. There’s one place left empty.', ways: [{ how: 'Take the place, and move your lips', by: 'Performance' }, { how: 'Go along the side wall, only while they’re singing', by: 'Stealth' }, { how: 'Interrupt, with something they’d want to hear', by: 'Religion', is: 'hard' }] },
    { title: 'The question at the door', icon: 'open-book', stands: 'A novice sits on a stool in the doorway, with a book open on their knees. “What did you bring, and what will you leave?”', ways: [{ how: 'Answer from the scriptures', by: 'Religion' }, { how: 'Answer honestly', by: 'Insight', is: 'easy' }, { how: 'Say that somebody left something here for you', by: 'Deception' }] },
    { title: 'A trench of coals', icon: 'burning-embers', stands: 'The way on is a trench of glowing coals, fifteen feet long. Everyone’s sandals are lined up at this end, and there are more pairs than there should be.', ways: [{ how: 'Walk it, not too fast and not too slowly', by: 'Wisdom' }, { how: 'Go along the rim', by: 'Acrobatics' }, { how: 'Find the rakes behind the screen, and make a path', by: 'Investigation', is: 'easy' }] },
    { title: 'Doors with a pair of scales', icon: 'scales', stands: 'Two bronze doors, with a pair of scales between them. There’s a feather in one pan. The other’s waiting.', ways: [{ how: 'Put in something that you’ll miss' }, { how: 'Work out that it weighs whatever’s being kept secret, and tell it', by: 'Insight' }, { how: 'Hold up the pan with a thread', by: 'Sleight of Hand' }, { how: 'Force the doors', by: 'Athletics', is: 'hard' }] },
  ],
  features: [
    ...ROOM_SIGHTS,
    ...BUILT_SIGHTS.filter(({ title }) => !/table laid|height marks|floorboard|game half/.test(title)),
    { title: 'Lamps for the missing', icon: 'candle-holder', rooms: 'lamp|chapel|shrine|candle|nave', readAloud: 'Hundreds of small lamps burn on a stand, each with a slip of paper tied to it, and a name on the paper. One’s just gone out.', notes: 'Each burns for as long as whoever it’s for does. One has the name of somebody the party’s looking for. It’s low, but alight.' },
    { title: 'Figures without faces', icon: 'stone-bust', rooms: 'hall|nave|sanctum|column|statue', readAloud: 'Nine tall figures stand between the columns. Each one’s face has been chiselled away, with great care, and the chips have been swept up.', notes: 'There’s a tenth plinth, empty. The chips are in a bag behind it, and somebody patient could fit them together ({Investigation}).' },
    { title: 'The unfinished floor', icon: 'mesh-ball', readAloud: 'The floor’s a picture in coloured stone: a harvest, a flood, a crown, people on a road. One corner’s still bare cement, with a tray of loose tiles beside it.', notes: 'The tiles that are left would make the party, to the last buckle ({Perception}).' },
    { title: 'A choir of nobody', icon: 'music-spell', rooms: 'choir|nave|hall|bell', readAloud: 'Somebody’s singing, all four parts of it at once. There’s nobody in the stalls.', notes: 'It’s the way the stone was cut: the last service here is still going round and round ({History}). It stops halfway through a word.' },
    { title: 'Rain, going up', icon: 'water-splash', ground: 'water', readAloud: 'The pool’s full to its brim. Drops fall from it, up, and vanish against the roof.', notes: 'In here it’s only water. A cupful carried out through the front door closes small cuts until sunset.' },
    { title: 'Shoes along the wall', icon: 'sandal', readAloud: 'Shoes stand in pairs along the wall. Some are new, and some have moss in them.' },
    { title: 'The wrong incense', icon: 'smoking-orb', rooms: 'incense|robing|vestry|sanctum|altar', readAloud: 'Smoke hangs at chest height, quite still. It’s sweet, with something under the sweetness, like a butcher’s on a warm day.', notes: 'It’s there to hide another smell. The flagstones in the corner have been lifted, and put back in a hurry.' },
    { title: 'Notes for a sermon', icon: 'scroll-quill', rooms: 'vestry|scriptorium|library|quarters|school', readAloud: 'A sheet of paper, held down by an apple core. Nearly everything on it has been struck out.', notes: 'What’s left says that there’s been no answer since the spring, and that nobody’s to be told.' },
  ],
  characters: [
    ...CHARACTERS.filter(({ title }) => !/cage|Tallow/.test(title)),
    { title: 'Brother Aumery, who’s lost his faith', icon: 'monk-face', readAloud: 'A round man in a habit is on his hands and knees, looking under a bench. “It was here this morning,” he says, to nobody.', notes: 'It isn’t a figure of speech. It was in a small box, and a thief has it. For its return, he’d show anyone the way into the vault.' },
    { title: 'The saint’s understudy', icon: 'angel-outfit', readAloud: 'A young woman in cloth of gold sits on the altar steps, eating a pie. She tries to hide the pie.', notes: 'She’s the saint at festivals. The real one hasn’t been seen in years, and she’s overheard why. She’d like to go home.' },
    { title: 'Verger Thole', icon: 'skeleton-key', readAloud: 'A tall man raps his staff twice on the floor. “Service is over. Or hasn’t begun. One of those.”', notes: 'He’s served four high priests, and buried three. He has every key but one, and knows whose neck that one’s round.' },
  ],
  inscriptions: [
    ...INSCRIPTIONS,
    { title: 'Round the font', icon: 'water-drop', words: 'Enter clean. Leave lighter.', notes: 'The second half was added later, by whoever empties the poor box.' },
    { title: 'On the altar step', icon: 'stone-block', words: 'He listens. It is not given to us to say to whom.' },
    { title: 'Behind the altar', icon: 'sword-altar', words: 'I have seen what is under it. I will not preach again.', notes: 'It’s been scratched with a ring. The altar turns on a pivot ({Investigation}).' },
  ],
  caches: [
    ...BUILT_CACHES,
    { title: 'In the altar', icon: 'sword-altar', rooms: 'altar|chapel|sanctum|shrine', weight: 2, kept: 'In a hollow in the stone, where a relic ought to be ({Religion} to know that one’s missing).' },
    { title: 'The collection, not yet counted', icon: 'coins-pile', kept: 'On a plate, under a napkin. There’s a tally beside it, and it’s wrong.' },
    { title: 'In the hem of a robe', icon: 'robe', rooms: 'vestry|robing|quarters', kept: 'Sewn into the lining of the oldest one ({Investigation}). Somebody’s been getting ready to leave.' },
    { title: 'Offerings nobody’s taken in', icon: 'bowl-of-rice', kept: 'Heaped at the foot of a small, ugly statue that all the others have their backs to.' },
  ],
  finds: [...FINDS, 'A prayer bead, worn flat', 'A hymn book, with other words pencilled in', 'The stub of a festival candle', 'A vial of plain water, with a very fine label', 'A pilgrim’s badge', 'A folded paper with somebody’s sins on it', 'A bell with no clapper', 'A novice’s laundry list', 'A tin halo', 'A sprig of something, tied with white thread'],
  valuables: [...VALUABLES, ['A silver censer', 25, 300], ['A gilded reliquary, empty', 60, 900], ['An altar cloth sewn with pearls', 100, 1800], ['A saint’s finger, in rock crystal', 150, 2500]],
  coins: [...COINS, 'The week’s collection', 'Coins from the bottom of a font'],
  doing: alsoDoing({ people: { any: ['Scraping the gold leaf off a statue', 'Praying, and in no mood to be interrupted'], several: ['Holding a service. They’ve reached the quiet part', 'Praying, each to something different'] }, undead: { any: ['Waiting for a blessing that was never finished'] }, fiend: { any: ['Sitting where the priest should be, and hearing confessions'] } }),
};
