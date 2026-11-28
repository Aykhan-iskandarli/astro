// Typed view of /api/charts/composite-timeline. Every date comes from the engine (Swiss Ephemeris).
import {ICompositeEvent} from '../components/couple-year/couple-year';

export default class CompositeTimelineModel {
    public timeUnknown = false;
    public events: ICompositeEvent[] = [];

    constructor(item: any) {
        this._setMeta(item);
        this._setEvents(item);
    }

    private _setMeta({meta}: any) {
        this.timeUnknown = meta?.timeUnknown ?? false;
    }

    private _setEvents({events}: any) {
        this.events = events ?? [];
    }
}
