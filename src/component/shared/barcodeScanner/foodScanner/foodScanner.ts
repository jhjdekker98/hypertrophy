import {BarcodeScanner} from "../barcodeScanner.ts";
import {Food} from "../../../../dto/food.ts";
import {FoodRepository} from "../../../../db/foodRepo.ts";

export class FoodScanner {
    private _onFoodScanned: (food: Food) => void = () => {}; // init as no-op

    public onFoodScanned(callback: (food: Food) => void): void {
        this._onFoodScanned = callback;
    }

    public async startBarcodeScanner(parentElement: HTMLElement) {
        const barcodeScanner = new BarcodeScanner(parentElement,
            (value: string) => {
                this.onBarcodeScanned(value);
                barcodeScanner.unmount();
            },
            () => barcodeScanner.unmount()
        );
        await barcodeScanner.mount();
        barcodeScanner.start()
            .catch((e) => {
                alert(e);
                barcodeScanner.unmount();
            });
    }

    private async onBarcodeScanned(value: string) {
        // TODO: Do we want any error handling for no-data case?
        if (!value || !value.trim() || value === "null" || value === "undefined") return;
        const eanFood: Food = await FoodRepository.getByEan(value);
        this._onFoodScanned(eanFood);
    }
}