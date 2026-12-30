# RecoMind AI - Hybrid Product Recommendation System

RecoMind AI is an AI-powered product recommendation platform designed to improve product discovery through semantic search, machine learning, and personalized recommendations.

The project evolves from an initial content-based recommendation system using TF-IDF and cosine similarity into an advanced recommendation platform incorporating NLP embeddings, vector search, and hybrid recommendation techniques.

Using Amazon product data, RecoMind AI aims to understand product similarities beyond exact keyword matching and provide relevant recommendations based on product attributes and user preferences.

## Features

- **Semantic Product Search:** Discover products using natural language queries and semantic similarity.
- **Embedding-Based Recommendations:** Generate product embeddings using Sentence Transformers to identify semantically similar products.
- **Vector Similarity Search:** Store and retrieve product embeddings using MongoDB Atlas Vector Search.
- **Content-Based Recommendations:** Recommend products based on their titles, categories, and available attributes.
- **Personalized Recommendations:** Incorporate user interactions, ratings, and preferences.
- **Hybrid Recommendation Engine:** Combine content-based and collaborative filtering techniques.
- **Similar Products:** Discover relevant alternatives to selected products.
- **Recommendation Explanations:** Provide insights into why particular products are recommended.
- **Recommendation Evaluation:** Evaluate recommendation quality using metrics such as Precision@K, Recall@K, and NDCG@K.

## Tech Stack

| Component | Technologies |
|---|---|
| Frontend | React, JavaScript, HTML, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB |
| Machine Learning | Python, Pandas, NumPy, Scikit-learn |
| NLP | Sentence Transformers, `all-MiniLM-L6-v2` |
| Vector Search | MongoDB Atlas Vector Search |
| ML API | FastAPI |
| Authentication | JWT, bcrypt |
| Version Control | Git, GitHub |

## System Architecture

```text
                      React Frontend
                            |
                            v
                    Node.js + Express
                            |
                 +----------+----------+
                 |                     |
                 v                     v
              MongoDB           Python ML Service
           Product Database          FastAPI
                 |                     |
                 |              +------+------+
                 |              |             |
                 |              v             v
                 |        Embedding Model  Recommendation
                 |              |             Engine
                 +--------------+-------------+
                                |
                                v
                     MongoDB Atlas Vector Search
                                |
                                v
                      Ranked Recommendations
```

The React frontend communicates with the Express backend, which manages application requests, authentication, product information, and user interactions.

The Python ML service handles data preprocessing, embedding generation, semantic similarity search, and recommendation logic. MongoDB stores product information and supports vector search for retrieving relevant products.

## Recommendation Algorithms

### 1. Semantic Content-Based Filtering

Product titles and available product attributes are combined into a text representation.

A Sentence Transformer converts the combined text into dense numerical embeddings that capture semantic meaning.

The system uses vector similarity search to retrieve products with similar embeddings.

Unlike traditional keyword-based approaches, semantic embeddings can identify related products even when their descriptions use different words.

**Embedding Model:** `all-MiniLM-L6-v2`

### 2. Collaborative Filtering

Collaborative filtering uses user-item interaction data to identify patterns in user preferences.

Potential interaction signals include:

- Product ratings
- Product clicks
- Wishlist additions
- Purchase history

The model can identify users with similar preferences and recommend products based on their interactions.

Possible approaches include item-based collaborative filtering and matrix factorization.

### 3. Hybrid Recommendation

The hybrid recommendation engine combines semantic content similarity with collaborative filtering.

A weighted ranking approach can be used:

```text
Hybrid Score =
    alpha * Content Score
    + (1 - alpha) * Collaborative Score
```

The weighting parameter can be tuned using validation data.

Fallback strategies can also be implemented for new users and products with insufficient interaction history.

## Dataset

The project uses an Amazon product dataset containing approximately 358 MB of product information.

The dataset includes the following attributes:

| Column | Description |
|---|---|
| `asin` | Unique Amazon product identifier |
| `title` | Product title |
| `imgUrl` | Product image URL |
| `productURL` | Product page URL |
| `stars` | Product rating |
| `reviews` | Number of reviews |
| `price` | Current product price |
| `listPrice` | Original listed price |
| `category_id` | Product category identifier |
| `isBestSeller` | Best-seller indicator |
| `boughtInLastMonth` | Number of purchases in the previous month |

The product titles and available attributes are used to generate semantic embeddings.

Product ratings, prices, categories, and popularity indicators can also contribute to recommendation ranking.

**Note:** The dataset contains aggregate product information rather than individual user-item interaction records. Additional interaction data will be required to implement and evaluate genuine collaborative filtering.

### Dataset Availability

The original dataset is not included in this repository because of its large file size.

Place the downloaded dataset locally as:

```text
amazon_products.csv
```

The dataset is excluded from Git tracking through `.gitignore`.

## Project Structure

```text
RecoMind-AI/
│
├── client/                         # React frontend
│
├── server/                         # Node.js + Express backend
│
├── ml-service/                     # Python ML service
│   ├── embeddings/                 # Embedding-related components
│   ├── models/                     # Recommendation models
│   ├── preprocessing/              # Data preprocessing
│   ├── app.py                      # FastAPI application
│   ├── generate_embeddings.py      # Product embedding generation
│   ├── recommendation.py           # Recommendation logic
│   └── requirements.txt            # Python dependencies
│
├── v1-basic-recommender/            # Original recommendation system
│   └── product_recommender.py      # TF-IDF + cosine similarity
│
├── README.md
└── .gitignore
```

## Installation and Setup

### Prerequisites

- Python 3.10 or later
- Node.js and npm
- MongoDB Atlas account
- Git

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd RecoMind-AI
```

### 2. Set Up the Python ML Service

Navigate to the ML service directory:

```bash
cd ml-service
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate the virtual environment.

**Windows:**

```bash
venv\Scripts\activate
```

**macOS/Linux:**

```bash
source venv/bin/activate
```

Install the dependencies:

```bash
pip install -r requirements.txt
```

### 3. Generate Product Embeddings

Ensure the Amazon dataset is available locally.

Run:

```bash
python generate_embeddings.py
```

This process generates semantic embeddings from the available product information.

### 4. Start the ML Service

```bash
uvicorn app:app --reload --port 8000
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

### 5. Set Up the Express Backend

Navigate to the server directory:

```bash
cd server
npm install
```

Configure the `.env` file:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
ML_SERVICE_URL=http://127.0.0.1:8000
```

Start the backend:

```bash
npm run dev
```

### 6. Set Up the React Frontend

Navigate to the client directory:

```bash
cd client
npm install
```

Start the frontend using the configured development script:

```bash
npm run dev
```

The development URL depends on the frontend configuration.

## Model Evaluation

The recommendation engine can be evaluated using the following metrics:

- **Precision@K:** Measures the proportion of recommended products that are relevant.
- **Recall@K:** Measures the proportion of relevant products retrieved.
- **NDCG@K:** Evaluates recommendation ranking quality, giving higher importance to relevant products appearing near the top.

The embedding-based recommendation approach can also be compared against the original TF-IDF-based recommendation model to study improvements in semantic product matching.

For personalized recommendation evaluation, a separate user-item interaction dataset and held-out evaluation data will be required.

## Future Improvements

- Implement advanced collaborative filtering algorithms.
- Experiment with different sentence embedding models.
- Develop personalized recommendation ranking.
- Introduce cold-start handling for new users and products.
- Add price-based and category-based recommendation filters.
- Improve recommendation explanations.
- Optimize vector search for larger product collections.
- Deploy the frontend, backend, and ML service to cloud platforms.

## License

This project is licensed under the MIT License. See the `LICENSE` file for details.
