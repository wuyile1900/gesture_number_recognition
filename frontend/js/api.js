const API = {
    baseUrl: "http://localhost:5000",

    async saveRecognition(number, confidence) {
        const res = await fetch(`${this.baseUrl}/api/recognition`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ number, confidence }),
        });
        return res.json();
    },

    async getHistory() {
        const res = await fetch(`${this.baseUrl}/api/history`);
        return res.json();
    },

    async deleteRecord(id) {
        const res = await fetch(`${this.baseUrl}/api/history/${id}`, {
            method: "DELETE",
        });
        return res.json();
    },

    async clearHistory() {
        const res = await fetch(`${this.baseUrl}/api/history/clear`, {
            method: "POST",
        });
        return res.json();
    },
};
