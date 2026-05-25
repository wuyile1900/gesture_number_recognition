const App = {
    init() {
        UI.init();

        const videoElement = document.getElementById("input_video");
        const canvasElement = document.getElementById("output_canvas");

        canvasElement.width = 640;
        canvasElement.height = 480;

        CameraModule.init(videoElement);
        GestureModule.init(canvasElement);

        GestureModule.setCallbacks(
            (number) => this.onRecognized(number),
            (number, confidence) => this.onTrackingUpdate(number, confidence)
        );

        UI.elements.startBtn.addEventListener("click", () => this.startCamera());
        UI.elements.stopBtn.addEventListener("click", () => this.stopCamera());
        UI.elements.refreshBtn.addEventListener("click", () => this.loadHistory());
        UI.elements.clearBtn.addEventListener("click", () => this.clearHistory());

        this.loadHistory();
    },

    async startCamera() {
        try {
            UI.updateStatus("正在启动摄像头...");
            await CameraModule.start(async () => {
                await GestureModule.processFrame(CameraModule.videoElement);
            });
            UI.setCameraButtons(false, true);
            UI.showCameraOverlay(false);
            UI.updateStatus("摄像头已启动，请比手势");
        } catch (err) {
            UI.updateStatus("摄像头启动失败: " + err.message);
            console.error(err);
        }
    },

    stopCamera() {
        CameraModule.stop();
        GestureModule.reset();
        UI.setCameraButtons(true, false);
        UI.showCameraOverlay(true);
        UI.updateNumberDisplay(null, null);
        UI.updateStatus("摄像头已关闭");
    },

    onTrackingUpdate(number, confidence) {
        UI.updateNumberDisplay(number, confidence);
    },

    async onRecognized(number) {
        UI.updateStatus(`已确认识别: ${number}`);
        try {
            await API.saveRecognition(number, 0.9);
            await this.loadHistory();
        } catch (err) {
            console.error("Failed to save recognition:", err);
        }
    },

    async loadHistory() {
        try {
            const resp = await API.getHistory();
            if (resp.success) {
                UI.renderHistoryList(resp.data);
            }
        } catch (err) {
            console.error("Failed to load history:", err);
        }
    },

    async clearHistory() {
        if (!confirm("确定要清空所有识别历史吗？")) return;
        try {
            const resp = await API.clearHistory();
            if (resp.success) {
                UI.renderHistoryList([]);
            }
        } catch (err) {
            console.error("Failed to clear history:", err);
        }
    },

    async onDeleteHistory(id) {
        try {
            const resp = await API.deleteRecord(id);
            if (resp.success) {
                await this.loadHistory();
            }
        } catch (err) {
            console.error("Failed to delete record:", err);
        }
    },
};

document.addEventListener("DOMContentLoaded", () => {
    window.App = App;
    App.init();
});
