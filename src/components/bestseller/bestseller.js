
import React, { useState, useRef } from "react";
import { Container } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { HiOutlineHeart, HiHeart } from "react-icons/hi";
import { createSlug } from "../../utils/slugUtils";
import "./bestseller.css";

// ==========================================
// DUMMY BESTSELLER PRODUCTS
// ==========================================

const dummyProducts = [
  {
    _id: "product-1",
    name: "Chilli Guava",
    company: "Nuravia",
    price: 200,
    mrp: 3299,
    rating: 4.8,
    reviewCount: 124,
    image:
      "https://images.unsplash.com/photo-1583391733956-6c78276477e5?w=600&auto=format&fit=crop&q=85",
  },
  {
    _id: "product-2",
    name: "Iced Café Latte Soy Wax Candle",
    company: "Azanora Living",
    price: 899,
    mrp: 1199,
    rating: 4.9,
    reviewCount: 86,
    image:
      "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=600&auto=format&fit=crop&q=85",
  },
  {
    _id: "product-3",
    name: "Evil Eye Clock",
    company: "Art By Heart",
    price: 3000,
    mrp: 999,
    rating: 4.7,
    reviewCount: 92,
    image:
      "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=600&auto=format&fit=crop&q=85",
  },
  {
    _id: "product-4",
    name: "Rainbow Amoeba",
    company: "Rug Your Floors",
    price: 15000,
    mrp: 1799,
    rating: 4.8,
    reviewCount: 67,
    image:
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=600&auto=format&fit=crop&q=85",
  },
  {
    _id: "product-5",
    name: "The Low Span",
    company: "Koraluxury",
    price: 7000,
    mrp: 1999,
    rating: 4.9,
    reviewCount: 156,
    image:
      "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=600&auto=format&fit=crop&q=85",
  },
  {
    _id: "product-6",
    name: "Millet Matters Instant Pancake Mix – Vanilla Chocochip – Jowar + Foxtail Millet",
    company: "Beauty & Wellness",
    price: 399,
    mrp: 599,
    rating: 4.6,
    reviewCount: 48,
    image:
      "https://images.unsplash.com/photo-1600857544200-b2f666a9a2ec?w=600&auto=format&fit=crop&q=85",
  },
];

// ==========================================
// BESTSELLER COMPONENT
// ==========================================

const Bestseller = () => {
  const [bestSellers] = useState(dummyProducts);
  const [isDragging, setIsDragging] = useState(false);

  // Local wishlist (no backend)
  const [wishlist, setWishlist] = useState([]);

  const navigate = useNavigate();

  const bestsellersTrackRef = useRef(null);

  const dragState = useRef({
    isDown: false,
    startX: 0,
    scrollLeft: 0,
    hasMoved: false,
  });

  // ==========================================
  // MOUSE DRAG SCROLLING
  // ==========================================

  const handleTrackMouseDown = (e) => {
    if (e.button !== 0) return;

    const track = bestsellersTrackRef.current;
    if (!track) return;

    dragState.current = {
      isDown: true,
      startX: e.pageX - track.getBoundingClientRect().left,
      scrollLeft: track.scrollLeft,
      hasMoved: false,
    };

    setIsDragging(true);
  };

  const handleTrackMouseMove = (e) => {
    const track = bestsellersTrackRef.current;

    if (!dragState.current.isDown || !track) return;

    const x = e.pageX - track.getBoundingClientRect().left;
    const walk = x - dragState.current.startX;

    if (Math.abs(walk) > 6) {
      dragState.current.hasMoved = true;
    }

    if (dragState.current.hasMoved) {
      e.preventDefault();
      track.scrollLeft =
        dragState.current.scrollLeft - walk * 1.3;
    }
  };

  const handleTrackMouseEnd = () => {
    if (!dragState.current.isDown) return;

    dragState.current.isDown = false;
    setIsDragging(false);

    setTimeout(() => {
      dragState.current.hasMoved = false;
    }, 0);
  };

  // ==========================================
  // LOCAL WISHLIST
  // ==========================================

  const handleWishlistToggle = (e, product) => {
    e.stopPropagation();

    setWishlist((prev) =>
      prev.includes(product._id)
        ? prev.filter((id) => id !== product._id)
        : [...prev, product._id]
    );
  };

  // ==========================================
  // PRODUCT NAVIGATION
  // ==========================================

  const handleProductClick = (productName) => {
    if (dragState.current.hasMoved) return;

    navigate(`/product/${createSlug(productName)}`);
  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <section className="home-bestsellers-section">
      <Container>
        <div className="bestsellers-centered-header">
          <span className="section-eyebrow">
            LOVED BY OUR COMMUNITY
          </span>

          <h2 className="section-serif-heading">
            Our Bestsellers
          </h2>
        </div>

        <div
          ref={bestsellersTrackRef}
          className={`bestsellers-scroll-track ${
            isDragging ? "is-dragging" : ""
          }`}
          onMouseDown={handleTrackMouseDown}
          onMouseMove={handleTrackMouseMove}
          onMouseUp={handleTrackMouseEnd}
          onMouseLeave={handleTrackMouseEnd}
        >
          {bestSellers.map((product, index) => {
            const productName = product.name;

            const price = product.price;
            const mrp = product.mrp;

            const discountPct = Math.round(
              ((mrp - price) / mrp) * 100
            );

            const wishlisted = wishlist.includes(product._id);

            return (
              <motion.div
                key={product._id}
                className="bestseller-product-card"
                initial={{
                  opacity: 0,
                  y: 22,
                  scale: 0.97,
                }}
                whileInView={{
                  opacity: 1,
                  y: 0,
                  scale: 1,
                }}
                viewport={{
                  once: true,
                  amount: 0.15,
                }}
                transition={{
                  duration: 0.45,
                  delay: Math.min(index * 0.06, 0.3),
                  ease: [0.22, 1, 0.36, 1],
                }}
                onClick={() => handleProductClick(productName)}
              >
                {/* PRODUCT IMAGE */}

                <div className="bestseller-img-box">
                  <img
                    src={product.image}
                    alt={productName}
                    loading="lazy"
                    draggable={false}
                  />

                  {/* WISHLIST BUTTON */}

                  <button
                    type="button"
                    className={`bestseller-wishlist-btn ${
                      wishlisted ? "is-active" : ""
                    }`}
                    onClick={(e) =>
                      handleWishlistToggle(e, product)
                    }
                    aria-label="Toggle wishlist"
                  >
                    {wishlisted ? (
                      <HiHeart />
                    ) : (
                      <HiOutlineHeart />
                    )}
                  </button>
                </div>

                {/* PRODUCT DETAILS */}

                <div className="bestseller-card-body">
                  <span className="bestseller-brand">
                    {product.company}
                  </span>

                  <h3
                    className="bestseller-title"
                    title={productName}
                  >
                    {productName}
                  </h3>

                  {/* RATING */}

                  {/* <div className="bestseller-rating">
                    <span className="rating-star">★</span>

                    <span className="rating-val">
                      {product.rating.toFixed(1)}
                    </span>

                    <span className="rating-count">
                      ({product.reviewCount})
                    </span>
                  </div> */}

                  {/* PRICE */}

                  <div className="bestseller-price-row">
                    <span className="price-current">
                      ₹{price.toLocaleString("en-IN")}
                    </span>

                    {/* <span className="price-mrp">
                      ₹{mrp.toLocaleString("en-IN")}
                    </span>

                    <span className="price-off">
                      {discountPct}% OFF
                    </span> */}
                  </div>

                  {/* EXPLORE PRODUCT BUTTON */}

                  <button
                    type="button"
                    className="bestseller-view-btn"
                    onClick={(e) => {
                      e.stopPropagation();

                      handleProductClick(productName);
                    }}
                  >
                    Explore Product
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      </Container>
    </section>
  );
};

export default Bestseller;
