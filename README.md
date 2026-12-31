# RecoMind AI

RecoMind AI is an AI-based product discovery and recommendation platform that helps users find products from an Amazon product catalog using natural language search.

Users can explore popular products, view product details, and discover similar products through semantic search and recommendation techniques.

## Features

- **Semantic Search:** Find products using natural language queries.
- **Product Discovery:** Browse popular products and explore product ratings, images, and prices.
- **Similar Product Recommendations:** Discover products related to a selected product.
- **Hybrid Recommendations:** Combine content similarity and product popularity for better recommendations.
- **User Authentication:** Register, log in, and manage user sessions.
- **Price Conversion:** Display product prices in INR using live USD to INR exchange rates.

## Tech Stack

| Component | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript, CSS |
| Backend | Node.js, Express.js |
| ML Service | Python, FastAPI |
| Embeddings | Sentence Transformers |
| Embedding Model | all-MiniLM-L6-v2 |
| Database | MongoDB Atlas |
| Vector Search | MongoDB Atlas Vector Search |
| Authentication | JWT, bcrypt |
| Exchange Rates | Frankfurter API |

## Recommendation Algorithms

### Semantic search and content similarity

The importer builds embedding text from each product’s cleaned title and grouped category, then encodes it with `all-MiniLM-L6-v2`. Search queries are embedded with the same model and matched against product embeddings using MongoDB Atlas Vector Search.

### Popularity and hybrid ranking

The importer calculates `popularity_score` from normalized review count (`reviews_log`), rating (`stars`), and recent purchases (`boughtInLastMonth`), weighted 0.5, 0.3, and 0.2 respectively. Hybrid recommendations combine the vector-search content score and this popularity score:

```text
Hybrid Score = alpha * Content Score + (1 - alpha) * Popularity Score
```

The default `alpha` is `0.7`. This is not collaborative filtering: product clicks, purchases by individual users, and user preferences are not currently used to rank results. Accounts provide authentication only.

## How It Works

1. Product information is processed and converted into vector embeddings using Sentence Transformers.
2. The embeddings and product details are stored in MongoDB Atlas.
3. Users enter natural language queries through the React frontend.
4. The backend communicates with the Python ML service to retrieve relevant products using vector similarity search.
5. Recommendations are ranked using content similarity and product popularity.
6. Users can explore product details and discover similar products.

## Project Structure

```text
RecoMind-AI/
├── client/             # React frontend
├── server/             # Express backend and authentication
├── ml-service/         # Python ML and recommendation service
│   ├── data/           # Product dataset
│   ├── embeddings/     # Embedding generation utilities
│   ├── models/         # Recommendation algorithms
│   ├── preprocessing/  # Data preprocessing
│   ├── tests/          # Python tests
│   ├── app.py          # FastAPI application
│   └── generate_embeddings.py
└── v1-basic-recommender/ # Original TF-IDF recommender
```

## Getting Started

### Prerequisites

- Python 3.10+
- Node.js 18+
- MongoDB Atlas account
- Prepared Amazon product dataset

### 1. Clone the Repository

```bash
git clone <repository-url>
cd RecoMind-AI
```

### 2. Start the ML Service

Configure the MongoDB connection and other settings in `ml-service/.env`.

Install dependencies:

```bash
cd ml-service
python -m venv .venv
```

Activate the environment and install requirements:

```powershell
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Generate embeddings and upload products to MongoDB:

```bash
python generate_embeddings.py
```

Start the service:

```bash
python -m uvicorn app:app --reload --port 8000
```

### 3. Start the Backend

Configure `server/.env` with the MongoDB connection, JWT secret, and ML service URL.

```bash
cd server
npm install
npm run dev
```

### 4. Start the Frontend

Open another terminal:

```bash
cd client
npm install
npm run dev
```

Open the application at:

`http://localhost:5173`

Make sure all three services are running.

## Recommendation Approach

RecoMind AI uses a combination of:

- **Semantic Similarity:** Sentence Transformer embeddings capture the meaning of product descriptions and search queries.
- **Content-Based Filtering:** Finds products with similar characteristics and descriptions.
- **Popularity-Based Ranking:** Considers product ratings, review counts, and recent purchase information.
- **Hybrid Ranking:** Combines content similarity and popularity to rank recommendations.

The current recommendation system uses product catalog information and aggregate popularity rather than individual user browsing or purchase history.

## Current Limitations

- Recommendations are based on product content and catalog popularity, not personalized user activity.
- Product prices depend on the availability of stored price information and exchange-rate data.
- The product dataset must be prepared separately before generating embeddings.

## Future Improvements

- Personalized recommendations based on user interactions.
- Improved semantic search and ranking.
- Integration of additional product categories.
- More advanced recommendation techniques.

