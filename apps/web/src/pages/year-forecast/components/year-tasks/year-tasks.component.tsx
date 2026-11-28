import {useMemo} from 'react';
import {adviceKind} from 'core/helpers/advice';
import {topTransits} from 'core/helpers/year-summary';
import useLocalization, {useContent} from 'assets/lang';
import {useYearPartsStyles} from '../year-parts.style';
import {IYearTasks} from './year-tasks';

// The tasks of the year in three lines: the house the year is about (profection) with its ruling planet, the
// numerology personal year, and the heaviest transit with what to do and what to avoid. All from the year forecast.
const YearTasksComponent = ({data}: IYearTasks) => {
    const translate = useLocalization();
    const content = useContent();
    const classes = useYearPartsStyles();

    const tasks = useMemo(() => {
        const out: {key: string; title: string; texts: (string | null | undefined)[]}[] = [];
        const name = (id: string | null) => (id ? content.points[id as keyof typeof content.points]?.name ?? id : '');
        const house = (n: number | null) => (n ? content.houses[String(n) as keyof typeof content.houses] : null);
        const prof = content.profectionYear.house as Record<string, string>;
        const py = (content.numerology as unknown as {personalYearReading: Record<string, string>}).personalYearReading;
        const advice = content.advice as unknown as Record<string, Record<string, {do: string; avoid: string}>>;
        const now = Date.now();
        const p = data.profections?.find((x) => Date.parse(x.start!) <= now && now < Date.parse(x.end!)) ?? data.profections?.[0] ?? null;
        if (p?.house) {
            out.push({key: 'prof', title: translate('yt_house', {house: house(p.house)?.name ?? '', theme: house(p.house)?.theme ?? ''}),
                texts: [prof[String(p.house)], p.lord ? translate('yt_lord', {planet: name(p.lord)}) : null]});
        }
        if (data.personalYear) {
            out.push({key: 'py', title: translate('yt_personal', {n: data.personalYear}), texts: [py[String(data.personalYear)]]});
        }
        const t = topTransits(data.transits, 1)[0];
        const kind = t ? adviceKind(t.aspect!) : null;
        if (t && kind) {
            const a = advice[t.transit!]?.[kind];
            out.push({key: 'tr', title: translate('yt_transit', {
                transit: name(t.transit), aspect: content.aspects[t.aspect as keyof typeof content.aspects]?.name.toLowerCase() ?? '', natal: name(t.natal),
            }), texts: [a ? `${translate('adv_do')}: ${a.do}` : null, a ? `${translate('adv_avoid')}: ${a.avoid}` : null]});
        }
        return out;
    }, [data, content, translate]);

    if (!tasks.length) return null;
    return (
        <section className={classes.wrap} aria-labelledby='sec-ytasks'>
            <h2 id='sec-ytasks' className={classes.title}>{translate('yt_title')}</h2>
            <ol className={classes.list}>
                {tasks.map((x, i) => (
                    <li key={x.key} className={classes.card}>
                        <p className={classes.label}>{translate('yt_n', {n: i + 1})}</p>
                        <h3>{x.title}</h3>
                        {x.texts.filter(Boolean).map((s) => <p key={s} className={classes.text}>{s}</p>)}
                    </li>
                ))}
            </ol>
        </section>
    );
};

export default YearTasksComponent;
