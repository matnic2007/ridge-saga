# Ridge Saga

They killed your wolf and burned your house. You're too weak to do anything about it. Yet.

You lift, and your Viking lifts with you. Every rep makes you both stronger. A home workout game built with ADHD in mind.

**Play:** https://matnic2007.github.io/ridge-saga/

Plain HTML, CSS and JavaScript with no build step. 3D by [three.js](https://threejs.org) (MIT, in `vendor/`). Bodies, faces and hair are built from [MakeHuman](http://www.makehumancommunity.org) assets (CC0, in `models/`). The mountains are painted from real elevation data of Banff (contains information licensed under the Open Government Licence – Canada; SRTM data courtesy of the U.S. Geological Survey; see `peaks/LICENSE.txt`). Progress is saved on your device only.

- `people.js` shapes the bodies and cuts the clothes, `hero.js` dresses and poses the characters, `moves.js` animates the exercises, `motion.js` gives bodies weight and physics, `woods.js` is felling, hunting and rock breaking, `world.js` has the places and monsters, `scenery.js` grows the grass, trees, sky and water, `lens.js` adds focus, glow and colour, `score.js` plays the original music in `music/`, `game.js` has the rules, `app.js` has the screens, `story.js` and `wolf.js` tell the story, `map.js` draws the map, `peaks.js` lights the Banff mountains painted in `peaks/`, `homestead.js`, `build.js` and `base.js` are the home you improve.
- Add `#sandbox` to the address for a separate test save that can skip days.
- Run the rule tests with `node game.test.js`.

This is not medical or training advice. The exercises have not been reviewed by a qualified trainer. Stop anything that hurts.
