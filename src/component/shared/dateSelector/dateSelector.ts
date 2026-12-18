import './dateSelector.scss';
import {Component} from "@slyce.dev/ridr";
import DateSelectorTemplate from './dateSelector.html?raw';

export class DateSelector extends Component {
    private static readonly MILLIS_PER_DAY = 86400000;

    static template = <string>DateSelectorTemplate;

    private today: string;
    private selected: string;
    private _onSetDate: (date: string) => void = () => {}; // init as no-op

    constructor(parent: HTMLElement,
                today: string,
                selected?: string) {
        super(parent);
        this.today = today;
        this.selected = selected ?? today;
    }

    public onSetDate(callback: (date: string) => void): void {
        this._onSetDate = callback;
    }

    public getDate(): string {
        return this.selected;
    }

    protected onMount() {
        this.styleButtons(true);

        const buttonWeekBack = this.element!.querySelector<HTMLButtonElement>("button#weekButtonBack")!;
        buttonWeekBack.onclick = () => {
            const selectedDate = new Date(this.selected);
            const refDate = new Date(selectedDate.getTime() - DateSelector.MILLIS_PER_DAY * 7);
            this.setDate(this.toDateString(refDate), true);
        }

        const buttonWeekForward = this.element!.querySelector<HTMLButtonElement>("button#weekButtonForward")!;
        buttonWeekForward.onclick = () => {
            const selectedDate = new Date(this.selected);
            const refDate = new Date(selectedDate.getTime() + DateSelector.MILLIS_PER_DAY * 7);
            this.setDate(this.toDateString(refDate), true);
        }
    }

    private styleButtons(addEventListener: boolean = false) {
        const refDate = new Date(this.selected);
        const buttons = Array.from(this.element!.querySelectorAll<HTMLButtonElement>("button.dateButton"));
        const refIndex = refDate.getDay();

        for (let i = 0; i < 7; i++) {
            const buttonDate = new Date(refDate.getTime() + DateSelector.MILLIS_PER_DAY * (i - refIndex));
            buttons[i].textContent = buttonDate.getDate().toString();

            const buttonDateString = this.toDateString(buttonDate);

            if (buttonDateString == this.selected) {
                buttons[i].classList.add("selected");
            } else {
                buttons[i].classList.remove("selected");
            }
            if (buttonDateString == this.today) {
                buttons[i].classList.add("today");
            } else {
                buttons[i].classList.remove("today");
            }

            if (addEventListener) {
                // Purposefully override previous onclick instead of adding a new 'click' event listener
                buttons[i].onclick = () => this.setDate(buttonDateString);
            }
        }
    }

    private setDate(date: string, updateListeners: boolean = false) {
        this.selected = date;
        this._onSetDate(date);
        this.styleButtons(updateListeners);
    }

    private toDateString(date: Date): string {
        return date.toISOString().split("T")[0];
    }
}
