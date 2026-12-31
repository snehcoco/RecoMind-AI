from config import get_collection, VECTOR_INDEX_NAME
from embeddings.embedder import generate_embedding

PROJECTION_FIELDS = {
    "_id": 0,
    "asin": 1,
    "title_original": 1,
    "title_display": 1,
    "title_clean": 1,
    "imgUrl": 1,
    "productURL": 1,
    "category_grouped": 1,
    "stars": 1,
    "price": 1,
    "popularity_score": 1
}


def get_product_by_asin(asin):
    collection = get_collection()
    return collection.find_one({"asin": asin})


def vector_search_by_embedding(query_embedding, top_k=10, num_candidates=200, exclude_asin=None):
    collection = get_collection()
    result_limit = top_k + 1 if exclude_asin else top_k

    pipeline = [
        {
            "$vectorSearch": {
                "index": VECTOR_INDEX_NAME,
                "path": "embedding",
                "queryVector": query_embedding,
                "numCandidates": max(num_candidates, result_limit),
                "limit": result_limit
            }
        },
        {
            "$project": {
                **PROJECTION_FIELDS,
                "content_score": {"$meta": "vectorSearchScore"}
            }
        }
    ]

    results = list(collection.aggregate(pipeline))

    if exclude_asin:
        results = [doc for doc in results if doc["asin"] != exclude_asin][:top_k]

    return results


def content_based_recommend(asin, top_k=10, num_candidates=200):
    product = get_product_by_asin(asin)
    if product is None or "embedding" not in product:
        return []

    return vector_search_by_embedding(
        query_embedding=product["embedding"],
        top_k=top_k,
        num_candidates=num_candidates,
        exclude_asin=asin
    )


def semantic_search(query_text, top_k=10, num_candidates=200):
    query_embedding = generate_embedding(query_text)
    return vector_search_by_embedding(
        query_embedding=query_embedding,
        top_k=top_k,
        num_candidates=num_candidates
    )


def popularity_ranked_recommend(category=None, top_k=10):
    collection = get_collection()
    query = {}
    if category:
        query["category_grouped"] = category

    cursor = collection.find(query, PROJECTION_FIELDS).sort("popularity_score", -1).limit(top_k)
    return list(cursor)


def hybrid_recommend(asin, top_k=10, num_candidates=50, alpha=0.7):
    product = get_product_by_asin(asin)
    if product is None or "embedding" not in product:
        return []

    candidates = vector_search_by_embedding(
        query_embedding=product["embedding"],
        top_k=num_candidates,
        num_candidates=num_candidates,
        exclude_asin=asin
    )

    for doc in candidates:
        popularity_score = doc.get("popularity_score") or 0
        doc["hybrid_score"] = alpha * doc["content_score"] + (1 - alpha) * popularity_score

    candidates.sort(key=lambda doc: doc["hybrid_score"], reverse=True)
    return candidates[:top_k]
