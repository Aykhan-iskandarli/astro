import {IBirthInput} from 'store/store';

export interface ICoupleYear {
    first: IBirthInput;
    second: IBirthInput;
}

export interface ICompositeEvent {
    transit: string;
    composite: string;
    aspect: string;
    at: string;
    retrograde: boolean;
}
