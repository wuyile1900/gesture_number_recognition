const UI = {
    elements: {
        numberDisplay: null,
        confidenceFill: null,
        confidenceText: null,
        status: null,
        historyList: null,
        startBtn: null,
        stopBtn: null,
        refreshBtn: null,
        clearBtn: null,
        cameraOverlay: null,
    },

    init() {
        this.elements.numberDisplay = document.getElementById("number_display");
        this.elements.confidenceFill = document.getElementById("confidence_fill");
        this.elements.confidenceText = document.getElementById("confidence_text");
        this.elements.status = document.getElementById("status");
        this.elements.historyList = document.getElementById("history_list");
        this.elements.startBtn = document.getElementById("start_btn");
        this.elements.stopBtn = document.getElementById("stop_btn");
        this.elements.refreshBtn = document.getElementById("refresh_btn");
        this.elements.clearBtn = document.getElementById("clear_btn");
        this.elements.cameraOverlay = document.getElementById("camera_overlay");
    },

    updateNumberDisplay(number, confidence) {
        const numStr = number !== null ? String(number) : "-";
        this.elements.numberDisplay.textContent = numStr;
        const pct = confidence !== null ? Math.round(confidence * 100) : 0;
        this.elements.confidenceFill.style.width = pct + "%";
        this.elements.confidenceText.textContent = pct + "%";
    },

    updateStatus(text) {
        this.elements.status.textContent = text;
    },

    setCameraButtons(startEnabled, stopEnabled) {
        this.elements.startBtn.disabled = !startEnabled;
        this.elements.stopBtn.disabled = !stopEnabled;
    },

    showCameraOverlay(show) {
        this.elements.cameraOverlay.classList.toggle("hidden", !show);
    },

    renderHistoryList(records) {
        const list = this.elements.historyList;
        list.innerHTML = "";

        if (!records || records.length === 0) {
            list.innerHTML = '<li class="history-empty">暂无识别记录</li>';
            return;
        }

        records.forEach((record) => {
            const li = document.createElement("li");
            li.className = "history-item";
            li.innerHTML = `
                <span class="hist-number">${record.number}</span>
                <span class="hist-time">${this.formatTime(record.created_at)}</span>
                <button class="hist-delete" data-id="${record.id}">删除</button>
            `;
            const delBtn = li.querySelector(".hist-delete");
            delBtn.addEventListener("click", () => {
                if (window.App && window.App.onDeleteHistory) {
                    window.App.onDeleteHistory(record.id);
                }
            });
            list.appendChild(li);
        });
    },

    formatTime(timestamp) {
        if (!timestamp) return "";
        const date = new Date(timestamp.replace(" ", "T"));
        return date.toLocaleString("zh-CN", {
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
        });
    },
};
