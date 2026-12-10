import React from "react";
import { useNavigate } from "react-router-dom";

const IMAGE_BASE_URL = process.env.REACT_APP_NATIVE91_IMAGE_URL || "https://api-vendor.native91.com";
const FALLBACK_IMAGE = "https://placehold.co/400x400?text=No+Image+Available";

function ProductCard({ product }) {
  const navigate = useNavigate();

  const {
    id,
    slug, // ✅ Added slug here
    name,
    price,
    company,
    averageRating,
    relevanceReason,
    images,
  } = product;

  const imagePath = Array.isArray(images) ? images[0] : images;

  let imageUrl = FALLBACK_IMAGE;
  if (imagePath && typeof imagePath === "string") {
    imageUrl = imagePath.startsWith("http")
      ? imagePath
      : `${IMAGE_BASE_URL}${imagePath.startsWith("/") ? "" : "/"}${imagePath}`;
  }

  const handleViewDetails = () => {
    // ✅ Use slug if it exists, otherwise fallback to the MongoDB ID
    const target = slug || id;
    
    if (!target) return;
    navigate(`/product/${target}`);
  };

  return (
    <article className="product-card">
      {/* Product Image */}
      <div className="product-image-container">
        <img
          src={imageUrl}
          alt={name || "Product"}
          className="product-image"
          onError={(event) => {
            event.currentTarget.src = FALLBACK_IMAGE;
          }}
          style={{ objectFit: "cover", width: "100%", height: "200px" }}
        />
      </div>

      <div className="product-card-content">
        {/* Brand and Product Name */}
        {company && (
          <span className="product-company" style={{ fontSize: "12px", color: "#666" }}>
            {company}
          </span>
        )}

        <h3 className="product-name" style={{ margin: "5px 0", fontSize: "16px" }}>
          {name}
        </h3>

        {/* Price */}
        <div className="product-price" style={{ fontWeight: "bold", fontSize: "18px", color: "#222" }}>
          {typeof price === "number"
            ? `₹${price.toLocaleString("en-IN")}`
            : "Price unavailable"}
        </div>

        {/* Rating */}
        {typeof averageRating === "number" && averageRating > 0 && (
          <div className="product-rating" style={{ color: "#f39c12", marginTop: "5px" }}>
            ★ {averageRating.toFixed(1)}
          </div>
        )}

        {/* AI Explanation */}
        {relevanceReason && (
          <div className="product-ai-reason" style={{ marginTop: "10px", fontSize: "13px", color: "#555" }}>
            <span style={{ fontWeight: "bold", display: "block", marginBottom: "2px" }}>✦ Why this matches</span>
            <p style={{ margin: 0 }}>{relevanceReason}</p>
          </div>
        )}

        {/* Navigation */}
        <button
          className="view-details-button"
          onClick={handleViewDetails}
          disabled={!slug && !id}
          style={{
            marginTop: "15px",
            width: "100%",
            padding: "8px",
            backgroundColor: "#2c3e50",
            color: "white",
            border: "none",
            borderRadius: "4px",
            cursor: (slug || id) ? "pointer" : "not-allowed",
          }}
        >
          View More Details →
        </button>
      </div>
    </article>
  );
}

export default ProductCard;