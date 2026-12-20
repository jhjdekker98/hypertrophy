import './pageProgress.scss';
import { Component } from "@slyce.dev/ridr";
import PageProgressTemplate from './pageProgress.html?raw';
import {LineGraph} from "../../shared/lineGraph/lineGraph.ts";

export class PageProgress extends Component {
    static template = <string>PageProgressTemplate;


    protected async onMount() {
        const data = {
            "LM": [81.98, 81.71, 81.53, 81.42, 81.4, 81.7 ],
            "LMG": [86.45, 86.28, 86.19, 86.19, 86.28, 86.7],
            "BF": [19.72, 19.79, 19.87, 19.98, 20.10, 20.30],
            "BFG": [15.26, 15.23, 15.21, 15.21, 15.23, 15.3],
        };
        const xLabels = ["Dec 12", "Dec 13", "Dec 14", "Dec 15", "Dec 16", "Dec 17"];

        const lineGraph = new LineGraph(
            this.element!.querySelector(`slot[name="lineGraph"]`)!,
            data.BF.map((v, i) => v - data.BFG[i]),
            'Delta BF goal',
            xLabels);
        await lineGraph.mount();
    }
}
