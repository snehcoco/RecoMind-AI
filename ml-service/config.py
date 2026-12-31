import os
from importlib import import_module
from typing import Any

from dotenv import load_dotenv

load_dotenv()

MONGODB_URI = os.getenv("MONGODB_URI")
DB_NAME = os.getenv("DB_NAME", "recomind_ai")
COLLECTION_NAME = os.getenv("COLLECTION_NAME", "products")
VECTOR_INDEX_NAME = os.getenv("VECTOR_INDEX_NAME", "product_vector_index")
EMBEDDING_MODEL_NAME = os.getenv("EMBEDDING_MODEL_NAME", "all-MiniLM-L6-v2")

_client: Any | None = None


def get_client() -> Any:
    """Create and cache the MongoDB client."""
    global _client

    if _client is None:
        if not MONGODB_URI:
            raise RuntimeError(
                "MONGODB_URI is not set. Add it to your .env file."
            )

        try:
            mongo_client = import_module("pymongo").MongoClient
        except ImportError as exc:
            raise RuntimeError(
                "PyMongo is not installed. Install it with 'pip install pymongo'."
            ) from exc

        _client = mongo_client(
            MONGODB_URI,
            serverSelectionTimeoutMS=30000,
        )

    return _client


def get_collection() -> Any:
    """Return the configured MongoDB products collection."""
    client = get_client()
    database = client[DB_NAME]
    return database[COLLECTION_NAME]
