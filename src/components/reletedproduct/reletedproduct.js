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

const getProducts = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.products)) return data.products;
  if (Array.isArray(data?.data?.products)) return data.data.products;
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

const getProductName = (product) =>
  product?.name || product?.ProductName || product?.productName || "Product";

const createSlug = (name) =>
  String(name || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

const getProductSlug = (product) => {
  const slug = product?._slug || product?.slug || product?.productSlug;

  return slug ? String(slug).trim() : createSlug(getProductName(product));
};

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
        "unknown",
    ).toLowerCase();
  }

  return String(company).trim().toLowerCase();
};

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

const getCategoryNames = (product) => {
  const categories = [
    product?.category,
    ...(Array.isArray(product?.categories) ? product.categories : []),
  ];

  return categories
    .flat()
    .map((item) =>
      normalize(
        typeof item === "object" ? item?.name || item?.categoryName : item,
      ),
    )
    .filter(Boolean);
};

const getSubcategoryNames = (product) => {
  const subcategories = [
    product?.subcategory,
    product?.subCategory,
    ...(Array.isArray(product?.subcategories) ? product.subcategories : []),
    ...(Array.isArray(product?.subCategories) ? product.subCategories : []),
  ];

  return subcategories
    .flat()
    .map((item) =>
      normalize(
        typeof item === "object" ? item?.name || item?.subcategoryName : item,
      ),
    )
    .filter(Boolean);
};

const ReletedProduct = ({ category, currentProductId, subcategory }) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const navigate = useNavigate();

  useEffect(() => {
    const controller = new AbortController();

    const fetchRelatedProducts = async () => {
      try {
        setLoading(true);
        setError(null);
        setProducts([]);

        const selectedCategory = normalize(category);
        const selectedSubcategory = normalize(subcategory);

        if (!selectedCategory || selectedCategory === "all") return;

        let response = await fetch(
          `${API_BASE}/products?category=${encodeURIComponent(category)}`,
          { signal: controller.signal },
        );

        if (!response.ok) {
          throw new Error("Products API failed");
        }

        let data = await response.json();
        let allProducts = getProducts(data);

        if (allProducts.length === 0) {
          response = await fetch(
            `${API_BASE}/products?q=${encodeURIComponent(category)}`,
            { signal: controller.signal },
          );

          if (!response.ok) {
            throw new Error("Category search failed");
          }

          data = await response.json();
          allProducts = getProducts(data);
        }

        const categoryProducts = allProducts.filter((product) => {
          if (
            String(product._id) === String(currentProductId) ||
            product.isActive === false ||
            product.inStock === false
          ) {
            return false;
          }

          return getCategoryNames(product).includes(selectedCategory);
        });

        let finalProducts = categoryProducts;

        if (selectedSubcategory) {
          const sameSubcategory = categoryProducts.filter((product) =>
            getSubcategoryNames(product).includes(selectedSubcategory),
          );

          if (sameSubcategory.length > 0) {
            finalProducts = sameSubcategory;
          }
        }

        setProducts(getDifferentCompanyProducts(finalProducts, 6));
      } catch (err) {
        if (err.name !== "AbortError") {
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

  const handleProductClick = (product) => {
    const slug = getProductSlug(product);

    if (!slug) return;

    navigate(`/product/${encodeURIComponent(slug)}`);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  return (
    <section className="featured-products-section">
      <div className="container-fluid px-3 px-lg-4">
        <h2 className="featured-products-heading funnel-sans mb-4">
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
                  : product.company || product.brand || "Native91";

              return (
                <div
                  className="featured-product-card"
                  key={product._id || index}
                  style={{ "--card-index": index }}
                >
                  <div
                    className="featured-product-image"
                    onClick={() => handleProductClick(product)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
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
                    <div className="product-image-overlay" />
                  </div>

                  <div className="featured-product-details">
                    <p className="featured-product-brand">{companyName}</p>

                    <h5 className="featured-product-name">{productName}</h5>

                    <p className="featured-product-price">
                      ₹{price.toLocaleString("en-IN")}
                    </p>
                  </div>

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
