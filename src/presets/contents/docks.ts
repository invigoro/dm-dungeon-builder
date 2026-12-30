import type { Contents } from '../../engine/stock/contents';
import { alsoDoing, BUILT_CACHES, BUILT_CHALLENGES, BUILT_SIGHTS, BUILT_TRAPS, CHALLENGES, CHARACTERS, COINS, FINDS, INSCRIPTIONS, ROOM_SIGHTS, VALUABLES } from './common';

export const docks: Contents = {
  settings: { traps: 25, others: 65 },
  traps: [
    ...BUILT_TRAPS.filter(({ title }) => /rug|Poisoned lock|Alarm|Darts/.test(title)),
    { title: 'Load overhead', icon: 'cargo-crane', passage: 'only', noticed: 'A net full of barrels hangs from the crane, and the rope’s made off with a slip knot ({Perception}).', setOff: 'Stopping in its shadow. Somebody’s watching for it.', does: 'The lot comes down: {damage} bludgeoning damage, or half on a {Dexterity save}. What was in the barrels is now all over the quay.', disarmed: 'Belay the rope properly ({Athletics}), or shout up that you’ve seen it.' },
    { title: 'Rotten planking', icon: 'wood-beam', passage: 'only', noticed: 'The planks are green in the middle, and the gulls won’t stand on them ({Survival}).', setOff: 'Walking down the middle of the pier.', does: 'Through it, and into the water among the piles: {a little damage} damage, then a {Dexterity save} to catch hold of something before the next wave does more.', disarmed: 'Keep to the edges, over the beams.' },
    { title: 'Coil of rope', icon: 'rope-coil', passage: 'too', noticed: 'The rope on the ground runs over the edge, and it’s twitching ({Perception}).', setOff: 'Stepping inside a loop of it.', does: 'Whatever’s on the other end goes. Whoever’s in the loop goes with it (a {Dexterity save} to hop clear), and is in the water before they’ve finished shouting.', disarmed: 'Take a turn of it round a post.' },
    { title: 'A drink on the house', icon: 'beer-stein', rooms: 'tavern|boarding|den|inn', noticed: 'The landlord’s wiped that one cup twice, and he’s looking at the trapdoor ({Insight}).', setOff: 'Drinking it.', does: 'A {Constitution save}, or sleep. Whoever sleeps wakes on a ship, some miles out, with a shilling in their hand and a contract with their mark on it.', disarmed: 'Swap the cups ({Sleight of Hand}).' },
    { title: 'Smugglers’ doorbell', icon: 'fishing-net', noticed: 'The net hung across the doorway has bells in it, tied up with thread ({Perception}).', setOff: 'Pushing through it.', does: 'The bells ring, and everyone here puts out their lights at once. They know the room, and the party doesn’t.', disarmed: 'Lift the net off its left-hand hook, as they do ({Investigation}).' },
  ],
  challenges: [
    ...CHALLENGES.filter(({ title }) => !/bridge|drop|fire/.test(title)),
    ...BUILT_CHALLENGES.filter(({ title }) => /guard|oil/.test(title)),
    { title: 'An officer of the customs', icon: 'scroll-quill', stands: 'An officer with a very small pencil wants to see inside every bag, and to know why there’s so much rope.', ways: [{ how: 'Have the right papers, or something like them', by: 'Deception' }, { how: 'Be extremely boring', by: 'Performance' }, { how: 'Let a coin fall, and not notice' , by: 'Persuasion', is: 'easy' }] },
    { title: 'The gap at low tide', icon: 'jump-across', stands: 'The ship’s swung out from the pier, and hangs there. There’s twelve feet of black water in between, and it’s coming back.', ways: [{ how: 'Jump, when it’s nearest', by: 'Athletics' }, { how: 'Go up the mooring rope', by: 'Acrobatics' }, { how: 'Haul her in, four to a rope', by: 'Athletics', is: 'easy' }] },
    { title: 'Dockers on strike', icon: 'crossed-axes', stands: 'Thirty dockers sit on their barrows across the road, with their arms folded. Nothing gets by until they’ve been paid for last month.', ways: [{ how: 'Take their side, and say so loudly', by: 'Persuasion' }, { how: 'Know somebody’s cousin', by: 'History' }, { how: 'Carry something heavy, and be taken for one of them', by: 'Strength', is: 'easy' }] },
    { title: 'Fog', icon: 'fog', stands: 'It’s come in off the sea in the time it takes to say so. There’s an edge to the quay somewhere, and it hasn’t got a rail.', ways: [{ how: 'Follow the sound of the bell buoy', by: 'Perception' }, { how: 'Feel for the crane rails, and stay between them', by: 'Investigation' }, { how: 'Wait, and listen to what else is waiting', by: 'Wisdom', is: 'easy' }] },
  ],
  features: [
    ...ROOM_SIGHTS.filter(({ title }) => /Barrels|altar|forge|Beds|Scratches|weapon|books/.test(title)),
    ...BUILT_SIGHTS.filter(({ title }) => !/Footprints|mirror/.test(title)),
    { title: 'A crate with holes in it', icon: 'wooden-crate', rooms: 'warehouse|store|hulk|ship|cog|customs|boat', weight: 2, readAloud: 'One crate stands by itself. It has a row of small round holes near the top, and a label: “This way up. Do not whistle.”', notes: 'Whatever’s inside whistles back. It’s addressed to somebody who’s been dead a year.' },
    { title: 'The figurehead', icon: 'ship-bow', rooms: 'ship|cog|galley|lugger|whaler|hull|cutter|shipwright', weight: 2, readAloud: 'The figurehead’s a woman with one hand shading her eyes. The other’s got a fresh bandage on it.', notes: 'The crew saw her bleed. They’re polite to her, and they’d like nobody else to know.' },
    { title: 'Things in nets', icon: 'fishing-net', rooms: 'fish|net|boat|market|slipway', readAloud: 'The morning’s catch is laid out in rows by size. The last thing in the last row has been covered with a cloth.', notes: 'It’s a hand, with webbed fingers and a wedding ring.' },
    { title: 'Tide marks', icon: 'wave-crest', rooms: 'slipway|dock|gate|harbour|customs|crane|fish', readAloud: 'Notches climb the harbour wall, each with a year. The highest’s above the tavern’s upstairs window.', notes: 'It’s next year’s ({Investigation}). The harbourmaster cut it herself, and won’t talk about it.' },
    { title: 'A parrot, by itself', icon: 'parrot-head', rooms: 'tavern|den|ship|cog|cabin|shop|pawnbroker', readAloud: 'A green parrot sits on the back of a chair. “Not him,” it says. “Not him. Not him. Oh, hello.”', notes: 'It belonged to a captain who was killed for his map. It says the first half of a bearing to anyone who gives it a nut.' },
    { title: 'The rope that goes down', icon: 'rope-coil', rooms: 'pier|quay|dock|boat|barge|slipway', readAloud: 'A rope’s tied to the last ring, and goes straight down into the water. It’s as thick as a leg, and there’s weed on it as long as hair.', notes: 'It’s been here as long as the harbour. Those who’ve pulled on it say that something pulled back twice.' },
    { title: 'Widows’ window', icon: 'candle-light', readAloud: 'A row of lamps burns in an upstairs window, one for each ship that’s late. There are eleven. There were ten yesterday.' },
    { title: 'A ship with no name', icon: 'galleon', rooms: 'slipway|dock|shipwright|cog|galley|hulk|merchant|came in|quarantined', readAloud: 'There’s fresh paint across her stern, and three older names showing faintly through it.', notes: 'Under the first of them, she’s wanted in four ports ({History}).' },
  ],
  characters: [
    ...CHARACTERS.filter(({ title }) => !/Ashgrove|cage/.test(title)),
    { title: 'Captain Merrow Quill', icon: 'pirate-captain', readAloud: 'A woman with a brass telescope is looking through the wrong end of it, at her own ship. “Better,” she says. “Much better from over here.”', notes: 'She’s sailing tonight, with or without a crew, and it’s without. She’ll take anyone anywhere, and won’t say what she’s leaving behind.' },
    { title: 'Old Haddock', icon: 'fishing-pole', readAloud: 'A man with a line over the edge of the quay moves up, to make room. He doesn’t say anything for some time. “They’re not biting,” he says. “They’re scared.”', notes: 'He’s sat here for sixty years, and seen who goes in and out of every door by night. He’ll trade that for company.' },
    { title: 'The boy who counts', icon: 'abacus', readAloud: 'A boy sits on a bollard with a string of knots, and makes another as each cart goes by.', notes: 'Somebody pays him a penny a day, by way of a hole in a wall. More carts go into the end warehouse than would fit.' },
  ],
  inscriptions: [
    ...INSCRIPTIONS.filter(({ title }) => title !== 'Over the door'),
    { title: 'On the harbour wall', icon: 'anchor', words: 'She gives, and she takes, and she does not keep accounts.' },
    { title: 'Branded on a crate', icon: 'wooden-crate', words: 'If this is lost, do not return it.' },
    { title: 'A notice, half torn off', icon: 'scroll-unfurled', words: 'Hands wanted for a short voyage. No families. No questions. Half now.', notes: 'Eleven people have signed it. The landlord knows them all, and none are back.' },
  ],
  caches: [
    ...BUILT_CACHES.filter(({ title }) => !/statue/.test(title)),
    { title: 'Below the tide line', icon: 'anchor', rooms: 'slipway|dock|gate|boat|barge|fish|net|smuggl', kept: 'In a barrel lashed under the pier, that’s dry for an hour a day ({Perception}). It isn’t that hour yet.' },
    { title: 'In the cargo', icon: 'wooden-crate', rooms: 'warehouse|store|ship|cog|barge|lugger|hulk', weight: 3, kept: 'Packed in straw, in a crate that’s marked as nails and doesn’t weigh enough ({Investigation}).' },
    { title: 'The captain’s chest', icon: 'locked-chest', rooms: 'ship|cog|galley|lugger|cutter|whaler|hull', weight: 2, kept: 'Under the bunk, and locked ({thieves’ tools}). It’s chained to the ship.' },
    { title: 'Pledged, and not redeemed', icon: 'three-friends', rooms: 'pawnbroker|den|counting', weight: 3, kept: 'On a high shelf, each thing with a ticket on it. Some of the names on the tickets are good ones.' },
  ],
  finds: [...FINDS, 'A tarred hat', 'A ship in a bottle, with a crack in the bottle', 'A fish hook as long as a finger', 'A sailor’s will, on a bit of sail', 'A tooth with a picture scratched on it', 'A jar of pickled eggs', 'A bill of lading, for coffins', 'A bosun’s whistle', 'A love letter in a foreign hand', 'A tide table, with one night circled', 'A ball of tarred twine'],
  valuables: [...VALUABLES, ['A brass sextant, in its case', 40, 400], ['A bale of good silk, water-stained', 50, 700], ['A chest of cloves', 60, 900], ['A gold earring, enough to bury a sailor', 10, 90], ['A pearl with a flaw like an eye', 100, 2000]],
  coins: [...COINS, 'Coins from nine countries', 'Harbour dues, in a bag with a seal on it'],
  doing: alsoDoing({ people: { any: ['Unloading something by night, with the lamps shaded', 'Mending a net, and watching the door'], several: ['Singing, to cover the noise of the saw', 'Rolling barrels up a plank, and counting them twice'] }, beast: { any: ['Fighting the gulls for something'] }, monster: { any: ['Under the pier, holding on, and listening to the feet'] }, element: { any: ['Coming up over the edge of the quay, and going back, and coming a little further'] } }),
};
