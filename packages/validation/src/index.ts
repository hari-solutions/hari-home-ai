import { z } from "zod";

export const uuidSchema = z.string().uuid();

export const supportedLocaleSchema = z.enum(["en-IN", "gu-IN", "hi-IN"]);

export const householdRoleSchema = z.enum(["OWNER", "ADMIN", "ADULT", "CHILD", "GUEST"]);

export const devicePlatformSchema = z.enum(["ANDROID", "PWA_DESKTOP", "PWA_MOBILE", "AI_NODE"]);

export const inferenceJobPolicySchema = z.enum(["REJECT_WHEN_OFFLINE", "DEFER_WHEN_OFFLINE"]);

export const paginationQuerySchema = z.object({
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

export const registerRequestSchema = z.object({
  email: z.string().email().max(255).toLowerCase(),
  password: z.string().min(12).max(128),
  displayName: z.string().trim().min(1).max(80),
  householdName: z.string().trim().min(1).max(80).optional(),
  preferredLocale: supportedLocaleSchema.default("en-IN"),
});

export const loginRequestSchema = z.object({
  email: z.string().email().max(255).toLowerCase(),
  password: z.string().min(1).max(128),
  deviceName: z.string().trim().min(1).max(80).optional(),
  platform: devicePlatformSchema.default("PWA_DESKTOP"),
});

export const createHouseholdSchema = z.object({
  name: z.string().trim().min(1).max(80),
  defaultLocale: supportedLocaleSchema.default("en-IN"),
  timezone: z.string().trim().min(1).max(64).default("Asia/Kolkata"),
});

export const createConversationSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  locale: supportedLocaleSchema.default("en-IN"),
});

export const createMessageSchema = z.object({
  content: z.string().trim().min(1).max(8000),
  locale: supportedLocaleSchema.default("en-IN"),
  policy: inferenceJobPolicySchema.default("REJECT_WHEN_OFFLINE"),
});

export const createEmergencyContactSchema = z.object({
  name: z.string().trim().min(1).max(80),
  relationship: z.string().trim().min(1).max(60),
  phoneE164: z.string().regex(/^\+[1-9]\d{6,14}$/, "Must be a valid E.164 phone number"),
  priority: z.number().int().min(1).max(10).default(1),
});

export const updateVoiceSettingsSchema = z.object({
  preferredLocale: supportedLocaleSchema.optional(),
  wakeWordEnabled: z.boolean().optional(),
  speechRate: z.number().min(0.5).max(2.0).optional(),
  voiceProfile: z.string().trim().min(1).max(64).optional(),
});

export const refreshRequestSchema = z.object({
  refreshToken: z.string().min(20).max(2048).optional(),
});

export const uuidParamSchema = z.object({
  id: uuidSchema,
});

export const householdIdParamSchema = z.object({
  householdId: uuidSchema,
});

export const deviceIdParamSchema = z.object({
  deviceId: uuidSchema,
});

export const conversationIdParamSchema = z.object({
  conversationId: uuidSchema,
});

export const memoryIdParamSchema = z.object({
  memoryId: uuidSchema,
});

export const contactIdParamSchema = z.object({
  contactId: uuidSchema,
});

export const eventIdParamSchema = z.object({
  eventId: uuidSchema,
});

export const notificationIdParamSchema = z.object({
  notificationId: uuidSchema,
});

export const createMemoryItemSchema = z.object({
  scope: z.enum(["household", "personal"]).default("household"),
  key: z.string().trim().min(1).max(120),
  value: z.string().trim().min(1).max(4000),
  expiresAt: z.string().datetime().optional(),
});

export const updateEmergencyContactSchema = createEmergencyContactSchema.partial();

export const createEmergencyEventSchema = z.object({
  payload: z.record(z.unknown()).default({}),
});

export const updateEmergencyEventSchema = z.object({
  status: z.enum(["ACKNOWLEDGED", "RESOLVED", "CANCELLED"]),
});

export const pushSubscriptionSchema = z.object({
  endpoint: z.string().url().max(2048),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
});

export const aiNodeHeartbeatSchema = z.object({
  nodeId: uuidSchema,
  status: z.enum(["ONLINE", "OFFLINE", "DEGRADED", "MAINTENANCE"]),
  capabilities: z.object({
    llm: z.boolean(),
    stt: z.boolean(),
    tts: z.boolean(),
    wakeWord: z.boolean(),
  }),
  models: z
    .object({
      llm: z.string().max(120).optional(),
      stt: z.string().max(120).optional(),
      tts: z.string().max(120).optional(),
    })
    .default({}),
  metrics: z
    .object({
      gpuMemoryUsedMb: z.number().nonnegative().optional(),
      gpuMemoryTotalMb: z.number().nonnegative().optional(),
      activeJobs: z.number().int().nonnegative().optional(),
    })
    .default({}),
});

export const createInferenceJobSchema = z.object({
  jobType: z.enum(["LLM_CHAT", "STT", "TTS"]),
  policy: inferenceJobPolicySchema.default("REJECT_WHEN_OFFLINE"),
  inputRef: z.record(z.unknown()).default({}),
});

export const enrollAiNodeSchema = z.object({
  name: z.string().trim().min(1).max(80),
});

export const jobIdParamSchema = z.object({
  jobId: uuidSchema,
});

export const completeInferenceJobSchema = z.object({
  status: z.enum(["COMPLETED", "FAILED"]),
  assistantText: z.string().trim().min(1).max(16000).optional(),
  errorCode: z.string().trim().min(1).max(64).optional(),
  resultRef: z.record(z.unknown()).optional(),
});

export const updateProfileSchema = z.object({
  displayName: z.string().trim().min(1).max(80).optional(),
  preferredLocale: supportedLocaleSchema.optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(12).max(128),
});

export const recordConsentSchema = z.object({
  scope: z.enum(["voice_processing", "memory_storage", "emergency_alerts", "push_notifications"]),
  granted: z.boolean(),
  version: z.string().trim().min(1).max(32).default("1.0"),
});

export const addHouseholdMemberSchema = z.object({
  email: z.string().email().max(255).toLowerCase(),
  role: z.enum(["ADMIN", "ADULT", "CHILD", "GUEST"]).default("ADULT"),
  nickname: z.string().trim().min(1).max(60).optional(),
});

export const memberIdParamSchema = z.object({
  householdId: uuidSchema,
  memberId: uuidSchema,
});

export const switchHouseholdSchema = z.object({
  householdId: uuidSchema,
});

export const createMediaAssetSchema = z.object({
  title: z.string().trim().min(1).max(160),
  mimeType: z.string().trim().min(3).max(100).default("audio/mpeg"),
  storageKey: z.string().trim().min(1).max(1024),
  sizeBytes: z.number().int().nonnegative().default(0),
  durationMs: z.number().int().nonnegative().optional(),
});

export const assetIdParamSchema = z.object({
  assetId: uuidSchema,
});

export const spotifySearchQuerySchema = z.object({
  q: z.string().trim().min(1).max(160),
  type: z.enum(["track", "audiobook", "show", "episode", "playlist"]).default("track"),
  limit: z.coerce.number().int().min(1).max(20).default(10),
});

export const routineIdParamSchema = z.object({
  routineId: uuidSchema,
});

export const createRoutineSchema = z.object({
  name: z.string().trim().min(1).max(120),
  scheduleTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM 24-hour format"),
  repeatRule: z.enum(["Daily", "Weekdays", "Weekends", "Once"]).default("Daily"),
  actionSummary: z.string().trim().min(1).max(240).default("Voice reminder"),
});

export const updateRoutineSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  scheduleTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional(),
  repeatRule: z.enum(["Daily", "Weekdays", "Weekends", "Once"]).optional(),
  actionSummary: z.string().trim().min(1).max(240).optional(),
  isActive: z.boolean().optional(),
});

export const backendEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "staging", "production"]).default("development"),
  APP_ENV: z.enum(["development", "staging", "production"]).default("development"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),
  BACKEND_HOST: z.string().default("0.0.0.0"),
  BACKEND_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  CORS_ALLOWED_ORIGINS: z.string().default("http://localhost:3000"),
  COOKIE_SECRET: z.string().min(32),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().min(60).max(3600).default(900),
  JWT_REFRESH_TTL_SECONDS: z.coerce.number().int().min(3600).default(2592000),
  ENCRYPTION_MASTER_KEY_BASE64: z.string().min(40),
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),
  AI_NODE_HEARTBEAT_TIMEOUT_SECONDS: z.coerce.number().int().min(10).max(300).default(45),
  AI_CLOUD_PROVIDER: z.enum(["auto", "openai", "gemini", "none"]).default("auto"),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().default("gpt-4o-mini"),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default("gemini-2.5-flash"),
  SPOTIFY_CLIENT_ID: z.string().optional(),
  SPOTIFY_CLIENT_SECRET: z.string().optional(),
  SPOTIFY_REDIRECT_URI: z.string().optional(),
});

export type RegisterRequest = z.infer<typeof registerRequestSchema>;
export type LoginRequest = z.infer<typeof loginRequestSchema>;
export type RefreshRequest = z.infer<typeof refreshRequestSchema>;
export type CreateHouseholdRequest = z.infer<typeof createHouseholdSchema>;
export type CreateConversationRequest = z.infer<typeof createConversationSchema>;
export type CreateMessageRequest = z.infer<typeof createMessageSchema>;
export type CreateEmergencyContactRequest = z.infer<typeof createEmergencyContactSchema>;
export type UpdateVoiceSettingsRequest = z.infer<typeof updateVoiceSettingsSchema>;
export type BackendEnv = z.infer<typeof backendEnvSchema>;
