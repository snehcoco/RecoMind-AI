import os
from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv()

MONGODB_URI = os.getenv("MONGODB_URI")
DB_NAME = os.getenv("DB_NAME", "recomind_ai")
COLLECTION_NAME = os.getenv("COLLECTION_NAME", "products")
VECTOR_INDEX_NAME = os.getenv("VECTOR_INDEX_NAME", "product_vector_index")
EMBEDDING_MODEL_NAME = os.getenv("EMBEDDING_MODEL_NAME", "all-MiniLM-L6-v2")

_client = None


def get_client():
    global _client
    if _client is None:
        if not MONGODB_URI:
            raise RuntimeError("MONGODB_URI is not set. Add it to your .env file.")
        _client = MongoClient(MONGODB_URI, serverSelectionTimeoutMS=30000)
    return _client


def get_collection():
    client = get_client()
    db = client[DB_NAME]
    return db[COLLECTION_NAME]
