import React, { useEffect, useState } from "react";
import { useLocation, useParams, useNavigate } from "react-router-dom";
import { Container, Row, Col, Card, Button, Form, Badge } from "react-bootstrap";
import { motion } from "framer-motion";
import {
  FaStar,
  FaHeart,
  FaRegHeart,
  FaFilter,
  FaSitemap,
  FaShoppingCart,
  FaBan,
  FaPlus,
  FaMinus,
} from "react-icons/fa";
import axios from "axios";
import Header from "../../components/header/header";
import Footer from "../../components/footer/footer";
import { createSlug } from "../../utils/slugUtils";
import { useWishlist } from "../../context/WishlistContext";
import { useCart } from "../../context/CartContext";
import "./categorygrid.css";
import Breadcrumb from "../../components/breadcrumb/breadcrumb";
import JsonLd from "../../components/JsonLd";
import { listingSchema } from "../../utils/schema";
import MetaTags from "../../components/MetaTags";
import SEO_DATA from "./categorySeo";

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:9000/api";
const VENDOR_BEND_URL = "https://api-vendor.native91.com";
const ADMIN_CATEGORY_API = "https://api-admin.native91.com/api/category";

// ============================================================
// SEO LOOKUP (case-insensitive by category path)
// ============================================================

const SEO_BY_LOWER = Object.fromEntries(
  Object.entries(SEO_DATA).map(([k, v]) => [k.toLowerCase(), v])
);

const getCategorySeo = (categoryName) => {
  if (!categoryName || categoryName === "All") {
    return {
      title: "Shop All Categories | Native91",
      description:
        "Explore curated products across all categories from premium Indian brands on Native91.",
    };
  }

  const key = `/category/${encodeURIComponent(categoryName)}`;
  const found = SEO_BY_LOWER[key.toLowerCase()];

  if (found) return found;

  return {
    title: `${categoryName} | Native91`,
    description: `Shop ${categoryName} from premium Indian brands on Native91.`,
  };
};

// Inline SVG placeholder (never fails, works offline)
const PLACEHOLDER_IMG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="500" viewBox="0 0 1200 500">
      <rect width="100%" height="100%" fill="#f5f1ea"/>
      <text x="50%" y="50%" font-family="serif" font-size="28" fill="#b8a98c" text-anchor="middle" dominant-baseline="middle">Native91</text>
    </svg>`,
  );

const formatImagePath = (image) => {
  if (!image) return PLACEHOLDER_IMG;
  let imgPath = image;
  if (Array.isArray(image)) {
    if (image.length === 0) return PLACEHOLDER_IMG;
    imgPath = image[0];
  }
  if (typeof imgPath !== "string") return PLACEHOLDER_IMG;
  if (imgPath.trim() === "") return PLACEHOLDER_IMG;
  if (imgPath.startsWith("http")) return imgPath;
  if (imgPath.startsWith("/uploads")) return `${VENDOR_BEND_URL}${imgPath}`;
  if (imgPath.startsWith("/images")) return imgPath;
  return `${VENDOR_BEND_URL}${imgPath}`;
};

const cleanSubcategoryName = (name) => {
  if (!name) return "";
  return String(name)
    .replace(/[\\[\]"']/g, "")
    .trim();
};

const CATEGORY_HERO_DATA = {
  "beauty & wellness": {
    copy: "Thoughtful care from Indian brands, chosen to make everyday rituals feel a little more special.",
    desktopImg: "/images/beauty-personal-care-desktop.webp",
    mobileImg: "/images/beauty-personal-care-mobile.webp",
  },
  "organic food & healthy snacks": {
    copy: "Discover feel-good pantry favourites and nourishing snacks made by India's independent food brands.",
    desktopImg: "/images/organic-food-healthy-snacks-desktop.webp",
    mobileImg: "/images/organic-food-healthy-snacks-mobile.webp",
  },
  "jewellery & accessories": {
    copy: "Find distinctive pieces that bring Indian artistry and personal style into every day.",
    desktopImg: "/images/jewellery-accessories-desktop.webp",
    mobileImg: "/images/jewellery-accessories-mobile.webp",
  },
  "gifts & hampers": {
    copy: "Make every occasion more meaningful with considered gifts and thoughtfully curated hampers.",
    desktopImg: "/images/gifts-hampers-desktop.webp",
    mobileImg: "/images/gifts-hampers-mobile.webp",
  },
  "handmade home decor": {
    copy: "Bring character home with handcrafted details and distinctive finds from Indian makers.",
    desktopImg: "/images/home-decor-handmade-living-desktop.webp",
    mobileImg: "/images/home-decor-handmade-living-mobile.webp",
  },
  "fashion": {
    copy: "Celebrate Indian textiles, craftsmanship and contemporary style in pieces made to be treasured.",
    desktopImg: "/images/ethnic-wear-fashion-desktop.webp",
    mobileImg: "/images/ethnic-wear-fashion-mobile.webp",
  },
  "sustainable living": {
    copy: "Explore practical, considered alternatives for everyday routines from brands creating with care.",
    desktopImg: "/images/sustainable-living-desktop.webp",
    mobileImg: "/images/sustainable-living-mobile.webp",
  },
  "kids fashion & toys": {
    copy: "Discover playful clothing and thoughtful toys made for little personalities and big imaginations.",
    desktopImg: "/images/kids-fashion-toys-desktop.webp",
    mobileImg: "/images/kids-fashion-toys-mobile.webp",
  },
  "pet care": {
    copy: "Find caring essentials and charming accessories to make life with your pet even better.",
    desktopImg: "/images/pet-care-accessories-desktop.webp",
    mobileImg: "/images/pet-care-accessories-mobile.webp",
  },
  "desk essentials": {
    copy: "Make space for ideas with beautiful, useful desk essentials from independent Indian brands.",
    desktopImg: "/images/stationery-desk-essentials-desktop.webp",
    mobileImg: "/images/stationery-desk-essentials-mobile.webp",
  },
};

const DEFAULT_HERO_DATA = {
  copy: "Discover a thoughtfully curated collection of beautiful pieces to style your space and make it truly yours.",
  desktopImg: "/images/default-category-desktop.webp",
  mobileImg: "/images/default-category-mobile.webp",
};

const CategoryProducts = () => {
  const { pathname, search } = useLocation();
  const { categoryName: categorySlug, subCategoryName: subCategorySlug } =
    useParams();
  const navigate = useNavigate();

  const queryParams = new URLSearchParams(search);
  const searchQuery = queryParams.get("q") || queryParams.get("search") || "";

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  const { isInWishlist, toggleWishlist, fetchWishlist } = useWishlist();
  const { addToCart, setShowCart } = useCart();

  const [decodedCategory, setDecodedCategory] = useState("All");
  const [decodedSubCategory, setDecodedSubCategory] = useState(null);
  const [resolvingNames, setResolvingNames] = useState(true);

  const [products, setProducts] = useState([]);
  const [allCategories, setAllCategories] = useState([]);
  const [allSubCategories, setAllSubCategories] = useState({});
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [isTogglingWishlist, setIsTogglingWishlist] = useState({});
  const [isAddingToCart, setIsAddingToCart] = useState({});

  const [qtyMap, setQtyMap] = useState({});

  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedSubCategories, setSelectedSubCategories] = useState([]);
  const [selectedPriceRange, setSelectedPriceRange] = useState("");
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");
  const [selectedRating, setSelectedRating] = useState(0);
  const [sortBy, setSortBy] = useState("featured");

  const getQty = (productId) => qtyMap[productId] || 1;

  const changeQty = (e, productId, delta, maxStock) => {
    e.stopPropagation();
    setQtyMap((prev) => {
      const current = prev[productId] || 1;
      let next = current + delta;
      if (next < 1) next = 1;
      if (maxStock !== undefined && maxStock !== null && next > maxStock) {
        next = Math.max(1, Number(maxStock));
      }
      return { ...prev, [productId]: next };
    });
  };

  const isOutOfStock = (item) => {
    const stock = item?.stock;
    if (stock === undefined || stock === null) return false;
    return Number(stock) <= 0;
  };

  useEffect(() => {
    setSelectedCategories([]);
    setSelectedSubCategories([]);
    setSelectedPriceRange("");
    setPriceMin("");
    setPriceMax("");
    setSelectedRating(0);
    setSortBy("featured");
    setProducts([]);
    setFilteredProducts([]);
    setLoading(true);
    setResolvingNames(true);
  }, [categorySlug, subCategorySlug, searchQuery]);

  useEffect(() => {
    const resolveSlugs = async () => {
      setResolvingNames(true);
      try {
        if (!categorySlug || categorySlug === "All") {
          setDecodedCategory("All");
          setDecodedSubCategory(null);
          setResolvingNames(false);
          return;
        }

        const res = await axios.get(`${ADMIN_CATEGORY_API}/categories`);
        const cats = res.data?.categories || [];

        let matchedCat = cats.find((c) => createSlug(c.name) === categorySlug);

        if (!matchedCat) {
          const decoded = decodeURIComponent(categorySlug);
          matchedCat = cats.find(
            (c) => c.name.toLowerCase() === decoded.toLowerCase()
          );
        }

        if (matchedCat) {
          setDecodedCategory(matchedCat.name);
          setDecodedSubCategory(null);

          if (subCategorySlug && matchedCat.subcategories) {
            let matchedSub = matchedCat.subcategories.find(
              (sc) =>
                createSlug(cleanSubcategoryName(sc.name)) === subCategorySlug
            );

            if (!matchedSub) {
              const decodedSub = decodeURIComponent(subCategorySlug);
              matchedSub = matchedCat.subcategories.find(
                (sc) =>
                  cleanSubcategoryName(sc.name).toLowerCase() ===
                  decodedSub.toLowerCase()
              );
            }

            if (!matchedSub) {
              const rough = decodeURIComponent(subCategorySlug)
                .replace(/-/g, " ")
                .replace(/\b\w/g, (l) => l.toUpperCase());
              setDecodedSubCategory(rough);
            } else {
              setDecodedSubCategory(cleanSubcategoryName(matchedSub.name));
            }
          }
        } else {
          setDecodedCategory(decodeURIComponent(categorySlug));
          if (subCategorySlug) {
            setDecodedSubCategory(decodeURIComponent(subCategorySlug));
          } else {
            setDecodedSubCategory(null);
          }
        }
      } catch (err) {
        console.warn("Slug resolve failed:", err.message);
        setDecodedCategory(decodeURIComponent(categorySlug || "All"));
        if (subCategorySlug) {
          setDecodedSubCategory(decodeURIComponent(subCategorySlug));
        } else {
          setDecodedSubCategory(null);
        }
      } finally {
        setResolvingNames(false);
      }
    };

    resolveSlugs();
  }, [categorySlug, subCategorySlug]);

  useEffect(() => {
    if (resolvingNames) return;
    if (!decodedCategory) return;

    setLoading(true);

    const fetchProducts = async () => {
      try {
        const params = {};

        if (decodedCategory && decodedCategory !== "All") {
          params.category = decodedCategory;
        }

        if (decodedSubCategory) {
          params.subcategory = decodedSubCategory;
        }

        if (searchQuery) {
          params.q = searchQuery;
        }

        console.log("API Request Params:", params);

        const response = await axios.get(`${API_URL}/products`, { params });

        let allProducts = response.data || [];

        if (decodedSubCategory) {
          const targetSub = decodedSubCategory.toLowerCase().trim();
          allProducts = allProducts.filter((p) => {
            const allSubs = [];
            if (p.subCategory) allSubs.push(p.subCategory);
            if (p.subcategory) allSubs.push(p.subcategory);
            if (Array.isArray(p.subCategories)) allSubs.push(...p.subCategories);
            if (Array.isArray(p.subcategories))
              allSubs.push(...p.subcategories);
            if (
              p.categorySubcategoryMap &&
              typeof p.categorySubcategoryMap === "object"
            ) {
              Object.values(p.categorySubcategoryMap).forEach((arr) => {
                if (Array.isArray(arr)) allSubs.push(...arr);
              });
            }
            const cleanSubs = allSubs
              .filter(Boolean)
              .map((s) => cleanSubcategoryName(s).toLowerCase())
              .filter(Boolean);
            return cleanSubs.includes(targetSub);
          });
        }

        if (searchQuery) {
          const lowerQ = searchQuery.toLowerCase();
          allProducts = allProducts.filter(
            (p) =>
              (p.name && p.name.toLowerCase().includes(lowerQ)) ||
              (p.company && p.company.toLowerCase().includes(lowerQ)) ||
              (p.category && p.category.toLowerCase().includes(lowerQ))
          );
        }

        setProducts(allProducts);
        setFilteredProducts(allProducts);
        fetchWishlist();
      } catch (error) {
        console.error("Error fetching products:", error);
        setProducts([]);
        setFilteredProducts([]);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [
    decodedCategory,
    decodedSubCategory,
    resolvingNames,
    fetchWishlist,
    searchQuery,
  ]);

  useEffect(() => {
    const fetchCategoriesAndSubs = async () => {
      try {
        const catRes = await axios.get(`${API_URL}/categories`);
        setAllCategories(catRes.data || []);

        const subMap = {};
        const categories = catRes.data || [];

        for (const cat of categories) {
          try {
            const subRes = await axios.get(
              `${API_URL}/categories/${encodeURIComponent(
                cat.name
              )}/subcategories`
            );
            if (subRes.data && subRes.data.subCategories) {
              const cleanedSubs = subRes.data.subCategories
                .map(cleanSubcategoryName)
                .filter(Boolean);
              subMap[cat.name] = cleanedSubs;
            }
          } catch (err) {
            subMap[cat.name] = [];
          }
        }

        setAllSubCategories(subMap);
      } catch (error) {
        console.error("Error fetching categories:", error);
      }
    };

    fetchCategoriesAndSubs();
  }, []);

  useEffect(() => {
    let filtered = [...products];

    if (selectedCategories.length > 0) {
      filtered = filtered.filter((p) =>
        selectedCategories.some(
          (cat) => p.category && p.category.toLowerCase() === cat.toLowerCase()
        )
      );
    }

    if (selectedSubCategories.length > 0) {
      filtered = filtered.filter((p) => {
        const allSubs = [];
        if (p.subCategory) allSubs.push(p.subCategory);
        if (p.subcategory) allSubs.push(p.subcategory);
        if (Array.isArray(p.subCategories)) allSubs.push(...p.subCategories);
        if (Array.isArray(p.subcategories)) allSubs.push(...p.subcategories);

        if (
          p.categorySubcategoryMap &&
          typeof p.categorySubcategoryMap === "object"
        ) {
          Object.values(p.categorySubcategoryMap).forEach((arr) => {
            if (Array.isArray(arr)) allSubs.push(...arr);
          });
        }

        const cleanSubs = allSubs
          .filter(Boolean)
          .map((s) => cleanSubcategoryName(s).toLowerCase())
          .filter(Boolean);

        return selectedSubCategories.some((selectedSub) =>
          cleanSubs.includes(cleanSubcategoryName(selectedSub).toLowerCase())
        );
      });
    }

    if (selectedPriceRange) {
      switch (selectedPriceRange) {
        case "under-500":
          filtered = filtered.filter((p) => p.price < 500);
          break;
        case "500-1000":
          filtered = filtered.filter((p) => p.price >= 500 && p.price <= 1000);
          break;
        case "1000-2000":
          filtered = filtered.filter(
            (p) => p.price >= 1000 && p.price <= 2000
          );
          break;
        case "2000-5000":
          filtered = filtered.filter(
            (p) => p.price >= 2000 && p.price <= 5000
          );
          break;
        case "above-5000":
          filtered = filtered.filter((p) => p.price > 5000);
          break;
        default:
          break;
      }
    } else {
      if (priceMin && !isNaN(priceMin)) {
        filtered = filtered.filter((p) => p.price >= Number(priceMin));
      }
      if (priceMax && !isNaN(priceMax)) {
        filtered = filtered.filter((p) => p.price <= Number(priceMax));
      }
    }

    if (selectedRating > 0) {
      filtered = filtered.filter((p) => (p.averageRating || 0) >= selectedRating);
    }

    setFilteredProducts(filtered);
  }, [
    selectedCategories,
    selectedSubCategories,
    selectedPriceRange,
    priceMin,
    priceMax,
    selectedRating,
    products,
  ]);

  const getSortedProducts = () => {
    let sorted = [...filteredProducts];
    switch (sortBy) {
      case "alphabetical-a-z":
        return sorted.sort((a, b) =>
          (a.name?.toLowerCase() || "").localeCompare(
            b.name?.toLowerCase() || ""
          )
        );
      case "alphabetical-z-a":
        return sorted.sort((a, b) =>
          (b.name?.toLowerCase() || "").localeCompare(
            a.name?.toLowerCase() || ""
          )
        );
      case "price-low-high":
        return sorted.sort((a, b) => a.price - b.price);
      case "price-high-low":
        return sorted.sort((a, b) => b.price - a.price);
      case "newest":
        return sorted.sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
        );
      case "rating":
        return sorted.sort(
          (a, b) => (b.averageRating || 0) - (a.averageRating || 0)
        );
      default:
        return sorted.sort((a, b) =>
          (a.name?.toLowerCase() || "").localeCompare(
            b.name?.toLowerCase() || ""
          )
        );
    }
  };

  const handleToggleWishlist = async (e, productId) => {
    e.stopPropagation();
    setIsTogglingWishlist((prev) => ({ ...prev, [productId]: true }));
    try {
      const product = products.find((p) => p._id === productId);
      if (!product) return;
      await toggleWishlist({
        productId: product._id,
        name: product.name,
        price: product.price,
        image: Array.isArray(product.image) ? product.image[0] : product.image,
        company: product.company || "Native91",
      });
      await fetchWishlist();
    } catch (error) {
      console.error("Error toggling wishlist:", error);
      alert("Something went wrong. Please try again.");
    } finally {
      setIsTogglingWishlist((prev) => ({ ...prev, [productId]: false }));
    }
  };

  const handleAddToCart = async (e, item) => {
    e.stopPropagation();

    if (isOutOfStock(item)) {
      alert("Sorry, this product is out of stock.");
      return;
    }

    const requestedQty = getQty(item._id);

    if (Number(item.stock) < requestedQty) {
      alert(
        `Only ${item.stock} item${
          item.stock === 1 ? "" : "s"
        } available in stock.`
      );
      return;
    }

    setIsAddingToCart((prev) => ({ ...prev, [item._id]: true }));
    try {
      let guestId = localStorage.getItem("guestId");
      if (!guestId) {
        guestId =
          "guest_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9);
        localStorage.setItem("guestId", guestId);
      }

      const primaryImage =
        Array.isArray(item.image) && item.image.length > 0
          ? item.image[0]
          : item.image || "";

      await addToCart({
        productId: item._id,
        name: item.name,
        price: parseFloat(item.price),
        originalPrice: parseFloat(item.price),
        image: primaryImage,
        quantity: requestedQty,
        discountAmount: 0,
        couponCode: null,
        stock: item.stock,
      });

      setQtyMap((prev) => ({ ...prev, [item._id]: 1 }));
      setShowCart(true);
      window.dispatchEvent(new Event("cartUpdated"));
    } catch (error) {
      console.error("Error adding to cart:", error);
      alert(
        error.response?.data?.message ||
          "Failed to add to cart. Please try again."
      );
    } finally {
      setIsAddingToCart((prev) => ({ ...prev, [item._id]: false }));
    }
  };

  const handleCategorySelect = (category) => {
    if (category === "All") {
      navigate("/product");
    } else {
      navigate(`/category/${createSlug(category)}`);
    }
    setShowMobileFilters(false);
  };

  const handleSubCategoryToggle = (subCategory) => {
    const cleanSub = cleanSubcategoryName(subCategory);

    let newSubs;
    if (selectedSubCategories.includes(cleanSub)) {
      newSubs = selectedSubCategories.filter((s) => s !== cleanSub);
    } else {
      newSubs = [...selectedSubCategories, cleanSub];
    }
    setSelectedSubCategories(newSubs);

    if (newSubs.length === 1) {
      navigate(`/category/${createSlug(decodedCategory)}/${createSlug(cleanSub)}`);
      setShowMobileFilters(false);
    } else if (newSubs.length > 1) {
      navigate(`/category/${createSlug(decodedCategory)}`);
    } else {
      navigate(`/category/${createSlug(decodedCategory)}`);
    }
  };

  const handleAllSubCategoriesToggle = () => {
    setSelectedSubCategories([]);
    if (decodedCategory && decodedCategory !== "All") {
      navigate(`/category/${createSlug(decodedCategory)}`);
    } else {
      navigate("/product");
    }
  };

  const clearFilters = () => {
    setSelectedCategories([]);
    setSelectedSubCategories([]);
    setSelectedPriceRange("");
    setPriceMin("");
    setPriceMax("");
    setSelectedRating(0);

    if (decodedCategory && decodedCategory !== "All") {
      navigate(`/category/${createSlug(decodedCategory)}`);
    } else {
      navigate("/product");
    }
    setShowMobileFilters(false);
  };

  const sortedProducts = getSortedProducts();
  const checkIsInWishlist = (productId) => isInWishlist(productId);

  const getCategorySubCategories = () => {
    let rawSubs = [];

    if (decodedCategory === "All") {
      const allSubs = new Set();
      Object.values(allSubCategories).forEach((subs) => {
        subs.forEach((s) => allSubs.add(cleanSubcategoryName(s)));
      });
      rawSubs = Array.from(allSubs);
    } else {
      rawSubs = allSubCategories[decodedCategory] || [];
    }

    const uniqueCleanedSubs = [
      ...new Set(rawSubs.map(cleanSubcategoryName).filter(Boolean)),
    ];
    return uniqueCleanedSubs;
  };

  const categorySubCategories = getCategorySubCategories();

  const activeCategoryKey = decodedCategory ? decodedCategory.toLowerCase() : "";
  const isSpecificCategory = activeCategoryKey !== "all";

  const currentHeroData =
    isSpecificCategory && CATEGORY_HERO_DATA[activeCategoryKey]
      ? CATEGORY_HERO_DATA[activeCategoryKey]
      : DEFAULT_HERO_DATA;

  const handleHeroError = (e) => {
    e.target.onerror = null;
    e.target.src = PLACEHOLDER_IMG;
  };

  // ============================================================
  // SEO (category page only)
  // ============================================================

  const categorySeo = getCategorySeo(decodedCategory);

  // For MetaTags: use SEO_DATA title/description when on a category page
  // without subcategory or search. Subcategory/search pages fall back.
  const isCategoryLanding = !decodedSubCategory && !searchQuery;

  const metaTitle = isCategoryLanding
    ? categorySeo.title
    : decodedSubCategory
      ? `${decodedSubCategory} - ${decodedCategory} | Native91`
      : `Search: "${searchQuery}" | Native91`;

  const metaDescription = isCategoryLanding
    ? categorySeo.description
    : decodedSubCategory
      ? `Shop ${decodedSubCategory} in ${decodedCategory} on Native91 – delivery across India.`
      : `Search results for "${searchQuery}" on Native91.`;

  // Visible H1: SEO title on category landing, existing text otherwise
  const visibleHeading = searchQuery
    ? `Search Results for "${searchQuery}"`
    : decodedSubCategory || (isSpecificCategory ? categorySeo.title : decodedCategory);

  if (resolvingNames || loading) {
    return (
      <>
        <Header />
        <div className="category-loading">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p>
            {resolvingNames ? "Loading category..." : "Loading products..."}
          </p>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <Breadcrumb />
      <JsonLd
        id="ld-list"
        data={
          decodedCategory !== "All" && !searchQuery
            ? listingSchema({
                name: decodedCategory,
                path: pathname,
                products: sortedProducts.map((p) => ({
                  ...p,
                  slug: createSlug(p.name),
                })),
              })
            : null
        }
      />
      <MetaTags
        title={metaTitle}
        description={metaDescription}
        image={
          sortedProducts[0]?.image || "https://native91.com/images/native.png"
        }
        url={`https://native91.com/category/${encodeURIComponent(
          decodedCategory
        )}`}
      />
      <section className="beauty-hero-section">
        <div className="beauty-hero-desktop">
          <img
            src={currentHeroData.desktopImg}
            alt={
              decodedCategory !== "All"
                ? decodedCategory
                : "Category Collection"
            }
            className="beauty-hero-image"
            onError={handleHeroError}
          />

          <Container className="beauty-hero-container">
            <motion.div
              className="beauty-hero-content desktop-content"
              initial={{ opacity: 0, x: -35 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.9, ease: "easeOut" }}
            >
              <h1>{currentHeroData.copy}</h1>
            </motion.div>
          </Container>
        </div>

        <div className="beauty-hero-mobile">
          <img
            src={currentHeroData.mobileImg}
            alt={
              decodedCategory !== "All"
                ? decodedCategory
                : "Category Collection"
            }
            className="beauty-hero-image"
            onError={handleHeroError}
          />

          <div className="beauty-mobile-content">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              <h1>{currentHeroData.copy}</h1>
            </motion.div>
          </div>
        </div>
      </section>

      <div className="category-background lexend px-2">
        <Container className="category-page">
          <div className="category-hero-section">
            <Container>
              <div className="hero-content text-center">
                <h1 className="hero-title funnel-sans">{visibleHeading}</h1>
                {decodedSubCategory && !searchQuery && (
                  <p className="hero-breadcrumb">
                    <span
                      onClick={() =>
                        navigate(`/category/${createSlug(decodedCategory)}`)
                      }
                      style={{
                        cursor: "pointer",
                        color: "#0D3B2E",
                        textDecoration: "underline",
                      }}
                    >
                      {decodedCategory}
                    </span>
                    {" › "}
                    <span>{decodedSubCategory}</span>
                  </p>
                )}
                <p className="product-count">
                  {filteredProducts.length} Products
                </p>
              </div>
            </Container>
          </div>

          <div className="top-bar">
            <div className="d-flex justify-content-end align-items-center flex-wrap gap-3">
              <Button
                variant="outline-secondary"
                className="mobile-filter-btn"
                onClick={() => setShowMobileFilters(true)}
              >
                <FaFilter /> Filters
                {selectedSubCategories.length > 0 && (
                  <span className="filter-count-badge">
                    {selectedSubCategories.length}
                  </span>
                )}
              </Button>

              <div className="d-flex align-items-center gap-3 ms-auto">
                <span className="sort-label">Sort by:</span>
                <select
                  className="sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="featured">Alphabetical (A-Z)</option>
                  <option value="alphabetical-z-a">Alphabetical (Z-A)</option>
                  <option value="newest">Newest</option>
                  <option value="price-low-high">Price: Low to High</option>
                  <option value="price-high-low">Price: High to Low</option>
                  <option value="rating">Customer Rating</option>
                </select>
              </div>
            </div>
          </div>

          <Row className="g-4">
            {showMobileFilters && (
              <div
                className="mobile-filters-overlay"
                onClick={() => setShowMobileFilters(false)}
              >
                <div
                  className="mobile-filters-drawer"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="drawer-header">
                    <h5>Filters</h5>
                    <Button
                      variant="link"
                      onClick={() => setShowMobileFilters(false)}
                      className="text-dark text-decoration-none"
                    >
                      ✘
                    </Button>
                  </div>
                  <div className="drawer-body">
                    <div className="filter-group">
                      <h6>Categories</h6>
                      <div className="category-list">
                        <div
                          className="category-item"
                          onClick={() => handleCategorySelect("All")}
                        >
                          <span>All Categories</span>
                        </div>
                        {allCategories.map((cat) => (
                          <div
                            key={cat._id}
                            className="category-item"
                            onClick={() => handleCategorySelect(cat.name)}
                          >
                            <span>► {cat.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {categorySubCategories.length > 0 && (
                      <div className="filter-group">
                        <h6>
                          <FaSitemap className="me-1" /> Sub-Categories
                        </h6>
                        <div className="sub-category-filter-list">
                          <Form.Check
                            type="checkbox"
                            label="All Sub-Categories"
                            checked={
                              selectedSubCategories.length === 0 &&
                              !decodedSubCategory
                            }
                            onChange={handleAllSubCategoriesToggle}
                          />
                          {categorySubCategories.map((sub, index) => (
                            <Form.Check
                              key={index}
                              type="checkbox"
                              label={sub}
                              checked={
                                selectedSubCategories.includes(sub) ||
                                (decodedSubCategory &&
                                  decodedSubCategory.toLowerCase() ===
                                    sub.toLowerCase())
                              }
                              onChange={() => handleSubCategoryToggle(sub)}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="filter-group">
                      <h6>Price</h6>
                      {[
                        { val: "under-500", label: "Under ₹500" },
                        { val: "500-1000", label: "₹500 - ₹1,000" },
                        { val: "1000-2000", label: "₹1,000 - ₹2,000" },
                        { val: "2000-5000", label: "₹2,000 - ₹5,000" },
                        { val: "above-5000", label: "Above ₹5,000" },
                      ].map(({ val, label }) => (
                        <Form.Check
                          key={val}
                          type="radio"
                          name="priceRangeMobile"
                          label={label}
                          checked={selectedPriceRange === val}
                          onChange={() => setSelectedPriceRange(val)}
                        />
                      ))}
                    </div>

                    <div className="filter-group">
                      <h6>Rating</h6>
                      {[4, 3, 2].map((r) => (
                        <Form.Check
                          key={r}
                          type="radio"
                          name="ratingMobile"
                          label={`${r}★ & above`}
                          checked={selectedRating === r}
                          onChange={() => setSelectedRating(r)}
                        />
                      ))}
                      <Form.Check
                        type="radio"
                        name="ratingMobile"
                        label="All Ratings"
                        checked={selectedRating === 0}
                        onChange={() => setSelectedRating(0)}
                      />
                    </div>
                  </div>
                  <div className="drawer-footer">
                    <Button variant="outline" onClick={clearFilters}>
                      Clear All
                    </Button>
                    <Button
                      variant="outline-success"
                      onClick={() => setShowMobileFilters(false)}
                    >
                      Apply Filters
                    </Button>
                  </div>
                </div>
              </div>
            )}

            <Col lg={12}>
              {filteredProducts.length === 0 ? (
                <div className="text-center py-5">
                  <h5>No products found</h5>
                  <p className="text-muted">
                    {searchQuery
                      ? `No products found for "${searchQuery}"`
                      : decodedSubCategory
                        ? `No products found in "${decodedSubCategory}" under "${decodedCategory}"`
                        : `No products found in "${decodedCategory}"`}
                  </p>

                  <Button
                    variant="outline-dark"
                    onClick={() => {
                      if (decodedSubCategory) {
                        navigate(
                          `/category/${createSlug(
                            decodedCategory
                          )}?subcategory=${encodeURIComponent(
                            decodedSubCategory
                          )}`
                        );
                      } else {
                        navigate(`/category/${createSlug(decodedCategory)}`);
                      }
                    }}
                  >
                    View All Products
                  </Button>
                </div>
              ) : (
                <Row className="g-4">
                  {sortedProducts.map((item) => {
                    const inWishlist = checkIsInWishlist(item._id);
                    const imageUrl = formatImagePath(item.image);
                    const productSlug = createSlug(item.name);
                    const isToggling = isTogglingWishlist[item._id] || false;
                    const isAdding = isAddingToCart[item._id] || false;
                    const outOfStock = isOutOfStock(item);
                    const qty = getQty(item._id);

                    return (
                      <Col
                        key={item._id}
                        xs={6}
                        md={4}
                        lg={3}
                        className="text-center"
                      >
                        <motion.div
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          whileHover={{ y: -4 }}
                          transition={{ duration: 0.3 }}
                        >
                          <Card
                            className="product-card-grid"
                            onClick={() => navigate(`/product/${productSlug}`)}
                          >
                            <div className="product-image-wrapper">
                              <Card.Img
                                className="product-card"
                                src={imageUrl}
                                onError={(e) => {
                                  e.target.onerror = null;
                                  e.target.src = PLACEHOLDER_IMG;
                                }}
                              />

                              {outOfStock && (
                                <Badge
                                  bg="danger"
                                  style={{
                                    position: "absolute",
                                    top: "10px",
                                    left: "10px",
                                    zIndex: 2,
                                    fontSize: "11px",
                                    padding: "5px 10px",
                                  }}
                                >
                                  <FaBan className="me-1" /> Out of Stock
                                </Badge>
                              )}

                              <div
                                className="wishlist-btn-category"
                                onClick={(e) =>
                                  handleToggleWishlist(e, item._id)
                                }
                                style={{
                                  cursor: isToggling ? "not-allowed" : "pointer",
                                }}
                              >
                                {isToggling ? (
                                  <div
                                    className="spinner-border spinner-border-sm"
                                    role="status"
                                  >
                                    <span className="visually-hidden">
                                      Loading...
                                    </span>
                                  </div>
                                ) : inWishlist ? (
                                  <FaHeart color="#e74c3c" />
                                ) : (
                                  <FaRegHeart />
                                )}
                              </div>
                            </div>
                            <Card.Body>
                              <div className="product-brand">
                                {item.company || "Artisan Craft"}
                              </div>
                              <h6 className="product-name">{item.name}</h6>
                              <div className="product-rating">
                                {[...Array(5)].map((_, i) => (
                                  <FaStar
                                    key={i}
                                    color={
                                      i < Math.round(item.averageRating || 0)
                                        ? "#ffc107"
                                        : "#e4e5e9"
                                    }
                                    size={12}
                                  />
                                ))}
                                <span className="rating-count">
                                  ({item.ratings?.length || 0})
                                </span>
                              </div>
                              <div className="product-price">
                                ₹{item.price?.toLocaleString() || item.price}
                              </div>

                              {!outOfStock && (
                                <div
                                  className="qty-box-category"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <button
                                    type="button"
                                    className="qty-btn-category"
                                    onClick={(e) =>
                                      changeQty(e, item._id, -1, item.stock)
                                    }
                                    disabled={qty <= 1}
                                  >
                                    <FaMinus size={10} />
                                  </button>
                                  <span className="qty-value-category">
                                    {qty}
                                  </span>
                                  <button
                                    type="button"
                                    className="qty-btn-category"
                                    onClick={(e) =>
                                      changeQty(e, item._id, 1, item.stock)
                                    }
                                    disabled={
                                      item.stock !== undefined &&
                                      qty >= Number(item.stock)
                                    }
                                  >
                                    <FaPlus size={10} />
                                  </button>
                                </div>
                              )}
                              <Button
                                className="add-to-cart-btn-category"
                                onClick={(e) => handleAddToCart(e, item)}
                                disabled={isAdding || outOfStock}
                                title={
                                  outOfStock
                                    ? "This product is out of stock"
                                    : "Add to Cart"
                                }
                              >
                                {outOfStock ? (
                                  <>
                                    <FaBan /> Out of Stock
                                  </>
                                ) : isAdding ? (
                                  <>
                                    <span className="spinner-border spinner-border-sm me-2" />
                                    Adding...
                                  </>
                                ) : (
                                  <>
                                    <FaShoppingCart /> Add to Cart
                                  </>
                                )}
                              </Button>
                            </Card.Body>
                          </Card>
                        </motion.div>
                      </Col>
                    );
                  })}
                </Row>
              )}
            </Col>
          </Row>
        </Container>
      </div>

      <Footer />
    </>
  );
};

export default CategoryProducts;