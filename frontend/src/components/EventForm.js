import React, { useState, useEffect } from 'react';
import { Upload, FileText, CheckCircle, AlertCircle, Loader2, X, RefreshCw } from 'lucide-react';
import { REGIONS } from '../constants/regions';
import { useWallet } from '../context/WalletContext';
import { eventService } from '../services/api';
import { generateEventRecordedPDF } from '../services/pdfGenerator';
import QrCodeDisplay from './QrCodeDisplay';
import { useTranslation } from 'react-i18next';
import axios from 'axios';

const API_BASE_URL = 'http://localhost:4000'; // Or from env

const EventForm = () => {
  const { isConnected } = useWallet();
  const { t } = useTranslation();
  const [eventType, setEventType] = useState('document'); // Default to document
  const [file, setFile] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [eventResponse, setEventResponse] = useState(null); // Blockchain/Backend response

  // Validations
  const [validationError, setValidationError] = useState(null);


  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setError(null);
    }
  };

  const readFileAsText = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = (e) => reject(e);
      reader.readAsText(file);
    });
  };

  const readFileAsBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = (e) => reject(e);
      reader.readAsDataURL(file);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setEventResponse(null);

    setLoading(true);

    try {
      if (!isConnected) {
        throw new Error('Please connect your wallet first');
      }
      if (!file) throw new Error('Please select a file to upload');

      let metadata;

      if (file.type.startsWith('text/') || file.type === 'application/json') {
        const fileContent = await readFileAsText(file);
        metadata = JSON.stringify({
          fileName: file.name,
          fileType: file.type,
          content: fileContent,
          size: file.size,
        });
      } else {
        const base64Content = await readFileAsBase64(file);
        metadata = JSON.stringify({
          fileName: file.name,
          fileType: file.type,
          content: base64Content,
          size: file.size,
        });
      }

      const response = await eventService.createEvent(eventType, metadata);
      setEventResponse({
        ...response,
        eventType: eventType, // Ensure type is captured
        txHash: response.transactionHash,
        ipfsHash: response.metadataHash,
        timestamp: Date.now()
      });
      setSuccess('Event created successfully!');
      setFile(null);

    } catch (err) {
      setError(
        err.response?.data?.message || err.message || 'Failed to create event'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 animate-fade-in">
      <div className="card">
        <div className="mb-6">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent mb-2">
            Add New Event
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Upload a file and specify an event type to record on the unified ledger.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Event Source / Type
            </label>
            <select
              value={eventType}
              onChange={(e) => setEventType(e.target.value)}
              className="input-field dark:bg-slate-800 dark:border-slate-600 dark:text-white"
              disabled={loading}
            >
              <option value="certificate">Digital Certificate</option>
              <option value="document"> Document</option>
              <option value="other">Other Event</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              File Upload
            </label>
            <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-blue-400 transition-colors">
              <div className="space-y-1 text-center">
                {file ? (
                  <div className="flex items-center justify-center space-x-2">
                    <FileText className="h-8 w-8 text-blue-600" />
                    <div className="text-sm text-gray-600">
                      <p className="font-medium">{file.name}</p>
                      <p className="text-xs">{(file.size / 1024).toFixed(2)} KB</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFile(null)}
                      className="ml-2 text-red-500 hover:text-red-700"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                ) : (
                  <>
                    <Upload className="mx-auto h-12 w-12 text-gray-400" />
                    <div className="flex text-sm text-gray-600">
                      <label className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none">
                        <span>Upload a file</span>
                        <input
                          type="file"
                          className="sr-only"
                          onChange={handleFileChange}
                          disabled={loading}
                        />
                      </label>
                      <p className="pl-1">or drag and drop</p>
                    </div>
                    <p className="text-xs text-gray-500">Any file type supported</p>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !isConnected || !file}
            className={`btn-primary w-full flex items-center justify-center space-x-2 ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
          >
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <>
                <Upload className="h-5 w-5" />
                <span>Record Event</span>
              </>
            )}
          </button>
        </form>

        {error && (
          <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start space-x-3 animate-slide-up">
            <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        {success && (
          <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-start space-x-3 animate-slide-up">
            <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-green-800">{success}</p>
          </div>
        )}

        {eventResponse && (
          <div className="mt-6 card bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
            <div className="flex items-center space-x-2 mb-4">
              <CheckCircle className="h-6 w-6 text-green-600" />
              <h3 className="text-lg font-bold text-gray-800">
                Event Recorded Successfully
              </h3>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="font-semibold text-gray-700">IPFS Hash:</span>
                <span className="font-mono text-xs text-gray-900 break-all">{eventResponse.metadataHash}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-gray-700">Transaction Hash:</span>
                <span className="font-mono text-xs text-gray-900 break-all">{eventResponse.transactionHash}</span>
              </div>
            </div>

            <div className="flex flex-col items-center mt-6 pt-4 border-t border-gray-200">
              <div className="mb-4">
                <QrCodeDisplay data={JSON.stringify({
                  tx: eventResponse.transactionHash,
                  ipfs: eventResponse.metadataHash
                })} />
              </div>

              <button
                onClick={() => generateEventRecordedPDF({
                  ...eventResponse,
                  timestamp: Date.now()
                })}
                className="btn-primary w-full flex items-center justify-center space-x-2 bg-green-600 hover:bg-green-700"
              >
                <FileText className="h-5 w-5" />
                <span>Download Official Receipt (PDF)</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div >
  );
};

export default EventForm;
