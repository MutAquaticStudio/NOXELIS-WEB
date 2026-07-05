/* Product data — structured to map 1:1 onto Shopify metafields /
   Medusa metadata, exactly as in the prototype. `story` carries
   inline <em> markup (rendered via dangerouslySetInnerHTML). */

export type Product = {
  id: string;
  code: string;
  name: string;
  batch: string;
  tagline: string;
  concentration: string;
  volume: string;
  price: number;
  accord: string;
  behavior: string;
  visual: { type: "mineral" | "voltage" | "smoke"; level: number };
  notes: { top: string[]; heart: string[]; base: string[] };
  profile: {
    projection: number;
    longevity: number;
    volatility: number;
    texture: string;
    temperature: string;
    mood: string;
  };
  evolution: { t: string; phase: string; d: string; mix: [number, number, number] }[];
  molecules: string[];
  story: string;
};

export const PRODUCTS: Product[] = [
  {
    id: "nx-o-01",
    code: "NX-Ø-01",
    name: "BLACK CURRENT",
    batch: "001",
    tagline: "Cold signal. Dark matter.",
    concentration: "EXTRAIT DE PARFUM",
    volume: "30 ML",
    price: 265,
    accord: "Metallic woods · Cold incense · Mineral musk",
    behavior: "SLOW BURN",
    visual: { type: "mineral", level: 0.74 },
    notes: {
      top: ["Black Currant Bud", "Ozonic Accord", "Silver Fir"],
      heart: ["Cold Incense", "Iris Root", "Wet Stone"],
      base: ["Mineral Musk", "Blackened Cedar", "Ambrette Seed"],
    },
    profile: {
      projection: 0.45,
      longevity: 0.9,
      volatility: 0.3,
      texture: "MINERAL / DENSE",
      temperature: "COLD",
      mood: "SUBTERRANEAN",
    },
    evolution: [
      { t: "00:00", phase: "OPENING", d: "A cold static charge. Currant bud sparks against ozone.", mix: [0.95, 0.15, 0.05] },
      { t: "00:20", phase: "DIFFUSION", d: "Fir and iris expand the field. The signal widens.", mix: [0.6, 0.55, 0.15] },
      { t: "01:30", phase: "SKIN REACTION", d: "Incense binds to skin heat. Stone turns warm-grey.", mix: [0.25, 0.9, 0.4] },
      { t: "04:00", phase: "DRYDOWN", d: "Woods compress. Musk begins its long transmission.", mix: [0.08, 0.45, 0.85] },
      { t: "08:00", phase: "RESIDUE", d: "A mineral trace. Proof of contact.", mix: [0.02, 0.15, 0.6] },
    ],
    molecules: ["CASSIS-Δ7", "OZN-3", "FIR-α", "OLIB-CRYO", "IRS-14", "CDR-BLK", "MSK-MNRL", "NX-CORE"],
    story:
      "Engineered as a low-frequency transmission. Cold incense is calibrated against metallic woods until the formula reads as temperature rather than scent. On contact, skin heat closes the circuit — <em>the current runs dark, and slow.</em>",
  },
  {
    id: "nx-o-02",
    code: "NX-Ø-02",
    name: "SKIN VOLTAGE",
    batch: "002",
    tagline: "Charge on contact.",
    concentration: "EAU DE PARFUM",
    volume: "30 ML",
    price: 185,
    accord: "Electric citrus · Aldehydic air · Clean amber",
    behavior: "REACTIVE",
    visual: { type: "voltage", level: 0.6 },
    notes: {
      top: ["Yuzu Zest", "Aldehyde C-11", "Bergamot FCF"],
      heart: ["White Pepper", "Neroli Static", "Ozone Bloom"],
      base: ["Clean Amber", "White Musk", "Cedar Ion"],
    },
    profile: {
      projection: 0.8,
      longevity: 0.55,
      volatility: 0.85,
      texture: "AERATED / CRISP",
      temperature: "CHARGED",
      mood: "KINETIC",
    },
    evolution: [
      { t: "00:00", phase: "OPENING", d: "Citrus arcs across aldehydic air. The circuit opens bright.", mix: [0.98, 0.1, 0.04] },
      { t: "00:20", phase: "DIFFUSION", d: "The field expands — pepper and static bloom outward.", mix: [0.7, 0.5, 0.1] },
      { t: "01:30", phase: "SKIN REACTION", d: "Voltage meets body chemistry. Every skin reads different.", mix: [0.35, 0.9, 0.35] },
      { t: "04:00", phase: "DRYDOWN", d: "Amber grounds the charge. The hum turns clean.", mix: [0.1, 0.45, 0.8] },
      { t: "08:00", phase: "RESIDUE", d: "A faint current. Skin remembers the switch.", mix: [0.03, 0.12, 0.5] },
    ],
    molecules: ["ALD-C11", "YUZ-γ", "BRG-FCF", "NRL-ST", "OZN-B", "AMB-CLN", "MSK-W", "NX-CORE"],
    story:
      "A study in conductivity. Aldehydes are charged with citrus oils until the air itself feels switched on; clean amber grounds the system so the signal never burns out. Every body modulates the voltage differently. <em>This is intentional.</em>",
  },
  {
    id: "nx-o-03",
    code: "NX-Ø-03",
    name: "VOID RESIDUE",
    batch: "001",
    tagline: "What remains after burning.",
    concentration: "EXTRAIT DE PARFUM",
    volume: "30 ML",
    price: 245,
    accord: "Smoky resin · Dry leather · Dark molecule",
    behavior: "LINEAR",
    visual: { type: "smoke", level: 0.55 },
    notes: {
      top: ["Charred Resin", "Paper Ash", "Black Pepper"],
      heart: ["Dry Leather", "Labdanum", "Worn Suede"],
      base: ["Dark Molecule NX-Ø", "Vetiver Root", "Burnt Amber"],
    },
    profile: {
      projection: 0.55,
      longevity: 0.95,
      volatility: 0.2,
      texture: "DRY / ASHEN",
      temperature: "EMBER",
      mood: "AFTERMATH",
    },
    evolution: [
      { t: "00:00", phase: "OPENING", d: "Smoke without fire. Resin reads as memory, not flame.", mix: [0.9, 0.25, 0.15] },
      { t: "00:20", phase: "DIFFUSION", d: "Leather surfaces slowly. The signal holds its line.", mix: [0.6, 0.6, 0.3] },
      { t: "01:30", phase: "SKIN REACTION", d: "Skin warms the ash. Suede softens against the dark.", mix: [0.3, 0.85, 0.55] },
      { t: "04:00", phase: "DRYDOWN", d: "The molecule persists. Vetiver runs beneath, dry and exact.", mix: [0.1, 0.4, 0.9] },
      { t: "08:00", phase: "RESIDUE", d: "A linear trace — the fire already happened.", mix: [0.02, 0.15, 0.7] },
    ],
    molecules: ["RSN-CHR", "ASH-P", "PPR-BLK", "LTH-DRY", "LBD-9", "VTV-RT", "AMB-BRN", "NX-CORE"],
    story:
      "What remains after burning. Resin smoke is stripped to its dry skeleton, then bonded to leather and a single dark molecule. The formula does not evolve so much as it persists — <em>a linear signal from a fire that already happened.</em>",
  },
];

export const byId = (id: string) => PRODUCTS.find((p) => p.id === id);

export const money = (n: number) => "$" + n.toLocaleString("en-US");
