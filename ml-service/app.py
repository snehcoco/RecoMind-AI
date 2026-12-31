from typing import Optional, List
from fastapi import FastAPI, HTTPException, Query
from pydantic import BaseModel

from models.recommender import (
    content_based_recommend,
    semantic_search,
    popularity_ranked_recommend,
    hybrid_recommend,
    get_product_by_asin
)

app = FastAPI(title="RecoMind AI ML Service", version="1.0.0")


class ProductResult(BaseModel):
    asin: str
    title_original: Optional[str] = None
    title_display: Optional[str] = None
    title_clean: Optional[str] = None
    imgUrl: Optional[str] = None
    productURL: Optional[str] = None
    category_grouped: Optional[str] = None
    stars: Optional[float] = None
    price: Optional[float] = None
    popularity_score: Optional[float] = None
    content_score: Optional[float] = None
    hybrid_score: Optional[float] = None


class SearchResult(BaseModel):
    asin: str
    title_original: Optional[str] = None
    title_display: Optional[str] = None
    title_clean: Optional[str] = None
    imgUrl: Optional[str] = None
    productURL: Optional[str] = None
    category_grouped: Optional[str] = None
    stars: Optional[float] = None
    price: Optional[float] = None
    content_score: Optional[float] = None


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.get("/recommendations/{asin}", response_model=List[ProductResult])
def get_recommendations(
    asin: str,
    top_k: int = Query(10, ge=1, le=50),
    num_candidates: int = Query(200, ge=10, le=1000)
):
    product = get_product_by_asin(asin)
    if product is None:
        raise HTTPException(status_code=404, detail=f"Product with asin '{asin}' not found")

    results = content_based_recommend(asin, top_k=top_k, num_candidates=num_candidates)
    return results


@app.get("/recommendations/{asin}/hybrid", response_model=List[ProductResult])
def get_hybrid_recommendations(
    asin: str,
    top_k: int = Query(10, ge=1, le=50),
    num_candidates: int = Query(50, ge=10, le=500),
    alpha: float = Query(0.7, ge=0.0, le=1.0)
):
    product = get_product_by_asin(asin)
    if product is None:
        raise HTTPException(status_code=404, detail=f"Product with asin '{asin}' not found")

    results = hybrid_recommend(asin, top_k=top_k, num_candidates=num_candidates, alpha=alpha)
    return results


@app.get("/search", response_model=List[SearchResult])
def search_products(
    q: str = Query(..., min_length=1),
    top_k: int = Query(10, ge=1, le=50),
    num_candidates: int = Query(200, ge=10, le=1000)
):
    results = semantic_search(q, top_k=top_k, num_candidates=num_candidates)
    return results


@app.get("/popular", response_model=List[ProductResult])
def get_popular_products(
    category: Optional[str] = Query(None),
    top_k: int = Query(10, ge=1, le=50)
):
    results = popularity_ranked_recommend(category=category, top_k=top_k)
    return results
