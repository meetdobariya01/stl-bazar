
import React, { useState, useEffect } from "react";
import { Container, Row, Col, Button } from "react-bootstrap";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaHeartBroken,
  FaTrash,
  FaShoppingCart,
} from "react-icons/fa";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./wishlist.css";
import Header from "../../components/header/header";
import Footer from "../../components/footer/footer";
import { useCart } from "../../context/CartContext";

const API_URL =
  process.env.REACT_APP_API_URL || "https://api.native91.com/api";

const VENDOR_BACKEND_URL = "https://api-vendor.native91.com";

// Format product image
const formatImage = (image) => {
  if (!image) return "/images/placeholder.png";

  if (typeof image === "object") {
    image = image.url || image.path || image.filename || "";
  }

  if (!image) return "/images/placeholder.png";

  if (image.startsWith("http")) return image;

  if (image.startsWith("/uploads")) {
    return `${VENDOR_BACKEND_URL}${image}`;
  }

  return image;
};

// Generate slug from product name
const createSlug = (name) => {
  return String(name || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
};

// Get product slug - never use MongoDB ID
const getProductSlug = (item) => {
  const savedSlug =
    item?.slug ||
    item?._slug ||
    item?.productSlug ||
    item?.product?.slug ||
    item?.product?._slug ||
    item?.product?.productSlug;

  if (savedSlug) {
    return String(savedSlug).trim();
  }

  const productName =
    item?.name ||
    item?.productName ||
    item?.product?.name ||
    item?.product?.ProductName;

  return createSlug(productName);
};

const Wishlist = () => {
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);

  const { fetchCart, setShowCart } = useCart();
  const navigate = useNavigate();

  const guestId = localStorage.getItem("guestId");

  // Fetch wishlist
  const fetchWishlist = async () => {
    if (!guestId) {
      setWishlist([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      const res = await axios.get(
        `${API_URL}/wishlist/${guestId}`
      );

      const items = res.data?.items || [];

      setWishlist(items);
    } catch (err) {
      console.error("Failed to fetch wishlist:", err);
      setWishlist([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWishlist();
  }, []);

  // Navigate using product slug
  const handleProductClick = (item) => {
    const slug = getProductSlug(item);

    if (!slug) {
      console.error(
        "Product slug and product name are missing:",
        item
      );
      return;
    }

    console.log("Opening wishlist product:", {
      name: item.name,
      slug,
    });

    navigate(`/product/${encodeURIComponent(slug)}`);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Remove wishlist item
  const removeItem = async (productId) => {
    try {
      await axios.delete(`${API_URL}/wishlist/remove`, {
        data: {
          guestId,
          productId,
        },
      });

      setWishlist((prev) =>
        prev.filter(
          (item) =>
            String(item.productId) !== String(productId)
        )
      );
    } catch (err) {
      console.error("Failed to remove wishlist item:", err);
    }
  };

  // Add item to cart
  const addToCart = async (item) => {
    try {
      await axios.post(`${API_URL}/cart/add`, {
        guestId,
        product: {
          productId: item.productId,
          name: item.name,
          price: item.price,
          image: item.image,
          quantity: 1,
        },
      });

      await fetchCart();
      setShowCart(true);
    } catch (err) {
      console.error("Failed to add item to cart:", err);
    }
  };

  return (
    <div>
      <Header />

      <Container className="py-5 lexend">
        {loading ? (
          <p className="text-center mt-5">
            Loading wishlist...
          </p>
        ) : (
          <AnimatePresence>
            {wishlist.length === 0 ? (
              <motion.div
                className="text-center py-5"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
              >
                <FaHeartBroken
                  size={60}
                  className="text-danger mb-3"
                />

                <h4 className="funnel-sans">
                  Your wishlist is empty
                </h4>

                <p className="funnel-sans">
                  Add items you love to see them here.
                </p>
              </motion.div>
            ) : (
              <div className="wishlist-wrapper">
                <div className="wishlist-top">
                  <div>
                    <h1 className="wishlist-main-title funnel-sans">
                      My Wishlist{" "}
                      <span>({wishlist.length})</span>
                    </h1>

                    <p className="wishlist-subtitle funnel-sans">
                      Items you love, all in one place.
                    </p>
                  </div>
                </div>

                <Row className="g-4">
                  <Col lg={8}>
                    {wishlist.map((item, index) => (
                      <motion.div
                        key={item.productId || index}
                        layout
                        initial={{ opacity: 0, y: 40 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.4 }}
                        className="wishlist-item-card"
                      >
                        <Row className="align-items-center">
                          <Col md={3}>
                            <div
                              className="wishlist-product-image"
                              onClick={() =>
                                handleProductClick(item)
                              }
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  handleProductClick(item);
                                }
                              }}
                            >
                              <img
                                src={formatImage(item.image)}
                                alt={item.name || "Product"}
                                onError={(e) => {
                                  e.currentTarget.src =
                                    "/images/placeholder.png";
                                }}
                              />
                            </div>
                          </Col>

                          <Col md={5}>
                            <div className="wishlist-product-content">
                              <h3
                                onClick={() =>
                                  handleProductClick(item)
                                }
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    handleProductClick(item);
                                  }
                                }}
                              >
                                {item.name}
                              </h3>

                              {/* <p className="wishlist-brand">
                                Premium Home Decor
                              </p> */}

                              <h4>
                                ₹
                                {Number(
                                  item.price || 0
                                ).toLocaleString("en-IN")}
                              </h4>

                              {/* <div className="wishlist-meta">
                                <span>Handcrafted</span>
                                <span>Premium Quality</span>
                              </div> */}

                                {/* <div className="wishlist-stock">
                                  <span className="stock-dot"></span>
                                  In stock
                                </div> */}
                            </div>
                          </Col>

                          <Col md={4}>
                            <div className="wishlist-action-area">
                              <button
                                type="button"
                                className="wishlist-remove-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removeItem(item.productId);
                                }}
                              >
                                <FaTrash />
                              </button>

                              <Button
                                className="wishlist-cart-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  addToCart(item);
                                }}
                              >
                                <FaShoppingCart className="me-2" />
                                Add to Cart
                              </Button>

                              <Button
                                className="wishlist-view-btn"
                                onClick={() =>
                                  handleProductClick(item)
                                }
                              >
                                View Product
                              </Button>
                            </div>
                          </Col>
                        </Row>
                      </motion.div>
                    ))}
                  </Col>

                  <Col lg={4}>
                    <motion.div
                      className="wishlist-sidebar"
                      initial={{ opacity: 0, x: 40 }}
                      animate={{ opacity: 1, x: 0 }}
                    >
                      <div className="wishlist-summary-card">
                        <h4>Wishlist Summary</h4>

                        <div className="summary-highlight">
                          <div className="summary-heart">❤</div>

                          <div>
                            <h5>{wishlist.length} Items</h5>
                            <p>
                              All your favorite picks in one place.
                            </p>
                          </div>
                        </div>

                        <div className="wishlist-feature">
                          <h6>Easy Access</h6>
                          <p>
                            View and manage your saved products anytime.
                          </p>
                        </div>

                        <div className="wishlist-feature">
                          <h6>Quick Shopping</h6>
                          <p>
                            Add your favorite products directly to cart.
                          </p>
                        </div>

                        <div className="wishlist-feature">
                          <h6>Premium Collection</h6>
                          <p>
                            Save luxury handcrafted products you love.
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  </Col>
                </Row>
              </div>
            )}
          </AnimatePresence>
        )}
      </Container>

      <Footer />
    </div>
  );
};

export default Wishlist;
