import {createUseStyles} from 'react-jss';
import colors from 'assets/styles/abstracts/color';
import sizes from 'assets/styles/abstracts/sizes';
import {rem} from 'assets/styles/abstracts/functions';

const styles = {
    wrap: {display: 'flex', flexDirection: 'column', gap: rem(12), marginTop: rem(24)},
    muted: {color: colors.textMuted, fontSize: rem(sizes.small), lineHeight: 1.6},
    search: {maxWidth: rem(420), width: '100%'},
    grid: {display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: rem(14), alignItems: 'start'},
    card: {
        display: 'flex',
        flexDirection: 'column',
        gap: rem(10),
        padding: rem(18),
        borderRadius: rem(16),
        border: `1px solid ${colors.borderSoft}`,
        background: 'linear-gradient(170deg, rgba(28,28,56,0.78), rgba(11,11,30,0.6))',
        '& .glyph': {color: 'inherit'},
    },
    head: {display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: rem(8), '& h4': {margin: 0, fontSize: rem(18)}},
    tally: {display: 'flex', flexWrap: 'wrap', gap: rem(10), margin: 0, fontSize: rem(sizes.small), fontVariantNumeric: 'tabular-nums'},
    list: {
        listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: rem(10),
        '& li': {display: 'flex', flexDirection: 'column', gap: rem(2), lineHeight: 1.5},
    },
    support: {color: colors.harmonious},
    challenge: {color: colors.tense},
    mixed: {color: colors.neutral},
    note: {color: colors.textSubtle, fontSize: rem(sizes.small)},
};

// @ts-ignore
export const useAcgCompareStyles = createUseStyles(styles);
