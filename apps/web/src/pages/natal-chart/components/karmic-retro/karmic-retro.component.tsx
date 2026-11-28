import useLocalization, {useContent} from 'assets/lang';
import {useMatrixLinesStyles} from '../matrix-lines/matrix-lines.style';
import {IKarmicRetro} from './karmic-retro';

const RETRO = ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];

// Retrograde planets in the natal chart read the karmic way: an inward-turned planet, a theme brought back to finish.
// The retrograde flags come from the natal chart; the reading is the traditional karmic interpretation.
const KarmicRetroComponent = ({chart}: IKarmicRetro) => {
    const translate = useLocalization();
    const content = useContent();
    const classes = useMatrixLinesStyles();
    const texts = (content.karmic as unknown as {retro: Record<string, string>}).retro;
    const retro = RETRO.filter((id) => chart.points.some((p) => p.id === id && p.retrograde));
    const name = (id: string) => content.points[id as keyof typeof content.points]?.name ?? id;

    return (
        <section aria-labelledby='karmic-retro' className={classes.wrap}>
            <h3 id='karmic-retro'>{translate('kretro_title')}</h3>
            <p className={classes.muted}>{translate('kretro_intro')}</p>
            {retro.length ? retro.map((id) => (
                <div key={id} className={classes.card}>
                    <h4>{name(id)} ℞</h4>
                    <p>{texts[id]}</p>
                </div>
            )) : <p className={classes.muted}>{translate('kretro_none')}</p>}
        </section>
    );
};

export default KarmicRetroComponent;
