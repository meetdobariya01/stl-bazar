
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
    return data?.products || data?.data?.products || [];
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

            const categories = [
              product.category,
              ...(Array.isArray(product.categories)
                ? product.categories
                : []),
            ]
              .flat()
              .map(normalize);

            return categories.includes(selectedCategory);
          });

          // Prefer same subcategory
          let finalProducts = categoryProducts;

          if (selectedSubcategory) {
            const sameSubcategory = categoryProducts.filter((product) => {
              const subcategories = [
                product.subcategory,
                product.subCategory,
                ...(Array.isArray(product.subcategories)
                  ? product.subcategories
                  : []),
                ...(Array.isArray(product.subCategories)
                  ? product.subCategories
                  : []),
              ]
                .flat()
                .map(normalize);

              return subcategories.includes(selectedSubcategory);
            });

            if (sameSubcategory.length > 0) {
              finalProducts = sameSubcategory;
            }
          }

          console.log("Related category:", category);
          console.log("API products:", allProducts.length);
          console.log("Category products:", categoryProducts.length);
          console.log("Final related products:", finalProducts.length);

          setProducts(finalProducts.slice(0, 6));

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

    return (
      <section className="featured-products-section">
        <div className="container-fluid px-3 px-lg-4">

          <h2 className="featured-products-heading funnel-sans container mb-4">
            Related Products
          </h2>

          {loading && (
            <p>Loading related products...</p>
          )}

          {error && !loading && (
            <p>{error}</p>
          )}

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

                return (
                  <div
                    className="featured-product-card"
                    key={product._id}
                    style={{ "--card-index": index }}
                  >
                    {/* Product Image */}
                    <div
                      className="featured-product-image"
                      onClick={() =>
                        navigate(`/product/${product._id}`)
                      }
                    >
                      <img
                        src={image || "/images/placeholder.png"}
                        alt={product.name || product.ProductName || "Product"}
                        loading="lazy"
                      />

                      <div className="product-image-overlay"></div>
                    </div>

                    {/* Product Details */}
                    <div className="featured-product-details">

                      <p className="featured-product-brand">
                        {product.company || product.brand || "Native91"}
                      </p>

                      <h5 className="featured-product-name">
                        {product.name || product.ProductName}
                      </h5>

                      <p className="featured-product-price">
                        ₹{price.toLocaleString("en-IN")}
                      </p>

                    </div>

                    {/* Explore Button */}
                    <button
                      className="featured-product-button"
                      onClick={() =>
                        navigate(`/product/${product._id}`)
                      }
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
