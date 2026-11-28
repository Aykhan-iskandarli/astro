/**
 * Small pieces for the life path page, which gathers what the chart, the Destiny Matrix and numerology already say about
 * the past, the purpose, the lessons and what to do. Nothing astronomical is computed here.
 */
export const SIGNS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'];

/** The South Node is always exactly opposite the North Node: six signs on, and six houses on. */
export const oppositeSign = (sign: string) => SIGNS[(SIGNS.indexOf(sign) + 6) % 12];
export const oppositeHouse = (house: number) => ((house + 5) % 12) + 1;

/** Planets (the ten) standing in a given house, in the usual order. */
const TEN = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
export const planetsInHouse = (points: {id: string | null; house: number | null}[], house: number): string[] => TEN
    .filter((id) => points.some((p) => p.id === id && p.house === house));

/** The life path number key for the readings (master numbers 11, 22 and 33 keep their own text). */
export const lifePathKey = (value: number | null | undefined) => (value ? String(value) : null);
