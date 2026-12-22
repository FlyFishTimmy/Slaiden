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
  // ----- new friends (their habitats are in catalog.js) -----
  hedgehog: {
    name: 'Hedgehog', rarity: 'Common',
    rows: [
      '.o.o.oo.o.o.',
      'oddddddddddo',
      'oddddddddddo',
      'oddbbbbbbddo',
      'odbbbbbbbbdo',
      'odbebbbbebdo',
      'odcbbnnbbcdo',
      'oddbbbbbbddo',
      '.oddssssddo.',
      'oddssssssddo',
      '.oddddddddo.',
      '..oo....oo..',
    ],
    pal: { d: '#8a6a50', b: '#f2dcc0', s: '#e8c9a8', n: '#3b2d40' }, shiny: { d: '#b9a8e6', s: '#f0e0ff' },
  },
  snail: {
    name: 'Mossy Snail', rarity: 'Uncommon',
    rows: [
      '.o..o.........',
      '.e..e...oooo..',
      '.o..o..ohmmho.',
      '.obbo.ohvvvho.',
      'obbbbohvhhhvho',
      'obebeohvhvhvho',
      'obcbcohvhhvho.',
      'obbbbohhvvvho.',
      'obbbbbohhhhoo.',
      'osbbbbbbbbbbbo',
      '.osssssssssso.',
      '..oooooooooo..',
    ],
    pal: { b: '#f2e1c9', s: '#e0c9a8', h: '#c99a5b', v: '#8a5a3c', m: '#7cc461' }, shiny: { h: '#9fd8ff', v: '#5a7fd6', m: '#ffd27f' },
  },
  tanuki: {
    name: 'Tanuki', rarity: 'Uncommon',
    rows: [
      '.oo......oo.',
      'obbo....obbo',
      'obbboooobbbo',
      'obbbbbbbbbbo',
      'obddbbbbddbo',
      'odedbbbbdedo',
      'obddbnnbddbo',
      '.obwwwwwwbo.',
      '.obbwwwwbbo.',
      'obbbbbbbbbbo',
      '.obbbbbbbbo.',
      '..oo....oo..',
    ],
    pal: { b: '#c8a27a', d: '#5c4636', w: '#f6ead8', n: '#3b2d40' }, shiny: { b: '#e6e2f2', d: '#6a5f8a' },
  },
  panda: {
    name: 'Bamboo Panda', rarity: 'Rare',
    rows: [
      '.oo...ll...oo.',
      'oddo...l..oddo',
      'oddooooooooddo',
      '.owwwwwwwwwwo.',
      'owwwwwwwwwwwwo',
      'owddwwwwwwddwo',
      'owdewwwwwwedwo',
      'owddwwnnwwddwo',
      'owcwwwmmwwwcwo',
      '.owwwwwwwwwwo.',
      'oddwwwwwwwwddo',
      'oddwwwwwwwwddo',
      '.odddo..odddo.',
      '..ooo....ooo..',
    ],
    pal: { d: '#3b3440', w: '#fdfbf7', l: '#57a254', n: '#3b2d40' }, shiny: { d: '#c0607e', l: '#ffd27f' },
  },
  fennec: {
    name: 'Fennec Fox', rarity: 'Rare',
    rows: [
      'oo..........oo',
      'obo........obo',
      'obpo......opbo',
      'obppo....oppbo',
      'obppboooobppbo',
      '.obbbbbbbbbbo.',
      '.obebbbbbbebo.',
      '.ocwwwnnwwwco.',
      '..owwwmmwwwo..',
      '..obbbbbbbbo..',
      '.obbwwwwwwbbo.',
      '.obbbbbbbbbbo.',
      '..oo......oo..',
    ],
    pal: { b: '#f2d6a0', p: '#ffb3c0', w: '#fffaf0', n: '#4a3a4f' }, shiny: { b: '#f2f2f8', p: '#b9a8e6' },
  },
  otter: {
    name: 'River Otter', rarity: 'Rare',
    rows: [
      '..oo......oo..',
      '.obbo....obbo.',
      '.obbboooobbbo.',
      'obbbbbbbbbbbbo',
      'obbebbbbbbebbo',
      'hbcwwwnnwwwcbh',
      'obbwwwmmwwwbbo',
      '.obbwwwwwwbbo.',
      'obbbkkkkkkbbbo',
      'obbkqqqqqqkbbo',
      '.obbkkkkkkbbo.',
      '.obbbbbbbbbbo.',
      '..oooo..oooo..',
    ],
    pal: { b: '#9a6c44', w: '#e9d3b0', h: '#4a3a4f', k: '#7a5236', q: '#ffb3cf', n: '#3b2d40' }, shiny: { b: '#5f6b8a', w: '#d6e0f2', q: '#ffd27f' },
  },
  seal: {
    name: 'Snow Seal Pup', rarity: 'Epic',
    rows: [
      '..........y.y...',
      '...........y....',
      '.....oooooo.y.y.',
      '...oobbbbbboo...',
      '..obbbbbbbbbbo..',
      '.obbbbbbbbbbbbo.',
      '.obbeebbbbeebbo.',
      '.obbewbbbbewbbo.',
      '.obcbbbnnbbbcbo.',
      '.obbbbbmmbbbbbo.',
      'oobbbbbbbbbbbboo',
      'ofobbbbbbbbbbofo',
      '.oobbbbbbbbbboo.',
      '..obbbbbbbbbbo..',
      '...oobbbbbboo...',
      '.....oooooo.....',
    ],
    pal: { b: '#f4f8ff', f: '#c9d6ea', y: '#9fd8ff', n: '#3b2d40' }, shiny: { b: '#ffe6f0', f: '#ffb3cf', y: '#ffd27f' },
  },
  kitsune: {
    name: 'Lantern Kitsune', rarity: 'Legendary',
    rows: [
      '..o............o..',
      '.obo..........obo.',
      '.obpo........opbo.',
      '.obboooooooooobbo.',
      'obbbbbbbyybbbbbbbo',
      'obbbbbbbbbbbbbbbbo',
      'obbeewbbbbbbeewbbo',
      'obbeebbbbbbbbeebbo',
      '.owwcwwwnnwwwcwwo.',
      '..owwwwwmmwwwwwo..',
      'f..obbbbbbbbbbo..f',
      'ff.obbwwwwwwbbo.ff',
      'ffgobbwwwwwwbbogff',
      'fggobbbbbbbbbboggf',
      '.ggfobboooobbofgg.',
      '..ff.oo....oo.ff..',
    ],
    pal: { b: '#fffaf3', p: '#ffb3c0', y: '#ff6f7f', f: '#ffb3cf', g: '#c9b8ff', n: '#4a3a4f' }, shiny: { b: '#3d3566', w: '#5a4f8f', f: '#ffd27f', g: '#ff9f45' },
  },

  // ----- winter friends (they hatch once the Snowy Paddock in Frostfall is built) -----
  snowchick: {
    name: 'Snow Chick', rarity: 'Common',
    rows: [
      '.....o......',
      '....oho.....',
      '..oooooooo..',
      '.obbbbbbbbo.',
      'obbebbbbebbo',
      'obcbbaabbcbo',
      'obbbbbbbbbbo',
      'osbbbbbbbbso',
      '.ossbbbbsso.',
      '..oobbbboo..',
      '...oyo.oyo..',
    ],
    pal: { b: '#f4f8ff', s: '#cfd9ec', h: '#9fd8ff', a: '#ffb347', y: '#ff9f45' }, shiny: { b: '#fff0c9', s: '#f2d48f', h: '#ff9fb2' },
  },
  fawn: {
    name: 'Reindeer Fawn', rarity: 'Uncommon',
    rows: [
      '.n..........n.',
      '.nn........nn.',
      '..nn.oooo.nn..',
      '...noddddon...',
      'oo.oddddddo.oo',
      'ododdddddddodo',
      '.ooddeddeddoo.',
      '..oddddddddo..',
      '..odcseescdo..',
      '...oossssoo...',
      '..oddwddwddo..',
      '..oddddddddo..',
      '..odo....odo..',
      '..oo......oo..',
    ],
    pal: { d: '#c98a5a', s: '#f6e4cc', n: '#8a5a3c', w: '#fff6ea' }, shiny: { d: '#e9dcc6', s: '#fffaf3', n: '#ffd27f' },
  },
  owl: {
    name: 'Snowy Owl', rarity: 'Rare',
    rows: [
      '.oo........oo.',
      '.obo......obo.',
      '.obboooooobbo.',
      'obbbbbbbbbbbbo',
      'obwwwbbbbwwwbo',
      'obwyewbbweywbo',
      'obwwwwaawwwwbo',
      'obbbbbaabbbbbo',
      'obdbbdbbdbbdbo',
      'osbbbbbbbbbbso',
      'osbdbbdbbdbbso',
      '.osbbbbbbbbso.',
      '..oobbbbbboo..',
      '....aa..aa....',
    ],
    pal: { b: '#eef2fa', w: '#ffffff', d: '#9aa6bd', s: '#c9d3e6', y: '#ffd27f', a: '#c9a66a' }, shiny: { b: '#e8dcff', d: '#a48fd6', s: '#cdbdf2', y: '#8fe0ff' },
  },
  polarcub: {
    name: 'Polar Bear Cub', rarity: 'Epic',
    rows: [
      '.......oo.......',
      '......owwo......',
      '....oooRRooo....',
      '...oRRrrrrRRo...',
      '..orrrrrrrrrro..',
      '.oowwwwwwwwwwoo.',
      'obbobbbbbbbbobbo',
      'obbbbbbbbbbbbbbo',
      '.obbewbbbbewbbo.',
      '.obbeebbbbeebbo.',
      '.obcbbbnnbbbcbo.',
      '..obbbbmmbbbbo..',
      '.oggggggggggggo.',
      'obbbbbbggGbbbbbo',
      'obbsbbbbgGbsbbbo',
      '.obbbbbbbbbbbbo.',
      '..obbboooobbbo..',
      '...ooo....ooo...',
    ],
    pal: { b: '#f7f9ff', s: '#d6dff0', r: '#e0453f', R: '#b8322f', w: '#fff6ea', g: '#57a254', G: '#3f7f47', n: '#4a3a4f' }, shiny: { r: '#5aa9e6', R: '#3f74c4', g: '#ffd27f', G: '#e0a83a' },
  },
  twinkledeer: {
    name: 'Twinkle Reindeer', rarity: 'Legendary',
    rows: [
      '.n.Y..........B.n.',
      'nn.n..........n.nn',
      '.nnnR........Ynnn.',
      '...nn.oooooo.nn...',
      '....nobbbbbbon....',
      '..ooobbbbbbbbooo..',
      '.obbobbbbbbbbobbo.',
      '..oobbewbbewbboo..',
      '....obeebbeebo....',
      '....obcbbbbcbo....',
      '....obbsNNsbbo....',
      '.....oossssoo.....',
      '....oGyGGGGyGo....',
      '...obbbbyybbbbo...',
      '..obbwbbbbbbwbbo..',
      '..obbbbbbbbbbbbo..',
      '..obobbo..obbobo..',
      '..oo.oo....oo.oo..',
    ],
    pal: { b: '#f2e6d6', n: '#ffd27f', R: '#ff5a6e', Y: '#ffe066', B: '#8fd0f0', G: '#e0a83a', y: '#fff3b0', s: '#fffaf3', N: '#ff9fb2', w: '#ffffff' }, shiny: { b: '#5a6aa8', s: '#c9d3f5', n: '#c9b8ff', w: '#fff3b0' },
  },
};

export const PET_RARITIES = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];

// ---------- looks: other coats and little extras (shelter animals) ----------
// A look is { coat: 0–4, extra: 'bow' | 'flower' | 'scarf' | 'spots' | null }.
// Coats shift the species' own colours; extras are drawn on top.
export const COATS = [null, { h: 45 }, { h: -70 }, { h: 170, s: 0.8 }, { s: 0.2, l: 0.08 }];
export const EXTRAS = { bow: 'a pink bow', flower: 'a little flower', scarf: 'a cosy scarf', spots: 'cute spots' };
const toHsl = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  let h = 0, s = 0;
  if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
  return [(h + 360) % 360, s, l];
};
const fromHsl = (h, s, l) => {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return '#' + [r, g, b].map((v) => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('');
};
const shift = (hex, t) => {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  let [h, s, l] = toHsl(hex);
  if (s < 0.12 && t.h) s = Math.max(s, 0.35); // greys and whites take on a tint
  return fromHsl((h + (t.h || 0) + 360) % 360, Math.min(1, s * (t.s ?? 1)), Math.min(0.96, l + (t.l || 0)));
};
/** A friendly name for a coat colour ("Mint", "Peach", …). */
export function coatName(hex) {
  const [h, s, l] = toHsl(hex);
  if (s < 0.18) return l > 0.85 ? 'Snow' : l > 0.6 ? 'Cream' : 'Smoky';
  if (l < 0.35) return 'Cocoa';
  const names = [[15, 'Rose'], [40, 'Peach'], [65, 'Honey'], [95, 'Lemon'], [150, 'Mint'], [190, 'Seafoam'], [230, 'Sky'], [270, 'Periwinkle'], [300, 'Lilac'], [335, 'Orchid'], [361, 'Rose']];
  return names.find(([max]) => h < max)[1];
}
const SPECIES_KEYS = ['b', 'd', 's', 'y', 'w', 'h', 'f', 'g'];
function applyLook(rows, pal, p, look) {
  if (!look) return { rows, pal };
  const coat = COATS[look.coat || 0];
  pal = { ...pal };
  if (coat) for (const k of Object.keys(p.pal)) if (k !== 'n' && k !== 'e') pal[k] = shift(pal[k], coat);
  rows = rows.slice();
  const w = rows[0].length;
  const put = (x, y, ch) => { if (y < 0 || x < 0 || x >= w) return; rows[y] = rows[y].slice(0, x) + ch + rows[y].slice(x + 1); };
  const top = rows.findIndex((r) => r.includes('o'));
  const body = (ch) => ch !== '.' && ch !== 'o' && ch !== 'e';
  const extra = look.extra;
  if (extra === 'bow' || extra === 'flower') {
    let t = top;
    if (t < 1) { rows.unshift('.'.repeat(w)); t += 1; }
    const row = rows[t + 1], L = row.indexOf('o'), R = row.lastIndexOf('o');
    if (extra === 'bow') { const x = Math.max(0, R - 5); put(x, t - 1, 'X'); put(x + 4, t - 1, 'X'); for (let i = 0; i < 5; i++) put(x + i, t, i === 2 ? 'Y' : 'X'); put(x, t + 1, 'X'); put(x + 4, t + 1, 'X'); pal.X = '#ff6fa8'; pal.Y = '#ffd6e4'; }
    else { const x = L + 1; put(x + 1, t - 1, 'F'); put(x, t, 'F'); put(x + 1, t, 'Q'); put(x + 2, t, 'F'); put(x + 1, t + 1, 'F'); pal.F = '#ff8fb0'; pal.Q = '#ffe066'; }
  } else if (extra === 'scarf') {
    const y = Math.floor(rows.length * 0.62);
    const r = rows[y];
    for (let x = 0; x < w; x++) if (body(r[x])) put(x, y, 'Z');
    const mid = Math.floor(w / 2) + 1;
    if (body(rows[y + 1]?.[mid])) put(mid, y + 1, 'Z');
    if (body(rows[y + 1]?.[mid + 1])) put(mid + 1, y + 1, 'z');
    pal.Z = '#5aa9e6'; pal.z = '#3f8de0';
  } else if (extra === 'spots') {
    const main = Object.keys(p.pal).find((k) => SPECIES_KEYS.includes(k)) || 'b';
    let n = 0;
    for (let y = rows.length - 2; y > top + 2 && n < 4; y -= 2) for (let x = 2 + (y % 3); x < w - 2 && n < 4; x += 4) if (rows[y][x] === main) { put(x, y, 'S'); n++; }
    pal.S = shift(pal[main], { l: -0.18 });
  }
  return { rows, pal };
}
export const lookKeyOf = (look) => (look ? `_c${look.coat || 0}${look.extra || ''}` : '');
/** Describes a look in words: "Mint coat · a pink bow". */
export function lookText(species, look) {
  if (!look) return '';
  const parts = [];
  if (look.coat) {
    const a = petArt(species, false, look), own = (PETS[species] || PETS.mochi).pal, count = {};
    for (const r of a.rows) for (const ch of r) if (own[ch] && ch !== 'n') count[ch] = (count[ch] || 0) + 1;
    const main = Object.keys(count).sort((x, y) => count[y] - count[x])[0] || 'b';
    parts.push(`${coatName(a.pal[main] || a.pal.b)} coat`);
  }
  if (look.extra) parts.push(EXTRAS[look.extra]);
  return parts.join(' · ');
}

/** Rows and palette for a pet, shiny or not, in its look. */
export function petArt(species, shiny = false, look = null) {
  const p = PETS[species] || PETS.mochi;
  const rows = typeof p.rows === 'string' ? ART[p.rows] : p.rows;
  return applyLook(rows, { ...BASE, ...p.pal, ...(shiny ? p.shiny : {}) }, p, look);
}

export function petCanvas(species, scale = 4, shiny = false, look = null) {
  const a = petArt(species, shiny, look);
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
  // ---------- ice (the frozen pond in Frostfall) ----------
  snowminnow: {
    rows: ['..oooo..o', '.obhbbofo', 'obebbhbfo', '.ossssofo', '..oooo..o'],
    pal: { o: '#6b7fa0', b: '#dceaff', h: '#ffffff', s: '#ffffff', f: '#bcd4f0', e: '#2b2f3a' },
  },
  icefish: {
    rows: ['...ooooo...', '.oobbbbbo.o', 'oebdbdbdbof', 'obbbbbbbbbf', '.oossssso.o', '...ooooo...'],
    pal: { o: '#5a8fb0', b: '#d9f3ff', d: '#a9c9e0', s: '#eefaff', f: '#bfe6fb', e: '#1a2838' },
  },
  peppermint: {
    rows: ['...ooooo..oo', '.oowrwrwooff', 'oewrwrwrwoff', 'owrwrwrwrfff', '.oowrwrwoff.', '...ooooo.oo.'],
    pal: { o: '#8a2a2a', r: '#e0453f', w: '#fff6ea', f: '#ff9fb2', e: '#2a1010' },
  },
  gingergoby: {
    rows: ['....ooooo....', '..oobbbbboo.o', '.obwbwbwbwbof', 'oebbbbrbbbbof', 'osbbbbbbbbbof', '.oooooooooo.o'],
    pal: { o: '#5c3a20', b: '#c98a4a', w: '#fffaf3', r: '#e0453f', s: '#e0a870', f: '#a86a3e', e: '#2a1a0a' },
  },
  hollykoi: {
    rows: ['......oooooo..gg', '....oowrrwwwoogR', '..oowwrrwwwrrwog', '.oewwwwwwwrrwwgg', 'ocwwwrrwwwwwwwgo', 'osswwrrwwwwwssgg', '.oossssssssssogR', '...ooooooooooo.g'],
    pal: { o: '#7a3a3a', w: '#fffaf3', r: '#e0453f', s: '#ffe9e0', g: '#3f9f50', R: '#ff3a4a', c: '#ff9fb2', e: '#2a1010' },
  },
  aurora: {
    rows: ['.......ooooooo....', '....ooabbbccdoo..o', '..ooaabbbccddddoof', '.oewaabbbccddddddf', 'ohaaabbbbcccdddoff', 'osssssssssssssooff', '.oossssssssssoo..f', '....oooooooooo...o'],
    pal: { o: '#3a3a6a', a: '#7ef0c0', b: '#5ad6d0', c: '#7fa8f0', d: '#b48fff', s: '#eafff6', f: '#e0b8ff', h: '#ffffff', e: '#1a1a3a', w: '#ffffff' },
  },
  narwhal: {
    rows: ['........oooooooo......', '......oobbbdbbbboo...o', 'hHhHhoobbbbbbbbbbbo.of', '.....obewbbbbbdbbbbbff', '....obbbbbcbbbbbbbbbof', '....osssssssssssssssoo', '.....osssspssspssso...', '......oossssssssoo....', '........oooooooo......'],
    pal: { o: '#2f4a7a', b: '#cfe3f5', d: '#8fb0d6', s: '#f2f8ff', p: '#ffd6f0', c: '#ff9fb2', e: '#14223a', w: '#ffffff', f: '#9fc0e6', h: '#ffd27f', H: '#e0a83a' },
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
  hoodie: { color: '#b8e3d0', pattern: 'hoodie', accent: '#fffaf3' },
  flannel: { color: '#e0453f', pattern: 'plaid', accent: '#7a2a22' },
  rainbow: { color: '#ff8fab', pattern: 'rainbow' },
  cardigan: { color: '#ffd27f', pattern: 'cardigan', accent: '#fffaf3' },
  polka: { color: '#8fb8ff', pattern: 'dots', accent: '#fffaf3' },
  varsity: { color: '#3d4a8a', pattern: 'varsity', accent: '#fffaf3' },
  raincoat: { color: '#ffd84a', pattern: 'raincoat', accent: '#e0a91a' },
  ugly_sweater: { color: '#e0453f', pattern: 'xmas', accent: '#fffaf3' },
  // designer pieces (fictional labels, see clothes.js)
  monogram_cardi: { color: '#6b4430', pattern: 'monogram', accent: '#e8c88a' },
  puffer: { color: '#1f1b2a', pattern: 'puffer', accent: '#4a4458' },
  gala_gown: { color: '#c0607e', pattern: 'gown', accent: '#ffd27f' },
  starlight_coat: { color: '#1f2a5c', pattern: 'couture', accent: '#ffd27f' },
  cashmere: { color: '#f2e6d0', pattern: 'turtleneck', accent: '#e3d2b4' },
  silk_shirt: { color: '#b8e3d0', pattern: 'silk', accent: '#fffaf3' },
};
// Rainbow rows and other multi-colour patterns use these.
const RAINBOW = ['5', '6', '7', '8'];
const EXTRA_COLORS = { 5: '#ff8fab', 6: '#ffd27f', 7: '#b8e3d0', 8: '#8fb8ff', 9: '#7cc461' };
export const HATS = {
  beanie: { at: -1, rows: ['.....WW.....', '...ooBBoo...', '..oBBBBBBo..', '.oBBBBBBBBo.', '.oDDDDDDDDo.'], pal: { B: '#ff8fab', D: '#e0457b', W: '#fffaf3' } },
  flower_crown: { at: 0, rows: ['..FYGFYGFY..'], pal: { F: '#ff9fb2', Y: '#ffe27a', G: '#57a254' } },
  cat_ears: { at: -2, rows: ['..o......o..', '.oCo....oCo.'], pal: { C: '#ff9fb2' } },
  straw_hat: { at: -1, rows: ['...oooooo...', '..oSSSSSSo..', '..oRRRRRRo..', 'oSSSSSSSSSSo', '.oooooooooo.'], pal: { S: '#e8c88a', R: '#ff8fab' } },
  bunny_ears: { at: -4, rows: ['...oo..oo...', '..oWo..oWo..', '..oCo..oCo..', '..oCo..oCo..'], pal: { W: '#fffaf3', C: '#ffd6df' } },
  frog_hat: { at: -2, rows: ['.ooo....ooo.', '.oWEo..oEWo.', '..oGGGGGGo..', '.oGGGGGGGGo.', '.oGGGGGGGGo.', '.oGGGGGGGGo.'], pal: { G: '#7cc461', W: '#fffaf3', E: '#3b2d40' } },
  cap: { at: -1, rows: ['....oooo....', '..ooCCCCoo..', '.oCCCWWCCCo.', 'oVVVVVVVVVVo'], pal: { C: '#ff6f7f', W: '#fffaf3', V: '#c0405a' } },
  bucket_hat: { at: -1, rows: ['...oooooo...', '..oKKKKKKo..', '..oKKKKKKo..', 'oKKKKKKKKKKo', '.oooooooooo.'], pal: { K: '#e8c88a' } },
  beret: { at: -1, rows: ['.......o....', '..ooooBooo..', '.oBBBBBBBBo.', '.oBBBBBBBBBo'], pal: { B: '#e0453f' } },
  headphones: { at: 0, rows: ['...oHHHHo...', '..o......o..', '.o........o.', '.o........o.', 'oEo......oEo', 'oEo......oEo'], pal: { H: '#8fb8ff', E: '#ff8fab' } },
  bear_ears: { at: -2, rows: ['.ooo....ooo.', 'oBIBo..oBIBo'], pal: { B: '#a8754a', I: '#ffd6df' } },
  santa_hat: { at: -3, rows: ['.........oWW', '.....oooXoWW', '..ooXXXXXo..', '.oWWWWWWWWo.'], pal: { X: '#e0453f', W: '#ffffff' } },
  chef_hat: { at: -4, rows: ['..oooooooo..', '.oWWWWWWWWo.', '.oWWWWWWWWo.', '..oWWWWWWo..', '..oSSSSSSo..'], pal: { W: '#ffffff', S: '#e3e6ee' } },
  witch_hat: { at: -5, rows: ['......oo....', '.....oPPo...', '....oPPPo...', '....oPPPPo..', '...oGGGGGo..', 'oPPPPPPPPPPo'], pal: { P: '#5c3f8f', G: '#ffd27f' } },
  // designer
  velvet_beret: { at: -1, rows: ['.......o....', '..ooooVooo..', '.oVVVVVVVJVo', '.oVVVVVVVVVo'], pal: { V: '#7a1f3d', J: '#ffd27f' } },
  tiara: { at: -2, rows: ['.....oo.....', '..o.oDDo.o..', '.oGoGGGGoGo.'], pal: { G: '#ffd27f', D: '#9fd8ff' } },
  cloud_hat: { at: -1, rows: ['...oo.oo....', '..oWWoWWoo..', '.oWWWWWWWWo.', 'oWWWWWWWWWWo', '.oooooooooo.'], pal: { W: '#ffffff' } },
  silk_scarf_hat: { at: 0, rows: ['..oQQQQQQo..', '.oQqQqQqQQo.', '.oQ......Qo.'], pal: { Q: '#ff9f45', q: '#fff6ea' } },
};
// Accessories: drawn on the face and neck. Rows are 0-based on the character
// (before any hat rows): eyes on row 5, neck on row 8, chest on row 9.
export const ACCS = {
  round_glasses: { put: [[5, [2, 4, 5, 6, 7, 9], '1']], pal: { 1: '#4a3a4f' } },
  sunglasses: { put: [[5, [2, 3, 4, 7, 8, 9], '2'], [5, [5, 6], '1']], pal: { 1: '#4a3a4f', 2: '#2a2433' } },
  heart_shades: { put: [[5, [2, 3, 4, 7, 8, 9], '2'], [5, [5, 6], '1'], [4, [2, 4, 7, 9], '2']], pal: { 1: '#4a3a4f', 2: '#ff5a8a' } },
  knit_scarf: { put: [[8, [2, 3, 4, 5, 6, 7, 8, 9], '3'], [9, [8], '3'], [10, [8], '4']], pal: { 3: '#e0453f', 4: '#fffaf3' } },
  bowtie: { put: [[9, [4, 7], '3'], [9, [5, 6], '4']], pal: { 3: '#e0457b', 4: '#b8325e' } },
  star_clip: { put: [[1, [8], '3'], [2, [7, 8, 9], '3'], [3, [8], '3']], pal: { 3: '#ffd27f' } },
  // designer
  pearls: { put: [[9, [3, 5, 7], '3'], [9, [4, 6, 8], '4']], pal: { 3: '#ffffff', 4: '#f2e6f0' } },
  logo_shades: { put: [[5, [2, 3, 4, 7, 8, 9], '2'], [5, [5, 6], '1'], [4, [2, 3, 4, 7, 8, 9], '1']], pal: { 1: '#ffd27f', 2: '#1f1b2a' } },
  silk_scarf: { put: [[8, [2, 3, 4, 5, 6, 7, 8, 9], '3'], [8, [3, 5, 7, 9], '4'], [9, [8], '3'], [10, [8], '4']], pal: { 3: '#ff9f45', 4: '#fff6ea' } },
  gold_chain: { put: [[9, [3, 4, 5, 6, 7, 8], '3'], [10, [5], '3']], pal: { 3: '#ffd27f' } },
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
          case 'hoodie': return k === 0 && (x === 4 || x === 7) ? 'a' : k === torso.length - 1 && x >= 4 && x <= 7 ? 'a' : 't';
          case 'plaid': return (x + k) % 3 === 0 ? 'a' : x % 3 === 1 && k % 2 ? '9' : 't';
          case 'rainbow': return RAINBOW[k % 4];
          case 'cardigan': return x === 5 || x === 6 ? 'a' : (x === 4 && k % 2 === 0 ? 'w' : 't');
          case 'dots': return (x + k * 2) % 3 === 0 ? 'a' : 't';
          case 'varsity': return x <= 2 || x >= 9 ? 'a' : (rel === 0 && (x === 5 || x === 6) ? 'a' : 't');
          case 'raincoat': return (x === 5 || x === 6) && k < torso.length - 1 ? 'a' : 't';
          case 'xmas': return rel === 1 ? ((x % 2) ? 'a' : '9') : 't';
          case 'monogram': return (x + k) % 2 === 0 ? 'a' : 't';
          case 'puffer': return k % 2 ? 'a' : 't';
          case 'gown': return k === 0 || (k === torso.length - 1 && x % 2 === 0) ? 'a' : 't';
          case 'couture': return (x * 3 + k * 5) % 7 === 0 ? 'a' : (x * 5 + k * 3) % 11 === 0 ? 'w' : 't';
          case 'turtleneck': return k === 0 && x >= 3 && x <= 8 ? 'a' : (k > 0 && x % 2 === 0 ? 'a' : 't');
          case 'silk': return k === 0 && (x === 5 || x === 6) ? 'a' : (x === 4 || x === 7) && k > 0 ? 'w' : 't';
          default: return ch;
        }
      }).join('');
    });
  }
  const acc = ACCS[look.acc];
  if (acc) {
    for (const [y, xs, ch] of acc.put) {
      if (!rows[y]) continue;
      const r = [...rows[y]];
      for (const x of xs) if (x >= 0 && x < r.length) r[x] = ch;
      rows[y] = r.join('');
    }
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
  return { ...BASE, h: look.hair, t: top.color, a: top.accent || top.color, Y: '#ffe27a', R: '#e0457b', ...EXTRA_COLORS, ...(hat ? hat.pal : {}), ...(ACCS[look.acc]?.pal || {}) };
}

/** A string that changes whenever the look does. */
export const lookKey = (look) => [look.style || 'boy', look.hair, look.top || look.shirt, look.hat || '', look.acc || ''].join('|');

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

export function petTexture(scene, species, shiny = false, look = null) {
  const a = petArt(species, shiny, look);
  return ensure(scene, `pet_${species}${shiny ? '_shiny' : ''}${lookKeyOf(look)}`, a.rows, a.pal);
}
