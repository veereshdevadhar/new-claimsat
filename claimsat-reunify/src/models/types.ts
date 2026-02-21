// ===============================
// Disaster Models
// ===============================

export type DisasterType =
  | "flood"
  | "earthquake"
  | "cyclone"
  | "fire"
  | "landslide"
  | "other";

export type DisasterSeverity = "low" | "medium" | "high" | "critical";
export type DisasterStatus = "active" | "monitoring" | "resolved";

export interface Disaster {
  id: string;
  name: string;
  type: DisasterType;
  location: {
    type: "Polygon";
    coordinates: number[][][];
  };
  epicenter?: {
    lat: number;
    lng: number;
  };
  startDate: string;
  endDate?: string;
  severity: DisasterSeverity;
  affectedArea: number;
  estimatedAffected: number;
  status: DisasterStatus;
  description: string;
}

// ===============================
// ClaimSat Models
// ===============================

export type ClaimStatus =
  | "pending"
  | "approved"
  | "needs_review"
  | "rejected";

export type PropertyType =
  | "residential"
  | "commercial"
  | "agricultural"
  | "vehicle"
  | "other";

export type EvidenceType = "image" | "video";

export interface Evidence {
  id: string;
  claimId: string;
  type: EvidenceType;
  filename: string;
  fileUrl: string;
  fileHash: string;
  uploadedAt: string;
  captureMetadata?: {
    timestamp?: string;
    location?: {
      lat: number;
      lng: number;
    };
    device?: string;
  };
  analysisResult?: {
    visualRelevanceScore: number;
    explanation: string;
    analyzedAt: string;
  };
}

export interface ClaimScore {
  overall: number;
  breakdown: {
    locationMatch: number;
    timeProximity: number;
    evidenceType: number;
    visualRelevance: number;
    metadataIntegrity: number;
  };
  explanation: string;
  calculatedAt: string;
}

export interface Claim {
  id: string;
  claimantName: string;
  claimantContact: string;
  claimantAddress: string;

  disasterId: string;
  disasterName?: string;

  propertyType: PropertyType;
  damageDescription: string;

  location: {
    lat: number;
    lng: number;
    address: string;
  };

  incidentDate: string;
  submittedAt: string;

  evidence: Evidence[];

  score: ClaimScore;
  status: ClaimStatus;

  reviewedBy?: string;
  reviewedAt?: string;
  reviewNotes?: string;
}

export interface ClaimEvent {
  id: string;
  claimId: string;
  eventType:
    | "created"
    | "evidence_added"
    | "scored"
    | "status_changed"
    | "reviewed";
  timestamp: string;
  data: any;
  performedBy?: string;
}

// ===============================
// Reunify Models
// ===============================

export type Gender = "male" | "female" | "other";

export interface MissingPerson {
  id: string;
  reportedBy: {
    name: string;
    relationship: string;
    contact: string;
  };
  disasterId: string;
  disasterName?: string;
  person: {
    name: string;
    age: number;
    gender: Gender;
    physicalDescription: string;
    lastKnownClothing?: string;
    medicalConditions?: string;
    photo?: string;
  };
  lastSeenAt: {
    location: string;
    coordinates: {
      lat: number;
      lng: number;
    };
    timestamp: string;
    circumstances: string;
  };
  reportedAt: string;
  status: "searching" | "found" | "reunited" | "closed";
}

export interface Survivor {
  id: string;
  reportedBy: {
    organization: string;
    reporterName: string;
    contact: string;
  };
  disasterId: string;
  disasterName?: string;
  person: {
    name: string;
    age?: number;
    gender?: Gender;
    physicalDescription?: string;
    medicalStatus?: string;
    photo?: string;
  };
  foundAt: {
    location: string;
    coordinates: {
      lat: number;
      lng: number;
    };
    timestamp: string;
    shelterName?: string;
  };
  reportedAt: string;
  status: "registered" | "matched" | "reunited" | "transferred";
}

export interface ReunifyMatch {
  id: string;
  missingPersonId: string;
  survivorId: string;
  confidenceScore: number;
  breakdown: {
    nameSimilarity: number;
    ageOverlap: number;
    genderMatch: number;
    locationProximity: number;
    physicalDescriptionSimilarity: number;
  };
  explanation: string;
  matchedAt: string;
  status:
    | "pending_verification"
    | "verified"
    | "rejected"
    | "reunited";
  verifiedBy?: string;
  verifiedAt?: string;
  verificationNotes?: string;
}