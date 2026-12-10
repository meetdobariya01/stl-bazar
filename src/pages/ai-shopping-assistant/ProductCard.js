import React from "react";
import { useNavigate } from "react-router-dom";

const IMAGE_BASE_URL = process.env.REACT_APP_NATIVE91_IMAGE_URL || "https://api-vendor.native91.com";
const FALLBACK_IMAGE = "https://placehold.co/400x400?text=No+Image+Available";

function ProductCard({ product }) {
  const navigate = useNavigate();

  const {
    id,
    slug,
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
    // Navigate using the slug if it exists, otherwise use the ID
    const target = slug || id;
    if (!target) return;
    navigate(`/product/${target}`);
  };

  return (
    <article className="product-card" style={{
      display: "flex",
      flexDirection: "column",
      backgroundColor: "#fff",
      borderRadius: "8px",
      overflow: "hidden",
      boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
      height: "100%"
    }}>
      {/* Product Image */}
      <div className="product-image-container" style={{ height: "180px", backgroundColor: "#f5f5f5" }}>
        <img
          src={imageUrl}
          alt={name || "Product"}
          className="product-image"
          onError={(event) => { event.currentTarget.src = FALLBACK_IMAGE; }}
          style={{ objectFit: "cover", width: "100%", height: "100%" }}
        />
      </div>

      <div className="product-card-content" style={{ padding: "15px", flexGrow: 1, display: "flex", flexDirection: "column" }}>
        {/* Brand */}
        {company && (
          <span className="product-company" style={{ fontSize: "11px", textTransform: "uppercase", color: "#888", letterSpacing: "1px", fontWeight: "600" }}>
            {company}
          </span>
        )}

        {/* Product Name */}
        <h3 className="product-name" style={{ margin: "5px 0", fontSize: "16px", fontWeight: "600", color: "#333", flexGrow: 1 }}>
          {name}
        </h3>

        {/* Price */}
        <div className="product-price" style={{ fontWeight: "bold", fontSize: "18px", color: "#222", marginBottom: "8px" }}>
          {typeof price === "number" ? `₹${price.toLocaleString("en-IN")}` : "Price unavailable"}
        </div>

        {/* Rating */}
        {typeof averageRating === "number" && averageRating > 0 && (
          <div className="product-rating" style={{ color: "#f39c12", marginBottom: "10px", fontSize: "14px" }}>
            ★ {averageRating.toFixed(1)}
          </div>
        )}

        {/* AI Reason */}
        {relevanceReason && (
          <div className="product-ai-reason" style={{ 
            backgroundColor: "#fdf8eb", 
            borderLeft: "4px solid #f39c12", 
            padding: "10px", 
            borderRadius: "4px",
            marginBottom: "15px" 
          }}>
            <span style={{ fontWeight: "bold", fontSize: "12px", color: "#b9770e", display: "block", marginBottom: "2px" }}>✦ Why this matches</span>
            <p style={{ margin: 0, fontSize: "13px", color: "#666", fontStyle: "italic" }}>"{relevanceReason}"</p>
          </div>
        )}

        {/* Button */}
        <button
          className="view-details-button"
          onClick={handleViewDetails}
          disabled={!slug && !id}
          style={{
            width: "100%",
            padding: "10px",
            backgroundColor: "#2c3e50",
            color: "white",
            border: "none",
            borderRadius: "4px",
            fontWeight: "600",
            cursor: (slug || id) ? "pointer" : "not-allowed",
            transition: "background-color 0.2s"
          }}
        >
          View More Details →
        </button>
      </div>
    </article>
  );
}

export default ProductCard;