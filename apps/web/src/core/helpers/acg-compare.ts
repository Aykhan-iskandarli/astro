/**
 * Comparing places by the astrocartography lines that pass near them. The lines and distances come from the engine;
 * the tone of a planet is the traditional one (Venus, Jupiter and the Sun help, Saturn, Mars, Pluto and Neptune test,
 * the Moon, Mercury and Uranus are mixed). Closer lines count more: within 300 km fully, fading to nothing at 800 km.
 */
export type AcgTone = 'support' | 'challenge' | 'mixed';

const SUPPORT = ['venus', 'jupiter', 'sun'];
const CHALLENGE = ['saturn', 'mars', 'pluto', 'neptune'];
export const FULL_KM = 300;
export const ZERO_KM = 800;

export const acgTone = (planet: string): AcgTone => {
    if (SUPPORT.includes(planet)) return 'support';
    if (CHALLENGE.includes(planet)) return 'challenge';
    return 'mixed';
};

/** How much a line at this distance counts: 1 up to FULL_KM, falling linearly to 0 at ZERO_KM. */
export const closeness = (km: number) => (km <= FULL_KM ? 1 : km >= ZERO_KM ? 0 : (ZERO_KM - km) / (ZERO_KM - FULL_KM));

export interface IPlaceTally {
    support: number;
    challenge: number;
    mixed: number;
}

/** The weighted tally of the lines near a place, by tone (rounded to one decimal). */
export const tally = (near: {planet: string | null; distanceKm: number}[]): IPlaceTally => {
    const t = {support: 0, challenge: 0, mixed: 0};
    near.forEach((n) => {
        if (n.planet) t[acgTone(n.planet)] += closeness(n.distanceKm);
    });
    return {support: Math.round(t.support * 10) / 10, challenge: Math.round(t.challenge * 10) / 10, mixed: Math.round(t.mixed * 10) / 10};
};
