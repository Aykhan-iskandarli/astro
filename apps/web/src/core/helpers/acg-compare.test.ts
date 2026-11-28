import {describe, expect, it} from 'vitest';
import {acgTone, closeness, tally} from './acg-compare';

describe('acg compare', () => {
    it('gives each planet its traditional tone', () => {
        expect(acgTone('jupiter')).toBe('support');
        expect(acgTone('saturn')).toBe('challenge');
        expect(acgTone('moon')).toBe('mixed');
    });

    it('weights a line by distance', () => {
        expect(closeness(100)).toBe(1);
        expect(closeness(300)).toBe(1);
        expect(closeness(550)).toBeCloseTo(0.5);
        expect(closeness(800)).toBe(0);
    });

    it('tallies the lines near a place by tone', () => {
        expect(tally([
            {planet: 'venus', distanceKm: 100}, {planet: 'jupiter', distanceKm: 550},
            {planet: 'saturn', distanceKm: 200}, {planet: 'moon', distanceKm: 900}, {planet: null, distanceKm: 10},
        ])).toEqual({support: 1.5, challenge: 1, mixed: 0});
    });
});
