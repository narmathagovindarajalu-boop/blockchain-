/**
 * AI Fraud Detection Analyzer
 * Analyzes document metadata and returns fraud score and risk assessment
 */

class AIAnalyzer {
    constructor() {
        this.suspiciousKeywords = [
            'malware', 'virus', 'trojan', 'ransomware', 'backdoor',
            'phishing', 'exploit', 'vulnerability', 'crack', 'pirated',
            'unauthorized', 'illegal', 'stolen', 'fake', 'forged'
        ];

        this.highRiskFileTypes = [
            'application/x-executable',
            'application/x-msdos-program',
            'application/x-msdownload',
            'application/x-msi',
            'application/x-sh',
            'application/x-bash',
            'application/x-csh',
            'application/x-jsp',
            'application/x-perl',
            'application/x-python',
            'application/java-archive',
            'application/x-rar-compressed',
            'application/zip'
        ];

        this.mediumRiskFileTypes = [
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/vnd.ms-excel',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'application/vnd.ms-powerpoint',
            'application/vnd.openxmlformats-officedocument.presentationml.presentation'
        ];

        this.safeFileTypes = [
            'application/pdf',
            'text/plain',
            'image/jpeg',
            'image/png',
            'image/gif',
            'image/webp',
            'text/csv'
        ];

        this.isRunning = true;
    }

    /**
     * Analyze document metadata for fraud indicators
     * @param {Object} metadata - Document metadata
     * @returns {Object} - AI analysis result
     */
    analyze(metadata) {
        let fraudScore = 0;

        // File size analysis (0 to 0.3)
        if (metadata.size) {
            const sizeMB = metadata.size / (1024 * 1024);

            // Unusually large files are suspicious
            if (sizeMB > 100) {
                fraudScore += 0.25;
            } else if (sizeMB > 50) {
                fraudScore += 0.15;
            } else if (sizeMB > 20) {
                fraudScore += 0.08;
            }

            // Very small files can also be suspicious (hidden payloads)
            if (metadata.size < 100 && metadata.fileName && metadata.fileName.endsWith('.pdf')) {
                fraudScore += 0.05;
            }
        }

        // File type analysis (0 to 0.4)
        const fileTypeScore = this.analyzeFileType(metadata.fileType);
        fraudScore += fileTypeScore;

        // Filename analysis (0 to 0.3)
        if (metadata.fileName) {
            const filenameScore = this.analyzeFilename(metadata.fileName);
            fraudScore += filenameScore;
        }

        // Timestamp analysis (0 to 0.1)
        if (metadata.uploadedAt) {
            const timestampScore = this.analyzeTimestamp(metadata.uploadedAt);
            fraudScore += timestampScore;
        }

        // Ensure score is between 0 and 1
        fraudScore = Math.min(1, Math.max(0, fraudScore));

        // Determine risk level
        const riskLevel = this.getRiskLevel(fraudScore);

        // Determine status
        const status = fraudScore >= 0.7 ? 'FLAGGED' : 'SAFE';

        return {
            fraudScore: parseFloat(fraudScore.toFixed(2)),
            riskLevel: riskLevel,
            status: status,
            analysisTimestamp: Date.now(),
            details: {
                fileSizeRisk: this.getFileSizeRisk(metadata.size),
                fileTypeRisk: this.getFileTypeRisk(metadata.fileType),
                filenameRisk: this.getFilenameRisk(metadata.fileName)
            }
        };
    }

    /**
     * Analyze file type for fraud indicators
     */
    analyzeFileType(fileType) {
        if (!fileType) return 0.1; // Unknown type is slightly suspicious

        fileType = fileType.toLowerCase();

        if (this.highRiskFileTypes.includes(fileType)) {
            return 0.4; // High risk
        }

        if (this.mediumRiskFileTypes.includes(fileType)) {
            return 0.15; // Medium risk
        }

        if (this.safeFileTypes.includes(fileType)) {
            return 0; // Safe
        }

        // Default: slightly suspicious for unknown types
        return 0.05;
    }

    /**
     * Analyze filename for suspicious keywords and patterns
     */
    analyzeFilename(fileName) {
        if (!fileName) return 0;

        let score = 0;
        const lowerName = fileName.toLowerCase();

        // Check for suspicious keywords
        for (const keyword of this.suspiciousKeywords) {
            if (lowerName.includes(keyword)) {
                score += 0.15;
            }
        }

        // Check for unusual extensions
        const ext = fileName.split('.').pop().toLowerCase();
        if (ext.length > 5) {
            score += 0.05; // Unusual extension
        }

        // Check for double extensions (common in malware)
        if ((lowerName.match(/\./g) || []).length > 2) {
            score += 0.1;
        }

        // Check for special characters
        if (/[{}|\\^[\]~`]/.test(fileName)) {
            score += 0.08;
        }

        return Math.min(0.3, score);
    }

    /**
     * Analyze timestamp for anomalies
     */
    analyzeTimestamp(uploadedAt) {
        if (!uploadedAt) return 0;

        try {
            const uploadTime = new Date(uploadedAt).getTime();
            const now = Date.now();
            const diffHours = (now - uploadTime) / (1000 * 60 * 60);

            // Documents uploaded from far future or past are suspicious
            if (diffHours < 0 || diffHours > 365 * 24) {
                return 0.1;
            }

            return 0;
        } catch (error) {
            return 0.05; // Invalid timestamp is slightly suspicious
        }
    }

    /**
     * Get risk level based on fraud score
     */
    getRiskLevel(fraudScore) {
        if (fraudScore >= 0.7) {
            return 'HIGH';
        } else if (fraudScore >= 0.4) {
            return 'MEDIUM';
        } else {
            return 'LOW';
        }
    }

    /**
     * Get file size risk description
     */
    getFileSizeRisk(size) {
        if (!size) return 'UNKNOWN';
        const sizeMB = size / (1024 * 1024);

        if (sizeMB > 100) return 'VERY_LARGE';
        if (sizeMB > 50) return 'LARGE';
        if (sizeMB > 20) return 'MODERATE';
        if (size < 100) return 'VERY_SMALL';
        return 'NORMAL';
    }

    /**
     * Get file type risk description
     */
    getFileTypeRisk(fileType) {
        if (!fileType) return 'UNKNOWN';

        fileType = fileType.toLowerCase();

        if (this.highRiskFileTypes.includes(fileType)) {
            return 'HIGH_RISK_TYPE';
        }
        if (this.mediumRiskFileTypes.includes(fileType)) {
            return 'MEDIUM_RISK_TYPE';
        }
        if (this.safeFileTypes.includes(fileType)) {
            return 'SAFE_TYPE';
        }

        return 'UNKNOWN_TYPE';
    }

    /**
     * Get filename risk description
     */
    getFilenameRisk(fileName) {
        if (!fileName) return 'UNKNOWN';

        const lowerName = fileName.toLowerCase();

        // Check for suspicious keywords
        for (const keyword of this.suspiciousKeywords) {
            if (lowerName.includes(keyword)) {
                return 'SUSPICIOUS_KEYWORDS';
            }
        }

        // Check for double extensions
        if ((lowerName.match(/\./g) || []).length > 2) {
            return 'DOUBLE_EXTENSION';
        }

        // Check for special characters
        if (/[{}|\\^[\]~`]/.test(fileName)) {
            return 'SPECIAL_CHARACTERS';
        }

        return 'NORMAL';
    }

    /**
     * Get health status of AI analyzer
     */
    getHealth() {
        return {
            status: 'AI running',
            isRunning: this.isRunning,
            timestamp: Date.now(),
            version: '1.0.0'
        };
    }
}

// Export singleton instance
module.exports = new AIAnalyzer();
