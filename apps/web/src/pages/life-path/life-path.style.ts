import {createUseStyles} from 'react-jss';
import colors from 'assets/styles/abstracts/color';
import sizes from 'assets/styles/abstracts/sizes';
import {rem} from 'assets/styles/abstracts/functions';
import {skyStyles} from 'pages/sky/sky.style';

const styles = {
    stage: skyStyles.stage,
    backdrop: skyStyles.backdrop,
    page: skyStyles.page,
    head: skyStyles.head,
    eyebrow: skyStyles.eyebrow,
    muted: skyStyles.muted,
    body: {display: 'flex', flexDirection: 'column', gap: rem(36)},
    empty: {display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: rem(12)},
    select: {maxWidth: rem(360), width: '100%'},
    section: {display: 'flex', flexDirection: 'column', gap: rem(14), '& > h2': {fontSize: rem(28)}},
    list: {listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: rem(16), width: '100%', maxWidth: rem(820)},
    card: {
        display: 'flex',
        flexDirection: 'column',
        gap: rem(10),
        padding: [rem(22), rem(24)],
        borderRadius: rem(18),
        border: `1px solid ${colors.borderSoft}`,
        background: 'linear-gradient(170deg, rgba(28,28,56,0.78), rgba(11,11,30,0.6))',
        '& h3': {fontSize: rem(21), lineHeight: 1.3, margin: 0},
        '& p': {margin: 0, lineHeight: 1.75, fontSize: rem(17)},
        '@media (max-width: 600px)': {padding: rem(16), '& p': {fontSize: rem(16)}},
    },
    label: {color: `${colors.gold} !important`, fontSize: `${rem(sizes.small)} !important`, letterSpacing: '0.12em', textTransform: 'uppercase'},
    text: {color: colors.text},
    todo: {
        margin: 0,
        paddingLeft: rem(22),
        display: 'flex',
        flexDirection: 'column',
        gap: rem(10),
        maxWidth: rem(820),
        '& li': {lineHeight: 1.75, fontSize: rem(17), color: colors.text},
        '& li::marker': {color: colors.gold, fontWeight: 600},
    },
    note: {color: colors.textSubtle, fontSize: rem(sizes.small)},
};

// @ts-ignore
export const useLifePathStyles = createUseStyles(styles);
