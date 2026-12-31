import React, { useEffect, useState, useRef } from "react";
import { Container } from "react-bootstrap";
import { NavLink } from "react-router-dom";
import axios from "axios";
import { createSlug } from "../../utils/slugUtils";
import "./category.css";

const API_URL = process.env.REACT_APP_API_URL || "https://api.native91.com/api";

const ADMIN_BACKEND_URL = "https://api-admin.native91.com";

const CATEGORY_ORDER = [
  "Beauty & Wellness",
  "Organic Food & Healthy Snacks",
  "Jewellery & Accessories",
  "Gifts & Hampers",
  "Handmade Home Decor",
  "Fashion",
  "Sustainable Lifestyle",
  "Kids Fashion & Toys",
  "Pet Care",
  "Desk Essentials",
];

const getImageUrl = (imagePath) => {
  if (!imagePath || typeof imagePath !== "string") return null;

  if (/^https?:\/\//i.test(imagePath)) return imagePath;

  if (
    imagePath.startsWith("/images/") &&
    !imagePath.startsWith("/images/categories/")
  ) {
    return imagePath;
  }

  if (imagePath.startsWith("/")) {
    return `${ADMIN_BACKEND_URL}${imagePath}`;
  }

  return `${ADMIN_BACKEND_URL}/images/categories/${imagePath}`;
};

const CategoriesSection = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const archTrackRef = useRef(null);

  const dragState = useRef({
    isDown: false,
    startX: 0,
    scrollLeft: 0,
    hasMoved: false,
  });

  // Fetch and sort categories
  useEffect(() => {
    let mounted = true;

    const fetchCategories = async () => {
      try {
        setLoading(true);
        setError(false);

        const response = await axios.get(`${API_URL}/categories`, {
          params: { _t: Date.now() },
          timeout: 10000,
        });

        const data = response.data;

        const categoriesData =
          data?.success && Array.isArray(data.categories)
            ? data.categories
            : Array.isArray(data)
              ? data
              : Array.isArray(data?.categories)
                ? data.categories
                : [];

        const sortedCategories = categoriesData
          .filter((cat) => {
            const name = String(cat.name || cat.title || "")
              .trim()
              .toLowerCase();

            return (
              (!cat.status || cat.status === "active") &&
              name &&
              name !== "all" &&
              CATEGORY_ORDER.some((item) => item.toLowerCase() === name)
            );
          })
          .sort((a, b) => {
            const nameA = String(a.name || a.title || "")
              .trim()
              .toLowerCase();

            const nameB = String(b.name || b.title || "")
              .trim()
              .toLowerCase();

            const indexA = CATEGORY_ORDER.findIndex(
              (item) => item.toLowerCase() === nameA,
            );

            const indexB = CATEGORY_ORDER.findIndex(
              (item) => item.toLowerCase() === nameB,
            );

            return indexA - indexB;
          });

        if (mounted) {
          setCategories(sortedCategories);
        }
      } catch (err) {
        console.error("Error fetching categories:", err);

        if (mounted) {
          setError(true);
          setCategories([]);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchCategories();

    return () => {
      mounted = false;
    };
  }, []);

  // Mouse drag scrolling
  const handleArchMouseDown = (e) => {
    if (e.button !== 0) return;

    const track = archTrackRef.current;
    if (!track) return;

    dragState.current = {
      isDown: true,
      startX: e.pageX - track.getBoundingClientRect().left,
      scrollLeft: track.scrollLeft,
      hasMoved: false,
    };
  };

  const handleArchMouseMove = (e) => {
    const track = archTrackRef.current;

    if (!dragState.current.isDown || !track) return;

    const x = e.pageX - track.getBoundingClientRect().left;
    const walk = x - dragState.current.startX;

    if (Math.abs(walk) > 6) {
      dragState.current.hasMoved = true;
    }

    if (dragState.current.hasMoved) {
      e.preventDefault();
      track.scrollLeft = dragState.current.scrollLeft - walk * 1.3;
    }
  };

  const handleArchMouseEnd = () => {
    dragState.current.isDown = false;
  };

  return (
    <section className="home-arch-categories">
      <Container fluid className="arch-section-container">
        <div className="arch-categories-wrapper">
          {loading ? (
            <div className="arch-categories-message">Loading categories...</div>
          ) : error ? (
            <div className="arch-categories-message">
              Unable to load categories. Please try again later.
            </div>
          ) : categories.length === 0 ? (
            <div className="arch-categories-message">
              No categories available.
            </div>
          ) : (
            <div
              ref={archTrackRef}
              className="arch-categories-grid d-flex align-items-start"
              onMouseDown={handleArchMouseDown}
              onMouseMove={handleArchMouseMove}
              onMouseUp={handleArchMouseEnd}
              onMouseLeave={handleArchMouseEnd}
            >
              {categories.map((cat) => {
                const title = cat.name || cat.title;
                const slug = cat.slug || createSlug(title);
                const imageUrl = getImageUrl(cat.image);

                return (
                  <NavLink
                    key={cat._id || slug}
                    to={`/category/${slug}`}
                    className="arch-category-card d-flex flex-column align-items-center text-decoration-none"
                    draggable={false}
                    onClick={(e) => {
                      if (dragState.current.hasMoved) {
                        e.preventDefault();
                        dragState.current.hasMoved = false;
                      }
                    }}
                  >
                    <div className="arch-image-frame">
                      {imageUrl && (
                        <img
                          src={imageUrl}
                          alt={title}
                          loading="lazy"
                          draggable={false}
                        />
                      )}
                    </div>

                    <span className="arch-category-label">{title}</span>
                  </NavLink>
                );
              })}
            </div>
          )}
        </div>
      </Container>
    </section>
  );
};

export default CategoriesSection;
