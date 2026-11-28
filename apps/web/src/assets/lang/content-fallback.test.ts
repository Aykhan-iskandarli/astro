import {describe, expect, it} from 'vitest';
import {getContent, loadContent, overlay} from '@astra/content';

// Russian is translated in stages: whatever it lacks must show in English, never in Azerbaijani.
describe('content language fallback', () => {
    it('serves Azerbaijani without loading anything', () => {
        expect(getContent('az').points.sun.name).toBe('Günəş');
    });
    it('shows the Russian text, not the English or the Azerbaijani one', async () => {
        const ru = await loadContent('ru');
        const en = await loadContent('en');
        expect(ru.points.sun.name).toBe('Солнце');
        expect(ru.karmic.nodeAxis.aries.advice).not.toBe(en.karmic.nodeAxis.aries.advice);
        expect(ru.karmic.nodeAxis.aries.advice).not.toBe(getContent('az').karmic.nodeAxis.aries.advice);
    });
    it('falls back to English, key by key, for anything a later text adds before it is translated', () => {
        const merged = overlay({a: {x: 'en x', y: 'en y'}, b: 'en b'}, {a: {x: 'ru x'}});
        expect(merged).toEqual({a: {x: 'ru x', y: 'en y'}, b: 'en b'});
    });
    it('does not let a partial language leak into the others', async () => {
        await loadContent('ru');
        expect(getContent('en').points.sun.name).toBe('Sun');
    });
});
