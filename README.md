# RecoMind AI

RecoMind AI is a product-discovery web app. Search the Amazon product catalog with natural language, browse popular products, and open a product to see its image, price, listing link, and similar recommendations.

The current app uses React, an Express API, a Python FastAPI recommendation service, and MongoDB Atlas Vector Search. Product prices are converted from USD to INR using the latest rate returned by Frankfurter.

## Features

- **Semantic search:** Find products from a natural-language query using Sentence Transformer embeddings.
- **Product discovery:** Browse popular products, sort by rating, and view product images, ratings, and prices.
- **Product details:** Open a product in the app to see its image, details, Amazon listing link, and similar products.
- **Similar products:** Retrieve related products using MongoDB Atlas Vector Search.
- **Hybrid ranking:** Rank similar products using content similarity and a catalog popularity score.
- **Accounts:** Register, sign in, and sign out using JWT-based authentication.
- **INR prices:** Convert stored USD prices using the latest USD/INR rate from Frankfurter. The rate date is shown in the app.
- **Price handling:** Zero or invalid prices display as “Price unavailable” rather than ₹0.

## Tech Stack

| Component | Technologies |
|---|---|
| Frontend | React 18, Vite, JavaScript, CSS |
| API backend | Node.js, Express, Axios |
| ML service | Python, FastAPI, Sentence Transformers |
| Embedding model | `all-MiniLM-L6-v2` |
| Data store and vector search | MongoDB Atlas |
| Authentication | JWT, bcrypt |
| Exchange rates | Frankfurter API |

## System Architecture

```text
React + Vite (5173)
       |
       v
Express API (5000) ---------> MongoDB (users)
       |
       v
FastAPI ML service (8000)
       |
       v
MongoDB Atlas (products + embeddings + Vector Search)
```

The React app calls Express for search, popular products, recommendations, and authentication. Express proxies product requests to FastAPI and stores user accounts in MongoDB. The ML service reads product records and embeddings from MongoDB Atlas.

## Recommendation Algorithms

### Semantic search and content similarity

The importer builds embedding text from each product’s cleaned title and grouped category, then encodes it with `all-MiniLM-L6-v2`. Search queries are embedded with the same model and matched against product embeddings using MongoDB Atlas Vector Search.

### Popularity and hybrid ranking

The importer calculates `popularity_score` from normalized review count (`reviews_log`), rating (`stars`), and recent purchases (`boughtInLastMonth`), weighted 0.5, 0.3, and 0.2 respectively. Hybrid recommendations combine the vector-search content score and this popularity score:

```text
Hybrid Score = alpha * Content Score + (1 - alpha) * Popularity Score
```

The default `alpha` is `0.7`. This is not collaborative filtering: product clicks, purchases by individual users, and user preferences are not currently used to rank results. Accounts provide authentication only.

## Dataset

The importer reads the prepared CSV at `ml-service/data/amazon_products_cleaned.csv`. It expects these fields:

| Field | Used for |
|---|---|
| `asin` | Product identifier |
| `title_original`, `title_display`, `title_clean` | Product details, display, and embedding text |
| `imgUrl`, `productURL` | Product image and listing link |
| `category_grouped` | Embedding text and category filtering |
| `stars`, `reviews`, `reviews_log`, `boughtInLastMonth` | Product metadata and popularity score |
| `price` | Price shown in the app; stored as USD |

The raw and cleaned datasets are local files and are excluded from Git. The repository includes utility functions in `ml-service/preprocessing/clean.py`, but does not provide a one-command raw-to-cleaned-data pipeline. Prepare the cleaned CSV at the path above before running the importer. `generate_embeddings.py` uses a deterministic sample of up to 20,000 rows by default, generates embeddings, upserts products into MongoDB, and requests creation of the vector index.

The running app reads products from MongoDB; it does not load a Parquet file. You do not need to upload `amazon_products_embeddings.parquet`.

## Project Structure

```text
RecoMind-AI/
├── client/                         # React + Vite frontend
├── server/                         # Express API and authentication
├── ml-service/
│   ├── data/                       # Local CSV data (not tracked by Git)
│   ├── embeddings/                 # Sentence Transformer helpers
│   ├── models/                     # Search and recommendation logic
│   ├── preprocessing/              # Dataset/embedding text helpers
│   ├── tests/                      # Python tests
│   ├── app.py                      # FastAPI routes
│   └── generate_embeddings.py      # MongoDB ingestion and index setup
└── v1-basic-recommender/            # Separate original TF-IDF baseline
```

## Setup

### Prerequisites

- Python 3.10 or later
- Node.js 18 or later and npm
- A MongoDB Atlas cluster with Atlas Vector Search support
- The cleaned product CSV described above
- Internet access for the embedding model download and live exchange-rate lookup

### 1. Configure the ML service

From the repository root, create `ml-service/.env`:

```text
MONGODB_URI=<your MongoDB Atlas connection string>
DB_NAME=recomind_ai
COLLECTION_NAME=products
VECTOR_INDEX_NAME=product_vector_index
EMBEDDING_MODEL_NAME=all-MiniLM-L6-v2
```

Replace the placeholder with your Atlas URI. Put `amazon_products_cleaned.csv` in `ml-service/data/`.

Install dependencies and ingest the products:

```powershell
cd ml-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python generate_embeddings.py
```

The Atlas Vector Search index must become queryable before search and recommendations will work. The script reports the index status when it waits for readiness.

Start the ML API in this terminal:

```powershell
python -m uvicorn app:app --reload --host 127.0.0.1 --port 8000
```

FastAPI docs: `http://127.0.0.1:8000/docs`.

If the MongoDB product collection already contains the required product fields, embeddings, and vector index, skip the ingestion step.

### 2. Configure and start Express

Create `server/.env`:

```text
PORT=5000
MONGODB_URI=<your MongoDB Atlas connection string>
JWT_SECRET=<a long random secret>
ML_SERVICE_URL=http://127.0.0.1:8000
```

In a second terminal:

```powershell
cd server
npm ci
npm run dev
```

### 3. Start the React frontend

In a third terminal:

```powershell
cd client
npm ci
npm run dev
```

Open `http://localhost:5173`. The frontend uses `http://localhost:5000` by default. To override it, set `VITE_API_BASE_URL` in `client/.env`.

Keep the ML service and Express running while using the frontend. The `.env` files and local dataset files are ignored by Git; never commit credentials.

## API

| Service | Method and path | Purpose |
|---|---|---|
| Express | `GET /health` | Express health check |
| Express | `GET /api/search?q=<query>&top_k=12` | Semantic product search |
| Express | `GET /api/popular?top_k=12` | Popular products |
| Express | `GET /api/products/:asin/similar` | Content-similar products |
| Express | `GET /api/products/:asin/hybrid` | Hybrid recommendations |
| Express | `POST /api/auth/register` | Register |
| Express | `POST /api/auth/login` | Sign in |
| Express | `GET /api/auth/me` | Get the authenticated user |
| FastAPI | `GET /health`, `/search`, `/popular`, `/recommendations/{asin}` | ML service routes |
| FastAPI | `GET /recommendations/{asin}/hybrid` | Hybrid recommendations |

## Validation

Build the frontend:

```powershell
cd client
npm run build
```

Run the recommender regression test:

```powershell
cd ml-service
python -m unittest discover -s tests -p "test_recommender.py"
```

## Current Limitations

- Recommendations use catalog content and aggregate popularity; individual user activity is not used for personalization.
- Live USD/INR conversion requires access to Frankfurter. If the rate request fails, the app reports the issue and shows stored prices in USD.
- A product with a missing or non-positive stored price is labeled “Price unavailable”; the app does not invent a replacement price.
- The original TF-IDF implementation in `v1-basic-recommender/` is a separate baseline and is not part of the current React/API runtime.
