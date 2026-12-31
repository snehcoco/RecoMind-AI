import { useEffect, useState } from "react";
import {
  getUsdToInrRate,
  getCurrentUser,
  getHybridRecommendations,
  getPopularProducts,
  loginUser,
  registerUser,
  searchProducts,
} from "./api/client";
import "./App.css";

function formatPrice(value, usdToInrRate, currencyRateError) {
  const numericValue = Number(value);
  if (value === null || value === undefined || !Number.isFinite(numericValue) || numericValue <= 0) {
    return "Price unavailable";
  }

  if (usdToInrRate == null) {
    if (!currencyRateError) return "Loading INR rate…";
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(numericValue);
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(numericValue * usdToInrRate);
}

function formatExchangeRate(rate) {
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(rate);
}

function compactTitle(title) {
  const fillerWords = new Set(["and", "for", "in", "of", "on", "the", "to", "with"]);
  const words = [...new Set(
    (title || "")
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter((word) => word && !fillerWords.has(word))
  )];

  if (!words.length) return "Selected product";
  return `${words.slice(0, 6).join(" ")}${words.length > 6 ? "…" : ""}`;
}

function getProductTitle(product) {
  return product.title_display || product.title_original || product.title_clean || "Untitled product";
}

function getSafeHttpUrl(value) {
  if (typeof value !== "string" || !value.trim()) return null;

  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function ProductVisual({ product, index = 0, large = false }) {
  const [imageFailed, setImageFailed] = useState(false);
  const title = getProductTitle(product);
  const imageUrl = getSafeHttpUrl(product.imgUrl);

  return (
    <div
      className={`product-art product-art-${index % 4}${large ? " product-art-large" : ""}${imageUrl && !imageFailed ? " has-product-image" : ""}`}
    >
      {imageUrl && !imageFailed ? (
        <img
          src={imageUrl}
          alt={large ? title : ""}
          loading={large ? "eager" : "lazy"}
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <span aria-hidden="true">{title.charAt(0).toUpperCase()}</span>
      )}
    </div>
  );
}

function ProductCard({ product, onSelect, index, usdToInrRate, currencyRateError }) {
  const title = getProductTitle(product);

  return (
    <article className="product-card">
      <button className="product-card-body" type="button" onClick={() => onSelect(product)}>
        <ProductVisual product={product} index={index} />
        <div className="product-content">
          <span className="product-category">
            {product.content_score != null ? "AI MATCH" : "POPULAR PICK"}
          </span>
          <h3>{title}</h3>
          <div className="product-meta">
            <strong>{formatPrice(product.price, usdToInrRate, currencyRateError)}</strong>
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

function ProductDetailsPage({
  product,
  recommendations,
  recommendLoading,
  message,
  usdToInrRate,
  currencyRateError,
  onBack,
  onSelect,
}) {
  const title = getProductTitle(product);
  const productUrl = getSafeHttpUrl(product.productURL);

  return (
    <div className="product-detail-page">
      <button className="back-to-discovery" type="button" onClick={onBack}>
        <span aria-hidden="true">←</span> Back to discovery
      </button>

      <section className="product-detail-card">
        <ProductVisual key={product.asin} product={product} large />
        <div className="product-detail-info">
          <span className="eyebrow">PRODUCT DETAILS</span>
          <h1 title={title}>{title}</h1>
          <div className="product-detail-meta">
            <strong>{formatPrice(product.price, usdToInrRate, currencyRateError)}</strong>
            {product.stars != null && Number(product.stars) > 0 && (
              <span className="rating" aria-label={`${product.stars} out of 5 stars`}>
                ★ {Number(product.stars).toFixed(1)}
              </span>
            )}
          </div>
          <p className="product-asin">Product ID: {product.asin}</p>
          {productUrl && (
            <a className="product-listing-link" href={productUrl} target="_blank" rel="noreferrer">
              View original listing <span aria-hidden="true">↗</span>
            </a>
          )}
        </div>
      </section>

      <section className="recommendations detail-recommendations">
        <div className="section-heading">
          <div>
            <span>RECOMMENDED FOR YOU</span>
            <h2>Similar products</h2>
            <p className="recommendation-context">Inspired by {compactTitle(title)}</p>
          </div>
        </div>
        {message && <div className="status-message" role="status">{message}</div>}
        {recommendLoading ? (
          <div className="loading-grid">
            {[1, 2, 3, 4].map((item) => <div className="skeleton" key={item} />)}
          </div>
        ) : recommendations.length ? (
          <div className="product-grid">
            {recommendations.map((item, index) => (
              <ProductCard
                key={item.asin}
                product={item}
                onSelect={onSelect}
                index={index}
                usdToInrRate={usdToInrRate}
                currencyRateError={currencyRateError}
              />
            ))}
          </div>
        ) : !message ? (
          <div className="empty-state">
            <strong>No similar products found</strong>
            <p>Try another item from discovery.</p>
          </div>
        ) : null}
      </section>
    </div>
  );
}

function App() {
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState([]);
  const [sortMode, setSortMode] = useState("popular");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [usdToInrRate, setUsdToInrRate] = useState(null);
  const [exchangeRateDate, setExchangeRateDate] = useState(null);
  const [currencyRateError, setCurrencyRateError] = useState(false);
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState("login");
  const [authOpen, setAuthOpen] = useState(false);
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(true);
  const [recommendLoading, setRecommendLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const rateController = new AbortController();
    let isUnmounted = false;

    getUsdToInrRate({ signal: rateController.signal })
      .then(({ rate, date }) => {
        setUsdToInrRate(rate);
        setExchangeRateDate(date);
      })
      .catch(() => {
        if (!isUnmounted) setCurrencyRateError(true);
      });

    const token = localStorage.getItem("token");
    if (token) {
      getCurrentUser()
        .then((data) => setUser(data.user))
        .catch(() => {
          localStorage.removeItem("token");
        });
    }

    getPopularProducts(null, 12)
      .then((data) => setProducts(data.results || []))
      .catch((error) => setMessage(error.response?.data?.error || "Could not load products"))
      .finally(() => setLoading(false));

    return () => {
      isUnmounted = true;
      rateController.abort();
    };
  }, []);

  async function handleSearch(event) {
    event?.preventDefault();
    if (!query.trim()) {
      setMessage("Enter a product or keyword to search.");
      return;
    }

    setSelectedProduct(null);
    setRecommendations([]);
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

  async function selectProduct(product) {
    setSelectedProduct(product);
    setMessage("");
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

  function returnToDiscovery() {
    setSelectedProduct(null);
    setRecommendations([]);
    setRecommendLoading(false);
    setMessage("");
  }

  const ratedProducts = products.filter((product) => Number(product.stars) > 0);
  const averageRating = ratedProducts.length
    ? (
      ratedProducts.reduce((total, product) => total + Number(product.stars), 0) /
      ratedProducts.length
    ).toFixed(1)
    : "--";
  const visibleProducts = sortMode === "rated"
    ? [...products].sort((first, second) => Number(second.stars || 0) - Number(first.stars || 0))
    : products;

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" type="button" onClick={() => {
          returnToDiscovery();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}>
          <span className="brand-mark">R</span>
          <span>RecoMind <strong>AI</strong></span>
        </button>

        <nav className="top-nav" aria-label="Page navigation">
          <a className="active" href="#overview" onClick={(event) => {
            if (selectedProduct) {
              event.preventDefault();
              returnToDiscovery();
            }
          }}>Overview</a>
          <a href="#discover" onClick={(event) => {
            if (selectedProduct) {
              event.preventDefault();
              returnToDiscovery();
            }
          }}>Discover</a>
        </nav>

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
        <div className={`currency-status${currencyRateError ? " currency-status-error" : ""}`} role="status" aria-live="polite">
          {usdToInrRate
            ? `Live exchange rate: $1 = ₹${formatExchangeRate(usdToInrRate)} INR · ${exchangeRateDate}`
            : currencyRateError
              ? "Live exchange rate unavailable — prices are shown in USD."
              : "Loading live USD → INR exchange rate…"}
        </div>
        {selectedProduct ? (
          <ProductDetailsPage
            product={selectedProduct}
            recommendations={recommendations}
            recommendLoading={recommendLoading}
            message={message}
            usdToInrRate={usdToInrRate}
            currencyRateError={currencyRateError}
            onBack={returnToDiscovery}
            onSelect={selectProduct}
          />
        ) : (
        <div className="dashboard">
          <section className="dashboard-welcome" id="overview">
            <div className="welcome-copy">
              <span className="eyebrow">YOUR PERSONAL DISCOVERY SPACE</span>
              <h1>{user ? `Welcome back, ${user.name.split(" ")[0]}.` : "Discover a little smarter."}</h1>
              <p>Thoughtful recommendations start with what you love. Search naturally and let RecoMind find your next favorite.</p>
              <button
                className="welcome-action"
                type="button"
                onClick={() => document.getElementById("discover")?.scrollIntoView({ behavior: "smooth" })}
              >
                Explore today’s picks <span aria-hidden="true">→</span>
              </button>
            </div>
            <div className="welcome-art" aria-hidden="true">
              <div className="art-ring art-ring-one" />
              <div className="art-ring art-ring-two" />
              <div className="art-sparkle sparkle-one">✦</div>
              <div className="art-sparkle sparkle-two">✧</div>
              <div className="art-orb"><span>R</span></div>
              <div className="art-note"><span>MADE FOR YOU</span><strong>Find your next favorite.</strong></div>
            </div>
          </section>

          <section className="insight-grid" aria-label="Discovery overview">
            <article className="insight-card">
              <span className="insight-icon icon-violet" aria-hidden="true">✦</span>
              <div><span className="insight-label">PICKS IN VIEW</span><strong>{loading ? "—" : products.length}</strong><small>Curated for discovery</small></div>
            </article>
            <article className="insight-card">
              <span className="insight-icon icon-peach" aria-hidden="true">★</span>
              <div><span className="insight-label">AVERAGE RATING</span><strong>{loading ? "—" : averageRating}<small className="out-of"> / 5</small></strong><small>Across rated picks</small></div>
            </article>
            <article className="insight-card insight-ai">
              <span className="insight-icon icon-mint" aria-hidden="true">◎</span>
              <div><span className="insight-label">DISCOVERY ENGINE</span><strong>Semantic AI</strong><small>Understands what you mean</small></div>
            </article>
          </section>

        {message && <div className="status-message" role="status">{message}</div>}

        <section className="product-section" id="discover">
          <div className="section-heading">
            <div>
              <span>{query.trim() ? "YOUR SEARCH" : "HANDPICKED FOR DISCOVERY"}</span>
              <h2>{query.trim() ? `Results for “${query.trim()}”` : "Explore popular picks"}</h2>
            </div>
            <div className="discovery-controls">
              <span className="result-count">{products.length} picks</span>
              <div className="sort-toggle" aria-label="Sort products">
                <button className={sortMode === "popular" ? "active" : ""} type="button" onClick={() => setSortMode("popular")}>Popular</button>
                <button className={sortMode === "rated" ? "active" : ""} type="button" onClick={() => setSortMode("rated")}>Top rated</button>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="loading-grid">
              {[1, 2, 3, 4].map((item) => <div className="skeleton" key={item} />)}
            </div>
          ) : visibleProducts.length ? (
            <div className="product-grid">
              {visibleProducts.map((product, index) => (
                <ProductCard
                  key={product.asin}
                  product={product}
                  onSelect={selectProduct}
                  index={index}
                  usdToInrRate={usdToInrRate}
                  currencyRateError={currencyRateError}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <span aria-hidden="true">⌕</span>
              <strong>No picks to show yet</strong>
              <p>Try another search and we’ll look across the catalog.</p>
            </div>
          )}
        </section>

        </div>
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
