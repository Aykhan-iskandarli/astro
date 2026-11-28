import useLocalization, {useContent} from 'assets/lang';
import {useMatrixLinesStyles} from '../matrix-lines/matrix-lines.style';
import {IVedicSoul} from './vedic-soul';

// The soul in the Vedic chart: the Atmakaraka (the planet with the highest degree within its sign, Jaimini's seven-karaka
// scheme) with the other karakas, and Ketu, the South Node, read as what the soul brings from the past. Positions and
// the ranking come from the engine (sidereal, Lahiri).
const VedicSoulComponent = ({vedic}: IVedicSoul) => {
    const translate = useLocalization();
    const content = useContent();
    const classes = useMatrixLinesStyles();
    const v = content.vedic as unknown as {
        grahas: Record<string, {name: string}>;
        rashis: Record<string, string>;
        atmakaraka: Record<string, string>;
        karakas: Record<string, {name: string; meaning: string}>;
        ketuHouse: Record<string, string>;
    };
    const atma = vedic.charaKarakas[0];
    const ketu = vedic.grahas.find((g) => g.id === 'ketu') ?? null;
    const graha = (id: string) => v.grahas[id]?.name.split(' (')[0] ?? id;

    if (!atma && !ketu) return null;
    return (
        <section aria-labelledby='vd-soul' className={classes.wrap}>
            <h3 id='vd-soul'>{translate('vsoul_title')}</h3>
            <p className={classes.muted}>{translate('vsoul_intro')}</p>
            {atma ? (
                <div className={classes.card}>
                    <span className={classes.role}>{translate('vsoul_atma')}</span>
                    <h4>{graha(atma.planet)} · {v.rashis[atma.sign]} {atma.degreeInSign.toFixed(2)}°</h4>
                    <p>{v.atmakaraka[atma.planet]}</p>
                    <details className={classes.more}>
                        <summary>{translate('vsoul_all')}</summary>
                        {vedic.charaKarakas.map((k) => (
                            <p key={k.karaka}>
                                <strong>{v.karakas[k.karaka]?.name}: {graha(k.planet)}</strong> ({k.degreeInSign.toFixed(2)}°). {v.karakas[k.karaka]?.meaning}
                            </p>
                        ))}
                    </details>
                </div>
            ) : null}
            {ketu ? (
                <div className={classes.card}>
                    <span className={classes.role}>{translate('vsoul_ketu')}</span>
                    <h4>{graha('ketu')} · {v.rashis[ketu.sign]}{ketu.house ? ` · ${translate('vsoul_house', {n: ketu.house})}` : ''}</h4>
                    {ketu.house ? <p>{v.ketuHouse[String(ketu.house)]}</p> : <p>{translate('vsoul_ketu_no_house')}</p>}
                </div>
            ) : null}
        </section>
    );
};

export default VedicSoulComponent;
