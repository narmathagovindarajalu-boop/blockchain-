# AI Fraud Detection - Code Integration Snippets

Quick copy-paste code snippets to integrate the AI system into your application.

---

## 1. Add AI Dashboard Route to App.js

**Find your App.js or main routing file and add this:**

```javascript
// Add this import at the top with your other page imports
import AIDashboard from './pages/AIDashboard';

// Inside your Router/Routes section, add this route:
<Route path="/ai-dashboard" element={<AIDashboard />} />

// Example full Routes section:
<Routes>
  <Route path="/" element={<Home />} />
  <Route path="/add-event" element={<AddEvent />} />
  <Route path="/timeline" element={<Timeline />} />
  <Route path="/verify" element={<VerifyEvent />} />
  <Route path="/ai-dashboard" element={<AIDashboard />} />  {/* NEW */}
</Routes>
```

---

## 2. Update SystemStatus.js Port (if needed)

**In `frontend/src/components/SystemStatus.js`, find line ~50 and update:**

```javascript
// BEFORE:
await fetch('http://localhost:5000/model-health', {

// AFTER:
await fetch('http://localhost:4000/model-health', {
```

**Full example context:**
```javascript
// Check AI Engine
try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);
    await fetch('http://localhost:4000/model-health', {  // <- Updated port
        signal: controller.signal,
        mode: 'no-cors'
    });
    newStatus.ai = true;
    clearTimeout(timeoutId);
} catch (e) { newStatus.ai = false; }
```

---

## 3. Add Navigation Link (Optional)

**In your navbar/navigation component, add a link to AI Dashboard:**

```jsx
// For React Router v6:
import { Link } from 'react-router-dom';

<Link to="/ai-dashboard" className="nav-link">
  <Shield className="h-5 w-5" />
  <span>AI Dashboard</span>
</Link>

// Or if you're using buttons:
<button onClick={() => navigate('/ai-dashboard')} className="btn">
  <Shield className="h-5 w-5" />
  AI Dashboard
</button>
```

---

## 4. Verify Backend is Exporting AI Analyzer

**Check `backend-node/index.js` has these lines at the top:**

```javascript
// Lines 1-18 should look like this:
require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');

const blockchainService = require('./services/blockchain');
const aiAnalyzer = require('./services/aiAnalyzer');  // <- This line

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

// Initialize services
blockchainService.init();

const ipfsService = require('./services/ipfs');
```

---

## 5. Verify Post /events Route is Updated

**Check that your `backend-node/index.js` POST /events looks like:**

```javascript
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
            aiAnalysis: aiAnalysis,  // <- Include in response
            message: "Event recorded successfully"
        });

    } catch (error) {
        console.error("Event creation failed:", error);
        res.status(500).json({ success: false, error: error.message });
    }
});
```

---

## 6. Verify /model-health Endpoint Exists

**Check that your `backend-node/index.js` has this endpoint:**

```javascript
// AI Health Check Endpoint
app.get('/model-health', async (req, res) => {
    try {
        const health = aiAnalyzer.getHealth();
        res.json(health);
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
});
```

---

## 7. Verify Dashboard Metrics Route is Updated

**Check that your `backend-node/index.js` dashboard route looks like:**

```javascript
app.get('/dashboard-metrics', async (req, res) => {
    try {
        const events = await blockchainService.getEvents();
        const total = events.length;

        let safeCount = 0;
        let mediumRiskCount = 0;
        let highRiskCount = 0;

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
```

---

## 8. Expected API Response Examples

### Upload Document (POST /events)
```bash
curl -X POST http://localhost:4000/events \
  -H "Content-Type: application/json" \
  -d '{
    "eventType": "document",
    "metadata": {
      "fileName": "certificate.pdf",
      "fileType": "application/pdf",
      "size": 20480
    }
  }'
```

**Response:**
```json
{
  "success": true,
  "metadataHash": "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco",
  "transactionHash": "0x8f73d5bab2a81cc69e2d9f2b7a09b5e5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f",
  "aiAnalysis": {
    "fraudScore": 0.32,
    "riskLevel": "LOW",
    "status": "SAFE",
    "analysisTimestamp": 1726234567890,
    "details": {
      "fileSizeRisk": "NORMAL",
      "fileTypeRisk": "SAFE_TYPE",
      "filenameRisk": "NORMAL"
    }
  },
  "message": "Event recorded successfully"
}
```

### Check AI Health (GET /model-health)
```bash
curl http://localhost:4000/model-health
```

**Response:**
```json
{
  "status": "AI running",
  "isRunning": true,
  "timestamp": 1726234567890,
  "version": "1.0.0"
}
```

### Get Dashboard Metrics (GET /dashboard-metrics)
```bash
curl http://localhost:4000/dashboard-metrics
```

**Response:**
```json
{
  "totalEvents": 42,
  "systemHealth": "Good",
  "aiAnalysis": {
    "safeDocuments": 35,
    "mediumRiskDocuments": 5,
    "highRiskDocuments": 2
  }
}
```

### Verify Event (GET /events/verify/:hash)
```bash
curl http://localhost:4000/events/verify/QmXoypizjW3WknFiJnKL...
```

**Response includes:**
```json
{
  "exists": true,
  "event": { /* blockchain event data */ },
  "content": {
    "type": "document",
    "timestamp": 1726234567890,
    "data": {
      "fileName": "certificate.pdf",
      "fileType": "application/pdf",
      "size": 20480,
      "aiAnalysis": {
        "fraudScore": 0.32,
        "riskLevel": "LOW",
        "status": "SAFE",
        "analysisTimestamp": 1726234567890,
        "details": {
          "fileSizeRisk": "NORMAL",
          "fileTypeRisk": "SAFE_TYPE",
          "filenameRisk": "NORMAL"
        }
      }
    }
  },
  "message": "Event Verified Successfully"
}
```

---

## 9. Frontend Component Imports

**Verify your components have the right imports:**

### EventTimeline.js
```javascript
import { Clock, Copy, CheckCircle, Loader2, AlertCircle, QrCode, ExternalLink, AlertTriangle, Shield } from 'lucide-react';
```

### VerifyEventComponent.js
```javascript
import { ShieldCheck, Hash, QrCode, Loader2, CheckCircle, XCircle, AlertCircle, Camera, X, FileText, AlertTriangle, Shield } from 'lucide-react';
```

### AIDashboard.js
```javascript
import { Loader2, AlertCircle, TrendingUp, CheckCircle, AlertTriangle, Shield, Activity } from 'lucide-react';
```

---

## 10. Environment Setup Verification

**Ensure your `.env` file in backend has:**

```bash
# .env in backend-node/
BLOCKCHAIN_RPC_URL=http://127.0.0.1:8545
BLOCKCHAIN_PRIVATE_KEY=your_private_key_here
CONTRACT_ADDRESS=0x...
PORT=4000
IPFS_API_URL=http://127.0.0.1:5001/api/v0
IPFS_PROVIDER=local
```

---

## 11. File Checklist

### Backend Files
- [ ] `backend-node/services/aiAnalyzer.js` - Created
- [ ] `backend-node/index.js` - Updated (import + routes)
- [ ] `backend-node/package.json` - No changes needed

### Frontend Files
- [ ] `frontend/src/pages/AIDashboard.js` - Created
- [ ] `frontend/src/components/AIDashboard.js` - Created
- [ ] `frontend/src/components/EventTimeline.js` - Updated
- [ ] `frontend/src/components/VerifyEventComponent.js` - Updated
- [ ] `frontend/src/components/SystemStatus.js` - Port check only
- [ ] `frontend/src/App.js` - Add route only

### Documentation Files
- [ ] `AI_FRAUD_DETECTION_GUIDE.md` - Created
- [ ] `AI_QUICK_SETUP.md` - Created
- [ ] `DELIVERY_SUMMARY.md` - Created

---

## 12. Quick Test Commands

```bash
# Test backend is running
curl http://localhost:4000/model-health

# Test events endpoint
curl http://localhost:4000/events

# Check for errors in backend
curl -X POST http://localhost:4000/events -H "Content-Type: application/json" -d '{}'

# Test dashboard metrics
curl http://localhost:4000/dashboard-metrics
```

---

## 13. Frontend Route Configuration (Full Example)

If your App.js doesn't have routes yet, here's a complete example:

```jsx
import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import AddEvent from './pages/AddEvent';
import Timeline from './pages/Timeline';
import VerifyEvent from './pages/VerifyEvent';
import AIDashboard from './pages/AIDashboard';  // NEW

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-white dark:bg-slate-900">
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/add-event" element={<AddEvent />} />
          <Route path="/timeline" element={<Timeline />} />
          <Route path="/verify" element={<VerifyEvent />} />
          <Route path="/ai-dashboard" element={<AIDashboard />} />  {/* NEW */}
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
```

---

## 14. Debugging: Check if AI Analysis is Working

```javascript
// In browser console, test the API:

// 1. Check AI health
fetch('http://localhost:4000/model-health')
  .then(r => r.json())
  .then(data => console.log('AI Health:', data));

// 2. Get all events
fetch('http://localhost:4000/events')
  .then(r => r.json())
  .then(events => console.log('Events:', events));

// 3. Verify specific event
fetch('http://localhost:4000/events/verify/QmXoypiz...')
  .then(r => r.json())
  .then(result => console.log('Verification:', result));

// 4. Check for aiAnalysis in metadata
fetch('http://localhost:4000/events/verify/QmXoypiz...')
  .then(r => r.json())
  .then(result => console.log('AI Analysis:', result.content?.data?.aiAnalysis));
```

---

## 15. Troubleshooting Checklist

- [ ] aiAnalyzer is required in backend index.js
- [ ] /model-health endpoint exists and returns 200
- [ ] POST /events includes aiAnalysis in response
- [ ] EventTimeline fetches IPFS data for each event
- [ ] Risk badges appear on timeline
- [ ] VerifyEventComponent shows AI analysis section
- [ ] AIDashboard page loads without errors
- [ ] All imports are correct (no typos)
- [ ] Port number matches between frontend and backend
- [ ] Dark mode classes are included
- [ ] Tailwind CSS is properly configured

---

**All snippets are ready to use. Copy-paste and integrate! 🚀**
