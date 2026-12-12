import './barcodeScanner.scss';
import { Component } from '@slyce.dev/ridr';
import BarcodeScannerTemplate from './barcodeScanner.html?raw';
import { BarcodeDetector } from "barcode-detector/ponyfill";

type BarcodeFormat =
    | 'aztec'
    | 'code_128'
    | 'code_39'
    | 'code_93'
    | 'codabar'
    | 'data_matrix'
    | 'ean_13'
    | 'ean_8'
    | 'itf'
    | 'pdf417'
    | 'qr_code'
    | 'upc_a'
    | 'upc_e'
    | 'unknown';

interface DetectedBarcode {
    rawValue: string;
    format: BarcodeFormat;
}

interface BarcodeDetectorInstance {
    detect(source: HTMLVideoElement): Promise<DetectedBarcode[]>;
}

export class BarcodeScanner extends Component {
    static template = <string>BarcodeScannerTemplate;

    private stream?: MediaStream;
    private animationFrame?: number;
    private running = false;
    private cameras: MediaDeviceInfo[] = [];
    private currentCameraIndex = 0;
    private switchingCamera = false;
    private cameraGeneration = 0;

    private cameraButton!: HTMLButtonElement;
    private video!: HTMLVideoElement;

    private readonly detector = new BarcodeDetector({
        formats: ['ean_13', 'ean_8', 'ean_upc', 'upc_a', 'upc_e']
    });

    constructor(parent: HTMLElement,
                private readonly onScan: (value: string, format: BarcodeFormat) => void,
                private readonly onCancel: () => void) {
        super(parent);
    }

    protected onMount() {
        this.video = this.element!.querySelector('video')!;
        const cancelButton = this.element!.querySelector('.cancelButton')!;
        cancelButton.addEventListener('click', () => this.cancel());

        this.cameraButton = this.element!.querySelector('.cameraButton')!;
        this.cameraButton.addEventListener('click', () => {
            void this.switchCamera();
        });
    }

    async start(): Promise<void> {
        if (!this.detector) {
            throw new Error('Barcode Detection API is not supported.');
        }

        if (!navigator.mediaDevices?.getUserMedia) {
            throw new Error('Camera access is not available.');
        }

        if (this.running) return;

        this.stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'environment' },
            audio: false
        });

        this.video.srcObject = this.stream;
        await this.video.play();

        const devices = await navigator.mediaDevices.enumerateDevices();

        this.cameras = devices.filter(device =>
            device.kind === 'videoinput' &&
            /facing back|back|rear|environment/i.test(device.label)
        );

        const activeDeviceId = this.stream.getVideoTracks()[0]
            .getSettings().deviceId;

        this.currentCameraIndex = Math.max(
            0,
            this.cameras.findIndex(camera => camera.deviceId === activeDeviceId)
        );

        this.cameraButton.hidden = this.cameras.length < 2;

        this.running = true;
        document.addEventListener('keydown', this.handleKeyDown);

        this.scanFrame();
    }

    cancel(): void {
        if (!this.running) return;

        this.stop();
        this.onCancel();
    }

    private stop(): void {
        this.running = false;

        if (this.animationFrame !== undefined) {
            cancelAnimationFrame(this.animationFrame);
            this.animationFrame = undefined;
        }

        document.removeEventListener('keydown', this.handleKeyDown);

        this.stream?.getTracks().forEach(track => track.stop());
        this.stream = undefined;

        this.video.srcObject = null;
    }

    private handleKeyDown = (event: KeyboardEvent): void => {
        if (event.key === 'Escape') {
            this.cancel();
        }
    };

    private scanFrame = async (): Promise<void> => {
        if (!this.running || this.switchingCamera) return;

        const generation = this.cameraGeneration;

        try {
            const barcodes = await this.detector.detect(this.video);

            // Ignore results from the previous camera.
            if (!this.running || generation !== this.cameraGeneration) return;

            if (barcodes.length > 0) {
                const barcode = barcodes[0];

                this.stop();
                // @ts-ignore
                this.onScan(barcode.rawValue, barcode.format);
                return;
            }
        } catch (error) {
            if (generation !== this.cameraGeneration) return;

            console.error('Barcode detection failed:', error);
            this.stop();
            return;
        }

        if (this.running && generation === this.cameraGeneration) {
            this.animationFrame = requestAnimationFrame(this.scanFrame);
        }
    };

    private async switchCamera(): Promise<void> {
        if (!this.running || this.switchingCamera || this.cameras.length < 2) {
            return;
        }

        this.switchingCamera = true;
        this.cameraGeneration++;

        if (this.animationFrame !== undefined) {
            cancelAnimationFrame(this.animationFrame);
            this.animationFrame = undefined;
        }

        const previousDeviceId = this.stream
            ?.getVideoTracks()[0]
            .getSettings().deviceId;

        this.currentCameraIndex =
            (this.currentCameraIndex + 1) % this.cameras.length;

        const camera = this.cameras[this.currentCameraIndex];

        // Release the current camera before requesting the next one.
        this.stream?.getTracks().forEach(track => track.stop());
        this.stream = undefined;
        this.video.srcObject = null;

        try {
            this.stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    deviceId: { exact: camera.deviceId }
                },
                audio: false
            });

            this.video.srcObject = this.stream;
            await this.video.play();
        } catch (error) {
            console.error('Could not switch camera:', error);

            // Try to restore the previous camera if switching failed.
            const previousIndex = this.cameras.findIndex(
                device => device.deviceId === previousDeviceId
            );

            if (previousIndex !== -1) {
                this.currentCameraIndex = previousIndex;

                try {
                    this.stream = await navigator.mediaDevices.getUserMedia({
                        video: {
                            deviceId: { exact: previousDeviceId! }
                        },
                        audio: false
                    });

                    this.video.srcObject = this.stream;
                    await this.video.play();
                } catch (restoreError) {
                    console.error('Could not restore previous camera:', restoreError);
                    this.stop();
                    return;
                }
            } else {
                this.stop();
                return;
            }
        }

        this.switchingCamera = false;
        this.scanFrame();
    }
}
