import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import * as Types from '../../models/types';
import { STORAGE_KEYS } from '../../config/api';
import { getDisasterById } from '../../services/disasterVerification';
import ScoreDisplay from '../../components/ScoreDisplay';
import { formatDate } from '../../utils/time';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix Leaflet default icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const ClaimReview: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [claim, setClaim] = useState<Types.Claim | null>(null);
  const [disaster, setDisaster] = useState<Types.Disaster | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (id) {
      loadClaim(id);
    }
  }, [id]);

  const loadClaim = (claimId: string) => {
    const stored = localStorage.getItem(STORAGE_KEYS.CLAIMS);
    if (stored) {
      const claims: Types.Claim[] = JSON.parse(stored);
      const found = claims.find(c => c.id === claimId);
      if (found) {
        setClaim(found);
        setReviewNotes(found.reviewNotes || '');
        const dis = getDisasterById(found.disasterId);
        setDisaster(dis || null);
      } else {
        navigate('/admin');
      }
    } else {
      navigate('/admin');
    }
  };

  const updateClaimStatus = (newStatus: 'approved' | 'rejected' | 'needs_review') => {
    if (!claim) return;

    setIsSubmitting(true);
    const stored = localStorage.getItem(STORAGE_KEYS.CLAIMS);
    if (stored) {
      const claims: Types.Claim[] = JSON.parse(stored);
      const updatedClaims = claims.map(c => 
        c.id === claim.id 
          ? {
              ...c,
              status: newStatus,
              reviewedBy: 'Admin',
              reviewedAt: new Date().toISOString(),
              reviewNotes: reviewNotes.trim()
            }
          : c
      );
      localStorage.setItem(STORAGE_KEYS.CLAIMS, JSON.stringify(updatedClaims));
      
      // Update local state
      setClaim({
        ...claim,
        status: newStatus,
        reviewedBy: 'Admin',
        reviewedAt: new Date().toISOString(),
        reviewNotes: reviewNotes.trim()
      });
    }
    setIsSubmitting(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-800 border-green-200';
      case 'rejected': return 'bg-red-100 text-red-800 border-red-200';
      case 'needs_review': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  if (!claim) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-500">Loading claim details...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <Link to="/admin" className="text-blue-600 hover:text-blue-800 mb-4 inline-block">
            ← Back to Dashboard
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">Claim Review</h1>
          <p className="text-gray-600">Review and manage claim #{claim.id}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Claim Status Card */}
            <div className={`border rounded-lg p-6 ${getStatusColor(claim.status)}`}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">Claim Status</h2>
                <span className="px-3 py-1 rounded-full text-sm font-medium bg-white bg-opacity-60">
                  {claim.status.replace('_', ' ').toUpperCase()}
                </span>
              </div>
              
              {claim.reviewedAt && (
                <div className="text-sm space-y-1">
                  <div><strong>Reviewed by:</strong> {claim.reviewedBy}</div>
                  <div><strong>Reviewed at:</strong> {formatDate(claim.reviewedAt)}</div>
                  {claim.reviewNotes && (
                    <div><strong>Previous notes:</strong> {claim.reviewNotes}</div>
                  )}
                </div>
              )}
            </div>

            {/* Claimant Information */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4">Claimant Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Name</label>
                  <p className="mt-1 text-gray-900">{claim.claimantName}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Contact</label>
                  <p className="mt-1 text-gray-900">{claim.claimantContact}</p>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700">Address</label>
                  <p className="mt-1 text-gray-900">{claim.claimantAddress}</p>
                </div>
              </div>
            </div>

            {/* Claim Details */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4">Claim Details</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Disaster</label>
                  <p className="mt-1 text-gray-900">{claim.disasterName || 'Unknown'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Property Type</label>
                  <p className="mt-1 text-gray-900 capitalize">{claim.propertyType}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Incident Date</label>
                  <p className="mt-1 text-gray-900">{formatDate(claim.incidentDate)}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Submitted</label>
                  <p className="mt-1 text-gray-900">{formatDate(claim.submittedAt)}</p>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700">Damage Description</label>
                  <p className="mt-1 text-gray-900">{claim.damageDescription}</p>
                </div>
              </div>
            </div>

            {/* Evidence */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4">Evidence ({claim.evidence.length} files)</h2>
              {claim.evidence.length > 0 ? (
                <div className="space-y-3">
                  {claim.evidence.map((evidence, index) => (
                    <div key={index} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{evidence.fileName}</p>
                          <p className="text-sm text-gray-500">
                            {evidence.fileType} • {(evidence.fileSize / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          evidence.verified ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                        }`}>
                          {evidence.verified ? 'Verified' : 'Pending'}
                        </span>
                      </div>
                      {evidence.description && (
                        <p className="mt-2 text-sm text-gray-600">{evidence.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">No evidence submitted</p>
              )}
            </div>

            {/* Location Map */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4">Location</h2>
              <div className="h-64 rounded-lg overflow-hidden">
                <MapContainer
                  center={[claim.location.lat, claim.location.lng]}
                  zoom={13}
                  style={{ height: '100%', width: '100%' }}
                >
                  <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  />
                  <Marker position={[claim.location.lat, claim.location.lng]}>
                    <Popup>
                      <div className="text-sm">
                        <strong>Claim Location</strong><br />
                        {claim.location.address}
                      </div>
                    </Popup>
                  </Marker>
                </MapContainer>
              </div>
              <p className="mt-2 text-sm text-gray-600">{claim.location.address}</p>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Score Breakdown */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4">Confidence Score</h2>
              <div className="text-center mb-4">
                <ScoreDisplay score={claim.score.overall} size="lg" />
              </div>
              <div className="space-y-2">
                {Object.entries(claim.score.breakdown).map(([key, value]) => (
                  <div key={key} className="flex justify-between items-center">
                    <span className="text-sm text-gray-600 capitalize">
                      {key.replace('_', ' ')}
                    </span>
                    <span className="text-sm font-medium">{value}</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 p-3 bg-gray-50 rounded text-sm">
                <strong>Explanation:</strong><br />
                {claim.score.explanation}
              </div>
            </div>

            {/* Review Actions */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4">Review Actions</h2>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Review Notes
                </label>
                <textarea
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={4}
                  placeholder="Add your review notes here..."
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <button
                  onClick={() => updateClaimStatus('approved')}
                  disabled={isSubmitting || claim.status === 'approved'}
                  className="w-full bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                >
                  {isSubmitting ? 'Processing...' : 'Approve Claim'}
                </button>
                
                <button
                  onClick={() => updateClaimStatus('needs_review')}
                  disabled={isSubmitting || claim.status === 'needs_review'}
                  className="w-full bg-yellow-600 text-white py-2 px-4 rounded-lg hover:bg-yellow-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                >
                  {isSubmitting ? 'Processing...' : 'Mark for Review'}
                </button>
                
                <button
                  onClick={() => updateClaimStatus('rejected')}
                  disabled={isSubmitting || claim.status === 'rejected'}
                  className="w-full bg-red-600 text-white py-2 px-4 rounded-lg hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                >
                  {isSubmitting ? 'Processing...' : 'Reject Claim'}
                </button>
              </div>
            </div>

            {/* Disaster Info */}
            {disaster && (
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-xl font-semibold mb-4">Disaster Information</h2>
                <div className="space-y-2 text-sm">
                  <div><strong>Name:</strong> {disaster.name}</div>
                  <div><strong>Type:</strong> {disaster.type}</div>
                  <div><strong>Severity:</strong> {disaster.severity}</div>
                  <div><strong>Start:</strong> {formatDate(disaster.startDate)}</div>
                  {disaster.endDate && (
                    <div><strong>End:</strong> {formatDate(disaster.endDate)}</div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClaimReview;
