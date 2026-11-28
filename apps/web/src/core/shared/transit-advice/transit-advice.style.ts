import {createUseStyles} from 'react-jss';
import colors from 'assets/styles/abstracts/color';
import sizes from 'assets/styles/abstracts/sizes';
import {rem} from 'assets/styles/abstracts/functions';

const styles = {
    wrap: {
        // label above its text: a two-column grid left the long label touching the text in narrow cards
        display: 'flex',
        flexDirection: 'column',
        margin: 0,
        padding: [rem(10), rem(14)],
        borderRadius: rem(12),
        background: 'rgba(255,255,255,0.04)',
        fontSize: rem(sizes.small + 1),
        lineHeight: 1.6,
        '& dd': {margin: [rem(2), 0, 0], color: colors.text},
        '& dd + dt': {marginTop: rem(10)},
    },
    do: {color: colors.harmonious, fontWeight: 600},
    avoid: {color: colors.tense, fontWeight: 600},
};

// @ts-ignore
export const useTransitAdviceStyles = createUseStyles(styles);
