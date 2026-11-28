import {useMemo, useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import classNames from 'classnames';
import {ASPECT_GLYPHS, aspectTone, formatLocal, glyph, POINT_GLYPHS} from 'core/helpers/astro';
import LoaderComponent from 'core/shared/loader/loader.component';
import TransitAdviceComponent from 'core/shared/transit-advice/transit-advice.component';
import useLocalization, {useContent} from 'assets/lang';
import {getCompositeTimeline} from '../../actions/natal-chart.service';
import {useCoupleYearStyles} from './couple-year.style';
import {ICoupleYear} from './couple-year';

// The couple's coming year: the exact transits of the slow planets to the composite chart (the relationship as a
// whole), by date, with what each composite point stands for and a practical note. Dates come from the engine.
const CoupleYearComponent = ({first, second}: ICoupleYear) => {
    const translate = useLocalization();
    const content = useContent();
    const classes = useCoupleYearStyles();
    const [start] = useState(() => new Date().toLocaleDateString('en-CA'));
    const {data, isFetching, isError} = useQuery({
        queryKey: ['composite-timeline', first, second, start],
        queryFn: () => getCompositeTimeline(first, second, start, 365),
        staleTime: Infinity, gcTime: 5 * 60 * 1000, retry: false, refetchOnWindowFocus: false,
    });
    const points = (content.love as unknown as {compositePoint: Record<string, string>}).compositePoint;
    const name = (id: string) => content.points[id as keyof typeof content.points]?.name
        ?? (id === 'asc' ? content.houses['1']?.name : id === 'mc' ? 'MC' : id);
    const events = useMemo(() => data?.events ?? [], [data]);

    return (
        <section className={classes.wrap} aria-labelledby='couple-year'>
            <h3 id='couple-year'>{translate('cy_title')}</h3>
            <p className={classes.muted}>{translate('cy_intro')}</p>
            {isError ? <p className={classes.muted}>{translate('cy_error')}</p> : null}
            {isFetching && !data ? <LoaderComponent/> : null}
            {data ? (events.length ? (
                <ul className={classes.list}>
                    {events.map((e) => (
                        <li key={`${e.transit}-${e.composite}-${e.aspect}-${e.at}`} className={classes.item}>
                            <time dateTime={e.at} className={classes.when}>{formatLocal(e.at, false)}</time>
                            <p className={classes.title}>
                                <span className='glyph' aria-hidden='true'>{glyph(POINT_GLYPHS[e.transit])}</span>{` ${name(e.transit)} `}
                                <span className={classNames('glyph', classes[aspectTone(e.aspect)])} aria-hidden='true'>{glyph(ASPECT_GLYPHS[e.aspect])}</span>
                                <strong>{` ${content.aspects[e.aspect as keyof typeof content.aspects]?.name.toLowerCase()} `}</strong>
                                {translate('cy_composite', {point: name(e.composite)})}
                            </p>
                            {points[e.composite] ? <p className={classes.text}>{points[e.composite]}</p> : null}
                            <TransitAdviceComponent transit={e.transit} aspect={e.aspect}/>
                        </li>
                    ))}
                </ul>
            ) : <p className={classes.muted}>{translate('cy_none')}</p>) : null}
            <p className={classes.note}>{translate('cy_note')}</p>
        </section>
    );
};

export default CoupleYearComponent;
