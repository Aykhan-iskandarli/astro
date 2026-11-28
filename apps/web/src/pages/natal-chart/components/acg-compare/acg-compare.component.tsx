import {useCallback, useMemo, useState} from 'react';
import {AutoComplete, Button} from 'antd';
import {useQueries} from '@tanstack/react-query';
import {acgTone, tally} from 'core/helpers/acg-compare';
import {glyph, POINT_GLYPHS} from 'core/helpers/astro';
import {useDebouncedValue} from 'core/helpers/use-debounced-value';
import LoaderComponent from 'core/shared/loader/loader.component';
import {useStore} from 'store/store.config';
import useLocalization, {useContent} from 'assets/lang';
import {useGetPlaces} from '../../actions/natal-chart.query';
import {getAstrocartography, IAcgProbe} from '../../actions/natal-chart.service';
import {useAcgCompareStyles} from './acg-compare.style';

const MAX_PLACES = 3;
const SHOWN = 4;

// Two or three places side by side: the astrocartography lines that pass near each (from the engine) and a weighted
// tally of helpful and testing lines, so a move or a trip can be compared. The tones are the traditional ones.
const AcgCompareComponent = () => {
    const translate = useLocalization();
    const content = useContent();
    const classes = useAcgCompareStyles();
    const birthInput = useStore('birthInput');
    const [places, setPlaces] = useState<IAcgProbe[]>([]);
    const [query, setQuery] = useState('');
    const debounced = useDebouncedValue(query, 250);
    const {data: found} = useGetPlaces(debounced);

    const handleSearch = useCallback((v: string) => {
        setQuery(v);
    }, []);
    const handleSelect = useCallback((v: string) => {
        const p = found?.find((x) => String(x.id) === v);
        if (p) {
            setPlaces((list) => (list.length < MAX_PLACES && !list.some((x) => x.name === p.name && x.latitude === p.latitude)
                ? [...list, {latitude: p.latitude!, longitude: p.longitude!, timezone: p.timezone!, name: [p.name, p.country].filter(Boolean).join(', ')}]
                : list));
            setQuery('');
        }
    }, [found]);
    const handleRemove = useCallback((i: number) => () => {
        setPlaces((list) => list.filter((_, k) => k !== i));
    }, []);

    const options = useMemo(() => (found ?? []).map((p) => ({value: String(p.id), label: [p.name, p.admin1, p.country].filter(Boolean).join(', ')})), [found]);
    const queries = useQueries({queries: places.map((p) => ({
        queryKey: ['acg', birthInput, p], queryFn: () => getAstrocartography(birthInput!, p), enabled: !!birthInput,
        staleTime: Infinity, gcTime: 5 * 60 * 1000, retry: false, refetchOnWindowFocus: false,
    }))});

    const name = (id: string | null) => (id ? content.points[id as keyof typeof content.points]?.name ?? id : '');
    const angle = (a: string | null) => translate(`acg_${a}` as Parameters<typeof translate>[0]);
    const acg = content.acg as Record<string, Record<string, string>>;

    return (
        <section className={classes.wrap} aria-labelledby='acg-compare'>
            <h3 id='acg-compare'>{translate('acgc_title')}</h3>
            <p className={classes.muted}>{translate('acgc_intro', {n: MAX_PLACES})}</p>
            {places.length < MAX_PLACES ? (
                <AutoComplete options={options} value={query} onSearch={handleSearch} onSelect={handleSelect} className={classes.search}
                              placeholder={translate('field_place_placeholder')} aria-label={translate('acgc_add')}/>
            ) : null}
            {places.length ? (
                <div className={classes.grid}>
                    {places.map((p, i) => {
                        const q = queries[i];
                        const near = q?.data?.near ?? [];
                        const t = tally(near);
                        return (
                            <article key={`${p.name}-${p.latitude}`} className={classes.card}>
                                <div className={classes.head}>
                                    <h4>{p.name}</h4>
                                    <Button size='small' onClick={handleRemove(i)}>{translate('ev_remove')}</Button>
                                </div>
                                {!q?.data ? <LoaderComponent/> : (
                                    <>
                                        <p className={classes.tally}>
                                            <span className={classes.support}>{translate('acgc_support', {n: t.support})}</span>
                                            <span className={classes.challenge}>{translate('acgc_challenge', {n: t.challenge})}</span>
                                            <span>{translate('acgc_mixed', {n: t.mixed})}</span>
                                        </p>
                                        {near.length ? (
                                            <ul className={classes.list}>
                                                {near.slice(0, SHOWN).map((n) => (
                                                    <li key={`${n.planet}-${n.angle}`}>
                                                        <strong className={classes[acgTone(n.planet!)]}>
                                                            <span className='glyph' aria-hidden='true'>{glyph(POINT_GLYPHS[n.planet!])}</span> {name(n.planet)} · {angle(n.angle)}
                                                        </strong>
                                                        <span className={classes.muted}>{translate('acg_km', {km: n.distanceKm})}</span>
                                                        <span>{acg[n.planet!]?.[n.angle!]}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : <p className={classes.muted}>{translate('acg_none_near')}</p>}
                                    </>
                                )}
                            </article>
                        );
                    })}
                </div>
            ) : null}
            <p className={classes.note}>{translate('acgc_note')}</p>
        </section>
    );
};

export default AcgCompareComponent;
