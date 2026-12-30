/**
 * Which creatures would be found together, and in which presets. Written for this site: the System
 * Reference Document doesn't say where anything lives.
 */
import type { Band } from '../../engine/rules';
import { band } from '../dnd';

export const BANDS: readonly Band[] = [
  // Raiders and outlaws
  band('goblin-head', 'dungeon castle cave forest', 'goblin warrior, goblin minion, goblin boss, worg, wolf', { weight: 1.5 }),
  band('orc-head', 'dungeon castle cave forest', 'hobgoblin warrior, hobgoblin captain, goblin minion, bugbear warrior, bugbear stalker, worg'),
  band('lizard-tongue', 'dungeon cave', 'kobold warrior, giant lizard, white dragon wyrmling, black dragon wyrmling, red dragon wyrmling'),
  band('bandit', 'dungeon castle cave forest', 'bandit, tough, scout, spy, bandit captain, tough boss, mastiff, berserker, warrior veteran', { weight: 1.5 }),
  band('hooded-assassin', 'castle dungeon', 'tough, tough boss, spy, assassin, bandit captain, mage'),
  band('hyena-head', 'forest cave dungeon', 'gnoll warrior, hyena, giant hyena'),
  band('barbed-spear', 'forest cave', 'warrior infantry, scout, berserker, druid, wolf, mastiff'),
  band('guards', 'castle', 'guard, guard captain, noble, knight, warrior veteran, gladiator, priest, mastiff', { weight: 2 }),
  band('pirate-captain', 'cave castle dungeon', 'pirate, pirate captain, bandit, scout, tough', { weight: 0.7 }),
  band('arena', 'labyrinth castle', 'gladiator, berserker, warrior veteran, lion, tiger, giant scorpion'),
  // People who live below, and what lives there with them
  band('spider-face', 'cave dungeon', 'drider, giant spider, giant wolf spider, phase spider, mage'),
  band('blindfold', 'cave labyrinth', 'grimlock, swarm of bats, giant bat, medusa'),
  band('lizardman', 'forest cave', 'merfolk skirmisher, sahuagin warrior, merrow, giant octopus, giant crocodile, swarm of piranhas', { ground: 'water' }),
  // Magic, and those who bargain with it
  band('warlock-hood', 'dungeon castle cave labyrinth', 'cultist, cultist fanatic, imp, quasit, shadow, hell hound, bearded devil, chain devil, mage', { weight: 1.5 }),
  band('wizard-staff', 'castle dungeon', 'mage, archmage, homunculus, flesh golem, animated armor, shield guardian, invisible stalker, quasit'),
  band('witch-face', 'forest cave', 'green hag, sea hag, night hag, swarm of ravens, ogre, scout, will-o’-wisp'),
  band('domino-mask', 'castle labyrinth dungeon', 'doppelganger, spy, succubus, incubus, oni, rakshasa, lamia, assassin'),
  // The dead
  band('skeleton', 'dungeon castle cave labyrinth', 'skeleton, warhorse skeleton, minotaur skeleton, zombie, ogre zombie, wight', { weight: 1.5 }),
  band('shambling-zombie', 'dungeon castle cave forest', 'ghoul, ghast, zombie, wight, wraith'),
  band('raise-zombie', 'dungeon castle cave', 'swarm of crawling claws, zombie, homunculus, flesh golem, ghast', { weight: 0.6 }),
  band('ghost', 'castle dungeon labyrinth forest', 'shadow, specter, ghost, wraith, will-o’-wisp'),
  band('mummy-head', 'dungeon labyrinth', 'mummy, mummy lord, giant scorpion, swarm of insects, skeleton, wraith'),
  band('vampire-dracula', 'castle dungeon', 'vampire, vampire spawn, vampire familiar, swarm of bats, swarm of rats, dire wolf, wraith, ghast'),
  band('crowned-skull', 'castle dungeon labyrinth forest', 'lich, mummy lord, wraith, wight, stone golem, iron golem, vampire'),
  // Vermin and beasts
  band('rat', 'dungeon castle cave labyrinth', 'giant rat, swarm of rats, rat, giant centipede, stirge'),
  band('rat', 'dungeon castle', 'wererat, giant rat, swarm of rats, tough, spy', { weight: 0.7 }),
  band('spider-alt', 'dungeon cave forest castle', 'giant wolf spider, giant spider, ettercap, phase spider, swarm of insects'),
  band('centipede', 'dungeon cave labyrinth', 'giant centipede, swarm of insects, giant fire beetle, giant scorpion, ankheg'),
  band('evil-bat', 'cave', 'stirge, giant bat, swarm of bats, darkmantle, cloaker'),
  band('bear-head', 'cave forest', 'black bear, brown bear, owlbear, polar bear, giant badger'),
  band('wolf-head', 'forest cave', 'wolf, dire wolf, worg, winter wolf, werewolf', { weight: 1.5 }),
  band('boar-tusks', 'forest', 'boar, giant boar, wereboar, elk, giant elk, panther'),
  band('snake', 'forest labyrinth dungeon', 'venomous snake, giant venomous snake, swarm of venomous snakes, constrictor snake, giant constrictor snake, spirit naga'),
  band('lion', 'labyrinth', 'lion, tiger, saber-toothed tiger, manticore, chimera'),
  band('toad-teeth', 'cave forest dungeon', 'giant frog, giant toad, crocodile, giant crocodile, giant octopus', { ground: 'water' }),
  band('triceratops-head', 'forest', 'allosaurus, ankylosaurus, pteranodon, triceratops, tyrannosaurus rex', { weight: 0.7 }),
  band('gorilla', 'forest', 'ape, giant ape, elephant, mammoth, saber-toothed tiger, rhinoceros', { weight: 0.5 }),
  // Things with no name for themselves
  band('slime', 'dungeon cave labyrinth castle', 'gray ooze, gelatinous cube, ochre jelly, black pudding'),
  band('mushrooms-cluster', 'cave forest dungeon', 'violet fungus, shrieker fungus, shambling mound'),
  band('evil-tree', 'forest', 'awakened shrub, awakened tree, shambling mound, treant'),
  band('tentacle-strike', 'cave dungeon', 'grick, gibbering mouther, otyugh, cloaker, roper, darkmantle, behir'),
  band('kraken-tentacle', 'cave dungeon', 'chuul, merrow, giant octopus, aboleth, water elemental', { ground: 'water' }),
  band('worm-mouth', 'cave forest', 'purple worm, bulette, ankheg, remorhaz'),
  band('mimic-chest', 'dungeon castle labyrinth', 'mimic, swarm of rats, swarm of insects', { weight: 0.6 }),
  band('claws', 'dungeon cave', 'rust monster, giant centipede, giant fire beetle', { weight: 0.6 }),
  band('medusa-head', 'labyrinth dungeon cave castle', 'cockatrice, basilisk, medusa, gorgon'),
  band('minotaur', 'labyrinth dungeon', 'minotaur of Baphomet, minotaur skeleton, gorgon, cultist', { weight: 2 }),
  band('greek-sphinx', 'labyrinth', 'sphinx of wonder, sphinx of lore, sphinx of valor, guardian naga'),
  band('harpy', 'forest cave castle', 'harpy, griffon, manticore, wyvern, chimera, roc'),
  band('hydra', 'cave forest dungeon', 'hydra, young black dragon, giant crocodile', { ground: 'water', weight: 0.7 }),
  // Giants and dragons
  band('troll', 'cave forest dungeon', 'ogre, troll, troll limb, ettin, hill giant, bugbear stalker'),
  band('giant', 'castle cave', 'fire giant, hell hound, hill giant, ogre, stone giant'),
  band('ice-golem', 'cave castle', 'frost giant, winter wolf, polar bear, ice mephit, young white dragon'),
  band('mountaintop', 'castle forest', 'cloud giant, storm giant, stone giant, griffon, wyvern'),
  band('fire-breath', 'cave castle dungeon', 'red dragon wyrmling, young red dragon, adult red dragon, ancient red dragon, half-dragon, kobold warrior, hell hound'),
  band('spiked-dragon-head', 'cave', 'white dragon wyrmling, young white dragon, adult white dragon, ancient white dragon, ice mephit, winter wolf'),
  band('dragon-spiral', 'labyrinth dungeon', 'blue dragon wyrmling, young blue dragon, adult blue dragon, ancient blue dragon, animated armor'),
  band('dragon-breath', 'forest', 'green dragon wyrmling, young green dragon, adult green dragon, ancient green dragon, ettercap'),
  band('double-dragon', 'forest cave dungeon', 'black dragon wyrmling, young black dragon, adult black dragon, ancient black dragon, kobold warrior', { ground: 'water' }),
  // What's been made, and what's been called here
  band('angel-outfit', 'castle labyrinth forest', 'pegasus, unicorn, couatl, deva, planetar, solar', { weight: 0.4 }),
  band('metal-golem-head', 'castle dungeon labyrinth', 'animated flying sword, animated armor, animated rug of smothering, shield guardian, clay golem, stone golem, iron golem'),
  band('gargoyle', 'castle dungeon labyrinth', 'gargoyle, animated armor, stone golem, earth elemental'),
  band('imp-laugh', 'dungeon cave labyrinth forest', 'dretch, quasit, vrock, hezrou, glabrezu, nalfeshnee, marilith, balor'),
  band('devil-mask', 'dungeon castle labyrinth', 'lemure, imp, bearded devil, barbed devil, chain devil, bone devil, erinyes, horned devil, ice devil, pit fiend'),
  band('flame', 'dungeon cave castle', 'magma mephit, magmin, azer sentinel, fire elemental, salamander, efreeti, hell hound'),
  band('rock-golem', 'cave dungeon labyrinth', 'dust mephit, gargoyle, earth elemental, xorn'),
  band('tornado', 'castle labyrinth', 'dust mephit, invisible stalker, air elemental, djinni'),
  // The woods
  band('fairy-wings', 'forest', 'sprite, satyr, dryad, blink dog, green hag, treant', { weight: 1.3 }),
  band('centaur', 'forest', 'centaur trooper, druid, pegasus, unicorn, treant', { weight: 0.7 }),
  band('werewolf', 'forest castle', 'werewolf, wereboar, werebear, weretiger, wolf, dire wolf'),
];
