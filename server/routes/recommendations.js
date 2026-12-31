const express = require("express");
const mlService = require("../config/mlService");

const router = express.Router();

function handleMlError(error, res) {
  if (error.response) {
    return res.status(error.response.status).json(error.response.data);
  }
  return res.status(502).json({ error: "ML service is unavailable" });
}

router.get("/products/:asin/similar", async (req, res) => {
  try {
    const { asin } = req.params;
    const topK = parseInt(req.query.top_k, 10) || 10;
    const numCandidates = parseInt(req.query.num_candidates, 10) || 200;

    const results = await mlService.getContentRecommendations(asin, topK, numCandidates);
    res.json({ asin, results });
  } catch (error) {
    handleMlError(error, res);
  }
});

router.get("/products/:asin/hybrid", async (req, res) => {
  try {
    const { asin } = req.params;
    const topK = parseInt(req.query.top_k, 10) || 10;
    const numCandidates = parseInt(req.query.num_candidates, 10) || 50;
    const alpha = parseFloat(req.query.alpha) || 0.7;

    const results = await mlService.getHybridRecommendations(asin, topK, numCandidates, alpha);
    res.json({ asin, results });
  } catch (error) {
    handleMlError(error, res);
  }
});

router.get("/search", async (req, res) => {
  try {
    const query = req.query.q;
    if (!query) {
      return res.status(400).json({ error: "Query parameter 'q' is required" });
    }

    const topK = parseInt(req.query.top_k, 10) || 10;
    const numCandidates = parseInt(req.query.num_candidates, 10) || 200;

    const results = await mlService.searchProducts(query, topK, numCandidates);
    res.json({ query, results });
  } catch (error) {
    handleMlError(error, res);
  }
});

router.get("/popular", async (req, res) => {
  try {
    const category = req.query.category;
    const topK = parseInt(req.query.top_k, 10) || 10;

    const results = await mlService.getPopularProducts(category, topK);
    res.json({ category: category || null, results });
  } catch (error) {
    handleMlError(error, res);
  }
});

module.exports = router;
