import axios from "axios";

const API_BASE_URL = "http://localhost:8000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
});

// Request Interceptor to add JWT
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("access_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export const authService = {
  login: async (email: string, password: string) => {
    const response = await api.post("/auth/login", { email, password });
    if (response.data.access_token) {
      localStorage.setItem("access_token", response.data.access_token);
    }
    return response.data;
  },
  register: async (data: any) => {
    const response = await api.post("/auth/register", data);
    return response.data;
  },
  getMe: async () => {
    const response = await api.get("/auth/me");
    return response.data;
  },
  logout: () => {
    localStorage.removeItem("access_token");
  },
};

export const itemService = {
  getItems: async (filters: { q?: string; status?: string; category_id?: number; building_id?: number; sort?: string; limit?: number; offset?: number } = {}) => {
    const params = new URLSearchParams();
    if (filters.q) params.append("q", filters.q);
    if (filters.status) params.append("status", filters.status);
    if (filters.category_id) params.append("category_id", String(filters.category_id));
    if (filters.building_id) params.append("building_id", String(filters.building_id));
    if (filters.sort) params.append("sort", filters.sort);
    if (filters.limit) params.append("limit", String(filters.limit));
    if (filters.offset) params.append("offset", String(filters.offset));
    const response = await api.get(`/items?${params.toString()}`);
    return response.data;
  },
  getMyItems: async () => {
    const response = await api.get("/items/mine");
    return response.data;
  },
  getItem: async (id: number) => {
    const response = await api.get(`/items/${id}`);
    return response.data;
  },
  createItem: async (data: any) => {
    const response = await api.post("/items", data);
    return response.data;
  },
  updateItem: async (id: number, data: any) => {
    const response = await api.put(`/items/${id}`, data);
    return response.data;
  },
  deleteItem: async (id: number) => {
    const response = await api.delete(`/items/${id}`);
    return response.data;
  },
  uploadPhoto: async (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    const response = await api.post("/items/upload", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },
  getMatches: async (id: number) => {
    const response = await api.get(`/items/${id}/matches`);
    return response.data;
  },
};

export const claimService = {
  getClaims: async (status?: string) => {
    const url = status ? `/claims?status=${status}` : "/claims";
    const response = await api.get(url);
    return response.data;
  },
  getClaimsForReview: async (status?: string) => {
    const url = status ? `/claims/review?status=${status}` : "/claims/review";
    const response = await api.get(url);
    return response.data;
  },
  getClaim: async (id: number) => {
    const response = await api.get(`/claims/${id}`);
    return response.data;
  },
  createClaim: async (itemId: number, data: any) => {
    const response = await api.post(`/claims?item_id=${itemId}`, data);
    return response.data;
  },
  uploadEvidence: async (claimId: number, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    const response = await api.post(`/claims/${claimId}/evidence`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  },
  downloadEvidence: async (evidenceId: number, fileName: string) => {
    const response = await api.get(`/claims/evidence/${evidenceId}`, { responseType: "blob" });
    const url = window.URL.createObjectURL(response.data);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
  },
  updateClaim: async (claimId: number, data: { status: string; rejection_reason?: string }) => {
    const response = await api.put(`/claims/${claimId}`, data);
    return response.data;
  },
  markReturned: async (claimId: number) => {
    const response = await api.post(`/claims/${claimId}/return`);
    return response.data;
  },
};

export const userService = {
  getUsers: async () => {
    const response = await api.get("/users");
    return response.data;
  },
  updateUserStatus: async (userId: number, status: string, role?: string) => {
    const response = await api.put(`/users/${userId}/status`, { status, role });
    return response.data;
  },
  getNotifications: async () => {
    const response = await api.get("/users/notifications");
    return response.data;
  },
  markNotificationRead: async (notifId: number) => {
    const response = await api.put(`/users/notifications/${notifId}/read`);
    return response.data;
  },
  getAuditLogs: async () => {
    const response = await api.get("/users/audit-logs");
    return response.data;
  },
};

export const metadataService = {
  getCategories: async () => {
    const response = await api.get("/categories");
    return response.data;
  },
  getBuildings: async () => {
    const response = await api.get("/buildings");
    return response.data;
  },
  createCategory: async (data: any) => {
    const response = await api.post("/categories", data);
    return response.data;
  },
  createBuilding: async (data: any) => {
    const response = await api.post("/buildings", data);
    return response.data;
  },
};

export const analyticsService = {
  getPublicStats: async () => {
    const response = await api.get("/analytics/public-stats");
    return response.data;
  },
  getStats: async () => {
    const response = await api.get("/analytics/stats");
    return response.data;
  },
  getMyStats: async () => {
    const response = await api.get("/analytics/my-stats");
    return response.data;
  },
  getCategoryChart: async () => {
    const response = await api.get("/analytics/charts/category");
    return response.data;
  },
  getBuildingChart: async () => {
    const response = await api.get("/analytics/charts/building");
    return response.data;
  },
  getMonthlyChart: async () => {
    const response = await api.get("/analytics/charts/monthly-reports");
    return response.data;
  },
  getClaimSuccessChart: async () => {
    const response = await api.get("/analytics/charts/claim-success");
    return response.data;
  },
};

export const reportService = {
  getPdfReportUrl: () => {
    // Return direct download url that embeds the authentication token in a query param
    // or we can download it as blob using axios.
    return `${API_BASE_URL}/reports/pdf`;
  },
  downloadPdfReport: async () => {
    const response = await api.get("/reports/pdf", { responseType: "blob" });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "lost_found_report.pdf");
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
};

export default api;
