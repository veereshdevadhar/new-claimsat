import * as Types from '../models/types';
import { STORAGE_KEYS } from '../config/api';

/**
 * Get all claims with optional filtering
 */
export const getAllClaims = (filters?: {
  status?: Types.ClaimStatus;
  disasterId?: string;
  dateFrom?: string;
  dateTo?: string;
}): Types.Claim[] => {
  const stored = localStorage.getItem(STORAGE_KEYS.CLAIMS);
  if (!stored) return [];

  let claims: Types.Claim[] = JSON.parse(stored);

  // Apply filters
  if (filters) {
    if (filters.status) {
      claims = claims.filter(claim => claim.status === filters.status);
    }
    if (filters.disasterId) {
      claims = claims.filter(claim => claim.disasterId === filters.disasterId);
    }
    if (filters.dateFrom) {
      const fromDate = new Date(filters.dateFrom);
      claims = claims.filter(claim => new Date(claim.submittedAt) >= fromDate);
    }
    if (filters.dateTo) {
      const toDate = new Date(filters.dateTo);
      claims = claims.filter(claim => new Date(claim.submittedAt) <= toDate);
    }
  }

  // Sort by submission date (newest first)
  return claims.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
};

/**
 * Get claim statistics
 */
export const getClaimStatistics = () => {
  const claims = getAllClaims();
  
  const stats = {
    total: claims.length,
    pending: claims.filter(c => c.status === 'pending').length,
    needs_review: claims.filter(c => c.status === 'needs_review').length,
    approved: claims.filter(c => c.status === 'approved').length,
    rejected: claims.filter(c => c.status === 'rejected').length,
    averageScore: claims.length > 0 
      ? claims.reduce((sum, c) => sum + c.score.overall, 0) / claims.length 
      : 0,
    thisMonth: claims.filter(c => {
      const submissionDate = new Date(c.submittedAt);
      const now = new Date();
      return submissionDate.getMonth() === now.getMonth() && 
             submissionDate.getFullYear() === now.getFullYear();
    }).length
  };

  return stats;
};

/**
 * Update claim status with review information
 */
export const updateClaimStatus = (
  claimId: string,
  status: Types.ClaimStatus,
  reviewNotes?: string,
  reviewedBy: string = 'Admin'
): boolean => {
  const stored = localStorage.getItem(STORAGE_KEYS.CLAIMS);
  if (!stored) return false;

  const claims: Types.Claim[] = JSON.parse(stored);
  const claimIndex = claims.findIndex(c => c.id === claimId);
  
  if (claimIndex === -1) return false;

  claims[claimIndex] = {
    ...claims[claimIndex],
    status,
    reviewedBy,
    reviewedAt: new Date().toISOString(),
    reviewNotes: reviewNotes?.trim() || undefined
  };

  localStorage.setItem(STORAGE_KEYS.CLAIMS, JSON.stringify(claims));
  return true;
};

/**
 * Get claims by disaster
 */
export const getClaimsByDisaster = (disasterId: string): Types.Claim[] => {
  return getAllClaims({ disasterId });
};

/**
 * Get high-priority claims (high score but pending review)
 */
export const getHighPriorityClaims = (threshold: number = 75): Types.Claim[] => {
  const claims = getAllClaims({ status: 'pending' });
  return claims.filter(claim => claim.score.overall >= threshold);
};

/**
 * Get claims needing attention (low score or pending for long time)
 */
export const getClaimsNeedingAttention = (scoreThreshold: number = 30, daysThreshold: number = 7): Types.Claim[] => {
  const claims = getAllClaims();
  const now = new Date();
  const thresholdDate = new Date(now.getTime() - (daysThreshold * 24 * 60 * 60 * 1000));

  return claims.filter(claim => {
    const isLowScore = claim.score.overall <= scoreThreshold;
    const isOldPending = claim.status === 'pending' && new Date(claim.submittedAt) <= thresholdDate;
    return isLowScore || isOldPending;
  });
};

/**
 * Bulk update claim status
 */
export const bulkUpdateClaimStatus = (
  claimIds: string[],
  status: Types.ClaimStatus,
  reviewNotes?: string,
  reviewedBy: string = 'Admin'
): { success: string[]; failed: string[] } => {
  const results: { success: string[]; failed: string[] } = { success: [], failed: [] };

  claimIds.forEach(claimId => {
    const success = updateClaimStatus(claimId, status, reviewNotes, reviewedBy);
    if (success) {
      results.success.push(claimId);
    } else {
      results.failed.push(claimId);
    }
  });

  return results;
};

/**
 * Export claims data (for reporting)
 */
export const exportClaimsData = (format: 'json' | 'csv' = 'json', filters?: {
  status?: Types.ClaimStatus;
  disasterId?: string;
  dateFrom?: string;
  dateTo?: string;
}): string => {
  const claims = getAllClaims(filters);

  if (format === 'json') {
    return JSON.stringify(claims, null, 2);
  }

  if (format === 'csv') {
    const headers = [
      'ID', 'Claimant Name', 'Claimant Contact', 'Disaster', 'Property Type',
      'Status', 'Score', 'Submitted Date', 'Reviewed Date', 'Reviewed By'
    ];

    const rows = claims.map(claim => [
      claim.id,
      claim.claimantName,
      claim.claimantContact,
      claim.disasterName || '',
      claim.propertyType,
      claim.status,
      claim.score.overall.toString(),
      claim.submittedAt,
      claim.reviewedAt || '',
      claim.reviewedBy || ''
    ]);

    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }

  return '';
};
