import { useEffect, useState } from "react";
import {
  getCurrentUser,
  getHybridRecommendations,
  getPopularProducts,
  loginUser,
  registerUser,
  searchProducts,
} from "./api/client";
import "./App.css";

const categories = ["All", "Electronics", "Books", "Home", "Beauty", "Sports"];

function formatPrice(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "Price unavailable";
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(value));
}

function ProductCard({ product, onSelect }) {
  const title = product.title_clean || "Untitled product";

  return (
    <article className="product-card">
      <button className="product-card-body" type="button" onClick={() => onSelect(product)}>
        <div className="product-mark" aria-hidden="true">
          {title.charAt(0).toUpperCase()}
        </div>
        <div className="product-content">
          <span className="product-category">{product.category_grouped || "General"}</span>
          <h3>{title}</h3>
          <div className="product-meta">
            <strong>{formatPrice(product.price)}</strong>
            {product.stars != null && (
              <span className="rating" aria-label={`${product.stars} out of 5 stars`}>
                ★ {Number(product.stars).toFixed(1)}
              </span>
            )}
          </div>
        </div>
      </button>
    </article>
  );
}

function App() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState("login");
  const [authOpen, setAuthOpen] = useState(false);
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(true);
  const [recommendLoading, setRecommendLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      getCurrentUser()
        .then((data) => setUser(data.user))
        .catch(() => {
          localStorage.removeItem("token");
        });
    }

    getPopularProducts(category === "All" ? null : category, 12)
      .then((data) => setProducts(data.results || []))
      .catch((error) => setMessage(error.response?.data?.error || "Could not load products"))
      .finally(() => setLoading(false));
  }, []);

  async function handleSearch(event) {
    event?.preventDefault();
    if (!query.trim()) {
      setMessage("Enter a product or keyword to search.");
      return;
    }

    setLoading(true);
    setMessage("");
    try {
      const data = await searchProducts(query.trim(), 12);
      setProducts(data.results || []);
      if (!data.results?.length) setMessage("No products matched your search.");
    } catch (error) {
      setMessage(error.response?.data?.detail || error.response?.data?.error || "Search failed.");
    } finally {
      setLoading(false);
    }
  }

  async function changeCategory(nextCategory) {
    setCategory(nextCategory);
    setLoading(true);
    setMessage("");
    try {
      const data = await getPopularProducts(nextCategory === "All" ? null : nextCategory, 12);
      setProducts(data.results || []);
    } catch (error) {
      setMessage(error.response?.data?.error || "Could not load this category.");
    } finally {
      setLoading(false);
    }
  }

  async function selectProduct(product) {
    setSelectedProduct(product);
    setRecommendLoading(true);
    setRecommendations([]);
    try {
      const data = await getHybridRecommendations(product.asin, 8, 0.7);
      setRecommendations(data.results || []);
    } catch (error) {
      setMessage(error.response?.data?.detail || error.response?.data?.error || "Could not load recommendations.");
    } finally {
      setRecommendLoading(false);
    }
  }

  async function handleAuth(event) {
    event.preventDefault();
    setMessage("");
    try {
      const data =
        authMode === "login"
          ? await loginUser(authForm.email, authForm.password)
          : await registerUser(authForm.name, authForm.email, authForm.password);

      localStorage.setItem("token", data.token);
      setUser(data.user);
      setAuthOpen(false);
      setAuthForm({ name: "", email: "", password: "" });
    } catch (error) {
      setMessage(error.response?.data?.error || "Authentication failed.");
    }
  }

  function logout() {
    localStorage.removeItem("token");
    setUser(null);
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
          <span className="brand-mark">R</span>
          <span>RecoMind <strong>AI</strong></span>
        </button>

        <form className="search-form" onSubmit={handleSearch}>
          <span aria-hidden="true">⌕</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search products with natural language..."
            aria-label="Search products"
          />
          <button type="submit">Search</button>
        </form>

        {user ? (
          <div className="user-menu">
            <span>{user.name}</span>
            <button type="button" onClick={logout}>Log out</button>
          </div>
        ) : (
          <button className="sign-in" type="button" onClick={() => setAuthOpen(true)}>Sign in</button>
        )}
      </header>

      <main>
        <section className="hero">
          <div>
            <span className="eyebrow">AI-POWERED DISCOVERY</span>
            <h1>Find what fits.<br /><em>Beyond keywords.</em></h1>
            <p>Search naturally, compare products, and discover relevant alternatives powered by semantic recommendations.</p>
          </div>
          <div className="hero-orbit" aria-hidden="true">
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <div className="orbit-core">AI</div>
          </div>
        </section>

        <nav className="category-strip" aria-label="Product categories">
          {categories.map((item) => (
            <button
              key={item}
              className={category === item ? "active" : ""}
              type="button"
              onClick={() => changeCategory(item)}
            >
              {item}
            </button>
          ))}
        </nav>

        {message && <div className="status-message" role="status">{message}</div>}

        <section className="product-section">
          <div className="section-heading">
            <div>
              <span>DISCOVER</span>
              <h2>{query.trim() ? `Results for "${query.trim()}"` : "Popular picks"}</h2>
            </div>
            <span className="result-count">{products.length} products</span>
          </div>

          {loading ? (
            <div className="loading-grid">
              {[1, 2, 3, 4].map((item) => <div className="skeleton" key={item} />)}
            </div>
          ) : (
            <div className="product-grid">
              {products.map((product) => (
                <ProductCard key={product.asin} product={product} onSelect={selectProduct} />
              ))}
            </div>
          )}
        </section>

        {selectedProduct && (
          <section className="recommendations">
            <div className="section-heading">
              <div>
                <span>SIMILAR TO</span>
                <h2>{selectedProduct.title_clean}</h2>
              </div>
              <button type="button" onClick={() => setSelectedProduct(null)}>Close</button>
            </div>
            {recommendLoading ? (
              <div className="loading-grid">
                {[1, 2, 3].map((item) => <div className="skeleton" key={item} />)}
              </div>
            ) : (
              <div className="product-grid">
                {recommendations.map((product) => (
                  <ProductCard key={product.asin} product={product} onSelect={selectProduct} />
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {authOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setAuthOpen(false);
        }}>
          <section className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
            <button className="modal-close" type="button" aria-label="Close" onClick={() => setAuthOpen(false)}>×</button>
            <span className="brand-mark modal-mark">R</span>
            <h2 id="auth-title">{authMode === "login" ? "Welcome back" : "Create your account"}</h2>
            <p>{authMode === "login" ? "Sign in to personalize your discovery." : "Join RecoMind and discover smarter."}</p>

            <div className="auth-tabs">
              <button className={authMode === "login" ? "active" : ""} type="button" onClick={() => setAuthMode("login")}>Sign in</button>
              <button className={authMode === "register" ? "active" : ""} type="button" onClick={() => setAuthMode("register")}>Register</button>
            </div>

            <form className="auth-form" onSubmit={handleAuth}>
              {authMode === "register" && (
                <label>Name<input required value={authForm.name} onChange={(event) => setAuthForm({ ...authForm, name: event.target.value })} /></label>
              )}
              <label>Email<input required type="email" value={authForm.email} onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })} /></label>
              <label>Password<input required type="password" minLength={6} value={authForm.password} onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })} /></label>
              <button type="submit">{authMode === "login" ? "Sign in" : "Create account"}</button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

export default App;
