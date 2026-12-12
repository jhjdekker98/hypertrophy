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
    }

    private styleButtons(addEventListener: boolean = false) {
        const todayDate = new Date(this.today);
        const buttons = Array.from(this.element!.querySelectorAll<HTMLButtonElement>("button"));
        const todayIndex = todayDate.getDay();

        for (let i = 0; i < 7; i++) {
            const buttonDate = new Date(todayDate.getTime() + DateSelector.MILLIS_PER_DAY * (i - todayIndex));
            buttons[i].textContent = buttonDate.getDate().toString();

            const buttonDateString = buttonDate.toISOString().split("T")[0];

            if (buttonDateString == this.selected) {
                buttons[i].classList.add("selected");
            } else {
                buttons[i].classList.remove("selected");
            }
            if (buttonDateString == this.today) {
                buttons[i].classList.add("today");
            }

            if (addEventListener) {
                buttons[i].addEventListener("click", () => this.setDate(buttonDateString));
            }
        }
    }

    private setDate(date: string) {
        this.selected = date;
        this._onSetDate(date);
        this.styleButtons();
    }
}
