import time
import pandas as pd
from pymongo import UpdateOne
from pymongo.operations import SearchIndexModel

from config import get_collection, VECTOR_INDEX_NAME
from embeddings.embedder import generate_embeddings_batch, get_embedding_dimension
from preprocessing.clean import build_embedding_text

CLEANED_DATA_PATH = "data/amazon_products_cleaned.csv"
SAMPLE_SIZE = 20000
BATCH_SIZE = 128
UPSERT_BATCH_SIZE = 200


def normalize(series):
    min_val = series.min()
    max_val = series.max()
    if max_val == min_val:
        return series * 0
    return (series - min_val) / (max_val - min_val)


def compute_popularity_score(df):
    df["popularity_score"] = (
        0.5 * normalize(df["reviews_log"])
        + 0.3 * normalize(df["stars"])
        + 0.2 * normalize(df["boughtInLastMonth"])
    )
    return df


def load_cleaned_dataset(path=CLEANED_DATA_PATH, sample_size=SAMPLE_SIZE):
    df = pd.read_csv(path, low_memory=False)
    if sample_size and sample_size < len(df):
        df = df.sample(n=sample_size, random_state=42).reset_index(drop=True)
    return df


def prepare_records(df):
    df = compute_popularity_score(df)
    df["category_grouped"] = df["category_grouped"].astype(str)
    df["embedding_text"] = df.apply(build_embedding_text, axis=1)

    texts = df["embedding_text"].tolist()
    embeddings = generate_embeddings_batch(texts, batch_size=BATCH_SIZE, show_progress_bar=True)
    df["embedding"] = embeddings.tolist()

    fields = [
        "asin", "title_original", "title_display", "title_clean",
        "imgUrl", "productURL",
        "category_grouped", "stars", "price",
        "reviews", "reviews_log", "boughtInLastMonth", "popularity_score", "embedding"
    ]
    return df[fields].to_dict("records")


def upsert_products(records, batch_size=UPSERT_BATCH_SIZE):
    collection = get_collection()

    for start in range(0, len(records), batch_size):
        batch = records[start:start + batch_size]
        operations = [
            UpdateOne({"asin": record["asin"]}, {"$set": record}, upsert=True)
            for record in batch
        ]
        collection.bulk_write(operations)
        print(f"Upserted {min(start + batch_size, len(records))}/{len(records)}")

    print("Total documents in collection:", collection.count_documents({}))


def ensure_vector_index():
    collection = get_collection()
    embedding_dim = get_embedding_dimension()

    existing_indexes = [idx["name"] for idx in collection.list_search_indexes()]
    if VECTOR_INDEX_NAME in existing_indexes:
        print("Vector index already exists:", VECTOR_INDEX_NAME)
        return

    search_index_model = SearchIndexModel(
        definition={
            "fields": [
                {
                    "type": "vector",
                    "path": "embedding",
                    "numDimensions": embedding_dim,
                    "similarity": "cosine"
                }
            ]
        },
        name=VECTOR_INDEX_NAME,
        type="vectorSearch"
    )
    collection.create_search_index(model=search_index_model)
    print("Vector search index creation requested:", VECTOR_INDEX_NAME)


def wait_for_index_ready(timeout_seconds=180, poll_seconds=10):
    collection = get_collection()
    elapsed = 0

    while elapsed < timeout_seconds:
        indexes = list(collection.list_search_indexes(VECTOR_INDEX_NAME))
        if indexes:
            status = indexes[0].get("status")
            queryable = indexes[0].get("queryable")
            print(f"[{elapsed}s] status={status} queryable={queryable}")
            if status == "READY" and queryable:
                return True
        time.sleep(poll_seconds)
        elapsed += poll_seconds

    return False


def main():
    print("Loading cleaned dataset")
    df = load_cleaned_dataset()
    print("Dataset shape:", df.shape)

    print("Generating embeddings and preparing records")
    records = prepare_records(df)

    print("Upserting records into MongoDB")
    upsert_products(records)

    print("Ensuring vector search index exists")
    ensure_vector_index()

    print("Waiting for index to become ready")
    is_ready = wait_for_index_ready()
    print("Index ready:", is_ready)


if __name__ == "__main__":
    main()
