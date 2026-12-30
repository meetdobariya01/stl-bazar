import React, { useEffect, useState, useRef } from "react";
import {
  Container,
  Row,
  Col,
  Spinner,
  Alert,
  Button,
  Form,
} from "react-bootstrap";
import { motion, AnimatePresence } from "framer-motion";
import Header from "../../components/header/header";
import Footer from "../../components/footer/footer";
import { NavLink } from "react-router-dom";
import axios from "axios";
import "./product.css";
import { FaXmark } from "react-icons/fa6";
import MetaTags from "../../components/MetaTags";

// ============================================================
// API URLs
// ============================================================

const API_URL = process.env.REACT_APP_API_URL || "https://api.native91.com/api";

const ADMIN_IMAGE_BASE =
  process.env.REACT_APP_ADMIN_API_URL || "https://api-admin.native91.com";

const VENDOR_BACKEND_URL =
  process.env.REACT_APP_VENDOR_API_URL || "https://api-vendor.native91.com";

const COMPANIES_API_CANDIDATES = [
  process.env.REACT_APP_ADMIN_API_URL
    ? `${process.env.REACT_APP_ADMIN_API_URL}/api/companies`
    : null,
  "https://api-admin.native91.com/api/companies",
  "https://api.native91.com/api/companies",
  process.env.REACT_APP_API_URL
    ? `${process.env.REACT_APP_API_URL}/companies`
    : null,
  "https://api-vendor.native91.com/api/companies",
].filter(Boolean);

// ============================================================
// ANIMATIONS
// ============================================================

const fadeLeft = {
  hidden: { opacity: 0, x: -50 },
  visible: { opacity: 1, x: 0 },
};

const fadeRight = {
  hidden: { opacity: 0, x: 50 },
  visible: { opacity: 1, x: 0 },
};

// ============================================================
// PARSE LOGO
// ============================================================

const parseLogo = (logo) => {
  if (!logo) return { path: null, source: null };

  if (typeof logo === "object" && !Array.isArray(logo)) {
    if (logo.path) return { path: logo.path, source: logo.source || null };
    if (logo.image) return { path: logo.image, source: logo.source || null };
    if (logo.url) return { path: logo.url, source: logo.source || null };
  }

  if (Array.isArray(logo)) logo = logo[0];

  if (typeof logo !== "string") {
    return { path: null, source: null };
  }

  return { path: logo.trim(), source: null };
};

// ============================================================
// BUILD IMAGE CANDIDATES
// ============================================================

const buildImageCandidates = (rawLogo) => {
  const { path, source } = parseLogo(rawLogo);

  if (!path) return [];

  if (path.startsWith("http://") || path.startsWith("https://")) {
    try {
      const url = new URL(path);
      const relativePath = url.pathname + url.search;

      const candidates = [`${ADMIN_IMAGE_BASE}${relativePath}`, path];

      if (!path.includes(VENDOR_BACKEND_URL)) {
        candidates.push(`${VENDOR_BACKEND_URL}${relativePath}`);
      }

      return [...new Set(candidates)];
    } catch (err) {
      return [path];
    }
  }

  if (source === "admin") {
    return [`${ADMIN_IMAGE_BASE}${path}`];
  }

  if (source === "vendor") {
    return [`${VENDOR_BACKEND_URL}${path}`];
  }

  if (path.startsWith("/")) {
    return [`${ADMIN_IMAGE_BASE}${path}`, `${VENDOR_BACKEND_URL}${path}`];
  }

  return [
    `${ADMIN_IMAGE_BASE}/uploads/${path}`,
    `${VENDOR_BACKEND_URL}/uploads/${path}`,
  ];
};

// ============================================================
// SMART IMAGE COMPONENT
// ============================================================

const SmartImage = ({ src, alt, className, onError, style, ...props }) => {
  const candidatesRef = useRef([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [failed, setFailed] = useState(false);
  const [imgKey, setImgKey] = useState(0);

  useEffect(() => {
    const list = buildImageCandidates(src);

    candidatesRef.current = list;
    setCurrentIdx(0);
    setFailed(list.length === 0);
    setImgKey((k) => k + 1);
  }, [src]);

  const handleError = () => {
    const candidates = candidatesRef.current;
    const nextIdx = currentIdx + 1;

    if (nextIdx < candidates.length) {
      setCurrentIdx(nextIdx);
      setImgKey((k) => k + 1);
    } else {
      setFailed(true);
      if (onError) onError();
    }
  };

  if (failed || candidatesRef.current.length === 0) {
    return (
      <div
        className={className}
        style={{
          padding: "10px",
          fontSize: "12px",
          color: "#777",
          textAlign: "center",
          wordBreak: "break-all",
          ...style,
        }}
      >
        Image unavailable
      </div>
    );
  }

  const currentSrc = candidatesRef.current[currentIdx];

  return (
    <img
      key={`${currentSrc}-${imgKey}`}
      src={currentSrc}
      alt={alt || "Brand"}
      className={className}
      style={style}
      onError={handleError}
      loading="lazy"
      {...props}
    />
  );
};

// ============================================================
// MAIN PRODUCT COMPONENT
// ============================================================

const Product = () => {
  const [brands, setBrands] = useState([]);
  const [expandedDescriptions, setExpandedDescriptions] = useState({});
  const [filteredBrands, setFilteredBrands] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const [showFilters, setShowFilters] = useState(false);

  const [sortBy, setSortBy] = useState("newest");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [categories, setCategories] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");

  // MOBILE MODAL
  const [selectedBrand, setSelectedBrand] = useState(null);

  const [brandStats, setBrandStats] = useState({
    totalBrands: 0,
    totalCategories: 0,
  });

  // ============================================================
  // CATEGORY EXTRACTION
  // ============================================================

  const extractCategories = (brandsData) => {
    const categorySet = new Set();

    brandsData.forEach((brand) => {
      if (brand.category) {
        if (Array.isArray(brand.category)) {
          brand.category.forEach((cat) => {
            if (cat && cat.trim()) categorySet.add(cat.trim());
          });
        } else if (typeof brand.category === "string") {
          brand.category.split(",").forEach((cat) => {
            if (cat.trim()) categorySet.add(cat.trim());
          });
        }
      }

      if (Array.isArray(brand.categories)) {
        brand.categories.forEach((cat) => {
          if (cat && cat.trim()) categorySet.add(cat.trim());
        });
      }
    });

    return Array.from(categorySet).sort();
  };

  // ============================================================
  // FILTER AND SORT
  // ============================================================

  const applyFiltersAndSort = (brandsData) => {
    let result = [...brandsData];

    if (selectedCategory !== "all") {
      result = result.filter((brand) => {
        const category = brand.category;

        if (Array.isArray(category)) {
          return category.some(
            (cat) => cat.toLowerCase() === selectedCategory.toLowerCase(),
          );
        }

        if (typeof category === "string") {
          return category
            .toLowerCase()
            .split(",")
            .map((cat) => cat.trim())
            .includes(selectedCategory.toLowerCase());
        }

        return false;
      });
    }

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim();

      result = result.filter(
        (brand) =>
          brand.name?.toLowerCase().includes(term) ||
          brand.description?.toLowerCase().includes(term) ||
          brand.category?.toString().toLowerCase().includes(term),
      );
    }

    switch (sortBy) {
      case "newest":
        result.sort(
          (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
        );
        break;

      case "oldest":
        result.sort(
          (a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0),
        );
        break;

      case "name_asc":
        result.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
        break;

      case "name_desc":
        result.sort((a, b) => (b.name || "").localeCompare(a.name || ""));
        break;

      default:
        break;
    }

    return result;
  };

  // ============================================================
  // FETCH BRANDS — ✅ FIXED LOGIC
  // ============================================================

  const fetchBrands = async () => {
    try {
      setLoading(true);
      setError("");

      // 1️⃣ કંપનીઓ લાવો (candidates થી)
      let response = null;
      let lastError = null;

      for (const url of COMPANIES_API_CANDIDATES) {
        try {
          response = await axios.get(url, {
            timeout: 10000,
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },
          });

          break;
        } catch (err) {
          lastError = err;
        }
      }

      if (!response) {
        throw lastError || new Error("All companies API URLs failed");
      }

      let brandsData = [];

      if (response.data) {
        if (response.data.success && Array.isArray(response.data.companies)) {
          brandsData = response.data.companies;
        } else if (Array.isArray(response.data)) {
          brandsData = response.data;
        } else if (Array.isArray(response.data.companies)) {
          brandsData = response.data.companies;
        }
      }

      console.log(`📂 Fetched ${brandsData.length} brands`);

      // 2️⃣ ✅ પ્રોડક્ટ્સ લાવો — actual matching માટે
      let allProducts = [];

      try {
        const productsRes = await axios.get(`${API_URL}/products`, {
          timeout: 10000,
        });

        allProducts = productsRes.data?.products || productsRes.data || [];

        console.log(`📦 Fetched ${allProducts.length} products`);
      } catch (prodErr) {
        console.warn("⚠️ Products fetch failed:", prodErr.message);
      }

      // 3️⃣ ✅ ID + NAME બંને થી Set બનાવો
      const companyIdsWithProducts = new Set();
      const companyNamesWithProducts = new Set();

      allProducts.forEach((p) => {
        // ID-based (companyId field)
        if (p.companyId) companyIdsWithProducts.add(String(p.companyId));

        // ID-based (populated company object)
        if (p.company && typeof p.company === "object") {
          if (p.company._id) companyIdsWithProducts.add(String(p.company._id));
          if (p.company.name) {
            companyNamesWithProducts.add(p.company.name.trim().toLowerCase());
          }
        }

        // Name-based (company string)
        if (typeof p.company === "string") {
          companyNamesWithProducts.add(p.company.trim().toLowerCase());
        }
      });

      console.log("🔑 IDs with products:", companyIdsWithProducts.size);
      console.log("🔑 Names with products:", companyNamesWithProducts.size);

      // 4️⃣ ✅ ફિલ્ટર — ID અથવા NAME થી મેચ કરો
      let brandsWithProducts = brandsData;

      if (allProducts.length > 0) {
        brandsWithProducts = brandsData.filter((brand) => {
          const brandName = (brand.name || "").trim().toLowerCase();
          if (!brandName) return false;

          const brandId = String(brand._id || "");

          return (
            companyIdsWithProducts.has(brandId) ||
            companyNamesWithProducts.has(brandName)
          );
        });

        console.log("✅ Brands with products:", brandsWithProducts.length);
        console.log(
          "📋 Matched brand names:",
          brandsWithProducts.map((b) => b.name),
        );

        // ✅ જો ફિલ્ટર પછી કંઈ ન બચે તો fallback — બધી બ્રાન્ડ દેખાડો
        if (brandsWithProducts.length === 0) {
          console.warn("⚠️ All filtered — showing all as fallback");
          brandsWithProducts = brandsData;
        }
      } else {
        console.warn("⚠️ No products found — showing all brands");
      }

      setBrands(brandsWithProducts);

      const extractedCategories = extractCategories(brandsWithProducts);

      setCategories(extractedCategories);

      setBrandStats({
        totalBrands: brandsWithProducts.length,
        totalCategories: extractedCategories.length,
      });

      setFilteredBrands(applyFiltersAndSort(brandsWithProducts));

      if (brandsWithProducts.length === 0) {
        setError("No brands with products found.");
      }
    } catch (err) {
      console.error("Brand loading error:", err);

      let errorMessage = "Failed to load brands. ";

      if (err.code === "ECONNABORTED") {
        errorMessage += "Request timed out.";
      } else if (err.response) {
        errorMessage += `Status ${err.response.status}.`;
      } else if (err.request) {
        errorMessage += "No response from server.";
      } else {
        errorMessage += err.message || "Unknown error.";
      }

      setError(errorMessage);
      setBrands([]);
      setFilteredBrands([]);
    } finally {
      setLoading(false);
    }
  };

  // ============================================================
  // FILTER EFFECT
  // ============================================================

  useEffect(() => {
    if (brands.length > 0) {
      setFilteredBrands(applyFiltersAndSort(brands));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortBy, searchTerm, selectedCategory, brands]);

  useEffect(() => {
    fetchBrands();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ============================================================
  // MODAL BODY SCROLL LOCK + ESCAPE
  // ============================================================

  useEffect(() => {
    if (!selectedBrand) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setSelectedBrand(null);
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [selectedBrand]);

  // ============================================================
  // RETRY
  // ============================================================

  const handleRetry = () => {
    setRetryCount((prev) => prev + 1);
    fetchBrands();
  };

  // ============================================================
  // RESET FILTERS
  // ============================================================

  const resetFilters = () => {
    setSearchTerm("");
    setSelectedCategory("all");
    setSortBy("newest");
  };

  // ============================================================
  // LOADING
  // ============================================================

  if (loading) {
    return (
      <div>
        <Header />

        <Container className="py-5 text-center">
          <Spinner animation="border" variant="primary" />
          <p className="mt-3">Loading brands...</p>
        </Container>

        <Footer />
      </div>
    );
  }

  // ============================================================
  // ERROR
  // ============================================================

  if (error) {
    return (
      <div>
        <Header />

        <Container className="py-5">
          <Alert variant="danger">
            <Alert.Heading>Error Loading Brands</Alert.Heading>

            <p>{error}</p>

            <hr />

            <div className="d-flex flex-column flex-sm-row justify-content-between gap-2">
              <div>
                <small className="text-muted d-block">API URL: {API_URL}</small>

                <small className="text-muted d-block">
                  Brands found: {brands.length}
                </small>
              </div>

              <div className="d-flex gap-2">
                <Button
                  variant="outline-danger"
                  size="sm"
                  onClick={handleRetry}
                >
                  Retry
                </Button>

                <Button
                  variant="outline-secondary"
                  size="sm"
                  onClick={() => window.location.reload()}
                >
                  Refresh Page
                </Button>
              </div>
            </div>
          </Alert>
        </Container>

        <Footer />
      </div>
    );
  }

  // ============================================================
  // EMPTY
  // ============================================================

  if (brands.length === 0) {
    return (
      <div>
        <Header />

        <Container className="py-5 text-center">
          <h4>No brands available</h4>

          <p className="text-muted">Check back soon for new brands.</p>

          <Button variant="outline-primary" size="sm" onClick={handleRetry}>
            Refresh
          </Button>
        </Container>

        <Footer />
      </div>
    );
  }

  // ============================================================
  // SUCCESS
  // ============================================================

  return (
    <div>
      <Header />
      <MetaTags
        title="Our Brands | Native91"
        description="Explore curated premium Indian brands on Native91."
        image="https://native91.com/images/native.png"
        url="https://native91.com/product"
      />
      <section className="values-section">
        {/* BANNER */}

        <motion.img
          src="./images/product-banner.png"
          alt="Nature"
          className="simple-image w-100"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ duration: 0.8 }}
          viewport={{ once: true }}
        />

        <Container>
          {/* HEADER */}

          <div className="our-brands-header position-relative my-5">
            <h2 className="text-center funnel-sans display-2 mb-0">
              Our Brands
            </h2>

            <div className="filter-trigger-wrapper lexend">
              <Button
                className="filter-trigger-btn"
                onClick={() => setShowFilters(!showFilters)}
              >
                <i className="bi bi-sliders me-2"></i>
                Filters
                <span className="filter-trigger-arrow">
                  <i
                    className={`bi ${
                      showFilters ? "bi-chevron-up" : "bi-chevron-down"
                    }`}
                  ></i>
                </span>
              </Button>
            </div>
          </div>

          {/* FILTER PANEL */}

          <AnimatePresence>
            {showFilters && (
              <motion.div
                className="filters-section lexend"
                initial={{ opacity: 0, height: 0, y: -10 }}
                animate={{ opacity: 1, height: "auto", y: 0 }}
                exit={{ opacity: 0, height: 0, y: -10 }}
                transition={{ duration: 0.3 }}
              >
                <div className="filter-header-product">
                  <div>
                    <h5>
                      <i className="bi bi-sliders me-2"></i>
                      Filter & Sort
                    </h5>

                    <p>Find exactly what you're looking for</p>
                  </div>

                  <Button className="filter-reset-btn" onClick={resetFilters}>
                    Reset
                  </Button>

                  <button
                    type="button"
                    className="filter-close-btn"
                    onClick={() => setShowFilters(false)}
                  >
                    <FaXmark />
                  </button>
                </div>

                <Row className="g-3">
                  <Col lg={5} md={12}>
                    <Form.Group>
                      <Form.Label className="filter-label">
                        <i className="bi bi-search me-2"></i>
                        Search Brands
                      </Form.Label>

                      <div className="filter-input-wrapper">
                        <i className="bi bi-search"></i>

                        <Form.Control
                          type="text"
                          placeholder="Search by name, category..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                        />
                      </div>
                    </Form.Group>
                  </Col>

                  <Col lg={3} md={6}>
                    <Form.Group>
                      <Form.Label className="filter-label">
                        <i className="bi bi-tag me-2"></i>
                        Category
                      </Form.Label>

                      <Form.Select
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                        className="filter-select"
                      >
                        <option value="all">All Categories</option>

                        {categories.map((cat, idx) => (
                          <option key={idx} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </Col>

                  <Col lg={2} md={6}>
                    <Form.Group>
                      <Form.Label className="filter-label">
                        <i className="bi bi-sort-down me-2"></i>
                        Sort By
                      </Form.Label>

                      <Form.Select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        className="filter-select"
                      >
                        <option value="newest">Newest First</option>
                        <option value="oldest">Oldest First</option>
                        <option value="name_asc">A to Z</option>
                        <option value="name_desc">Z to A</option>
                      </Form.Select>
                    </Form.Group>
                  </Col>
                </Row>
              </motion.div>
            )}
          </AnimatePresence>

          {/* BRAND GRID */}

          {filteredBrands.length === 0 ? (
            <div className="text-center py-5">
              <h5>No brands match your filters</h5>

              <p className="text-muted">
                Try adjusting your search or filter criteria
              </p>

              <Button
                variant="outline-primary"
                className="rounded-pill"
                onClick={resetFilters}
              >
                Clear all filters
              </Button>
            </div>
          ) : (
            <Row className="g-4">
              {filteredBrands.map((item, index) => {
                const isEven = index % 2 !== 0;

                const description =
                  item.description ||
                  `${item.name || "This brand"} - Premium brand on Native91`;

                const isLong = description.trim().split(/\s+/).length > 100;

                return (
                  <React.Fragment key={item._id || index}>
                    {/* =================================
                        DESKTOP BRAND DESIGN
                    ================================= */}

                    <Row
                      className={`align-items-center value-row mb-5 desktop-brand-view ${
                        isEven ? "flex-row-reverse" : ""
                      }`}
                    >
                      <Col md={3}>
                        <motion.div
                          className="value-image-wrapper"
                          variants={!isEven ? fadeLeft : fadeRight}
                          initial="hidden"
                          whileInView="visible"
                          transition={{ duration: 0.8 }}
                          viewport={{ once: true }}
                        >
                          {item.logo && (
                            <div className="brand-image-container">
                              <SmartImage
                                src={item.logo}
                                alt={item.name}
                                className="brand-image"
                              />
                            </div>
                          )}
                        </motion.div>
                      </Col>

                      <Col md={9}>
                        <motion.div
                          className="value-content light mt-2 mt-md-0"
                          variants={!isEven ? fadeRight : fadeLeft}
                          initial="hidden"
                          whileInView="visible"
                          transition={{ duration: 0.8 }}
                          viewport={{ once: true }}
                        >
                          <h4 className="funnel-sans mb-0">
                            {item.name || "Unnamed Brand"}
                          </h4>

                          <p className="lexend mt-2">
                            {isLong && !expandedDescriptions[item._id]
                              ? `${description
                                  .trim()
                                  .split(/\s+/)
                                  .slice(0, 50)
                                  .join(" ")}...`
                              : description}

                            {isLong && (
                              <button
                                type="button"
                                className="read-more-btn"
                                onClick={() =>
                                  setExpandedDescriptions((prev) => ({
                                    ...prev,
                                    [item._id]: !prev[item._id],
                                  }))
                                }
                              >
                                {expandedDescriptions[item._id]
                                  ? " Read Less"
                                  : " Read More"}
                              </button>
                            )}
                          </p>

                          <div className="d-flex flex-wrap gap-3 align-items-center mt-3">
                            <NavLink
                              to={`/company/${encodeURIComponent(
                                item.name || item._id,
                              )}`}
                              className="nav-link p-0"
                            >
                              <motion.button
                                className="buy-btn lexend"
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                              >
                                Explore Brand
                              </motion.button>
                            </NavLink>
                          </div>
                        </motion.div>
                      </Col>
                    </Row>

                    {/* =================================
                        MOBILE IMAGE ONLY
                    ================================= */}

                    <Col xs={6} className="mobile-brand-view">
                      <motion.button
                        type="button"
                        className="mobile-brand-card"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => setSelectedBrand(item)}
                        aria-label={`View ${item.name} brand details`}
                      >
                        {item.logo ? (
                          <SmartImage
                            src={item.logo}
                            alt={item.name}
                            className="mobile-brand-image"
                          />
                        ) : (
                          <span className="mobile-brand-fallback">
                            {item.name}
                          </span>
                        )}
                      </motion.button>
                    </Col>
                  </React.Fragment>
                );
              })}
            </Row>
          )}
        </Container>
      </section>

      {/* =================================
          MOBILE BRAND MODAL
      ================================= */}

      <AnimatePresence>
        {selectedBrand && (
          <motion.div
            className="mobile-brand-modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedBrand(null)}
          >
            <motion.div
              className="mobile-brand-modal"
              initial={{ opacity: 0, scale: 0.85, y: 35 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.85, y: 25 }}
              transition={{
                duration: 0.3,
                ease: "easeOut",
              }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="mobile-brand-title"
            >
              {/* CLOSE BUTTON */}

              <button
                type="button"
                className="mobile-modal-close"
                onClick={() => setSelectedBrand(null)}
                aria-label="Close brand details"
              >
                <FaXmark />
              </button>

              {/* BRAND IMAGE */}

              <div className="mobile-modal-image">
                {selectedBrand.logo ? (
                  <SmartImage
                    src={selectedBrand.logo}
                    alt={selectedBrand.name}
                  />
                ) : (
                  <h3>{selectedBrand.name}</h3>
                )}
              </div>

              {/* BRAND CONTENT */}

              <div className="mobile-modal-content">
                <span className="mobile-modal-label">NATIVE91 COLLECTION</span>

                <h4 id="mobile-brand-title">
                  {selectedBrand.name || "Unnamed Brand"}
                </h4>

                <p>
                  {selectedBrand.description ||
                    `${selectedBrand.name} - Premium brand on Native91`}
                </p>

                {/* CTA */}

                <NavLink
                  to={`/company/${encodeURIComponent(
                    selectedBrand.name || selectedBrand._id,
                  )}`}
                  className="mobile-modal-cta"
                  onClick={() => setSelectedBrand(null)}
                >
                  Explore Brand
                  <span> →</span>
                </NavLink>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
    </div>
  );
};

export default Product;
