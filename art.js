// All drawings are inline SVG. Figure.js moves the character and the monsters.
const Art = (() => {
  const pine = (x, y, h, c) => `<path fill="${c}" d="M${x} ${y - h}l${h * .2} ${h * .36}h-${h * .09}l${h * .17} ${h * .3}h-${h * .1}l${h * .16} ${h * .3}h-${h * .68}l${h * .16}-${h * .3}h-${h * .1}l${h * .17}-${h * .3}h-${h * .09}z"/>`;

  // ---------- Monsters: standing on y = 0, facing left ----------
  const eye = (x, y, c = '#ffd27a', r = 2.6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const wolf = (a, b, c, e) => `<path fill="${c}" d="M-22 0l2-34 13 2-3 32zM30 0l0-36 14 4-4 32z"/><path fill="${a}" d="M-34-44q6-28 34-30 34-2 46 14l24-20q4 30-22 36l-4 16 6 28H38l-8-26-34 2-6 24h-13l1-30z"/><path fill="${b}" d="M-34-44q6-28 34-30 20-1 32 4-30 2-40 20-6 14-14 20z"/>
    <path fill="${a}" d="M-22-84l4-18 10 12 12 4 2 24-12 16-20 6-28-6-4-8 18-10z"/><path fill="${c}" d="M-56-50l32-2 6 8-8 4-28-4z"/><path fill="#f3ead6" d="M-52-49l3 6 3-6zM-42-49l3 7 3-7zM-32-50l3 6 3-6z"/><path fill="${b}" d="M-20-86l3-11 6 10z"/>${eye(-26, -66, e)}`;
  const dead = (skin, cloth, dark, e, extra = '') => `<path fill="${dark}" d="M-14 0l2-40h12L-2 0zM8 0l0-42h13l3 42z"/><path fill="${cloth}" d="M-20-92l40-2 8 52-9 10-7-8-8 12-9-9-8 6-9-12z"/><path fill="${dark}" d="M4-94l16 0 8 52-9 10-7-8z"/>
    <path fill="none" stroke="${skin}" stroke-width="9" stroke-linecap="round" d="M-14-84l-22 14-16-12"/><path stroke="#6d452e" stroke-width="5" stroke-linecap="round" d="M-54-76l3-12"/><path fill="#9fb0a8" d="M-59-88l12 1 2-3-8-46-8 4z"/><path stroke="#6d452e" stroke-width="4" d="M-63-88l20 3"/>
    <path fill="${skin}" d="M-16-114q0-20 17-20 18 1 17 20l-3 14-6 8H-6l-2-9-8-3z"/><path fill="${dark}" d="M-13-112h9v7h-9zM0-113h9v8H0zM-8-100l3-4 3 4z"/>${eye(-9, -108, e, 2.4)}${eye(4, -109, e, 2.4)}<path stroke="${dark}" stroke-width="1.6" d="M-6-96v5M-2-96v5M2-96v5"/>${extra}`;
  const troll = (a, b, c, e) => `<path fill="${c}" d="M-20 0l-4-40h24l0 40zM16 0l0-42h26l2 42z"/><path fill="${a}" d="M-34-90q2-34 38-38 42 0 48 46 2 32-8 50l-66 2q-14-26-12-60z"/><path fill="${b}" d="M14-127q36 6 38 45 2 32-8 50l-26 0q20-46-4-95z"/>
    <path fill="none" stroke="${a}" stroke-width="17" stroke-linecap="round" d="M-24-96l-24 34 4 32"/><path fill="${b}" d="M-54-32l18-2 4 14-8 8-14-4z"/><path fill="${a}" d="M-42-128q2-24 24-24 22 2 22 26l-6 20-26 4-12-6z"/><path fill="${b}" d="M-46-122q-14 2-15 12 2 9 12 7l12-6z"/>
    <path fill="#f3ead6" d="M-32-104l2-10 5 9zM-18-105l2-9 5 8z"/><path fill="${c}" d="M-22-150l8-16 6 14 9-12 2 18 8-4-6 16z"/>${eye(-30, -130, e, 3)}${eye(-17, -131, e, 3)}<path fill="${c}" d="M-26-48h62l-4 20-12-6-10 10-10-10-12 10z"/>`;
  const boar = '<path fill="#33453f" d="M-24 0l0-26h12l0 26zM28 0l-2-28h14l0 28z"/><path fill="#56716b" d="M-40-50q8-34 44-36 46 0 54 38 0 22-18 28l-54 2q-24-6-26-32z"/><path fill="#748d82" d="M-40-50q8-34 44-36 16 0 26 4-38 2-48 42l-14 14q-8-8-8-24z"/><path fill="#c3d3cf" d="M-20-78l2-16 8 12 6-16 8 14 9-14 6 16 10-10 2 16 9-6-2 14z"/><path fill="#56716b" d="M-72-34l8-20 24-10 12 14-4 26-22 8-16-6z"/><path fill="#33453f" d="M-76-36l9-8 6 14-8 9-7-3z"/><path fill="#f3ead6" d="M-58-22q-14 0-14-20 8 10 18 12z"/><path fill="none" stroke="#e8824a" stroke-width="3" d="M6-70l10 12-6 12 12 10"/>' + eye(-50, -48, '#ff9a5a');
  const nokk = '<path fill="#1c4a4a" d="M-26 0q-10-40 4-66 10-18 32-14 26 6 28 40 0 24-6 40z"/><path fill="#2f6d68" d="M-26 0q-10-40 4-66 8-14 22-15-20 26-10 81z"/><path fill="none" stroke="#1c4a4a" stroke-width="9" stroke-linecap="round" d="M-18-56q-18 2-28-14M30-50q14-6 16-24"/><path fill="#8fc9b4" d="M-52-78l4 10 6-8 1 11-9 3zM40-84l5 9 7-6-1 12-9 0z"/><path fill="#2f6d68" d="M-22-88q0-22 20-24 22 0 22 24-2 20-20 22-20-2-22-22z"/><path fill="none" stroke="#5b9070" stroke-width="4" stroke-linecap="round" d="M-16-104q-14 14-8 44M-4-112q-8 6-18 6M12-108q16 12 12 48M4-112q14 2 18 14"/><path fill="#0c2422" d="M-12-74q10 8 20 0-4 8-10 8t-10-8z"/><path fill="#7fb0b0" d="M-50 0q8-7 18 0t20 0 20 0 20 0 16 0v6h-94z"/>' + eye(-9, -90, '#d8fff0', 4) + eye(8, -90, '#d8fff0', 4);

  const keeper = '<g transform="translate(-485 -271) scale(1.54)"><path fill="#56716b" d="M284 176v-34q-2-14 9-20l4-14q12-9 24 0l4 14q12 6 10 20l3 34z"/><path fill="#3f5752" d="M311 104q6 0 10 4l4 14q12 6 10 20l3 34h-27z"/><path fill="#6f8c84" d="M284 142q-11 6-9 34h11zM299 109q4-3 9-4l-2 9h-8z"/><path fill="#354a46" d="M335 142q13 6 11 34h-11z"/><path fill="#ffb27d" d="M301 115h6v3h-6zM313 115h6v3h-6z"/><path fill="none" stroke="#e8824a" stroke-width="1.5" d="M304 134l6 6-3 8 7 9"/></g>';
  const serpent = '<path fill="none" stroke="#1c4a3c" stroke-width="30" stroke-linecap="round" d="M70 6q-2-44-34-40-26 4-24 40"/><path fill="none" stroke="#2f6d50" stroke-width="32" stroke-linecap="round" d="M8 8q-6-50 14-74 16-30-14-46"/><path fill="none" stroke="#8fc08a" stroke-width="9" stroke-dasharray="5 4" d="M-3 4q-6-46 12-70 14-26-8-38"/><path fill="#2f6d50" d="M-52-122l24-22 34-4 20 18-2 22-22 12-34-6-22-6z"/><path fill="#1c4a3c" d="M-54-112l50 2 12 10-18 8-30-6z"/><path fill="#f3ead6" d="M-48-112l3 13 5-12zM-34-111l2 11 5-10zM-20-110l2 9 4-8z"/><path fill="#8fc08a" d="M-10-147l14-18 2 16 16-12-4 18 14-4-10 16z"/><path fill="none" stroke="#a63d2f" stroke-width="3" d="M-54-108l-18 6-8-5M-72-102l-6 6"/><path fill="#7fb0b0" d="M-40 0q10-8 20 0t22 0 22 0 22 0 22 0 22 0v8H-40z"/>' + eye(-20, -130, '#ffd27a', 4.5) + '<path stroke="#0c2422" stroke-width="2" d="M-20-134v8"/>';
  const jotun = '<path fill="#3d6474" d="M-28 0l-2-44h30l0 44zM12 0l0-44h32l4 44z"/><path fill="#6d9bab" d="M-46-108q4-34 50-36 48 2 54 40l-4 66-94 2z"/><path fill="#4f7c8d" d="M10-144q44 4 48 40l-4 66-38 1q16-54-6-107z"/><path fill="#e9f6f5" d="M-46-112q0-24 18-28l64-2q20 6 22 32l-14-8-8 12-12-12-12 14-14-14-12 12-12-12-10 14z"/><path fill="none" stroke="#6d9bab" stroke-width="19" stroke-linecap="round" d="M-38-104l-24 30-2 26"/><path stroke="#5b4334" stroke-width="6" stroke-linecap="round" d="M-68-12l2-124"/><path fill="#dff2f5" d="M-70-128q-26-2-30-24 14 6 30 2l22-2-2 26z"/><path fill="#a9ccd0" d="M-24-158q0-24 24-25 24 1 24 25l-6 18H-18z"/><path fill="#f6fbf8" d="M-24-154q10 8 24 6 16 2 24-6l-4 26-8 24-6-10-6 22-8-20-6 10-7-24z"/><path fill="#dff2f5" d="M-26-172l-4-24 14 12 6-24 10 20 12-22 4 24 14-10-6 26z"/>' + eye(-11, -164, '#5fe0ff', 3.4) + eye(5, -164, '#5fe0ff', 3.4);

  const FOES = {
    varg: wolf('#5d6f6a', '#7f928c', '#3b4a46', '#ffd27a'), icevarg: wolf('#a9ccd0', '#e9f6f5', '#6d9bab', '#5fe0ff'),
    draugr: dead('#b9c7a4', '#6d4a3a', '#3d3029', '#ffb27d'), drowned: dead('#8fc9b4', '#2f5a62', '#1c3a40', '#d8fff0', '<path fill="none" stroke="#5b9070" stroke-width="4" stroke-linecap="round" d="M-10-130q-10 12-4 30M12-130q12 10 6 32M-16-60q8 14 2 30"/>'),
    wight: dead('#dff2f5', '#4f83b5', '#2c4c66', '#5fe0ff', '<path fill="#dff2f5" d="M-14-130l2-14 8 9 5-14 6 13 9-9 0 16z"/>'),
    troll: troll('#5b7f52', '#43633e', '#2e4430', '#ffd27a'), ridgetroll: troll('#8a9aa3', '#687983', '#46545c', '#ff9a5a'), boar, nokk, keeper, serpent, jotun,
  };

  // ---------- Backgrounds. Layers with data-par scroll when the character walks ----------
  const twice = s => `<g transform="translate(-400)">${s}</g>` + s + `<g transform="translate(400)">${s}</g>`;
  const layer = (par, s) => `<g data-par="${par}">${twice(s)}</g>`;
  const tufts = c => layer(1, [20, 95, 170, 240, 330].map((x, i) => `<path fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" d="M${x} ${218 + i % 3 * 9}q3-8 1-11M${x + 4} ${218 + i % 3 * 9}q3-5 7-7"/>`).join(''));
  const cliffs = '<path fill="#83a79c" d="M0 204V92h52l10 22h64l8 26h60l10-38h70l12 26h66l8-36h40v112z"/><path fill="#92aa9e" d="M0 204v-66h80l12 24h92l10-20h78l14 26h114v36z"/><path fill="none" stroke="#e8824a" stroke-width="4" stroke-linecap="round" d="M20 160l16 8 12-4M214 160l14 7 16-5M330 186l18-6"/>';
  const bare = (x, y, h, c) => `<path fill="none" stroke="${c}" stroke-width="${h / 16}" stroke-linecap="round" d="M${x} ${y}l${h * .04}-${h}M${x + h * .02} ${y - h * .45}l${h * .26}-${h * .28}M${x + h * .03} ${y - h * .62}l-${h * .24}-${h * .22}M${x + h * .15} ${y - h * .6}l${h * .02}-${h * .2}"/>`;
  const BGS = {
    quarry: ['#5f9c96', '#f0c3a0', layer(.25, '<path fill="#a9ccd0" d="M0 204l60-110 44 52 60-92 64 110 50-60 122 100z"/>') + layer(.5, cliffs), '#4c6a5c', '#7f9a8a'],
    forest: ['#4f8a84', '#d9e3c4', layer(.25, [10, 70, 140, 200, 270, 340].map((x, i) => pine(x + 20, 208, 130 + i % 3 * 24, '#5d8f7c')).join('')) + layer(.5, [40, 130, 215, 310].map((x, i) => pine(x, 210, 150 + i % 2 * 30, '#336350')).join('')), '#2d5a47', '#5b9070'],
    trail: ['#5f9c96', '#f0c3a0', layer(.2, '<path fill="#a9ccd0" d="M0 204l70-130 50 62 50-82 74 118 46-54 110 86z"/><path fill="#e9f6f5" d="M70 74l24 30-14-4-9 12-15-10zM170 54l25 40-14-6-10 13-17-16z"/>') + layer(.5, '<path fill="#83a79c" d="M0 206v-40q60-40 130-6 70 26 140-10 70-26 130 16v40z"/>' + pine(60, 206, 90, '#336350') + pine(300, 206, 110, '#336350') + pine(336, 208, 70, '#3f7a5c')), '#3a6a52', '#6fa384'],
    fen: ['#39595f', '#b7c59b', '<circle cx="66" cy="62" r="22" fill="#f3ead6" opacity=".85"/>' + layer(.25, [30, 120, 230, 320].map((x, i) => bare(x, 206, 120 + i % 2 * 30, '#6f8f84')).join('')) + layer(.5, '<path fill="#4a6b5e" d="M0 206v-20q80-16 160-4 100 14 240-2v26z"/><path fill="#7fa89d" d="M40 194h90l-8 5H52zM230 192h120l-14 6h-94z"/>' + bare(80, 208, 150, '#2f4a42') + bare(290, 208, 170, '#2f4a42') + '<path fill="#33453f" d="M176 200v-52l18-20 18 20v52z"/><path fill="#ffd27a" opacity=".7" d="M190 158h8v12h-8z"/>'), '#2b4a40', '#5f8a6c'],
    ridge: ['#2c4c66', '#9cc3cf', '<g fill="#fff" opacity=".7"><circle cx="40" cy="40" r="1.6"/><circle cx="120" cy="24" r="1.3"/><circle cx="200" cy="50" r="1.6"/><circle cx="330" cy="30" r="1.6"/></g><path fill="none" stroke="#8ff0c8" stroke-width="13" opacity=".28" d="M-10 70q90-50 180-14t200-20"/><path fill="none" stroke="#a9b8ff" stroke-width="8" opacity=".25" d="M-10 92q100-46 190-12t190-22"/>' + layer(.25, '<path fill="#6d9bab" d="M0 204L90 60l50 70 70-96 90 120 50-50 50 100z"/><path fill="#e9f6f5" d="M210 34l32 43-16-4-12 14-22-16zM90 60l22 31-14-3-10 10-14-13z"/>') + layer(.5, '<path fill="#b9d6de" d="M0 206v-30l60-24 80 30 90-44 80 40 90-24v52z"/><path fill="#8fb6c2" d="M60 152l80 30 0 24H20zM230 138l80 40v28H200z"/>'), '#dcebee', '#a9c6ce'],
  };
  const sky = (bg, id) => `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="-60" x2="0" y2="260"><stop stop-color="${BGS[bg][0]}"/><stop offset=".85" stop-color="${BGS[bg][1]}"/></linearGradient></defs><path fill="url(#${id})" d="M-460-400h1280v660H-460z"/>${BGS[bg][2]}`;
  const ground = bg => `<path fill="${BGS[bg][3]}" d="M-460 200h1280v80H-460z"/>${tufts(BGS[bg][4])}`;

  // o: bg, act, heap, foe, x, label, struck
  function stage(o) {
    const bg = BGS[o.bg] ? o.bg : 'quarry', big = { keeper: 1.12, serpent: 1.05, jotun: .84 }[o.foe] || 1, tall = ['keeper', 'serpent', 'jotun', 'troll', 'ridgetroll'].includes(o.foe), x = o.x || (!o.foe ? 140 : big > 1 || o.foe === 'jotun' ? 92 : 110);
    return `<div class="stage"><svg viewBox="${tall ? '-33 -50 427 290' : o.foe ? '0 -20 360 260' : '0 0 360 240'}" preserveAspectRatio="xMidYMax ${o.foe ? 'meet' : 'slice'}" role="img" aria-label="${o.label || ''}">
      ${sky(bg, 'sky-' + bg)}${ground(bg)}<ellipse cx="${x + 4}" cy="206" rx="36" ry="5" fill="#0c2422" opacity=".3"/>
      ${o.foe ? `<ellipse cx="276" cy="207" rx="52" ry="6" fill="#0c2422" opacity=".3"/><g transform="translate(272 208) scale(${big})"><g class="${o.struck ? 'struck' : ''}"><g class="foe-in">${FOES[o.foe]}</g></g></g>` : ''}
      <g data-act="${o.act}" data-heap="${o.heap || 0}" transform="translate(${x} 206) scale(${o.foe ? 1.1 : 1.22})"></g></svg></div>`;
  }
  const portrait = (id, cls = '') => `<svg class="foe-pic ${cls}" viewBox="-84 -212 168 222" aria-hidden="true">${FOES[id]}</svg>`;

  // ---------- Home: your camp, with the realm's boss looming behind fog that thins as you get stronger ----------
  function camp(o) {
    const k = Math.min(1, o.clear), house = o.realm === 0
      ? '<path fill="#e2d9c4" d="M6 206l34-54 36 54z"/><path fill="#b9ac94" d="M40 152l36 54H50z"/><path fill="#33453f" d="M30 206l10-30 10 30z"/>'
      : `<path fill="#5b3a28" d="M-8 206v-36h88v36z"/><path fill="${o.realm === 2 ? '#e9f6f5' : '#6d7d4e'}" d="M-20 174q24-10 34-44h44q12 34 34 44z"/><path fill="#8a5a3b" d="M-22 176l36-50 5 3-34 50zM94 176l-36-50-5 3 34 50z"/><path fill="#25100a" d="M26 206v-24q10-12 20 0v24z"/><path fill="#ffb27d" d="M58 184h11v9H58z"/>${o.realm === 2 ? '<path fill="#8a5a3b" d="M10 126l-10-10 14 4zM62 126l10-10-14 4z"/>' : ''}`;
    const poles = Math.min(5, o.kills), skull = i => `<g transform="translate(${196 + i * 13} ${212 + i % 2 * 5})"><path stroke="#6d452e" stroke-width="2.5" d="M0 0v-24"/><path fill="#f3ead6" d="M-5-29q0-6 5-6t5 6l-2 6h-6z"/><path fill="#33453f" d="M-3-30h2v2h-2zM1-30h2v2H1z"/></g>`;
    return `<svg class="scene" viewBox="0 0 360 240" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Your camp in ${o.place}. ${o.bossName} stands ${k < .5 ? 'hidden in fog' : k < 1 ? 'half hidden in thinning fog' : 'in plain sight'}.">
      <defs><linearGradient id="fog" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#dfeae5" stop-opacity="0"/><stop offset=".35" stop-color="#dfeae5"/><stop offset="1" stop-color="#dfeae5" stop-opacity=".9"/></linearGradient><radialGradient id="glow"><stop stop-color="#ffb27d" stop-opacity=".75"/><stop offset="1" stop-color="#ffb27d" stop-opacity="0"/></radialGradient></defs>
      ${sky(o.bg, 'sky-camp')}<g transform="translate(286 204) scale(.92)"><g class="foe-in">${FOES[o.boss]}</g></g>
      <path fill="url(#fog)" opacity="${(.93 * (1 - k)).toFixed(2)}" d="M130 20h300v186H130z" mask="url(#side)"/><mask id="side"><linearGradient id="sg"><stop stop-color="#000"/><stop offset=".35" stop-color="#fff"/></linearGradient><path fill="url(#sg)" d="M130 0h300v240H130z"/></mask>
      ${ground(o.bg)}${house}
      <circle cx="172" cy="196" r="44" fill="url(#glow)"/><path fill="#e8824a" class="flame" d="M172 176q15 16 9 29h-19q-7-13 4-19 1 6 4 6 5-7 2-16z"/><path fill="#ffe0b8" d="M172 192q7 8 4 14h-9q-3-8 5-14z"/><path stroke="#6d452e" stroke-width="4" stroke-linecap="round" d="M159 210l26-5M159 205l26 5"/>
      ${Array.from({ length: poles }, (_, i) => skull(i)).join('')}
      <g data-act="${o.act}" data-heap="2" transform="translate(106 212) scale(.66)"></g></svg>`;
  }

  const demo = o => `<svg class="demo" viewBox="-84 -138 168 154" role="img" aria-label="How to do it: ${o.label}"><path stroke="#5f9c96" stroke-width="3" stroke-linecap="round" d="M-60 3H60"/><g data-demo="${o.id}" data-kit="${o.kit || ''}" data-pair="${o.pair ? 1 : 0}"></g></svg>`;

  const ITEMS = {
    axe: '<g transform="translate(-15)"><path fill="#8a5a3b" d="M52 28h12l4 84H56z"/><path fill="#b98254" d="M52 28h5l4 84h-5z"/><path fill="#e8824a" d="M46 16h26q16 0 32-9-3 24 0 45-16-10-32-9H46z"/><path fill="#ffb27d" d="M104 7q-3 24 0 45l-9-5q-3-17 0-36z"/><path fill="#b85a2b" d="M46 34h26q12 0 23 4v9q-11-4-23-4H46z"/></g>',
    shield: '<circle cx="60" cy="60" r="52" fill="#6d452e"/><circle cx="60" cy="60" r="46" fill="#e8824a"/><path fill="#f3ead6" d="M60 60V14a46 46 0 0 1 46 46zM60 60v46a46 46 0 0 1-46-46z"/><circle cx="60" cy="60" r="14" fill="#c3d3cf"/><circle cx="60" cy="60" r="7" fill="#748d82"/>',
    cloak: '<path fill="#5b4334" d="M34 18q26-12 52 0 22 30 26 88l-12-6-12 12-14-10-14 12-14-12-14 10-12-12-12 6q4-58 26-88z"/><path fill="#8a6a52" d="M34 18q26-12 52 0l8 14-10 2-6 10-10-8-8 10-8-10-10 8-6-10-10-2z"/><circle cx="60" cy="36" r="7" fill="#e8c97f"/>',
    spear: '<path stroke="#8a5a3b" stroke-width="7" stroke-linecap="round" d="M14 110L84 34"/><path fill="#c3d3cf" d="M78 28l34-22-18 36-12 2z"/><path fill="#f6fbf8" d="M80 30l32-24-24 34z"/><path stroke="#a63d2f" stroke-width="9" d="M70 49l8-9"/>',
    helm: '<path fill="#8fb3bd" d="M16 78q0-58 44-60 44 2 44 60z"/><path fill="#c3dbe0" d="M16 78q0-58 44-60-22 20-20 60z"/><path fill="#e8824a" d="M12 72h96v14H12z"/><path fill="#dff2f5" d="M54 72h12l-2 36h-8zM54 20l6-14 6 14z"/><path fill="#6d9bab" d="M18 86h22l-6 22H22zM80 86h22l-4 22H86z"/>',
    hammer: '<path fill="#6d452e" d="M54 40h13l3 74H51z"/><path fill="#8fb3bd" d="M16 10h88v36H16z"/><path fill="#dff2f5" d="M16 10h88v10H16z"/><path fill="none" stroke="#e8824a" stroke-width="4" d="M52 22l16 16M68 22L52 38"/><path stroke="#e8c97f" stroke-width="4" d="M52 62h17M51 80h19M51 98h19"/>',
    rune: '<path fill="#748d82" d="M30 114L24 40 46 8l34 4 16 36-6 66z"/><path fill="#92aa9e" d="M30 114L24 40 46 8l10 2-14 34 4 70z"/><path fill="none" stroke="#ffb27d" stroke-width="5" stroke-linecap="round" d="M62 34v28M62 40l14-8M62 52l14-8M56 76l18 22M74 76L56 98"/>',
  };
  function item(id, frac) {
    const y = 114 - 108 * Math.max(0, Math.min(1, frac));
    return `<svg class="item" viewBox="0 0 120 120" aria-hidden="true"><defs><clipPath id="cp-${id}"><path d="M0 ${y}h120v120H0z"/></clipPath></defs>
      <g opacity=".2" style="filter:grayscale(1) brightness(1.5)">${ITEMS[id]}</g><g clip-path="url(#cp-${id})">${ITEMS[id]}</g></svg>`;
  }
  return { camp, item, stage, demo, portrait, FOES };
})();
