import './foodListItem.scss';
import { Component } from "@slyce.dev/ridr";
import FoodListItemTemplate from './foodListItem.html?raw';
import {NumberUtil} from "../../../../util/numberUtil.ts";

export class FoodListItem extends Component {
    static template = <string>FoodListItemTemplate;

    private foodListItemTitle?: HTMLHeadingElement;
    private foodListItemSubtitle?: HTMLSpanElement;
    private foodListItemKcal?: HTMLHeadingElement;
    private foodListItemPortionSubtitle?: HTMLSpanElement;

    private _onClick: () => void = () => {};

    constructor(
        parent: HTMLElement,
        private readonly title: string,
        private readonly subtitle: string,
        private readonly kcal: number,
        private readonly portionSubtitle: string = ""
    ) {
        super(parent);
    }

    public onClick(callback: () => void): void {
        this._onClick = callback;
    }

    protected onMount() {
        this.foodListItemTitle = this.element!.querySelector("#foodListItemTitle")!;
        this.foodListItemSubtitle = this.element!.querySelector("#foodListItemSubtitle")!;
        this.foodListItemKcal = this.element!.querySelector("#foodListItemKcal")!;
        this.foodListItemPortionSubtitle = this.element!.querySelector("#foodListItemPortionSubtitle")!;

        this.foodListItemTitle.textContent = this.title;
        this.foodListItemSubtitle.textContent = this.subtitle;
        this.foodListItemKcal.textContent = NumberUtil.setPrecision(this.kcal) + "kcal";
        this.foodListItemPortionSubtitle.textContent = this.portionSubtitle;

        if (this._onClick) {
            this.element!.setAttribute("role", "button");
            this.element!.tabIndex = 0;
            this.element!.style.cursor = "pointer";

            this.element!.addEventListener("click", () => this._onClick?.());

            this.element!.addEventListener("keydown", event => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    this._onClick?.();
                }
            });
        }
    }
}
