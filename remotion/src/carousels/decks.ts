// Text and layout for each carousel. Facts and sources: carousels/<deck>/sources.md in the repo root.
export type Hero =
  | {kind: 'water'}
  | {kind: 'dna'; color: string}
  | {kind: 'bone'; color: string}
  | {kind: 'star'; colors: [string, string, string]; rim: string; halo: string; r?: number; seed?: number}
  | {kind: 'supernova'; color: string}
  | {kind: 'nebula'; color: string; color2: string}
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
};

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
        hero: {kind: 'star', colors: ['#ff7a4a', '#ffc28a', '#c8402a'], rim: '#ff8a5a', halo: '#ff6a3a', r: 0.8, seed: 17},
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
        hero: {kind: 'star', colors: ['#ffe08a', '#fff6cc', '#ffb030'], rim: '#fff2c0', halo: '#ffcf4a', r: 0.7, seed: 2},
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
};
