import type {
  AiNodeHealthSnapshot,
  HouseholdRole,
  ISODateString,
  SupportedLocale,
  UUID,
} from "@hari-home-ai/shared-types";

export const API_VERSION = "v1" as const;
export const API_BASE_PATH = `/api/${API_VERSION}` as const;

/**
 * Canonical versioned route map shared across Backend, PWA, and Android.
 * Phase 0 defines the contract boundaries; handlers are implemented phase by phase.
 */
export const API_ROUTES = {
  health: {
    live: "/health/live",
    ready: "/health/ready",
  },
  auth: {
    register: `${API_BASE_PATH}/auth/register`,
    login: `${API_BASE_PATH}/auth/login`,
    refresh: `${API_BASE_PATH}/auth/refresh`,
    logout: `${API_BASE_PATH}/auth/logout`,
    me: `${API_BASE_PATH}/auth/me`,
    switchHousehold: `${API_BASE_PATH}/auth/switch-household`,
  },
  users: {
    profile: `${API_BASE_PATH}/users/me`,
    password: `${API_BASE_PATH}/users/me/password`,
    consents: `${API_BASE_PATH}/users/me/consents`,
  },
  households: {
    root: `${API_BASE_PATH}/households`,
    byId: (householdId: string) => `${API_BASE_PATH}/households/${householdId}`,
    members: (householdId: string) => `${API_BASE_PATH}/households/${householdId}/members`,
  },
  devices: {
    root: `${API_BASE_PATH}/devices`,
    byId: (deviceId: string) => `${API_BASE_PATH}/devices/${deviceId}`,
    revoke: (deviceId: string) => `${API_BASE_PATH}/devices/${deviceId}/revoke`,
  },
  conversations: {
    root: `${API_BASE_PATH}/conversations`,
    byId: (conversationId: string) => `${API_BASE_PATH}/conversations/${conversationId}`,
    messages: (conversationId: string) =>
      `${API_BASE_PATH}/conversations/${conversationId}/messages`,
  },
  memory: {
    root: `${API_BASE_PATH}/memory`,
    byId: (memoryId: string) => `${API_BASE_PATH}/memory/${memoryId}`,
  },
  emergency: {
    contacts: `${API_BASE_PATH}/emergency/contacts`,
    contactById: (contactId: string) => `${API_BASE_PATH}/emergency/contacts/${contactId}`,
    events: `${API_BASE_PATH}/emergency/events`,
    eventById: (eventId: string) => `${API_BASE_PATH}/emergency/events/${eventId}`,
  },
  notifications: {
    root: `${API_BASE_PATH}/notifications`,
    pushSubscriptions: `${API_BASE_PATH}/notifications/push-subscriptions`,
  },
  media: {
    root: `${API_BASE_PATH}/media`,
    byId: (assetId: string) => `${API_BASE_PATH}/media/${assetId}`,
    spotifyStatus: `${API_BASE_PATH}/media/spotify/status`,
    spotifySearch: `${API_BASE_PATH}/media/spotify/search`,
    spotifyAuthUrl: `${API_BASE_PATH}/media/spotify/auth-url`,
  },
  routines: {
    root: `${API_BASE_PATH}/routines`,
    byId: (routineId: string) => `${API_BASE_PATH}/routines/${routineId}`,
  },
  aiInference: {
    nodes: `${API_BASE_PATH}/ai/nodes`,
    nodeStatus: `${API_BASE_PATH}/ai/nodes/status`,
    jobs: `${API_BASE_PATH}/ai/jobs`,
    jobById: (jobId: string) => `${API_BASE_PATH}/ai/jobs/${jobId}`,
  },
  voiceSettings: {
    root: `${API_BASE_PATH}/voice-settings`,
  },
  auditLogs: {
    root: `${API_BASE_PATH}/audit-logs`,
  },
} as const;

export const API_MODULE_NAMES = [
  "auth",
  "users",
  "households",
  "members",
  "devices",
  "conversations",
  "messages",
  "memory",
  "emergency-contacts",
  "emergency-events",
  "notifications",
  "media",
  "ai-inference",
  "voice-settings",
  "audit-logs",
] as const;

export type ApiModuleName = (typeof API_MODULE_NAMES)[number];

export interface AuthUserDTO {
  id: UUID;
  email: string;
  displayName: string;
  preferredLocale: SupportedLocale;
  activeHouseholdId: UUID | null;
  role: HouseholdRole | null;
  createdAt: ISODateString;
}

export interface AuthSessionResponseDTO {
  user: AuthUserDTO;
  deviceId: UUID;
  accessToken?: string;
  refreshToken?: string;
  expiresInSeconds: number;
}

export interface HouseholdSummaryDTO {
  id: UUID;
  name: string;
  defaultLocale: SupportedLocale;
  timezone: string;
  role: HouseholdRole;
  createdAt: ISODateString;
}

export interface HouseholdMemberDTO {
  id: UUID;
  userId: UUID;
  displayName: string;
  email: string;
  role: HouseholdRole;
  nickname: string | null;
  joinedAt: ISODateString;
}

export interface DeviceDTO {
  id: UUID;
  householdId: UUID;
  name: string;
  platform: string;
  lastSeenAt: ISODateString | null;
  revokedAt: ISODateString | null;
  createdAt: ISODateString;
}

export interface ConversationDTO {
  id: UUID;
  householdId: UUID;
  title: string | null;
  locale: SupportedLocale;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface MessageDTO {
  id: UUID;
  conversationId: UUID;
  role: "USER" | "ASSISTANT" | "SYSTEM";
  content: string;
  locale: SupportedLocale;
  createdAt: ISODateString;
}

export interface MemoryItemDTO {
  id: UUID;
  scope: string;
  key: string;
  value: string;
  expiresAt: ISODateString | null;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface EmergencyContactDTO {
  id: UUID;
  name: string;
  relationship: string;
  phoneE164: string;
  priority: number;
  createdAt: ISODateString;
}

export interface EmergencyEventDTO {
  id: UUID;
  status: "TRIGGERED" | "ACKNOWLEDGED" | "RESOLVED" | "CANCELLED";
  payload: Record<string, unknown>;
  triggeredAt: ISODateString;
  resolvedAt: ISODateString | null;
}

export interface NotificationDTO {
  id: UUID;
  type: string;
  title: string;
  body: string;
  readAt: ISODateString | null;
  createdAt: ISODateString;
}

export interface VoiceSettingsDTO {
  preferredLocale: SupportedLocale;
  wakeWordEnabled: boolean;
  speechRate: number;
  voiceProfile: string;
  updatedAt: ISODateString | null;
}

export interface InferenceJobDTO {
  id: UUID;
  nodeId: UUID | null;
  jobType: string;
  policy: "REJECT_WHEN_OFFLINE" | "DEFER_WHEN_OFFLINE";
  status: "QUEUED" | "RUNNING" | "COMPLETED" | "FAILED" | "DEFERRED" | "CANCELLED";
  errorCode: string | null;
  createdAt: ISODateString;
}

export interface EnrollAiNodeResponseDTO {
  nodeId: UUID;
  name: string;
  nodeToken: string;
  createdAt: ISODateString;
}

export interface ClaimedInferenceJobDTO {
  id: UUID;
  householdId: UUID;
  jobType: string;
  inputRef: Record<string, unknown>;
  messages: Array<{ role: "USER" | "ASSISTANT" | "SYSTEM"; content: string }>;
  locale: SupportedLocale;
}

export interface ConsentRecordDTO {
  id: UUID;
  scope: string;
  granted: boolean;
  version: string;
  recordedAt: ISODateString;
  revokedAt: ISODateString | null;
}

export interface MediaAssetDTO {
  id: UUID;
  title: string;
  mimeType: string;
  storageKey: string;
  sizeBytes: number;
  durationMs: number | null;
  createdAt: ISODateString;
}

export type SpotifyMediaType = "track" | "audiobook" | "show" | "episode" | "playlist";

export interface SpotifyStatusDTO {
  configured: boolean;
  oauthReady: boolean;
  market: string;
  supportedTypes: SpotifyMediaType[];
}

export interface SpotifySearchItemDTO {
  id: string;
  type: SpotifyMediaType;
  title: string;
  subtitle: string;
  imageUrl: string | null;
  previewUrl: string | null;
  spotifyUrl: string;
  embedUrl: string;
  durationMs: number | null;
}

export interface RoutineDTO {
  id: UUID;
  name: string;
  scheduleTime: string;
  repeatRule: "Daily" | "Weekdays" | "Weekends" | "Once";
  actionSummary: string;
  isActive: boolean;
  lastRunAt: ISODateString | null;
  createdAt: ISODateString;
}

export interface AuditLogDTO {
  id: UUID;
  actorUserId: UUID | null;
  action: string;
  resource: string;
  resourceId: string | null;
  createdAt: ISODateString;
}

export interface HealthResponseDTO {
  status: "ok" | "degraded" | "error";
  service: "hari-home-ai-backend";
  version: string;
  environment: string;
  timestamp: ISODateString;
  checks?: {
    database?: "up" | "down" | "not_configured";
    redis?: "up" | "down" | "not_configured";
  };
}

/**
 * WebSocket event names shared between backend gateway, PWA, Android, and AI node.
 */
export const WS_EVENTS = {
  // Client <-> Backend
  VOICE_SESSION_START: "voice.session.start",
  VOICE_SESSION_END: "voice.session.end",
  VOICE_STATE_CHANGED: "voice.state.changed",
  MESSAGE_CREATED: "message.created",
  MESSAGE_DELTA: "message.delta",
  AI_NODE_STATUS_UPDATED: "ai.node.status.updated",
  EMERGENCY_EVENT_UPDATED: "emergency.event.updated",
  NOTIFICATION_CREATED: "notification.created",

  // AI Node (outbound-only) <-> Backend
  NODE_HEARTBEAT: "node.heartbeat",
  NODE_JOB_DISPATCH: "node.job.dispatch",
  NODE_JOB_RESULT: "node.job.result",
  NODE_JOB_FAILED: "node.job.failed",
} as const;

export interface AiNodeStatusEventPayload {
  node: AiNodeHealthSnapshot;
  emittedAt: ISODateString;
}
