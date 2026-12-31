import React, { useState, useRef } from "react";
import { Container } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { HiOutlineHeart, HiHeart } from "react-icons/hi";
import { createSlug } from "../../utils/slugUtils";
import "./bestseller.css";

const dummyProducts = [
  {
    _id: "6a899c8e37fe351d4e2ca84b",
    name: "Chilli Guava",
    company: "Nuravia",
    price: 200,
    mrp: 3299,
    image:
      "https://api-vendor.native91.com/uploads/1787403406727-807792525.png",
  },
  {
    _id: "6ab101b7d3d6364b2ced71d6",
    name: "Iced Café Latte Soy Wax Candle",
    company: "Azanora Living",
    price: 899,
    mrp: 1199,
    image:
      "https://api-vendor.native91.com/uploads/1789984996141-640089798.png",
  },
  {
    _id: "6ab0efe0d3d6364b2ced7056",
    name: "Evil Eye Clock",
    company: "Art By Heart",
    price: 3000,
    mrp: 999,
    image:
      "https://api-vendor.native91.com/uploads/1790777448374-677779035.png",
  },
  {
    _id: "6abcca842d66d6567f76f24d",
    name: "Rainbow Amoeba",
    company: "Rug Your Floors",
    price: 15000,
    mrp: 1799,
    image:
      "https://api-vendor.native91.com/uploads/1790757508250-912967821.jpg",
  },
  {
    _id: "6a97f4fbc260d6507f6b2776",
    name: "The Low Span",
    company: "Koraluxury",
    price: 7000,
    mrp: 1999,
    image:
      "https://api-vendor.native91.com/uploads/1788343547955-36587814.webp",
  },
  {
    _id: "6a9e72a6175dd06e76f939e0",
    name: "Millet Matters Instant Pancake Mix – Vanilla Chocochip – Jowar + Foxtail Millet",
    company: "Beauty & Wellness",
    price: 399,
    mrp: 599,
    image:
      "https://api-vendor.native91.com/uploads/1789571208019-982307615.jpg",
  },
];

const Bestseller = () => {
  const [wishlist, setWishlist] = useState([]);
  const [isDragging, setIsDragging] = useState(false);

  const navigate = useNavigate();
  const bestsellersTrackRef = useRef(null);

  const dragState = useRef({
    isDown: false,
    startX: 0,
    scrollLeft: 0,
    hasMoved: false,
  });

  // Mouse drag scrolling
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
      track.scrollLeft = dragState.current.scrollLeft - walk * 1.3;
    }
  };

  const handleTrackMouseEnd = () => {
    if (!dragState.current.isDown) return;

    dragState.current.isDown = false;
    setIsDragging(false);

    dragState.current.hasMoved = false;
  };

  // Wishlist
  const handleWishlistToggle = (e, productId) => {
    e.stopPropagation();

    setWishlist((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId],
    );
  };

  // Product navigation
  const handleProductClick = (productName) => {
    if (dragState.current.hasMoved) return;

    navigate(`/product/${createSlug(productName)}`);
  };

  return (
    <section className="home-bestsellers-section">
      <Container>
        <div className="bestsellers-centered-header">
          <span className="section-eyebrow">LOVED BY OUR COMMUNITY</span>

          <h2 className="section-serif-heading">Our Bestsellers</h2>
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
          {dummyProducts.map((product, index) => {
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
                onClick={() => handleProductClick(product.name)}
              >
                <div className="bestseller-img-box">
                  <img
                    src={product.image}
                    alt={product.name}
                    loading="lazy"
                    draggable={false}
                  />

                  <button
                    type="button"
                    className={`bestseller-wishlist-btn ${
                      wishlisted ? "is-active" : ""
                    }`}
                    onClick={(e) => handleWishlistToggle(e, product._id)}
                    aria-label={
                      wishlisted ? "Remove from wishlist" : "Add to wishlist"
                    }
                  >
                    {wishlisted ? <HiHeart /> : <HiOutlineHeart />}
                  </button>
                </div>

                <div className="bestseller-card-body">
                  <span className="bestseller-brand">{product.company}</span>

                  <h3 className="bestseller-title" title={product.name}>
                    {product.name}
                  </h3>

                  <div className="bestseller-price-row">
                    <span className="price-current">
                      ₹{product.price.toLocaleString("en-IN")}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="bestseller-view-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleProductClick(product.name);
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
