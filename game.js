// Rules and content. No page code in here, so the numbers are easy to tune and test.
const Game = (() => {
  const CAP = 4;                                   // rounds that count per day
  const REST_LOADS = 1, REST_POWER = 2;            // extra on the first round after a full day off

  // ---------- Training ----------
  const PATS = { squat: 'Legs', hinge: 'Hips', push: 'Push', pull: 'Pull', arms: 'Arms', carry: 'Carry', core: 'Core' };
  const ATTR = { squat: 'legs', hinge: 'legs', push: 'might', pull: 'might', arms: 'might', carry: 'grit', core: 'grit' };
  const ATTRS = { might: 'Might', legs: 'Legs', grit: 'Grit', fame: 'Fame' };

  // Exercises for each slot in a round: [realm where it joins, move]. Earlier ones stay in rotation.
  const SLOTS = {
    squat: [[0, 'squat'], [0, 'airsquat'], [0, 'split'], [1, 'lunge'], [1, 'sumosquat'], [2, 'frontsquat']],
    hinge: [[0, 'deadlift'], [0, 'rdl'], [0, 'swing'], [1, 'bridge'], [1, 'stagger'], [2, 'sumodl']],
    push: [[0, 'ohp'], [0, 'pushup'], [0, 'floorpress'], [1, 'press'], [2, 'pushpress']],
    pull: [[0, 'row'], [0, 'bentrow'], [1, 'fly'], [2, 'pullover']],
    bi: [[0, 'curl'], [0, 'hammercurl'], [2, 'revcurl']],
    tri: [[0, 'triceps'], [0, 'lateral'], [1, 'kickback'], [2, 'frontraise']],
    carry: [[0, 'carry'], [0, 'rack'], [1, 'waiter']],
    core: [[0, 'plank'], [0, 'deadbug'], [1, 'twist'], [1, 'side'], [2, 'halo'], [2, 'crawl']],
  };

  // n = reps, secs = timed, side = each side. bell = uses a weight, and `bare` is the no-equipment swap.
  // tier = how heavy to start: 1 light, 2 medium, 3 heavy. two = uses a pair if you have one. free = no weight needed.
  const M = (pat, name, o) => ({ pat, name, ...o });
  const MOVES = {
    // Legs
    squat: M('squat', 'Goblet squats', { n: 10, bell: 1, tier: 2, how: 'Hold the weight at your chest. Sit down between your hips.',
      bare: { name: 'Slow squats', how: 'Three counts down, then stand tall.' }, easy: { name: 'Squats to a chair', free: 1, how: 'Tap the chair, then stand. No weight needed.' } }),
    airsquat: M('squat', 'Squats with a calf raise', { n: 12, how: 'No weight. Squat, stand, then rise onto your toes at the top.',
      easy: { name: 'Squats to a chair', n: 8, how: 'Tap the chair, then stand.' } }),
    split: M('squat', 'Split squats', { n: 8, side: 1, bell: 1, tier: 1, two: 1, how: 'One foot forward, one back. Drop straight down, weight at your side.',
      bare: { how: 'One foot forward, one back. Drop straight down.' }, easy: { name: 'Supported split squats', n: 5, free: 1, how: 'Hold a wall or chair. Go only as low as feels good.' } }),
    lunge: M('squat', 'Reverse lunges', { n: 8, side: 1, bell: 1, tier: 1, two: 1, how: 'Step back quietly, lower under control, push through the front heel.',
      bare: {}, easy: { name: 'Supported lunges', n: 5, free: 1, how: 'Hold a wall or chair and make them shallow.' } }),
    sumosquat: M('squat', 'Sumo squats', { n: 10, bell: 1, tier: 3, how: 'Wide stance, toes out. Hang the weight between your legs and sit straight down.',
      bare: { name: 'Wide squats', how: 'Wide stance, toes out. Sit straight down.' }, easy: { name: 'Half sumo squats', n: 8, free: 1, how: 'No weight. Go halfway down.' } }),
    frontsquat: M('squat', 'Front squats', { n: 8, bell: 1, tier: 2, two: 1, how: 'Weight at your shoulders, elbows up. Sit down tall. One weight? Hold it at your chest.',
      bare: { name: 'Pause squats', how: 'Hold two counts at the bottom of each one.' }, easy: { name: 'Squats to a chair', free: 1, how: 'Tap the chair, then stand. No weight needed.' } }),
    // Hips
    deadlift: M('hinge', 'Deadlifts', { n: 10, bell: 1, tier: 3, two: 1, how: 'Push your hips back, keep your back long, then stand tall.',
      bare: { name: 'Hip hinges', how: 'Hands on hips. Push them back, then stand tall.' }, easy: { name: 'Deadlifts from a chair', n: 8, how: 'Rest the weight on a chair seat so you bend less.' } }),
    rdl: M('hinge', 'Romanian deadlifts', { n: 10, bell: 1, tier: 2, two: 1, how: 'Soft knees. Slide the weight down your thighs until your hamstrings feel tight.',
      bare: { name: 'Slow hip hinges', how: 'Soft knees. Three counts down, then stand tall.' }, easy: { name: 'Half-range deadlifts', n: 8, how: 'Only go as low as your knees.' } }),
    swing: M('hinge', 'Kettlebell swings', { n: 15, bell: 1, tier: 2, only: 'kettlebell', how: 'Snap your hips. Your arms just guide the bell.',
      easy: { name: 'Kettlebell deadlifts', n: 8, how: 'Push your hips back, keep your back long, then stand tall.' } }),
    bridge: M('hinge', 'Hip bridges', { n: 12, bell: 1, tier: 2, how: 'On your back, feet flat, weight resting on your hips. Drive up and pause.',
      bare: { how: 'On your back, feet flat. Drive your hips up and pause.' }, easy: { name: 'Small hip bridges', n: 8, free: 1, how: 'No weight. Lift only as high as feels good.' } }),
    stagger: M('hinge', 'Staggered deadlifts', { n: 8, side: 1, bell: 1, tier: 2, how: 'One foot back on its toes for balance. Hinge over the front leg.',
      bare: { name: 'Staggered hinges', how: 'One foot back on its toes. Hinge over the front leg.' }, easy: { name: 'Supported hinges', n: 6, free: 1, how: 'Hold a chair with one hand. No weight.' } }),
    sumodl: M('hinge', 'Sumo deadlifts', { n: 10, bell: 1, tier: 3, how: 'Wide stance, toes out. Weight between your feet. Chest up and stand.',
      bare: { name: 'Wide hip hinges', how: 'Wide stance. Push your hips back, then stand tall.' }, easy: { name: 'Raised sumo deadlifts', n: 8, how: 'Lift from a chair or a stack of books.' } }),
    // Push
    ohp: M('push', 'Overhead presses', { n: 8, bell: 1, tier: 1, two: 1, how: 'Ribs down, squeeze your glutes. Press straight up. One weight? Use both hands.',
      bare: { name: 'Backpack presses', how: 'Hold the bag at your chest and press it overhead.' }, easy: { name: 'Seated presses', n: 6, how: 'Sit tall and use a lighter weight.' } }),
    pushup: M('push', 'Push-ups', { n: 8, how: 'Body in one line. Lower with control.', easy: { name: 'Wall push-ups', how: 'Hands on a wall. Step back until it feels like work.' } }),
    floorpress: M('push', 'Floor presses', { n: 10, bell: 1, tier: 2, two: 1, how: 'On your back, knees up. Press until your arms are straight. One weight? Use both hands.',
      bare: { name: 'Backpack floor presses', how: 'On your back, knees up. Press the bag until your arms are straight.' }, easy: { name: 'Light floor presses', n: 6, how: 'Go lighter and slower.' } }),
    press: M('push', 'One-arm overhead presses', { n: 6, side: 1, bell: 1, tier: 1, how: 'Press up beside your ear without leaning away.',
      bare: { name: 'Backpack presses', n: 8, side: 0, how: 'Hold the bag at your chest and press it overhead.' }, easy: { name: 'Seated one-arm presses', n: 5, how: 'Sit tall and use a lighter weight.' } }),
    pushpress: M('push', 'Push presses', { n: 8, bell: 1, tier: 2, two: 1, how: 'Small dip at the knees, then drive the weight overhead with your legs.',
      bare: { name: 'Backpack push presses', how: 'Small dip, then drive the bag overhead.' }, easy: { name: 'Light overhead presses', n: 6, how: 'Skip the dip and go lighter.' } }),
    // Pull
    row: M('pull', 'One-arm rows', { n: 10, side: 1, bell: 1, tier: 2, how: 'One hand on a chair. Pull the weight to your hip.',
      bare: { name: 'Backpack rows', how: 'One hand on a chair. Pull the bag to your hip.' }, easy: { name: 'Light rows', n: 6, how: 'Go lighter and slower. One hand on a chair.' } }),
    bentrow: M('pull', 'Bent-over rows', { n: 10, bell: 1, tier: 2, two: 1, how: 'Hinge forward with a long back. Pull to your ribs. One weight? Use both hands.',
      bare: { name: 'Bent-over backpack rows', how: 'Hinge forward with a long back. Pull the bag to your ribs.' }, easy: { name: 'Light bent-over rows', n: 6, how: 'Go lighter and stand a little taller.' } }),
    fly: M('pull', 'Reverse flies', { n: 10, bell: 1, tier: 1, two: 1, how: 'Hinge forward. Lift the weights out wide, slowly. One weight? Do one arm, then the other.',
      bare: { name: 'Bent-over arm raises', how: 'Hinge forward. Raise both arms wide and squeeze your shoulder blades.' }, easy: { name: 'Standing pull-aparts', free: 1, how: 'Stand tall. Open your arms wide and squeeze your shoulder blades.' } }),
    pullover: M('pull', 'Pullovers', { n: 8, bell: 1, tier: 1, how: 'On your back, one weight in both hands. Reach it slowly over your head, then pull it back.',
      bare: { name: 'Backpack pullovers', how: 'On your back. Reach the bag slowly over your head, then pull it back.' }, easy: { name: 'Short pullovers', n: 6, how: 'Lighter, and only halfway back.' } }),
    // Arms and shoulders
    curl: M('arms', 'Biceps curls', { n: 10, bell: 1, tier: 1, two: 1, how: 'Elbows pinned to your sides, palms up. Lower slowly. One weight? Use both hands.',
      bare: { name: 'Backpack curls', how: 'Hold the bag’s top handle. Elbows pinned, curl it up.' }, easy: { name: 'Light curls', n: 6, how: 'Go lighter and slower.' } }),
    hammercurl: M('arms', 'Hammer curls', { n: 10, bell: 1, tier: 1, two: 1, how: 'Thumbs up, like holding a hammer. Elbows stay still.',
      bare: { name: 'Backpack hammer curls', how: 'Hold the bag’s straps, thumbs up. Curl.' }, easy: { name: 'Light hammer curls', n: 6, how: 'Go lighter and slower.' } }),
    revcurl: M('arms', 'Reverse curls', { n: 8, bell: 1, tier: 1, two: 1, how: 'Palms down. Go lighter than your normal curls.',
      bare: { name: 'Backpack reverse curls', how: 'Palms down on the handle. Curl it up.' }, easy: { name: 'Light reverse curls', n: 6, how: 'Go lighter and slower.' } }),
    triceps: M('arms', 'Triceps extensions', { n: 10, bell: 1, tier: 1, how: 'One weight in both hands overhead. Lower it behind your head, then straighten.',
      bare: { name: 'Backpack triceps extensions', how: 'Bag overhead. Lower it behind your head, then straighten.' }, easy: { name: 'Wall triceps presses', free: 1, how: 'Hands on a wall, elbows in. Lean in, then push away.' } }),
    lateral: M('arms', 'Lateral raises', { n: 10, bell: 1, tier: 1, two: 1, how: 'Lift out to your sides, only to shoulder height. Use your lightest. One weight? Swap arms.',
      bare: { name: 'Arm circles', n: 15, how: 'Arms wide. Small slow circles, both directions.' }, easy: { name: 'Bent-arm raises', n: 8, how: 'Bend your elbows to make it easier.' } }),
    kickback: M('arms', 'Triceps kickbacks', { n: 10, side: 1, bell: 1, tier: 1, how: 'Hinge forward, elbow high and still. Straighten your arm behind you.',
      bare: { name: 'Wall triceps presses', side: 0, how: 'Hands on a wall, elbows in. Lean in, then push away.' }, easy: { name: 'Light kickbacks', n: 6, how: 'Go lighter and slower.' } }),
    frontraise: M('arms', 'Front raises', { n: 8, bell: 1, tier: 1, two: 1, how: 'Lift straight in front, only to shoulder height. No swinging.',
      bare: { name: 'Backpack front raises', how: 'Lift a light bag to shoulder height.' }, easy: { name: 'Light front raises', n: 6, how: 'Go lighter and stop at chest height.' } }),
    // Carry
    carry: M('carry', 'Farmer’s carry', { secs: 40, bell: 1, tier: 3, two: 1, how: 'Weight at your side, walk tall. One weight? Swap hands halfway.',
      bare: { name: 'Backpack carry', how: 'Fill a bag with something heavy. Hug it and walk tall.' }, easy: { name: 'Short carry', secs: 20, how: 'Go lighter, and walk tall.' } }),
    rack: M('carry', 'Front-loaded carry', { secs: 40, bell: 1, tier: 2, how: 'Hug the weight to your chest. Ribs down, walk tall.',
      bare: { name: 'Bear-hug carry', how: 'Hug a heavy bag to your chest and walk tall.' }, easy: { name: 'Short front carry', secs: 20, how: 'Go lighter, and walk tall.' } }),
    waiter: M('carry', 'Overhead carry', { secs: 30, bell: 1, tier: 1, how: 'One arm locked overhead, ribs down. Swap arms halfway.',
      bare: { name: 'Bear-hug carry', how: 'Hug a heavy bag to your chest and walk tall.' }, easy: { name: 'Short front carry', secs: 20, how: 'Hold it at your chest instead.' } }),
    // Core
    plank: M('core', 'Plank', { secs: 30, how: 'Elbows under shoulders. Squeeze everything.', easy: { name: 'Knee plank', secs: 20, how: 'Same thing, with your knees down.' } }),
    deadbug: M('core', 'Dead bugs', { n: 8, side: 1, how: 'On your back. Lower the opposite arm and leg, keeping your back flat on the floor.', easy: { name: 'Heel taps', how: 'On your back, knees up. Tap one heel down at a time.' } }),
    twist: M('core', 'Seated twists', { n: 8, side: 1, bell: 1, tier: 1, how: 'Lean back a little, chest tall. Turn your ribs, not just your arms.', bare: {}, easy: { name: 'Easy seated twists', free: 1, how: 'No weight, heels down, small turns.' } }),
    side: M('core', 'Side plank', { secs: 20, side: 1, how: 'Hand or elbow under your shoulder. Lift your hips.', easy: { name: 'Side plank, knees down', secs: 15, how: 'Bend your knees and lift your hips.' } }),
    halo: M('core', 'Halos', { n: 6, side: 1, bell: 1, tier: 1, how: 'Circle the weight slowly around your head. Ribs stay down.', bare: { name: 'Standing knee drives', n: 10, how: 'Hands behind your head. Drive one knee up, slowly.' }, easy: { name: 'Light halos', n: 4, how: 'Go lighter and make the circle small.' } }),
    crawl: M('core', 'Bear crawl', { secs: 25, how: 'Hands and feet, knees just off the floor. Small steps.', easy: { name: 'Hands-and-knees crawl', how: 'Knees down. Move slowly.' } }),
    // Not strength
    walk: { name: 'Walk or easy jog', secs: 300, how: 'You should be able to talk. Put the phone in your pocket.', easy: { name: 'Gentle walk', how: 'Any pace at all. Indoors counts.' } },
    march: { name: 'March in place', secs: 30, how: 'Easy pace. Stop if this hurts too.' },
  };

  const SIZES = {
    lb: { dumbbell: [5, 8, 10, 12, 15, 20, 25, 30, 35, 40, 45, 50], kettlebell: [10, 15, 18, 20, 26, 30, 35, 44, 53] },
    kg: { dumbbell: [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24], kettlebell: [4, 6, 8, 10, 12, 16, 20, 24, 28] },
  };
  const KINDS = ['dumbbell', 'kettlebell'];

  // ---------- The saga ----------
  // Every lifting mission and every fight alternates two rounds of four. Together they cover the whole body.
  // A step is [what the character does, story line, exercise slot].
  const MISSIONS = {
    trail: { name: 'Scout the Coast', realm: 0, lift: 0, bg: 'trail', rounds: [[['scout', 'See what is out there', 'walk']]] },
    copper: { name: 'Mine the Copper', realm: 0, lift: 1, bg: 'quarry', rounds: [
      [['load', 'Load the cart', 'squat'], ['shove', 'Shove the stuck boulder', 'push'], ['brace', 'Brace the tunnel', 'core'], ['smith', 'Break the ore small', 'bi']],
      [['mine', 'Break the rock', 'hinge'], ['hoist', 'Hoist the ore', 'pull'], ['haul', 'Haul it home', 'carry'], ['smith', 'Beat out the slag', 'tri']]] },
    timber: { name: 'Fell the Timber', realm: 0, lift: 1, bg: 'forest', rounds: [
      [['stump', 'Climb the stump', 'squat'], ['topple', 'Push the tree over', 'push'], ['brace', 'Prop up the trunk', 'core'], ['chop', 'Trim the branches', 'bi']],
      [['chop', 'Swing the axe', 'hinge'], ['saw', 'Work the saw', 'pull'], ['logs', 'Carry the logs', 'carry'], ['chop', 'Split the kindling', 'tri']]] },
    boat: { name: 'Row the Fen', realm: 1, lift: 1, bg: 'fen', rounds: [
      [['load', 'Load the boat', 'squat'], ['shove', 'Push off the rocks', 'push'], ['creep', 'Stay under the reeds', 'core'], ['oars', 'Steer through the mist', 'bi']],
      [['hoist', 'Raise the anchor stone', 'hinge'], ['oars', 'Pull the oars', 'pull'], ['logs', 'Carry the boat ashore', 'carry'], ['oars', 'Back-paddle, quietly', 'tri']]] },
    wall: { name: 'Raise the Palisade', realm: 1, lift: 1, bg: 'fen', rounds: [
      [['lowstone', 'Lift the footing stones', 'squat'], ['setstone', 'Set the high stones', 'push'], ['brace', 'Hold the gate steady', 'core'], ['smith', 'Forge the nails', 'bi']],
      [['mine', 'Dig the ditch', 'hinge'], ['hoist', 'Hoist the big one', 'pull'], ['haul', 'Bring more stone', 'carry'], ['smith', 'Drive the stakes', 'tri']]] },
    scree: { name: 'Climb the Scree', realm: 2, lift: 1, bg: 'ridge', rounds: [
      [['tread', 'Test each step', 'squat'], ['shove', 'Clear the ice', 'push'], ['creep', 'Stay low in the wind', 'core'], ['mine', 'Cut a handhold', 'bi']],
      [['mine', 'Cut a foothold', 'hinge'], ['hoist', 'Haul the rope up', 'pull'], ['logs', 'Carry the gear across', 'carry'], ['mine', 'Chip the ice away', 'tri']]] },
    forge: { name: 'Feed the Great Forge', realm: 2, lift: 1, bg: 'ridge', rounds: [
      [['load', 'Bring the coal', 'squat'], ['shove', 'Push the forge doors', 'push'], ['brace', 'Hold the chimney', 'core'], ['smith', 'Shape the steel', 'bi']],
      [['chop', 'Split firewood', 'hinge'], ['hoist', 'Work the bellows', 'pull'], ['haul', 'Move the anvil stone', 'carry'], ['smith', 'Finish the edge', 'tri']]] },
  };
  const FIGHT = [
    [['leap', 'Leap and strike', 'squat'], ['bash', 'Bash it with your shield', 'push'], ['guard', 'Hold the shield wall', 'core'], ['jab', 'Hook its guard down', 'bi']],
    [['cleave', 'Swing with everything', 'hinge'], ['bow', 'Draw the bow', 'pull'], ['advance', 'Drive it back', 'carry'], ['hurl', 'Hurl the spear', 'tri']]];

  const REALMS = [
    { name: 'The Old Quarry', bg: 'quarry', intro: 'Your grandfather swore an oath to guard the ridge. He never came home. You row ashore with a hood, a club, and his unfinished work.' },
    { name: 'The Drowned Fen', bg: 'fen', intro: 'Past the quarry, the land sinks. Church bells ring under the water, and something long is moving between the drowned trees.' },
    { name: 'The Frozen Ridge', bg: 'ridge', intro: 'The fen freezes underfoot and the path turns up. At the top, a light has been burning since before you were born.' },
  ];
  // hp counts hits, and every finished set is one hit.
  const FOES = {
    varg: { name: 'Quarry Varg', realm: 0, hp: 4, line: 'A wolf the size of a cart, and just as stubborn.' },
    draugr: { name: 'Restless Draugr', realm: 0, hp: 8, line: 'He was buried here. He did not agree to it.' },
    boar: { name: 'Iron Boar', realm: 0, hp: 8, line: 'It has been eating the ore. It shows.' },
    nokk: { name: 'The Nøkk', realm: 1, hp: 8, line: 'It sings from the water. Do not hum along.' },
    troll: { name: 'Fen Troll', realm: 1, hp: 12, line: 'Slow to wake, and rude about it.' },
    drowned: { name: 'Drowned Raider', realm: 1, hp: 8, line: 'Still rowing, a hundred years late for home.' },
    icevarg: { name: 'Rime Varg', realm: 2, hp: 8, line: 'You hear the paws only after it has moved.' },
    wight: { name: 'Frost Wight', realm: 2, hp: 8, line: 'It wears your grandfather’s colors.' },
    ridgetroll: { name: 'Ridge Troll', realm: 2, hp: 12, line: 'It thinks the mountain belongs to it. The mountain has not objected.' },
  };
  const BOSSES = [
    { id: 'keeper', name: 'The Quarry Keeper', hp: 8, need: 45, line: 'A giant of living stone. Weak arms break on it.',
      win: 'The Keeper kneels, and its chest splits along the copper seam. Inside is a rune, and your grandfather’s mark. He passed this way.' },
    { id: 'serpent', name: 'Mirefang', hp: 12, need: 115, line: 'The serpent of the fen. It has swallowed longships whole.',
      win: 'Mirefang sinks, and the water goes with it. The drowned village stands dry in the moonlight. On one door, the same mark, and an arrow pointing up.' },
    { id: 'jotun', name: 'Hrimgar, the Winter King', hp: 16, need: 215, line: 'He has sat on the ridge for sixty winters. He is not worried about you yet.',
      win: 'The Winter King laughs, once, and becomes snow. Behind the throne an old man looks up from a small fire. “You took your time,” your grandfather says.' },
  ];
  const GEAR = [
    { id: 'axe', name: 'Copper Axe', cost: 3, power: 6, next: 'Better than a club. Most things are.', done: 'It bites on the first swing. The quarry has gone quiet to listen.' },
    { id: 'shield', name: 'Round Shield', cost: 4, power: 8, next: 'You will want something to stand behind.', done: 'Linden wood, iron rim, your colors. It already has a dent, and you are proud of it.' },
    { id: 'cloak', name: 'Bearskin Cloak', cost: 4, power: 12, next: 'The fen is cold, and it gets into your bones.', done: 'Heavy as a sleeping dog, and nearly as warm.' },
    { id: 'spear', name: 'Iron Spear', cost: 4, power: 14, next: 'For things you would rather not stand close to.', done: 'Straight, balanced, and longer than its teeth. Probably.' },
    { id: 'helm', name: 'Winter Helm', cost: 4, power: 18, next: 'The ridge throws rocks.', done: 'The world narrows to what is in front of you. For once, that helps.' },
    { id: 'hammer', name: 'Oath Hammer', cost: 5, power: 22, next: 'Your grandfather drew this, and never finished it.', done: 'You finish his work. When you lift it, the light on the ridge flickers.' },
  ];
  const gearAt = i => GEAR[i] || { id: 'rune', name: 'Runestone ' + (i - GEAR.length + 1), cost: 6, power: 15, next: 'Carve your deeds where people will find them.', done: 'Your saga gets one line longer.' };

  const RUNES = {
    rest: { name: 'Rune of the Hearth', text: 'Resting pays more: 2 extra loads after a day off instead of 1.' },
    hunter: { name: 'Rune of the Hunter', text: 'Your first hunt each day gives 4 extra Power.' },
    spark: { name: 'Rune of the Spark', text: 'The two-minute version gives 3 extra Power. For hard days.' },
    wind: { name: 'Rune of the Wind', text: 'Every walk gives 3 extra Power.' },
  };
  const RUNE_PAIRS = [['rest', 'hunter'], ['spark', 'wind']];
  const RANKS = [[0, 'Farmhand'], [15, 'Shield-bearer'], [40, 'Raider'], [75, 'Huscarl'], [120, 'Champion'], [180, 'Jarl'], [260, 'Living legend']];

  const TWISTS = {
    lift: ['Slow motion: take three counts to lower.', 'One song per round. Move to it.', 'War drum: count out loud.', 'Silent raid: make no noise at all.', 'Do it in a different room, or outside.', 'Hold the hardest point for one count.'],
    walk: ['Take a turn you have never taken.', 'Find three things made of stone.', 'Speed up between two landmarks, then ease off.', 'No headphones. What can you hear?', 'Walk your usual route backwards.'],
  };
  const SAGA = [
    'A mark cut into the rock: four short lines and a circle. You know it from your grandfather’s knife.',
    'Boot prints in dried mud. They only go one way.',
    'A copper button, stamped with a mountain.',
    'A tally carved on a post. It stops at 59.',
    'A tin cup, set carefully upside down, the way he always did.',
    'A raven has started following you. It seems disappointed by your lunch.',
    'The mark again, but this time the circle has eyes.',
    'A child’s drawing of the quarry. There is an extra hill in it.',
    'A bell under the water rings four times. You count again. Five.',
    'A longship, upright in the mud, with its oars still out.',
    'The raven brings you a fish. You are not sure what you now owe it.',
    'A door standing alone in the reeds. It is locked.',
    'Shed snakeskin, wide enough to walk through.',
    'A rope, frayed from the far end.',
    'A note in a bottle: “It only wants to know we’re strong enough.”',
    'Frost on a stone, in a place with no frost.',
    'A row of cairns. The last one is unfinished, and the stones are fresh.',
    'The raven will not fly past this point. It waits for you to go first.',
    'A second mountain button. This one is ice, and it isn’t melting.',
    'Someone has swept the snow from the steps.',
    'You can smell woodsmoke. There is no wood up here.',
    'A bench carved for two, facing the sea.',
    'The light on the ridge goes out. Then on. Then out. Four short, one long.',
    'Your own name, carved in the rock. The cut is old.',
  ];

  // ---------- Save ----------
  const zero = o => Object.fromEntries(Object.keys(o).map(k => [k, 0]));
  const fresh = (now, resets = 0) => ({
    v: 1, era: 2, created: now, updated: now, resets, ready: false,
    gear: [], swings: false, pair: false, unit: 'lb', weights: { lb: { dumbbell: [], kettlebell: [] }, kg: { dumbbell: [], kettlebell: [] } },
    pick: {}, reps: {}, easy: {}, ban: [], learn: [], hist: {}, turn: 0, look: { beard: true, color: 0 },
    total: 0, pow: zero(ATTRS), beat: 0, wound: 0, hunt: 0, kills: zero(FOES), runes: [],
    today: { day: -1, loads: 0 }, last: null, lastLift: null, huntDay: -1, warmDay: -1,
    finds: 0, spin: 0, tw: 0, skip: { day: -1, ids: [] }, log: [], notes: '', play: null,
  });

  const okSize = w => Number.isFinite(w) && w >= 1 && w <= 200;
  const int = (v, lo, hi, d) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : d;
  const known = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
  const list = (a, o) => [...new Set((Array.isArray(a) ? a : []).filter(k => known(o, k)))];
  const counts = (o, raw) => Object.fromEntries(Object.keys(o).map(k => [k, int(raw?.[k], 0, 1e6, 0)]));
  const isPlay = m => m === 'hunt' || m === 'boss' || known(MISSIONS, m);

  // Saved data comes from outside the page, so only known fields and shapes get through.
  function clean(raw, now) {
    if (!raw || raw.v !== 1) return null;
    const s = fresh(now), big = 1e15, dayOr = v => v == null ? null : int(v, 0, 1e6, null);
    Object.assign(s, {
      created: int(raw.created, 0, big, now), updated: int(raw.updated, 0, big, 0), resets: int(raw.resets, 0, 1e6, 0),
      ready: !!raw.ready, swings: !!raw.swings, pair: !!raw.pair, unit: raw.unit === 'kg' ? 'kg' : 'lb',
      gear: KINDS.filter(g => raw.gear?.includes?.(g)), ban: list(raw.ban, MOVES), learn: list(raw.learn, MOVES), runes: list(raw.runes, RUNES),
      look: { beard: raw.look?.beard !== false, color: int(raw.look?.color, 0, 3, 0) },
      total: int(raw.total, 0, 1e6, 0), turn: int(raw.turn, 0, 1e6, 0), beat: int(raw.beat, 0, 1e4, 0), wound: int(raw.wound, 0, 99, 0), hunt: int(raw.hunt, 0, 99, 0),
      kills: counts(FOES, raw.kills), pow: counts(ATTRS, raw.pow), last: dayOr(raw.last), lastLift: dayOr(raw.lastLift),
      today: { day: int(raw.today?.day, -1, 1e6, -1), loads: int(raw.today?.loads, 0, CAP, 0) },
      huntDay: int(raw.huntDay, -1, 1e6, -1), warmDay: int(raw.warmDay, -1, 1e6, -1),
      finds: int(raw.finds, 0, SAGA.length, 0), spin: int(raw.spin, 0, 1e6, 0), tw: int(raw.tw, 0, 1e6, 0),
      skip: { day: int(raw.skip?.day, -1, 1e6, -1), ids: list(raw.skip?.ids, MOVES) },
      notes: typeof raw.notes === 'string' ? raw.notes.slice(0, 6000) : '',
    });
    for (const k of Object.keys(MOVES)) {
      if (raw.easy?.[k]) s.easy[k] = true;
      if (/^(dumbbell|kettlebell):[\d.]+:(lb|kg)$/.test(raw.pick?.[k])) s.pick[k] = raw.pick[k];
      if (raw.reps?.[k]) s.reps[k] = int(raw.reps[k], 0, 2, 0);
      if (raw.hist?.[k]) s.hist[k] = { sets: int(raw.hist[k].sets, 0, 1e6, 0), best: okSize(raw.hist[k].best) ? raw.hist[k].best : 0, unit: raw.hist[k].unit === 'kg' ? 'kg' : 'lb' };
    }
    for (const u of ['lb', 'kg']) for (const k of KINDS) {
      const w = raw.weights?.[u]?.[k];
      if (Array.isArray(w)) s.weights[u][k] = [...new Set(w.filter(okSize))].sort((a, b) => a - b).slice(0, 30);
    }
    s.log = (Array.isArray(raw.log) ? raw.log : []).slice(-200).map(e => ({
      day: int(e?.day, 0, 1e6, 0), loads: int(e?.loads, 0, CAP, 0), rested: !!e?.rested, opens: int(e?.opens, 0, 1e4, 0),
      bored: int(e?.bored, 0, 1e4, 0), hurt: int(e?.hurt, 0, 1e4, 0), feel: ['Fun', 'Fine', 'A chore'].includes(e?.feel) ? e.feel : '',
      pats: counts(PATS, e?.pats), did: (Array.isArray(e?.did) ? e.did : []).filter(m => m === 'own' || isPlay(m)),
    }));
    if (raw.era !== 2) {
      // A save from before the saga: keep its loads, and turn the sets already done into Power.
      for (const e of s.log) for (const k in PATS) s.pow[ATTR[k]] += e.pats[k];
      if (raw.won) s.beat = 1;
      return s;
    }
    const p = raw.play;
    if (p && isPlay(p.m)) s.play = {
      m: p.m, mini: !!p.mini, r: int(p.r, 0, 1e4, 0), seed: int(p.seed, 0, 1e6, 0), i: int(p.i, 0, p.mini ? 0 : roundsOf(p.m)[0].length - 1, 0),
      at: int(p.at, 0, roundsOf(p.m)[0].length - 1, 0), sw: int(p.sw, 0, 99, 0), did: list(p.did, MOVES), gain: int(p.gain, 0, 999, 0),
      slain: list(p.slain, FOES), end: Number.isFinite(p.end) ? p.end : null, banked: int(p.banked, 0, 99, 0) };
    return s;
  }

  // Which of two saves of the same game should win.
  function newer(a, b) {
    if (!a || !b) return a || b;
    if (a.resets !== b.resets) return a.resets > b.resets ? a : b;
    if (a.created !== b.created) return a.created < b.created ? a : b;
    return a.updated >= b.updated ? a : b;
  }

  const dayOf = ms => { const d = new Date(ms); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; };
  function entry(s, day) {
    let e = s.log[s.log.length - 1];
    if (!e || e.day !== day) s.log.push(e = { day, loads: 0, rested: false, opens: 0, bored: 0, hurt: 0, feel: '', did: [], pats: zero(PATS) });
    if (s.log.length > 200) s.log.shift();
    return e;
  }

  // ---------- Progress ----------
  function craft(total) {
    let i = 0, left = total;
    while (left >= gearAt(i).cost) left -= gearAt(i++).cost;
    return { i, have: left, ...gearAt(i) };
  }
  const owned = s => Array.from({ length: craft(s.total).i }, (_, i) => gearAt(i));
  const has = (s, id) => owned(s).some(g => g.id === id);
  const power = s => Object.values(s.pow).reduce((a, b) => a + b, 0) + owned(s).reduce((n, g) => n + g.power, 0);
  const rank = p => RANKS.filter(r => p >= r[0]).pop()[1];
  const realm = s => Math.min(s.beat, REALMS.length - 1);
  // After the third boss they come back stronger, so there is always a next fight.
  function boss(s) {
    const b = BOSSES[s.beat % 3], again = Math.floor(s.beat / 3);
    return again ? { ...b, name: b.name + ', risen', hp: 16, need: BOSSES[2].need + 55 * (s.beat - 2), line: 'You have met before. It has been training too.', win: 'It falls again, a little more politely this time.' } : b;
  }
  const bossReady = s => power(s) >= boss(s).need;
  function foe(s) {
    const ids = Object.keys(FOES).filter(k => s.beat >= 3 || FOES[k].realm === realm(s)), n = Object.values(s.kills).reduce((a, b) => a + b, 0);
    const id = ids[n % ids.length], elder = s.beat >= 3;
    return { id, ...FOES[id], name: (elder ? 'Elder ' : '') + FOES[id].name.replace(elder ? 'The ' : /^$/, ''), hp: FOES[id].hp + (elder ? 4 : 0) };
  }
  const runeDue = s => s.runes.length < Math.min(s.beat, RUNE_PAIRS.length) ? RUNE_PAIRS[s.runes.length] : null;

  const leftToday = (s, day) => CAP - (s.today.day === day ? s.today.loads : 0);
  const isRested = (s, day) => leftToday(s, day) === CAP && s.last != null && day - s.last >= 2;
  const liftedYesterday = (s, day) => s.lastLift != null && day - s.lastLift === 1;

  const roundsOf = m => MISSIONS[m]?.rounds || FIGHT;
  const isLift = m => MISSIONS[m]?.lift ?? 1;
  const jobs = s => Object.keys(MISSIONS).filter(m => MISSIONS[m].lift && MISSIONS[m].realm <= realm(s)).reverse();
  function choices(s, day) {
    const j = jobs(s), job = j[Math.floor(s.spin / 2) % j.length];
    if (liftedYesterday(s, day) && s.spin % 2 === 0) return ['trail', 'hunt'];
    return s.spin % 4 === 3 ? ['trail', job] : ['hunt', job];
  }
  function twist(s, m) {
    if (!s.tw) return '';
    const l = isLift(m) ? TWISTS.lift : TWISTS.walk;
    return l[(s.tw - 1) % l.length];
  }
  function bored(s, day) { s.spin++; s.tw++; entry(s, day).bored++; }

  // ---------- Weights ----------
  const hasBell = s => s.gear.length > 0;
  const sizes = (s, only) => KINDS.filter(k => s.gear.includes(k) && (!only || only === k))
    .flatMap(k => s.weights[s.unit][k].map(w => ({ k, w, key: `${k}:${w}:${s.unit}` }))).sort((a, b) => a.w - b.w);
  // The remembered size for a move, or a cautious first guess from what is in the house.
  function weight(s, id) {
    const m = MOVES[id], two = o => !!m.two && s.pair && o.k === 'dumbbell', load = o => o.w * (two(o) ? 2 : 1);
    const all = sizes(s, m.only).sort((a, b) => load(a) - load(b)); // by total load, so a pair of 20s outranks one 26
    if (!all.length) return null;
    let i = all.findIndex(o => o.key === s.pick[id]);
    if (i < 0) i = Math.floor((all.length - 1) * [0, 0, .3, .5][m.tier]);
    return { ...all[i], i, last: all.length - 1, list: all, two: two(all[i]) };
  }
  function nudge(s, id, by) {
    const w = weight(s, id), o = w?.list[w.i + by];
    if (o) { s.pick[id] = o.key; s.reps[id] = 0; }
  }
  // One tap after a round. Too light: next size up, or more reps at the top size. Too heavy: the reverse.
  function rate(s, ids, by) {
    for (const id of new Set(ids)) {
      const w = weight(s, id), m = MOVES[id], reps = s.reps[id] || 0;
      if (!m.bell || (s.easy[id] && m.easy?.free)) continue;
      if (by > 0) { if (w && w.i < w.last) nudge(s, id, 1); else if (m.n) s.reps[id] = Math.min(2, reps + 1); }
      else if (by < 0) { if (reps > 0) s.reps[id] = reps - 1; else if (w && w.i > 0) nudge(s, id, -1); else if (m.easy) s.easy[id] = true; }
    }
  }

  // ---------- Balance ----------
  function week(s, day, until = day) {
    const out = zero(PATS);
    for (const e of s.log) if (e.day > day - 7 && e.day <= until) for (const k in out) out[k] += e.pats?.[k] || 0;
    return out;
  }
  const slotPat = slot => MOVES[SLOTS[slot]?.[0][1]]?.pat;
  // Start with whichever round has had less attention this week, so even one-round days even out.
  function firstRound(s, m, day) {
    const w = week(s, day), sum = roundsOf(m).map(r => r.reduce((n, x) => n + (w[slotPat(x[2])] || 0), 0));
    return sum.length > 1 && sum[1] < sum[0] ? 1 : 0;
  }
  // The gods favor whatever the last week is missing. Settled in the morning, so it holds all day.
  function blessing(s, day) {
    const w = week(s, day, day - 1), ks = Object.keys(PATS), n = ks.length;
    return ks.map((_, i) => ks[(i + day) % n]).reduce((b, k) => w[k] < w[b] ? k : b);
  }
  const preview = (s, m, day) => roundsOf(m)[firstRound(s, m, day)].map(x => PATS[slotPat(x[2])]).filter(Boolean);

  // ---------- The current step ----------
  function begin(s, m, mini, day) {
    const r = firstRound(s, m, day), w = week(s, day), round = roundsOf(m)[r];
    const at = round.reduce((b, x, i) => (w[slotPat(x[2])] || 0) < (w[slotPat(round[b][2])] || 0) ? i : b, 0);
    s.play = { m, mini, r, i: 0, at: mini ? at : 0, seed: s.turn, sw: 0, did: [], gain: 0, slain: [], end: null, banked: 0 };
  }
  const round = p => { const all = roundsOf(p.m); return all[p.r % all.length]; };
  const steps = p => p.mini ? 1 : round(p).length;
  const stepDef = p => round(p)[p.mini ? p.at : p.i];

  const isOpen = (s, id) => {
    if (id === 'swing') return s.swings && s.gear.includes('kettlebell');
    const at = Object.values(SLOTS).flat().find(x => x[1] === id);
    return !at || at[0] <= realm(s) || s.learn.includes(id);
  };
  function pool(s, slot) {
    if (!SLOTS[slot]) return [slot];
    const all = SLOTS[slot].map(x => x[1]).filter(id => isOpen(s, id)), ok = all.filter(id => !s.ban.includes(id));
    return ok.length ? ok : all;
  }
  function pickId(s) {
    const p = s.play, def = stepDef(p), ids = pool(s, def[2]), names = Object.keys(MISSIONS);
    return ids[(p.seed + Math.floor(p.r / 2) + Math.max(0, names.indexOf(p.m)) + p.sw) % ids.length];
  }
  function move(s, id) {
    const m = MOVES[id], out = { id, ...m };
    if (m.bell && !hasBell(s) && m.bare) Object.assign(out, m.bare);
    if (s.easy[id] && m.easy) Object.assign(out, m.easy);
    else if (out.n) out.n += 2 * (s.reps[id] || 0);
    out.canEase = !!m.easy;
    out.weight = m.bell && hasBell(s) && !out.free ? weight(s, id) : null;
    out.loaded = !!m.bell && !out.free;
    return out;
  }
  // If something hurt today, everything with that movement pattern becomes gentle marching.
  function step(s, day) {
    const def = stepDef(s.play), id = pickId(s), pat = MOVES[id].pat, mini = s.play.mini;
    const hurt = s.skip.day === day && s.skip.ids.some(h => h === id || (pat && MOVES[h].pat === pat));
    const m = hurt ? { ...MOVES.march, id: 'march', canEase: false, weight: null } : move(s, id);
    if (mini && m.id === 'walk') m.secs = 120;
    else if (mini && m.id === 'march') m.secs = 60;
    else if (mini) { m.twice = true; m.how = 'Two easy sets, with a breather between. ' + m.how; }
    return { act: def[0], story: def[1], options: hurt ? 1 : pool(s, def[2]).length, ...m };
  }

  // Finishing a set: Power, the balance log, and a hit on whatever you are fighting.
  function doSet(s, day) {
    const p = s.play, x = step(s, day), n = x.twice ? 2 : 1, out = { gain: 0, hit: 0, slain: null, won: null };
    if (x.pat) {
      entry(s, day).pats[x.pat] += n;
      out.gain = n * (x.pat === blessing(s, day) ? 2 : 1);
      s.pow[ATTR[x.pat]] += out.gain;
      const w = x.weight, h = s.hist[x.id] ||= { sets: 0, best: 0, unit: s.unit };
      h.sets += n;
      if (w && h.unit === s.unit && w.w > h.best) h.best = w.w; else if (w && h.unit !== s.unit) { h.unit = s.unit; h.best = w.w; }
    } else if (x.id === 'walk') {
      out.gain = p.mini ? 2 : 4; s.pow.legs += out.gain - 1; s.pow.grit += 1;
    } else { out.gain = 1; s.pow.grit += 1; }
    const extra = k => { s.pow.fame += k; out.gain += k; };
    if (p.mini && s.runes.includes('spark')) extra(3);
    if (x.id === 'walk' && s.runes.includes('wind')) extra(3);
    if (p.m === 'hunt') {
      if (s.runes.includes('hunter') && s.huntDay !== day) extra(4);
      s.huntDay = day;
      const f = foe(s); s.hunt += n; out.hit = n;
      if (s.hunt >= f.hp) { extra(s.kills[f.id] ? 2 : 4); s.kills[f.id]++; s.hunt = 0; p.slain.push(f.id); out.slain = f; }
    }
    if (p.m === 'boss') {
      const b = boss(s); s.wound += n; out.hit = n;
      if (s.wound >= b.hp) { extra(10); s.beat++; s.wound = 0; out.won = b; }
    }
    p.gain += out.gain;
    if (x.id !== 'march' && !p.did.includes(x.id)) p.did.push(x.id);
    p.sw = 0;
    return out;
  }

  // Banks loads at the end of a round. `kind` is what was played, or 'own' for a workout done without the app.
  function bank(s, day, n, kind) {
    const gain = Math.min(n, leftToday(s, day));
    if (gain <= 0) return null;
    const rested = isRested(s, day), first = leftToday(s, day) === CAP, before = craft(s.total).i, was = rank(power(s));
    const bonus = rested ? (s.runes.includes('rest') ? 2 : REST_LOADS) : 0;
    s.total += gain + bonus;
    if (rested) s.pow.fame += REST_POWER;
    if (kind === 'own') { s.pow.might += 2 * gain; s.pow.legs += gain; s.pow.grit += gain; }
    s.today = { day, loads: CAP - leftToday(s, day) + gain };
    s.last = day;
    if (kind === 'own' || isLift(kind)) s.lastLift = day;
    const e = entry(s, day);
    e.loads = s.today.loads; e.rested = e.rested || rested;
    if (!e.did.includes(kind)) e.did.push(kind);
    let find = null;
    if (first && s.finds < SAGA.length) find = SAGA[s.finds++];
    const after = craft(s.total).i, now = rank(power(s));
    return { gain, bonus, rested, find, made: after > before ? gearAt(before) : null, rank: now !== was ? now : null };
  }

  return { CAP, PATS, ATTRS, SLOTS, MOVES, SIZES, MISSIONS, FIGHT, REALMS, FOES, BOSSES, GEAR, RUNES, SAGA, fresh, clean, newer, dayOf, entry,
    craft, owned, has, power, rank, realm, boss, bossReady, foe, runeDue, leftToday, isRested, liftedYesterday, isLift, jobs, choices, twist, bored,
    okSize, sizes, weight, nudge, rate, week, blessing, preview, begin, steps, isOpen, pool, move, step, doSet, bank };
})();
if (typeof module !== 'undefined') module.exports = Game;
