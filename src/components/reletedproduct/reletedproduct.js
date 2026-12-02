
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./reletedproduct.css";

const API_BASE =
  process.env.REACT_APP_API_URL || "https://api.native91.com/api";

const normalize = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

// Get products from API response
const getProducts = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.products)) return data.products;
  if (Array.isArray(data?.data?.products)) return data.data.products;
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

// Get product name
const getProductName = (product) =>
  product?.name ||
  product?.ProductName ||
  product?.productName ||
  "Product";

// Generate URL slug from product name
const createSlug = (name) =>
  String(name || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

// Get actual product slug
const getProductSlug = (product) => {
  const slug =
    product?._slug ||
    product?.slug ||
    product?.productSlug;

  if (slug) return String(slug).trim();

  // Fallback to product name slug, NEVER MongoDB ID
  return createSlug(getProductName(product));
};

// Get company/vendor identity
const getCompanyId = (product) => {
  const company =
    product?.company ||
    product?.vendor ||
    product?.vendorId ||
    product?.companyId ||
    product?.brand;

  if (!company) return "unknown";

  if (typeof company === "object") {
    return String(
      company._id ||
      company.id ||
      company.name ||
      company.companyName ||
      "unknown"
    ).toLowerCase();
  }

  return String(company).trim().toLowerCase();
};

// Prioritize different companies
const getDifferentCompanyProducts = (products, limit = 6) => {
  const selected = [];
  const remaining = [];
  const usedCompanies = new Set();

  products.forEach((product) => {
    const companyId = getCompanyId(product);

    if (!usedCompanies.has(companyId)) {
      usedCompanies.add(companyId);
      selected.push(product);
    } else {
      remaining.push(product);
    }
  });

  return [...selected, ...remaining].slice(0, limit);
};

// Get category names
const getCategoryNames = (product) => {
  const categories = [
    product?.category,
    ...(Array.isArray(product?.categories)
      ? product.categories
      : []),
  ];

  return categories
    .flat()
    .map((item) =>
      normalize(
        typeof item === "object"
          ? item?.name || item?.categoryName
          : item
      )
    )
    .filter(Boolean);
};

// Get subcategory names
const getSubcategoryNames = (product) => {
  const subcategories = [
    product?.subcategory,
    product?.subCategory,
    ...(Array.isArray(product?.subcategories)
      ? product.subcategories
      : []),
    ...(Array.isArray(product?.subCategories)
      ? product.subCategories
      : []),
  ];

  return subcategories
    .flat()
    .map((item) =>
      normalize(
        typeof item === "object"
          ? item?.name || item?.subcategoryName
          : item
      )
    )
    .filter(Boolean);
};

const ReletedProduct = ({
  category,
  currentProductId,
  subcategory,
}) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const navigate = useNavigate();

  // Fetch related products
  useEffect(() => {
    const controller = new AbortController();

    const fetchRelatedProducts = async () => {
      try {
        setLoading(true);
        setError(null);
        setProducts([]);

        const selectedCategory = normalize(category);
        const selectedSubcategory = normalize(subcategory);

        if (!selectedCategory || selectedCategory === "all") {
          return;
        }

        let response = await fetch(
          `${API_BASE}/products?category=${encodeURIComponent(category)}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Products API failed");
        }

        let data = await response.json();
        let allProducts = getProducts(data);

        // Fallback category search
        if (allProducts.length === 0) {
          response = await fetch(
            `${API_BASE}/products?q=${encodeURIComponent(category)}`,
            { signal: controller.signal }
          );

          if (!response.ok) {
            throw new Error("Category search failed");
          }

          data = await response.json();
          allProducts = getProducts(data);
        }

        // Filter products by category
        const categoryProducts = allProducts.filter((product) => {
          if (
            String(product._id) === String(currentProductId) ||
            product.isActive === false ||
            product.inStock === false
          ) {
            return false;
          }

          // Products without names cannot be displayed
          if (!getProductName(product)) return false;

          return getCategoryNames(product).includes(selectedCategory);
        });

        // Prefer same subcategory
        let finalProducts = categoryProducts;

        if (selectedSubcategory) {
          const sameSubcategory = categoryProducts.filter((product) =>
            getSubcategoryNames(product).includes(selectedSubcategory)
          );

          if (sameSubcategory.length > 0) {
            finalProducts = sameSubcategory;
          }
        }

        // Prioritize different companies
        const diversifiedProducts =
          getDifferentCompanyProducts(finalProducts, 6);

        console.log("Related category:", category);
        console.log("Total API products:", allProducts.length);
        console.log("Category products:", categoryProducts.length);
        console.log("Related products:", diversifiedProducts);

        setProducts(diversifiedProducts);
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Related products error:", err);
          setError("Unable to load related products.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchRelatedProducts();

    return () => controller.abort();
  }, [category, currentProductId, subcategory]);

  // Navigate using SLUG ONLY
  const handleProductClick = (product) => {
    const slug = getProductSlug(product);

    if (!slug) {
      console.error("Product slug is missing:", product);
      return;
    }

    console.log("Opening related product:", {
      name: getProductName(product),
      slug,
    });

    navigate(`/product/${encodeURIComponent(slug)}`);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  return (
    <section className="featured-products-section">
      <div className="container-fluid px-3 px-lg-4">

        <h2 className="featured-products-heading funnel-sans container mb-4">
          Related Products
        </h2>

        {loading && <p>Loading related products...</p>}

        {error && !loading && <p>{error}</p>}

        {!loading && !error && products.length === 0 && (
          <p>No related products found.</p>
        )}

        {!loading && !error && products.length > 0 && (
          <div className="featured-products-grid">

            {products.map((product, index) => {
              const image = Array.isArray(product.image)
                ? product.image[0]
                : product.image;

              const price = Number(product.price || 0);
              const productName = getProductName(product);

              const companyName =
                typeof product.company === "object"
                  ? product.company?.name ||
                    product.company?.companyName ||
                    "Native91"
                  : product.company ||
                    product.brand ||
                    "Native91";

              return (
                <div
                  className="featured-product-card"
                  key={product._id || index}
                  style={{ "--card-index": index }}
                >

                  {/* Product Image */}
                  <div
                    className="featured-product-image"
                    onClick={() => handleProductClick(product)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(event) => {
                      if (
                        event.key === "Enter" ||
                        event.key === " "
                      ) {
                        event.preventDefault();
                        handleProductClick(product);
                      }
                    }}
                  >
                    <img
                      src={image || "/images/placeholder.png"}
                      alt={productName}
                      loading="lazy"
                    />

                    <div className="product-image-overlay"></div>
                  </div>

                  {/* Product Details */}
                  <div className="featured-product-details">

                    <p className="featured-product-brand">
                      {companyName}
                    </p>

                    <h5 className="featured-product-name">
                      {productName}
                    </h5>

                    <p className="featured-product-price">
                      ₹{price.toLocaleString("en-IN")}
                    </p>

                  </div>

                  {/* Explore Button */}
                  <button
                    className="featured-product-button"
                    onClick={() => handleProductClick(product)}
                    type="button"
                  >
                    Explore Product
                  </button>

                </div>
              );
            })}

          </div>
        )}

      </div>
    </section>
  );
};

export default ReletedProduct;
