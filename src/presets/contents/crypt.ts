import type { Contents } from '../../engine/stock/contents';
import { alsoDoing, BUILT_CACHES, BUILT_CHALLENGES, BUILT_SIGHTS, BUILT_TRAPS, CHALLENGES, CHARACTERS, COINS, FINDS, INSCRIPTIONS, ROOM_SIGHTS, VALUABLES } from './common';

export const crypt: Contents = {
  settings: { traps: 60 },
  traps: [
    ...BUILT_TRAPS.filter(({ title }) => !/rug|Poisoned lock/.test(title)),
    { title: 'The lid', icon: 'coffin', rooms: 'tomb|burial|vault|effigies|niches', noticed: 'There’s a second line under the lid’s edge, and bright metal in it ({Investigation}).', setOff: 'Sliding the lid off from the left, as anyone right-handed would.', does: 'It slams down again on whatever’s under it: {damage} bludgeoning damage, or none on a {Dexterity save}.', disarmed: 'Push from the foot end, or wedge both sides first ({thieves’ tools}).' },
    { title: 'Sand', icon: 'hourglass', noticed: 'The floor’s gritty in here, and nowhere else, and there’s a plug of wax in the ceiling ({Perception}).', setOff: 'Taking anything off the plinth.', does: 'The door drops, and sand pours in. It’s over the tallest head in six rounds. After that everyone under it takes {damage} damage a round.', disarmed: 'Put back something of the same weight ({Sleight of Hand}). Or lift the door, with somebody holding it ({Athletics}).' },
    { title: 'Breath of the tomb', icon: 'poison-cloud', noticed: 'The seal’s whole, and the stone round it’s been stained grey-green from inside ({Medicine}).', setOff: 'Breaking the seal.', does: 'What comes out has been shut in for four hundred years: {damage} poison damage to all nearby, or half on a {Constitution save}.', disarmed: 'Drill a small hole first, and go away for an hour.' },
    { title: 'Hands from the niches', icon: 'raise-zombie', passage: 'too', noticed: 'The dead on the left lie with their arms folded. Those on the right don’t ({Religion}).', setOff: 'Walking nearer the right-hand wall.', does: 'They catch at sleeves, straps and hair: a {Dexterity save}, or be held for {a little damage} damage a round until pulled free ({Athletics}).', disarmed: 'Keep to the left, or fold their arms for them, one at a time.' },
  ],
  challenges: [
    ...CHALLENGES,
    ...BUILT_CHALLENGES.filter(({ title }) => !/oil|guard/.test(title)),
    { title: 'A riddle for the family', icon: 'stone-tablet', stands: 'A bronze face on the door opens its eyes. “Whose child are you?” it says. It’s clearly said it a great many times.', ways: [{ how: 'Give a name from the tombs that you’ve passed', by: 'History' }, { how: 'Say “Yours”, and sound as if you mean it', by: 'Deception' }, { how: 'Ask how it’s been. Nobody ever does', by: 'Persuasion' }] },
    { title: 'The dead, standing', icon: 'shambling-zombie', stands: 'They stand in rows from wall to wall, wrapped in linen, with their backs to the party. There’s room to squeeze between them, just.', ways: [{ how: 'Go through sideways, and touch nobody', by: 'Acrobatics' }, { how: 'Say the words for passing among them', by: 'Religion' }, { how: 'Carry a candle, slowly, as a mourner would', by: 'Performance', is: 'easy' }] },
    { title: 'A name’s wanted', icon: 'chisel', stands: 'A blank tombstone fills the way, with a hammer and chisel lying in front of it. On the back of it, in the dust, somebody’s drawn a hinge.', ways: [{ how: 'Carve somebody’s name. It’ll open for a true one' }, { how: 'Carve a false name, and carve it well', by: 'Deception', is: 'hard' }, { how: 'Find the pin of the hinge, and knock it out', by: 'Investigation' }] },
    { title: 'Mourners', icon: 'cowled', stands: 'Six veiled women are weeping round a grave. They’ve been doing it for so long that there’s a channel worn in the floor.', ways: [{ how: 'Weep with them for a while, and go by', by: 'Performance' }, { how: 'Tell them who’s buried there, and that it’s all right', by: 'Religion' }, { how: 'Pass between one sob and the next', by: 'Stealth' }] },
  ],
  features: [
    ...ROOM_SIGHTS.filter(({ title }) => /Lids|altar|Statues|Glass|Scratches/.test(title)),
    ...BUILT_SIGHTS.filter(({ title }) => /Footprints|Candles|mirror/.test(title)),
    { title: 'Bell on a string', icon: 'ringing-bell', rooms: 'bell|keeper|burial|graves|store', weight: 2, readAloud: 'A little bell hangs on the wall. Its string goes down through a hole in the floor. As the light reaches it, it rings.', notes: 'It’s for those who’ve been buried too soon. This one’s been ringing every night for eighty years, and by now it’s a matter of habit.' },
    { title: 'A place laid ready', icon: 'graveyard', rooms: 'vault|empty|unfinished|tomb|graves', readAloud: 'The last niche in the row’s empty. It’s been swept, and there’s a pillow in it, and a name on the stone, with only one date.', notes: 'The name’s of somebody that the party knows, and who’s quite well at present.' },
    { title: 'Fresh flowers', icon: 'grave-flowers', readAloud: 'A bunch of white flowers has been laid on the oldest tomb here. There’s still dew on them.', notes: 'The stone can’t be read, and nobody of that name has lived for five hundred years ({History}). Someone who remembers comes every week.' },
    { title: 'Skulls, facing out', icon: 'crowned-skull', rooms: 'skull|ossuary|niches|charnel|pit|bones', readAloud: 'The wall’s made of skulls, row on row, all facing outwards. One, about halfway up, has been turned to face the other way.', notes: 'Behind it’s a hollow, with a letter in it that begins “If they come for me”.' },
    { title: 'An effigy, tired', icon: 'crossed-swords', rooms: 'effig|knight|queen|king|founder|twin', readAloud: 'A stone knight lies on his tomb with a stone dog at his feet. He’s lying on his side, with one arm under his head.', notes: 'He was on his back when the keeper last looked. The dog wags its tail, once, for anyone who strokes it.' },
    { title: 'What they took with them', icon: 'egyptian-urns', rooms: 'goods|urn|queen|king|founder|priest', readAloud: 'Jars, a chair, a chariot in pieces, a board game, forty loaves carved from wood. It’s all been set out as though for a long journey.', notes: 'One jar’s sealed with newer wax than the rest ({Perception}).' },
    { title: 'Spade, upright', icon: 'dig-hole', rooms: 'robber|robbed|gravedigger|plague|unfinished', readAloud: 'A spade’s been stuck in the ground, with a coat hung on it, and a lantern hung on the coat. The lantern’s still lit.', notes: 'The hole beside it goes down seven feet, and then sideways ({Investigation}).' },
    { title: 'Tears of stone', icon: 'dripping-stone', readAloud: 'Lime’s dripped down the carved face for so long that it seems to be crying. There’s a cup set out under its chin.' },
  ],
  characters: [
    ...CHARACTERS.filter(({ title }) => !/Tallow|cage/.test(title)),
    { title: 'The keeper', icon: 'skeleton-key', readAloud: 'An old man’s going from tomb to tomb with a lamp, saying good night at each of them.', notes: 'He knows every one by name, and which of them answer. He’s afraid of nothing here but what’s in the sealed one, which he won’t say good night to.' },
    { title: 'Lady Isaude, deceased', icon: 'ghost', readAloud: 'A lady in a very old gown looks through the party, and then at them. “Oh, thank goodness,” she says. “Do any of you play cards?”', notes: 'She’s been dead for three hundred years, and is bored to tears. She’ll tell all her neighbours’ secrets, for a hand or two. She cheats.' },
    { title: 'A robber, regretting it', icon: 'robber', readAloud: 'Someone’s sitting inside a stone coffin, with their knees up. “I put it all back,” they whisper. “I put it all back, and it’s still out there.”', notes: 'They put back all but one ring. It won’t come off, and they haven’t liked to say so.' },
  ],
  inscriptions: [
    ...INSCRIPTIONS,
    { title: 'An epitaph', icon: 'graveyard', words: 'She was right about the mushrooms.' },
    { title: 'Round a sealed door', icon: 'stone-tablet', words: 'We did not put him here to honour him.', notes: 'The seal’s been set to be broken from outside only ({Arcana}). There are scratches on the inside.' },
    { title: 'On a small stone', icon: 'grave-flowers', words: 'Only asleep. Do not wake.', notes: 'It’s meant kindly. In this case, it’s also advice.' },
  ],
  caches: [
    ...BUILT_CACHES.filter(({ title }) => !/drawer|purse/.test(title)),
    { title: 'In the coffin', icon: 'coffin', rooms: 'tomb|burial|vault|effig|niches|graves', weight: 3, kept: 'Under folded hands. They don’t let go at the first pull ({Athletics}).' },
    { title: 'Grave goods', icon: 'egyptian-urns', rooms: 'goods|urn|king|queen|founder|priest', weight: 2, kept: 'In a jar as high as a child, under something that was once grain.' },
    { title: 'The robbers’ sack', icon: 'swap-bag', rooms: 'robb|camp|gravedigger|store', weight: 2, kept: 'Half full, and dropped at a run. There’s an arm still holding it.' },
    { title: 'Coins on their eyes', icon: 'two-coins', kept: 'And under their tongues. They’re to pay somebody, who’ll want to know where they went ({Religion}).' },
  ],
  finds: [...FINDS.filter((find) => !/loaf|whistle|shopping/.test(find)), 'A black-edged handkerchief', 'A coffin nail, bent', 'A mourning ring, with hair in it', 'A bunch of dried lilies', 'A funeral card for somebody still alive', 'A set of wooden teeth', 'A bone needle, threaded', 'A bottle of embalmer’s spirits', 'A glove, with a finger in it', 'A key on a black ribbon', 'A shroud, never used'],
  valuables: [...VALUABLES, ['A pair of gold coins, for the eyes', 5, 60], ['A burial crown, in thin gold', 80, 1500], ['An alabaster jar', 30, 500], ['A jet necklace', 25, 400], ['A silver mask of somebody asleep', 120, 2200]],
  coins: [...COINS, 'Coins from under the tongues of the dead', 'Coins thrown down for luck'],
  doing: alsoDoing({ people: { any: ['Levering up a lid, and trying not to look', 'Taking a rubbing of an epitaph'], several: ['Holding a funeral, for somebody who’s objecting'] }, undead: { any: ['Going from tomb to tomb, looking for their own', 'Lying in the wrong coffin, and unwilling to discuss it'], several: ['Standing as they were buried, in order of rank'] }, beast: { any: ['Digging, with only its tail showing'] }, fiend: { any: ['Going through the names, and ticking them off'] } }),
};
