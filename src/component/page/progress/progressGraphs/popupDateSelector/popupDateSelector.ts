import './popupDateSelector.scss';
import { Component } from "@slyce.dev/ridr";
import PopupDateSelectorTemplate from './popupDateSelector.html?raw';

export class PopupDateSelector extends Component {
    static template = <string>PopupDateSelectorTemplate;

    private _onSubmit?: (start: Date, end: Date) => void;

    constructor(parent: HTMLElement,
                private readonly x: number,
                private readonly y: number) {
        super(parent);
    }

    public onSubmit(callback: (start: Date, end: Date) => void): void {
        this._onSubmit = callback;
    }

    protected onMount() {
        this.element!.style.top = Math.ceil(this.y) + "px";
        this.element!.style.left = Math.ceil(this.x) + "px";
        const spilloverX = this.element!.getBoundingClientRect().right - (window.innerWidth || document.documentElement.clientWidth);
        if (spilloverX > 0) {
            this.element!.style.left = Math.ceil(this.x - spilloverX) + "px";
        }

        const startInput = this.element!.querySelector<HTMLInputElement>(`input[name="start"]`)!;
        const endInput = this.element!.querySelector<HTMLInputElement>(`input[name="end"]`)!;

        const submitButton = this.element!.querySelector<HTMLButtonElement>(`button#submitDateSelector`)!;
        const cancelButton = this.element!.querySelector<HTMLButtonElement>(`button#cancelDateSelector`)!;

        submitButton.addEventListener("click", () => {
            if (startInput.value === "") {
                startInput.classList.add("error");
            } else {
                startInput.classList.remove("error");
            }
            if (endInput.value === "") {
                endInput.classList.add("error");
            } else {
                endInput.classList.remove("error");
            }

            if (this.element!.querySelector(".error") !== null) {
                return;
            }

            const dateStart = new Date(startInput.value);
            const dateEnd = new Date(endInput.value);

            if (this._onSubmit) {
                if (dateStart.getTime() > dateEnd.getTime()) {
                    this._onSubmit(dateEnd, dateStart);
                } else {
                    this._onSubmit(dateStart, dateEnd);
                }
            }
            this.unmount();
        });
        cancelButton.addEventListener("click", () => {
            this.unmount();
        });
    }
}
