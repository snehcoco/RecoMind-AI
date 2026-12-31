const axios = require("axios");

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || "http://127.0.0.1:8000";

const mlClient = axios.create({
  baseURL: ML_SERVICE_URL,
  timeout: 10000
});

async function getContentRecommendations(asin, topK = 10, numCandidates = 200) {
  const response = await mlClient.get(`/recommendations/${asin}`, {
    params: { top_k: topK, num_candidates: numCandidates }
  });
  return response.data;
}

async function getHybridRecommendations(asin, topK = 10, numCandidates = 50, alpha = 0.7) {
  const response = await mlClient.get(`/recommendations/${asin}/hybrid`, {
    params: { top_k: topK, num_candidates: numCandidates, alpha }
  });
  return response.data;
}

async function searchProducts(query, topK = 10, numCandidates = 200) {
  const response = await mlClient.get("/search", {
    params: { q: query, top_k: topK, num_candidates: numCandidates },
    timeout: 60000
  });
  return response.data;
}

async function getPopularProducts(category, topK = 10) {
  const params = { top_k: topK };
  if (category) {
    params.category = category;
  }
  const response = await mlClient.get("/popular", { params });
  return response.data;
}

module.exports = {
  getContentRecommendations,
  getHybridRecommendations,
  searchProducts,
  getPopularProducts
};
