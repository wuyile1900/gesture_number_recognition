const CameraModule = {
    videoElement: null,
    camera: null,
    running: false,

    init(videoElement) {
        this.videoElement = videoElement;
    },

    async start(onFrame) {
        if (this.running) return;
        if (!this.videoElement) {
            throw new Error("Video element not initialized");
        }

        this.camera = new Camera(this.videoElement, {
            onFrame: async () => {
                if (onFrame) await onFrame();
            },
            width: 640,
            height: 480,
        });

        await this.camera.start();
        this.running = true;
    },

    stop() {
        if (!this.running || !this.camera) return;
        this.camera.stop();
        this.running = false;
    },
};
