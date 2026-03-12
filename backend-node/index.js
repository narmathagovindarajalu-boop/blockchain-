require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');

const blockchainService = require('./services/blockchain');
const aiAnalyzer = require('./services/aiAnalyzer');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

// Initialize services
blockchainService.init();

const ipfsService = require('./services/ipfs');

// Routes

// Generic Events Endpoint (for Timeline)
app.get('/events', async (req, res) => {
    try {
        const events = await blockchainService.getEvents();
        res.json(events);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/events', async (req, res) => {
    try {
        const { eventType, metadata } = req.body;

        // 1. Parse and validate metadata
        let payload = metadata;
        if (typeof metadata === 'string') {
            try {
                payload = JSON.parse(metadata);
            } catch (e) {
                // keep as string if not json
            }
        }

        // 2. Run AI analysis on metadata
        let aiAnalysis = null;
        try {
            aiAnalysis = aiAnalyzer.analyze(payload);
        } catch (aiError) {
            console.warn("AI analysis failed:", aiError.message);
            // Continue without AI analysis if it fails
        }

        // 3. Attach AI analysis to payload
        if (aiAnalysis) {
            if (typeof payload === 'object') {
                payload.aiAnalysis = aiAnalysis;
            }
        }

        // 4. Upload metadata (with AI analysis) to IPFS
        const ipfsHash = await ipfsService.uploadJSON({
            type: eventType,
            timestamp: Date.now(),
            data: payload
        });

        // 5. Record on Blockchain
        const txResult = await blockchainService.addEvent(eventType, ipfsHash);

        res.json({
            success: true,
            metadataHash: ipfsHash,
            transactionHash: txResult.txHash,
            aiAnalysis: aiAnalysis,
            message: "Event recorded successfully"
        });

    } catch (error) {
        console.error("Event creation failed:", error);
        res.status(500).json({ success: false, error: error.message });
    }
});


app.get('/events/verify/:hash', async (req, res) => {
    try {
        const hash = req.params.hash;
        const events = await blockchainService.getEvents();
        const event = events.find(e => e.ipfsHash === hash);

        if (!event) {
            return res.status(404).json({ exists: false, message: "Event hash not found on blockchain." });
        }

        // Fetch IPFS content
        let ipfsData = null;
        try {
            ipfsData = await ipfsService.getJSON(hash);
        } catch (e) {
            console.error("IPFS Fetch Error:", e);
        }

        res.json({
            exists: true,
            event: event,
            content: ipfsData,
            message: "Event Verified Successfully"
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// AI Health Check Endpoint
app.get('/model-health', async (req, res) => {
    try {
        const health = aiAnalyzer.getHealth();
        res.json(health);
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
});

app.get('/dashboard-metrics', async (req, res) => {
    // Return aggregated metrics from blockchain events
    try {
        const events = await blockchainService.getEvents();
        const total = events.length;

        // Calculate AI-based statistics
        let safeCount = 0;
        let mediumRiskCount = 0;
        let highRiskCount = 0;

        // Note: This would require fetching IPFS data for each event to get AI analysis
        // For performance, we'll estimate based on a sample or return empty for now
        // Production systems should cache this data

        res.json({
            totalEvents: total,
            systemHealth: "Good",
            aiAnalysis: {
                safeDocuments: safeCount,
                mediumRiskDocuments: mediumRiskCount,
                highRiskDocuments: highRiskCount
            }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`Backend running on port ${PORT}`);
});
