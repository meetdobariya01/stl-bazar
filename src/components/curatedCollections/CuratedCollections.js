
import React from "react";
import { Container } from "react-bootstrap";
import { NavLink, useNavigate } from "react-router-dom";
import { createSlug } from "../../utils/slugUtils";
import "./CuratedCollections.css";

const CURATED_COLLECTIONS = [
  {
    title: "Christmas Gifting Edit",
    subtitle: "Thoughtful gifts, wrapped in magic",
    slug: "handmade-home-decor",
    productName: "love-in-bloom",
    image:
      "https://api-vendor.native91.com/uploads/1788249733591-595002567.jpeg",
  },
  {
    title: "Indian Wedding Edit",
    subtitle: "Standout style for every celebration.",
    slug: "ethnic-fashion",
    productName:
      "copper-gold-tissue-saree-with-stitched-full-sleeve-zardozi-work-blouse",
    image:
      "https://api-vendor.native91.com/uploads/1791518976801-571499111.jpeg",
  },
  {
    title: "Winter Is Here",
    subtitle: "Cozy layers for cooler days.",
    slug: "ethnic-fashion",
    productName: "crimson-flora-suzani-jacket",
    image:
      "https://api-vendor.native91.com/uploads/1790862439976-996185474.webp",
  },
];

const CuratedCollections = () => {
  const navigate = useNavigate();

  const handleProductClick = (productName) => {
    navigate(`/product/${createSlug(productName)}`);
  };

  const handleCardKeyDown = (e, slug) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      navigate(`/category/${slug}`);
    }
  };

  return (
    <section className="home-curated-section">
      <Container>
        <div className="home-split-layout">
          {/* Left Introduction */}
          <div className="home-section-intro">
            <span className="section-eyebrow">
              THE SEASONAL EDIT
            </span>

            <h2 className="section-serif-heading">
              Celebrate the Season
            </h2>

            <p className="section-intro-desc">
              Festive gatherings, winter escapes and wedding celebrations,
              thoughtfully brought together.
            </p>

            <NavLink to="/category/All" className="section-text-link">
              Explore All Collections →
            </NavLink>
          </div>

          {/* Collection Cards */}
          <div className="curated-cards-grid">
            {CURATED_COLLECTIONS.map((col) => (
              <div
                key={col.title}
                className="curated-edit-card"
                onClick={() => handleProductClick(col.productName)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleProductClick(col.productName);
                  }
                }}
              >
                <img
                  src={col.image}
                  alt={col.title}
                  className="curated-edit-img"
                  loading="lazy"
                />

                <div className="curated-edit-overlay" />

                <div className="curated-edit-content">
                  <h3>{col.title}</h3>

                  <p>{col.subtitle}</p>

                  <button
                    type="button"
                    className="curated-edit-link"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleProductClick(col.productName);
                    }}
                  >
                    Buy Now →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
};

export default CuratedCollections;

