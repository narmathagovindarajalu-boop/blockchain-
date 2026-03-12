# EventChain – Blockchain-Based Decentralized System for Secure Document Storage and QR Code–Enabled Verification Using IPFS

## Overview
**EventChain** is a unified, intelligent platform designed to provide secure document storage with blockchain transparency and IPFS decentralized storage. By integrating **Blockchain technology**, **IPFS storage**, and **QR code verification**, EventChain creates a tamper-proof, verifiable, and efficient system for document management.

This platform provides an **EventChain Ledger** for immutable record-keeping of documents and events.

## Key Features

### 1. Unified Event Ledger
All documents and events are stored as verifiable entries on a public ledger.
- **Blockchain**: Uses Ethereum/Solidity (`EventChain.sol`) to store immutable metadata and proof of existence.
- **IPFS**: Uses InterPlanetary File System to store detailed document data in a decentralized manner.

### 2. QR Code Verification
Each stored document generates a QR code for easy verification.
- **Instant Verification**: Scan QR code to verify document authenticity and integrity.
- **Blockchain Proof**: QR code contains transaction hash and IPFS hash for verification.

### 3. Authority Dashboard
A real-time view of the document storage ecosystem for authorities.
- **Live Feed**: Streams verified documents directly from the Blockchain/Backend.
- **System Health**: Monitors connectivity to IPFS and Blockchain nodes.
- **Document Tracking**: View all stored documents and their verification status.

### 3. Public Verification
Empowers users to verify any document independently.
- **QR Codes**: Every document generates a unique QR code containing its IPFS hash.
- **Cryptographic Proof**: Users can verify that the data on IPFS matches the hash stored immutably on the Blockchain.

## System Architecture

The system follows a modern pipeline:
1.  **Input**: User uploads document via the Web Portal.
2.  **Storage**: Document metadata is uploaded to **IPFS** (Node.js Service).
3.  **Consensus**: IPFS Hash is recorded on the **Ethereum Blockchain** via `EventChain` smart contract.
4.  **Visualization**: Frontend dashboard updates with verification QR codes.

## Technology Stack

-   **Frontend**: React, Tailwind CSS, ethers.js
-   **Backend**: Node.js, Express
-   **Blockchain**: Solidity, Hardhat, Ethereum (Local/Testnet)
-   **Storage**: IPFS (Local/Public Gateway)

## Getting Started

### Prerequisites
-   Node.js (v16+)
-   Python (v3.8+)
-   Docker (Optional, for full stack)
-   MetaMask Wallet (Browser Extension)

### 1. Start the Backend & AI Service
```bash
# Start AI Service
cd ai-service
pip install -r requirements.txt
python main.py
# Runs on :8000

# Start Node Backend
cd ../backend-node
npm install
node index.js
# Runs on :4000
```

### 2. Deploy Smart Contracts
```bash
cd backend-node
npx hardhat compile
npx hardhat run scripts/deploy.js --network localhost
# Note the Contract Address
```
*Ensure you update the `.env` file in `backend-node` with the Contract Address.*

### 3. Start Frontend
```bash
cd frontend
npm install
npm start
# Runs on :3000
```

## Usage Flow

1.  **Navigate to Home**: See the unified platform overview.
2.  **Upload Document**: Go to "Add Event" and upload a document with metadata.
3.  **Record Event**: The system will store the document on IPFS and record the event on blockchain.
4.  **Verify**: Click the link in the success message or go to "Timeline" -> "Verify" to see the IPFS data and Blockchain proof.
5.  **Monitor**: Visit "Authority Dashboard" to see live stats and document tracking.

## License
MIT
