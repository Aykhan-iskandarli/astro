export enum Routes {
    default = '/',
    natalChart = '/natal-chart',
    today = '/today',
    calendar = '/calendar',
    nameAnalysis = '/name-analysis',
    glossary = '/glossary',
    yearForecast = '/year-forecast',
    chooseDay = '/choose-day',
    transformations = '/transformations',
    lifeTimeline = '/life-timeline',
    directions = '/directions',
    pastEvents = '/past-events',
    questions = '/questions',
    dashboard = '/panel',
    rectification = '/rectification',
    lifePath = '/life-path',
    profiles = '/profiles',
    privacyPolicy = '/privacy-policy',
}

export const goTo = (route: string, param: string | number) => {
    return route + '/' + param;
};

export const goToWithQuery = (route: string, param: Record<string, string | number> | null) => {
    let path = route + '?';
    if (param)
        for (const key in param) {
            if (path.substr(path.length - 1) !== '?')
                path += '&';
            path += key + '=' + encodeURIComponent(String(param[`${key}`]));
        }
    return path;
};

/** Public, indexable routes (used for sitemap generation). */
// /today and /calendar show live sky data, so they are listed in the sitemap but not prerendered.
export const publicRoutes = [Routes.default, Routes.natalChart, Routes.nameAnalysis, Routes.today, Routes.calendar, Routes.glossary, Routes.privacyPolicy];
