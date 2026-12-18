import './foodListHeader.scss';
import { Component } from "@slyce.dev/ridr";
import FoodListTemplate from './foodListHeader.html?raw';
import type {FoodListEntry} from "../foodList.ts";
import {NutritionInfo} from "../../../../dto/nutritionInfo.ts";
import {NumberUtil} from "../../../../util/numberUtil.ts";

export class FoodListHeader extends Component {
    static template = <string>FoodListTemplate;

    private titleText?: HTMLHeadingElement;
    private subtitleText?: HTMLHeadingElement;
    private kcalText?: HTMLHeadingElement;
    private macrosText?: HTMLSpanElement;

    constructor(
        parent: HTMLElement,
        private entries: FoodListEntry[] = [],
        private heading: string = "Food Log",
        private subtitle: string = "Today"
    ) {
        super(parent);
    }

    public setHeading(heading: string) {
        this.heading = heading;
        this.update();
    }

    public setSubtitle(subtitle: string) {
        this.subtitle = subtitle;
        this.update();
    }

    public setEntries(entries: FoodListEntry[]) {
        this.entries = entries;

        this.update();
    }

    public getEntries(): FoodListEntry[] {
        return this.entries.slice(); // clone instead of passing entire array by reference
    }

    public update() {
        this.titleText!.textContent = this.heading;
        this.subtitleText!.textContent = this.subtitle;

        const totals: NutritionInfo = NutritionInfo.empty();

        this.entries.forEach(entry => {
            totals.add(this.getEntryNutrition(entry));
        });

        const roundKcal = NumberUtil.setPrecision(totals.calories, 0);
        const roundCarbs = NumberUtil.setPrecision(totals.carbohydrates, 0);
        const roundFat = NumberUtil.setPrecision(totals.fat, 0);
        const roundProtein = NumberUtil.setPrecision(totals.protein, 0);

        this.kcalText!.textContent = `${roundKcal}kcal`;
        this.macrosText!.textContent = `C ${roundCarbs}g F ${roundFat}g P ${roundProtein}g`;
    }

    protected onMount() {
        this.titleText = this.element!.querySelector("#foodListTitle")!;
        this.subtitleText = this.element!.querySelector("#foodListSubtitle")!;
        this.kcalText = this.element!.querySelector("#foodListKcal")!;
        this.macrosText = this.element!.querySelector("#foodListMacros")!;

        this.titleText.textContent = this.heading;
        this.subtitleText.textContent = this.subtitle;

        this.update();
    }

    private getEntryNutrition(entry: FoodListEntry): NutritionInfo {
        const nutrition = entry.entry.asNutritionInfo();

        nutrition.multiply(entry.servingOption.default_servings_per_option);

        return nutrition.multiply(entry.quantity);
    }
}
