/**
 * Shared domain enums and core types used by Backend, PWA, and API contracts.
 * Android mirrors these values in Kotlin via packages/api-contracts documentation.
 */

export type UUID = string;
export type ISODateString = string;

export type SupportedLocale = "en-IN" | "gu-IN" | "hi-IN";

export type HouseholdRole = "OWNER" | "ADMIN" | "ADULT" | "CHILD" | "GUEST";

export type DevicePlatform = "ANDROID" | "PWA_DESKTOP" | "PWA_MOBILE" | "AI_NODE";

export type VoiceOrbState =
  | "idle"
  | "listening"
  | "processing"
  | "speaking"
  | "interrupted"
  | "offline"
  | "permission_denied"
  | "error";

export type AiNodeStatus = "ONLINE" | "OFFLINE" | "DEGRADED" | "MAINTENANCE";

export type InferenceJobStatus =
  | "QUEUED"
  | "RUNNING"
  | "COMPLETED"
  | "FAILED"
  | "DEFERRED"
  | "CANCELLED";

export type InferenceJobPolicy = "REJECT_WHEN_OFFLINE" | "DEFER_WHEN_OFFLINE";

export type EmergencyEventStatus = "TRIGGERED" | "ACKNOWLEDGED" | "RESOLVED" | "CANCELLED";

export interface ApiErrorDetail {
  field?: string;
  code: string;
  message: string;
}

export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
    requestId: string;
    timestamp: ISODateString;
    details?: ApiErrorDetail[];
  };
}

export interface ApiSuccessEnvelope<T> {
  data: T;
  meta?: {
    requestId: string;
    timestamp: ISODateString;
  };
}

export interface PaginationQuery {
  cursor?: string;
  limit: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface PlatformCapabilities {
  activeSessionMicrophone: boolean;
  alwaysOnWakeWord: boolean;
  backgroundAudioCapture: boolean;
  screenOffListening: boolean;
  pushNotifications: boolean;
  offlineStaticShell: boolean;
}

export interface AiNodeHealthSnapshot {
  nodeId: UUID;
  name: string;
  status: AiNodeStatus;
  lastHeartbeatAt: ISODateString | null;
  capabilities: {
    llm: boolean;
    stt: boolean;
    tts: boolean;
    wakeWord: boolean;
  };
  models: {
    llm?: string;
    stt?: string;
    tts?: string;
  };
  metrics?: {
    gpuMemoryUsedMb?: number;
    gpuMemoryTotalMb?: number;
    activeJobs?: number;
  };
}

