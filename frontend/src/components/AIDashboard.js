import React, { useState, useEffect } from 'react';
import { Loader2, AlertCircle, TrendingUp, CheckCircle, AlertTriangle, Shield, Activity } from 'lucide-react';
import { eventService } from '../services/api';
import { useTranslation } from 'react-i18next';
import axios from 'axios';

const API_BASE_URL = 'http://localhost:4000';

const AIDashboard = () => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [events, setEvents] = useState([]);
  const [aiStats, setAiStats] = useState({
    total: 0,
    safe: 0,
    medium: 0,
    high: 0,
    avgFraudScore: 0
  });
  const [expandedEvent, setExpandedEvent] = useState(null);

  useEffect(() => {
    fetchAndAnalyzeEvents();
  }, []);

  const fetchAndAnalyzeEvents = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch all events
      const allEvents = await eventService.getAllEvents();

      // For each event, fetch IPFS data to get AI analysis
      const eventsWithAnalysis = await Promise.all(
        allEvents.map(async (event) => {
          try {
            const verification = await eventService.verifyHash(event.ipfsHash);
            const ipfsData = verification.content;

            // Extract AI analysis from IPFS data
            const aiAnalysis = ipfsData?.data?.aiAnalysis;
            const fileName = ipfsData?.data?.fileName || 'Unknown';
            const fileType = ipfsData?.data?.fileType || 'Unknown';

            return {
              ...event,
              fileName,
              fileType,
              aiAnalysis: aiAnalysis || null,
              ipfsData
            };
          } catch (err) {
            console.warn(`Failed to fetch IPFS data for ${event.ipfsHash}:`, err);
            return {
              ...event,
              fileName: 'Unknown',
              fileType: 'Unknown',
              aiAnalysis: null,
              ipfsData: null
            };
          }
        })
      );

      // Calculate statistics
      let safe = 0, medium = 0, high = 0;
      let totalFraudScore = 0;
      let scoredCount = 0;

      eventsWithAnalysis.forEach(event => {
        if (event.aiAnalysis) {
          if (event.aiAnalysis.riskLevel === 'LOW') safe++;
          else if (event.aiAnalysis.riskLevel === 'MEDIUM') medium++;
          else if (event.aiAnalysis.riskLevel === 'HIGH') high++;

          totalFraudScore += event.aiAnalysis.fraudScore;
          scoredCount++;
        }
      });

      setAiStats({
        total: eventsWithAnalysis.length,
        safe,
        medium,
        high,
        avgFraudScore: scoredCount > 0 ? (totalFraudScore / scoredCount).toFixed(2) : 0
      });

      // Sort by most recent
      eventsWithAnalysis.sort((a, b) => {
        const timeA = a.timestamp?.toString() || '0';
        const timeB = b.timestamp?.toString() || '0';
        return timeB.localeCompare(timeA);
      });

      setEvents(eventsWithAnalysis);
    } catch (err) {
      console.error('Error fetching events:', err);
      setError(err.response?.data?.message || err.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const getRiskColor = (riskLevel) => {
    switch (riskLevel) {
      case 'LOW':
        return 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200';
      case 'MEDIUM':
        return 'bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200';
      case 'HIGH':
        return 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200';
      default:
        return 'bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-200';
    }
  };

  const getRiskIcon = (riskLevel) => {
    switch (riskLevel) {
      case 'LOW':
        return <CheckCircle className="h-4 w-4" />;
      case 'MEDIUM':
        return <AlertTriangle className="h-4 w-4" />;
      case 'HIGH':
        return <Shield className="h-4 w-4" />;
      default:
        return <Activity className="h-4 w-4" />;
    }
  };

  const StatCard = ({ icon: Icon, label, value, color }) => (
    <div className={`card ${color} bg-opacity-10`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{label}</p>
          <p className="text-3xl font-bold mt-2">{value}</p>
        </div>
        <Icon className={`h-12 w-12 opacity-20`} />
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[600px]">
        <div className="text-center">
          <Loader2 className="h-12 w-12 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading AI analysis dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent mb-2">
          AI Fraud Detection Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-300">
          Real-time analysis of documents stored on blockchain
        </p>
      </div>

      {error && (
        <div className="card bg-red-50 dark:bg-red-900 border border-red-200 dark:border-red-700 mb-6">
          <div className="flex items-center space-x-3">
            <AlertCircle className="h-6 w-6 text-red-600 dark:text-red-400" />
            <p className="text-red-800 dark:text-red-200">{error}</p>
          </div>
        </div>
      )}

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        <StatCard
          icon={TrendingUp}
          label="Total Documents"
          value={aiStats.total}
          color="text-blue-600"
        />
        <StatCard
          icon={CheckCircle}
          label="Safe Documents"
          value={aiStats.safe}
          color="text-green-600"
        />
        <StatCard
          icon={AlertTriangle}
          label="Medium Risk"
          value={aiStats.medium}
          color="text-yellow-600"
        />
        <StatCard
          icon={Shield}
          label="High Risk"
          value={aiStats.high}
          color="text-red-600"
        />
        <StatCard
          icon={Activity}
          label="Avg Fraud Score"
          value={`${aiStats.avgFraudScore}`}
          color="text-purple-600"
        />
      </div>

      {/* Documents Table */}
      <div className="card">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Documents</h2>
          <p className="text-gray-600 dark:text-gray-400">All uploaded documents with AI analysis</p>
        </div>

        {events.length === 0 ? (
          <div className="text-center py-12">
            <Activity className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400">No documents have been uploaded yet</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left py-3 px-4 font-semibold text-gray-700 dark:text-gray-300">File Name</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700 dark:text-gray-300">Fraud Score</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700 dark:text-gray-300">Risk Level</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700 dark:text-gray-300">Status</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700 dark:text-gray-300">IPFS Hash</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700 dark:text-gray-300">TX Hash</th>
                </tr>
              </thead>
              <tbody>
                {events.map((event, idx) => (
                  <React.Fragment key={idx}>
                    <tr
                      className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition-colors"
                      onClick={() => setExpandedEvent(expandedEvent === idx ? null : idx)}
                    >
                      <td className="py-3 px-4">
                        <p className="font-medium text-gray-900 dark:text-white truncate">
                          {event.fileName || 'Unknown'}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{event.fileType || 'Unknown'}</p>
                      </td>
                      <td className="py-3 px-4">
                        {event.aiAnalysis ? (
                          <div className="flex items-center space-x-2">
                            <div className="w-16 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                              <div
                                className={`h-full ${
                                  event.aiAnalysis.fraudScore < 0.4
                                    ? 'bg-green-500'
                                    : event.aiAnalysis.fraudScore < 0.7
                                    ? 'bg-yellow-500'
                                    : 'bg-red-500'
                                }`}
                                style={{ width: `${event.aiAnalysis.fraudScore * 100}%` }}
                              />
                            </div>
                            <span className="font-semibold text-gray-900 dark:text-white">
                              {event.aiAnalysis.fraudScore}
                            </span>
                          </div>
                        ) : (
                          <span className="text-gray-500 dark:text-gray-400">N/A</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {event.aiAnalysis ? (
                          <span className={`inline-flex items-center space-x-1 px-3 py-1 rounded-full text-sm font-medium ${getRiskColor(event.aiAnalysis.riskLevel)}`}>
                            {getRiskIcon(event.aiAnalysis.riskLevel)}
                            <span>{event.aiAnalysis.riskLevel}</span>
                          </span>
                        ) : (
                          <span className="text-gray-500 dark:text-gray-400">N/A</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {event.aiAnalysis ? (
                          <span className={`inline-block px-3 py-1 rounded text-sm font-medium ${
                            event.aiAnalysis.status === 'SAFE'
                              ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200'
                              : 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200'
                          }`}>
                            {event.aiAnalysis.status}
                          </span>
                        ) : (
                          <span className="text-gray-500 dark:text-gray-400">N/A</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <code className="text-xs font-mono bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded text-gray-700 dark:text-gray-300">
                          {event.ipfsHash?.slice(0, 8)}...
                        </code>
                      </td>
                      <td className="py-3 px-4">
                        <code className="text-xs font-mono bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded text-gray-700 dark:text-gray-300">
                          {event.blockchainTxHash?.slice(0, 8)}...
                        </code>
                      </td>
                    </tr>

                    {/* Expanded Details */}
                    {expandedEvent === idx && event.aiAnalysis && (
                      <tr className="bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
                        <td colSpan="6" className="py-4 px-4">
                          <div className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <h4 className="font-semibold text-gray-900 dark:text-white mb-2">File Details</h4>
                                <dl className="space-y-1 text-sm">
                                  <div className="flex justify-between">
                                    <dt className="text-gray-600 dark:text-gray-400">Name:</dt>
                                    <dd className="text-gray-900 dark:text-white font-medium">{event.fileName}</dd>
                                  </div>
                                  <div className="flex justify-between">
                                    <dt className="text-gray-600 dark:text-gray-400">Type:</dt>
                                    <dd className="text-gray-900 dark:text-white font-medium">{event.fileType}</dd>
                                  </div>
                                </dl>
                              </div>

                              <div>
                                <h4 className="font-semibold text-gray-900 dark:text-white mb-2">AI Analysis Details</h4>
                                <dl className="space-y-1 text-sm">
                                  <div className="flex justify-between">
                                    <dt className="text-gray-600 dark:text-gray-400">File Size Risk:</dt>
                                    <dd className="text-gray-900 dark:text-white font-medium">
                                      {event.aiAnalysis.details?.fileSizeRisk || 'N/A'}
                                    </dd>
                                  </div>
                                  <div className="flex justify-between">
                                    <dt className="text-gray-600 dark:text-gray-400">File Type Risk:</dt>
                                    <dd className="text-gray-900 dark:text-white font-medium">
                                      {event.aiAnalysis.details?.fileTypeRisk || 'N/A'}
                                    </dd>
                                  </div>
                                  <div className="flex justify-between">
                                    <dt className="text-gray-600 dark:text-gray-400">Filename Risk:</dt>
                                    <dd className="text-gray-900 dark:text-white font-medium">
                                      {event.aiAnalysis.details?.filenameRisk || 'N/A'}
                                    </dd>
                                  </div>
                                </dl>
                              </div>
                            </div>

                            <div>
                              <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Hash Information</h4>
                              <dl className="space-y-2 text-sm">
                                <div>
                                  <dt className="text-gray-600 dark:text-gray-400 mb-1">IPFS Hash:</dt>
                                  <dd className="font-mono bg-gray-100 dark:bg-gray-800 p-2 rounded text-gray-900 dark:text-white break-all">
                                    {event.ipfsHash}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="text-gray-600 dark:text-gray-400 mb-1">Blockchain TX:</dt>
                                  <dd className="font-mono bg-gray-100 dark:bg-gray-800 p-2 rounded text-gray-900 dark:text-white break-all">
                                    {event.blockchainTxHash || 'N/A'}
                                  </dd>
                                </div>
                              </dl>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AIDashboard;
