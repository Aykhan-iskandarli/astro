import {describe, expect, it} from 'vitest';
import {lifePathKey, oppositeHouse, oppositeSign, planetsInHouse} from './life-path';

describe('life path helpers', () => {
    it('puts the South Node opposite the North Node by sign and by house', () => {
        expect(oppositeSign('aries')).toBe('libra');
        expect(oppositeSign('virgo')).toBe('pisces');
        expect(oppositeSign('pisces')).toBe('virgo');
        expect(oppositeHouse(1)).toBe(7);
        expect(oppositeHouse(6)).toBe(12);
        expect(oppositeHouse(7)).toBe(1);
        expect(oppositeHouse(12)).toBe(6);
    });

    it('lists the planets of a house in the usual order', () => {
        const points = [{id: 'saturn', house: 12}, {id: 'sun', house: 12}, {id: 'chiron', house: 12}, {id: 'moon', house: 3}];
        expect(planetsInHouse(points, 12)).toEqual(['sun', 'saturn']);
        expect(planetsInHouse(points, 5)).toEqual([]);
    });

    it('keeps master numbers as their own key', () => {
        expect(lifePathKey(22)).toBe('22');
        expect(lifePathKey(null)).toBeNull();
    });
});
