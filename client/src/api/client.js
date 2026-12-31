import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export async function registerUser(name, email, password) {
  const response = await apiClient.post("/api/auth/register", { name, email, password });
  return response.data;
}

export async function loginUser(email, password) {
  const response = await apiClient.post("/api/auth/login", { email, password });
  return response.data;
}

export async function getCurrentUser() {
  const response = await apiClient.get("/api/auth/me");
  return response.data;
}

export async function searchProducts(query, topK = 10) {
  const response = await apiClient.get("/api/search", {
    params: { q: query, top_k: topK },
    timeout: 65000
  });
  return response.data;
}

export async function getUsdToInrRate({ signal } = {}) {
  const response = await axios.get("https://api.frankfurter.dev/v1/latest", {
    params: { base: "USD", symbols: "INR" },
    signal,
    timeout: 15000
  });
  const rate = Number(response.data?.rates?.INR);

  if (!Number.isFinite(rate) || rate <= 0 || !response.data?.date) {
    throw new Error("The exchange rate response was invalid.");
  }

  return { rate, date: response.data.date };
}

export async function getPopularProducts(category, topK = 10) {
  const response = await apiClient.get("/api/popular", {
    params: { category, top_k: topK }
  });
  return response.data;
}

export async function getSimilarProducts(asin, topK = 10) {
  const response = await apiClient.get(`/api/products/${asin}/similar`, {
    params: { top_k: topK }
  });
  return response.data;
}

export async function getHybridRecommendations(asin, topK = 10, alpha = 0.7) {
  const response = await apiClient.get(`/api/products/${asin}/hybrid`, {
    params: { top_k: topK, alpha }
  });
  return response.data;
}

export default apiClient;
