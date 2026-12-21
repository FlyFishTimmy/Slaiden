// Pixel art lives here as text: one character per pixel, looked up in a palette.
// '.' is transparent. Shared letters: o outline, e eyes, w white, c cheeks,
// k skin, m mouth, h hair, t outfit, p pants, b body, s shade.

export const ART = {
  player: [
    '...oooooo...',
    '..ohhhhhho..',
    '.ohhhhhhhho.',
    '.ohhhhhhhho.',
    '.ohkkkkkkho.',
    '.okekkkkeko.',
    '.ockkkkkkco.',
    '..okkmmkko..',
    '..oooooooo..',
    '.otttttttto.',
    'okttttttttko',
    '.otttttttto.',
    '..oppooppo..',
    '..oo....oo..',
  ],
  // Long hair framing her face, a bow, and a dress with a little collar.
  // r = bow, l = leg.
  girl: [
    '...oooooo...',
    '..ohhhhrro..',
    '.ohhhhhrrro.',
    '.ohhhhhhhho.',
    '.ohkkkkkkho.',
    'ohkekkkkekho',
    'ohckkkkkkcho',
    'ohhkkmmkkhho',
    'ohhoooooohho',
    'ohttwwwwttho',
    'okttttttttko',
    '.otttttttto.',
    'otttttttttto',
    '.oooooooooo.',
    '...ol..lo...',
    '..oo....oo..',
  ],
  blob: [
    '............',
    '....oooo....',
    '..oobbbboo..',
    '.obbbbbbbbo.',
    '.obbbbbbbbo.',
    'obbebbbbebbo',
    'obbebbbbebbo',
    'obcbbeebbcbo',
    'obbbbbbbbbbo',
    'obsbbbbbbsbo',
    '.osssssssso.',
    '..oooooooo..',
  ],
  cat: [
    '.o........o.',
    'oco......oco',
    'obboooooobbo',
    'obbbbbbbbbbo',
    'obbebbbbebbo',
    'obbebbbbebbo',
    'ocbbbeebbbco',
    '.obbbbbbbbo.',
    '.obwwwwwwbo.',
    '.obwwwwwwbo.',
    '.obbbbbbbbo.',
    '..ooo..ooo..',
  ],
  bunny: [
    '...oo..oo...',
    '..oco..oco..',
    '..oco..oco..',
    '..oco..oco..',
    '.oobbbbbboo.',
    'obbbbbbbbbbo',
    'obbebbbbebbo',
    'ocbbbeebbbco',
    'obbbbbbbbbbo',
    '.obbwwwwbbo.',
    '.obbbbbbbbo.',
    '..oooooooo..',
  ],
  fox: [
    'o..........o',
    'oo........oo',
    'obo......obo',
    'obboooooobbo',
    'obbbbbbbbbbo',
    'obebbbbbbebo',
    'obwwbbbbwwbo',
    '.owwwweewwo.',
    '..owwwwwwo..',
    '..obbbbbbo..',
    '..obboobbo..',
    '..oo....oo..',
  ],
  dragon: [
    '..o......o..',
    '.oso....oso.',
    '.obboooobbo.',
    'obbbbbbbbbbo',
    'obebbbbbbebo',
    'obebbbbbbebo',
    'obbbbeebbbbo',
    'oobbbbbbbboo',
    'osobwwwwboso',
    '.oobwwwwboo.',
    '..obbbbbbo..',
    '..oo....oo..',
  ],
};

// Second walking frame: feet step inward.
const PLAYER_STEP = [...ART.player.slice(0, -1), '...oo..oo...'];
const GIRL_STEP = [...ART.girl.slice(0, -1), '...oo..oo...'];
export const STYLES = ['boy', 'girl'];

export const BASE = {
  o: '#4a3a4f', e: '#3b2d40', w: '#fffaf3', c: '#ff9fb2',
  k: '#ffe0c7', m: '#d9607e', p: '#4a3a4f', r: '#ff5a8a', l: '#ffe0c7',
};

export const HAIR = ['#7a5240', '#ff9fb2', '#2e2433', '#f2c46d', '#b9a8e6', '#e57f48'];
export const SHIRT = ['#8fb8ff', '#ffd27f', '#b8e3d0', '#ff8fab', '#b9a8e6', '#fffaf3'];

// Every hatchable species. Rarer ones are bigger, more detailed and fancier.
// rows use BASE letters plus the species' own palette; `shiny` swaps a few
// colours for the rare shiny variant.
export const PETS = {
  // ----- Common (12 px) -----
  mochi: { name: 'Cloud Blob', rarity: 'Common', rows: 'blob', pal: { b: '#c9f0e0', s: '#9fd9c2' }, shiny: { b: '#ffe6a8', s: '#f5c96a' } },
  duck: {
    name: 'Duckling', rarity: 'Common',
    rows: [
      '.....oo.....',
      '....oyyo....',
      '...oyyyyo...',
      '..oyyyyyyo..',
      '.oyyeyyeyyo.',
      '.oyyyaayyyo.',
      '.ocyaaaayco.',
      '.oyyyyyyyyo.',
      'oyyyyyyyyyyo',
      'osyyyyyyyyso',
      '.osssssssso.',
      '..oaaooaao..',
    ],
    pal: { y: '#ffe066', s: '#f5c542', a: '#ff9f45' }, shiny: { y: '#e8f4ff', s: '#c7d9f2' },
  },
  hamster: {
    name: 'Hamster', rarity: 'Common',
    rows: [
      '.oo......oo.',
      'ocbo....obco',
      'obbboooobbbo',
      'obbbbbbbbbbo',
      'obebbbbbbebo',
      'ocwbbeebbwco',
      'owwwbbbbwwwo',
      'owwwwwwwwwwo',
      '.owwwwwwwwo.',
      '.obwwwwwwbo.',
      '..obbbbbbo..',
      '...oo..oo...',
    ],
    pal: { b: '#f2b46d' }, shiny: { b: '#c9b8ff' },
  },
  frog: {
    name: 'Frog', rarity: 'Common',
    rows: [
      '.ooo....ooo.',
      'owweo..oewwo',
      'owweooooewwo',
      'obbbbbbbbbbo',
      'obbbbbbbbbbo',
      'ocbmmmmmmbco',
      '.obbbbbbbbo.',
      '.obwwwwwwbo.',
      'obbwwwwwwbbo',
      'obbbwwwwbbbo',
      '.oobbbbbboo.',
      'oboo....oobo',
    ],
    pal: { b: '#8fd16a', w: '#effadb' }, shiny: { b: '#ff9fb2' },
  },
  // ----- Uncommon -----
  pip: { name: 'Tabby Cat', rarity: 'Uncommon', rows: 'cat', pal: { b: '#ffd6a5', s: '#f2b77e' }, shiny: { b: '#d6d6e6', s: '#b3b3c9' } },
  bun: { name: 'Lop Bunny', rarity: 'Uncommon', rows: 'bunny', pal: { b: '#f2e9ff', s: '#cdbdf2' }, shiny: { b: '#ffd6e4', s: '#ffb0c8' } },
  turtle: {
    name: 'Turtle', rarity: 'Uncommon',
    rows: [
      '...ooooooo...',
      '..ohhdhdhho..',
      '.ohdhhhhhdho.',
      '.ohhooooohho.',
      'ohhobbbbbohho',
      'ohobebbbeboho',
      'ohobcbmbcboho',
      'ohhobbbbbohho',
      '.ohhooooohho.',
      '.ossssssssso.',
      'okko.....okko',
      '.oo.......oo.',
    ],
    pal: { h: '#6bbf8a', d: '#3f8f60', b: '#cdeaa0', s: '#c99a5b', k: '#cdeaa0' }, shiny: { h: '#ffb3cf', d: '#e07a9c' },
  },
  // ----- Rare (14 px) -----
  capy: {
    name: 'Capybara', rarity: 'Rare',
    rows: [
      '......ol......',
      '.....oyyo.....',
      '..oo.oyyo.oo..',
      '.obboooooobbo.',
      'obbbbbbbbbbbbo',
      'obbebbbbbbebbo',
      'obbbbbbbbbbbbo',
      'obcbbnnnnbbcbo',
      'obbbbnmmnbbbbo',
      '.obbbbbbbbbbo.',
      '.osbbbbbbbbso.',
      '..oooo..oooo..',
    ],
    pal: { b: '#b9875a', s: '#9a6c44', n: '#7a5236', y: '#ffb347', l: '#57a254' }, shiny: { b: '#e9d3b0', s: '#cdb08a', y: '#ff8fb0' },
  },
  penguin: {
    name: 'Penguin', rarity: 'Rare',
    rows: [
      '....oooooo....',
      '...oddddddo...',
      '..oddddddddo..',
      '.oddwwddwwddo.',
      '.odwewwwwewdo.',
      '.odcwwaawwcdo.',
      'oddwwwwwwwwddo',
      'odwwwwwwwwwwdo',
      '.odwwwwwwwwdo.',
      '.oddwwwwwwddo.',
      '..oddddddddo..',
      '...oaao.oaao..',
    ],
    pal: { d: '#3d4a6b', a: '#ffb347' }, shiny: { d: '#7a5bb5' },
  },
  ember: { name: 'Ember Fox', rarity: 'Rare', rows: 'fox', pal: { b: '#ff9f68', s: '#e57f48' }, shiny: { b: '#8fb8ff', s: '#6a94e0' } },
  // ----- Epic (16 px) -----
  axolotl: {
    name: 'Axolotl', rarity: 'Epic',
    rows: [
      'g.g..........g.g',
      '.gg.oooooooo.gg.',
      'ggggobbbbbbogggg',
      '.ggobbbbbbbbogg.',
      'gg.obebbbbebo.gg',
      '..obbebbbbebbo..',
      '..obcbmmmmbcbo..',
      '..obbbbmmbbbbo..',
      '..oswwwwwwwwso..',
      '.oobwwwwwwwwboo.',
      'obbobwwwwwwbobbo',
      '.oo.obbbbbbo.oo.',
      '....oo....oo....',
    ],
    pal: { b: '#ffb3cf', s: '#f48fb6', w: '#ffe1ec', g: '#ff6fa8', c: '#ff7fa8' }, shiny: { b: '#9fd8ff', s: '#7bbfee', w: '#e0f4ff', g: '#ffd27f' },
  },
  redpanda: {
    name: 'Red Panda', rarity: 'Epic',
    rows: [
      '.oo..........oo.',
      'oddo........oddo',
      'odbboooooooobbdo',
      'obbbbbbbbbbbbbbo',
      'obwwbbbbbbbbwwbo',
      'obwebbbbbbbbewbo',
      'obwwbbbwwbbbwwbo',
      '.owwwwweewwwwwo.',
      '..owwwwmmwwwwo..',
      '..oddbbbbbbddo..',
      '.oddbbbbbbbbddo.',
      '.oddbbbbbbbbddo.',
      '..ooo......ooo..',
    ],
    pal: { b: '#e8743b', d: '#5c2e2a' }, shiny: { b: '#f2e6d0', d: '#6b6b80' },
  },
  // ----- Legendary (18 px) -----
  nimbus: {
    name: 'Cloud Dragon', rarity: 'Legendary',
    rows: [
      '...y..........y...',
      '..oyo........oyo..',
      '..obboooooooobbo..',
      '.obbbbbbbbbbbbbbo.',
      '.obbeebbbbbbeebbo.',
      '.obbewbbbbbbewbbo.',
      '.obcbbbbmmbbbbcbo.',
      'ffobbbbbbbbbbbboff',
      'fffobvvvvvvvvbofff',
      'ffffobvvvyvvvbofff',
      '.fffobvvyyyvvboff.',
      '..ffobvvvyvvvbof..',
      '....obbbbbbbbbo...',
      '....obboo.oobbo...',
      '.....oo.....oo....',
    ],
    pal: { b: '#b8e3d0', v: '#fffaf3', y: '#ffd27f', f: '#e3f4ff' }, shiny: { b: '#7d6fd0', v: '#c9b8ff', f: '#ffd6e4' },
  },
  unicorn: {
    name: 'Starry Unicorn', rarity: 'Legendary',
    rows: [
      '........yy........',
      '.......oyyo.......',
      '..oo...oyyo...oo..',
      '.obboorrppttoobbo.',
      '.obrrppbbbbbbbbbo.',
      '.orppbeebbbbeebbo.',
      '.optbbewbbbbewbbo.',
      '.otcbbbbmmbbbbcbo.',
      '..obbbbbbbbbbbbo.r',
      '...obbbbbbbbbbo.rp',
      '..obbbbbbbbbbbbopt',
      '..obboobbbboobbo.t',
      '..oyyo......oyyo..',
    ],
    pal: { b: '#fffaf3', r: '#ff9fb2', p: '#b9a8e6', t: '#b8e3d0', y: '#ffd27f' }, shiny: { b: '#8f86d6', r: '#ffd27f', p: '#8fb8ff', t: '#ff9fb2' },
  },
};

export const PET_RARITIES = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];

/** Rows and palette for a pet, shiny or not. */
export function petArt(species, shiny = false) {
  const p = PETS[species] || PETS.mochi;
  const rows = typeof p.rows === 'string' ? ART[p.rows] : p.rows;
  return { rows, pal: { ...BASE, ...p.pal, ...(shiny ? p.shiny : {}) } };
}

export function petCanvas(species, scale = 4, shiny = false) {
  const a = petArt(species, shiny);
  return drawToCanvas(a.rows, a.pal, scale);
}

// Every fish has its own shape; rarer fish are bigger, fancier and cuter.
// All face left. Letters: o outline, b body, s belly, d markings, f fins,
// e eye, w eye shine, c blush, m whiskers / moon, h highlight, r patches.
export const FISH_SPRITES = {
  minnow: {
    rows: [
      '..oooo..o',
      '.obbbbofo',
      'obebbbbfo',
      '.ossssofo',
      '..oooo..o',
    ],
    pal: { o: '#5b6b80', b: '#b8c7d9', s: '#eef3f9', f: '#9fb0c4', e: '#2b2f3a' },
  },
  carp: {
    rows: [
      '....ooooo....',
      '..oobdbdbo.oo',
      '.obbbbbbbbofo',
      'oebbdbdbbbbfo',
      'mossssssssofo',
      '.moossssoo.oo',
      '....oooo.....',
    ],
    pal: { o: '#5c4020', b: '#c9a26b', d: '#a87f4a', s: '#efdcb5', f: '#b58c55', e: '#2a1f14', m: '#8a6a40' },
  },
  sunfish: {
    rows: [
      '....oooooo...',
      '..oofffffoo..',
      '.obbbbbbbbbo.',
      'obedbbbbbbboo',
      'odbbbbbbbbbfo',
      'odsssssssssfo',
      '.osssssssssoo',
      '..oosssssoo..',
      '....oooooo...',
    ],
    pal: { o: '#8a4a12', b: '#ffb347', s: '#ffe08a', d: '#4f9ad8', f: '#ff8a3a', e: '#2a1a0a' },
  },
  koi: {
    rows: [
      '....ooooo.......',
      '..oobbrrbo....oo',
      '.obbrrrbbbo..off',
      'obewbbrrbbbbooff',
      'obbbbbbbrrbbbfff',
      '.osssbbbbbbooff.',
      '..oosssssoo..off',
      '....ooooo.....oo',
    ],
    pal: { o: '#7a3a34', b: '#fff6ea', r: '#ff5a3c', s: '#ffe9dc', f: '#ffb3a0', e: '#2a1a1a', w: '#ffffff' },
  },
  moonfish: {
    rows: [
      '.....oooooo.....',
      '...oobbbbbboo...',
      '..obbbbbbbbbbo..',
      '.obeewbbbmmbbbo.',
      '.obeebbbmbbbbbof',
      'obbbbbbbmbbbbbff',
      'obcbbbbbbmmbbbff',
      '.osbbbbbbbbbbsof',
      '.osssssssssssoof',
      '..oosssssssoo..f',
      '....oooooooff..f',
      '...........fff..',
    ],
    pal: { o: '#3e3a7a', b: '#a9b4f0', s: '#dfe3ff', m: '#fff3b0', f: '#c9b8ff', e: '#1f1b33', w: '#ffffff', c: '#ff9fd2' },
  },
  goldkoi: {
    rows: [
      '......o.o.o...........',
      '.....ogpgpgo..........',
      '....oobbbbbboo....oooo',
      '..oobhhbbbbdbbo..offft',
      '.obhhbbbdbbbbdbbo.offo',
      'obeewbbdbbbbdbbbbooffo',
      'obeebbbbbbdbbbbdbbbffo',
      'mobcbbbbdbbbbdbbbooffo',
      '.mossssssssssssoo.offo',
      '..oossfsssssoo...offft',
      '....ooffoooo.....oooo.',
      '......ff..............',
    ],
    pal: { o: '#8a4a00', b: '#ffcf4a', h: '#fff6c8', d: '#f0a020', s: '#fff0b0', f: '#ff9f1c', t: '#ffe066', e: '#3b2408', w: '#ffffff', c: '#ff9fb2', g: '#ffe066', p: '#ff6fa8', m: '#c87a10' },
  },
  // ---------- river ----------
  darter: {
    rows: ['...oooooo...o', '.oobbbbbbbofo', 'oewddddddddfo', '.ossssssssofo', '...oooooo...o'],
    pal: { o: '#4a5f78', b: '#c9d6e3', d: '#5aa9e6', s: '#f4f8fb', f: '#a9bccf', e: '#22283a', w: '#ffffff' },
  },
  trout: {
    rows: ['....ooooo....', '..oobdbdbo.oo', '.obbdbbdbbofo', 'oebbbbbbbbbfo', '.ossssssssofo', '..oooooooo.oo'],
    pal: { o: '#3f5230', b: '#8fae6a', d: '#4f6b3a', s: '#f1e6c8', f: '#7c9a5a', e: '#1f2a18' },
  },
  loach: {
    rows: ['...ooooooooo..', '.oobdbdbdbdbof', 'oebbbbbbbbbbff', 'mossssssssssof', '.m.ooooooooo..'],
    pal: { o: '#5c3a20', b: '#d9a066', d: '#7a5230', s: '#f6e2c0', f: '#c48a50', e: '#2a1a0a', m: '#7a5230' },
  },
  crayfish: {
    rows: ['.oo...........', 'occo.oooooo...', '.oocobbbbbboo.', '...obewbbbbbbo', '.oocobbbbbboto', 'occo.oddddoto.', '.oo...o.o.ooo.'],
    pal: { o: '#7a2a22', c: '#ff6f5a', b: '#ff8a6a', d: '#ffb39a', t: '#e0553f', e: '#2a1010', w: '#ffffff' },
  },
  salmon: {
    rows: ['.....oooooo.....', '...oobbdbdbbo.oo', '..obbbbbbbbbbofo', 'obewbbbbbbbbbbff', 'oppppppppppppoff', '.osssssssssssofo', '..oossssssoo..oo', '....oooooo......'],
    pal: { o: '#3e5266', b: '#9fb7c9', d: '#5e7a91', p: '#ff8fa3', s: '#f2f6fa', f: '#7f9bb0', e: '#1c2430', w: '#ffffff' },
  },
  mooneel: {
    rows: ['..oooo..............', '.obbbboooooooooo....', 'oewbbbbbbbbbbbbbooo.', 'obbmbbbmbbbbmbbbbbfo', '.osssssssssssssooofo', '..oooooooooooooo..o.'],
    pal: { o: '#2d2a5c', b: '#5a5fb0', m: '#fff3b0', s: '#a9b4f0', f: '#7c7fd0', e: '#fff3b0', w: '#ffffff' },
  },
  rainbow: {
    rows: ['......oooooooo......', '....oobbdbbdbboo..oo', '..oobbbbbbbbbbbbo.of', '.obewbbbbbbbbbbbbbff', 'obryguvryguvryguvbff', 'osssssssssssssssooff', '.osssssssssssssoo.of', '..ooosssssssooo...oo', '.....ooooooo........'],
    pal: { o: '#4a3a6a', b: '#cfe6d8', d: '#8aa99a', r: '#ff6f7f', y: '#ffd27f', g: '#7cc461', u: '#5aa9e6', v: '#b9a8e6', s: '#f6fbf8', f: '#ff9fd2', e: '#2a2040', w: '#ffffff' },
  },
  // ---------- sea ----------
  sardines: {
    rows: ['.oooo........', 'oebbfo.......', '.oooo..oooo..', '......oebbfo.', '.oooo..oooo..', 'oebbfo.......', '.oooo........'],
    pal: { o: '#3e5a78', b: '#b8d0e6', f: '#8fa9c2', e: '#1a2838' },
  },
  clownfish: {
    rows: ['...oooooo...', '.oobwbbwbo.o', 'oebbwbbwbbof', 'obbbwbbwbbff', '.oobwbbwbo.f', '...oooooo..o'],
    pal: { o: '#5a2a10', b: '#ff8a3a', w: '#fff6ea', f: '#ff6a1a', e: '#1a0a04' },
  },
  starfish: {
    rows: ['.....o.....', '....obo....', '....obo....', 'oooobbboooo', 'obbbebebbbo', '.obbbmbbbo.', '..obbbbbo..', '.obbboobbo.', 'obbo...obbo', 'oo.......oo'],
    pal: { o: '#a8432a', b: '#ffb36b', e: '#3a1a10', m: '#e0457b' },
  },
  seahorse: {
    rows: ['..ooo....', '.obbbo...', 'oobebbo..', '...obbo..', '..obbbfo.', '..obbbbfo', '..osbbbo.', '..osbbo..', '...obbo..', '...obo...', '..obo....', '..obbo...', '...oo....'],
    pal: { o: '#8a4a12', b: '#ffd27f', s: '#fff0b0', f: '#ff9fb2', e: '#2a1a0a' },
  },
  puffer: {
    rows: ['...o.o.o.o...', '..ooooooooo..', '.obbbbbbbbbo.', 'obewbbdbbdbbo', 'obcbbdbbdbbof', 'obbbbbbbbbbof', 'ossssssssssof', '.osssssssso.f', '..ooooooooo..', '...o.o.o.o...'],
    pal: { o: '#6b5a20', b: '#f2d46b', d: '#a8892e', s: '#fff3c4', f: '#e0b84a', c: '#ff9fb2', e: '#2a2008', w: '#ffffff' },
  },
  octopus: {
    rows: ['....ooooooo....', '...obbbbbbbo...', '..obbhbbbbbbo..', '..obbbbbbbbbo..', '..obewbbbewbo..', '..obbbbbbbbbo..', '..obcbbmbbcbo..', '...obbbbbbbo...', '..obobobobobo..', '.obo.obobo.obo.', 'obo..obobo..obo', 'oo..obo.obo..oo', '....oo...oo....'],
    pal: { o: '#5a2a5c', b: '#c98bd6', h: '#f0d0ff', c: '#ff9fd2', m: '#5a2a5c', e: '#2a1030', w: '#ffffff' },
  },
  moonjelly: {
    rows: ['...ooooooo...', '.oobbbbbbboo.', 'obbhhbbbbbbbo', 'obhbbbmbbbbbo', 'obbbbmmmbbbbo', 'obbebbbbbebbo', 'oobbbbcbbbboo', '.t.t.t.t.t.t.', '.t..t.t.t..t.', 't..t..t..t..t', '.t..t...t..t.', '..t..t.t..t..'],
    pal: { o: '#6a5aa0', b: '#d9d2ff', h: '#ffffff', m: '#fff3b0', t: '#b9a8e6', c: '#ff9fd2', e: '#2a2050' },
  },
  pearlwhale: {
    rows: ['..........w.w.........', '...........w..........', '......oooooooooo......', '....oobbbbbbbbbboo....', '..oobbhhbbbbbbbbbbo..o', '.obbbbbbbbbbbbbbbbbofo', 'obewbbbbbbbbbbbbbbbbfo', 'obbbbbcbbbbbbbbbbbbofo', 'osssssssssssssssssoo.o', '.ossspssspssspssso....', '..oossssssssssoo......', '....oooooooooo........'],
    pal: { o: '#2f4a7a', b: '#8fc0f0', h: '#e8f6ff', s: '#f2f8ff', p: '#ffd6f0', c: '#ff9fb2', f: '#6fa0d8', w: '#ffffff', e: '#14223a' },
  },
};


const TOKEN_ART = [
  '...oo...',
  '..obbo..',
  '.obllbo.',
  'obllbbbo',
  'obbbbbbo',
  '.obbbbo.',
  '..obbo..',
  '...oo...',
];

/** Phaser texture of a fish (faces left). */
export function fishTexture(scene, id) {
  const f = FISH_SPRITES[id];
  return ensure(scene, `fish_${id}`, f.rows, f.pal);
}

/** Canvas of a fish (or the token, when id is null) for HTML panels, `scale` px per pixel. */
export function fishCanvas(id, scale = 4) {
  if (!id || !FISH_SPRITES[id]) return drawToCanvas(TOKEN_ART, { o: BASE.o, b: '#b9a8e6', l: '#e6dcff' }, scale);
  return drawToCanvas(FISH_SPRITES[id].rows, FISH_SPRITES[id].pal, scale);
}

const SPARKLE = ['..w..', '.wyw.', 'wyyyw', '.wyw.', '..w..'];
export function sparkleTexture(scene) {
  return ensure(scene, 'sparkle', SPARKLE, { w: '#ffffff', y: '#fff3b0' });
}
export function bubbleTexture(scene) {
  return ensure(scene, 'bubble', ['.w.', 'w.h', '.w.'], { w: '#e8fbff', h: '#ffffff' });
}

const HEART_BUBBLE = [
  'ooooooooo',
  'owwwwwwwo',
  'owwhwhwwo',
  'owwhhhwwo',
  'owwwhwwwo',
  'owwwwwwwo',
  'ooooooooo',
  '...oo....',
  '....o....',
];

export function heartBubbleTexture(scene) {
  return ensure(scene, 'heart_bubble', HEART_BUBBLE, { o: BASE.o, w: '#fff6ea', h: '#ff7f9f' });
}

/** Turns a flat array of hex colours (null = clear) into a canvas, 1 px per entry. */
export function gridToCanvas(pixels, w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    const c = pixels[i];
    if (!c) continue;
    const n = parseInt(c.slice(1, 7), 16);
    img.data[i * 4] = n >> 16;
    img.data[i * 4 + 1] = (n >> 8) & 255;
    img.data[i * 4 + 2] = n & 255;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/** The stand frame for a look (for previews). */
// ---------- clothes ----------
// Tops recolour the outfit (t) and can add a pattern; hats are drawn over the
// head (rows above the head are added when a hat sticks up). Names and prices
// are in clothes.js.
export const TOPS = {
  tee_blue: { color: '#8fb8ff' }, tee_yellow: { color: '#ffd27f' }, tee_mint: { color: '#b8e3d0' },
  tee_pink: { color: '#ff8fab' }, tee_lilac: { color: '#b9a8e6' }, tee_cream: { color: '#fffaf3' },
  stripes: { color: '#ff8fab', pattern: 'stripes' },
  overalls: { color: '#fffaf3', pattern: 'overalls', accent: '#5a8fd6' },
  heart_sweater: { color: '#ffd6df', pattern: 'heart', accent: '#e0457b' },
  sailor: { color: '#fffaf3', pattern: 'sailor', accent: '#3d4a8a' },
  star_sweater: { color: '#4b4290', pattern: 'star', accent: '#ffd27f' },
};
export const HATS = {
  beanie: { at: -1, rows: ['.....WW.....', '...ooBBoo...', '..oBBBBBBo..', '.oBBBBBBBBo.', '.oDDDDDDDDo.'], pal: { B: '#ff8fab', D: '#e0457b', W: '#fffaf3' } },
  flower_crown: { at: 0, rows: ['..FYGFYGFY..'], pal: { F: '#ff9fb2', Y: '#ffe27a', G: '#57a254' } },
  cat_ears: { at: -2, rows: ['..o......o..', '.oCo....oCo.'], pal: { C: '#ff9fb2' } },
  straw_hat: { at: -1, rows: ['...oooooo...', '..oSSSSSSo..', '..oRRRRRRo..', 'oSSSSSSSSSSo', '.oooooooooo.'], pal: { S: '#e8c88a', R: '#ff8fab' } },
  bunny_ears: { at: -4, rows: ['...oo..oo...', '..oWo..oWo..', '..oCo..oCo..', '..oCo..oCo..'], pal: { W: '#fffaf3', C: '#ffd6df' } },
  frog_hat: { at: -2, rows: ['.ooo....ooo.', '.oWEo..oEWo.', '..oGGGGGGo..', '.oGGGGGGGGo.', '.oGGGGGGGGo.', '.oGGGGGGGGo.'], pal: { G: '#7cc461', W: '#fffaf3', E: '#3b2d40' } },
};

/** The look's top: falls back to the old outfit colour. */
const topOf = (look) => TOPS[look.top] || { color: look.shirt || TOPS.tee_blue.color };

/** Rows for a look (stand or step frame), with clothes applied. */
export function dressRows(look, step = false) {
  const girl = look.style === 'girl';
  let rows = (girl ? (step ? GIRL_STEP : ART.girl) : (step ? PLAYER_STEP : ART.player)).slice();
  const top = topOf(look), hat = HATS[look.hat];
  // patterns on the outfit rows
  const torso = rows.map((r, i) => (r.includes('t') ? i : -1)).filter((i) => i >= 0);
  if (top.pattern) {
    const first = torso[0] + (girl ? 1 : 0); // the girl's first row is her collar
    rows = rows.map((r, i) => {
      const k = torso.indexOf(i);
      if (k < 0) return r;
      const rel = i - first;
      return [...r].map((ch, x) => {
        if (ch !== 't') return ch;
        switch (top.pattern) {
          case 'stripes': return k % 2 ? 'w' : 't';
          case 'overalls': return k === 0 ? (x === 3 || x === 8 ? 'a' : 't') : (k === 1 && x === 5 ? 'Y' : 'a');
          case 'heart': return (rel === 0 && (x === 4 || x === 7)) || (rel === 1 && x >= 4 && x <= 7) || (rel === 2 && (x === 5 || x === 6)) ? 'a' : 't';
          case 'star': return (rel === 0 && (x === 5 || x === 6)) || (rel === 1 && x >= 4 && x <= 7) || (rel === 2 && (x === 5 || x === 6)) ? 'a' : 't';
          case 'sailor': return k === 0 && !girl ? (x === 5 || x === 6 ? 'w' : 'a') : (rel === 1 && (x === 5 || x === 6) ? 'R' : (k === 0 ? 'a' : 't'));
          default: return ch;
        }
      }).join('');
    });
  }
  if (hat) {
    if (girl) rows = rows.map((r) => r.replace(/r/g, 'h')); // the bow comes off for a hat
    const add = Math.max(0, -hat.at);
    const W = rows[0].length;
    rows = [...Array(add).fill('.'.repeat(W)), ...rows];
    hat.rows.forEach((hr, i) => {
      const y = i + (hat.at < 0 ? 0 : hat.at);
      rows[y] = [...rows[y]].map((ch, x) => (hr[x] && hr[x] !== '.' ? hr[x] : ch)).join('');
    });
  }
  return rows;
}

/** The stand frame for a look (for previews). */
export const playerRows = (look) => dressRows(look);

export function playerPalette(look) {
  const top = topOf(look), hat = HATS[look.hat];
  return { ...BASE, h: look.hair, t: top.color, a: top.accent || top.color, Y: '#ffe27a', R: '#e0457b', ...(hat ? hat.pal : {}) };
}

/** A string that changes whenever the look does. */
export const lookKey = (look) => [look.style || 'boy', look.hair, look.top || look.shirt, look.hat || ''].join('|');

export function drawToCanvas(rows, pal, scale = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = rows[0].length * scale;
  canvas.height = rows.length * scale;
  const ctx = canvas.getContext('2d');
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const color = pal[row[x]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  });
  return canvas;
}

function ensure(scene, key, rows, pal) {
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, drawToCanvas(rows, pal));
  return key;
}

/** Returns [standKey, stepKey] textures for a player look. */
export function playerTextures(scene, look) {
  const id = `player_${lookKey(look)}`.replace(/[#|]/g, '_');
  const pal = playerPalette(look);
  return [ensure(scene, id, dressRows(look), pal), ensure(scene, id + '_step', dressRows(look, true), pal)];
}

export function petTexture(scene, species, shiny = false) {
  const a = petArt(species, shiny);
  return ensure(scene, `pet_${species}${shiny ? '_shiny' : ''}`, a.rows, a.pal);
}
