import toast from "react-hot-toast";
import {
  User,
  Category,
  Listing,
  SupportTicket,
  ActivityLog,
  Notification,
  DashboardStats,
  Conversation,
  ConversationDetail,
  ChatMessage,
  Story,
  StoryGroup,
  DeviceLogEntry,
  UserVerificationData,
  SecurityAlert,
} from "@/types";

// ============ TRANSPORT ============

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

/**
 * Unified fetch wrapper that understands the standardised API envelope:
 *   { success: true,  data: T }
 *   { success: false, error: "..." }
 *
 * Returns the unwrapped `data` on success. Throws an Error with the
 * server-provided message on failure.
 */
async function fetchAPI<T>(url: string, options?: RequestInit, timeoutMs = 15000): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  let res: Response;
  try {
    res = await fetch(`${BASE_PATH}${url}`, {
      headers: { "Content-Type": "application/json", ...options?.headers },
      ...options,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }

  let body: any;
  try {
    body = await res.json();
  } catch {
    // Response wasn't valid JSON
    if (!res.ok) throw new Error(`Request failed (${res.status})`);
    throw new Error("Invalid response from server");
  }

  // Check for error responses
  if (!res.ok || body.success === false) {
    throw new Error(body.error || `Request failed (${res.status})`);
  }

  // Unwrap { success, data } envelope if present, otherwise pass through raw body.
  // This handles both new standardised APIs and any legacy endpoints.
  if (typeof body === "object" && body !== null && "data" in body && "success" in body) {
    return body.data as T;
  }

  return body as T;
}

function handleError(err: unknown, silent = false): void {
  const msg = err instanceof Error ? err.message : "Something went wrong";
  if (!silent) toast.error(msg);
}

// ============ CLIENT-SIDE CACHE ============

interface ClientCacheEntry<T> {
  data: T;
  expiresAt: number;
}

const clientCache = new Map<string, ClientCacheEntry<any>>();

function getClientCached<T>(key: string): T | null {
  const entry = clientCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    clientCache.delete(key);
    return null;
  }
  return entry.data;
}

function setClientCache<T>(key: string, data: T, ttlMs: number): void {
  clientCache.set(key, { data, expiresAt: Date.now() + ttlMs });
}

// ============ PAGINATION ============

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ============ DEVICE LOGGING ============

export async function logDeviceAction(
  action: string,
  deviceInfo: any,
  extra?: { geoLocation?: any; userId?: string; sessionId?: string }
): Promise<void> {
  try {
    await fetchAPI("/api/device-log", {
      method: "POST",
      body: JSON.stringify({
        action,
        deviceInfo,
        geoLocation: extra?.geoLocation,
        userId: extra?.userId,
        sessionId: extra?.sessionId,
      }),
    });
  } catch {
    // Device logging is best-effort — never block the user
  }
}

// ============ AUTH ============

export async function registerUser(data: {
  name: string;
  email: string;
  phone: string;
  password: string;
}): Promise<User | string> {
  try {
    return await fetchAPI<User>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    });
  } catch (err: any) {
    return err.message || "Registration failed";
  }
}

// ============ USERS ============

export async function getUsers(): Promise<User[]> {
  try {
    const res = await fetchAPI<{ users: User[]; total: number }>("/api/users?limit=100");
    return res.users || [];
  } catch (err) {
    handleError(err);
    return [];
  }
}

export async function getUserById(id: string): Promise<User | undefined> {
  try {
    return await fetchAPI<User>(`/api/users/${id}`);
  } catch (err) {
    handleError(err, true);
    return undefined;
  }
}

export async function updateUser(
  id: string,
  data: Partial<User>
): Promise<User | null> {
  try {
    const user = await fetchAPI<User>(`/api/users/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    toast.success("Profile updated");
    return user;
  } catch (err) {
    handleError(err);
    return null;
  }
}

// ============ CATEGORIES ============

export async function getCategories(): Promise<Category[]> {
  const cached = getClientCached<Category[]>("categories:active");
  if (cached) return cached;
  try {
    const data = await fetchAPI<Category[]>("/api/categories");
    setClientCache("categories:active", data, 5 * 60 * 1000); // 5 min
    return data;
  } catch (err) {
    handleError(err, true);
    return [];
  }
}

export async function getAllCategories(): Promise<Category[]> {
  try {
    return await fetchAPI<Category[]>("/api/categories?all=true");
  } catch (err) {
    handleError(err);
    return [];
  }
}

export async function createCategory(
  data: Omit<Category, "id" | "listingsCount">
): Promise<Category> {
  const cat = await fetchAPI<Category>("/api/categories", {
    method: "POST",
    body: JSON.stringify(data),
  });
  toast.success("Category created");
  return cat;
}

export async function updateCategory(
  id: string,
  data: Partial<Category>
): Promise<Category | null> {
  try {
    const cat = await fetchAPI<Category>(`/api/categories/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    toast.success("Category updated");
    return cat;
  } catch (err) {
    handleError(err);
    return null;
  }
}

export async function deleteCategory(id: string): Promise<boolean> {
  try {
    await fetchAPI(`/api/categories/${id}`, { method: "DELETE" });
    toast.success("Category deleted");
    return true;
  } catch (err) {
    handleError(err);
    return false;
  }
}

// ============ LISTINGS ============

// In-flight request deduplication for listings
const listingInflight = new Map<string, Promise<PaginatedResult<Listing>>>();

export async function getListings(filters?: {
  category?: string;
  search?: string;
  city?: string;
  status?: string;
  sellerId?: string;
  featured?: boolean;
  page?: number;
  limit?: number;
  sort?: string;
  minPrice?: number;
  maxPrice?: number;
  ids?: string[];
  specs?: Record<string, string>;
  listingType?: string;
}): Promise<PaginatedResult<Listing>> {
  const params = new URLSearchParams();
  if (filters?.category) params.set("category", filters.category);
  if (filters?.listingType) params.set("listingType", filters.listingType);
  if (filters?.search) params.set("search", filters.search);
  if (filters?.city) params.set("city", filters.city);
  if (filters?.status) params.set("status", filters.status);
  if (filters?.sellerId) params.set("sellerId", filters.sellerId);
  if (filters?.featured) params.set("featured", "true");
  if (filters?.page) params.set("page", String(filters.page));
  if (filters?.limit) params.set("limit", String(filters.limit));
  if (filters?.sort) params.set("sort", filters.sort);
  if (filters?.minPrice) params.set("minPrice", String(filters.minPrice));
  if (filters?.maxPrice) params.set("maxPrice", String(filters.maxPrice));
  if (filters?.ids?.length) params.set("ids", filters.ids.join(","));
  if (filters?.specs) {
    for (const [k, v] of Object.entries(filters.specs)) {
      if (v) params.set(`specs.${k}`, v);
    }
  }

  const qs = params.toString();
  const cacheKey = `listings:${qs}`;

  // Check client cache (30s TTL)
  const cached = getClientCached<PaginatedResult<Listing>>(cacheKey);
  if (cached) return cached;

  // Deduplicate in-flight requests
  if (listingInflight.has(cacheKey)) return listingInflight.get(cacheKey)!;

  const request = (async () => {
    try {
      const data = await fetchAPI<{
        listings: Listing[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
      }>(`/api/listings${qs ? `?${qs}` : ""}`);

      const result: PaginatedResult<Listing> = {
        items: data.listings,
        total: data.total,
        page: data.page,
        limit: data.limit,
        totalPages: data.totalPages,
      };

      setClientCache(cacheKey, result, 30000); // Cache 30s
      return result;
    } catch (err) {
      handleError(err, true);
      return { items: [], total: 0, page: 1, limit: 20, totalPages: 0 };
    } finally {
      listingInflight.delete(cacheKey);
    }
  })();

  listingInflight.set(cacheKey, request);
  return request;
}

/** Convenience: get all listings (admin) */
export async function getAllListings(): Promise<Listing[]> {
  try {
    const data = await fetchAPI<{ listings: Listing[] }>(
      "/api/listings?all=true&limit=100"
    );
    return data.listings;
  } catch (err) {
    handleError(err);
    return [];
  }
}

export async function getListingById(
  id: string
): Promise<Listing | undefined> {
  try {
    // No client cache — response varies by auth state (phone visibility)
    const listing = await fetchAPI<Listing>(`/api/listings/${id}`);
    return listing;
  } catch (err) {
    handleError(err, true);
    return undefined;
  }
}

export async function createListing(data: any): Promise<Listing> {
  const listing = await fetchAPI<Listing>("/api/listings", {
    method: "POST",
    body: JSON.stringify(data),
  });
  toast.success(
    listing.status === "active"
      ? "Listing created and is now live!"
      : "Listing submitted! It will go live after admin review."
  );
  return listing;
}

export async function updateListing(
  id: string,
  data: Partial<Listing>
): Promise<Listing | null> {
  try {
    const listing = await fetchAPI<Listing>(`/api/listings/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    toast.success("Listing updated");
    return listing;
  } catch (err) {
    handleError(err);
    return null;
  }
}

export async function deleteListing(id: string): Promise<boolean> {
  try {
    await fetchAPI(`/api/listings/${id}`, { method: "DELETE" });
    toast.success("Listing deleted");
    return true;
  } catch (err) {
    handleError(err);
    return false;
  }
}

// ============ REPORTS ============

export async function reportListing(
  id: string,
  reason: string,
  details?: string
): Promise<boolean> {
  try {
    await fetchAPI(`/api/listings/${id}/report`, {
      method: "POST",
      body: JSON.stringify({ reason, details }),
    });
    return true;
  } catch (err) {
    handleError(err);
    return false;
  }
}

// ============ FAVORITES ============

export async function getFavoriteIds(): Promise<string[]> {
  try {
    const data = await fetchAPI<{ favoriteIds: string[] }>("/api/favorites");
    return data.favoriteIds;
  } catch (err) {
    handleError(err, true);
    return [];
  }
}

export async function toggleFavorite(
  listingId: string
): Promise<{ favorited: boolean } | null> {
  try {
    return await fetchAPI<{ favorited: boolean; listingId: string }>(
      "/api/favorites",
      { method: "POST", body: JSON.stringify({ listingId }) }
    );
  } catch (err) {
    handleError(err);
    return null;
  }
}

// ============ STATS ============

export async function getDashboardStats(): Promise<DashboardStats> {
  try {
    return await fetchAPI<DashboardStats>("/api/stats");
  } catch (err) {
    handleError(err, true);
    return {
      totalListings: 0,
      activeListings: 0,
      totalUsers: 0,
      totalCategories: 0,
      pendingListings: 0,
      totalViews: 0,
      todayListings: 0,
      todayUsers: 0,
      verifiedUsers: 0,
      unverifiedUsers: 0,
      todayMessages: 0,
      openTickets: 0,
      rejectedListings: 0,
      soldListings: 0,
    };
  }
}

// ============ ACTIVITY LOGS ============

export async function getActivityLogs(): Promise<ActivityLog[]> {
  try {
    return await fetchAPI<ActivityLog[]>("/api/logs");
  } catch (err) {
    handleError(err);
    return [];
  }
}

export async function addActivityLog(
  log: Omit<ActivityLog, "id" | "createdAt">
): Promise<void> {
  try {
    await fetchAPI("/api/logs", {
      method: "POST",
      body: JSON.stringify(log),
    });
  } catch (err) {
    handleError(err, true);
  }
}

// ============ SUPPORT ============

export async function getSupportTickets(
  userId?: string
): Promise<SupportTicket[]> {
  const qs = userId ? `?userId=${userId}` : "";
  try {
    const data = await fetchAPI<{ tickets: SupportTicket[] } | SupportTicket[]>(
      `/api/support${qs}`
    );
    // Handle both paginated and non-paginated response shapes
    return Array.isArray(data) ? data : (data.tickets || []);
  } catch (err) {
    handleError(err);
    return [];
  }
}

export async function createSupportTicket(data: {
  subject: string;
  message: string;
}): Promise<SupportTicket> {
  const ticket = await fetchAPI<SupportTicket>("/api/support", {
    method: "POST",
    body: JSON.stringify(data),
  });
  toast.success("Support ticket submitted");
  return ticket;
}

export async function replySupportTicket(
  id: string,
  reply: string
): Promise<SupportTicket | null> {
  try {
    const ticket = await fetchAPI<SupportTicket>(`/api/support/${id}/reply`, {
      method: "POST",
      body: JSON.stringify({ reply }),
    });
    toast.success("Reply sent");
    return ticket;
  } catch (err) {
    handleError(err);
    return null;
  }
}

// ============ NOTIFICATIONS ============

export async function getNotifications(): Promise<Notification[]> {
  try {
    return await fetchAPI<Notification[]>("/api/notifications");
  } catch (err) {
    handleError(err, true);
    return [];
  }
}

export async function markNotificationRead(id: string): Promise<void> {
  try {
    await fetchAPI(`/api/notifications/${id}`, { method: "PUT" });
  } catch (err) {
    handleError(err, true);
  }
}

// ============ CONVERSATIONS / CHAT ============

export async function getConversations(): Promise<Conversation[]> {
  try {
    return await fetchAPI<Conversation[]>("/api/conversations");
  } catch (err) {
    handleError(err, true);
    return [];
  }
}

export async function startConversation(data: {
  listingId: string;
  listingTitle: string;
  sellerId: string;
  sellerName: string;
  message: string;
}): Promise<Conversation | null> {
  try {
    const conv = await fetchAPI<Conversation>("/api/conversations", {
      method: "POST",
      body: JSON.stringify(data),
    });
    return conv;
  } catch (err) {
    handleError(err);
    return null;
  }
}

export async function getConversationMessages(
  id: string
): Promise<ConversationDetail | null> {
  try {
    return await fetchAPI<ConversationDetail>(
      `/api/conversations/${id}/messages`
    );
  } catch (err) {
    handleError(err, true);
    return null;
  }
}

export async function sendMessage(
  conversationId: string,
  text: string
): Promise<ChatMessage | null> {
  try {
    return await fetchAPI<ChatMessage>(
      `/api/conversations/${conversationId}/messages`,
      {
        method: "POST",
        body: JSON.stringify({ text }),
      }
    );
  } catch (err) {
    handleError(err);
    return null;
  }
}

export async function sendImageMessage(
  conversationId: string,
  imageBase64: string,
  caption?: string
): Promise<ChatMessage | null> {
  try {
    return await fetchAPI<ChatMessage>(
      `/api/conversations/${conversationId}/messages`,
      {
        method: "POST",
        body: JSON.stringify({ type: "image", image: imageBase64, text: caption || "" }),
      }
    );
  } catch (err) {
    handleError(err);
    return null;
  }
}

export async function deleteConversation(conversationId: string): Promise<boolean> {
  try {
    await fetchAPI(`/api/conversations/${conversationId}/delete`, { method: "POST" });
    return true;
  } catch (err) {
    handleError(err);
    return false;
  }
}

export async function deleteMessage(
  conversationId: string,
  messageId: string
): Promise<boolean> {
  try {
    await fetchAPI(`/api/conversations/${conversationId}/messages/${messageId}`, {
      method: "DELETE",
    });
    return true;
  } catch (err) {
    handleError(err);
    return false;
  }
}

// ============ STORIES ============

export async function getStories(): Promise<StoryGroup[]> {
  try {
    return await fetchAPI<StoryGroup[]>("/api/stories");
  } catch (err) {
    handleError(err, true);
    return [];
  }
}

export async function getMyStories(): Promise<Story[]> {
  try {
    return await fetchAPI<Story[]>("/api/stories/me");
  } catch (err) {
    handleError(err, true);
    return [];
  }
}

export async function createStory(data: {
  image: string;
  text?: string;
  textPosition?: string;
  textColor?: string;
  listingId?: string;
  listingTitle?: string;
}): Promise<Story> {
  const story = await fetchAPI<Story>("/api/stories", {
    method: "POST",
    body: JSON.stringify(data),
  }, 30000); // 30s timeout — story images can be large
  toast.success("Story posted!");
  return story;
}

export async function viewStory(storyId: string): Promise<void> {
  try {
    await fetchAPI(`/api/stories/${storyId}/view`, { method: "POST" });
  } catch (err) {
    handleError(err, true);
  }
}

export async function deleteStory(storyId: string): Promise<boolean> {
  try {
    await fetchAPI(`/api/stories/${storyId}`, { method: "DELETE" });
    toast.success("Story deleted");
    return true;
  } catch (err) {
    handleError(err);
    return false;
  }
}

// ============ ADMIN: DEVICE LOGS ============

export async function getAdminDeviceLogs(params?: {
  userId?: string;
  ip?: string;
  fingerprint?: string;
  action?: string;
  limit?: number;
}): Promise<DeviceLogEntry[]> {
  const qs = new URLSearchParams();
  if (params?.userId) qs.set("userId", params.userId);
  if (params?.ip) qs.set("ip", params.ip);
  if (params?.fingerprint) qs.set("fingerprint", params.fingerprint);
  if (params?.action) qs.set("action", params.action);
  if (params?.limit) qs.set("limit", String(params.limit));
  const q = qs.toString();
  try {
    return await fetchAPI<DeviceLogEntry[]>(
      `/api/admin/device-logs${q ? `?${q}` : ""}`
    );
  } catch (err) {
    handleError(err, true);
    return [];
  }
}

export async function getAdminSecurityAlerts(): Promise<SecurityAlert[]> {
  try {
    return await fetchAPI<SecurityAlert[]>("/api/admin/dashboard/alerts");
  } catch (err) {
    handleError(err, true);
    return [];
  }
}

// ============ ADMIN: REPORTS ============

export async function getReports(status?: string): Promise<{ reports: any[]; total: number }> {
  const qs = status ? `?status=${status}` : "";
  try {
    return await fetchAPI<{ reports: any[]; total: number }>(`/api/reports${qs}`);
  } catch (err) {
    handleError(err, true);
    return { reports: [], total: 0 };
  }
}

export async function updateReportStatus(id: string, status: "reviewed" | "dismissed"): Promise<any | null> {
  try {
    return await fetchAPI<any>(`/api/reports/${id}`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    });
  } catch (err) {
    handleError(err);
    return null;
  }
}

// ============ ADMIN: FULL USER PROFILE ============

export async function getAdminUserFull(
  userId: string
): Promise<any | null> {
  try {
    return await fetchAPI<any>(`/api/admin/users/${userId}/full`);
  } catch (err) {
    handleError(err);
    return null;
  }
}

// ============ ADMIN: USER DOSSIER ============

export async function getAdminUserDossier(
  userId: string
): Promise<any | null> {
  try {
    return await fetchAPI<any>(`/api/admin/users/${userId}/dossier`);
  } catch (err) {
    handleError(err);
    return null;
  }
}

export async function performAdminUserAction(
  userId: string,
  action: string,
  extra: Record<string, any> = {}
): Promise<any | null> {
  try {
    return await fetchAPI<any>(`/api/admin/users/${userId}/actions`, {
      method: "POST",
      body: JSON.stringify({ action, ...extra }),
    });
  } catch (err) {
    handleError(err);
    return null;
  }
}

// ============ VERIFICATION ============

export async function submitVerification(data: {
  idType: string;
  idFrontImage: string;
  idBackImage?: string;
  idNumber?: string;
  selfieImage?: string;
  deviceInfo?: any;
  geoLocation?: any;
}): Promise<UserVerificationData | null> {
  try {
    const result = await fetchAPI<UserVerificationData>(
      "/api/verification/submit",
      {
        method: "POST",
        body: JSON.stringify(data),
      }
    );
    toast.success("Verification submitted successfully");
    return result;
  } catch (err) {
    handleError(err);
    return null;
  }
}

export async function getVerificationStatus(): Promise<UserVerificationData | null> {
  try {
    return await fetchAPI<UserVerificationData>("/api/verification/status");
  } catch (err) {
    handleError(err, true);
    return null;
  }
}

export async function getVerificationQueue(): Promise<
  (UserVerificationData & { userName?: string; userEmail?: string })[]
> {
  try {
    return await fetchAPI<any[]>("/api/verification/queue");
  } catch (err) {
    handleError(err);
    return [];
  }
}

export async function reviewVerification(
  userId: string,
  data: { status: "approved" | "rejected"; rejectionReason?: string; adminNotes?: string }
): Promise<UserVerificationData | null> {
  try {
    const result = await fetchAPI<UserVerificationData>(
      `/api/verification/${userId}/review`,
      {
        method: "POST",
        body: JSON.stringify(data),
      }
    );
    toast.success(
      data.status === "approved"
        ? "Verification approved"
        : "Verification rejected"
    );
    return result;
  } catch (err) {
    handleError(err);
    return null;
  }
}
