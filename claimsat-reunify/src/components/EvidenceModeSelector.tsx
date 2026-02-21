import React from 'react';

export type EvidenceMode = 'standard' | 'live';

interface EvidenceModeSelectorProps {
  selectedMode: EvidenceMode;
  onModeChange: (mode: EvidenceMode) => void;
}

const EvidenceModeSelector: React.FC<EvidenceModeSelectorProps> = ({
  selectedMode,
  onModeChange
}) => {
  return (
    <div className="bg-white rounded-lg shadow p-4 mb-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-3">Evidence Capture Mode</h3>
      <div className="space-y-3">
        <label className="flex items-center cursor-pointer hover:bg-gray-50 p-2 rounded">
          <input
            type="radio"
            name="evidenceMode"
            value="standard"
            checked={selectedMode === 'standard'}
            onChange={() => onModeChange('standard')}
            className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300"
          />
          <div className="ml-3">
            <span className="font-medium text-gray-900">Standard Upload</span>
            <p className="text-sm text-gray-500">Upload image/video from your device</p>
          </div>
        </label>
        
        <label className="flex items-center cursor-pointer hover:bg-gray-50 p-2 rounded">
          <input
            type="radio"
            name="evidenceMode"
            value="live"
            checked={selectedMode === 'live'}
            onChange={() => onModeChange('live')}
            className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300"
          />
          <div className="ml-3">
            <span className="font-medium text-gray-900">Live Capture (Verified)</span>
            <p className="text-sm text-gray-500">Capture photo/video now with enhanced verification</p>
          </div>
        </label>
      </div>
      
      {selectedMode === 'live' && (
        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-start">
            <span className="text-blue-600 mr-2 mt-0.5">ℹ️</span>
            <div className="text-sm text-blue-800">
              <strong>Live Capture</strong> records metadata to improve verification confidence including location, timestamp, and device information.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EvidenceModeSelector;
