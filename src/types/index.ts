export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  password?: string;
  avatar?: string;
  role: "admin" | "user";
  language: "en" | "hi";
  isVerified: boolean;
  isBlocked?: boolean;
  blockedAt?: string;
  blockedReason?: string;
  location?: {
    latitude?: number;
    longitude?: number;
    city?: string;
    area?: string;
    pincode?: string;
    lastUpdated?: string;
    isInServiceArea?: boolean;
  };
  verificationStatus?: "none" | "pending" | "approved" | "rejected";
  trustScore?: number;
  lastLoginAt?: string;
  lastLoginIP?: string;
  lastLoginDevice?: string;
  loginCount?: number;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  nameHi: string;
  slug: string;
  icon: string;
  description: string;
  listingsCount: number;
  isActive: boolean;
  order?: number;
}

export interface Listing {
  id: string;
  title: string;
  description: string;
  price: number;
  priceType: "fixed" | "negotiable" | "monthly" | "yearly";
  listingType?: "sell" | "rent" | "hire" | "free" | "wanted";
  category: string;
  categorySlug: string;
  subcategory?: string;
  images: string[];
  thumbnail?: string;
  location: {
    city: string;
    area: string;
    pincode: string;
  };
  specs: Record<string, string>;
  seller: {
    id: string;
    name: string;
    avatar?: string;
    isVerified: boolean;
    phone: string;
  };
  contactPhone?: string;
  contactName?: string;
  useAccountPhone?: boolean;
  contactWhatsApp?: string;
  showPhoneOnListing?: boolean;
  status: "active" | "pending" | "rejected" | "sold" | "expired";
  rejectionReason?: string;
  isFeatured: boolean;
  featuredAt?: string;
  featuredBy?: string;
  views: number;
  favorites: number;
  submissionMeta?: {
    ipAddress?: string;
    deviceFingerprint?: string;
    geoLatitude?: number;
    geoLongitude?: number;
    geoCity?: string;
    userAgent?: string;
  };
  statusHistory?: {
    status: string;
    changedBy?: string;
    changedAt: string;
    reason?: string;
  }[];
  createdAt: string;
  updatedAt: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  subject: string;
  message: string;
  status: "open" | "replied" | "closed";
  adminReply?: string;
  replies?: {
    adminId: string;
    adminName: string;
    reply: string;
    repliedAt: string;
  }[];
  createdAt: string;
  repliedAt?: string;
}

export interface ActivityLog {
  id: string;
  action: string;
  entity: string;
  entityName: string;
  details: string;
  performedBy: string;
  createdAt: string;
}

export interface DashboardStats {
  totalListings: number;
  activeListings: number;
  totalUsers: number;
  totalCategories: number;
  pendingListings: number;
  totalViews: number;
  todayListings: number;
  todayUsers: number;
  verifiedUsers: number;
  unverifiedUsers: number;
  todayMessages: number;
  openTickets: number;
  rejectedListings: number;
  soldListings: number;
}

export interface DeviceLogEntry {
  id: string;
  userId: string;
  sessionId: string;
  action: string;
  ipAddress: string;
  ipCity?: string;
  ipRegion?: string;
  ipCountry?: string;
  userAgent: string;
  browserName?: string;
  browserVersion?: string;
  osName?: string;
  osVersion?: string;
  deviceType?: string;
  deviceVendor?: string;
  deviceModel?: string;
  screenWidth?: number;
  screenHeight?: number;
  geoLatitude?: number;
  geoLongitude?: number;
  geoCity?: string;
  geoArea?: string;
  fingerprint?: string;
  connectionType?: string;
  timezone?: string;
  language?: string;
  createdAt: string;
}

export interface UserVerificationData {
  id: string;
  userId: string;
  idType?: string;
  idFrontImage?: string;
  idBackImage?: string;
  idNumber?: string;
  selfieImage?: string;
  addressProofType?: string;
  addressProofImage?: string;
  status: "pending" | "approved" | "rejected" | "expired";
  reviewedBy?: string;
  reviewedAt?: string;
  rejectionReason?: string;
  adminNotes?: string;
  trustScore: number;
  submissionIP?: string;
  submissionLocation?: {
    latitude?: number;
    longitude?: number;
    city?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface SecurityAlert {
  id: string;
  type: "failed_login" | "suspicious_ip" | "bulk_listing" | "new_device" | "vpn_detected";
  message: string;
  userId?: string;
  userName?: string;
  ipAddress?: string;
  severity: "low" | "medium" | "high";
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: "listing_approved" | "listing_rejected" | "new_message" | "system";
  message: string;
  read: boolean;
  createdAt: string;
}

export interface ChatMessage {
  _id?: string;
  senderId: string;
  senderName: string;
  text: string;
  type?: "text" | "image" | "system";
  image?: string;
  fullImage?: string;
  status?: "sent" | "delivered" | "read";
  readAt?: string;
  createdAt: string;
}

export interface Conversation {
  id: string;
  listingId: string;
  listingTitle: string;
  listingImage?: string;
  listingPrice?: number;
  listingContactPhone?: string;
  listingContactWhatsApp?: string;
  listingContactName?: string;
  showPhoneInChat?: boolean;
  participants: string[];
  participantNames: Record<string, string>;
  lastMessage: string;
  lastMessageAt: string;
  lastMessageSenderId?: string;
  lastMessageType?: string;
  unreadCount: number;
  otherUser?: {
    _id: string;
    name: string;
    avatar?: string;
    lastActiveAt?: string;
    phone?: string;
  } | null;
  createdAt: string;
}

export interface ConversationDetail {
  id: string;
  listingId: string;
  listingTitle: string;
  listingImage?: string;
  listingPrice?: number;
  participants: string[];
  participantNames: Record<string, string>;
  messages: ChatMessage[];
  hasMore?: boolean;
  totalMessages?: number;
}

export interface Story {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  image: string;
  text?: string;
  textPosition?: "top" | "center" | "bottom";
  textColor?: string;
  listingId?: string;
  listingTitle?: string;
  viewers: string[];
  viewCount: number;
  expiresAt: string;
  createdAt: string;
}

export interface StoryGroup {
  userId: string;
  userName: string;
  userAvatar?: string;
  stories: Story[];
  hasUnviewed: boolean;
}
