import AsyncStorage from "@react-native-async-storage/async-storage";

const BASE = process.env.EXPO_PUBLIC_BACKEND_URL || "";

const TOKEN_KEY = "tringo-token";

export async function setToken(t: string | null) {
  if (t) await AsyncStorage.setItem(TOKEN_KEY, t);
  else await AsyncStorage.removeItem(TOKEN_KEY);
}
export async function getToken() {
  return AsyncStorage.getItem(TOKEN_KEY);
}

async function request<T = any>(path: string, opts: RequestInit = {}): Promise<T> {
  const token = await getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(opts.headers as Record<string, string>),
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}/api${path}`, { ...opts, headers });
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const j = await res.json();
      msg = j.detail || msg;
    } catch {}
    throw new Error(msg);
  }
  if (res.status === 204) return undefined as unknown as T;
  return (await res.json()) as T;
}

export const api = {
  requestOtp: (phone: string) => request("/auth/request-otp", { method: "POST", body: JSON.stringify({ phone }) }),
  verifyOtp: (phone: string, otp: string) => request("/auth/verify-otp", { method: "POST", body: JSON.stringify({ phone, otp }) }),
  onboarding: (name: string, role: string) => request("/auth/onboarding", { method: "POST", body: JSON.stringify({ name, role }) }),
  me: () => request("/auth/me"),
  updateProfile: (data: any) => request("/auth/profile", { method: "PATCH", body: JSON.stringify(data) }),

  dashboard: () => request("/dashboard"),

  listComplaints: (status?: string) => request(`/complaints${status ? `?status=${encodeURIComponent(status)}` : ""}`),
  getComplaint: (id: string) => request(`/complaints/${id}`),
  createComplaint: (data: any) => request("/complaints", { method: "POST", body: JSON.stringify(data) }),
  addMessage: (id: string, message: string) => request(`/complaints/${id}/messages`, { method: "POST", body: JSON.stringify({ message }) }),
  advanceComplaint: (id: string) => request(`/complaints/${id}/advance`, { method: "POST" }),

  amenities: () => request("/amenities"),
  createBooking: (data: any) => request("/bookings", { method: "POST", body: JSON.stringify(data) }),
  listBookings: () => request("/bookings"),

  createVisitor: (data: any) => request("/visitors", { method: "POST", body: JSON.stringify(data) }),
  listVisitors: () => request("/visitors"),

  listPayments: () => request("/payments"),
  pay: (id: string) => request(`/payments/${id}/pay`, { method: "POST" }),
  seedDemoPayments: () => request("/seed-demo-payments", { method: "POST" }),

  listAnnouncements: () => request("/announcements"),
  listPosts: () => request("/posts"),
  createPost: (data: any) => request("/posts", { method: "POST", body: JSON.stringify(data) }),
  likePost: (id: string) => request(`/posts/${id}/like`, { method: "POST" }),
  commentPost: (id: string, content: string) => request(`/posts/${id}/comment`, { method: "POST", body: JSON.stringify({ content }) }),
  votePost: (id: string, idx: number) => request(`/posts/${id}/vote`, { method: "POST", body: JSON.stringify({ option_index: idx }) }),

  listListings: (category?: string) => request(`/listings${category ? `?category=${category}` : ""}`),
  createListing: (data: any) => request("/listings", { method: "POST", body: JSON.stringify(data) }),

  ask: (question: string) => request("/ask", { method: "POST", body: JSON.stringify({ question }) }),
};
