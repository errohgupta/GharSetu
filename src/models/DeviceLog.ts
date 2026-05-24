import mongoose, { Schema, Document, Model } from "mongoose";

export interface IDeviceLog extends Document {
  userId: string;
  sessionId: string;
  action:
    | "register"
    | "login"
    | "login_failed"
    | "logout"
    | "listing_create"
    | "listing_update"
    | "listing_delete"
    | "message_send"
    | "profile_update"
    | "verification_submit"
    | "password_change"
    | "suspicious_activity"
    | "page_visit";

  // Network
  ipAddress: string;
  ipCity?: string;
  ipRegion?: string;
  ipCountry?: string;
  ipISP?: string;
  connectionType?: string;
  connectionDownlink?: number;
  connectionRTT?: number;

  // Device
  userAgent: string;
  browserName?: string;
  browserVersion?: string;
  osName?: string;
  osVersion?: string;
  deviceType?: string;
  deviceVendor?: string;
  deviceModel?: string;

  // Screen
  screenWidth?: number;
  screenHeight?: number;
  screenColorDepth?: number;
  screenPixelRatio?: number;
  viewportWidth?: number;
  viewportHeight?: number;
  touchSupport?: boolean;
  maxTouchPoints?: number;

  // Hardware
  hardwareConcurrency?: number;
  deviceMemory?: number;
  gpuRenderer?: string;
  gpuVendor?: string;

  // Battery
  batteryLevel?: number;
  batteryCharging?: boolean;

  // Geolocation
  geoLatitude?: number;
  geoLongitude?: number;
  geoAccuracy?: number;
  geoCity?: string;
  geoArea?: string;
  geoPincode?: string;
  geoTimestamp?: Date;

  // Browser
  language?: string;
  languages?: string[];
  timezone?: string;
  timezoneOffset?: number;
  cookiesEnabled?: boolean;
  doNotTrack?: string;
  platform?: string;

  // Fingerprints
  canvasFingerprint?: string;
  webglFingerprint?: string;
  audioFingerprint?: string;

  // Features
  pdfViewerEnabled?: boolean;
  webRTCEnabled?: boolean;
  webGLEnabled?: boolean;

  // Referrer
  referrer?: string;
  pageUrl?: string;

  // Permissions
  permissions?: {
    geolocation?: string;
    camera?: string;
    microphone?: string;
    notifications?: string;
  };

  // Composite fingerprint
  fingerprint?: string;

  createdAt: Date;
}

const DeviceLogSchema = new Schema<IDeviceLog>(
  {
    userId: { type: String, required: true, index: true },
    sessionId: { type: String, required: true },
    action: {
      type: String,
      required: true,
      enum: [
        "register",
        "login",
        "login_failed",
        "logout",
        "listing_create",
        "listing_update",
        "listing_delete",
        "message_send",
        "profile_update",
        "verification_submit",
        "password_change",
        "suspicious_activity",
        "page_visit",
      ],
    },

    // Network
    ipAddress: { type: String, required: true },
    ipCity: { type: String },
    ipRegion: { type: String },
    ipCountry: { type: String },
    ipISP: { type: String },
    connectionType: { type: String },
    connectionDownlink: { type: Number },
    connectionRTT: { type: Number },

    // Device
    userAgent: { type: String, required: true },
    browserName: { type: String },
    browserVersion: { type: String },
    osName: { type: String },
    osVersion: { type: String },
    deviceType: { type: String },
    deviceVendor: { type: String },
    deviceModel: { type: String },

    // Screen
    screenWidth: { type: Number },
    screenHeight: { type: Number },
    screenColorDepth: { type: Number },
    screenPixelRatio: { type: Number },
    viewportWidth: { type: Number },
    viewportHeight: { type: Number },
    touchSupport: { type: Boolean },
    maxTouchPoints: { type: Number },

    // Hardware
    hardwareConcurrency: { type: Number },
    deviceMemory: { type: Number },
    gpuRenderer: { type: String },
    gpuVendor: { type: String },

    // Battery
    batteryLevel: { type: Number },
    batteryCharging: { type: Boolean },

    // Geolocation
    geoLatitude: { type: Number },
    geoLongitude: { type: Number },
    geoAccuracy: { type: Number },
    geoCity: { type: String },
    geoArea: { type: String },
    geoPincode: { type: String },
    geoTimestamp: { type: Date },

    // Browser
    language: { type: String },
    languages: [{ type: String }],
    timezone: { type: String },
    timezoneOffset: { type: Number },
    cookiesEnabled: { type: Boolean },
    doNotTrack: { type: String },
    platform: { type: String },

    // Fingerprints
    canvasFingerprint: { type: String },
    webglFingerprint: { type: String },
    audioFingerprint: { type: String },

    // Features
    pdfViewerEnabled: { type: Boolean },
    webRTCEnabled: { type: Boolean },
    webGLEnabled: { type: Boolean },

    // Referrer
    referrer: { type: String },
    pageUrl: { type: String },

    // Permissions
    permissions: {
      geolocation: { type: String },
      camera: { type: String },
      microphone: { type: String },
      notifications: { type: String },
    },

    // Composite fingerprint
    fingerprint: { type: String, index: true },

    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

// Indexes
DeviceLogSchema.index({ userId: 1, createdAt: -1 });
DeviceLogSchema.index({ ipAddress: 1, createdAt: -1 });
DeviceLogSchema.index({ action: 1, createdAt: -1 });
DeviceLogSchema.index({ createdAt: -1 });

// TTL: auto-delete logs older than 180 days
DeviceLogSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 180 * 24 * 60 * 60 }
);

export const DeviceLog: Model<IDeviceLog> =
  mongoose.models.DeviceLog ||
  mongoose.model<IDeviceLog>("DeviceLog", DeviceLogSchema);
