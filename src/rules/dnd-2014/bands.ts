/**
 * Which creatures would be found together, and in which presets. Written for this site: the System
 * Reference Document doesn't say where anything lives.
 */
import type { Band } from '../../engine/rules';
import { band } from '../dnd';

export const BANDS: readonly Band[] = [
  // Raiders and outlaws
  band('goblin-head', 'dungeon castle cave forest city mine underworld', 'goblin, hobgoblin, bugbear, worg, wolf', { weight: 1.5 }),
  band('orc-head', 'dungeon castle cave forest city mine volcano', 'orc, worg, ogre, ettin'),
  band('lizard-tongue', 'dungeon cave sewers mine volcano underworld', 'kobold, giant lizard, white dragon wyrmling, black dragon wyrmling, red dragon wyrmling'),
  band('bandit', 'dungeon castle cave forest temple city sewers mine docks', 'bandit, thug, scout, spy, bandit captain, mastiff, berserker, veteran', { weight: 1.5 }),
  band('hooded-assassin', 'castle dungeon city sewers docks ship', 'thug, spy, assassin, bandit captain, mage'),
  band('hyena-head', 'forest cave dungeon city', 'gnoll, hyena, giant hyena'),
  band('barbed-spear', 'forest cave', 'tribal warrior, scout, berserker, druid, wolf, mastiff'),
  band('guards', 'castle docks', 'guard, noble, knight, veteran, gladiator, priest, mastiff', { weight: 2 }),
  band('arena', 'labyrinth castle', 'gladiator, berserker, veteran, lion, tiger, giant scorpion'),
  // People who live below
  band('spider-face', 'cave dungeon mine underworld', 'drow, giant spider, giant wolf spider, drider, phase spider, mage'),
  band('dwarf-face', 'cave dungeon mine volcano underworld', 'duergar, ogre, animated armor, flesh golem, azer'),
  band('blindfold', 'cave labyrinth mine underworld', 'grimlock, swarm of bats, giant bat, medusa'),
  band('lizardman', 'forest cave city sewers docks underworld', 'lizardfolk, giant lizard, crocodile, giant crocodile, giant constrictor snake, black dragon wyrmling, young black dragon', { ground: 'water' }),
  // The sea, and those who live by it
  band('pirate-captain', 'ship docks', 'bandit, thug, scout, bandit captain, berserker, veteran, gladiator', { weight: 1.5 }),
  band('sea-creature', 'ship docks', 'sahuagin, merrow, giant crab, giant octopus, sea hag, chuul, water elemental', { weight: 1.5 }),
  band('shark-jaws', 'docks', 'reef shark, hunter shark, giant shark, killer whale, plesiosaurus, swarm of quippers', { ground: 'deep-water' }),
  band('sea-serpent', 'ship docks', 'dragon turtle, kraken, storm giant, water elemental, merfolk, sahuagin', { weight: 0.7 }),
  // Magic, and those who bargain with it
  band('warlock-hood', 'dungeon castle cave labyrinth temple crypt city sewers docks ship tower volcano underworld', 'cultist, cult fanatic, imp, quasit, shadow, hell hound, bearded devil, chain devil, mage', { weight: 1.5 }),
  band('wizard-staff', 'castle dungeon ship tower', 'mage, archmage, homunculus, flesh golem, animated armor, shield guardian, invisible stalker, quasit'),
  band('witch-face', 'forest cave city docks', 'green hag, sea hag, night hag, swarm of ravens, ogre, scout, will-o’-wisp'),
  band('domino-mask', 'castle labyrinth dungeon temple city sewers docks ship tower', 'doppelganger, spy, succubus, incubus, oni, rakshasa, lamia, assassin'),
  band('prayer', 'temple', 'acolyte, priest, cult fanatic, guard, knight, veteran, couatl', { weight: 1.7 }),
  band('book-pile', 'tower', 'homunculus, imp, pseudodragon, mage, flying sword, animated armor, shield guardian', { weight: 1.7 }),
  band('cage', 'tower', 'cockatrice, death dog, owlbear, giant toad, blink dog, gibbering mouther, phase spider, chimera', { weight: 0.8 }),
  // The dead
  band('skeleton', 'dungeon castle cave labyrinth temple crypt city sewers mine ship tower underworld', 'skeleton, warhorse skeleton, minotaur skeleton, zombie, ogre zombie, wight', { weight: 1.5 }),
  band('shambling-zombie', 'dungeon castle cave forest temple crypt city sewers mine docks ship underworld', 'ghoul, ghast, zombie, wight, wraith'),
  band('ghost', 'castle dungeon labyrinth forest temple crypt city mine docks ship tower underworld', 'shadow, specter, ghost, wraith, will-o’-wisp'),
  band('mummy-head', 'dungeon labyrinth temple crypt', 'mummy, mummy lord, giant scorpion, swarm of insects, skeleton, wraith'),
  band('vampire-dracula', 'castle dungeon crypt city sewers docks ship', 'vampire, vampire spawn, swarm of bats, swarm of rats, dire wolf, wraith, ghast'),
  band('crowned-skull', 'castle dungeon labyrinth forest temple crypt city tower underworld sewers ship', 'lich, mummy lord, wraith, wight, stone golem, iron golem, vampire'),
  band('robber', 'crypt temple', 'bandit, thug, scout, spy, bandit captain, doppelganger'),
  // Vermin and beasts
  band('rat', 'dungeon castle cave labyrinth temple crypt city sewers mine docks ship tower', 'giant rat, swarm of rats, rat, giant centipede, stirge'),
  band('rat', 'dungeon castle city sewers docks', 'wererat, giant rat, swarm of rats, thug, spy', { weight: 0.7 }),
  band('spider-alt', 'dungeon cave forest castle temple crypt city sewers mine tower underworld', 'giant wolf spider, giant spider, ettercap, phase spider, swarm of insects'),
  band('centipede', 'dungeon cave labyrinth crypt sewers mine volcano underworld', 'giant centipede, swarm of insects, giant fire beetle, giant scorpion, ankheg'),
  band('evil-bat', 'cave mine volcano underworld', 'stirge, giant bat, swarm of bats, darkmantle, cloaker'),
  band('bear-head', 'cave forest', 'black bear, brown bear, owlbear, polar bear, giant badger'),
  band('wolf-head', 'forest cave city', 'wolf, dire wolf, worg, winter wolf, werewolf', { weight: 1.5 }),
  band('boar-tusks', 'forest', 'boar, giant boar, wereboar, elk, giant elk, panther'),
  band('snake', 'forest labyrinth dungeon temple crypt city sewers', 'poisonous snake, giant poisonous snake, swarm of poisonous snakes, constrictor snake, giant constrictor snake, spirit naga'),
  band('lion', 'labyrinth city', 'lion, tiger, saber-toothed tiger, manticore, chimera'),
  band('toad-teeth', 'cave forest dungeon city sewers underworld', 'giant frog, giant toad, crocodile, giant crocodile, giant octopus', { ground: 'water' }),
  band('triceratops-head', 'forest', 'giant ape, triceratops, tyrannosaurus rex, elephant, mammoth, saber-toothed tiger', { weight: 0.7 }),
  // Things with no name for themselves
  band('slime', 'dungeon cave labyrinth castle temple crypt city sewers mine docks ship tower underworld', 'gray ooze, gelatinous cube, ochre jelly, black pudding'),
  band('mushrooms-cluster', 'cave forest dungeon sewers mine underworld', 'violet fungus, shrieker, shambling mound'),
  band('evil-tree', 'forest city', 'awakened shrub, awakened tree, shambling mound, treant'),
  band('tentacle-strike', 'cave dungeon sewers mine underworld', 'grick, gibbering mouther, otyugh, cloaker, roper, darkmantle, behir'),
  band('kraken-tentacle', 'cave dungeon temple city sewers mine docks ship underworld', 'chuul, merrow, giant octopus, aboleth, water elemental', { ground: 'water' }),
  band('worm-mouth', 'cave forest mine volcano underworld', 'purple worm, bulette, ankheg, remorhaz'),
  band('mimic-chest', 'dungeon castle labyrinth temple crypt city sewers docks ship tower', 'mimic, swarm of rats, swarm of insects', { weight: 0.6 }),
  band('claws', 'dungeon cave sewers mine underworld', 'rust monster, giant centipede, giant fire beetle', { weight: 0.6 }),
  band('medusa-head', 'labyrinth dungeon cave castle temple crypt city sewers mine tower volcano underworld', 'cockatrice, basilisk, medusa, gorgon'),
  band('minotaur', 'labyrinth dungeon underworld', 'minotaur, minotaur skeleton, gorgon, cultist', { weight: 2 }),
  band('greek-sphinx', 'labyrinth temple tower', 'gynosphinx, androsphinx, guardian naga'),
  band('harpy', 'forest cave castle city docks ship tower volcano', 'harpy, griffon, manticore, wyvern, chimera, roc'),
  band('hydra', 'cave forest dungeon temple city sewers', 'hydra, young black dragon, giant crocodile', { ground: 'water', weight: 0.7 }),
  // Giants and dragons
  band('troll', 'cave forest dungeon city mine volcano underworld', 'ogre, troll, ettin, hill giant, bugbear'),
  band('giant', 'castle cave city mine volcano underworld', 'fire giant, hell hound, hill giant, ogre, stone giant'),
  band('ice-golem', 'cave castle', 'frost giant, winter wolf, polar bear, ice mephit, young white dragon'),
  band('mountaintop', 'castle forest city', 'cloud giant, storm giant, stone giant, griffon, wyvern'),
  band('fire-breath', 'cave castle dungeon city mine volcano', 'red dragon wyrmling, young red dragon, adult red dragon, ancient red dragon, half-red dragon veteran, kobold, hell hound'),
  band('spiked-dragon-head', 'cave underworld', 'white dragon wyrmling, young white dragon, adult white dragon, ancient white dragon, ice mephit, winter wolf'),
  band('dragon-spiral', 'labyrinth dungeon temple tower', 'blue dragon wyrmling, young blue dragon, adult blue dragon, ancient blue dragon, animated armor'),
  band('dragon-breath', 'forest city', 'green dragon wyrmling, young green dragon, adult green dragon, ancient green dragon, ettercap'),
  band('double-dragon', 'forest cave dungeon sewers underworld', 'black dragon wyrmling, young black dragon, adult black dragon, ancient black dragon, lizardfolk', { ground: 'water' }),
  // What's been made, and what's been called here
  band('angel-outfit', 'castle labyrinth forest temple', 'pegasus, unicorn, couatl, deva, planetar, solar', { weight: 0.4 }),
  band('metal-golem-head', 'castle dungeon labyrinth temple crypt city tower', 'flying sword, animated armor, rug of smothering, shield guardian, clay golem, stone golem, iron golem'),
  band('gargoyle', 'castle dungeon labyrinth temple crypt city tower volcano', 'gargoyle, animated armor, stone golem, earth elemental'),
  band('imp-laugh', 'dungeon cave labyrinth forest temple city sewers mine docks tower volcano underworld', 'dretch, quasit, vrock, hezrou, glabrezu, nalfeshnee, marilith, balor'),
  band('devil-mask', 'dungeon castle labyrinth temple crypt tower volcano', 'lemure, imp, bearded devil, barbed devil, chain devil, bone devil, erinyes, horned devil, ice devil, pit fiend'),
  band('flame', 'dungeon cave castle mine tower volcano', 'magma mephit, magmin, azer, fire elemental, salamander, efreeti, hell hound'),
  band('rock-golem', 'cave dungeon labyrinth temple mine tower volcano underworld', 'dust mephit, gargoyle, earth elemental, xorn'),
  band('tornado', 'castle labyrinth city docks ship tower', 'dust mephit, invisible stalker, air elemental, djinni'),
  band('small-fire', 'volcano', 'steam mephit, magma mephit, magmin, giant fire beetle, fire elemental, salamander', { weight: 1.5 }),
  band('fire-ring', 'volcano', 'hell hound, nightmare, azer, salamander, efreeti, barbed devil, balor'),
  // The woods
  band('fairy-wings', 'forest', 'sprite, satyr, dryad, blink dog, green hag, treant', { weight: 1.3 }),
  band('centaur', 'forest', 'centaur, druid, pegasus, unicorn, treant', { weight: 0.7 }),
  band('werewolf', 'forest castle city docks', 'werewolf, wereboar, werebear, weretiger, wolf, dire wolf'),
];
