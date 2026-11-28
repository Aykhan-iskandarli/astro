import {useMemo} from 'react';
import {Link} from 'react-router-dom';
import {Button, Select} from 'antd';
import {useQuery} from '@tanstack/react-query';
import {Routes} from 'router/routes';
import {useChartChoice} from 'core/helpers/use-chart-choice';
import {lifePathKey, oppositeHouse, oppositeSign, planetsInHouse} from 'core/helpers/life-path';
import {karmicDebts} from 'core/helpers/karmic-debts';
import {draconicPoints} from 'core/helpers/draconic';
import {mainThemes} from 'core/helpers/themes';
import SeoComponent from 'core/shared/seo/seo.component';
import LoaderComponent from 'core/shared/loader/loader.component';
import CosmicBackgroundComponent from 'core/shared/cosmic-background/cosmic-background.component';
import useLocalization, {useContent} from 'assets/lang';
import {ITranslationKey} from 'assets/lang/lang';
import {createDestinyMatrix, createNatalChart} from 'pages/natal-chart/actions/natal-chart.service';
import {useGetNumerology} from 'pages/natal-chart/actions/natal-chart.query';
import {useLifePathStyles} from './life-path.style';

interface IItem {
    key: string;
    label: ITranslationKey;
    title: string;
    texts: (string | null | undefined)[];
}

const DEBT_ORDER = ['lifePath', 'birthday', 'birthYear', 'expression', 'soulUrge', 'personality', 'maturity'] as const;
const QUERY = {staleTime: Infinity, gcTime: 5 * 60 * 1000, retry: false, refetchOnWindowFocus: false} as const;

// The life path in one place: what comes from the past, the purpose, the lessons and what helps, gathered from the
// natal chart (nodes, MC, Saturn, Chiron, the 12th house, the draconic Sun), the Destiny Matrix and numerology. Each item
// names the system it comes from; the readings are the ones used elsewhere on the site, plus short practical notes.
function LifePathComponent() {
    const translate = useLocalization();
    const content = useContent();
    const classes = useLifePathStyles();
    const {input, options, choice, onChoice} = useChartChoice();

    const chart = useQuery({queryKey: ['natal', input], queryFn: () => createNatalChart(input!), enabled: !!input, ...QUERY});
    const matrix = useQuery({queryKey: ['matrix', input?.date, input?.name], queryFn: () => createDestinyMatrix(input!), enabled: !!input, ...QUERY});
    const numerology = useGetNumerology(input?.date ?? null, input?.name ?? '');

    const sections = useMemo(() => {
        const c = chart.data;
        if (!c) return null;
        const known = !c.timeUnknown;
        const point = (id: string) => c.points.find((p) => p.id === id) ?? null;
        const name = (id: string) => content.points[id as keyof typeof content.points]?.name ?? id;
        const sign = (id: string | null) => (id ? content.signs[id as keyof typeof content.signs]?.name ?? id : '');
        const house = (n: number | null) => (n ? content.houses[String(n) as keyof typeof content.houses]?.name ?? '' : '');
        const karmic = content.karmic as unknown as {
            nodeAxis: Record<string, {past: string; future: string; advice: string}>;
            nodeHouse: Record<string, {past: string; future: string}>;
            chironSign: Record<string, string>; chironHouse: Record<string, string>;
        };
        const inHouse = content.inHouse as unknown as Record<string, Record<string, string>>;
        const career = content.career as unknown as {mc: Record<string, string>};
        const sp = content.saturnPluto as unknown as Record<string, {sign: Record<string, string>; house: Record<string, string>}>;
        const n = content.numerology as unknown as {
            numbers: Record<string, {name: string; keywords: string; meaning: string}>;
            karmicDebtReading: Record<string, {origin: string; lesson: string}>;
        };
        const d = content.destiny as unknown as {
            arcana: Record<string, {name: string; keywords: string; plus: string; minus: string}>;
            purposes: Record<string, {name: string; meaning: string}>;
        };
        const lp = content.lifePath as unknown as {numberAdvice: Record<string, string>; saturnAdvice: Record<string, string>};
        const themes = content.themes as unknown as Record<string, {name: string; text: string}>;

        const past: IItem[] = [];
        const purpose: IItem[] = [];
        const lessons: IItem[] = [];
        const todo: string[] = [];

        const north = point('northNode');
        if (north?.sign) {
            const southHouse = known && north.house ? oppositeHouse(north.house) : null;
            past.push({
                key: 'south', label: 'lp_src_south',
                title: `${translate('lp_south')} · ${sign(oppositeSign(north.sign))}${southHouse ? ` · ${house(southHouse)}` : ''}`,
                texts: [karmic.nodeAxis[north.sign]?.past, known && north.house ? karmic.nodeHouse[String(north.house)]?.past : null],
            });
            purpose.push({
                key: 'north', label: 'lp_src_north',
                title: `${name('northNode')} · ${sign(north.sign)}${known && north.house ? ` · ${house(north.house)}` : ''}`,
                texts: [karmic.nodeAxis[north.sign]?.future, known && north.house ? karmic.nodeHouse[String(north.house)]?.future : null],
            });
            if (karmic.nodeAxis[north.sign]?.advice) todo.push(karmic.nodeAxis[north.sign].advice);
        }

        const tail = matrix.data?.points.D;
        if (tail) {
            const a = d.arcana[String(tail)];
            past.push({key: 'tail', label: 'lp_src_matrix', title: `${translate('lp_tail')} · ${tail} ${a?.name ?? ''}`,
                texts: [translate('lp_tail_text'), a ? `${translate('lines_minus')} ${a.minus}` : null, a ? `${translate('lines_plus')} ${a.plus}` : null]});
        }

        const debts = numerology.data ? karmicDebts(numerology.data.numbers, DEBT_ORDER) : [];
        debts.forEach((g) => past.push({
            key: `debt-${g.debt}`, label: 'lp_src_numerology', title: `${translate('kd_debt')} ${g.debt}`,
            texts: [n.karmicDebtReading[String(g.debt)]?.origin, n.karmicDebtReading[String(g.debt)]?.lesson],
        }));

        if (known) {
            planetsInHouse(c.points, 12).forEach((id) => past.push({
                key: `h12-${id}`, label: 'lp_src_chart', title: `${name(id)} · ${house(12)}`, texts: [inHouse[id]?.['12']],
            }));
            const mc = c.angles.find((a) => a.id === 'mc');
            if (mc?.sign) purpose.push({key: 'mc', label: 'lp_src_chart', title: `${translate('lp_mc')} · ${sign(mc.sign)}`, texts: [career.mc[mc.sign]]});
        }

        const lpValue = numerology.data?.numbers.lifePath?.value ?? null;
        const lpKey = lifePathKey(lpValue);
        if (lpKey && n.numbers[lpKey]) {
            purpose.push({key: 'lp', label: 'lp_src_numerology', title: `${translate('lp_number')} ${lpKey} · ${n.numbers[lpKey].name}`,
                texts: [n.numbers[lpKey].meaning, n.numbers[lpKey].keywords]});
            if (lp.numberAdvice[lpKey]) todo.push(lp.numberAdvice[lpKey]);
        }

        (['personal', 'social', 'spiritual'] as const).forEach((k) => {
            const v = matrix.data?.purposes[k];
            if (!v) return;
            const a = d.arcana[String(v)];
            purpose.push({key: `purpose-${k}`, label: 'lp_src_matrix', title: `${d.purposes[k]?.name} · ${v} ${a?.name ?? ''}`,
                texts: [d.purposes[k]?.meaning, a ? `${translate('lines_plus')} ${a.plus}` : null]});
        });

        const dracSun = draconicPoints([...c.points.map((p) => ({id: p.id, longitude: p.longitude})), ...c.angles.map((a) => ({id: a.id, longitude: a.longitude}))])
            .find((p) => p.id === 'sun');
        if (dracSun) {
            purpose.push({key: 'draconic', label: 'lp_src_draconic', title: `${translate('lp_draconic_sun')} · ${sign(dracSun.sign)}`,
                texts: [translate('lp_draconic_text', {keywords: content.signs[dracSun.sign as keyof typeof content.signs]?.keywords ?? ''})]});
        }

        const saturn = point('saturn');
        if (saturn?.sign) {
            lessons.push({key: 'saturn', label: 'lp_src_chart', title: `${name('saturn')} · ${sign(saturn.sign)}${known && saturn.house ? ` · ${house(saturn.house)}` : ''}`,
                texts: [sp.saturn?.sign[saturn.sign], known && saturn.house ? sp.saturn?.house[String(saturn.house)] : null]});
            if (known && saturn.house && lp.saturnAdvice[String(saturn.house)]) todo.push(lp.saturnAdvice[String(saturn.house)]);
        }
        const chiron = point('chiron');
        if (chiron?.sign) {
            lessons.push({key: 'chiron', label: 'lp_src_chart', title: `${name('chiron')} · ${sign(chiron.sign)}${known && chiron.house ? ` · ${house(chiron.house)}` : ''}`,
                texts: [karmic.chironSign[chiron.sign], known && chiron.house ? karmic.chironHouse[String(chiron.house)] : null]});
        }
        const top = mainThemes(
            c.points.map((p) => ({id: p.id, sign: p.sign, house: known ? p.house : null})),
            known ? c.angles.find((a) => a.id === 'asc')?.sign ?? null : null,
            known ? c.angles.find((a) => a.id === 'mc')?.sign ?? null : null,
        )[0];
        if (top) lessons.push({key: 'theme', label: 'lp_src_themes', title: themes[String(top.theme)]?.name ?? '', texts: [themes[String(top.theme)]?.text]});

        return {past, purpose, lessons, todo};
    }, [chart.data, matrix.data, numerology.data, content, translate]);

    const block = (id: string, title: ITranslationKey, intro: ITranslationKey, items: IItem[]) => (
        <section className={classes.section} aria-labelledby={id}>
            <h2 id={id}>{translate(title)}</h2>
            <p className={classes.muted}>{translate(intro)}</p>
            <ul className={classes.list}>
                {items.map((it) => (
                    <li key={it.key} className={classes.card}>
                        <p className={classes.label}>{translate(it.label)}</p>
                        <h3>{it.title}</h3>
                        {it.texts.filter(Boolean).map((t) => <p key={t} className={classes.text}>{t}</p>)}
                    </li>
                ))}
            </ul>
        </section>
    );

    return (
        <div className={classes.stage}>
            <div className={classes.backdrop} aria-hidden='true'><CosmicBackgroundComponent intensity={0.6}/></div>
            <div className={`container ${classes.page}`}>
                <SeoComponent titleKey='seo_lp_title' descriptionKey='seo_lp_description' path={Routes.lifePath}/>
                <header className={classes.head}>
                    <p className={classes.eyebrow}>{translate('lp_eyebrow')}</p>
                    <h1>{translate('lp_title')}</h1>
                    <p className={classes.muted}>{translate('lp_intro')}</p>
                </header>

                {!input ? (
                    <div className={classes.empty}>
                        <p className={classes.muted}>{translate('today_no_chart')}</p>
                        <Link to={Routes.natalChart}><Button type='primary'>{translate('hero_cta')}</Button></Link>
                    </div>
                ) : (
                    <div className={classes.body}>
                        {options.length > 1 ? (
                            <Select className={classes.select} value={choice} options={options} onChange={onChoice} aria-label={translate('today_choose_chart')}/>
                        ) : null}
                        {!sections ? <LoaderComponent/> : (
                            <>
                                {block('lp-past', 'lp_past', 'lp_past_intro', sections.past)}
                                {block('lp-purpose', 'lp_purpose', 'lp_purpose_intro', sections.purpose)}
                                {block('lp-lessons', 'lp_lessons', 'lp_lessons_intro', sections.lessons)}
                                <section className={classes.section} aria-labelledby='lp-todo'>
                                    <h2 id='lp-todo'>{translate('lp_todo')}</h2>
                                    <p className={classes.muted}>{translate('lp_todo_intro')}</p>
                                    <ol className={classes.todo}>
                                        {sections.todo.map((t) => <li key={t}>{t}</li>)}
                                    </ol>
                                </section>
                                {chart.data?.timeUnknown ? <p className={classes.muted}>{translate('lp_time_unknown')}</p> : null}
                                <p className={classes.note}>{translate('lp_note')}</p>
                            </>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

export default LifePathComponent;
