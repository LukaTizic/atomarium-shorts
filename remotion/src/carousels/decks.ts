// Text and layout for each carousel. Facts and sources: carousels/<deck>/sources.md in the repo root.
export type Hero =
  | {kind: 'water'}
  | {kind: 'dna'; color: string}
  | {kind: 'bone'; color: string}
  | {kind: 'star'; colors: [string, string, string]; rim: string; halo: string; r?: number; seed?: number}
  | {kind: 'supernova'; color: string}
  | {kind: 'nebula'; color: string; color2: string}
  | {kind: 'merger'}
  | {kind: 'galaxy'; glow?: string}
  | {kind: 'earth'; rays?: string}
  | {kind: 'bigbang'}
  | {kind: 'none'};

export type SlideData = {
  hero: Hero;
  tiles?: {z: number; color: string}[];
  tileY?: number;
  kicker?: string;
  kickerColor?: string;
  title: string;
  titleSize?: number;
  textTop?: number;
  body?: string;
  bodySize?: number;
  bodyTop?: number;
};

export type Deck = {title: string; slides: SlideData[]};

const C = {
  H: '#4fd8ff',
  O: '#6fb8ff',
  C: '#d7dde8',
  N: '#7fb2ff',
  Ca: '#ffd88a',
  P: '#ffa05a',
  Fe: '#d9875a',
  He: '#ffbf47',
  Li: '#c8a2ff',
  Be: '#b8ff8a',
  B: '#f0a8ff',
  Ne: '#ff6a4a',
  Mg: '#9be38a',
  Al: '#c88aff',
  Si: '#9fd0ff',
  Mn: '#ff9ac0',
  Ni: '#a8e0c0',
  Ba: '#4dff88',
  Pb: '#9aa6bd',
  Tc: '#7fd6c2',
  Au: '#f2c040',
  Pt: '#d9dde6',
  U: '#8dff6a',
};
const SUNLIKE: [string, string, string] = ['#ffe08a', '#fff6cc', '#ffb030'];
const REDGIANT: [string, string, string] = ['#ff7a4a', '#ffc28a', '#c8402a'];

export const DECKS: Record<string, Deck> = {
  // ---------------------------------------------------------------- 1. where the atoms in your body were born
  body: {
    title: 'Where your body was born',
    slides: [
      {
        hero: {kind: 'dna', color: C.P},
        tiles: [
          {z: 8, color: C.O},
          {z: 6, color: C.C},
          {z: 1, color: C.H},
          {z: 7, color: C.N},
          {z: 20, color: C.Ca},
        ],
        tileY: 700,
        title: 'Every atom in your body has a *birthplace.*',
        titleSize: 80,
        textTop: 850,
        body: "Here's where yours were made.",
        bodySize: 40,
        bodyTop: 1060,
      },
      {
        hero: {kind: 'water'},
        tiles: [{z: 1, color: C.H}],
        kicker: 'HYDROGEN  ·  ABOUT 10% OF YOU',
        kickerColor: C.H,
        title: 'Made in the *Big Bang,* 13.8 billion years ago.',
        body: "It's 62% of all the atoms in you, mostly in water. The oldest thing in your body.",
      },
      {
        hero: {kind: 'supernova', color: '#9fc4ff'},
        tiles: [{z: 8, color: C.O}],
        kicker: 'OXYGEN  ·  ABOUT 65% OF YOU',
        kickerColor: C.O,
        title: 'Forged in *giant stars* that exploded.',
        body: 'Massive stars fuse it in their cores, and the supernova throws it into space. Most of yours is in your water.',
      },
      {
        hero: {kind: 'nebula', color: '#7fe0ff', color2: '#ff7ab0'},
        tiles: [{z: 6, color: C.C}],
        kicker: 'CARBON  ·  ABOUT 18% OF YOU',
        kickerColor: C.C,
        title: 'Shed by *dying stars,* big and small.',
        body: 'Sun-like stars puff it out as they die, and exploding giants add the rest. It is the backbone of your DNA, proteins and fats.',
      },
      {
        hero: {kind: 'star', colors: ['#ff7a4a', '#ffc28a', '#c8402a'], rim: '#ff8a5a', halo: '#ff6a3a', r: 0.6, seed: 17},
        tiles: [{z: 7, color: C.N}],
        kicker: 'NITROGEN  ·  ABOUT 3% OF YOU',
        kickerColor: C.N,
        title: 'Puffed out by *aging giant stars.*',
        body: 'Stars heavier than the Sun pile it up while they burn hydrogen, then shed it into space. It is in every protein you have.',
      },
      {
        hero: {kind: 'bone', color: C.Ca},
        tiles: [
          {z: 20, color: C.Ca},
          {z: 15, color: C.P},
          {z: 26, color: C.Fe},
        ],
        kicker: 'CALCIUM, PHOSPHORUS, IRON',
        kickerColor: C.Ca,
        title: 'Your bones came from *supernovae.*',
        body: 'Calcium and phosphorus were made as massive stars exploded. Your 4 grams of iron came mostly from exploding white dwarfs.',
      },
      {
        hero: {kind: 'star', colors: ['#ffe08a', '#fff6cc', '#ffb030'], rim: '#fff2c0', halo: '#ffcf4a', r: 0.56, seed: 2},
        tiles: [
          {z: 8, color: C.O},
          {z: 6, color: C.C},
          {z: 7, color: C.N},
          {z: 20, color: C.Ca},
          {z: 26, color: C.Fe},
        ],
        tileY: 700,
        title: 'About *90%* of your mass was made inside stars.',
        titleSize: 72,
        textTop: 850,
        body: "The other 10% is hydrogen from the Big Bang. One element's birth story every day: follow *@atomariumhq.*",
        bodyTop: 1040,
      },
    ],
  },
  // ---------------------------------------------------------------- 2. the six birthplaces of the elements
  birthplaces: {
    title: 'The periodic table has 6 birthplaces',
    slides: [
      {
        hero: {kind: 'bigbang'},
        tiles: [
          {z: 1, color: C.H},
          {z: 6, color: C.C},
          {z: 8, color: C.O},
          {z: 26, color: C.Fe},
          {z: 79, color: C.Au},
        ],
        tileY: 700,
        title: 'The periodic table has *6 birthplaces.*',
        titleSize: 80,
        textTop: 850,
        body: 'Every element was made in one or two of them.',
        bodySize: 40,
        bodyTop: 1060,
      },
      {
        hero: {kind: 'bigbang'},
        tiles: [
          {z: 1, color: C.H},
          {z: 2, color: C.He},
          {z: 3, color: C.Li},
        ],
        kicker: '1  ·  THE BIG BANG',
        kickerColor: C.He,
        title: '*Hydrogen, helium* and a little lithium.',
        body: 'Their nuclei formed in the first few minutes, 13.8 billion years ago. Everything else came later.',
      },
      {
        hero: {kind: 'nebula', color: '#7fe0ff', color2: '#ff7ab0'},
        tiles: [
          {z: 6, color: C.C},
          {z: 7, color: C.N},
          {z: 56, color: C.Ba},
          {z: 82, color: C.Pb},
        ],
        kicker: '2  ·  DYING SUN-LIKE STARS',
        kickerColor: '#7fe0ff',
        title: '*Carbon, nitrogen* and about half the heavy elements.',
        titleSize: 62,
        body: 'As they die they puff off their outer layers, with elements like barium and lead built one neutron at a time.',
      },
      {
        hero: {kind: 'supernova', color: '#9fc4ff'},
        tiles: [
          {z: 8, color: C.O},
          {z: 10, color: C.Ne},
          {z: 14, color: C.Si},
          {z: 20, color: C.Ca},
        ],
        kicker: '3  ·  EXPLODING GIANT STARS',
        kickerColor: '#9fc4ff',
        title: '*Oxygen,* neon, silicon, calcium.',
        body: "Stars over 8 times the Sun's mass fuse them in layers like an onion, and the supernova scatters them.",
      },
      {
        hero: {kind: 'supernova', color: '#ffe9a8'},
        tiles: [
          {z: 26, color: C.Fe},
          {z: 28, color: C.Ni},
          {z: 25, color: C.Mn},
        ],
        kicker: '4  ·  EXPLODING WHITE DWARFS',
        kickerColor: '#ffe9a8',
        title: 'Most of the *iron* in your blood.',
        body: "A dead star's core pulls in matter from a neighbor until it blows apart, making iron, nickel and manganese.",
      },
      {
        hero: {kind: 'merger'},
        tiles: [
          {z: 79, color: C.Au},
          {z: 78, color: C.Pt},
          {z: 92, color: C.U},
        ],
        kicker: '5  ·  COLLIDING NEUTRON STARS',
        kickerColor: C.Au,
        title: '*Gold,* platinum and uranium.',
        body: 'Most of them likely come from these collisions. In 2017 telescopes watched one and saw new heavy elements glow.',
      },
      {
        hero: {kind: 'earth', rays: '#b8ff8a'},
        tiles: [
          {z: 4, color: C.Be},
          {z: 5, color: C.B},
          {z: 43, color: C.Tc},
        ],
        kicker: '6  ·  COSMIC RAYS (AND US)',
        kickerColor: C.Be,
        title: '*Beryllium* and *boron* are chipped off by cosmic rays.',
        titleSize: 62,
        body: "And a few, like technetium, we mostly make ourselves. One element's birth story every day: *@atomariumhq.*",
      },
    ],
  },
  // ---------------------------------------------------------------- 3. elements still being made right now
  rightnow: {
    title: 'Elements still being made right now',
    slides: [
      {
        hero: {kind: 'galaxy', glow: C.Al},
        tiles: [
          {z: 43, color: C.Tc},
          {z: 12, color: C.Mg},
          {z: 4, color: C.Be},
          {z: 6, color: C.C},
          {z: 79, color: C.Au},
        ],
        tileY: 700,
        title: 'The universe is still making elements. *Right now.*',
        titleSize: 68,
        textTop: 840,
        body: "5 places it's happening today.",
        bodySize: 40,
        bodyTop: 1090,
      },
      {
        hero: {kind: 'star', colors: REDGIANT, rim: '#ff8a5a', halo: '#ff6a3a', r: 0.6, seed: 17},
        tiles: [{z: 43, color: C.Tc}],
        kicker: 'TECHNETIUM  ·  GIANT STARS',
        kickerColor: C.Tc,
        title: 'Seen in stars in *1952,* though it can\'t last.',
        body: 'Every form of it is radioactive, so those stars had to be making it. The first proof that stars forge elements.',
      },
      {
        hero: {kind: 'galaxy', glow: C.Al},
        tiles: [
          {z: 13, color: C.Al},
          {z: 12, color: C.Mg},
        ],
        kicker: 'MAGNESIUM  ·  ACROSS THE GALAXY',
        kickerColor: C.Mg,
        title: '*3 Suns\' worth* of radioactive aluminum, glowing.',
        titleSize: 62,
        body: 'Gamma-ray telescopes see aluminum-26 all across the Milky Way. It turns into magnesium within a few million years.',
      },
      {
        hero: {kind: 'earth', rays: '#b8ff8a'},
        tiles: [{z: 4, color: C.Be}],
        kicker: 'BERYLLIUM  ·  ABOVE YOUR HEAD',
        kickerColor: C.Be,
        title: 'Cosmic rays make it *in our air.*',
        body: 'Beryllium-10 forms high in the sky, falls with snow, and ice cores keep it as a record of the Sun.',
      },
      {
        hero: {kind: 'earth', rays: '#ffe14a'},
        tiles: [
          {z: 7, color: C.N},
          {z: 6, color: C.C},
        ],
        kicker: 'CARBON-14  ·  ALSO IN OUR AIR',
        kickerColor: C.C,
        title: 'The clock behind *carbon dating.*',
        body: 'Cosmic rays turn nitrogen into carbon-14. Living things take it in; after they die, half of it decays every 5,700 years.',
      },
      {
        hero: {kind: 'merger'},
        tiles: [
          {z: 79, color: C.Au},
          {z: 78, color: C.Pt},
        ],
        kicker: 'GOLD  ·  130 MILLION LIGHT-YEARS AWAY',
        kickerColor: C.Au,
        title: 'In 2017 we *watched* heavy elements being made.',
        titleSize: 62,
        body: 'Two neutron stars collided, detectors felt the ripple in space, and telescopes saw the debris glow with new elements.',
      },
      {
        hero: {kind: 'star', colors: SUNLIKE, rim: '#fff2c0', halo: '#ffcf4a', r: 0.56, seed: 2},
        tiles: [
          {z: 43, color: C.Tc},
          {z: 12, color: C.Mg},
          {z: 4, color: C.Be},
          {z: 6, color: C.C},
          {z: 79, color: C.Au},
        ],
        tileY: 700,
        title: 'Every element has a birth story. *We tell one a day.*',
        titleSize: 70,
        textTop: 850,
        body: 'Follow *@atomariumhq,* and tell us which element we should do next.',
        bodyTop: 1060,
      },
    ],
  },
};
