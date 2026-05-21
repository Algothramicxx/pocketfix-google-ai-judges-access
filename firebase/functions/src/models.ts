export type Role = 'customer' | 'provider' | 'admin';

export type BookingStatus =
  | 'requested'
  | 'dispatched'
  | 'accepted'
  | 'confirmed'
  | 'en_route'
  | 'in_progress'
  | 'completed'
  | 'reviewed'
  | 'cancelled'
  | 'declined'
  | 'timeout'
  | 'provider_cancelled'
  | 'reassigning'
  | 'cancelled_system';

export interface User {
  uid: string;
  phone: string;
  name: string;
  role: Role;
  createdAt: FirebaseFirestore.Timestamp;
}

export interface Provider {
  uid: string;
  name?: string;
  email?: string;
  skills: string[];
  baseRate: number;
  rating: number;
  reviewsCount: number;
  onTimeScore: number;
  cancellationRate: number;
  location: {
    lat: number;
    lng: number;
    geohash: string;
  };
  isOnline: boolean;
  serviceRadius?: number;
  createdAt: FirebaseFirestore.Timestamp;
}

export interface Booking {
  id: string;
  customerId: string;
  providerId?: string;
  serviceType: string;
  status: BookingStatus;
  agreedPrice?: number;
  scheduledTime?: FirebaseFirestore.Timestamp;
  parsedIntent?: {
    service: string;
    urgency: boolean;
    description: string;
    confidenceScore?: number;
  };
  excludedProviders?: string[];
  location: {
    lat: number;
    lng: number;
  };
  urgency?: boolean;
  description?: string;
  createdAt: FirebaseFirestore.Timestamp;
  updatedAt: FirebaseFirestore.Timestamp;
}

export type AgentName =
  | 'IntentAgent'
  | 'VisionDiagnosisAgent'
  | 'SafetyAgent'
  | 'MatchingAgent'
  | 'SchedulingAgent'
  | 'PricingAgent'
  | 'BookingAgent'
  | 'RecoveryAgent'
  | 'DisputeAgent'
  | 'Orchestrator'
  | 'FallbackAgent'
  | 'ConflictResolutionAgent';

export interface AgentTrace {
  id: string;
  bookingId: string;
  agentName: AgentName;
  action: string;
  input: any;
  output: any;
  reasoning: string;
  timestamp: FirebaseFirestore.Timestamp;
}
