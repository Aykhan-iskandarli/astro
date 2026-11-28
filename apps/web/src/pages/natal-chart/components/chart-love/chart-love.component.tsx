import {useMemo} from 'react';
import {houseSentence, placementText} from '@astra/content';
import {Alert} from 'antd';
import {glyph, POINT_GLYPHS, SIGN_GLYPHS} from 'core/helpers/astro';
import {areaHouses, significators} from 'core/helpers/areas';
import {useStore} from 'store/store.config';
import useLocalization, {useContent} from 'assets/lang';
import {useChartSaturnPlutoStyles} from '../chart-saturn-pluto/chart-saturn-pluto.style';
import {IChartLove} from './chart-love';

const LOVE_PLANETS = ['venus', 'mars', 'moon'];

// Love read the traditional way: Venus (what you love and how), Mars (desire and pursuit), the Moon (emotional needs),
// the Descendant and the 7th house (the partner you are drawn to), the 5th house (romance and joy) and Juno (commitment).
// Positions come from the natal chart; the readings are the placement and house texts plus the partner-image texts.
const ChartLoveComponent = ({chart}: IChartLove) => {
    const translate = useLocalization();
    const content = useContent();
    const locale = useStore('locale');
    const classes = useChartSaturnPlutoStyles();
    const known = !chart.timeUnknown;
    const love = content.love as unknown as {dsc: Record<string, string>; role: Record<string, string>};
    const extra = content.extraPoints as unknown as Record<string, {name: string; short: string}>;

    const sig = useMemo(() => significators(chart, LOVE_PLANETS), [chart]);
    const houses = useMemo(() => areaHouses(chart, [7, 5]), [chart]);
    const seventh = houses.find((h) => h.house === 7);
    const fifth = houses.find((h) => h.house === 5);
    const dsc = known ? chart.angles.find((a) => a.id === 'dc' || a.id === 'dsc') ?? null : null;
    const dscSign = dsc?.sign ?? seventh?.cuspSign ?? null;
    const juno = chart.extraPoints.find((p) => p.id === 'juno') ?? null;

    const name = (id: string | null) => (id ? content.points[id as keyof typeof content.points]?.name ?? id : '');
    const sign = (id: string | null) => (id ? content.signs[id as keyof typeof content.signs]?.name ?? id : '');
    const house = (n: number | null) => (n ? content.houses[String(n) as keyof typeof content.houses]?.name ?? '' : '');

    return (
        <section className={classes.wrap} aria-labelledby='sec-love'>
            <h2 id='sec-love' className={classes.title}>{translate('love_title')}</h2>
            <p className={classes.muted}>{translate('love_intro')}</p>
            {!known ? <Alert type='info' showIcon title={translate('love_time_unknown')}/> : null}
            <div className={classes.grid}>
                {sig.map((s) => (
                    <article key={s.id} className={classes.card}>
                        <p className={classes.label}>{love.role[s.id]}</p>
                        <h3>
                            <span className='glyph' aria-hidden='true'>{glyph(POINT_GLYPHS[s.id])}</span> {name(s.id)} ·{' '}
                            <span className='glyph' aria-hidden='true'>{glyph(SIGN_GLYPHS[s.sign])}</span> {sign(s.sign)}
                            {s.house ? ` · ${house(s.house)}` : ''}
                        </h3>
                        <p className={classes.text}>{placementText(locale, s.id, s.sign)}</p>
                        {s.house ? <p className={classes.text}>{houseSentence(locale, s.id, s.house)}</p> : null}
                    </article>
                ))}

                {dscSign ? (
                    <article className={classes.card}>
                        <p className={classes.label}>{translate('love_partner')}</p>
                        <h3><span className='glyph' aria-hidden='true'>{glyph(SIGN_GLYPHS[dscSign])}</span> {translate('love_dsc', {sign: sign(dscSign)})}</h3>
                        <p className={classes.text}>{love.dsc[dscSign]}</p>
                        {seventh ? (
                            <div>
                                <p className={classes.fact}>
                                    {translate('love_seventh_ruler', {planet: seventh.rulers.filter((r) => r.kind !== 'modern').map((r) => name(r.id)).join(', '), house: house(seventh.rulers.find((r) => r.kind !== 'modern')?.house ?? null)})}
                                </p>
                                {seventh.occupants.map((id) => <p key={id} className={classes.text}><strong>{name(id)}.</strong> {houseSentence(locale, id, 7)}</p>)}
                            </div>
                        ) : null}
                    </article>
                ) : null}

                {fifth ? (
                    <article className={classes.card}>
                        <p className={classes.label}>{translate('love_fifth')}</p>
                        <h3>{translate('career_cusp', {house: house(5), sign: sign(fifth.cuspSign)})}</h3>
                        {fifth.occupants.length ? fifth.occupants.map((id) => (
                            <p key={id} className={classes.text}><strong>{name(id)}.</strong> {houseSentence(locale, id, 5)}</p>
                        )) : <p className={classes.text}>{translate('love_fifth_empty')}</p>}
                    </article>
                ) : null}

                {juno?.sign ? (
                    <article className={classes.card}>
                        <p className={classes.label}>{translate('love_juno')}</p>
                        <h3>{extra.juno?.name} · {sign(juno.sign)}{known && juno.house ? ` · ${house(juno.house)}` : ''}</h3>
                        <p className={classes.text}>{extra.juno?.short}</p>
                        <p className={classes.text}>{translate('love_juno_sign', {sign: sign(juno.sign), keywords: content.signs[juno.sign as keyof typeof content.signs]?.keywords ?? ''})}</p>
                    </article>
                ) : null}
            </div>
            <p className={classes.note}>{translate('love_note')}</p>
        </section>
    );
};

export default ChartLoveComponent;
