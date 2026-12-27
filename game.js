// The rules. No screens in here, so everything can be tested and tuned.
import { MOVES, PATS } from './moves.js';
import { HOUSE, YARD, nextHouse, yardCost, yardOpen, yardNew, walls, comfort, helps, layout, noYard, fromPieces, carveCost, yardText } from './homestead.js';
export { HOUSE, YARD, nextHouse, yardCost, yardOpen, yardNew, layout, carveCost, yardText };
export const GROUPS = { chest: 'Chest', back: 'Back', shoulders: 'Shoulders', arms: 'Arms', core: 'Core', legs: 'Legs', glutes: 'Glutes' };
export const STATS = { ...GROUPS, stamina: 'Stamina' };
const PAT_GROUPS = { squat: ['legs', 'glutes'], hinge: ['glutes', 'back'], push: ['chest', 'shoulders'], pull: ['back', 'arms'], arms: ['arms', 'shoulders'], core: ['core'], carry: ['core', 'back'] };
export const dayOf = t => { const d = new Date(t); return Math.floor((t - d.getTimezoneOffset() * 6e4) / 864e5); };
export const rng = seed => { let a = (seed * 2654435761) >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const FULL = 26;   // sets in a day before the body has had enough

// ---------- Growing ----------
export const need = l => l === 1 ? 14 : 26 + l * 9;                                   // muscle xp from level l to l+1
export const muscle = xp => { let l = 1; while (xp >= need(l)) { xp -= need(l); l++; } return { l, at: xp, of: need(l), f: xp / need(l) }; };
export const size = xp => { const m = muscle(xp); return Math.min(1, 1.04 * (1 - Math.exp(-(m.l - 1 + m.f) / 15))); };   // how big the muscle looks, 0..1
const step = l => 70 + l * 45;
export const heroLevel = xp => { let l = 1; while (xp >= step(l)) { xp -= step(l); l++; } return { l, at: xp, of: step(l), f: xp / step(l) }; };
export const TITLES = [[1, 'Skin and Bones'], [3, 'Scrapper'], [6, 'Raider'], [10, 'Shieldbearer'], [14, 'Berserker'], [19, 'Champion'], [25, 'Jarl'], [32, 'King’s Bane'], [40, 'Living Legend']];
export const title = l => TITLES.filter(t => l >= t[0]).at(-1)[1];

// ---------- Things to find and wear ----------
export const RARITY = [['Common', '#a9b4bd', 60], ['Fine', '#5fb7e8', 160], ['Epic', '#c47bff', 420], ['Legendary', '#ffb52e', 1100]];
const I = (slot, r, name, w) => ({ slot, r, name, w });
export const ITEMS = {
  club: I('weapon', 0, 'Knotted Club', { weapon: 'club' }), axe1: I('weapon', 0, 'Woodcutter’s Axe', { weapon: 'axe' }), sword1: I('weapon', 1, 'Raider’s Sword', { weapon: 'sword' }), hammer1: I('weapon', 1, 'Forge Hammer', { weapon: 'hammer' }), axe2: I('weapon', 2, 'Moonbite', { weapon: 'axe', weaponC: '#8fd6ff' }), great1: I('weapon', 2, 'Widowmaker', { weapon: 'greataxe', weaponC: '#c8b8a8' }), sword2: I('weapon', 3, 'Dawnbreaker', { weapon: 'sword', weaponC: '#ffd257' }), frost: I('weapon', 3, 'Winter’s Edge', { weapon: 'frost' }), great2: I('weapon', 3, 'Surtr’s Ember', { weapon: 'greataxe', weaponC: '#ff7a3a' }),
  cap: I('helm', 0, 'Leather Cap', { helm: 'cap' }), nasal: I('helm', 1, 'Iron Helm', { helm: 'nasal' }), wolf: I('helm', 1, 'Bear Hood', { helm: 'wolf', helmC: '#4a3626' }), horned: I('helm', 2, 'Horned Helm', { helm: 'horned' }), wolf2: I('helm', 2, 'White Bear Hood', { helm: 'wolf', helmC: '#e8eef2' }), gold: I('helm', 3, 'Golden Horns', { helm: 'horned', helmC: '#ffcb4f' }), crown: I('helm', 3, 'Jarl’s Crown', { helm: 'crown' }),
  tank: I('top', 0, 'Rough Tunic', { top: 'tank' }), tunic: I('top', 0, 'Short-Sleeve Tunic', { top: 'tunic' }), long: I('top', 1, 'Winter Tunic', { top: 'long' }), fur: I('top', 1, 'Bear Vest', { top: 'fur', topC: '#5b4734' }), mail: I('top', 2, 'Ringmail', { top: 'mail', topC: '#8d99a3' }), fur2: I('top', 2, 'White Bear Vest', { top: 'fur', topC: '#e3e6e4' }), mail2: I('top', 3, 'Golden Mail', { top: 'mail', topC: '#e6b048' }),
  trews: I('legs', 0, 'Wool Trousers', { legs: 'trousers' }), shorts: I('legs', 0, 'Training Shorts', { legs: 'shorts' }), baggy: I('legs', 1, 'Rus Trousers', { legs: 'baggy' }),
  shoes: I('boots', 0, 'Turnshoes', { boots: 'low' }), furb: I('boots', 1, 'Fur Boots', { boots: 'fur', bootsC: '#5a4330' }), high: I('boots', 1, 'Riding Boots', { boots: 'high', bootsC: '#2d211a' }), furw: I('boots', 2, 'Snowfox Boots', { boots: 'fur', bootsC: '#eef2f4' }),
  lbr: I('bracers', 0, 'Leather Bracers', { bracers: 'leather' }), sbr: I('bracers', 1, 'Iron Bracers', { bracers: 'steel', bracersC: '#a3afb8' }), gbr: I('bracers', 3, 'Oath Rings', { bracers: 'steel', bracersC: '#ffc64a' }),
  fpad: I('pads', 1, 'Bearskin Shoulders', { pads: 'fur' }), spad: I('pads', 2, 'Steel Shoulders', { pads: 'steel' }), wpad: I('pads', 2, 'White Bear Shoulders', { pads: 'fur', padsC: '#eef2f4' }), gpad: I('pads', 3, 'Sun Shoulders', { pads: 'steel', padsC: '#ffc64a' }),
  cloak: I('cloak', 1, 'Traveller’s Cloak', { cloak: 1 }), cloak2: I('cloak', 2, 'Fur Cloak', { cloak: 'fur' }), cloak3: I('cloak', 3, 'Cloak of the Fallen King', { cloak: 'fur', cloakC: '#3a2a68' }),
};
export const SLOTS = { weapon: 'Weapon', helm: 'Helm', top: 'Top', legs: 'Legs', boots: 'Boots', bracers: 'Bracers', pads: 'Shoulders', cloak: 'Cloak' };
export const DYEABLE = { top: 'topC', legs: 'legsC', cloak: 'cloakC' };
const itemPower = r => [3, 7, 13, 22][r];

export const PERKS = {
  last: ['Might', 'Last Stand', 'The final 3 reps of every set give double XP.', 2], heavy: ['Might', 'Heavy Hands', 'Your attacks hit 25% harder.', 4], titan: ['Might', 'Titan Blood', 'All muscle XP is up 15%.', 9], chain: ['Might', 'Battle Rhythm', 'Every third perfect timing in a row hits 60% harder.', 13],
  small: ['Grit', 'Small Fires', '5-minute workouts give 50% more XP. For the hard days.', 2], rest: ['Grit', 'Deep Rest', 'Rested muscles earn even more: +50% instead of +25%.', 5], wind: ['Grit', 'Second Wind', 'After your 8th set, every set gives 30% more XP.', 8], back: ['Grit', 'Homecoming', 'Coming back after 3 or more days away starts with a free chest.', 12],
  eye: ['Fortune', 'Raven’s Eye', 'Better odds of rare loot in every chest.', 3], path: ['Fortune', 'Pathfinder', 'Walks turn up finds more often.', 3], haggle: ['Fortune', 'Waste Nothing', 'Everything you make at the workshop costs 25% less.', 7], four: ['Fortune', 'Greedy Hands', 'Chests show 4 cards instead of 3.', 11],
};
// Once a skill is known, spare points sharpen it: twice, from these levels.
export const SHARP = [14, 26], RANKED = {
  last: r => `The final 3 reps of every set give ${['double', '2.2 times the', '2.4 times the'][r]} XP.`, heavy: r => `Your attacks hit ${[25, 32, 40][r]}% harder.`, titan: r => `All muscle XP is up ${[15, 18, 21][r]}%.`, chain: r => `Every third perfect timing in a row hits ${[60, 75, 90][r]}% harder.`,
  small: r => `5-minute workouts give ${[50, 60, 70][r]}% more XP. For the hard days.`, rest: r => `Rested muscles earn even more: +${[50, 57, 65][r]}% instead of +25%.`, wind: r => `After your 8th set, every set gives ${[30, 40, 50][r]}% more XP.`, back: r => `Coming back after 3 or more days away starts with a ${['free chest', 'better chest', 'better chest and supplies'][r]}.`,
  eye: r => `${['Better', 'Much better', 'The best'][r]} odds of rare loot in every chest.`, path: r => `Walks turn up something every ${[3, 2.5, 2][r]} minutes.`, haggle: r => `Everything you make at the workshop costs ${[25, 30, 35][r]}% less.`, four: r => `Chests show 4 cards instead of 3${['', ', and supplies are 25% bigger', ', and supplies are 50% bigger'][r]}.`,
};
// Three forks in the road. One of each pair at a time, and you can change your mind for free.
export const PATHS = {
  15: { bear: ['The Bear', '15 more health in every fight.'], raven: ['The Raven', 'Your timing is 8% more forgiving.'] },
  20: { road: ['The Long Road', 'Walks and sets push your hero’s work along twice as fast.'], pines: ['The Deep Pines', 'One more trip to the woods every day.'] },
  25: { wall: ['The Shield', 'You start every fight with your shield up. It stops the first hit.'], storm: ['The Storm', 'Breaking a guard gives you 8 strikes instead of 7.'] },
};
export const CAMP = { fire: ['Fire pit', [{ stone: 20, wood: 15 }, { stone: 90, iron: 6 }, { stone: 320, iron: 40 }], 'Burns longer, and jobs run longer.', ['Raised stones and a pot on a chain. The fire lasts longer, and so do jobs.', 'A great hearth with a stone back. You can feel it from the door.']], rack: ['Weight rack', [{ wood: 30, stone: 10 }, { wood: 120, iron: 10 }, { wood: 380, iron: 45 }], 'For the work you do together.', ['More to lift.', 'Every size you could want.']], banner: ['Banners', [{ wood: 25, hide: 8 }, { wood: 130, hide: 30 }], 'Your colours, where they can be seen.', ['A third one, by the statue’s place.']], boat: ['Longship', [{ wood: 1100, hide: 90, iron: 70 }], 'It rides at the far end of the dock.'], statue: ['Statue of you', [{ stone: 1600, iron: 90 }], 'As you are now. Mostly.'] };

export const campText = (k, l) => l && CAMP[k][3]?.[l - 1] || CAMP[k][2];
// Ten mountains around Banff, one road. Five bosses, with a smaller one (mini) guarding the way to each.
// The first four bosses are the settlers who burned your home. The fifth is the one who sent them.
export const REALMS = [
  { place: 'tunnel', name: 'Tunnel Mountain', m: 1692, mini: 1, foes: ['trapper'], kills: 1, boss: 'poacher', need: 44, line: 'Small hill, small man. Start here.' },
  { place: 'sulphur', name: 'Sulphur Mountain', m: 2451, foes: ['trapper', 'hound'], kills: 3, boss: 'hask', need: 135, line: 'His snares ring the hot springs. She stepped in one of them.' },
  { place: 'norquay', name: 'Mount Norquay', m: 2522, mini: 1, foes: ['hound', 'trapper', 'guard'], kills: 3, boss: 'scout', need: 215, line: 'She sees everyone who comes up the valley. She saw you leave for wood.' },
  { place: 'cascade', name: 'Cascade Mountain', m: 2998, foes: ['hound', 'guard'], kills: 4, boss: 'orm', need: 290, line: 'The settlers built their town under the falls. You can hear his kennels from the road.' },
  { place: 'rundle', name: 'Mount Rundle', m: 2948, mini: 1, foes: ['raider', 'draugr'], kills: 3, boss: 'keeper', need: 355, line: 'Their quarry woke something in the stone.' },
  { place: 'victoria', name: 'Mount Victoria', m: 3464, foes: ['torch', 'guard', 'icedraugr'], kills: 4, boss: 'sigrun', need: 420, line: 'She lit your house. Now she lives by the ice, where nothing burns.' },
  { place: 'babel', name: 'Mount Babel', m: 3101, mini: 1, foes: ['bogman', 'troll', 'draugr'], kills: 3, boss: 'mireking', need: 475, line: 'The drums under the lake never stop.' },
  { place: 'castle', name: 'Castle Mountain', m: 2766, foes: ['guard', 'torch', 'raider'], kills: 5, boss: 'vane', need: 550, line: 'The mountain is a fortress. Their captain made it his.' },
  { place: 'temple', name: 'Mount Temple', m: 3543, mini: 1, foes: ['emberman', 'draugr', 'troll'], kills: 4, boss: 'surtr', need: 615, line: 'The larches look like fire. Some of it is.' },
  { place: 'assiniboine', name: 'Mount Assiniboine', m: 3618, foes: ['icedraugr', 'emberman', 'troll'], kills: 5, boss: 'hrimgar', need: 685, line: 'The highest of them all. He gave the order.' },
];
// name, health, damage, guard, and combos. Each blow is [side, seconds until it lands, how hard, hesitation].
// Sides: l and r come from your left or right, o from overhead, x can't be parried, only dodged.
export const FOE = {
  trapper: ['Trapper', 160, 28, 4, [[['r', 1.05, 1]], [['r', 1, .8], ['l', .85, .8]], [['o', 1.15, 1.2]]]],
  hound: ['Houndsman', 170, 28, 4, [[['l', .95, .8], ['r', .75, .8]], [['r', .9, 1], ['o', .95, 1]], [['x', 1.25, 1.3]]]],
  guard: ['Camp Guard', 190, 30, 5, [[['r', .95, .9], ['l', .8, .9]], [['o', 1, 1.1, .3], ['r', .7, .8]], [['l', .9, .8], ['x', 1.05, 1.3]]]],
  torch: ['Torchbearer', 175, 30, 4, [[['r', .85, .8], ['l', .7, .7], ['r', .7, .8]], [['x', 1.1, 1.3]], [['o', .95, 1.1, .35], ['l', .7, .8]]]],
  raider: ['Raider', 190, 32, 5, [[['r', .85, .9], ['l', .7, .8]], [['l', .8, .8], ['r', .65, .8], ['o', .9, 1.1]], [['o', 1, 1.1, .4]]]],
  draugr: ['Draugr', 195, 32, 5, [[['o', 1.15, 1.2, .45]], [['r', 1, .9, .25], ['l', .75, .9]], [['x', 1.2, 1.4]]]],
  troll: ['Fen Troll', 220, 38, 6, [[['x', 1.3, 1.4]], [['r', 1.05, 1.1], ['o', 1.05, 1.3]], [['l', .95, 1, .4], ['r', .8, 1]]]],
  bogman: ['Bog Walker', 200, 32, 5, [[['l', 1, .9], ['l', .7, .8], ['r', .8, .9]], [['o', 1.05, 1.2, .4]], [['r', .85, .8], ['x', 1, 1.3]]]],
  icedraugr: ['Ice Draugr', 205, 34, 5, [[['r', .8, .9], ['l', .62, .8], ['o', .9, 1.1]], [['o', 1, 1.2, .5]], [['x', 1.1, 1.3], ['r', .75, .8]]]],
  emberman: ['Ember Guard', 220, 34, 6, [[['l', .8, .9], ['r', .62, .8], ['l', .62, .8]], [['x', 1, 1.4]], [['o', .95, 1.1, .45], ['r', .6, .9]]]],
  poacher: ['Skarl the Poacher', 185, 26, 4, [[['r', 1.1, .9]], [['r', 1.05, .8], ['l', .9, .8]], [['x', 1.3, 1.2]]]],
  scout: ['Ravna the Scout', 244, 31, 6, [[['r', .85, .8], ['l', .7, .8]], [['x', 1.05, 1.2], ['r', .8, .8]], [['l', .8, .8], ['r', .65, .8], ['o', .9, 1, .3]]]],
  hask: ['Hask the Trapper', 248, 27, 6, [[['r', 1, 1], ['l', .8, .9]], [['o', 1.05, 1.2, .35], ['r', .75, .9]], [['r', .85, .8], ['l', .7, .8], ['x', 1.1, 1.4]]]],
  orm: ['Orm, Master of Hounds', 233, 25, 8, [[['o', 1.1, 1.3, .45], ['x', 1.05, 1.4]], [['l', .85, .9], ['r', .7, .9], ['l', .65, .8]], [['x', 1.1, 1.4], ['o', .9, 1.2, .4]]]],
  sigrun: ['Sigrun the Torch', 227, 24, 7, [[['r', .75, .8], ['l', .58, .7], ['r', .58, .7], ['l', .58, .7]], [['o', .9, 1.1, .5], ['l', .6, .9]], [['x', .95, 1.3], ['r', .65, .8], ['o', .8, 1.1, .3]]]],
  vane: ['Captain Vane', 219, 22, 9, [[['r', .75, .9], ['l', .6, .8], ['o', .85, 1.2, .5]], [['l', .7, .8], ['x', .9, 1.4], ['r', .62, .9]], [['r', .7, .8, .35], ['l', .55, .8], ['r', .55, .8], ['l', .55, .8], ['x', 1, 1.5]]]],
  keeper: ['The Stone Keeper', 222, 24, 8, [[['x', 1.3, 1.5], ['o', 1, 1.2]], [['r', .95, 1.1, .5], ['l', .7, 1]], [['l', .8, .9], ['r', .65, .9], ['x', 1.05, 1.5, .4]]]],
  mireking: ['Grum, the Mire King', 217, 24, 8, [[['l', .85, 1], ['l', .62, .9], ['x', 1, 1.5]], [['o', 1, 1.3, .6], ['r', .62, .9]], [['r', .75, .9], ['l', .6, .9], ['r', .6, .9], ['o', .85, 1.2, .4]]]],
  hrimgar: ['Hrimgar, the Winter King', 229, 22, 10, [[['r', .7, .9], ['l', .55, .8], ['r', .55, .8], ['o', .8, 1.2, .5]], [['x', .95, 1.4], ['x', .9, 1.4]], [['o', .9, 1.2, .7], ['l', .52, .9], ['r', .52, .9]]]],
  surtr: ['Surtr, Lord of Embers', 210, 22, 9, [[['l', .68, .9], ['r', .52, .8], ['l', .52, .8], ['x', .9, 1.5]], [['o', .85, 1.2, .65], ['o', .7, 1.1]], [['r', .65, .8, .4], ['l', .5, .8], ['r', .5, .8], ['l', .5, .8], ['o', .8, 1.3, .5]]]],
};
// what he did, what he says when you turn up, and what happens after. {wolf} is your wolf's name.
export const BOSS_LINE = {
  poacher: ['He sold them the map to your door.', 'He runs. He leaves his boots. The hill is yours again.'], scout: ['She watched your house for a month before they came.', 'No one is watching the valley now.'],
  hask: ['He set the snare that held {wolf}.', 'His traps are at the bottom of the spring. One.'], orm: ['He loosed nine dogs on {wolf}. She put down six.', 'You open the kennels. Not one of them stays for him. Two.'], sigrun: ['She burned your home with everything in it.', 'You leave her torch in the river. Three.'], vane: ['He carries the axe your father built your house with.', 'You take your father’s axe home. Four. But he laughed at the end, and looked up at the white peak.'],
  keeper: ['A mountain that learned to hate.', 'The stone splits. The light runs back into the mountain.'], mireking: ['He has eaten three kings and kept one crown.', 'The drums stop. For the first time in years, frogs.'], hrimgar: ['He wanted the valley empty. He sent the settlers to empty it.', 'He bows his head. Behind him, the snow begins to melt. Five.'], surtr: ['He was old when the sun was young.', 'The fire goes out of the trees. They’re only gold.'],
};
export const TWISTS = [
  ['Blood Moon', 'Your attacks hit 20% harder today.', { dmg: 1.2 }], ['Arm Day at the Gates', 'Arm and shoulder reps give 50% more XP.', { group: ['arms', 'shoulders'] }], ['Earthshaker', 'Leg and glute reps give 50% more XP.', { group: ['legs', 'glutes'] }], ['War Drums', 'Get 12 perfect timings in a fight for 10 extra iron.', { perfect: 12 }],
  ['Iron Heart', 'Core and back reps give 50% more XP.', { group: ['core', 'back'] }], ['Golden Fog', 'Chests have better odds today.', { luck: 1 }], ['Berserk', 'The last 3 reps of every set give double XP.', { last: 1 }], ['Shield Wall', 'Chest and shoulder reps give 50% more XP.', { group: ['chest', 'shoulders'] }],
];
export const QUESTS = {
  any: ['Finish any workout', 1, { iron: 3 }], twelve: ['Finish 8 sets in one day', 8, { iron: 5 }], walk: ['Walk for 10 minutes', 10, { hide: 4, iron: 1 }], perfect: ['Get 15 perfect timings', 15, { iron: 3 }], legs: ['Do 2 sets for legs or hips', 2, { stone: 12 }], upper: ['Do 3 sets of push, pull or arms', 3, { wood: 14 }], core: ['Do 2 sets for core or carries', 2, { stone: 10 }], two: ['Do an exercise you haven’t done this week', 1, { iron: 3 }], build: ['Build 2 things at your base', 2, { stone: 10 }], fire: ['Put wood on the fire', 1, { food: 4 }], fight: ['Win a fight', 1, { iron: 3 }], woods: ['Bring something back from the woods', 1, { food: 3, hide: 2 }],
};

export const SIZES = { lb: { dumbbell: [5, 8, 10, 12, 15, 20, 25, 30, 35, 40, 45, 50], kettlebell: [10, 15, 18, 20, 26, 30, 35, 44, 53] }, kg: { dumbbell: [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24], kettlebell: [4, 6, 8, 10, 12, 16, 20, 24, 28] } };
const zero = o => Object.fromEntries(Object.keys(o).map(k => [k, 0]));

export const fresh = now => ({
  v: 3, made: false, born: now, name: '', frame: 0, grow: true, look: { skin: 1, hair: 4, hairColor: 2, beard: 2, face: 0, paint: 0, paintC: 1 },
  worn: { weapon: 'club', top: 'tank', legs: 'trews', boots: 'shoes' }, dye: { top: 7, legs: 5, cloak: 0 }, items: ['club', 'tank', 'trews', 'shoes'], xp: 0, mus: zero(STATS), perks: [], ranks: {}, paths: {}, traded: 0, camp: zero(CAMP),
  kinds: [], weights: { lb: { dumbbell: [], kettlebell: [] }, kg: { dumbbell: [], kettlebell: [] } }, unit: 'lb', pair: false, swings: false, pick: {}, reps: {}, ban: [], easy: {}, hist: {},
  wolf: 'Ash', mate: 'Birk', met: false, toured: false, story: 0, fell: [], tries: {}, realm: 0, slain: 0, wounds: {}, ready: null, bosses: 0, luck: 0, spin: 0, goal: 3, days: [], trained: {}, quests: { day: -1, ids: [], at: {}, paid: [] }, week: { id: -1, paid: false }, bought: [], notes: '', set: { sound: true, music: true, voice: true, buzz: true, pace: 1, rest: 35, gentle: false }, job: null, craft: { drill: 0, work: 0, hunt: 0, quarry: 0, search: 0 }, keeps: [], road: 2, bag: { wood: 0, stone: 0, food: 0, hide: 0, iron: 0 }, tools: { axe: 1, spear: 1, pick: 1 }, traps: [], trips: { day: -1, n: 0 }, shamed: false, felled: 0, house: 0, yard: noYard(), carved: 0, fuel: 0, fed: 0, salvaged: false, oath: 0, kept: 0, done: 0, eased: -1, restedOn: -1, skirm: -1, fresh: 0, steps: [], known: [], stars: [], walk: null, hurt: { day: -1, ids: [] }, seen: null, owed: 0, spoils: false, prize: null, losses: {},
});

// Only known, sensible values get through, so a damaged or hand-edited save can never break the page.
export function clean(raw, now) {
  if (!raw || typeof raw !== 'object') return null; if (raw.v !== 3) return fromOld(raw, now);
  const s = fresh(now), num = (x, lo, hi, d) => Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d, int = (x, lo, hi, d) => Math.round(num(x, lo, hi, d)), text = (x, n) => typeof x === 'string' ? x.slice(0, n) : '', list = (x, ok, n = 99) => Array.isArray(x) ? [...new Set(x.filter(ok))].slice(0, n) : [], has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
  s.made = !!raw.made; s.born = num(raw.born, 0, now, now); s.name = text(raw.name, 16); s.wolf = text(raw.wolf, 16) || 'Ash'; s.mate = text(raw.mate, 16) || 'Birk'; s.met = !!raw.met; s.toured = !!raw.toured; s.story = int(raw.story, 0, 2, 0); for (const k of Object.keys(FOE)) if (raw.tries?.[k] > 0) s.tries[k] = int(raw.tries[k], 0, 9999, 0); s.frame = raw.frame ? 1 : 0; s.grow = raw.grow !== false;
  for (const [k, m] of Object.entries({ skin: 5, hair: 8, hairColor: 7, beard: 5, face: 3, paint: 4, paintC: 7 })) s.look[k] = int(raw.look?.[k], 0, m, s.look[k]);
  s.items = [...new Set([...s.items, ...list(raw.items, k => has(ITEMS, k))])]; s.worn = {}; for (const k of Object.keys(SLOTS)) { const w = raw.worn?.[k]; if (has(ITEMS, w) && ITEMS[w].slot === k && s.items.includes(w)) s.worn[k] = w; } for (const k of Object.keys(s.dye)) s.dye[k] = int(raw.dye?.[k], 0, 7, s.dye[k]);
  s.xp = num(raw.xp, 0, 1e7, 0); for (const k of Object.keys(s.mus)) s.mus[k] = num(raw.mus?.[k], 0, 1e6, 0); s.perks = list(raw.perks, k => has(PERKS, k)); for (const k of s.perks) if (raw.ranks?.[k] > 0) s.ranks[k] = int(raw.ranks[k], 0, 2, 0); s.traded = int(raw.traded, 0, 9999, 0); for (const l of Object.keys(PATHS)) if (has(PATHS[l], raw.paths?.[l])) s.paths[l] = raw.paths[l]; for (const k of Object.keys(CAMP)) s.camp[k] = int(raw.camp?.[k], 0, CAMP[k][1].length, 0);
  s.kinds = list(raw.kinds, k => k === 'dumbbell' || k === 'kettlebell'); s.unit = raw.unit === 'kg' ? 'kg' : 'lb'; for (const u of ['lb', 'kg']) for (const k of ['dumbbell', 'kettlebell']) s.weights[u][k] = list(raw.weights?.[u]?.[k], n => Number.isFinite(n) && n > 0 && n <= 200, 30).sort((a, b) => a - b);
  s.pair = !!raw.pair; s.swings = !!raw.swings; for (const id of Object.keys(MOVES)) { if (has(raw.pick || {}, id)) s.pick[id] = int(raw.pick[id], 0, 60, 0); if (has(raw.reps || {}, id)) s.reps[id] = int(raw.reps[id], 3, 90, MOVES[id].n || MOVES[id].s); if (raw.easy?.[id]) s.easy[id] = true; const h = raw.hist?.[id]; if (h) s.hist[id] = { sets: int(h.sets, 0, 1e6, 0), best: num(h.best, 0, 200, 0), unit: h.unit === 'kg' ? 'kg' : 'lb', day: int(h.day, 0, 1e6, 0) }; }
  s.ban = list(raw.ban, k => has(MOVES, k)); const old = raw.story === undefined; const road = raw.road === 2, beaten = old || road ? [] : [...['hask', 'orm', 'sigrun', 'vane', 'keeper', 'mireking', 'hrimgar', 'surtr'].slice(0, int(raw.realm, 0, 8, 0)), ...(Array.isArray(raw.fell) ? raw.fell : [])]; s.realm = road ? int(raw.realm, 0, 9999, 0) : 0; s.slain = road ? int(raw.slain, 0, 9999, 0) : 0;   // saves from before the settlers start that road at its beginning, as strong as they are
  for (const k of Object.keys(FOE)) if (raw.wounds?.[k] > 0) s.wounds[k] = num(raw.wounds[k], 0, 999, 0); s.fell = list(road ? raw.fell : beaten, k => LOOP(s.realm).some(r => r.boss === k)); advance(s);
  if (!road) { s.story = 0; if (raw.camp?.house) { s.bag.wood = 60 * int(raw.camp.house, 0, 2, 0); s.bag.stone = 60 * int(raw.camp.house, 0, 2, 0); } }   // the old house burned down in the new story, so its price comes back
  else { for (const k of Object.keys(s.bag)) s.bag[k] = int(raw.bag?.[k], 0, 99999, 0); if (raw.house === undefined) { const o = fromPieces(raw.base); s.house = o.house; stash(s, o.back); } else { s.house = int(raw.house, 0, HOUSE.length - 1, 0); s.carved = int(raw.carved, 0, 9999, 0); for (const k of Object.keys(YARD)) s.yard[k] = int(raw.yard?.[k], 0, YARD[k].cost.length, 0); } s.fuel = num(raw.fuel, 0, now + 48 * HR, 0); s.fed = num(raw.fed, 0, now + 48 * HR, 0); s.salvaged = !!raw.salvaged; s.oath = num(raw.oath, 0, now, 0); s.kept = int(raw.kept, 0, 9999, 0); s.done = num(raw.done, 0, now, 0); s.eased = int(raw.eased, -1, 1e6, -1); s.restedOn = int(raw.restedOn, -1, 1e6, -1); s.skirm = int(raw.skirm, -1, 1e6, -1); s.fresh = num(raw.fresh, 0, .5, 0); s.steps = list(raw.steps, k => has(STEPS, k)); s.stars = list(raw.stars, k => has(FOE, k)); } s.ready = readyOk(raw.ready); s.bosses = int(raw.bosses, 0, 9999, 0); s.luck = int(raw.luck, 0, 99, 0); s.spin = int(raw.spin, 0, 1e6, 0); s.goal = int(raw.goal, 2, 5, 3);
  s.days = (Array.isArray(raw.days) ? raw.days : []).filter(d => Number.isInteger(d?.d)).slice(-400).map(d => ({ d: d.d, sets: Object.fromEntries(Object.keys(PATS).map(k => [k, int(d.sets?.[k], 0, 99, 0)])), rest: !!d.rest, min: num(d.min, 0, 999, 0), walk: num(d.walk, 0, 999, 0), xp: num(d.xp, 0, 1e6, 0), feel: ['Fun', 'Fine', 'A chore'].includes(d.feel) ? d.feel : '', opens: int(d.opens, 0, 999, 0), hurt: int(d.hurt, 0, 99, 0) }));
  for (const k of Object.keys(GROUPS)) if (Number.isFinite(raw.trained?.[k])) s.trained[k] = raw.trained[k];
  const q = raw.quests; if (q && Number.isInteger(q.day)) { s.quests = { day: q.day, ids: list(q.ids, k => has(QUESTS, k), 3), at: {}, paid: list(q.paid, k => has(QUESTS, k)) }; for (const k of s.quests.ids) s.quests.at[k] = num(q.at?.[k], 0, 999, 0); }
  s.week = { id: int(raw.week?.id, -1, 1e6, -1), paid: !!raw.week?.paid }; s.bought = list(raw.bought, x => typeof x === 'string' && x.length < 40, 20); s.notes = text(raw.notes, 8000); for (const k of ['sound', 'music', 'voice', 'buzz']) s.set[k] = raw.set?.[k] !== false; s.set.pace = num(raw.set?.pace, .7, 1.4, 1); s.set.rest = int(raw.set?.rest, 15, 90, 35); s.set.gentle = !!raw.set?.gentle;
  if (has(JOBS, raw.job?.id) && Number.isFinite(raw.job.from) && raw.job.from <= now) s.job = { id: raw.job.id, from: raw.job.from, boost: num(raw.job.boost, 0, 99, 0), at: num(raw.job.at, 0, now, raw.job.from) }; for (const k of Object.keys(JOBS)) s.craft[k] = num(raw.craft?.[k], 0, 1e5, 0); s.keeps = list(raw.keeps, k => has(KEEPS, k));
  if (Number.isFinite(raw.walk?.from) && raw.walk.from <= now) s.walk = { from: raw.walk.from, goal: int(raw.walk.goal, 5, 90, 20), dist: num(raw.walk.dist, 0, 1e5, 0) }; if (Number.isInteger(raw.hurt?.day)) s.hurt = { day: raw.hurt.day, ids: list(raw.hurt.ids, k => has(MOVES, k)) }; s.seen = Number.isInteger(raw.seen) ? raw.seen : null; s.owed = int(raw.owed, 0, 3, 0); s.spoils = !!raw.spoils; if (raw.prize && typeof raw.prize === 'object') s.prize = { luck: int(raw.prize.luck, 0, 1, 0), slots: list(raw.prize.slots, k => has(SLOTS, k)) }; for (const k of Object.keys(FOE)) if (raw.losses?.[k] > 0) s.losses[k] = int(raw.losses[k], 0, 99, 0);
  for (const k of Object.keys(TOOLS)) s.tools[k] = int(raw.tools?.[k], 1, TOOLS[k].length, 1); s.traps = (Array.isArray(raw.traps) ? raw.traps : []).filter(t => Number.isFinite(t) && t > 0 && t <= now).slice(0, 4); if (Number.isInteger(raw.trips?.day)) s.trips = { day: raw.trips.day, n: int(raw.trips.n, 0, 99, 0) };
  s.felled = int(raw.felled, 0, 1e6, 0); s.known = Object.keys(ABLE).filter(k => Array.isArray(raw.known) ? raw.known.includes(k) : hasTrained(s) || s.slain > 0 || beatenCount(s) > 0);   // sagas from before this keep everything
  s.shamed = raw.shamed === undefined ? s.slain > 0 || s.realm > 0 || s.fell.length > 0 : !!raw.shamed; if (unmet(s)) s.steps = s.steps.filter(k => k !== 'face'); if (raw.coins > 0) cash(s, num(raw.coins, 0, 1e7, 0));   // coins are gone; old ones are traded for supplies
  return s;
}
const cash = (s, n) => stash(s, { iron: Math.min(120, Math.round(n / 14)), hide: Math.min(120, Math.round(n / 18)), wood: Math.min(400, Math.round(n / 4)), stone: Math.min(300, Math.round(n / 6)) });
// Version one's progress becomes a head start.
function fromOld(o, now) {
  if (o.v !== 1) return null; const s = fresh(now), base = clean({ v: 3, kinds: o.gear, weights: o.weights, unit: o.unit, pair: o.pair, swings: o.swings, pick: o.pick, ban: o.ban, notes: o.notes, hist: o.hist, look: { skin: 1, hair: 4, hairColor: 2, beard: o.look?.beard === false ? 0 : 2 } }, now); Object.assign(s, base);
  const p = o.pow || {}, m = Math.min(400, +p.might || 0), l = Math.min(400, +p.legs || 0), g = Math.min(400, +p.grit || 0); s.mus = { chest: m * 2, back: m * 2, shoulders: m * 2, arms: m * 2, core: g * 4, legs: l * 3, glutes: l * 3, stamina: l }; for (const k in s.mus) if (!Number.isFinite(s.mus[k])) s.mus[k] = 0; s.xp = Object.values(s.mus).reduce((a, b) => a + b, 0); cash(s, Math.min(600, (Number.isFinite(o.total) ? o.total : 0) * 20)); return s;
}

// ---------- Reading the state ----------
export const level = s => heroLevel(s.xp).l;
export const gearPower = s => Object.values(s.worn).reduce((n, k) => n + itemPower(ITEMS[k].r), 0);
export const power = s => Math.round(s.house + level(s) * 8 + Object.keys(GROUPS).reduce((n, k) => n + (muscle(s.mus[k]).l - 1) * 2, 0) + (muscle(s.mus.stamina).l - 1) * 2 + gearPower(s));
export const points = s => Math.max(0, level(s) - 1 - s.perks.length - Object.values(s.ranks).reduce((a, b) => a + b, 0) - Object.keys(s.paths).length - s.traded);
export const perk = (s, k) => s.perks.includes(k), rank = (s, k) => s.ranks[k] || 0, path = (s, k) => Object.values(s.paths).includes(k);
// What a point could buy right now. No dot and no "new point" unless there's something here.
export const canLearn = (s, k) => points(s) > 0 && !perk(s, k) && level(s) >= PERKS[k][3], canSharpen = (s, k) => points(s) > 0 && perk(s, k) && rank(s, k) < 2 && level(s) >= SHARP[rank(s, k)], canPath = (s, l) => level(s) >= +l && (!!s.paths[l] || points(s) > 0);
export const nextUnlock = s => Math.min(...[...Object.entries(PERKS).filter(([k]) => !perk(s, k)).map(([, x]) => x[3]), ...s.perks.filter(k => rank(s, k) < 2).map(k => SHARP[rank(s, k)]), ...Object.keys(PATHS).filter(l => !s.paths[l]).map(Number)].filter(l => l > level(s)));   // Infinity when there's nothing left to learn
export const spendable = s => points(s) > 0 && (Object.keys(PERKS).some(k => canLearn(s, k) || canSharpen(s, k)) || Object.keys(PATHS).some(l => !s.paths[l] && canPath(s, l)));
export const learn = (s, k) => canLearn(s, k) && !!s.perks.push(k), hone = (s, k) => canSharpen(s, k) && !!(s.ranks[k] = rank(s, k) + 1), choosePath = (s, l, k) => !!PATHS[l]?.[k] && s.paths[l] !== k && canPath(s, l) && !!(s.paths[l] = k);
// Everything mastered? Spare points still buy something. No dot for this one, it's never urgent.
export const TRADE = { wood: 25, stone: 20, iron: 8, food: 6 }, mastered = s => nextUnlock(s) === Infinity && !spendable(s), trade = s => mastered(s) && points(s) > 0 && (s.traded++, stash(s, TRADE), true);
export const perkText = (s, k, r = rank(s, k)) => RANKED[k](r);
export const sizes = s => Object.fromEntries(Object.keys(GROUPS).map(k => [k, s.grow ? size(s.mus[k]) : .3]));
// Everyone starts starving. This fades as the muscles fill in, and is gone after a week or two of training.
export const thin = (s, m = sizes(s)) => { const a = Object.values(m).reduce((x, y) => x + y, 0) / 7; return s.grow ? Math.max(0, 1 - a / .26) : 0; };
export const wear = (s, dyes) => { const w = { boots: 0 }; for (const [slot, id] of Object.entries(s.worn)) { Object.assign(w, ITEMS[id].w); const c = DYEABLE[slot]; if (c && !ITEMS[id].w[c]) w[c] = dyes[s.dye[slot]]; } return w; };
export const today = (s, d) => { let e = s.days.at(-1); if (!e || e.d !== d) s.days.push(e = { d, sets: zero(PATS), min: 0, walk: 0, xp: 0, feel: '', opens: 0, hurt: 0 }); return e; };
export const setsToday = (s, d) => { const e = s.days.at(-1); return e?.d === d ? Object.values(e.sets).reduce((a, b) => a + b, 0) : 0; };
export const full = (s, d) => setsToday(s, d) >= FULL;
export const active = e => e.walk >= 5 || Object.values(e.sets).some(Boolean);
export const weekOf = d => Math.floor((d + 3) / 7);
export const weekDays = (s, d) => s.days.filter(e => weekOf(e.d) === weekOf(d) && active(e)).length;
export const weekSets = (s, d) => { const o = zero(PATS); for (const e of s.days) if (e.d > d - 7) for (const k in o) o[k] += e.sets[k]; return o; };
export const rested = (s, g, t) => s.trained[g] != null && t - s.trained[g] > 40 * 36e5;
// Realms repeat after the last one, each time round a bit stronger.
const N = REALMS.length, realmNo = n => { const r = REALMS[n % N], again = Math.floor(n / N); return { ...r, n, again, name: r.name + (again ? ' ' + 'I'.repeat(Math.min(3, again + 1)) : ''), need: r.need + again * 600 }; };
const LOOP = n => { const a = Math.floor(n / N) * N; return REALMS.map((_, i) => realmNo(a + i)); };
function advance(s) { while (s.fell.includes(realmNo(s.realm).boss)) { s.realm++; if (s.realm % N === 0) s.fell = []; } }
export const realm = s => realmNo(s.realm);
export const chapter = s => LOOP(s.realm);   // the ten on the map right now
export const foeAt = (s, n = 0) => { const r = realm(s), id = r.foes[(s.slain + n + s.spin) % r.foes.length], from = s.realm ? realmNo(s.realm - 1).need : 24; return { id, name: (r.again ? 'Elder ' : '') + FOE[id][0], hp: FOE[id][1] + r.again * 8, need: Math.round(from + (r.need - from) * Math.min(.85, .2 + .65 * s.slain / r.kills)) }; };
export const bossAt = (s, id) => { const r = chapter(s).find(x => x.boss === id) || realm(s), f = t => t.replaceAll('{wolf}', s.wolf); return { id: r.boss, n: r.n, place: r.place, where: r.name, name: FOE[r.boss][0] + (r.again ? ', risen' : ''), hp: FOE[r.boss][1] + r.again * 10, need: r.need, mini: !!r.mini, m: r.m, line: f(BOSS_LINE[r.boss][0]), win: f(BOSS_LINE[r.boss][1]) }; };
export const bossOf = s => bossAt(s, realm(s).boss);
export const bossOpen = s => power(s) >= fairPower(s, realm(s).boss);   // strong enough for a fair fight, straight after a workout. You can always try sooner.
// How a fight will feel. Not a guess from Power: the fight is played out a few hundred times by an average player, with what you carry right now.
export const FEEL = [[.05, 'Hopeless', 'A hit or two will finish you.'], [.32, 'Brutal', 'You’d have to be nearly perfect.'], [.68, 'Fair fight', 'About even. Good timing wins it.'], [.92, 'Winnable', 'You can afford a few mistakes.'], [2, 'Yours', 'You’re simply stronger now.']];
export const AVERAGE = [.078, .1];   // how much their timing varies, in seconds, and how often they lapse. A guess until real players say otherwise.
const bell = r => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(6.283 * r()), hitRing = (D, p, r) => !p || r() < p[1] ? 0 : judge(bell(r) * p[0], D.win);
export function playOut(D, p, r) {   // one whole fight, start to finish. p: a player, or null for someone who never taps
  let secs = 3, n = 0;
  while (n++ < 90) {
    for (const b of foeTurn(D, r)) { secs += b.per + b.hold + .25; const dodge = b.side === 'x' || r() < .2, safe = b.side === 'l' ? 'r' : 'l', act = !p || r() < p[1] ? null : dodge ? r() < p[1] * .7 && b.side !== 'x' && b.side !== 'o' ? b.side : safe : 'parry', sd = p?.[0] * (b.hold ? 1.25 : 1), o = defend(D, b, act, act ? bell(r) * sd - (dodge ? .08 : 0) : null);
      if (o.down) { if (D.risen) break; secs += 3; let up = true; while (up && D.me <= 0) up = rise(D, hitRing(D, p, r)); if (!up) break; } if (o.broke) break; }
    if (D.me <= 0) break; opening(D); secs += .9; while (D.left > 0 && D.hp > 0) { const k = D.c.shield && D.me < 60 ? 'shield' : D.c.swift ? 'swift' : D.c.heavy ? 'heavy' : D.c.shield ? 'shield' : 'jab'; secs += strikeTime(D) + .2; attack(D, k, hitRing(D, p, r)); } if (D.hp <= 0) break; secs += .5;
  }
  D.secs = secs; return D;
}
const known = new Map();
export function chance(s, c, boss, tw = {}, free = false, need = 0, pw = 0, n = 300) {   // 0 to 1. Same fight in, same answer out.
  const D0 = duel(s, c, boss, tw, free, need, pw), key = JSON.stringify([D0, n]); if (known.has(key)) return known.get(key); if (known.size > 400) known.clear();
  const r = rng(11); let w = 0; for (let i = 0; i < n; i++) if (playOut({ ...D0, foe: D0.foe, c: { ...D0.c } }, AVERAGE, r).hp <= 0) w++; known.set(key, w / n); return w / n;
}
export const feel = p => { const i = FEEL.findIndex(f => p < f[0]); return { p, i, name: FEEL[i][1], text: FEEL[i][2] }; };
// The Power where this boss is a long shot, even, and mostly yours, going in straight after a 15-minute workout.
export const PACKED = { heavy: 3, swift: 3, shield: 3, edge: .1 }, marked = new Map();
const markAt = (s, id, p) => {
  const b = bossAt(s, id), key = [p, id, b.need, b.hp, health(s), learned(s, id), s.set.gentle, s.ranks.heavy, s.ranks.chain, perk(s, 'heavy'), perk(s, 'chain'), JSON.stringify(s.paths)].join(); if (marked.has(key)) return marked.get(key); if (marked.size > 400) marked.clear();
  let lo = b.need * .3, hi = b.need * 2.4; for (let i = 0; i < 8; i++) { const m = (lo + hi) / 2; chance(s, PACKED, id, {}, true, 0, m, 160) < p ? lo = m : hi = m; } marked.set(key, Math.round(hi)); return Math.round(hi);
};
export const marks = (s, id) => [.2, .5, .9].map(p => markAt(s, id, p)), fairPower = (s, id) => markAt(s, id, .5);
// Roughly how many 15-minute workouts until you reach a Power, from what your recent ones gave you.
export function workoutsTo(s, need) {
  if (power(s) >= need) return 0; const e = s.days.filter(x => x.min >= 4 && x.xp > 60).slice(-5), per = e.length ? Math.max(250, Math.min(900, e.reduce((a, x) => a + x.xp * 15 / Math.max(8, x.min), 0) / e.length)) : 480;
  const t = { ...s, mus: { ...s.mus }, xp: s.xp }; let n = 0; while (power(t) < need && n < 200) { n++; t.xp += per; for (const k of Object.keys(GROUPS)) t.mus[k] += per / 7; } return n;
}
export const twist = (s, d) => { const t = TWISTS[(Math.floor(rng(d)() * TWISTS.length) + s.spin) % TWISTS.length]; return { name: t[0], text: t[1], ...t[2] }; };

// ---------- Weights ----------
export const allSizes = s => s.kinds.flatMap(k => s.weights[s.unit][k].map(w => ({ k, w }))).sort((a, b) => a.w - b.w || (a.k > b.k ? 1 : -1));
export function load(s, id) {   // the suggested weight, and what happens without one
  const m = MOVES[id]; if (!m.tier) return { m, name: m.name, kind: null }; let a = allSizes(s).filter(x => !m.only || x.k === m.only); if (m.hold === 'pair' && a.some(x => x.k === 'dumbbell')) a = a.filter(x => x.k === 'dumbbell');
  if (!a.length || s.easy[id] === 'none') return { m, name: m.bare || m.name, kind: m.bag ? 'bag' : null };
  const cap = (s.unit === 'kg' ? [4, 8, 12] : [8, 15, 25])[m.tier - 1]; let i = s.pick[id]; if (i == null) { i = 0; a.forEach((x, n) => { if (x.w <= cap) i = n; }); } i = Math.min(i, a.length - 1);
  return { m, name: m.name, kind: a[i].k, w: a[i].w, i, last: a.length - 1, two: m.hold === 'pair' && s.pair && a[i].k === 'dumbbell' };
}
export const weightText = (s, l) => l.w ? `${l.two ? '2 × ' : ''}${l.w} ${s.unit}` : l.kind === 'bag' ? 'Loaded backpack' : 'Bodyweight';
export const target = (s, id) => { const m = MOVES[id], n = s.reps[id] ?? (m.n || m.s); return s.easy[id] ? Math.max(3, Math.round(n * .6)) : n; };
export function rate(s, id, v) {   // -1 too hard, 0 right, 1 too easy: add reps first, then weight
  const m = MOVES[id], b = m.n || m.s, l = load(s, id), up = m.s ? 5 : 2, now = s.reps[id] ?? b;
  if (v > 0) { if (s.easy[id]) { delete s.easy[id]; return 'Next time: the full version.'; } if (now + up <= b + up * 2 || !l.w || l.i >= l.last) { s.reps[id] = Math.min(m.s ? 90 : 30, now + up); return `Next time: ${s.reps[id]}${m.s ? ' seconds' : ' reps'}.`; } s.pick[id] = l.i + 1; s.reps[id] = b; const n = load(s, id); return `Stronger. Next time: ${weightText(s, n)}.`; }
  if (v < 0) { if (now > b) s.reps[id] = b; else if (l.w && l.i > 0) s.pick[id] = l.i - 1; else s.easy[id] = true; return 'Next time will be lighter.'; } return 'Good. Same again next time.';
}
export const bump = (s, id, d) => { const l = load(s, id); if (l.w) s.pick[id] = Math.max(0, Math.min(l.last, l.i + d)); };

// ---------- Building a workout ----------
export const allowed = (s, id, d) => { const m = MOVES[id]; return !s.ban.includes(id) && !(s.hurt.day === d && s.hurt.ids.some(h => h === id || MOVES[h].pat === m.pat)) && !(m.only && !(s.kinds.includes(m.only) && s.weights[s.unit][m.only].length && s.swings)); };
const secs = (s, id) => { const m = MOVES[id], n = target(s, id) * (m.side ? 2 : 1); return m.s ? n : n * m.dur / s.set.pace; };
export function choose(s, pat, d, used = [], r = Math.random) {   // prefer something not done lately
  const a = Object.keys(MOVES).filter(id => MOVES[id].pat === pat && allowed(s, id, d) && !used.includes(id)); if (!a.length) return null;
  const age = id => s.hist[id] ? Math.min(12, d - s.hist[id].day) : 7; return a.map(id => [age(id) + r() * 5 - (s.hist[id] ? 0 : level(s) < 3 && ['halo', 'crawl', 'pullover', 'waiter', 'side', 'stagger', 'pushpress', 'revcurl'].includes(id) ? 6 : 0), id]).sort((x, y) => y[0] - x[0])[0][1];
}
export function plan(s, min, d, r = Math.random) {
  const wk = weekSets(s, d), order = Object.keys(PATS).map(k => [wk[k] * (k === 'arms' || k === 'carry' ? 1.35 : 1) + (k === 'arms' ? 1.5 : k === 'carry' ? 1.2 : 0) + r() * .9 + (s.days.some(e => e.d === d - 1 && e.sets[k]) ? 9 : 0), k]).sort((a, b) => a[0] - b[0]).map(x => x[1]), k = min <= 5 ? 4 : min <= 15 ? 5 : 7, ids = []; for (const p of order) { if (ids.length >= k) break; const id = choose(s, p, d, ids, r); if (id) ids.push(id); }
  // never train the same area back to back
  for (let i = 1; i < ids.length; i++) { const up = x => ['push', 'pull', 'arms'].includes(MOVES[x].pat); if (up(ids[i]) && up(ids[i - 1])) { const j = ids.findIndex((x, n) => n > i && !up(x)); if (j > 0) [ids[i], ids[j]] = [ids[j], ids[i]]; } }
  const warm = min <= 5 ? 24 : 45; let t = warm; const out = []; if (!ids.length) return { warm, sets: [], min };
  for (let i = 0; i < 40; i++) { const id = ids[i % ids.length], c = secs(s, id) + 8 + s.set.rest; if (out.length >= 3 && t + c * .6 > min * 60) break; t += c; out.push(id); } return { warm, sets: out, min, secs: t };
}

// ---------- Earning ----------
export function repGain(s, id, i, n, o) {   // xp from one rep (or one tick of a hold). o: { now, twist, min, done }
  const m = MOVES[id], out = {}, unit = m.s ? .34 : m.side ? .62 : 1, late = n - i <= 3 && !m.s; let k = 1; if (late && (perk(s, 'last') || o.twist?.last)) k *= perk(s, 'last') ? [2, 2.2, 2.4][rank(s, 'last')] : 2; if (perk(s, 'titan')) k *= [1.15, 1.18, 1.21][rank(s, 'titan')]; if (o.min <= 5 && perk(s, 'small')) k *= [1.5, 1.6, 1.7][rank(s, 'small')]; if (o.done >= 8 && perk(s, 'wind')) k *= [1.3, 1.4, 1.5][rank(s, 'wind')]; k *= o.done < 6 ? 1.2 : o.done < 12 ? .65 : .25; if (o.fresh) k *= 1 + o.fresh; if (o.tired) k *= .25;
  for (const [g, v] of Object.entries(m.gain)) out[g] = v * unit * k * (rested(s, g, o.now) ? perk(s, 'rest') ? [1.5, 1.57, 1.65][rank(s, 'rest')] : 1.25 : 1) * (o.twist?.group?.includes(g) ? 1.5 : 1); return out;
}
export function gain(s, o) {   // adds xp, says what levelled up
  const ups = [], l0 = level(s); let sum = 0; for (const [g, v] of Object.entries(o)) { const a = muscle(s.mus[g]).l; s.mus[g] += v; sum += v; const b = muscle(s.mus[g]).l; if (b > a) ups.push([g, b]); } s.xp += sum; return { ups, sum, hero: level(s) > l0 ? level(s) : 0 };
}
export function logSet(s, id, d, now) { const m = MOVES[id], e = today(s, d), l = load(s, id), h = s.hist[id] || { sets: 0, best: 0, unit: s.unit, day: 0 }, novel = d - h.day > 6; e.sets[m.pat]++; h.sets++; if (l.w && l.w > h.best) { h.best = l.w; h.unit = s.unit; } h.day = d; s.hist[id] = h; s.bag.wood += 2; if (novel) quest(s, 'two', 1, d); quest(s, 'twelve', 1, d); if (['squat', 'hinge'].includes(m.pat)) quest(s, 'legs', 1, d); if (['push', 'pull', 'arms'].includes(m.pat)) quest(s, 'upper', 1, d); if (['core', 'carry'].includes(m.pat)) quest(s, 'core', 1, d); return m.pat; }
export const markTrained = (s, pats, now) => { for (const p of pats) for (const g of PAT_GROUPS[p]) s.trained[g] = now; };

export function quests(s, d) { if (s.quests.day !== d) { const r = rng(d * 7 + 3), off = restDay(s, d), pool = off ? ['perfect', 'build', 'woods', 'fight'] : ['twelve', 'perfect', 'legs', 'upper', 'core', 'two', 'build', 'fire', 'woods'], ids = [off ? 'fire' : r() < .5 ? 'any' : pool.splice(0, 1)[0], 'walk']; ids.push(pool[Math.floor(r() * pool.length)]); s.quests = { day: d, ids: [...new Set(ids)], at: {}, paid: [] }; } return s.quests.ids.map(id => ({ id, text: QUESTS[id][0], of: QUESTS[id][1], pay: QUESTS[id][2], at: Math.min(QUESTS[id][1], s.quests.at[id] || 0), paid: s.quests.paid.includes(id) })); }
export function quest(s, id, n, d) { quests(s, d); if (s.quests.ids.includes(id)) s.quests.at[id] = (s.quests.at[id] || 0) + n; }
export function claim(s, d) { const got = quests(s, d).filter(q => !q.paid && q.at >= q.of); for (const q of got) { s.quests.paid.push(q.id); stash(s, q.pay); } return got; }

const bundle = (q, r, more = 1) => { const k = (1 + q * .6) * more, n = (a, b) => Math.round((a + r() * b) * k); return [() => ({ iron: n(6, 5), stone: n(10, 10) }), () => ({ wood: n(30, 20), iron: n(3, 3) }), () => ({ hide: n(10, 6), food: n(10, 6) })][Math.floor(r() * 3)](); };
// Three cards, keep one. Unowned things come first, and luck builds until something great shows up.
export function chest(s, o = {}, r = Math.random) {
  const n = perk(s, 'four') ? 4 : 3, more = perk(s, 'four') ? [1, 1.25, 1.5][rank(s, 'four')] : 1; if (o.spoils) return Array.from({ length: n }, (_, i) => ({ goods: bundle(1 + (i === 0), r, more) })); const bonus = (perk(s, 'eye') ? 1 + rank(s, 'eye') : 0) + (o.luck || 0) + s.luck * .12 + (o.boss ? 3 : 0), odds = [62, 28 + bonus * 5, 8 + bonus * 4, 1.6 + bonus * 2]; if (o.boss) odds[0] = 0; const out = [], gear = o.boss ? 1 : .2 + .5 * (1 - s.items.length / Object.keys(ITEMS).length);   // the fuller your collection, the rarer a new piece, so there's still something to find in month five
  for (let i = 0; i < n; i++) { let x = r() * odds.reduce((a, b) => a + b), q = 0; while ((x -= odds[q]) > 0 && q < 3) q++; const pool = k => Object.keys(ITEMS).filter(id => ITEMS[id].r === k && !s.items.includes(id) && !out.some(c => c.item === id)); let p = pool(q); if (!p.length) p = pool(q - 1).concat(pool(q + 1)); if (!i && o.slots?.length) { const fit = p.filter(id => o.slots.includes(ITEMS[id].slot)); if (fit.length) p = fit; } out.push(p.length && r() < gear ? { item: p[Math.floor(r() * p.length)] } : { goods: bundle(q, r, more) }); }
  s.luck = out.some(c => c.item && ITEMS[c.item].r >= 2) ? 0 : s.luck + 1; return out;
}
// One workout, one chest of gear. Winning before you open it makes it better; winning after gives a chest of spoils (supplies only).
// Rested muscles make it a little luckier, and one card always suits what you trained.
const SUITS = { legs: ['legs', 'boots'], glutes: ['legs', 'boots'], stamina: ['boots', 'cloak'], chest: ['top', 'pads'], shoulders: ['pads', 'cloak'], back: ['cloak', 'weapon'], arms: ['bracers', 'weapon'], core: ['top', 'helm'] };
export function earnChest(s, sets, pats = [], now = 0) {   // call it before markTrained
  if (sets < ENOUGH) return false; const g = [...new Set(pats.flatMap(p => PAT_GROUPS[p] || []))];
  s.owed = Math.max(1, s.owed); s.prize = { luck: g.length && g.filter(k => rested(s, k, now)).length * 2 >= g.length ? 1 : 0, slots: [...new Set(g.flatMap(k => SUITS[k] || []))] }; return true;
}
export function winChest(s, boss) { if (boss) s.owed = 3; else if (s.owed) s.owed = Math.max(2, s.owed); else if (s.ready?.opened) s.spoils = true; else s.owed = 1; }
export function openChest(s, luck = 0, r = Math.random) { const o = s.owed; if (!o && !s.spoils) return null; const c = o ? chest(s, { luck: o - 1 + luck + (s.prize?.luck || 0), boss: o === 3, slots: s.prize?.slots }, r) : chest(s, { spoils: 1 }, r); if (o) { s.owed = 0; s.prize = null; if (s.ready) s.ready.opened = true; } else s.spoils = false; return c; }
export const take = (s, c) => { if (c.item) { if (!s.items.includes(c.item)) s.items.push(c.item); } else stash(s, c.goods); };
// The workshop: four patterns a day, paid for with what you've gathered.
const PRICE = { weapon: { wood: 6, iron: 6 }, helm: { hide: 3, iron: 5 }, top: { hide: 8, iron: 2 }, legs: { hide: 7 }, boots: { hide: 6 }, bracers: { hide: 3, iron: 3 }, pads: { hide: 5, iron: 4 }, cloak: { hide: 9 } };
export const price = (s, id) => { const it = ITEMS[id], k = [1, 2, 4.4, 9][it.r] * (perk(s, 'haggle') ? [.75, .7, .65][rank(s, 'haggle')] : 1); return Object.fromEntries(Object.entries(it.r > 1 && !PRICE[it.slot].iron ? { ...PRICE[it.slot], iron: 2 } : PRICE[it.slot]).map(([g, n]) => [g, Math.max(1, Math.round(n * k))])); };
export function shop(s, d) { const r = rng(d * 31 + 7), ids = Object.keys(ITEMS).filter(k => ITEMS[k].r > 0 || !['club', 'tank', 'trews', 'shoes'].includes(k)), out = []; while (out.length < 4 && ids.length) out.push(ids.splice(Math.floor(r() * ids.length), 1)[0]); return out.map(id => ({ id, cost: price(s, id) })); }
export function make(s, id, d) { const it = shop(s, d).find(x => x.id === id); if (!it || s.items.includes(id) || !pay(s, it.cost)) return false; s.items.push(id); s.worn[ITEMS[id].slot] = id; return true; }
export function improve(s, k) { const c = CAMP[k]?.[1][s.camp[k]]; if (!c || !pay(s, c)) return false; s.camp[k]++; return true; }

export function slay(s, foe, boss) {
  stash(s, boss ? { wood: 30, stone: 20, iron: 12, hide: 8 } : { wood: 6, stone: 3, iron: 2 }); delete s.wounds[foe.id]; delete s.losses[foe.id]; if (!boss) { s.slain++; return; }
  s.bosses++; if (!s.fell.includes(foe.id)) s.fell.push(foe.id); const from = s.realm; advance(s); if (s.realm !== from) { s.slain = 0; s.wounds = {}; }   // a boss can fall early, out of order
}

// ---------- The fight ----------
// Training fills these. Each set stores one attack, up to three of a kind; anything past that sharpens all of them.
export const CHARGES = { heavy: ['Heavy blow', 'Big damage', ['squat', 'hinge']], swift: ['Swift cut', 'Two extra hits', ['push', 'pull', 'arms']], shield: ['Shield bash', 'Heals, blocks a hit', ['core', 'carry']] };
export const noCharges = () => ({ heavy: 0, swift: 0, shield: 0, edge: 0 });
export const chargeOf = pat => Object.keys(CHARGES).find(k => CHARGES[k][2].includes(pat));
export const sharpen = (c, v) => { c.edge = Math.min(.35, c.edge + v); };
export function charge(c, pat) { const k = chargeOf(pat); if (c[k] < 3) c[k]++; else sharpen(c, .04); return k; }
function readyOk(x) { if (!x || typeof x !== 'object') return null; const o = noCharges(); for (const k of Object.keys(CHARGES)) o[k] = Number.isInteger(x[k]) ? Math.min(3, Math.max(0, x[k])) : 0; o.edge = Number.isFinite(x.edge) ? Math.min(.35, Math.max(0, x.edge)) : 0; o.boss = !!x.boss; o.opened = !!x.opened; return o; }
export const health = s => 100 + Math.min(40, (muscle(s.mus.stamina).l - 1) * 3) + s.keeps.length * 2 + (s.fed > (s.clock || 0) ? 15 : 0) + (path(s, 'bear') ? 15 : 0);   // walks make you harder to beat
// They attack in combos: parry (tap) or dodge (swipe) each blow. Then you get an opening, and every ring you hit is a strike.
// Power decides how hard blows land, how fast they come and how forgiving the timing is. Skill does the rest.
const lim = (v, a, b) => Math.max(a, Math.min(b, v));
export const WINDOW = [.04, .085, .14];   // seconds either side: perfect, good, clumsy
export const judge = (off, k = 1) => { if (off == null) return 0; const a = Math.abs(off), i = WINDOW.findIndex(w => a <= w * k); return i < 0 ? 0 : 3 - i; };
export const slip = (off, k = 1) => off != null && off >= -.2 * k && off <= .035;   // a dodge has to come just before the blow
export function duel(s, c, boss, tw = {}, free = false, need = 0, pw = 0) {   // pw: pretend to have this much Power. boss: false, true for the current one, or an id
  const foe = boss ? bossAt(s, boss === true ? realm(s).boss : boss) : foeAt(s); if (need) foe.need = need; const F = FOE[foe.id], r = (pw || power(s)) / foe.need, me = health(s), kind = r >= .75 && !need ? learned(s, foe.id) : 0, soft = s.set.gentle, stored = c.heavy + c.swift + c.shield, max = Math.round(foe.hp * (1 + Math.max(0, stored - 4) * (boss ? .02 : .05)));   // more attacks stored, tougher enemy, so long workouts still get a real fight
  return { foe, boss: !!boss, free, r, max, hp: Math.max(max * .4, max - (free ? 0 : s.wounds[foe.id] || 0)), me, meMax: me, atk: F[2] * lim(1 / r, .3, 4) ** 1.25 * (soft ? .6 : 1), ways: F[4], poise: F[3], poiseMax: F[3], c: { ...c }, dmg: lim(r, .2, 3) ** .9 * (1 + c.edge) * (perk(s, 'heavy') ? [1.25, 1.32, 1.4][rank(s, 'heavy')] : 1) * (tw.dmg || 1),
    win: (r < 1 ? lim(.52 + .48 * r, .7, 1) : lim(1 + .65 * (r - 1), 1, 2.3)) * (1 + kind) * (soft ? 1.4 : 1) * (path(s, 'raven') ? 1.08 : 1), fast: 1 + lim(1 - r, 0, 1) * .25, chain: perk(s, 'chain') ? [1.6, 1.75, 1.9][rank(s, 'chain')] : 0, storm: path(s, 'storm') ? 8 : 7, kind, row: 0, perfect: 0, guard: path(s, 'wall'), rage: false, risen: false, clean: 0, left: 0, combo: 0 };
}
// Lose to the same enemy twice, close to their strength, and you start to know their moves. Winning, or being far too weak, doesn't count.
export const learned = (s, id) => Math.min(.3, Math.max(0, (s.losses[id] || 0) - 1) * .1);
const HIT = { jab: 8, heavy: 24, swift: 13, shield: 9 };
const mark = (D, q) => { if (q === 3) { D.perfect++; D.row++; } else D.row = 0; };
export function foeTurn(D, r = Math.random) { D.clean = 0; const w = D.rage ? D.ways.slice(1) : D.ways, k = D.fast * (D.rage ? 1.1 : 1); return w[Math.floor(r() * w.length)].map(([side, per, hard, hold = 0]) => ({ side, per: per / k, hard, hold })); }
// act: 'parry', 'l', 'r' or null. off: how early or late, in seconds.
export function defend(D, b, act, off) {
  const o = { dmg: 0, q: 0, how: 'hit', broke: false, down: false }; let k = 1;
  if (act === 'l' || act === 'r') { const into = b.side === act; if (slip(off, D.win) && !into) { D.clean++; mark(D, off > -.09 ? 3 : 2); return { ...o, q: 2, how: 'dodge' }; } o.how = into ? 'into' : 'early'; }
  else if (act === 'parry') { if (b.side === 'x') o.how = 'heavy'; else { o.q = judge(off, D.win); if (o.q) { o.how = 'parry'; k = [1, .55, .15, 0][o.q]; if (o.q > 1) D.clean++; D.poise -= [0, 0, 1, 2][o.q]; o.broke = D.poise <= 0; } } }
  mark(D, o.q); if (o.how !== 'parry' && D.guard) { D.guard = false; return { ...o, how: 'saved' }; }
  o.dmg = D.atk * b.hard * k; D.me = Math.max(0, D.me - o.dmg); o.down = D.me <= 0; return o;
}
// After a combo: how many strikes you get. Breaking their guard is what wins fights.
export function opening(D) { const broke = D.poise <= 0; if (broke) D.poise = D.poiseMax; D.left = broke ? D.storm : D.clean ? 2 : 1; D.combo = 0; return broke; }
export const strikeTime = D => Math.max(.46, .82 * .93 ** D.combo) / (1 + (D.fast - 1) * .5);
export function attack(D, kind, q) {   // a miss ends the opening
  if (kind !== 'jab') { if (!(D.c[kind] > 0)) kind = 'jab'; else D.c[kind]--; } mark(D, q); D.left--; let dmg = HIT[kind] * [0, .5, 1, 1.4][q] * D.dmg * (1 + D.combo * .07), heal = 0; if (!q) D.left = 0; else D.combo++;
  if (D.chain && q === 3 && D.row % 3 === 0) dmg *= D.chain; if (kind === 'swift' && q) D.left += 2; if (kind === 'shield' && q) { heal = Math.min(D.meMax - D.me, 18); D.me += heal; D.guard = true; }
  D.hp = Math.max(0, D.hp - dmg); const rage = D.boss && !D.rage && D.hp > 0 && D.hp < D.max / 2; if (rage) { D.rage = true; D.left = 0; } return { kind, dmg, heal, rage, dead: D.hp <= 0 };
}
// Knocked down once, you can still get up: three rings, all at least good.
export const RISE = 3; export function rise(D, q) { D.risen = true; if (q < 2) return false; D.up = (D.up || 0) + 1; if (D.up >= RISE) D.me = D.meMax * .35; return true; }
// Losing costs the win, never the workout. After training, the enemy keeps most of its wounds for next time. A free try leaves no mark.
export function lose(s, D) { if (D.r >= .75 && D.hp < D.max) s.losses[D.foe.id] = Math.min(99, (s.losses[D.foe.id] || 0) + 1); if (!D.free) s.wounds[D.foe.id] = Math.min(D.max * .6, D.max - D.hp); }
// ---------- While you're away ----------
// Your hero keeps busy when the game is closed. One job at a time, until it's full. Moving in real life makes all of it faster.
// What's been brought in is yours for good. What's left lying outside too long, the ravens get to: never more than half.
export const JOBS = {
  work: ['Chop wood', 'Fells pine for walls, roofs and the fire.', 'Wood', 'Chopping wood', 'wood'], hunt: ['Hunt', 'Tracks elk through the pines. Meat to eat, hides to stay warm.', 'Food and hides', 'Out hunting', 'food'], quarry: ['Break stone', 'Splits rock at the foot of Rundle.', 'Stone', 'Breaking stone', 'stone'],
  search: ['Search the woods', 'Looks for anything of hers that’s still out there.', 'Scraps of iron and a chance of a memory', 'Searching the woods', 'iron'], drill: ['Axe practice', 'Swings the axe until their arms shake.', 'A little muscle XP', 'At axe practice', 'XP'],
};
export const KEEPS = {
  coat: ['A torn coat lining', 'It still smells like her.', 'coat'], stick: ['A chewed stick', 'You’d know those teeth anywhere.', 'fetch'], handle: ['A gnawed axe handle', 'You were so angry. You’d give anything to be that angry again.', 'wood'], hook: ['A bone fish hook', 'She used to watch it go into the water.', 'lake'], bell: ['A small bell', 'You tied it on her the first winter, so you’d never lose her.', 'snow'], blanket: ['A scrap of blanket', 'Yours on one side. Hers on the other.', 'sleep'],
};
const HR = 36e5, RAVENS = 12, craftNeed = l => 6 + l * 6;   // hours before the ravens come; hours of work from level l to l+1
export const craft = (s, id) => { let h = s.craft[id], l = 1; while (l < 10 && h >= craftNeed(l)) { h -= craftNeed(l); l++; } return { l, f: l < 10 ? h / craftNeed(l) : 1, left: l < 10 ? craftNeed(l) - h : 0 }; };
export const shiftHours = s => 8 + s.camp.fire * 2;
// Moving: 0 to 3, one for each of the last 3 days (today included) with real movement or a proper rest day in it.
export const heat = (s, d) => s.days.filter(e => e.d > d - 3 && e.d <= d && (active(e) || e.rest)).length;
export const jobRate = (s, id, now) => ({ drill: 1.6, work: 4, hunt: 2, quarry: 2.5, search: .8 })[id] * (1 + (craft(s, id).l - 1) * .06) * (1 + ((s.tools[{ work: 'axe', hunt: 'spear', quarry: 'pick' }[id]] || 1) - 1) * .12) * (1 + helps(s, id)) * (id === 'drill' ? 1 : hands(s)) * (1 + warmth(s, now).total / 100);   // an hour's worth
export function jobNow(s, now) {
  if (!s.job) return null; const j = s.job, cap = shiftHours(s), h = Math.min(cap, Math.max(0, (now - j.from) / HR) + j.boost), full = h >= cap - 1e-6, fullAt = Math.max(j.from + (cap - j.boost) * HR, j.at), ravens = fullAt + RAVENS * HR, over = Math.max(0, (now - ravens) / HR), keep = Math.max(.5, 1 - over / 48), rate = jobRate(s, j.id, now);
  return { id: j.id, h, cap, f: h / cap, full, left: Math.max(0, cap - h), ravens: full ? Math.max(0, (ravens - now) / HR) : null, lost: 1 - keep, amount: h * rate * keep, whole: h * rate, rate };
}
// Out of the camp until it's done. Axe practice happens at home.
export const isAway = (s, now) => !!s.job && s.job.id !== 'drill' && !jobNow(s, now).full;
export function startJob(s, id, now) { if (!JOBS[id] || s.job) return false; s.job = { id, from: now, boost: 0, at: now }; return true; }
// Real sets and walks push the job along: 20 minutes a set, 5 for every minute walked.
export function hurry(s, hours, now) { const j = s.job; if (!j) return 0; const q = jobNow(s, now); if (q.full) return 0; const add = Math.min(q.left, hours * (path(s, 'road') ? 2 : 1)); j.boost += add; j.at = now; return add; }
export function bringIn(s, now, r = Math.random) {   // empties the job, says what came of it
  const q = jobNow(s, now); if (!q || q.h < .05) { s.job = null; return null; } const id = q.id, l0 = craft(s, id).l, out = { id, h: q.h, lost: Math.round((q.whole - q.amount)), xp: 0, ups: [], hero: 0, item: null, keep: null }; s.job = null;
  if (id === 'drill') { const n = q.amount, ks = Object.keys(GROUPS), g = gain(s, Object.fromEntries(ks.map(k => [k, n / 7]))); Object.assign(out, { xp: n, ups: g.ups, hero: g.hero }); }
  else if (id === 'search') { out.got = { iron: Math.round(q.amount) }; stash(s, out.got); }
  else { out.got = id === 'work' ? { wood: Math.round(q.amount) } : id === 'quarry' ? { stone: Math.round(q.amount) } : { food: Math.round(q.amount), hide: Math.round(q.amount * .4) }; stash(s, out.got); }
  if (id === 'search') { const left = Object.keys(KEEPS).filter(k => !s.keeps.includes(k)), p = q.f * (s.keeps.length ? .34 : 1.2); if (left.length && r() < p) { out.keep = left[Math.floor(r() * left.length)]; s.keeps.push(out.keep); } else if (r() < q.f * .12) { const pool = Object.keys(ITEMS).filter(k => ITEMS[k].r <= 1 && !s.items.includes(k)); if (pool.length) { out.item = pool[Math.floor(r() * pool.length)]; s.items.push(out.item); } } }
  s.craft[id] += q.h; const l1 = craft(s, id).l; out.level = l1 > l0 ? l1 : 0; return out;
}
// ---------- Walks ----------
export const walkEvery = s => perk(s, 'path') ? [3, 2.5, 2][rank(s, 'path')] : 4;
export function walkEnd(s, min, d, now) {
  min = Math.max(0, Math.min(90, min)); const e = today(s, d), room = Math.max(0, 90 - e.walk), m = Math.min(min, room), finds = Math.floor(m / walkEvery(s)), g = gain(s, { stamina: m * 4, legs: m * .8 }); e.walk += m; const got = { wood: finds * 2, stone: finds * 3, food: finds * 2, hide: Math.floor(finds / 2), iron: Math.floor(finds * .7) }; stash(s, got); quest(s, 'walk', m, d); hurry(s, m / 12, now); return { min: m, finds, got, ...g, chest: m >= 15 };
}
export const LORE = ['A cairn with your family’s mark on it.', 'Wolf tracks, a day old. They turned back.', 'An old woman nods at you like she knows you.', 'Three ravens. One of them follows.', 'A sword hilt in the stream, rusted through.', 'Smoke on the far shore, where no one lives.', 'Someone has been repairing this path. No one knows who.', 'A carved face in a tree, smiling.', 'The wind drops. For a moment, everything is quiet.', 'A child’s wooden horse, left on a stone.', 'You can see your fire from here, very small.', 'Runes on a boulder: KEEP GOING.', 'A stranger raises a hand from the other hill.', 'The ground is warm here. Strange.', 'You remember a song and can’t place it.'];

// ---------- Rest ----------
// One workout a day, and never more than two days running. The day after that is for walking, building and fighting.
export const ENOUGH = 3, GAP = 12;   // sets that make it a workout, and hours before the next one
const trainedOn = (s, d) => { const e = s.days.find(x => x.d === d); return !!e && Object.values(e.sets).reduce((a, b) => a + b, 0) >= ENOUGH; };
export const restDay = (s, d) => trainedOn(s, d - 1) && trainedOn(s, d - 2);
export function resting(s, now) {   // null when it's fine to train, or why not and when it will be
  const d = dayOf(now), why = trainedOn(s, d) ? 'done' : restDay(s, d) ? 'day' : s.done && now - s.done < GAP * HR && trainedOn(s, dayOf(s.done)) ? 'gap' : ''; if (!why) return null;
  const bad = t => trainedOn(s, dayOf(t)) || restDay(s, dayOf(t)) || t - s.done < GAP * HR; let t = now; while (bad(t) && t < now + 96 * HR) t += .25 * HR; return { why, at: t, hours: (t - now) / HR, days: dayOf(t) - d };
}
// Resting is something you do, once a day. It feeds the next workout, more so in a comfortable home.
export const restBonus = s => Math.min(.3, .1 + comfort(s) * .005);
export function takeRest(s, now) { const d = dayOf(now); if (s.restedOn === d || !resting(s, now)) return null; s.restedOn = d; const e = today(s, d); if (!trainedOn(s, d)) e.rest = true; s.fresh = restBonus(s); const got = { wood: 6, food: 2 }; stash(s, got); return { bonus: s.fresh, got }; }

// ---------- The promise ----------
// "When you work out, I work out." Asked once after training. A kept promise is cut into the oath stone.
export const NOTCH = 5; export function keepOath(s) { s.kept++; const gift = s.kept % NOTCH === 0; if (gift) s.owed = Math.max(s.owed, 1); return gift; }

// ---------- Supplies, warmth and food ----------
export const stash = (s, o) => { for (const [k, n] of Object.entries(o)) s.bag[k] = (s.bag[k] || 0) + n; };
export const canPay = (s, cost) => Object.entries(cost).every(([k, n]) => s.bag[k] >= n), pay = (s, cost) => { if (!canPay(s, cost)) return false; for (const [k, n] of Object.entries(cost)) s.bag[k] -= n; return true; };
export const LOG = 3, STEW = 5;   // hours a log burns, food in a stew before there's a roasting pit
export const fuelMax = s => 12 + s.camp.fire * 6;
export const lit = (s, now) => s.fuel > now, fuelLeft = (s, now) => Math.max(0, (s.fuel - now) / HR);
export function stoke(s, now, n = 1) { const room = Math.ceil((fuelMax(s) - fuelLeft(s, now)) / LOG - .05), k = Math.min(n, room, s.bag.wood); if (k < 1) return 0; s.bag.wood -= k; s.fuel = Math.min(now + fuelMax(s) * HR, Math.max(now, s.fuel) + k * LOG * HR); quest(s, 'fire', 1, dayOf(now)); return k; }
export const warmth = (s, now) => { const fire = lit(s, now) ? 40 : 0, walls = HOUSE[s.house][3], move = Math.round(heat(s, dayOf(now)) * 25 / 3), total = fire + walls + move; return { fire, walls, move, total, word: total >= 80 ? 'Snug' : total >= 55 ? 'Warm' : total >= 30 ? 'Chilly' : 'Freezing' }; };
export function eat(s, now) { if (s.fed > now || s.bag.food < stewCost(s)) return false; s.bag.food -= stewCost(s); s.fed = now + 24 * HR; return true; }

// ---------- Home ----------
export const beatenCount = s => Math.floor(s.realm / N) * N + s.fell.length;   // fell holds everyone beaten this time round
export const comfortOf = comfort, STAGES = HOUSE.length - 1;
// A better home rubs off on you, a little. The body itself only comes from moving.
const settle = s => gain(s, Object.fromEntries(Object.keys(GROUPS).map(k => [k, .6])));
export function raiseHouse(s) { const n = nextHouse(s); if (!n || !pay(s, n[2])) return null; s.house++; return { name: n[0], ...settle(s) }; }
export function buildYard(s, id) { if (!yardOpen(id, beatenCount(s))) return null; const c = yardCost(s, id); if (!c || !pay(s, c)) return null; s.yard[id]++; return { name: YARD[id].name, ...settle(s) }; }
export function carve(s) { if (nextHouse(s) || !pay(s, carveCost(s.carved))) return null; s.carved++; return settle(s); }
// Everything you could pay for this minute. This is what the red dots are.
export const canUpgrade = s => ({ house: !!nextHouse(s) && canPay(s, nextHouse(s)[2]), carve: !nextHouse(s) && canPay(s, carveCost(s.carved)), yard: Object.keys(YARD).filter(k => yardOpen(k, beatenCount(s)) && yardCost(s, k) && canPay(s, yardCost(s, k))), camp: Object.keys(CAMP).filter(k => { const c = CAMP[k][1][s.camp[k]]; return c && canPay(s, c); }), tools: Object.keys(TOOLS).filter(k => upgrade(s, k) && canPay(s, upgrade(s, k)[1])) });
export const homeDot = s => { const c = canUpgrade(s); return c.house || c.carve || c.yard.length > 0 || c.camp.length > 0; };
// Stronger hands bring more home: 4% a level, for jobs and for trips. Prices climb faster than that, so there's always something ahead.
export const hands = s => 1 + (level(s) - 1) * .04;
export const stewCost = s => STEW - s.yard.smoker;

// ---------- The first days ----------
// Small wins, close together, before anything is asked of you for long.
export const STEPS = {
  salvage: ['Search the ashes', 'Some of it didn’t burn.', { wood: 24, stone: 8 }], fire: ['Light the fire', 'Two logs will do.', { wood: 6 }], shelter: ['Put up a lean-to', 'Branches against a pole. It’s a start.', { wood: 6, hide: 4 }], face: ['Go after the Trapper', 'He sold them the map to your door.', { food: 4 }], train: ['Do your first workout', 'Five minutes. It’s already picked.', { wood: 14 }], win: ['Win a fight', 'He’s smaller than he looks.', { wood: 10, food: 5 }],
  tree: ['Fell a tree', 'Your axe, your trees. The woods are behind the camp.', { stone: 6, iron: 2 }], job: ['Send your Viking out', 'They work while you live your life.', { food: 4 }], hides: ['Improve your shelter', 'Hides over the branches, somewhere dry to lie down.', { stone: 12 }], peak: ['Take Tunnel Mountain', 'The first of ten.', { wood: 20, stone: 10 }],
};
const stepDone = (s, k, now) => ({ salvage: s.salvaged, fire: lit(s, now) || s.steps.includes('train'), face: !unmet(s), train: s.days.some(e => Object.values(e.sets).some(Boolean)), win: s.slain > 0 || beatenCount(s) > 0, shelter: s.house > 0, tree: !!s.felled, job: !!s.job || Object.values(s.craft).some(Boolean), hides: s.house > 1, peak: beatenCount(s) > 0 })[k];
// They've never been face to face: no scene, no win. Whoever fights the Trapper first gets thrown.
export const unmet = s => !s.shamed && !s.slain && !beatenCount(s), hasTrained = s => s.days.some(e => Object.values(e.sets).some(Boolean));
// What a new player can do opens one thing at a time. Each waits for the one before it, then gets a short introduction at camp.
// when: what has to happen first. past: already doing it, so there's nothing to introduce. Fighting and training are never held back.
export const ABLE = {
  woods: { name: 'The woods', after: 'your first workout', when: s => hasTrained(s) || s.slain > 0 || beatenCount(s) > 0, past: () => false },
  jobs: { name: 'Work for your Viking', after: 'your first tree', when: s => !!s.felled, past: s => s.steps.includes('job') },
  base: { name: 'Your home', after: 'their first job', when: s => s.steps.includes('job') || !!nextHouse(s) && canUpgrade(s).house && s.house > 0, past: s => s.house > 1 },
  map: { name: 'The mountains', after: 'a better shelter', when: s => s.house > 1 || bossOpen(s) || beatenCount(s) > 0, past: s => beatenCount(s) > 0 },
};
export const able = (s, k) => !ABLE[k] || s.known.includes(k), taught = (s, k) => { if (ABLE[k] && !s.known.includes(k)) s.known.push(k); };
// The next thing to introduce, or null when it hasn't been earned yet. Later ones wait their turn.
export function lesson(s) { for (const k of Object.keys(ABLE)) { if (s.known.includes(k)) continue; if (!ABLE[k].when(s)) return null; if (!ABLE[k].past(s)) return k; taught(s, k); } return null; }
export const lessonNext = s => Object.keys(ABLE).find(k => !s.known.includes(k)) || null;
export const stepNow = s => Object.keys(STEPS).find(k => !s.steps.includes(k)) || null;
export function stepClaim(s, now) { const out = []; for (const k of Object.keys(STEPS)) if (!s.steps.includes(k) && stepDone(s, k, now)) { s.steps.push(k); stash(s, STEPS[k][2]); out.push(k); } return out; }

// ---------- Trials ----------
// Any mountain you've taken can be climbed again: same enemy, back at your level. Finish with two thirds of your health for its star.
// A trial is for sport, with nothing stored, so it's set where an average player wins about half the time.
export const trialNeed = (s, id) => Math.round(Math.max(chapter(s).find(r => r.boss === id)?.need || 0, power(s)) * .75);
export function trial(s, D) { const good = D.hp <= 0 && D.me >= D.meMax * .66, first = good && !s.stars.includes(D.foe.id); if (first) { s.stars.push(D.foe.id); stash(s, { stone: 40, wood: 40, iron: 12 }); } return { good, first }; }

// ---------- The woods ----------
// What you gather yourself. There's daylight for a couple of trips a day. Moving in real life earns more.
export const TOOLS = {
  axe: [['Chipped hatchet'], ['Whetted axe', { wood: 20, stone: 14 }], ['Iron felling axe', { wood: 45, stone: 25, iron: 6 }], ['Bearded axe', { wood: 150, hide: 16, iron: 24 }], ['Long-hafted axe', { wood: 420, hide: 45, iron: 70 }]],
  spear: [['Sharpened stick'], ['Flint spear', { wood: 14, stone: 10 }], ['Iron spear', { wood: 30, hide: 8, iron: 8 }], ['Boar spear', { wood: 240, hide: 36, iron: 48 }]],
  pick: [['Antler pick'], ['Stone hammer', { wood: 16, stone: 18 }], ['Iron pick', { wood: 34, stone: 20, iron: 10 }], ['Steel pick', { wood: 260, hide: 30, iron: 60 }]],
};
export const TOOL = { axe: 'Axe', spear: 'Spear', pick: 'Pick' };
// name, wood, swings with clean cuts, trunk thickness, height. One for each axe.
export const TREES = [['Lodgepole pine', 9, 3, .13, 5.5], ['Douglas fir', 16, 4, .18, 7.5], ['Old spruce', 25, 4, .24, 9.5], ['Great larch', 37, 5, .31, 11.5], ['Mountain giant', 54, 5, .4, 14]];
export const GAME = [['Snowshoe hare', 5, 1], ['White-tailed deer', 11, 3], ['Bull elk', 18, 6], ['Bull moose', 28, 9]];   // food, hides. One for each spear.
export const ROCKS = [['Loose shale', 9, 1], ['Limestone', 15, 3], ['Iron seam', 22, 6], ['Deep seam', 32, 10]];   // stone, iron
export const upgrade = (s, k) => TOOLS[k][s.tools[k]] || null;   // the next one, or null when it's the best there is
export function forge(s, k) { const n = upgrade(s, k); if (!n || !pay(s, n[1])) return false; s.tools[k]++; return true; }
export const tripsMax = (s, d) => { const e = s.days.find(x => x.d === d); return 2 + (path(s, 'pines') ? 1 : 0) + (trainedOn(s, d) ? 3 : 0) + (e?.rest ? 2 : 0) + Math.min(3, Math.floor((e?.walk || 0) / 10)); };
export const tripsLeft = (s, d) => Math.max(0, tripsMax(s, d) - (s.trips.day === d ? s.trips.n : 0));
const spend = (s, d) => { if (!tripsLeft(s, d)) return false; if (s.trips.day !== d) s.trips = { day: d, n: 0 }; s.trips.n++; return true; };
// kind: wood, hunt or rock. how: 0 to 1, how well it went. You never come home with nothing.
export function trip(s, kind, how, d) {
  if (!spend(s, d)) return null; const k = .45 + .55 * Math.max(0, Math.min(1, how)), n = x => Math.max(1, Math.round(x * k * hands(s))); let got;
  if (kind === 'wood') { got = { wood: n(TREES[s.tools.axe - 1][1]) }; s.felled++; } else if (kind === 'hunt') { const g = GAME[s.tools.spear - 1]; got = how > 0 ? { food: n(g[1]), hide: n(g[2]) } : { food: 2 }; } else { const q = ROCKS[s.tools.pick - 1]; got = { stone: n(q[1]), iron: n(q[2]) }; }
  stash(s, got); quest(s, 'woods', 1, d); return got;
}
// Snares: set one, come back hours later. They don't use up daylight.
export const SNARE = { wood: 5, hide: 1 }, SNARE_H = 4, snaresMax = s => 1 + s.tools.spear;
export function setSnare(s, now) { if (s.traps.length >= Math.min(4, snaresMax(s)) || !pay(s, SNARE)) return false; s.traps.push(now); return true; }
export const snaresReady = (s, now) => s.traps.filter(t => now - t >= SNARE_H * HR).length;
export function checkSnares(s, now) { const n = snaresReady(s, now); if (!n) return null; s.traps = s.traps.filter(t => now - t < SNARE_H * HR); const got = { food: n * 4, hide: n * 2 }; stash(s, got); quest(s, 'woods', 1, dayOf(now)); return { n, got }; }
