import React from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  FaStar,
  FaArrowUpRightFromSquare,
  FaWandMagicSparkles,
  // FaCheckCircle,
} from "react-icons/fa6";

import "./ProductCard.css";

const IMAGE_BASE_URL =
  process.env.REACT_APP_NATIVE91_IMAGE_URL || "https://api-vendor.native91.com";

const FALLBACK_IMAGE =
  "https://placehold.co/500x500/f5f3ed/173d32?text=Native91";

function ProductCard({ product }) {
  const navigate = useNavigate();

  if (!product) return null;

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

  const imagePath = Array.isArray(images)
    ? images[0]
    : typeof images === "string"
      ? images
      : "";

  const imageUrl =
    imagePath && typeof imagePath === "string"
      ? imagePath.startsWith("http")
        ? imagePath
        : `${IMAGE_BASE_URL}${imagePath.startsWith("/") ? "" : "/"}${imagePath}`
      : FALLBACK_IMAGE;

  const formattedPrice =
    typeof price === "number"
      ? `₹${price.toLocaleString("en-IN")}`
      : price
        ? `₹${price}`
        : "Price unavailable";

  const handleViewDetails = () => {
    const target = slug || id;

    if (!target) return;

    navigate(`/product/${target}`);
  };

  return (
    <motion.article
      className="native-ai-product-card"
      whileHover={{ y: -4 }}
      transition={{ duration: 0.25 }}
    >
      {/* PRODUCT IMAGE */}

      <div className="native-ai-product-image">
        <img
          src={imageUrl}
          alt={name || "Native91 product"}
          loading="lazy"
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = FALLBACK_IMAGE;
          }}
        />

        {/* <div className="native-ai-product-badge">
          <FaWandMagicSparkles />
          AI PICK
        </div> */}

        <button
          type="button"
          className="native-ai-image-action"
          onClick={handleViewDetails}
          disabled={!slug && !id}
          aria-label={`View ${name || "product"}`}
        >
          <FaArrowUpRightFromSquare />
        </button>
      </div>

      {/* PRODUCT DETAILS */}

      <div className="native-ai-product-content">
        {company && <span className="native-ai-product-brand">{company}</span>}

        <h3 className="native-ai-product-name">{name || "Product"}</h3>

        {/* PRICE AND RATING */}

        <div className="native-ai-product-meta">
          <strong className="native-ai-product-price">{formattedPrice}</strong>

          {typeof averageRating === "number" && averageRating > 0 && (
            <span className="native-ai-product-rating">
              <FaStar />
              {averageRating.toFixed(1)}
            </span>
          )}
        </div>

        {/* AI RECOMMENDATION */}

        {relevanceReason && (
          <div className="native-ai-recommendation">
            <div className="native-ai-recommendation-heading">
              {/* <FaCheckCircle /> */}
              <span>Why AI recommends this</span>
            </div>

            <p>{relevanceReason}</p>
          </div>
        )}

        {/* VIEW PRODUCT BUTTON */}

        <button
          type="button"
          className="native-ai-view-button"
          onClick={handleViewDetails}
          disabled={!slug && !id}
        >
          View Product
          <FaArrowUpRightFromSquare />
        </button>
      </div>
    </motion.article>
  );
}

export default ProductCard;
