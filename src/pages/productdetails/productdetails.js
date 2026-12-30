import React, { useEffect, useState, useCallback, useRef } from "react";
import {
  Container,
  Row,
  Col,
  Button,
  Form,
  Modal,
  Alert,
  Badge,
  Spinner,
} from "react-bootstrap";
import { motion } from "framer-motion";
import {
  FaStar,
  FaHeart,
  FaShoppingCart,
  FaShoppingBag,
  FaShieldAlt,
  FaChevronLeft,
  FaChevronRight,
  FaUser,
  FaCalendarAlt,
  FaTicketAlt,
  FaCopy,
  FaCheckCircle,
  FaWeight,
  FaRulerCombined,
  FaTag,
  FaTruck,
  FaClock,
  FaRupeeSign,
  FaBox,
  FaShippingFast,
  FaMapMarkerAlt,
  FaInfoCircle,
  FaLeaf,
  FaExclamationTriangle,
  FaUtensils,
  FaAppleAlt,
  FaSeedling,
  FaPalette,
  FaScroll,
  FaVideo,
  FaPlay,
} from "react-icons/fa";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import Header from "../../components/header/header";
import Footer from "../../components/footer/footer";
import { useCart } from "../../context/CartContext";
import { useWishlist } from "../../context/WishlistContext";
import "./productdetails.css";
import Breadcrumb from "../../components/breadcrumb/breadcrumb";
import ReletedProduct from "../../components/reletedproduct/reletedproduct";
import JsonLd from "../../components/JsonLd";
import MetaTags from "../../components/MetaTags";
import { PRODUCT_SEO } from "./productSeo";

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:9000/api";
const COUPON_API_URL =
  process.env.REACT_APP_API_URL || "http://localhost:9000/api";
const VENDOR_IMAGE_BASE = "https://api-vendor.native91.com";
const ADMIN_IMAGE_BASE = "https://api-admin.native91.com";
const ENC_PREFIX = "ENC:";

// Public placeholder that ALWAYS resolves (inline SVG data URI)
const PLACEHOLDER_IMAGE =
  "data:image/svg+xml;base64," +
  btoa(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
      <rect width="600" height="600" fill="#f3f4f6"/>
      <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle"
            font-family="Arial, sans-serif" font-size="22" fill="#9ca3af">
        Image unavailable
      </text>
    </svg>`
  );

// ============================================================
// 🔓 DECODE HELPERS
// ============================================================
const decodeEncodedPath = (encoded) => {
  if (!encoded || typeof encoded !== "string") return null;
  if (!encoded.startsWith(ENC_PREFIX)) return encoded;

  try {
    const token = encoded.substring(ENC_PREFIX.length);
    const normalized = token.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
    const decoded = atob(padded);
    const lastPipe = decoded.lastIndexOf("|");
    if (lastPipe === -1) return null;
    return decoded.substring(0, lastPipe);
  } catch (e) {
    console.error("Failed to decode image path:", e);
    return null;
  }
};

const RichText = ({ html, className = "" }) => {
  if (!html) return null;
  return (
    <div className={className} dangerouslySetInnerHTML={{ __html: html }} />
  );
};

// ✅ FallbackImage: Tries each URL in `candidates` in order.
// Shows PLACEHOLDER_IMAGE only if all fail.
const FallbackImage = ({ candidates, alt = "", style, className }) => {
  const list =
    Array.isArray(candidates) && candidates.length > 0
      ? candidates
      : [PLACEHOLDER_IMAGE];
  const [idx, setIdx] = useState(0);

  // Reset when candidate list changes (e.g. variant switch)
  useEffect(() => {
    setIdx(0);
  }, [list.join("|")]);

  const src = list[Math.min(idx, list.length - 1)];

  return (
    <img
      src={src}
      alt={alt}
      style={style}
      className={className}
      onError={() => {
        if (idx < list.length - 1) setIdx(idx + 1);
      }}
    />
  );
};

const formatPrice = (price) => {
  if (!price && price !== 0) return "0.00";
  const numPrice = typeof price === "string" ? parseFloat(price) : price;
  if (isNaN(numPrice)) return "0.00";
  return numPrice.toFixed(2);
};

const getStockStatus = (stock) => {
  if (!stock && stock !== 0)
    return { label: "In Stock", color: "success", icon: "✅", canAdd: true };
  if (stock === 0)
    return { label: "Out of Stock", color: "danger", icon: "❌", canAdd: false };
  if (stock <= 5)
    return {
      label: `Only ${stock} left! Hurry!`,
      color: "warning",
      icon: "⚠️",
      canAdd: true,
    };
  if (stock <= 10)
    return { label: `Only ${stock} left`, color: "info", icon: "📦", canAdd: true };
  return { label: `${stock} in stock`, color: "success", icon: "✅", canAdd: true };
};

const formatSizeWeight = (product) => {
  if (!product) return null;
  const parts = [];
  if (product.size) parts.push(`Size: ${product.size}`);
  if (product.weight && product.weight > 0) {
    parts.push(`Weight: ${product.weight}${product.weightUnit || ""}`);
  }
  if (product.variant) parts.push(`Variant: ${product.variant}`);
  return parts.length > 0 ? parts : null;
};

const hasDimensions = (product) => {
  if (!product?.dimensions) return false;
  const { length, width, height } = product.dimensions;
  return Number(length) > 0 || Number(width) > 0 || Number(height) > 0;
};

const formatDimensions = (product) => {
  if (!product?.dimensions) return "";
  const { length, width, height, unit } = product.dimensions;
  return `${Number(length) || 0} × ${Number(width) || 0} × ${
    Number(height) || 0
  } ${unit || "cm"}`;
};

const parseDispatchToDays = (text) => {
  if (!text) return { min: 1, max: 2, display: "1-2 days" };
  const t = String(text).toLowerCase().trim();

  const rangeMatch = t.match(/(\d+)\s*[-–to]+\s*(\d+)\s*day/);
  if (rangeMatch) {
    return {
      min: parseInt(rangeMatch[1]),
      max: parseInt(rangeMatch[2]),
      display: `${rangeMatch[1]}–${rangeMatch[2]} days`,
    };
  }
  const singleDayMatch = t.match(/(\d+)\s*day/);
  if (singleDayMatch) {
    const d = parseInt(singleDayMatch[1]);
    return { min: d, max: d, display: `${d} day${d > 1 ? "s" : ""}` };
  }
  const weekRangeMatch = t.match(/(\d+)\s*[-–to]+\s*(\d+)\s*week/);
  if (weekRangeMatch) {
    const wMin = parseInt(weekRangeMatch[1]) * 7;
    const wMax = parseInt(weekRangeMatch[2]) * 7;
    return {
      min: wMin,
      max: wMax,
      display: `${weekRangeMatch[1]}–${weekRangeMatch[2]} weeks`,
    };
  }
  const weekMatch = t.match(/(\d+)\s*week/);
  if (weekMatch) {
    const w = parseInt(weekMatch[1]);
    const days = w * 7;
    return { min: days, max: days, display: `${w} week${w > 1 ? "s" : ""}` };
  }
  return { min: 3, max: 5, display: text };
};

const getShippingDisplay = (product) => {
  if (!product) return null;
  let dispatchRaw = product.shippingTime || "";
  if (dispatchRaw === "Custom" && product.customShippingTime) {
    dispatchRaw = product.customShippingTime;
  }
  if (!dispatchRaw) dispatchRaw = "1 week";
  const dispatchParsed = parseDispatchToDays(dispatchRaw);
  const transitMin = product.estimatedDeliveryDays?.min || 3;
  const transitMax = product.estimatedDeliveryDays?.max || 5;
  const transitDisplay =
    transitMin === transitMax
      ? `${transitMin} days`
      : `${transitMin}–${transitMax} days`;
  const totalMin = dispatchParsed.min + transitMin;
  const totalMax = dispatchParsed.max + transitMax;
  const totalDisplay =
    totalMin === totalMax ? `${totalMin} days` : `${totalMin}–${totalMax} days`;
  const charge = product.shippingCharge || 0;
  const isFree =
    product.isFreeShipping !== undefined ? product.isFreeShipping : true;
  const chargeText = isFree ? "Free" : `₹${charge}`;

  return {
    dispatchText: dispatchParsed.display,
    dispatchMin: dispatchParsed.min,
    dispatchMax: dispatchParsed.max,
    transitText: transitDisplay,
    deliveryRange: totalDisplay,
    totalMin,
    totalMax,
    chargeText,
    charge,
    isFree,
  };
};

const decodeSlug = (slug) => {
  if (!slug) return "";
  return slug.replace(/-/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
};

const createSlug = (name) => {
  if (!name) return "";
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

const toIdString = (id) => {
  if (!id) return null;
  if (typeof id === "string") return id.trim() || null;
  if (id.$oid) return id.$oid;
  if (typeof id.toString === "function") {
    const str = id.toString();
    return str && str !== "[object Object]" ? str : null;
  }
  return null;
};

const generateFallbackId = (color, size, price, idx) => {
  const base = `${color || ""}_${size || ""}_${price || 0}`.trim();
  return base ? `fb_${base.replace(/[^a-zA-Z0-9]/g, "_")}` : `fb_idx_${idx}`;
};

const normalizeVariants = (product) => {
  if (!product) return [];

  if (
    product.variants &&
    Array.isArray(product.variants) &&
    product.variants.length > 0
  ) {
    return product.variants.map((v, idx) => {
      const color = v.color || v.colorName || v.name || "";
      const size = v.size || v.sizeName || "";
      const price = v.price || 0;
      let id = toIdString(v._id);
      if (!id) id = generateFallbackId(color, size, price, idx);

      let imageArr = [];
      if (Array.isArray(v.images) && v.images.length > 0) {
        imageArr = v.images.filter(Boolean);
      }
      if (imageArr.length === 0 && v.image) {
        imageArr = [v.image];
      }

      return {
        _id: id,
        color,
        size,
        price,
        stock: v.stock !== undefined ? v.stock : 0,
        images: imageArr,
        image: imageArr[0] || "",
        isAvailable:
          v.isAvailable !== undefined ? v.isAvailable : v.stock !== 0,
        __hasRealId: !!v._id,
      };
    });
  }

  if (
    product.colors &&
    Array.isArray(product.colors) &&
    product.colors.length > 0
  ) {
    return product.colors.map((c, idx) => {
      if (typeof c === "string") {
        return {
          _id: generateFallbackId(c, "", product.price || 0, idx),
          color: c,
          size: "",
          price: product.price || 0,
          stock: product.stock || 0,
          images: [],
          image: "",
          isAvailable: (product.stock || 0) > 0,
          __hasRealId: false,
        };
      }
      const color = c.name || c.color || c.colorName || "";
      const size = c.size || "";
      const price = c.price || product.price || 0;
      const id =
        toIdString(c._id) || generateFallbackId(color, size, price, idx);
      const imgArr = c.image ? [c.image] : [];
      return {
        _id: id,
        color,
        size,
        price,
        stock: c.stock !== undefined ? c.stock : product.stock || 0,
        images: imgArr,
        image: imgArr[0] || "",
        isAvailable:
          c.isAvailable !== undefined
            ? c.isAvailable
            : (c.stock || product.stock || 0) > 0,
        __hasRealId: !!c._id,
      };
    });
  }

  return [];
};

const waitForFastrrSDK = (maxWait = 10000) => {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const check = () => {
      if (
        window.HeadlessCheckout &&
        typeof window.HeadlessCheckout.addToCart === "function"
      ) {
        resolve(true);
      } else if (Date.now() - start > maxWait) {
        reject(new Error("Fastrr SDK load timeout"));
      } else {
        setTimeout(check, 200);
      }
    };
    check();
  });
};

const isMobileDevice = () =>
  typeof window !== "undefined" &&
  /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  );

const Productdetails = () => {
  const { slug } = useParams();
  const navigate = useNavigate();

  const { addToCart, setShowCart, fetchCart } = useCart();
  const { addToWishlist, removeFromWishlist, isInWishlist, fetchWishlist } =
    useWishlist();

  const [product, setProduct] = useState(null);
  const [qty, setQty] = useState(1);
  const [activeImg, setActiveImg] = useState("");
  const [loading, setLoading] = useState(true);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [error, setError] = useState(null);
  const [isInWishlistState, setIsInWishlistState] = useState(false);
  const [productImages, setProductImages] = useState([]);
  const [originalProductImages, setOriginalProductImages] = useState([]);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [isBuyingNow, setIsBuyingNow] = useState(false);
  const [isTogglingWishlist, setIsTogglingWishlist] = useState(false);
  const [stock, setStock] = useState(0);
  const [isImageFullscreen, setIsImageFullscreen] = useState(false);
  const [isImageZoomed, setIsImageZoomed] = useState(false);
  const [zoomPosition, setZoomPosition] = useState({ x: 50, y: 50 });
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [selectedColor, setSelectedColor] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [variants, setVariants] = useState([]);

  const [productVideos, setProductVideos] = useState([]);
  const [activeVideo, setActiveVideo] = useState(null);
  const [showVideoLightbox, setShowVideoLightbox] = useState(false);
  const [mediaMode, setMediaMode] = useState("image");

  const [brandDescription, setBrandDescription] = useState("");
  const [brandName, setBrandName] = useState("");
  const [brandLogo, setBrandLogo] = useState(null);
  const [brandLoading, setBrandLoading] = useState(false);

  const [vendorCoupons, setVendorCoupons] = useState([]);
  const [showCoupons, setShowCoupons] = useState(false);
  const [couponLoading, setCouponLoading] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [discountedPrice, setDiscountedPrice] = useState(null);

  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewData, setReviewData] = useState({
    userName: "",
    rating: 0,
    review: "",
  });
  const [reviewError, setReviewError] = useState("");
  const [reviewSuccess, setReviewSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [customFieldInput, setCustomFieldInput] = useState("");
  const [customFieldError, setCustomFieldError] = useState("");

  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  // ============================================================
  // ✅ CASCADING IMAGE URL BUILDER
  // Returns an ordered array of candidate URLs. The <FallbackImage>
  // walks this array on error until one loads or we hit placeholder.
  // ============================================================
  const buildImageCandidates = useCallback((image) => {
    if (!image) return [PLACEHOLDER_IMAGE];

    let img = image;
    if (Array.isArray(image)) {
      if (image.length === 0) return [PLACEHOLDER_IMAGE];
      img = image[0];
    }
    let imgStr = String(img).trim();
    if (!imgStr) return [PLACEHOLDER_IMAGE];

    // Decode ENC:… prefixed paths
    if (imgStr.startsWith(ENC_PREFIX)) {
      const decoded = decodeEncodedPath(imgStr);
      if (!decoded) return [PLACEHOLDER_IMAGE];
      imgStr = decoded;
    } else {
      const decoded = decodeEncodedPath(imgStr);
      if (decoded) imgStr = decoded;
    }

    // Absolute URL — only one candidate (plus placeholder as last resort)
    if (imgStr.startsWith("http://") || imgStr.startsWith("https://")) {
      return [imgStr, PLACEHOLDER_IMAGE];
    }

    const clean = imgStr.replace(/^\/+/, "");
    const candidates = [];

    if (
      clean.startsWith("uploads/") ||
      clean.startsWith("images/") ||
      clean.startsWith("public/") ||
      clean.startsWith("videos/")
    ) {
      candidates.push(`${VENDOR_IMAGE_BASE}/${clean}`);
      candidates.push(`${ADMIN_IMAGE_BASE}/${clean}`);
    } else {
      // Bare filename like "PH-TOS-WH-V0GS_1.jpg" — probe common folders
      candidates.push(`${VENDOR_IMAGE_BASE}/uploads/${clean}`);
      candidates.push(`${VENDOR_IMAGE_BASE}/public/${clean}`);
      candidates.push(`${VENDOR_IMAGE_BASE}/images/${clean}`);
      candidates.push(`${ADMIN_IMAGE_BASE}/uploads/${clean}`);
    }

    candidates.push(PLACEHOLDER_IMAGE);
    return candidates;
  }, []);

  // Backwards-compatible single-URL helper
  const getImageUrl = useCallback(
    (image) => buildImageCandidates(image)[0],
    [buildImageCandidates]
  );

  const getVideoUrl = useCallback((video) => {
    if (!video) return null;

    let vid = video;
    if (Array.isArray(video)) {
      if (video.length === 0) return null;
      vid = video[0];
    }
    let vidStr = String(vid).trim();
    if (!vidStr) return null;

    if (vidStr.startsWith(ENC_PREFIX)) {
      const decoded = decodeEncodedPath(vidStr);
      if (!decoded) return null;
      vidStr = decoded;
    } else {
      const decoded = decodeEncodedPath(vidStr);
      if (decoded) vidStr = decoded;
    }

    if (vidStr.startsWith("http://") || vidStr.startsWith("https://"))
      return vidStr;

    const clean = vidStr.replace(/^\/+/, "");
    if (
      clean.startsWith("uploads/") ||
      clean.startsWith("videos/") ||
      clean.startsWith("public/")
    ) {
      return `${VENDOR_IMAGE_BASE}/${clean}`;
    }
    return `${VENDOR_IMAGE_BASE}/uploads/${clean}`;
  }, []);

  const getVariantImageCandidates = useCallback(
    (imagePath) => buildImageCandidates(imagePath),
    [buildImageCandidates]
  );

  // Returns ARRAY OF CANDIDATE ARRAYS: [[url1,url2,...], [url1,...]]
  const getAllImageCandidatesFromProduct = useCallback(
    (product) => {
      if (!product) return [[PLACEHOLDER_IMAGE]];

      const rawImages = [];
      if (Array.isArray(product.image) && product.image.length > 0) {
        rawImages.push(...product.image);
      } else if (typeof product.image === "string" && product.image.trim()) {
        rawImages.push(product.image);
      }

      if (rawImages.length === 0) {
        const fallbackFields = ["images", "productImages", "gallery"];
        for (const field of fallbackFields) {
          if (Array.isArray(product[field]) && product[field].length > 0) {
            rawImages.push(...product[field]);
            break;
          } else if (
            typeof product[field] === "string" &&
            product[field].trim()
          ) {
            rawImages.push(product[field]);
            break;
          }
        }
      }

      const candidates = rawImages
        .filter((img) => img && typeof img === "string" && img.trim())
        .map((img) => buildImageCandidates(img));

      return candidates.length > 0 ? candidates : [[PLACEHOLDER_IMAGE]];
    },
    [buildImageCandidates]
  );

  const getAllVideosFromProduct = useCallback(
    (product) => {
      if (!product) return [];
      const raw = [];
      if (Array.isArray(product.videos) && product.videos.length > 0) {
        raw.push(...product.videos);
      } else if (typeof product.videos === "string" && product.videos.trim()) {
        raw.push(product.videos);
      }
      return raw
        .filter((v) => v && typeof v === "string" && v.trim())
        .map((v) => getVideoUrl(v))
        .filter(Boolean);
    },
    [getVideoUrl]
  );

  const fetchBrandDetails = useCallback(async (companyName) => {
    if (!companyName) return;
    setBrandLoading(true);

    const normalizeImageUrl = (logo) => {
      if (!logo) return null;
      if (typeof logo === "object" && !Array.isArray(logo)) {
        if (logo.image && typeof logo.image === "string") logo = logo.image;
        else if (logo.url && typeof logo.url === "string") logo = logo.url;
        else return null;
      }
      if (Array.isArray(logo)) logo = logo[0];
      if (!logo || typeof logo !== "string") return null;
      if (logo.startsWith("http://") || logo.startsWith("https://"))
        return logo;
      const clean = logo.replace(/^\/+/, "");
      if (clean.startsWith("images/")) return `${ADMIN_IMAGE_BASE}/${clean}`;
      if (clean.startsWith("uploads/") || clean.startsWith("public/"))
        return `${VENDOR_IMAGE_BASE}/${clean}`;
      return `${ADMIN_IMAGE_BASE}/uploads/${clean}`;
    };

    try {
      const response = await axios.get(`${API_URL}/companies`, {
        timeout: 15000,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
      });

      let companiesData = [];
      if (response.data) {
        if (response.data.success && Array.isArray(response.data.companies)) {
          companiesData = response.data.companies;
        } else if (Array.isArray(response.data)) {
          companiesData = response.data;
        } else if (
          response.data.companies &&
          Array.isArray(response.data.companies)
        ) {
          companiesData = response.data.companies;
        }
      }

      const matchedCompany = companiesData.find((c) => {
        const cName = (c.name || "").toLowerCase().trim();
        const targetName = companyName.toLowerCase().trim();
        return cName === targetName;
      });

      if (matchedCompany) {
        setBrandName(matchedCompany.name || companyName);
        const description =
          matchedCompany.description ||
          `${matchedCompany.name} - Premium brand on Native91`;
        setBrandDescription(description);
        setBrandLogo(
          matchedCompany.logo ? normalizeImageUrl(matchedCompany.logo) : null
        );
      } else {
        setBrandName(companyName);
        setBrandDescription(`${companyName} - Premium brand on Native91`);
        setBrandLogo(null);
      }
    } catch (err) {
      setBrandName(companyName);
      setBrandDescription(`${companyName} - Premium brand on Native91`);
      setBrandLogo(null);
    } finally {
      setBrandLoading(false);
    }
  }, []);

  const calculateDiscountedPrice = useCallback(
    (coupon) => {
      if (!product || !coupon) return null;

      const basePrice =
        selectedVariant && selectedVariant.price > 0
          ? parseFloat(selectedVariant.price)
          : parseFloat(product.price);

      let discountAmount = 0;
      const discount = coupon.discount || coupon.discountValue || 0;
      const type = coupon.type || coupon.discountType || "percentage";
      const maxDiscount = coupon.maxDiscount || 0;

      if (type === "percentage") {
        discountAmount = (basePrice * discount) / 100;
        if (maxDiscount && discountAmount > maxDiscount)
          discountAmount = maxDiscount;
      } else {
        discountAmount = Math.min(discount, basePrice);
      }

      const newPrice = basePrice - discountAmount;
      return {
        originalPrice: basePrice,
        discountAmount,
        discountedPrice: newPrice,
        savingsPercentage: ((discountAmount / basePrice) * 100).toFixed(0),
      };
    },
    [product, selectedVariant]
  );

  const applyCoupon = async (coupon) => {
    try {
      const guestId = localStorage.getItem("guestId");
      if (!guestId) {
        alert("Please add product to cart first.");
        return;
      }

      const couponProducts = coupon.products || coupon.productIds || [];
      if (couponProducts.length > 0) {
        const isProductValid = couponProducts.some(
          (id) => id.toString() === product._id.toString()
        );
        if (!isProductValid) {
          alert("This coupon is not valid for this product.");
          return;
        }
      }

      await axios.post(`${API_URL}/coupons/user/apply`, {
        guestId,
        code: coupon.code,
        productId: product._id,
      });

      const priceInfo = calculateDiscountedPrice(coupon);
      setAppliedCoupon(coupon);
      setDiscountedPrice(priceInfo);

      localStorage.setItem("appliedCoupon", JSON.stringify(coupon));
      localStorage.setItem("discountedPrice", JSON.stringify(priceInfo));
      localStorage.setItem("appliedProductId", product._id);

      alert(`Coupon ${coupon.code} applied successfully`);
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Failed to apply coupon");
    }
  };

  const removeCoupon = async () => {
    try {
      const guestId = localStorage.getItem("guestId");
      if (guestId)
        await axios.delete(`${API_URL}/coupons/user/remove/${guestId}`);

      localStorage.removeItem("appliedCoupon");
      localStorage.removeItem("discountedPrice");
      localStorage.removeItem("appliedProductId");
      setAppliedCoupon(null);
      setDiscountedPrice(null);
    } catch (err) {
      console.log(err);
    }
  };

  const fetchVendorCoupons = useCallback(async () => {
    if (!product?._id || !isMounted.current) {
      setVendorCoupons([]);
      return;
    }
    setCouponLoading(true);
    try {
      const productId = product._id;
      const companyName =
        product?.company || product?.vendor || product?.vendorName;

      const storedProductId = localStorage.getItem("appliedProductId");
      if (storedProductId && storedProductId !== productId) {
        localStorage.removeItem("appliedCoupon");
        localStorage.removeItem("discountedPrice");
        localStorage.removeItem("appliedProductId");
        setAppliedCoupon(null);
        setDiscountedPrice(null);
      }

      try {
        const response = await axios.get(
          `${COUPON_API_URL}/coupons/public/product/${productId}`
        );
        if (
          response.data.success &&
          response.data.coupons &&
          isMounted.current
        ) {
          const validCoupons = response.data.coupons.filter((coupon) => {
            const cp = coupon.products || coupon.productIds || [];
            if (cp.length === 0) return true;
            return cp.some((id) => id.toString() === productId.toString());
          });
          setVendorCoupons(validCoupons);
          return;
        }
      } catch (err) {
        console.error("Product coupon fetch failed:", err);
      }

      if (companyName && isMounted.current) {
        try {
          const response = await axios.get(
            `${COUPON_API_URL}/coupons/public/company/${encodeURIComponent(
              companyName
            )}`,
            { params: { productId } }
          );
          if (
            response.data.success &&
            response.data.coupons &&
            isMounted.current
          ) {
            const validCoupons = response.data.coupons.filter((coupon) => {
              const cp = coupon.products || coupon.productIds || [];
              if (cp.length === 0) return true;
              return cp.some((id) => id.toString() === productId.toString());
            });
            setVendorCoupons(validCoupons);
            return;
          }
        } catch (err) {
          console.error("Company coupon fetch failed:", err);
        }
      }

      if (isMounted.current) setVendorCoupons([]);
    } catch (err) {
      console.error("Error in fetchVendorCoupons:", err);
      if (isMounted.current) setVendorCoupons([]);
    } finally {
      if (isMounted.current) setCouponLoading(false);
    }
  }, [product]);

  const fetchReviews = async (productId) => {
    try {
      const id = productId || product?._id;
      if (!id) return;
      const response = await axios.get(`${API_URL}/products/${id}/reviews`);

      const reviewsData = response.data.reviews || [];
      const sanitizedReviews = reviewsData.map((review) => ({
        _id: String(review._id || ""),
        userName: String(review.userName || "Anonymous"),
        rating: typeof review.rating === "number" ? review.rating : 0,
        review: String(review.review || ""),
        createdAt: review.createdAt || new Date().toISOString(),
      }));

      setReviews(sanitizedReviews);
      setAverageRating(response.data.averageRating || 0);
      setTotalReviews(response.data.totalReviews || 0);
    } catch (err) {
      setReviews([]);
      setAverageRating(0);
      setTotalReviews(0);
    }
  };

  const fetchReviews = async (productId) => {
    try {
      const id = productId || product?._id;
      if (!id) return;
      const response = await axios.get(`${API_URL}/products/${id}/reviews`);

      const reviewsData = response.data.reviews || [];
      const sanitizedReviews = reviewsData.map((review) => ({
        _id: String(review._id || ""),
        userName: String(review.userName || "Anonymous"),
        rating: typeof review.rating === "number" ? review.rating : 0,
        review: String(review.review || ""),
        createdAt: review.createdAt || new Date().toISOString(),
      }));

      setReviews(sanitizedReviews);
      setAverageRating(response.data.averageRating || 0);
      setTotalReviews(response.data.totalReviews || 0);
    } catch (err) {
      setReviews([]);
      setAverageRating(0);
      setTotalReviews(0);
    }
  };

  useEffect(() => {
    const fetchProduct = async () => {
      if (!slug) return;
      try {
        setLoading(true);
        setError(null);

        let foundProduct = null;

        if (slug.length === 24) {
          try {
            const productResponse = await axios.get(`${API_URL}/product/${slug}`);
            if (productResponse.data) foundProduct = productResponse.data;
          } catch (idErr) {
            console.log("ID fetch failed, trying all products...");
          }
        }

        if (!foundProduct) {
          const productName = decodeSlug(slug);
          const response = await axios.get(`${API_URL}/products`);
          if (!isMounted.current) return;

          const products = response.data;
          foundProduct = products.find(
            (p) => p.name && p.name.toLowerCase() === productName.toLowerCase()
          );
          if (!foundProduct) {
            const productSlug = createSlug(productName);
            foundProduct = products.find(
              (p) => p.name && createSlug(p.name) === productSlug
            );
          }
        }

        if (!foundProduct) throw new Error(`Product "${slug}" not found`);
        if (!isMounted.current) return;

        setProduct(foundProduct);
        setStock(foundProduct.stock || 0);

        const videoList = getAllVideosFromProduct(foundProduct);
        setProductVideos(videoList);
        setActiveVideo(videoList[0] || null);
        setMediaMode("image");

        setCustomFieldInput("");
        setCustomFieldError("");

        const normalizedVariants = normalizeVariants(foundProduct);
        setVariants(normalizedVariants);

        // ✅ use candidate arrays
        const allImageCandidates = getAllImageCandidatesFromProduct(foundProduct);
        setProductImages(allImageCandidates);
        setOriginalProductImages(allImageCandidates);
        if (allImageCandidates.length > 0) {
          setActiveImg(allImageCandidates[0][0]);
          setCurrentImageIndex(0);
        } else {
          setActiveImg(PLACEHOLDER_IMAGE);
        }

        await fetchReviews(foundProduct._id);
        const guestId = localStorage.getItem("guestId");
        if (guestId) {
          await fetchWishlist();
          const inWishlist = await isInWishlist(foundProduct._id);
          setIsInWishlistState(inWishlist);
        }

        const companyName =
          foundProduct.company || foundProduct.vendor || foundProduct.vendorName;
        if (companyName) await fetchBrandDetails(companyName);
      } catch (err) {
        console.error("Product fetch error:", err);
        if (isMounted.current) {
          setError(
            err.response?.data?.message ||
              err.message ||
              "Failed to load product."
          );
        }
      } finally {
        if (isMounted.current) setLoading(false);
      }
    };
    fetchProduct();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    slug,
    getAllImageCandidatesFromProduct,
    getAllVideosFromProduct,
    fetchWishlist,
    fetchBrandDetails,
  ]);

  useEffect(() => {
    const checkWishlist = async () => {
      if (product?._id) {
        try {
          const inWishlist = await isInWishlist(product._id);
          setIsInWishlistState(inWishlist);
        } catch (error) {
          console.error("Error checking wishlist:", error);
        }
      }
    };
    checkWishlist();
  }, [product, isInWishlist]);

  const toggleWishlist = async () => {
    if (!product || isTogglingWishlist) return;
    setIsTogglingWishlist(true);
    try {
      let guestId = localStorage.getItem("guestId");
      if (!guestId) {
        guestId =
          "guest_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9);
        localStorage.setItem("guestId", guestId);
      }
      if (isInWishlistState) {
        await removeFromWishlist(product._id);
        setIsInWishlistState(false);
        alert("Removed from wishlist");
      } else {
        await addToWishlist({
          productId: product._id,
          name: product.name,
          price: product.price,
          image: Array.isArray(product.image)
            ? product.image[0]
            : product.image,
          company: product.company || "Native91",
        });
        setIsInWishlistState(true);
        alert("Added to wishlist!");
      }
      window.dispatchEvent(new Event("wishlistUpdated"));
    } catch (error) {
      alert("Something went wrong. Please try again.");
    } finally {
      setIsTogglingWishlist(false);
    }
  };

  const handleVariantSelect = (variant) => {
    if (!variant || variant.isAvailable === false || variant.stock === 0)
      return;

    if (selectedVariant && selectedVariant._id === variant._id) {
      setSelectedVariant(null);
      setSelectedColor("");
      setSelectedSize("");
      setStock(product?.stock || 0);

      setProductImages(originalProductImages);
      if (originalProductImages.length > 0) {
        setActiveImg(originalProductImages[0][0]);
        setCurrentImageIndex(0);
      } else {
        setActiveImg(PLACEHOLDER_IMAGE);
      }
      return;
    }

    setSelectedVariant(variant);
    setSelectedColor(variant.color || "");
    setSelectedSize(variant.size || "");

    setStock(variant.stock || 0);
    if (qty > variant.stock) setQty(Math.max(1, variant.stock));

    // Build variant gallery using candidate arrays.
    const variantImageCandidates = (variant.images || [])
      .filter(Boolean)
      .map((img) => getVariantImageCandidates(img));

    if (variantImageCandidates.length > 0) {
      setProductImages(variantImageCandidates);
      setActiveImg(variantImageCandidates[0][0]);
      setCurrentImageIndex(0);
    } else if (variant.image) {
      const single = getVariantImageCandidates(variant.image);
      setProductImages([single]);
      setActiveImg(single[0]);
      setCurrentImageIndex(0);
    } else {
      setProductImages(originalProductImages);
      if (originalProductImages.length > 0) {
        setActiveImg(originalProductImages[0][0]);
        setCurrentImageIndex(0);
      } else {
        setActiveImg(PLACEHOLDER_IMAGE);
      }
    }
    setMediaMode("image");
  };

  const handleReviewChange = (e) => {
    const { name, value } = e.target;
    setReviewData((prev) => ({ ...prev, [name]: value }));
  };

  const handleRatingChange = (newRating) => {
    setReviewData((prev) => ({ ...prev, rating: newRating }));
  };

  const handleSubmitReview = async () => {
    if (!reviewData.rating || reviewData.rating === 0) {
      setReviewError("Please select a rating");
      return;
    }
    if (!reviewData.review.trim()) {
      setReviewError("Please write your review");
      return;
    }
    if (!reviewData.userName.trim()) {
      setReviewError("Please enter your name");
      return;
    }

    setSubmitting(true);
    setReviewError("");

    try {
      const response = await axios.post(
        `${API_URL}/products/${product._id}/review`,
        {
          rating: reviewData.rating,
          review: reviewData.review,
          userName: reviewData.userName,
        }
      );

      if (response.data.message) {
        setReviewSuccess("Thank you for your review!");
        setReviewData({ userName: "", rating: 0, review: "" });
        await fetchReviews(product._id);
        setTimeout(() => {
          setShowReviewModal(false);
          setReviewSuccess("");
        }, 2000);
      }
    } catch (err) {
      setReviewError(err.response?.data?.message || "Failed to submit review.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddToCart = async () => {
    if (!product) return;

    if (hasCustomField && !customFieldInput.trim()) {
      setCustomFieldError(`${customFieldLabel} is required`);
      document.querySelector(".custom-field-section")?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      return;
    }

    setIsAddingToCart(true);
    try {
      let guestId = localStorage.getItem("guestId");
      if (!guestId) {
        guestId =
          "guest_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9);
        localStorage.setItem("guestId", guestId);
      }

      const strictVariantId =
        selectedVariant && selectedVariant._id
          ? String(selectedVariant._id)
          : null;

      const basePrice =
        selectedVariant && selectedVariant.price > 0
          ? selectedVariant.price
          : product.price;

      const finalPrice = discountedPrice
        ? discountedPrice.discountedPrice
        : basePrice;

      const primaryImage =
        selectedVariant && selectedVariant.image
          ? selectedVariant.image
          : Array.isArray(product.image) && product.image.length > 0
          ? product.image[0]
          : product.image || "";

      await addToCart({
        productId: String(product._id),
        name: product.name,
        price: parseFloat(finalPrice),
        originalPrice: parseFloat(basePrice),
        image: primaryImage,
        quantity: parseInt(qty),
        discountAmount: discountedPrice ? discountedPrice.discountAmount : 0,
        couponCode: appliedCoupon ? appliedCoupon.code : null,
        stock: stock,

        variantId: strictVariantId,
        selectedColor: selectedVariant?.color || "",
        selectedSize: selectedVariant?.size || "",
        variantImage: selectedVariant?.image || "",
        variantPrice: selectedVariant?.price || 0,

        size: selectedVariant?.size || product.size || "",
        weight: product.weight || 0,
        weightUnit: product.weightUnit || "",
        variant: product.variant || "",
        ingredients: product.ingredients || "",
        company: product.company || "N/A",
        vendorId: product.vendorId || null,
        customFieldLabel: hasCustomField ? customFieldLabel : null,
        customFieldValue: hasCustomField ? customFieldInput.trim() : null,
      });

      setShowCart(true);
      window.dispatchEvent(new Event("cartUpdated"));
    } catch (error) {
      alert(error.response?.data?.message || "Failed to add to cart.");
    } finally {
      setIsAddingToCart(false);
    }
  };

  const handleBuyNow = async () => {
    const effectiveStockCheck = selectedVariant
      ? selectedVariant.stock || 0
      : stock;

    if (effectiveStockCheck === 0) {
      alert("Sorry, this product is out of stock!");
      return;
    }

    if (hasCustomField && !customFieldInput.trim()) {
      setCustomFieldError(`${customFieldLabel} is required`);
      document.querySelector(".custom-field-section")?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      return;
    }

    setIsBuyingNow(true);

    try {
      const buyNowId =
        "buynow_" +
        Date.now() +
        "_" +
        Math.random().toString(36).substr(2, 9);

      const strictVariantId =
        selectedVariant && selectedVariant._id
          ? String(selectedVariant._id)
          : null;

      const basePrice =
        selectedVariant && selectedVariant.price > 0
          ? selectedVariant.price
          : product.price;

      const finalPrice = discountedPrice
        ? discountedPrice.discountedPrice
        : basePrice;

      const primaryImage =
        selectedVariant && selectedVariant.image
          ? selectedVariant.image
          : Array.isArray(product.image) && product.image.length > 0
          ? product.image[0]
          : product.image || "";

      const buyNowItem = {
        productId: String(product._id),
        name: product.name,
        price: parseFloat(finalPrice),
        originalPrice: parseFloat(basePrice),
        image: primaryImage,
        quantity: parseInt(qty),
        discountAmount: discountedPrice ? discountedPrice.discountAmount : 0,
        couponCode: appliedCoupon ? appliedCoupon.code : null,
        stock: effectiveStockCheck,

        variantId: strictVariantId,
        selectedColor: selectedVariant?.color || "",
        selectedSize: selectedVariant?.size || "",
        variantImage: selectedVariant?.image || "",
        variantPrice: selectedVariant?.price || 0,

        size: selectedVariant?.size || product.size || "",
        weight: product.weight || 0,
        weightUnit: product.weightUnit || "",
        variant: product.variant || "",
        ingredients: product.ingredients || "",
        company: product.company || "N/A",
        vendorId: product.vendorId || null,
        customFieldLabel: hasCustomField ? customFieldLabel : null,
        customFieldValue: hasCustomField ? customFieldInput.trim() : null,
      };

      await axios.post(`${API_URL}/cart/add`, {
        guestId: buyNowId,
        product: buyNowItem,
      });

      try {
        const checkRes = await axios.post(
          `${API_URL}/order/check-fastrr-compatibility`,
          {
            cartItems: [
              { productId: buyNowItem.productId, name: buyNowItem.name },
            ],
          }
        );

        if (!checkRes.data.compatible) {
          try {
            await axios.delete(`${API_URL}/cart/clear/${buyNowId}`);
          } catch (cleanupErr) {
            console.warn("Buy Now cart cleanup failed:", cleanupErr.message);
          }

          alert(
            `⚠️ Fast Checkout unavailable for this product.\n\n` +
              `Reason: ${
                checkRes.data.reason || "Product not found in Fastrr catalog."
              }`
          );
          setIsBuyingNow(false);
          return;
        }
      } catch (checkErr) {
        console.error("Compat check error:", checkErr);
        try {
          await axios.delete(`${API_URL}/cart/clear/${buyNowId}`);
        } catch (cleanupErr) {
          console.warn("Buy Now cart cleanup failed:", cleanupErr.message);
        }
        alert("Fastrr checkout is currently unavailable. Please try again.");
        setIsBuyingNow(false);
        return;
      }

      const placeholderAddress = {
        name: "Guest Customer",
        email: "guest@native91.com",
        phone: "9999999999",
        address: "Will be provided at Fastrr checkout",
        city: "Mumbai",
        state: "Maharashtra",
        pincode: "400001",
        country: "India",
      };

      const cartSubtotal = buyNowItem.price * buyNowItem.quantity;

      const tokenRes = await axios.post(
        `${API_URL}/order/shiprocket-checkout`,
        {
          guestId: buyNowId,
          shippingAddress: placeholderAddress,
          cartItems: [
            {
              productId: buyNowItem.productId,
              variantId: buyNowItem.variantId,
              name: buyNowItem.name,
              price: buyNowItem.price,
              quantity: buyNowItem.quantity,
              image: buyNowItem.image,
              selectedColor: buyNowItem.selectedColor || "",
              selectedSize: buyNowItem.selectedSize || "",
              customFieldLabel: buyNowItem.customFieldLabel || null,
              customFieldValue: buyNowItem.customFieldValue || null,
            },
          ],
          couponCode: appliedCoupon?.code || null,
          subtotal: cartSubtotal,
          total: cartSubtotal,
          shippingCost: 0,
          couponDiscount: discountedPrice
            ? discountedPrice.discountAmount
            : 0,
        }
      );

      if (!tokenRes.data.success || !tokenRes.data.accessToken) {
        try {
          await axios.delete(`${API_URL}/cart/clear/${buyNowId}`);
        } catch (cleanupErr) {
          console.warn("Buy Now cart cleanup failed:", cleanupErr.message);
        }
        alert(tokenRes.data.message || "Failed to initialize Fastrr checkout");
        setIsBuyingNow(false);
        return;
      }

      const token = tokenRes.data.accessToken;
      const fastrrOrderId = tokenRes.data.orderId;

      try {
        await waitForFastrrSDK(8000);
      } catch (sdkErr) {
        alert("Fastrr SDK not loaded. Please refresh the page.");
        setIsBuyingNow(false);
        return;
      }

      const dummyEvent = {
        preventDefault: () => {},
        stopPropagation: () => {},
      };

      setIsBuyingNow(false);

      setTimeout(
        () => {
          try {
            window.HeadlessCheckout.addToCart(dummyEvent, token, {
              fallbackUrl: `${window.location.origin}/order-complete?orderId=${fastrrOrderId}`,
            });
          } catch (iframeErr) {
            console.error("Fastrr iframe error:", iframeErr);
            alert("Failed to open Fastrr checkout.");
          }
        },
        isMobileDevice() ? 400 : 50
      );
    } catch (error) {
      console.error("Buy Now error:", error);
      alert(
        error.response?.data?.message ||
          "Failed to start checkout. Please try again."
      );
      setIsBuyingNow(false);
    }
  };

  const renderStars = (rating) => {
    const numRating =
      typeof rating === "number" ? rating : parseFloat(rating) || 0;
    return (
      <div className="stars-display">
        {[...Array(5)].map((_, i) => (
          <FaStar
            key={i}
            color={i < Math.floor(numRating) ? "#ffc107" : "#e4e5e9"}
            size={16}
          />
        ))}
        <span className="ms-2 text-muted">{numRating.toFixed(1)}</span>
      </div>
    );
  };

  useEffect(() => {
    const coupon = localStorage.getItem("appliedCoupon");
    const price = localStorage.getItem("discountedPrice");
    const storedProductId = localStorage.getItem("appliedProductId");

    if (coupon && price && storedProductId && product?._id) {
      if (storedProductId === product._id) {
        setAppliedCoupon(JSON.parse(coupon));
        setDiscountedPrice(JSON.parse(price));
      } else {
        localStorage.removeItem("appliedCoupon");
        localStorage.removeItem("discountedPrice");
        localStorage.removeItem("appliedProductId");
        setAppliedCoupon(null);
        setDiscountedPrice(null);
      }
    }
  }, [product]);

  useEffect(() => {
    if (product) fetchVendorCoupons();
  }, [product, fetchVendorCoupons]);

  if (loading) {
    return (
      <>
        <Header />
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-3">Loading product details...</p>
        </div>
        <Footer />
      </>
    );
  }

  if (error || !product) {
    return (
      <>
        <Header />
        <div className="text-center py-5">
          <div
            className="alert alert-danger mx-auto"
            style={{ maxWidth: "500px" }}
          >
            <h4>Error Loading Product</h4>
            <p>{error || "Product not found"}</p>
            <div className="d-flex justify-content-center gap-2 flex-wrap">
              <Button variant="primary" onClick={() => navigate(-1)}>
                Go Back
              </Button>
              <Button
                variant="outline-secondary"
                onClick={() => window.location.reload()}
                className="ms-2"
              >
                Try Again
              </Button>
            </div>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  // =====================================
  // PRODUCT PRICE AND STOCK FOR SEO
  // =====================================
  const basePrice =
    selectedVariant && selectedVariant.price > 0
      ? selectedVariant.price
      : product.price;

  const displayPrice = discountedPrice
    ? discountedPrice.discountedPrice
    : basePrice;
  const originalPrice = basePrice;

  const effectiveStock = selectedVariant ? selectedVariant.stock || 0 : stock;
  const stockStatus = getStockStatus(effectiveStock);

  const sizeWeightInfo = formatSizeWeight(product);
  const shippingInfo = getShippingDisplay(product);

  const showDimensions = hasDimensions(product);
  const dimensionsText = formatDimensions(product);

  const hasIngredients =
    product.ingredients ||
    (product.ingredientsList && product.ingredientsList.length > 0);
  const hasAllergens = product.allergens && product.allergens.length > 0;
  const hasNutritionalInfo =
    product.nutritionalInfo &&
    (product.nutritionalInfo.servingSize ||
      product.nutritionalInfo.calories > 0 ||
      product.nutritionalInfo.protein > 0 ||
      product.nutritionalInfo.carbohydrates > 0 ||
      product.nutritionalInfo.fat > 0);
  const hasDietaryInfo =
    product.dietaryInfo &&
    (product.dietaryInfo.isVegetarian ||
      product.dietaryInfo.isVegan ||
      product.dietaryInfo.isGlutenFree ||
      product.dietaryInfo.isDairyFree ||
      product.dietaryInfo.isNutFree ||
      product.dietaryInfo.isOrganic);

  const customFieldEnabled =
    product?.customField &&
    (product.customField.enabled === true ||
      product.customField.enabled === "true" ||
      product.customField.enabled === 1 ||
      product.customField.enabled === "1");

  const customFieldLabel = (product?.customField?.label || "").trim();

  const hasCustomField = customFieldEnabled && customFieldLabel !== "";

  const hasVendorDelivery = !!product.shippingTime;

  const hasHandmadePolicy =
    product?.handmadePolicy === true || product?.handmadePolicy === "true";

  const navigateToBrand = () => {
    const companyName =
      product?.company || product?.vendor || product?.vendorName;
    if (companyName) {
      const encodedCompanyName = encodeURIComponent(companyName);
      navigate(`/company/${encodedCompanyName}`);
    }
  };

  const relatedCategory = (() => {
    const c = product?.category;
    if (Array.isArray(c) && c.length > 0) return c[0];
    if (typeof c === "string" && c.trim()) return c.trim();
    return "All";
  })();

  const relatedSubcategory = (() => {
    const s = product?.subcategory || product?.subCategory;
    if (Array.isArray(s) && s.length > 0) return s[0];
    if (typeof s === "string" && s.trim()) return s.trim();
    return undefined;
  })();

  // =====================================
  // DYNAMIC PRODUCT SEO
  // =====================================
  const seoData = PRODUCT_SEO[`/product/${slug}`];

  const seoTitle =
    seoData?.title ||
    product?.metaTitle ||
    `${product?.name || "Product"} | Buy Online | Native91`;

  const cleanDescription = (value = "") =>
    String(value)
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  const seoDescription = cleanDescription(
    seoData?.description ||
      product?.metaDescription ||
      product?.shortDescription ||
      product?.description ||
      `Buy ${product?.name || "this product"} online at Native91.`
  ).slice(0, 160);

  const canonicalUrl = `https://native91.com/product/${slug}`;

  const seoImage =
    productImages
      .map((arr) => arr.find((u) => typeof u === "string" && u.startsWith("https://")))
      .find(Boolean) || "https://native91.com/images/native.png";

  const seoKeywords = [
    product?.name,
    product?.company,
    product?.category,
    product?.subcategory,
    "buy online",
    "Native91",
    "Indian brands",
  ]
    .filter(Boolean)
    .join(", ");

  // =====================================
  // PRODUCT STRUCTURED DATA (JSON-LD)
  // =====================================
  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",

    name: product?.name || "Product",

    description: cleanDescription(
      seoData?.description ||
        product?.metaDescription ||
        product?.description ||
        product?.name ||
        "Buy online at Native91."
    ),

    image:
      productImages
        .map((arr) =>
          arr.find((u) => typeof u === "string" && u.startsWith("https://"))
        )
        .filter(Boolean).length > 0
        ? productImages
            .map((arr) =>
              arr.find((u) => typeof u === "string" && u.startsWith("https://"))
            )
            .filter(Boolean)
        : [seoImage],

    sku: product?.sku || product?._id || undefined,

    brand: {
      "@type": "Brand",
      name: product?.company || product?.vendor || "Native91",
    },

    offers: {
      "@type": "Offer",
      url: canonicalUrl,
      priceCurrency: "INR",
      price: Number(basePrice) || 0,
      availability:
        Number(effectiveStock) > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },

    ...(Number(averageRating) > 0 && Number(totalReviews) > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: Number(averageRating),
            reviewCount: Number(totalReviews),
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  };

  const cleanProductSchema = JSON.parse(JSON.stringify(productSchema));

  return (
    <>
      <JsonLd id="ld-product" data={cleanProductSchema} />

      <MetaTags
        title={seoTitle}
        description={seoDescription}
        image={seoImage}
        url={canonicalUrl}
        type="product"
        robots="index, follow"
        keywords={seoKeywords}
        price={basePrice}
        currency="INR"
        availability={Number(effectiveStock) > 0 ? "in stock" : "out of stock"}
        brand={product?.company || product?.vendor || "Native91"}
      />

      <Header />
      <div className="product-details-page">
        <Container className="pb-5 lexend">
          <Breadcrumb />
          <Row className="g-5 mt-md-3">
            {/* LEFT SIDE - IMAGE GALLERY + VIDEO */}
            <Col lg={6}>
              <div className="product-gallery">
                {(productImages.length > 0 || productVideos.length > 0) && (
                  <div className="thumbnail-list">
                    {productVideos.length > 0 && productVideos[0] && (
                      <div
                        className={`thumb-box video-thumb ${
                          mediaMode === "video" ? "active" : ""
                        }`}
                        onClick={() => {
                          setMediaMode("video");
                          setActiveVideo(productVideos[0]);
                        }}
                        style={{ position: "relative" }}
                      >
                        <video
                          src={`${productVideos[0]}#t=0.1`}
                          muted
                          playsInline
                          preload="metadata"
                          disablePictureInPicture
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                            opacity: 0.8,
                          }}
                        />
                        <div
                          style={{
                            position: "absolute",
                            inset: 0,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            background: "rgba(0,0,0,0.4)",
                            color: "#fff",
                          }}
                        >
                          <FaPlay size={16} />
                        </div>
                      </div>
                    )}

                    {productImages.map((imgCandidates, i) => (
                      <div
                        key={`thumb-${i}`}
                        className={`thumb-box ${
                          mediaMode === "image" && currentImageIndex === i
                            ? "active"
                            : ""
                        }`}
                        onClick={() => {
                          setMediaMode("image");
                          setActiveImg(imgCandidates[0]);
                          setCurrentImageIndex(i);
                        }}
                      >
                        <FallbackImage
                          candidates={imgCandidates}
                          alt={`${product.name} - view ${i + 1}`}
                        />
                      </div>
                    ))}
                  </div>
                )}

                <div
                  className={`main-image-box ${
                    isImageZoomed && mediaMode === "image"
                      ? "image-zoom-active"
                      : ""
                  }`}
                  onMouseEnter={() =>
                    mediaMode === "image" && setIsImageZoomed(true)
                  }
                  onMouseLeave={() => {
                    setIsImageZoomed(false);
                    setZoomPosition({ x: 50, y: 50 });
                  }}
                  onMouseMove={(e) => {
                    if (mediaMode !== "image") return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const x = ((e.clientX - rect.left) / rect.width) * 100;
                    const y = ((e.clientY - rect.top) / rect.height) * 100;
                    setZoomPosition({
                      x: Math.max(0, Math.min(100, x)),
                      y: Math.max(0, Math.min(100, y)),
                    });
                  }}
                  onClick={() =>
                    mediaMode === "image" && setIsImageFullscreen(true)
                  }
                  style={{
                    position: "relative",
                    overflow: "hidden",
                    cursor:
                      mediaMode === "image"
                        ? isImageZoomed
                          ? "zoom-out"
                          : "zoom-in"
                        : "default",
                  }}
                >
                  {mediaMode === "image" ? (
                    <>
                      <FallbackImage
                        candidates={
                          productImages[currentImageIndex] || [
                            activeImg,
                            PLACEHOLDER_IMAGE,
                          ]
                        }
                        alt={product.name}
                        className="main-product-image"
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "contain",
                          transform: isImageZoomed ? "scale(2)" : "scale(1)",
                          transformOrigin: `${zoomPosition.x}% ${zoomPosition.y}%`,
                          transition: isImageZoomed
                            ? "transform 0.1s ease-out"
                            : "transform 0.3s ease-out",
                        }}
                      />

                      {productVideos.length > 0 && productVideos[0] && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setMediaMode("video");
                            setActiveVideo(productVideos[0]);
                          }}
                          style={{
                            position: "absolute",
                            bottom: 12,
                            right: 12,
                            background: "rgba(0,0,0,0.75)",
                            color: "#fff",
                            border: "none",
                            borderRadius: 20,
                            padding: "6px 14px",
                            fontSize: 13,
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                            cursor: "pointer",
                            zIndex: 5,
                          }}
                        >
                          <FaPlay size={11} /> Watch Video
                        </button>
                      )}
                    </>
                  ) : (
                    activeVideo && (
                      <div
                        style={{
                          width: "100%",
                          height: "100%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          background: "#000",
                          borderRadius: "18px",
                          overflow: "hidden",
                        }}
                      >
                        <video
                          key={activeVideo}
                          src={activeVideo}
                          controls
                          autoPlay
                          playsInline
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "contain",
                          }}
                        />
                      </div>
                    )
                  )}
                </div>

                {productVideos.length > 1 && (
                  <div className="product-video-section mt-3">
                    <div className="d-flex flex-wrap gap-2 mt-2">
                      {productVideos.map((vid, i) => (
                        <div
                          key={`vid-thumb-${i}`}
                          onClick={() => {
                            setMediaMode("video");
                            setActiveVideo(vid);
                          }}
                          style={{
                            width: 90,
                            height: 60,
                            borderRadius: 6,
                            overflow: "hidden",
                            cursor: "pointer",
                            border:
                              activeVideo === vid && mediaMode === "video"
                                ? "2px solid #0D3B2E"
                                : "2px solid #e0e0e0",
                            background: "#000",
                            position: "relative",
                          }}
                        >
                          <video
                            src={vid}
                            muted
                            playsInline
                            preload="metadata"
                            style={{
                              width: "100%",
                              height: "100%",
                              objectFit: "cover",
                            }}
                          />
                          <div
                            style={{
                              position: "absolute",
                              inset: 0,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              background: "rgba(0,0,0,0.35)",
                              color: "#fff",
                              fontSize: 14,
                            }}
                          >
                            <FaPlay />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </Col>

            {/* RIGHT SIDE - PRODUCT INFO */}
            <Col lg={6} className="pdp-start">
              <div className="product-content">
                <h1 className="funnel-sans">{String(product.name)}</h1>
                <div
                  className="product-brand fw-bold"
                  onClick={navigateToBrand}
                  style={{ cursor: "pointer" }}
                >
                  {String(product.company || "Brand Name")}
                </div>
                <div className="rating-row">
                  <div className="stars">{renderStars(averageRating)}</div>
                  <span className="ms-2">
                    {averageRating.toFixed(1)} ({totalReviews} reviews)
                  </span>
                  <Button
                    variant="link"
                    className="write-review-btn h-auto"
                    onClick={() => setShowReviewModal(true)}
                  >
                    Write a Review
                  </Button>
                </div>

                <div className="price-box funnel-sans mt-3">
                  {discountedPrice ? (
                    <>
                      <span
                        className="original-price"
                        style={{
                          textDecoration: "line-through",
                          color: "#999",
                          marginRight: "10px",
                        }}
                      >
                        ₹{formatPrice(originalPrice)}
                      </span>
                      <span
                        className="discounted-price"
                        style={{
                          color: "#e74c3c",
                          fontWeight: "bold",
                          fontSize: "1.3em",
                        }}
                      >
                        ₹{formatPrice(displayPrice)}
                      </span>
                      <span
                        className="savings-badge"
                        style={{
                          background: "#e74c3c",
                          color: "white",
                          padding: "2px 10px",
                          borderRadius: "20px",
                          fontSize: "12px",
                          marginLeft: "10px",
                          fontWeight: "bold",
                        }}
                      >
                        Save ₹{formatPrice(discountedPrice.discountAmount)} (
                        {discountedPrice.savingsPercentage}% OFF)
                      </span>
                    </>
                  ) : (
                    <>
                      ₹{formatPrice(originalPrice)}
                      {product.originalPrice &&
                        product.originalPrice > product.price && (
                          <span
                            className="original-price"
                            style={{
                              textDecoration: "line-through",
                              color: "#999",
                              marginLeft: "10px",
                              fontSize: "0.8em",
                            }}
                          >
                            ₹{formatPrice(product.originalPrice)}
                          </span>
                        )}
                    </>
                  )}
                </div>

                <p
                  className={`wishlist-btn-product-details mt-2 ${
                    isInWishlistState ? "active" : ""
                  }`}
                  onClick={toggleWishlist}
                  style={{
                    cursor: isTogglingWishlist ? "not-allowed" : "pointer",
                  }}
                >
                  {isTogglingWishlist ? (
                    <Spinner animation="border" size="sm" className="me-2" />
                  ) : (
                    <FaHeart className="wishlist-icon" />
                  )}
                  {isTogglingWishlist
                    ? "Processing..."
                    : isInWishlistState
                    ? "Go to Wishlist"
                    : "Add to Wishlist"}
                </p>

                {/* VARIANT SELECTOR */}
                {variants.length > 0 && (
                  <div
                    className="variant-selector-section mt-3 mb-3"
                    style={{ background: "#f8f9fa" }}
                  >
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <h6 className="mb-0 fw-bold">Select Variant</h6>
                      {selectedVariant && (
                        <small className="text-success">
                          <FaCheckCircle className="me-1" />
                          {selectedVariant.color}
                          {selectedVariant.color &&
                            selectedVariant.size &&
                            " • "}
                          {selectedVariant.size &&
                            `Size: ${selectedVariant.size}`}
                        </small>
                      )}
                    </div>

                    <Row className="g-2">
                      {variants.map((variant, idx) => {
                        const isSelected =
                          selectedVariant &&
                          (selectedVariant._id
                            ? selectedVariant._id === variant._id
                            : selectedColor === variant.color &&
                              selectedSize === variant.size);
                        const isDisabled =
                          variant.isAvailable === false || variant.stock === 0;

                        return (
                          <Col xs={6} md={4} lg={3} key={variant._id || idx}>
                            <div
                              className={`variant-option-card ${
                                isSelected ? "selected" : ""
                              } ${isDisabled ? "disabled" : ""}`}
                              onClick={() => handleVariantSelect(variant)}
                              style={{
                                border: isSelected
                                  ? "2px solid #0D3B2E"
                                  : "2px solid #e0e0e0",
                                borderRadius: "10px",
                                padding: "8px",
                                cursor: isDisabled ? "not-allowed" : "pointer",
                                opacity: isDisabled ? 0.5 : 1,
                                background: isSelected ? "#f0f8f5" : "white",
                                transition: "all 0.2s ease",
                                display: "flex",
                                alignItems: "center",
                                gap: "10px",
                                position: "relative",
                              }}
                            >
                              {/* ✅ Variant thumbnail with cascading fallback */}
                              <FallbackImage
                                candidates={
                                  variant.image
                                    ? getVariantImageCandidates(variant.image)
                                    : [PLACEHOLDER_IMAGE]
                                }
                                alt={variant.color || "variant"}
                                style={{
                                  width: 48,
                                  height: 48,
                                  objectFit: "cover",
                                  borderRadius: 6,
                                  flexShrink: 0,
                                }}
                              />
                              <div style={{ flex: 1, minWidth: 0 }}>
                                {variant.color && (
                                  <div
                                    className="fw-bold"
                                    style={{
                                      fontSize: "0.85rem",
                                      color: "#0D3B2E",
                                      overflow: "hidden",
                                      textOverflow: "ellipsis",
                                      whiteSpace: "nowrap",
                                    }}
                                  >
                                    {variant.color}
                                  </div>
                                )}
                                {variant.size && (
                                  <div
                                    className="text-muted"
                                    style={{ fontSize: "0.8rem" }}
                                  >
                                    {variant.size}
                                  </div>
                                )}
                                {variant.price > 0 && (
                                  <div
                                    className="text-success fw-bold"
                                    style={{ fontSize: "0.85rem" }}
                                  >
                                    ₹{variant.price}
                                  </div>
                                )}
                                {isDisabled && (
                                  <div
                                    className="text-danger"
                                    style={{ fontSize: "0.7rem" }}
                                  >
                                    Out of Stock
                                  </div>
                                )}
                                {!isDisabled &&
                                  variant.stock <= 5 &&
                                  variant.stock > 0 && (
                                    <div
                                      className="text-warning"
                                      style={{ fontSize: "0.7rem" }}
                                    >
                                      Only {variant.stock} left
                                    </div>
                                  )}
                              </div>
                            </div>
                          </Col>
                        );
                      })}
                    </Row>

                    {!selectedVariant && variants.length > 0 && (
                      <Alert variant="info" className="mt-2 mb-0 py-2 small">
                        <FaInfoCircle className="me-2" />
                        Optional: Select a variant above for specific
                        color/size. Gallery will update with variant images.
                      </Alert>
                    )}
                  </div>
                )}

                {/* SIZE/WEIGHT/DIMENSIONS INFO */}
                {((sizeWeightInfo && sizeWeightInfo.length > 0) ||
                  showDimensions) && (
                  <div className="size-weight-info mt-3 py-1 bg-light rounded">
                    <div className="d-flex flex-wrap gap-3">
                      {product.size && (
                        <div className="d-flex align-items-center">
                          <FaTag className="me-1 text-muted" />
                          <span>
                            <strong>Size:</strong> {product.size}
                          </span>
                        </div>
                      )}
                      {product.weight > 0 && (
                        <div className="d-flex align-items-center">
                          <span>
                            <strong>Weight:</strong> {product.weight}{" "}
                            {product.weightUnit || ""}
                          </span>
                        </div>
                      )}
                      {product.variant && (
                        <div className="d-flex align-items-center">
                          <span>
                            <strong>Variant:</strong> {product.variant}
                          </span>
                        </div>
                      )}
                    </div>

                    {showDimensions && (
                      <div className="mt-2 small text-muted">
                        <FaRulerCombined className="me-1" />
                        <strong>Dimensions:</strong> {dimensionsText}
                      </div>
                    )}
                  </div>
                )}

                {/* NUTRITIONAL INFO */}
                {hasNutritionalInfo && (
                  <div
                    className="nutritional-info-section mt-3 p-3 border rounded"
                    style={{ background: "#f8fff8" }}
                  >
                    <div className="d-flex align-items-center gap-2 mb-2">
                      <FaAppleAlt className="text-success" />
                      <strong>Nutritional Information</strong>
                      {product.nutritionalInfo?.servingSize && (
                        <span className="text-muted small">
                          (per {product.nutritionalInfo.servingSize})
                        </span>
                      )}
                    </div>
                    <Row className="g-1">
                      {product.nutritionalInfo?.calories > 0 && (
                        <Col xs={6} md={4}>
                          <div className="nutrition-item p-2 bg-white rounded border text-center">
                            <div className="small text-muted">Calories</div>
                            <div className="fw-bold">
                              {product.nutritionalInfo.calories}
                            </div>
                          </div>
                        </Col>
                      )}
                      {product.nutritionalInfo?.protein > 0 && (
                        <Col xs={6} md={4}>
                          <div className="nutrition-item p-2 bg-white rounded border text-center">
                            <div className="small text-muted">Protein</div>
                            <div className="fw-bold">
                              {product.nutritionalInfo.protein}g
                            </div>
                          </div>
                        </Col>
                      )}
                      {product.nutritionalInfo?.carbohydrates > 0 && (
                        <Col xs={6} md={4}>
                          <div className="nutrition-item p-2 bg-white rounded border text-center">
                            <div className="small text-muted">Carbs</div>
                            <div className="fw-bold">
                              {product.nutritionalInfo.carbohydrates}g
                            </div>
                          </div>
                        </Col>
                      )}
                      {product.nutritionalInfo?.fat > 0 && (
                        <Col xs={6} md={4}>
                          <div className="nutrition-item p-2 bg-white rounded border text-center">
                            <div className="small text-muted">Fat</div>
                            <div className="fw-bold">
                              {product.nutritionalInfo.fat}g
                            </div>
                          </div>
                        </Col>
                      )}
                      {product.nutritionalInfo?.sugar > 0 && (
                        <Col xs={6} md={4}>
                          <div className="nutrition-item p-2 bg-white rounded border text-center">
                            <div className="small text-muted">Sugar</div>
                            <div className="fw-bold">
                              {product.nutritionalInfo.sugar}g
                            </div>
                          </div>
                        </Col>
                      )}
                      {product.nutritionalInfo?.fiber > 0 && (
                        <Col xs={6} md={4}>
                          <div className="nutrition-item p-2 bg-white rounded border text-center">
                            <div className="small text-muted">Fiber</div>
                            <div className="fw-bold">
                              {product.nutritionalInfo.fiber}g
                            </div>
                          </div>
                        </Col>
                      )}
                      {product.nutritionalInfo?.sodium > 0 && (
                        <Col xs={6} md={4}>
                          <div className="nutrition-item p-2 bg-white rounded border text-center">
                            <div className="small text-muted">Sodium</div>
                            <div className="fw-bold">
                              {product.nutritionalInfo.sodium}mg
                            </div>
                          </div>
                        </Col>
                      )}
                    </Row>
                  </div>
                )}

                {/* DIETARY INFO */}
                {hasDietaryInfo && (
                  <div className="dietary-info-section mt-3 d-flex flex-wrap gap-2">
                    {product.dietaryInfo?.isVegetarian && (
                      <Badge
                        bg="success"
                        className="p-2"
                        style={{ fontSize: "14px" }}
                      >
                        <FaLeaf className="me-1" /> Vegetarian
                      </Badge>
                    )}
                    {product.dietaryInfo?.isVegan && (
                      <Badge
                        bg="info"
                        className="p-2"
                        style={{ fontSize: "14px" }}
                      >
                        <FaSeedling className="me-1" /> Vegan
                      </Badge>
                    )}
                    {product.dietaryInfo?.isGlutenFree && (
                      <Badge
                        bg="warning"
                        className="p-2"
                        style={{ fontSize: "14px" }}
                      >
                        🌾 Gluten Free
                      </Badge>
                    )}
                    {product.dietaryInfo?.isDairyFree && (
                      <Badge
                        bg="primary"
                        className="p-2"
                        style={{ fontSize: "14px" }}
                      >
                        🥛 Dairy Free
                      </Badge>
                    )}
                    {product.dietaryInfo?.isNutFree && (
                      <Badge
                        bg="secondary"
                        className="p-2"
                        style={{ fontSize: "14px" }}
                      >
                        🥜 Nut Free
                      </Badge>
                    )}
                    {product.dietaryInfo?.isOrganic && (
                      <Badge
                        bg="success"
                        className="p-2"
                        style={{ fontSize: "14px" }}
                      >
                        🌱 Organic
                      </Badge>
                    )}
                  </div>
                )}

                {/* CUSTOMER INPUT FIELD */}
                {hasCustomField && (
                  <div
                    className="custom-field-section mt-3 p-3 border rounded"
                    style={{ background: "#fff9e6", borderColor: "#ffd966" }}
                  >
                    <div className="d-flex align-items-center gap-2 mb-2">
                      <FaInfoCircle className="text-warning" />
                      <strong>{customFieldLabel}</strong>
                      <small className="text-muted">
                        {customFieldInput.length} / 100
                      </small>
                    </div>

                    <Form.Control
                      type="text"
                      value={customFieldInput}
                      onChange={(e) => {
                        setCustomFieldInput(e.target.value);
                        if (customFieldError) setCustomFieldError("");
                      }}
                      placeholder={`Enter ${customFieldLabel.toLowerCase()}`}
                      maxLength={100}
                    />

                    <div className="d-flex justify-content-between mt-1">
                      {customFieldError && (
                        <small className="text-danger">
                          {customFieldError}
                        </small>
                      )}
                    </div>
                  </div>
                )}

                {/* COUPON BADGE */}
                {appliedCoupon && discountedPrice && (
                  <div
                    className="applied-coupon-badge mt-2"
                    style={{
                      background: "#d4edda",
                      padding: "8px 15px",
                      borderRadius: "8px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <div>
                      <FaCheckCircle className="text-success me-2" />
                      <span style={{ fontWeight: "bold" }}>
                        {String(appliedCoupon.code)}
                      </span>
                      <span className="ms-2 text-success">
                        ₹{formatPrice(discountedPrice.discountAmount)} OFF
                        applied!
                      </span>
                    </div>
                    <Button
                      variant="link"
                      size="sm"
                      className="text-danger p-0"
                      onClick={removeCoupon}
                    >
                      Remove
                    </Button>
                  </div>
                )}

                {/* SHIPPING INFO CARD */}
                {shippingInfo && (
                  <div className="shipping-info-card mb-2">
                    <div className="d-flex align-items-center gap-2 my-2">
                      <span className="fw-bold">
                        Estimated Delivery:{" "}
                        <span className="small fw-normal">
                          Your order will arrive within{" "}
                          <strong>{shippingInfo.deliveryRange}</strong>
                        </span>
                      </span>
                    </div>
                  </div>
                )}

                {/* COUPONS SECTION */}
                {vendorCoupons.length > 0 && !couponLoading && (
                  <div className="vendor-coupons-section mt-3 p-3 border rounded bg-light">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <h6 className="mb-0">
                        <FaTicketAlt className="me-2 text-success" />
                        Available Offers
                        <Badge bg="success" className="ms-2">
                          {vendorCoupons.length}
                        </Badge>
                      </h6>
                      <Button
                        variant="link"
                        size="sm"
                        onClick={() => setShowCoupons(!showCoupons)}
                        className="text-decoration-none p-0"
                      >
                        {showCoupons ? "Hide" : "View All"}
                      </Button>
                    </div>

                    {showCoupons && (
                      <div className="coupon-list mt-2">
                        {vendorCoupons.map((coupon, index) => {
                          const couponProducts =
                            coupon.products || coupon.productIds || [];
                          const shouldShow =
                            couponProducts.length === 0 ||
                            couponProducts.some(
                              (id) => id.toString() === product._id.toString()
                            );
                          if (!shouldShow) return null;

                          const isApplied =
                            appliedCoupon && appliedCoupon.code === coupon.code;
                          const priceInfo = calculateDiscountedPrice(coupon);
                          const discount =
                            coupon.discount || coupon.discountValue || 0;
                          const type =
                            coupon.type || coupon.discountType || "percentage";

                          return (
                            <div
                              key={coupon._id || `coupon-${index}`}
                              className={`coupon-item p-2 mb-2 border rounded bg-white d-flex justify-content-between align-items-center ${
                                isApplied ? "border-success" : ""
                              }`}
                              style={isApplied ? { background: "#f0fff4" } : {}}
                            >
                              <div className="flex-grow-1">
                                <div className="d-flex align-items-center">
                                  <span className="badge bg-success me-2">
                                    {type === "percentage"
                                      ? `${discount}% OFF`
                                      : `₹${discount} OFF`}
                                  </span>
                                  <strong className="text-primary">
                                    {String(coupon.code)}
                                  </strong>
                                  {isApplied && (
                                    <Badge bg="success" className="ms-2">
                                      <FaCheckCircle className="me-1" /> Applied
                                    </Badge>
                                  )}
                                </div>
                                <p className="mb-0 small text-muted">
                                  {String(
                                    coupon.description ||
                                      `${
                                        type === "percentage"
                                          ? discount + "%"
                                          : "₹" + discount
                                      } off`
                                  )}
                                </p>
                                {priceInfo && (
                                  <small className="text-success">
                                    New price: ₹
                                    {formatPrice(priceInfo.discountedPrice)} (Save
                                    ₹{formatPrice(priceInfo.discountAmount)})
                                  </small>
                                )}
                              </div>
                              <div className="d-flex flex-column gap-1">
                                {!isApplied ? (
                                  <Button
                                    variant="success"
                                    size="sm"
                                    onClick={() => applyCoupon(coupon)}
                                    className="ms-2"
                                  >
                                    Apply
                                  </Button>
                                ) : (
                                  <Button
                                    variant="outline-danger"
                                    size="sm"
                                    onClick={removeCoupon}
                                    className="ms-2"
                                  >
                                    Remove
                                  </Button>
                                )}
                                <Button
                                  variant="outline-secondary"
                                  size="sm"
                                  onClick={() => {
                                    navigator.clipboard.writeText(
                                      String(coupon.code)
                                    );
                                    alert(`Copied "${coupon.code}"!`);
                                  }}
                                  className="ms-2"
                                >
                                  <FaCopy /> Copy
                                </Button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {couponLoading && (
                  <div className="text-center mt-3">
                    <Spinner animation="border" size="sm" />
                    <span className="ms-2 text-muted">Loading offers...</span>
                  </div>
                )}

                {/* QUANTITY */}
                <div className="quantity-section">
                  <span>Quantity</span>
                  <div className="qty-box-product-details">
                    <button
                      onClick={() => setQty(qty > 1 ? qty - 1 : 1)}
                      disabled={effectiveStock === 0}
                    >
                      −
                    </button>
                    <input value={qty} readOnly />
                    <button
                      onClick={() => setQty(Math.min(qty + 1, effectiveStock))}
                      disabled={qty >= effectiveStock || effectiveStock === 0}
                    >
                      +
                    </button>
                  </div>
                  {effectiveStock > 0 && (
                    <small className="text-muted ms-3">
                      Stock: {effectiveStock} available
                    </small>
                  )}
                </div>

                {/* ACTIONS */}
                <div className="action-buttons">
                  <Button
                    className="cart-btn"
                    onClick={handleAddToCart}
                    disabled={isAddingToCart || effectiveStock === 0}
                  >
                    {isAddingToCart ? (
                      <>
                        <Spinner
                          animation="border"
                          size="sm"
                          className="me-2"
                        />
                        Adding...
                      </>
                    ) : effectiveStock === 0 ? (
                      <>
                        <FaShoppingCart /> Out of Stock
                      </>
                    ) : (
                      <>
                        <FaShoppingCart /> Add to Cart
                      </>
                    )}
                  </Button>

                  {effectiveStock > 0 && (
                    <Button
                      className="buy-btn-product-details"
                      onClick={handleBuyNow}
                      disabled={isBuyingNow}
                    >
                      {isBuyingNow ? (
                        <>
                          <Spinner
                            animation="border"
                            size="sm"
                            className="me-2"
                          />
                          Opening Checkout...
                        </>
                      ) : (
                        <>Buy Now</>
                      )}
                    </Button>
                  )}
                </div>

                <div className="features-row-product-details">
                  <div className="feature-item">
                    <FaHeart /> <span>Handmade with love</span>
                  </div>
                  <div className="feature-item">
                    <FaShieldAlt /> <span>Easy Exchange</span>
                  </div>
                  <div className="feature-item">
                    <FaShoppingBag /> <span>Secure Checkout</span>
                  </div>
                </div>
              </div>
            </Col>
          </Row>

          {/* ACCORDION SECTION */}
          <div className="product-accordion mt-5">
            <details open>
              <summary className="funnel-sans">Product Details</summary>
              <RichText
                html={product.description}
                className="product-description"
              />
              {sizeWeightInfo && sizeWeightInfo.length > 0 && (
                <ul className="mt-2 size-weight-list">
                  {sizeWeightInfo.map((info, idx) => (
                    <li key={idx}>{info}</li>
                  ))}
                </ul>
              )}

              {showDimensions && (
                <p className="mt-2 mb-0">
                  <FaRulerCombined className="me-2 text-muted" />
                  <strong>Dimensions:</strong> {dimensionsText}
                </p>
              )}
            </details>

            {(product.size ||
              product.weight > 0 ||
              product.variant ||
              showDimensions) && (
              <details open>
                <summary className="funnel-sans">Specifications</summary>
                <div className="specifications-content mt-3 p-3">
                  <Row className="g-3">
                    {product.size && (
                      <Col xs={6} md={4}>
                        <div className="spec-item rounded d-flex align-items-center gap-2">
                          <div className="fw-bold">Size</div>
                          <div className="text-muted">{product.size}</div>
                        </div>
                      </Col>
                    )}

                    {product.weight > 0 && (
                      <Col xs={6} md={4}>
                        <div className="spec-item rounded d-flex align-items-center gap-2">
                          <div className="fw-bold ">Weight :</div>
                          <div className=" text-muted">
                            {product.weight} {product.weightUnit || ""}
                          </div>
                        </div>
                      </Col>
                    )}

                    {product.variant && (
                      <Col xs={6} md={4}>
                        <div className="spec-item rounded d-flex align-items-center gap-2">
                          <div className="fw-bold">Variant :</div>
                          <div className="text-muted">{product.variant}</div>
                        </div>
                      </Col>
                    )}

                    {showDimensions && (
                      <Col xs={12} md={8}>
                        <div className="spec-item rounded d-flex align-items-center gap-2">
                          <div className="fw-bold">Dimensions :</div>
                          <div className="text-muted">
                            <FaRulerCombined className="me-1" />
                            {dimensionsText}
                          </div>
                        </div>
                      </Col>
                    )}
                  </Row>
                </div>
              </details>
            )}

            {hasHandmadePolicy && (
              <details open>
                <summary className="funnel-sans">Handmade Order Policy</summary>
                <div
                  className="handmade-policy-content mt-3 p-3 rounded"
                  style={{
                    background: "#fff8f0",
                    border: "1px solid #ffc107",
                    borderLeft: "4px solid #ffc107",
                  }}
                >
                  <p
                    style={{
                      fontSize: "14px",
                      lineHeight: 1.7,
                      color: "#4a4a4a",
                      marginBottom: "12px",
                    }}
                  >
                    <strong>1.</strong> Every piece is handmade to order, just
                    for you. Because production begins as soon as you place your
                    order, we're unable to accept cancellations or changes once
                    an order is confirmed. Personalised items can't be returned
                    or exchanged.
                  </p>
                  <p
                    style={{
                      fontSize: "14px",
                      lineHeight: 1.7,
                      color: "#4a4a4a",
                      marginBottom: 0,
                    }}
                  >
                    <strong>2.</strong> We pack every order with care, but if
                    your item arrives damaged or incorrect, we'll make it right.
                    Please share a clear unboxing video and photos within 24
                    hours of delivery so we can verify and arrange a
                    replacement. Without this proof we're unable to process a
                    claim.
                  </p>
                </div>
              </details>
            )}

            {(hasIngredients ||
              hasAllergens ||
              hasNutritionalInfo ||
              hasDietaryInfo) && (
              <details open>
                <summary className="funnel-sans">
                  Ingredients & Nutrition
                </summary>
                <div className="ingredients-accordion p-3">
                  {hasIngredients && (
                    <div className="mb-3">
                      <h6 className="fw-bold">Ingredients</h6>
                      <p className="mb-0">{product.ingredients}</p>
                      {product.ingredientsList &&
                        product.ingredientsList.length > 0 && (
                          <div className="mt-2">
                            <small className="text-muted">Detailed:</small>
                            <ul className="mb-0 mt-1">
                              {product.ingredientsList.map((item, idx) => (
                                <li key={idx}>{item}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                    </div>
                  )}

                  {hasAllergens && (
                    <div className="mb-3">
                      <h6 className="fw-bold">
                        <FaExclamationTriangle className="me-2 text-warning" />
                        Allergens
                      </h6>
                      <div className="d-flex flex-wrap gap-2">
                        {product.allergens.map((allergen, idx) => (
                          <Badge
                            key={idx}
                            bg="warning"
                            className="text-dark p-2"
                          >
                            {allergen}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {hasNutritionalInfo && (
                    <div className="mb-3">
                      <h6 className="fw-bold">
                        <FaAppleAlt className="me-2 text-success" />
                        Nutritional Information
                        {product.nutritionalInfo?.servingSize && (
                          <span className="text-muted small ms-2">
                            (per {product.nutritionalInfo.servingSize})
                          </span>
                        )}
                      </h6>
                      <div className="nutrition-grid">
                        <Row className="g-2">
                          {product.nutritionalInfo?.calories > 0 && (
                            <Col xs={6} md={3}>
                              <div className="nutrition-item p-2 bg-light rounded text-center">
                                <div className="small text-muted">Calories</div>
                                <div className="fw-bold">
                                  {product.nutritionalInfo.calories}
                                </div>
                              </div>
                            </Col>
                          )}
                          {product.nutritionalInfo?.protein > 0 && (
                            <Col xs={6} md={3}>
                              <div className="nutrition-item p-2 bg-light rounded text-center">
                                <div className="small text-muted">Protein</div>
                                <div className="fw-bold">
                                  {product.nutritionalInfo.protein}g
                                </div>
                              </div>
                            </Col>
                          )}
                          {product.nutritionalInfo?.carbohydrates > 0 && (
                            <Col xs={6} md={3}>
                              <div className="nutrition-item p-2 bg-light rounded text-center">
                                <div className="small text-muted">Carbs</div>
                                <div className="fw-bold">
                                  {product.nutritionalInfo.carbohydrates}g
                                </div>
                              </div>
                            </Col>
                          )}
                          {product.nutritionalInfo?.fat > 0 && (
                            <Col xs={6} md={3}>
                              <div className="nutrition-item p-2 bg-light rounded text-center">
                                <div className="small text-muted">Fat</div>
                                <div className="fw-bold">
                                  {product.nutritionalInfo.fat}g
                                </div>
                              </div>
                            </Col>
                          )}
                          {product.nutritionalInfo?.sugar > 0 && (
                            <Col xs={6} md={3}>
                              <div className="nutrition-item p-2 bg-light rounded text-center">
                                <div className="small text-muted">Sugar</div>
                                <div className="fw-bold">
                                  {product.nutritionalInfo.sugar}g
                                </div>
                              </div>
                            </Col>
                          )}
                          {product.nutritionalInfo?.fiber > 0 && (
                            <Col xs={6} md={3}>
                              <div className="nutrition-item p-2 bg-light rounded text-center">
                                <div className="small text-muted">Fiber</div>
                                <div className="fw-bold">
                                  {product.nutritionalInfo.fiber}g
                                </div>
                              </div>
                            </Col>
                          )}
                          {product.nutritionalInfo?.sodium > 0 && (
                            <Col xs={6} md={3}>
                              <div className="nutrition-item p-2 bg-light rounded text-center">
                                <div className="small text-muted">Sodium</div>
                                <div className="fw-bold">
                                  {product.nutritionalInfo.sodium}mg
                                </div>
                              </div>
                            </Col>
                          )}
                        </Row>
                      </div>
                    </div>
                  )}

                  {hasDietaryInfo && (
                    <div>
                      <h6 className="fw-bold">
                        <FaLeaf className="me-2 text-success" />
                        Dietary Preferences
                      </h6>
                      <div className="d-flex flex-wrap gap-2">
                        {product.dietaryInfo?.isVegetarian && (
                          <Badge bg="success" className="p-2">
                            🌱 Vegetarian
                          </Badge>
                        )}
                        {product.dietaryInfo?.isVegan && (
                          <Badge bg="info" className="p-2">
                            🌿 Vegan
                          </Badge>
                        )}
                        {product.dietaryInfo?.isGlutenFree && (
                          <Badge bg="warning" className="p-2">
                            🌾 Gluten Free
                          </Badge>
                        )}
                        {product.dietaryInfo?.isDairyFree && (
                          <Badge bg="primary" className="p-2">
                            🥛 Dairy Free
                          </Badge>
                        )}
                        {product.dietaryInfo?.isNutFree && (
                          <Badge bg="secondary" className="p-2">
                            🥜 Nut Free
                          </Badge>
                        )}
                        {product.dietaryInfo?.isOrganic && (
                          <Badge bg="success" className="p-2">
                            🌱 Organic
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </details>
            )}

            <details open>
              <summary className="funnel-sans">Shipping & Delivery</summary>
              {hasVendorDelivery && (
                <div className="vendor-delivery-time mt-3 p-3">
                  <div className="d-flex align-items-center gap-2 mb-2">
                    <strong>Vendor Dispatched Time:</strong>
                    <span className="ms-1">
                      {product.shippingTime === "Custom" &&
                      product.customShippingTime
                        ? product.customShippingTime
                        : product.shippingTime}
                    </span>
                  </div>
                  {shippingInfo && (
                    <div className="d-flex align-items-center gap-2 mb-2">
                      <strong>Delivery Transit:</strong>
                      <span className="ms-1">{shippingInfo.transitText}</span>
                    </div>
                  )}
                  {shippingInfo && (
                    <div className="d-flex align-items-center gap-2">
                      <strong>Total Estimated Delivery:</strong>
                      <span className="ms-1">{shippingInfo.deliveryRange}</span>
                    </div>
                  )}
                </div>
              )}
            </details>

            <details open>
              <summary className="funnel-sans">Why Native91?</summary>
              <p>
                Native91 helps local businesses grow by providing a modern
                platform that delivers quality products with convenience and
                trust.
              </p>
            </details>

            <details open>
              <summary className="funnel-sans">Returns Policy</summary>
              <p>
                We do not accept{" "}
                <a href="/return-policy#section1" className="text-dark">
                  Returns
                </a>{" "}
                for any products. However, customers may request an exchange in
                accordance with our{" "}
                <a href="/return-policy#section2" className="text-dark">
                  Exchange
                </a>{" "}
                Policy and applicable eligibility conditions.
              </p>
            </details>

            <details open>
              <summary className="funnel-sans">About the Brand</summary>
              <div className="brand-about-content">
                {brandLoading ? (
                  <div className="text-center py-3">
                    <Spinner animation="border" size="sm" />
                    <span className="ms-2">Loading brand details...</span>
                  </div>
                ) : (
                  <>
                    <div className="d-flex align-items-center gap-3 mb-3"></div>
                    <p className="brand-description">
                      {brandDescription ||
                        (product?.company
                          ? `${product.company} - Premium brand on Native91`
                          : "Native91 focuses on timeless handcrafted products made with love.")}
                    </p>
                    <div className="brand-actions mt-3"></div>
                  </>
                )}
              </div>
            </details>
          </div>

          {/* REVIEWS SECTION */}
          <div className="reviews-section mt-5">
            <div className="reviews-header d-flex justify-content-between align-items-center mb-4">
              <h3 className="funnel-sans me-2">Customer Reviews</h3>
              <Button
                variant="outline-dark"
                onClick={() => setShowReviewModal(true)}
                className="h-auto"
              >
                Write a Review
              </Button>
            </div>

            {reviews.length === 0 ? (
              <div className="text-center py-5 bg-light rounded">
                <p className="mb-3">
                  No reviews yet. Be the first to review this product!
                </p>
              </div>
            ) : (
              <Row className="g-4">
                {reviews.map((review, index) => {
                  const reviewText = String(review?.review || "");
                  const userName = String(review?.userName || "Anonymous");
                  const rating =
                    typeof review?.rating === "number" ? review.rating : 0;
                  const createdAt =
                    review?.createdAt || new Date().toISOString();

                  return (
                    <Col md={4} lg={3} key={review?._id || `review-${index}`}>
                      <div className="review-card p-3 border rounded h-100">
                        <div className="review-stars mb-2">
                          {renderStars(rating)}
                        </div>
                        <p className="review-text mt-3">{reviewText}</p>
                        <div className="review-meta mt-3">
                          <div className="reviewer-info d-flex align-items-center">
                            <FaUser className="me-2 text-muted" />
                            <strong>{userName}</strong>
                          </div>
                          {createdAt && (
                            <div className="review-date mt-1">
                              <FaCalendarAlt
                                className="me-1 text-muted"
                                size={12}
                              />
                              <small className="text-muted">
                                {new Date(createdAt).toLocaleDateString()}
                              </small>
                            </div>
                          )}
                        </div>
                      </div>
                    </Col>
                  );
                })}
              </Row>
            )}
          </div>
        </Container>
      </div>

      {/* REVIEW MODAL */}
      <Modal
        className="lexend"
        show={showReviewModal}
        onHide={() => {
          setShowReviewModal(false);
          setReviewError("");
          setReviewSuccess("");
        }}
        centered
        size="lg"
      >
        <Modal.Header closeButton>
          <Modal.Title>Write a Review</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {reviewSuccess && (
            <Alert
              variant="success"
              onClose={() => setReviewSuccess("")}
              dismissible
            >
              {reviewSuccess}
            </Alert>
          )}
          {reviewError && (
            <Alert
              variant="danger"
              onClose={() => setReviewError("")}
              dismissible
            >
              {reviewError}
            </Alert>
          )}

          <Form>
            <Form.Group className="mb-3" key="review-name">
              <Form.Label>Your Name *</Form.Label>
              <Form.Control
                type="text"
                name="userName"
                value={reviewData.userName}
                onChange={handleReviewChange}
                placeholder="Enter your name"
                disabled={submitting}
              />
            </Form.Group>

            <Form.Group className="mb-3" key="review-rating">
              <Form.Label>Rating *</Form.Label>
              <div className="rating-input">
                {[1, 2, 3, 4, 5].map((star) => (
                  <FaStar
                    key={star}
                    size={30}
                    className="cursor-pointer me-2"
                    color={star <= reviewData.rating ? "#ffc107" : "#e4e5e9"}
                    onClick={() => !submitting && handleRatingChange(star)}
                    style={{ cursor: "pointer", transition: "all 0.2s" }}
                  />
                ))}
              </div>
            </Form.Group>

            <Form.Group className="mb-3" key="review-text">
              <Form.Label>Your Review *</Form.Label>
              <Form.Control
                as="textarea"
                name="review"
                rows={5}
                value={reviewData.review}
                onChange={handleReviewChange}
                placeholder="Share your experience with this product..."
                disabled={submitting}
              />
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="secondary"
            onClick={() => {
              setShowReviewModal(false);
              setReviewError("");
              setReviewSuccess("");
            }}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            variant="success"
            onClick={handleSubmitReview}
            disabled={submitting}
          >
            {submitting ? "Submitting..." : "Submit Review"}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* ✅ VIDEO LIGHTBOX */}
      <Modal
        show={showVideoLightbox}
        onHide={() => setShowVideoLightbox(false)}
        centered
        size="lg"
        contentClassName="bg-dark"
      >
        <Modal.Header closeButton closeVariant="white">
          <Modal.Title className="text-white">
            <FaVideo className="me-2" />
            {product?.name} — Video
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-0 bg-black d-flex align-items-center justify-content-center">
          {activeVideo && (
            <video
              src={activeVideo}
              controls
              autoPlay
              playsInline
              style={{ width: "100%", maxHeight: "80vh", background: "#000" }}
            />
          )}
        </Modal.Body>
      </Modal>

      {/* MOBILE STICKY CART */}
      <div
        className="mobile-sticky-cart d-flex d-md-none p-3 border-top bg-white shadow-sm"
        style={{ display: "flex", gap: "10px", alignItems: "center" }}
      >
        <button
          className={`mobile-wishlist ${isInWishlistState ? "active" : ""}`}
          onClick={toggleWishlist}
          disabled={isTogglingWishlist}
          aria-label="Wishlist"
          style={{ flex: "0 0 auto" }}
        >
          {isTogglingWishlist ? (
            <Spinner animation="border" size="sm" />
          ) : (
            <FaHeart />
          )}
        </button>

        <button
          className="mobile-buy-now"
          onClick={handleAddToCart}
          disabled={isAddingToCart || effectiveStock === 0}
          aria-label="Add to cart"
          style={{
            flex: "1 1 50%",
            backgroundColor: "#0D3B2E",
            color: "white",
            border: "none",
            borderRadius: "8px",
            padding: "12px",
            fontWeight: "bold",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "14px",
          }}
        >
          {isAddingToCart ? (
            <Spinner animation="border" size="sm" />
          ) : effectiveStock === 0 ? (
            "Out of Stock"
          ) : (
            <>
              <FaShoppingCart className="me-2" /> Add to Cart
            </>
          )}
        </button>

        {effectiveStock > 0 && (
          <button
            className="mobile-buy-now-btn"
            onClick={handleBuyNow}
            disabled={isBuyingNow}
            aria-label="Buy now"
            style={{
              flex: "1 1 50%",
              backgroundColor: "#0D3B2E",
              color: "white",
              border: "none",
              borderRadius: "8px",
              padding: "12px",
              fontWeight: "bold",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "14px",
            }}
          >
            {isBuyingNow ? (
              <Spinner animation="border" size="sm" />
            ) : (
              "Buy Now"
            )}
          </button>
        )}
      </div>

      <ReletedProduct
        category={relatedCategory}
        subcategory={relatedSubcategory}
        currentProductId={product._id}
      />

      <Footer />
    </>
  );
};

export default Productdetails;
