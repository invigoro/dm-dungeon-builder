/**
 * What could be in several kinds of place. Each preset's own file picks from these and adds its own.
 * All of it was written for this site.
 */
import type { Doing } from '../../engine/rules';
import type { Cache, Challenge, Contents, Sight, Trap, Valuable, Words } from '../../engine/stock/contents';

/** Traps that somebody built, for anywhere with floors and doors. */
export const BUILT_TRAPS: readonly Trap[] = [
  { title: 'Swinging blade', icon: 'pendulum-swing', passage: 'too', noticed: 'A long slot in the ceiling, and scratches on both walls at chest height ({Perception}).', setOff: 'Standing on the flagstone that sits a finger higher than its neighbours.', does: 'A blade swings the width of the room: {attack}, {damage} slashing damage. It swings twice more before it stops.', disarmed: 'Wedge the slot with something hard, or pin the flagstone down ({thieves’ tools}).' },
  { title: 'Darts in the wall', icon: 'dart', passage: 'too', noticed: 'A row of holes the width of a finger, with a cobweb over every one but two ({Perception}).', setOff: 'Breaking a thread stretched across at ankle height.', does: 'Four darts fly from the holes, each at whoever’s nearest: {attack}, {a little damage} piercing damage.', disarmed: 'Stop the holes with wax or cloth, or cut the thread while holding both ends ({thieves’ tools}).' },
  { title: 'Pit under a rug', icon: 'spiky-pit', noticed: 'The rug sags in the middle, and nothing stands on it ({Perception}).', setOff: 'Walking on the rug.', does: 'The boards beneath give way. Whoever’s on it falls, unless they jump clear ({Dexterity save}), and takes {damage} damage from the fall and the stakes at the bottom.', disarmed: 'Roll the rug back, and walk round.' },
  { title: 'False floor', icon: 'hole', passage: 'only', noticed: 'Footsteps sound hollow here, and the dust has a square edge to it ({Perception}).', setOff: 'More than about fifty pounds of weight.', does: 'The floor drops open on a hinge, and swings shut again over whoever’s fallen in (a {Dexterity save} to leap back). The fall does {damage} damage, and the shaft’s walls are greased.', disarmed: 'Hammer spikes into the hinge ({thieves’ tools}), or walk along the ledge at its side.' },
  { title: 'Falling block', icon: 'falling-boulder', passage: 'too', noticed: 'One of the ceiling’s blocks is cleaner than the rest, and there’s grit on the floor below it ({Perception}).', setOff: 'Pulling the handle of the next door without turning it first.', does: 'The block comes down on whoever’s under it: a {Dexterity save}, or {damage} bludgeoning damage. The way’s then half blocked.', disarmed: 'Turn the handle first. Failing that, prop up the block with two stout beams ({Athletics}).' },
  { title: 'Poisoned lock', icon: 'lock-picking', noticed: 'A bead of something dark has dried under the keyhole ({Investigation}).', setOff: 'Turning the lock with anything but its own key.', does: 'A needle springs out: {a little damage} piercing damage, and a {Constitution save} or be poisoned for an hour, with cramp in that hand.', disarmed: 'Snap the needle off with pliers ({thieves’ tools}), or wear a gauntlet.' },
  { title: 'Gas from the floor', icon: 'poison-gas', noticed: 'The drain in the floor is new, and has a smell of almonds about it ({Perception}).', setOff: 'Shutting the door from the inside.', does: 'Yellow gas rises to the knee, then to the chin. Everyone who breathes it takes {damage} poison damage each round, or half on a {Constitution save}. The door’s stuck until someone breaks it ({Athletics}).', disarmed: 'Block the drain with a cloak, or wedge the door open.' },
  { title: 'Alarm bell', icon: 'ringing-bell', passage: 'too', weight: 0.7, noticed: 'A wire runs up the door frame and into the ceiling ({Perception}).', setOff: 'Opening the door more than a hand’s breadth.', does: 'A bell rings two rooms away. Whoever’s there comes to look, and they aren’t surprised.', disarmed: 'Hold the clapper’s wire taut as the door opens ({thieves’ tools}), or go in through the gap.' },
  { title: 'Statue with a crossbow', icon: 'crossbow', noticed: 'The statue’s eyes are holes, and the wall across from it is pitted ({Investigation}).', setOff: 'Walking between the two pillars it looks at.', does: 'It shoots at whoever crossed: {attack}, {damage} piercing damage. It has five more bolts, and winds itself between shots.', disarmed: 'Turn its head to the wall. It moves with a good shove ({Athletics}).' },
  { title: 'Flame from the lamps', icon: 'candle-flame', noticed: 'The lamps have burned here for years, and nobody’s filled them ({Arcana}).', setOff: 'Saying anything louder than a whisper.', does: 'Every lamp flares at once: {damage} fire damage to all who are near a wall, or half on a {Dexterity save}.', disarmed: 'Put out the lamp by the door first, and the rest go out with it.' },
];

/** Traps for wild places: snares, and the place itself. */
export const WILD_TRAPS: readonly Trap[] = [
  { title: 'Snare', icon: 'rope-coil', passage: 'too', noticed: 'A sapling, or a pole that looks like one, bent over with nothing holding it down ({Survival}).', setOff: 'Putting a foot in the loop under the leaves.', does: 'Whoever it catches is upside down ten feet up (a {Dexterity save} to pull free), and everything that wasn’t tied down falls out of their pockets.', disarmed: 'Cut the cord, standing well to one side.' },
  { title: 'Hidden pit', icon: 'spiky-pit', passage: 'too', noticed: 'The ground’s too even here, and no tracks cross it ({Survival}).', setOff: 'Walking over it.', does: 'A mat of twigs gives way over a pit of sharpened stakes: {damage} piercing damage, or half on a {Dexterity save}.', disarmed: 'Pull the mat away, and jump over or go round.' },
  { title: 'Net overhead', icon: 'fishing-net', passage: 'too', noticed: 'Knots among the roots and shadows above, and a line running down behind a stone ({Perception}).', setOff: 'Knocking the line.', does: 'A weighted net drops over a space ten feet across. Anyone under it is caught ({Dexterity save}), and tin cups tied along its edge clatter.', disarmed: 'Hold the net up on a pole, and let the line go slowly ({thieves’ tools}).' },
  { title: 'Loose rocks', icon: 'falling-rocks', passage: 'too', noticed: 'Small stones trickle down whenever anyone speaks ({Nature}).', setOff: 'Any loud noise, or a fight.', does: 'A slide of rocks: {damage} bludgeoning damage to everyone beneath, or half on a {Dexterity save}. It leaves the ground covered in rubble.', disarmed: 'Go through one at a time without a word ({Stealth}), or set it off from a distance.' },
];

/** Things in the way, by what they're made of, for anywhere. */
export const CHALLENGES: readonly Challenge[] = [
  { title: 'Black water', icon: 'drowning', ground: 'water', stands: 'The water’s deeper than it looks, bitterly cold, and moving faster underneath than on top.', ways: [{ how: 'Swim it, without heavy armour', by: 'Athletics' }, { how: 'Find where the bottom comes nearest the top', by: 'Survival', is: 'easy' }, { how: 'Throw a line across and pull each other over', by: 'Athletics', is: 'easy' }] },
  { title: 'Something under the surface', icon: 'fish-monster', ground: 'water', stands: 'Rings spread on still water. Whatever’s making them follows anyone who walks along the edge, and hasn’t decided yet.', ways: [{ how: 'Feed it something', by: 'Animal Handling', is: 'easy' }, { how: 'Cross while it’s at the other side', by: 'Stealth' }, { how: 'Scare it off with fire and noise', by: 'Intimidation' }] },
  { title: 'Half a bridge', icon: 'rope-bridge', ground: 'chasm', stands: 'Ropes still cross the drop, but most of the planks have gone, and the far post leans.', ways: [{ how: 'Walk the ropes', by: 'Acrobatics' }, { how: 'Swing or jump to the ledge below, and climb', by: 'Athletics', is: 'hard' }, { how: 'Make it good with planks and rope, in about an hour', by: 'Survival', is: 'easy' }] },
  { title: 'The drop', icon: 'jump-across', ground: 'chasm', stands: 'Fifteen feet across. A stone dropped in takes a slow count of four to land, and then something shifts its weight.', ways: [{ how: 'Jump it at a run', by: 'Athletics' }, { how: 'Climb down and up again', by: 'Athletics', is: 'hard' }, { how: 'Throw a hook to the far side', by: 'Dexterity', is: 'easy' }] },
  { title: 'Fallen roof', icon: 'stone-pile', ground: 'rubble', stands: 'Rubble fills the way nearly to the top. There’s a gap a thin person might wriggle through, and a draught comes out of it.', ways: [{ how: 'Wriggle through the gap', by: 'Acrobatics' }, { how: 'Dig, for an hour, with a watch kept for noise', by: 'Athletics', is: 'easy' }, { how: 'See which stone holds up the rest, and leave it alone', by: 'Investigation' }] },
  { title: 'Choked with thorns', icon: 'thorny-vine', ground: 'undergrowth', stands: 'Thorns as long as fingers, grown into a wall. There are scraps of cloth in it, some of them quite new.', ways: [{ how: 'Cut a way through', by: 'Strength', is: 'easy' }, { how: 'Find the path that whatever lives here uses', by: 'Survival' }, { how: 'Burn it, and be seen for miles' }] },
  { title: 'A river of fire', icon: 'lava', ground: 'lava', stands: 'Molten rock, with a black crust that comes and goes. The air above it burns the throat.', ways: [{ how: 'Cross on the crust while it holds', by: 'Acrobatics', is: 'hard' }, { how: 'See how often it hardens, and wait', by: 'Nature' }, { how: 'Push a slab across to stand on', by: 'Athletics', is: 'hard' }] },
];

/** Things in the way that somebody built. */
export const BUILT_CHALLENGES: readonly Challenge[] = [
  { title: 'Door with no handle', icon: 'entry-door', stands: 'A stone door with a handprint cut into it at the height of a child’s shoulder. It’s warm.', ways: [{ how: 'Find the seam, and lever it', by: 'Athletics', is: 'hard' }, { how: 'Work out that it wants a small hand, or a glove filled with sand', by: 'Investigation' }, { how: 'Ask it politely, in an old language', by: 'History' }] },
  { title: 'A guard who won’t be paid', icon: 'guards', stands: 'One guard, by himself, who takes his orders very seriously and has had nobody to talk to for a week.', ways: [{ how: 'Give him an order as though you’d the right to', by: 'Deception' }, { how: 'Keep him talking while the others go round', by: 'Performance' }, { how: 'Tell him the truth', by: 'Persuasion', is: 'hard' }] },
  { title: 'The collapsed stair', icon: 'stairs', stands: 'The way goes up eight feet to where the steps used to reach. What’s left crumbles when it’s touched.', ways: [{ how: 'Climb what’s left', by: 'Athletics' }, { how: 'Pile up furniture', by: 'Investigation', is: 'easy' }, { how: 'Boost someone up with a rope', by: 'Acrobatics', is: 'easy' }] },
  { title: 'Everything’s an inch deep in oil', icon: 'oil-drum', stands: 'Barrels have been stove in, and lamp oil covers the floor from wall to wall. Every torch in the party drips.', ways: [{ how: 'Cross without falling', by: 'Acrobatics', is: 'easy' }, { how: 'Leave the lights behind, and cross in the dark', by: 'Perception' }, { how: 'Soak it up with sacking', by: 'Strength', is: 'easy' }] },
];

/** What rooms with a use have in them, wherever they are. */
export const ROOM_SIGHTS: readonly Sight[] = [
  { title: 'A long cold hearth', icon: 'fireplace', rooms: 'kitchen|mess hall|great hall', readAloud: 'A hearth big enough to roast an ox. The ashes are cold on top, and there’s a pot hook swung out over them as if someone had just stepped away.', notes: 'The ashes are warm underneath. Whoever cooked here did it this morning.' },
  { title: 'Shelves of the wrong books', icon: 'bookshelf', rooms: 'library|study|map room|office', readAloud: 'Books fill the walls, floor to ceiling. One shelf at eye level has no dust on it at all.', notes: 'The clean shelf holds household accounts for the last forty years. One page in each has been cut out, always for the same week of autumn ({Investigation}).' },
  { title: 'An altar with two gods', icon: 'sword-altar', rooms: 'shrine|chapel|altar', readAloud: 'A plain altar, scrubbed clean. The carving on its front has been chiselled off, and a different one is painted over the scars.', notes: 'The older god’s mark is still on the underside ({Religion}). Anyone who leaves a coin here sleeps soundly that night.' },
  { title: 'A weapon rack, all but empty', icon: 'swords-emblem', rooms: 'armoury|barracks|guardroom|guard post', readAloud: 'Racks for thirty spears, and pegs for thirty shields. There’s one spear left, and no shields.', notes: 'They were taken in good order, not looted: there’s a list on the wall, with every name ticked but one.' },
  { title: 'Beds, made', icon: 'bed', rooms: 'barracks|servants|quarters|guest', readAloud: 'A row of narrow beds, each made up tight. On one pillow is a folded letter.', notes: 'It’s from a mother, asking why there’s been no answer to the last three.' },
  { title: 'The throne', icon: 'stone-throne', rooms: 'throne', readAloud: 'A throne of dark stone on three steps. The seat’s been worn into a hollow by someone a good deal larger than a person.', notes: 'Anyone who sits in it can hear a whisper from anywhere in the room.' },
  { title: 'The well', icon: 'well', rooms: 'well|cistern', readAloud: 'A well with a low wall round it, and a bucket on a new rope. Looking down, there are stars in the water, though there’s a roof overhead.', notes: 'The water’s good. The bucket comes up a little heavier than it should, and there’s a different small thing in it each time: a button, a tooth, a key to nothing here.' },
  { title: 'A forge that’s still warm', icon: 'anvil-impact', rooms: 'forge|smithy|workshop', readAloud: 'Tools hang in order of size along one wall, with a gap where the largest hammer should be. The coals tick as they cool.', notes: 'In the quenching trough is a blade that cracked, with a noble house’s mark half stamped on it.' },
  { title: 'Glass, and what was in it', icon: 'fizzing-flask', rooms: 'laboratory|healer|wizard|workshop', readAloud: 'A bench of flasks and tubing, some still bubbling with nothing lit under them. The floor beneath has been eaten away in a neat circle.', notes: 'Two flasks can be saved ({Arcana}): one cures a fever, and the other turns metal green.' },
  { title: 'Scratches on the cell wall', icon: 'prisoner', rooms: 'cells|torture|dungeon', readAloud: 'Days have been counted on the wall in fives, hundreds of them. The last few are lower down, and shakier.', notes: 'Between the marks is a map of the passages, as far as someone got before they were caught ({Investigation}). It shows one secret door.' },
  { title: 'Lids, slightly open', icon: 'coffin', rooms: 'burial|tomb|crypt|ossuary|bone|grave', readAloud: 'Stone coffins in two rows. Every lid has been slid aside by the same amount, about the width of a hand.', notes: 'They were opened from outside, and whoever’s inside has been given a clean white cloth.' },
  { title: 'Barrels and one that isn’t', icon: 'cellar-barrels', rooms: 'storeroom|larder|buttery|wine|store', readAloud: 'Barrels, stacked to the roof, and the sour smell of old wine.', notes: 'The third along the bottom row is empty, dry, and has a candle end and a blanket in it. Someone small sleeps here.' },
  { title: 'Statues with their backs turned', icon: 'stone-bust', rooms: 'statue|gallery|hall of|garden', readAloud: 'Statues line the walls. All of them have been turned to face the stone.', notes: 'They have the faces of people who live nearby. One’s unfinished.' },
  { title: 'Trophies', icon: 'deer-head', rooms: 'trophy', readAloud: 'Heads on the wall: stag, boar, wolf, bear, and an empty plaque with a brass plate already cut for it.', notes: 'The plate says today’s date.' },
  { title: 'Straw, and gnawed bars', icon: 'cage', rooms: 'pens|stables|kennels|falconry|fighting pit|arena', readAloud: 'Stalls, deep in old straw. The bars of the end one have been bitten through from the inside, some way above head height.', notes: 'Tracks lead out, and none lead back ({Survival}).' },
  { title: 'The circle on the floor', icon: 'magic-swirl', rooms: 'summoning|circle|wizard', readAloud: 'A ring of silver has been set into the floor, with candles burned down to nothing round it. The dust inside it hasn’t been touched.', notes: 'There’s a gap in the ring a hair wide ({Arcana}). Whatever was in there left through it.' },
];

/** What might be anywhere with walls. */
export const BUILT_SIGHTS: readonly Sight[] = [
  { title: 'A table laid for one', icon: 'table', readAloud: 'A small table with a clean cloth, a plate, a knife and a full glass. The wine hasn’t any dust in it.' , notes: 'Someone brings it every evening. They don’t know who eats it, and are paid not to ask.' },
  { title: 'A mirror facing the wall', icon: 'mirror-mirror', readAloud: 'Someone’s turned a tall mirror to the wall, and pushed a chest of drawers against it.', notes: 'It’s an ordinary mirror. The one who turned it round had been told that they’d no reflection.' },
  { title: 'Footprints that stop', icon: 'footprint', readAloud: 'One set of bare footprints crosses the dust to the middle of the floor, and goes no farther.', notes: 'There’s a hook in the ceiling above them, and a rope’s worth of fibres on it ({Perception}).' },
  { title: 'A painted-over door', icon: 'closed-doors', readAloud: 'There’s the shape of a door under the whitewash, handle and all.', notes: 'It’s only paint. A bored apprentice painted it, and generations of thieves have hurt their shoulders on it.' },
  { title: 'Children’s height marks', icon: 'ladder', readAloud: 'Pencil marks climb one side of the doorway, each with a name and a year. One name goes on well past the top of the frame.' },
  { title: 'A loose floorboard', icon: 'wood-beam', readAloud: 'One board creaks more than the others, and its nails are bright.', notes: 'Beneath is a tin of letters, tied with a ribbon. They’re love letters, and both names are of people the party’s met or soon will.' },
  { title: 'Candles burning low', icon: 'candles', readAloud: 'A dozen candles, all lit, all burned down to the same height.', notes: 'Whoever lit them did it about an hour ago, and means to be back before they go out.' },
  { title: 'A game half played', icon: 'chess-knight', readAloud: 'A board game’s been left in the middle of play, with two stools drawn up to it.', notes: 'White wins in three moves ({Intelligence}). If anyone plays the winning move, it’s been answered by the time they next come by.' },
];

/** What might be in any wild place. */
export const WILD_SIGHTS: readonly Sight[] = [
  { title: 'A campfire, not quite out', icon: 'campfire', readAloud: 'A ring of stones with embers in it, and four flattened places where people slept. There are five cups.' , notes: 'They left in a hurry, by a different way from the one they came by ({Survival}).' },
  { title: 'A backpack in the open', icon: 'knapsack', readAloud: 'A good leather pack, sitting upright in the middle of the ground, buckled shut.', notes: 'It holds rope, a week’s food and a journal. The last page says not to pick anything up.' },
  { title: 'Bones, sorted', icon: 'crossed-bones', readAloud: 'Bones have been laid out by size, smallest to largest, very neatly. There’s a space left at the large end.' },
  { title: 'A name cut deep', icon: 'chisel', readAloud: 'Somebody’s cut their name here, and somebody else has cut the same name below it, and somebody else again.', notes: 'There are nineteen. The newest is still sharp, and it’s the name of someone the party knows.' },
];

export const CHARACTERS: readonly Sight[] = [
  { title: 'Wick, who’s lost', icon: 'backpack', readAloud: 'A thin man with a lantern nearly jumps out of his skin, then tries to look as though he meant to.', notes: 'He mapped this place for someone who hasn’t paid him, and he’ll trade the map for an escort out. It’s right but for one door, which he’ll remember if he’s fed.' },
  { title: 'Sister Hallow', icon: 'nun-face', readAloud: 'An old woman in grey is writing names in a book. She holds up a finger until she’s finished the line.', notes: 'She records those who die here, so that somebody does. She knows how the last nine went, and will say so to anyone who gives her a name she hasn’t got.' },
  { title: 'Pim and the other Pim', icon: 'dwarf-face', readAloud: 'Two people of about the same size are arguing in whispers over which of them is holding the rope wrong.', notes: 'They’re thieves, and bad at it. They’ve seen where the best of the loot’s kept, and can’t reach it by themselves.' },
  { title: 'A deserter', icon: 'visored-helm', readAloud: 'Someone in half a uniform steps out with both hands showing. “I’m not with them. I was, until about noon.”', notes: 'They know the watchword, and when the guard changes. They want to be taken as far as the road, and not asked what they did to earn their boots.' },
  { title: 'The one in the cage', icon: 'cage', readAloud: 'A cage hangs at head height. The person in it has made themselves comfortable, and is reading.', notes: 'They’re worth a ransom, and in no hurry, as home is worse. They’ll help if it annoys their family.' },
  { title: 'Mother Tallow, who sells things', icon: 'hand-truck', readAloud: 'There’s a stall. It has an awning, and a small brass bell, and a woman behind it who says good morning.', notes: 'She buys and sells to everyone who lives here, and nobody touches her. Prices are half as much again as usual. She doesn’t give credit or explanations.' },
  { title: 'A child with a wooden sword', icon: 'wood-stick', readAloud: 'A child of about eight stands in the way, sword up. “Halt,” they say, not very loudly.', notes: 'They followed an older brother in. He’s two rooms from here, hurt but alive.' },
  { title: 'Ashgrove, a ghost', icon: 'floating-ghost', readAloud: 'A pale man in old-fashioned clothes is trying, over and over, to pick up a cup.', notes: 'He doesn’t know that he’s dead, and it’s kinder to let him work it out. He remembers this place as it was, and where every door used to be.' },
];

export const INSCRIPTIONS: readonly Words[] = [
  { title: 'Scratched by a knife point', icon: 'dagger-rose', words: 'We were six. Do not count.', notes: 'The writing changes at the last three words.' },
  { title: 'Over the door', icon: 'stone-block', words: 'Come in by the light you carry, and leave by the light you find.', notes: 'Someone who puts out their lamp here sees a faint glow from the right way on.' },
  { title: 'A list of names', icon: 'scroll-unfurled', words: 'Aldous. Berrin. Cateline. Dunstan. Edda. You.' },
  { title: 'A warning, much repeated', icon: 'hazard-sign', words: 'It does not see. It does not see. It hears you reading this.' },
  { title: 'A mason’s joke', icon: 'stone-crafting', words: 'Hugh cut this stone. Whoever moves it owes him a drink.', notes: 'The stone does move. Behind it’s an empty cup.' },
];

/** Where loot's kept, in a place with rooms. */
export const BUILT_CACHES: readonly Cache[] = [
  { title: 'Iron-bound chest', icon: 'locked-chest', weight: 2, kept: 'Locked ({thieves’ tools}, or {Athletics} to break it). The key’s with whoever’s in charge here.' },
  { title: 'Behind a loose brick', icon: 'brick-pile', kept: 'The mortar round one brick is only dust ({Investigation}).' },
  { title: 'Strongbox under the floor', icon: 'locked-box', kept: 'Under a flagstone that rocks when it’s stepped on ({Perception}). It takes two to lift.' },
  { title: 'A dead adventurer’s pack', icon: 'knapsack', kept: 'Beside its owner, who sat down against the wall some years ago and didn’t get up.' },
  { title: 'Unlocked drawer', icon: 'desk', rooms: 'office|study|chamber|solar|library|guest|nursery|laboratory', kept: 'In a desk, under some very dull papers.' },
  { title: 'A purse on a hook', icon: 'shiny-purse', kept: 'In plain sight, as though its owner had only just hung up their coat.' },
  { title: 'Inside the statue', icon: 'stone-bust', rooms: 'statue|shrine|chapel|gallery|garden|throne', kept: 'It’s hollow, and rattles. The head unscrews ({Investigation}).' },
];

export const WILD_CACHES: readonly Cache[] = [
  { title: 'Buried box', icon: 'dig-hole', kept: 'Under turned earth, with a stone set on top to mark it ({Survival}).' },
  { title: 'A dead traveller’s pack', icon: 'knapsack', kept: 'Beside its owner, who’s been here since at least last winter.' },
  { title: 'Bundle on a ledge', icon: 'swap-bag', kept: 'Wrapped in oilcloth, and out of reach without a climb ({Athletics}).' },
  { title: 'In the nest', icon: 'nest-eggs', kept: 'Something that likes shiny things has been collecting ({Perception} to spot it from below).' },
];

/** What coins are found as. */
export const COINS: readonly string[] = ['Mixed coins', 'Coins in a knotted cloth', 'Coins in a sock', 'A purse of coins', 'Coins with an old king’s head', 'Loose coins', 'Coins, clipped at the edges', 'A jar of coins'];

/** What's worth having. Each has the least and the most it's worth, in gold. */
export const VALUABLES: readonly Valuable[] = [
  ['A silver thimble', 1, 5], ['A brass snuffbox, with snuff', 1, 8], ['A tortoiseshell comb', 1, 10], ['A bone-handled razor', 1, 8], ['A cloak pin in the shape of a hare', 1, 15],
  ['A bag of peppercorns', 1, 6], ['A copper bracelet', 1, 6], ['A set of bone dice', 1, 4], ['A pair of good boots', 2, 10], ['A roll of fine lace', 3, 25], ['An inkwell with a silver lid', 4, 30],
  ['A string of river pearls', 5, 40],
  ['A child’s silver rattle', 5, 30], ['Six pewter spoons, in a roll', 2, 15], ['A garnet as big as a pea', 10, 60], ['A silver ring, with a name inside', 8, 50], ['An amber bead with a bee in it', 10, 80],
  ['A pair of silver candlesticks', 20, 120], ['A carved ivory chess queen', 15, 100], ['A bolt of blue silk', 20, 150], ['A silver mirror, cracked', 15, 90], ['A small bag of saffron', 15, 100],
  ['A gold locket, with hair in it', 30, 250], ['A pair of moonstone earrings', 40, 300], ['A silver-gilt goblet', 50, 400], ['A prayer book with painted margins', 50, 500], ['A map of a coast, on vellum', 40, 350],
  ['A fire opal', 100, 900], ['A gold torc, bent and mended', 120, 1000], ['A sapphire the colour of evening', 150, 1500], ['A lute inlaid with pearl', 100, 900], ['A gold death mask, rather small', 200, 2000],
  ['A tapestry of a hunt, rolled up', 150, 1800], ['A clockwork finch, in gold', 250, 3000], ['A black pearl', 200, 2500], ['A ruby in a broken setting', 300, 4000], ['A coronet, with one stone missing', 500, 7500],
  ['A diamond, uncut', 500, 9000], ['An emerald as big as a plum', 1000, 15_000], ['A ship in gold wire, sails and all', 1200, 18_000], ['A crown that nobody’s missed', 2500, 40_000], ['A casket of matched rubies', 4000, 60_000],
  ['The regalia of a drowned kingdom', 8000, 120_000],
];

/** Everyday things. */
export const FINDS: readonly string[] = [
  'A tin whistle', 'Half a loaf, still soft', 'A key with a paper tag, washed blank', 'Forty feet of good rope', 'A letter that was never sent', 'Three candles and a flint', 'A pair of dry socks', 'A left glove',
  'A wooden horse with a wheel missing', 'A tin of boot polish', 'A pack of cards, with five queens', 'A flask of something that isn’t water', 'A lock of red hair in a twist of paper', 'A pair of spectacles', 'Someone’s shopping list',
];

/** What creatures might be up to when the party finds them. */
export const DOING: Contents['doing'] = {
  // Whoever they are, from a wolf to a thief: this is for the game master's own.
  anyone: {
    any: ['Following the party’s light, a little way back', 'Watching the way in', 'Eating, and in no hurry', 'Hurt, and hiding it', 'Backed into a corner by something that’s only just left', 'Looking for a way out', 'Guarding whatever’s behind them', 'After the same thing as the party', 'Lying low, and hoping not to be seen'],
    one: ['Asleep, but lightly', 'Lost, and too proud to show it', 'Waiting for the others to come back'],
    several: ['Asleep, all but one', 'Fighting among themselves', 'Spread out, and closing in', 'Moving somewhere else, and passing through'],
  },
  people: {
    any: ['Eating, with no guard posted', 'Mending gear, with weapons out of easy reach', 'Packing up to leave, and in a hurry about it', 'Waiting for someone else, and briefly taking the party for them', 'Listening at a door that the party hasn’t come to yet', 'Trying to open something that’s better shut', 'Burying a friend', 'Searching for something small, on hands and knees'],
    one: ['Asleep in the only chair', 'Talking to somebody who isn’t there', 'Practising a speech, with gestures', 'On watch, and nearly glad of the company'],
    several: ['Arguing over how to share something out', 'Playing dice, for buttons', 'Half of them asleep, and the other half pretending to keep watch', 'Drilling in formation, badly', 'Holding a trial. The one accused looks hopeful when the party comes in', 'Telling a story. The one telling it is losing their audience'],
  },
  beast: {
    any: ['Eating, and not ready to share', 'Worrying at something in a corner', 'Guarding young', 'Hurt, and more dangerous for it', 'Following a scent, and it’s the party’s', 'Hiding from something larger', 'Shut in, and hungry'],
    one: ['Drinking, with its back to the way in', 'Asleep, with one ear up', 'Pacing the same few steps, up and down'],
    several: ['Asleep in a heap. One opens an eye', 'Fighting among themselves over a bone', 'Spread out along the walls, and closing in'],
  },
  undead: {
    any: ['Standing quite still, until there’s a light', 'Doing over and over what was left undone', 'Clawing at a door, locked long ago from the other side', 'Lying as if asleep, until someone crosses the middle of the floor', 'Walking a guard’s round that nobody ever ended'],
    one: ['Looking for something that was here when it was alive', 'Sitting at a table, waiting to be served', 'Facing the wall, and talking to it'],
    several: ['Kneeling in rows, facing the far wall', 'Gathered round something that used to matter to them', 'Dancing, slowly, to nothing'],
  },
  made: {
    any: ['Standing guard, on orders from someone long dead', 'Still, and dusty, until something’s touched', 'Sweeping the floor. The order was to go on until it’s clean', 'Letting through anyone who gives the right word, which nobody’s said in a century', 'Carrying stones from one side to the other, and back', 'Missing a piece, and searching for it'],
  },
  mindless: {
    any: ['Spread across the way through', 'Covering something that glints', 'Drawn to warmth, and coming nearer', 'Easily taken for part of the room', 'Digesting. A boot’s still to go', 'In the only comfortable corner'],
  },
  fiend: {
    any: ['Bound here, badly, by somebody who’s since run away', 'Bored, which is worse', 'Waiting to be asked in', 'Writing down the name of everyone who comes', 'Tormenting a prisoner, mostly with talk'],
    several: ['Quarrelling over a contract', 'Taking turns to be the frightening one'],
  },
  monster: {
    any: ['Waiting in the dark, just off the way through', 'Finishing the last people who came', 'Moving in, and dragging things about', 'Circling something just out of reach', 'Guarding a clutch of eggs', 'Eating the lock off a door'],
    one: ['Listening. It’s heard the party already', 'Hurt, with somebody’s spear still in it', 'Asleep, and dreaming noisily', 'Sitting on something, and not about to get up'],
    several: ['Squabbling over the last of something', 'Spread out, and very quiet', 'One of them on watch, and not looking the right way'],
  },
  dragon: {
    any: ['Counting', 'Listening to somebody beg', 'Eating, and in no mood for company', 'Shedding, and sore about it'],
    one: ['Asleep on what it owns, with one eye not quite shut', 'Pretending to be asleep, to hear what the party says'],
    several: ['Quarrelling over one gold coin', 'Asleep in a heap, on top of another heap'],
  },
  element: {
    any: ['Circling the spot of the summoning', 'Held here by a word that somebody’s forgotten how to unsay', 'Quite still, until something moves the air', 'Playing with something, not gently'],
    one: ['Trying to get out by the way it came in'],
    several: ['Going round and round each other, faster'],
  },
};

/** The same, with more that only suits one kind of place. */
export const alsoDoing = (more: Partial<Record<keyof Contents['doing'], Doing>>): Contents['doing'] =>
  Object.fromEntries(
    Object.entries(DOING).map(([mind, doing]) => {
      const extra = more[mind as keyof Contents['doing']];
      return [mind, { any: [...doing.any, ...(extra?.any ?? [])], one: [...(doing.one ?? []), ...(extra?.one ?? [])], several: [...(doing.several ?? []), ...(extra?.several ?? [])] }];
    }),
  ) as unknown as Contents['doing'];
