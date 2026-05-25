const GestureModule = {
    hands: null,
    canvasElement: null,
    canvasCtx: null,
    onRecognized: null,
    onTrackingUpdate: null,

    // Debounce state
    currentNumber: null,
    stableFrames: 0,
    DEBOUNCE_FRAMES: 25,
    lastPublishedNumber: null,
    noHandFrames: 0,
    NO_HAND_THRESHOLD: 15,

    init(canvasElement) {
        this.canvasElement = canvasElement;
        this.canvasCtx = canvasElement.getContext("2d");

        this.hands = new Hands({
            locateFile: (file) => {
                return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
            },
        });

        this.hands.setOptions({
            maxNumHands: 1,
            modelComplexity: 1,
            minDetectionConfidence: 0.7,
            minTrackingConfidence: 0.5,
        });

        this.hands.onResults((results) => this.onResults(results));
    },

    onResults(results) {
        const ctx = this.canvasCtx;
        const canvas = this.canvasElement;

        ctx.save();
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        let detectedNumber = null;
        let confidence = 0;

        if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
            const landmarks = results.multiHandLandmarks[0];

            drawConnectors(ctx, landmarks, HAND_CONNECTIONS, {
                color: "#3b82f6",
                lineWidth: 2,
            });

            drawLandmarks(ctx, landmarks, {
                color: "#ef4444",
                lineWidth: 1,
                radius: 3,
            });

            detectedNumber = this.recognizeNumber(landmarks);
            confidence = 0.9;
        }

        ctx.restore();

        this.handleDebouncing(detectedNumber);

        if (this.onTrackingUpdate) {
            this.onTrackingUpdate(detectedNumber, confidence);
        }
    },

    recognizeNumber(landmarks) {
        const extendedCount = this.countExtendedFingers(landmarks);
        if (extendedCount >= 0 && extendedCount <= 5) {
            return extendedCount;
        }
        return null;
    },

    countExtendedFingers(landmarks) {
        let count = 0;

        // Thumb: compare distance from wrist to tip vs wrist to mcp
        const wrist = landmarks[0];
        const thumbTip = landmarks[4];
        const thumbMcp = landmarks[2];
        const thumbTipDist = this.distance(thumbTip, wrist);
        const thumbMcpDist = this.distance(thumbMcp, wrist);
        if (thumbTipDist > thumbMcpDist * 1.3) {
            count++;
        }

        // Index finger: TIP(8) vs PIP(6)
        if (landmarks[8].y < landmarks[6].y) count++;

        // Middle finger: TIP(12) vs PIP(10)
        if (landmarks[12].y < landmarks[10].y) count++;

        // Ring finger: TIP(16) vs PIP(14)
        if (landmarks[16].y < landmarks[14].y) count++;

        // Pinky: TIP(20) vs PIP(18)
        if (landmarks[20].y < landmarks[18].y) count++;

        return count;
    },

    distance(a, b) {
        return Math.hypot(a.x - b.x, a.y - b.y);
    },

    handleDebouncing(number) {
        if (number === null) {
            this.noHandFrames++;
            if (this.noHandFrames >= this.NO_HAND_THRESHOLD) {
                this.lastPublishedNumber = null;
            }
            return;
        }

        this.noHandFrames = 0;

        if (number === this.currentNumber) {
            this.stableFrames++;
            if (
                this.stableFrames >= this.DEBOUNCE_FRAMES &&
                number !== this.lastPublishedNumber
            ) {
                this.lastPublishedNumber = number;
                if (this.onRecognized) {
                    this.onRecognized(number);
                }
            }
        } else {
            this.currentNumber = number;
            this.stableFrames = 1;
        }
    },

    async processFrame(videoElement) {
        await this.hands.send({ image: videoElement });
    },

    setCallbacks(onRecognized, onTrackingUpdate) {
        this.onRecognized = onRecognized;
        this.onTrackingUpdate = onTrackingUpdate;
    },

    reset() {
        this.currentNumber = null;
        this.stableFrames = 0;
        this.lastPublishedNumber = null;
        this.noHandFrames = 0;
    },
};
