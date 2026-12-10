
// // import React, { useState, useEffect, useRef, useCallback } from "react";
// // import { Container, Offcanvas, Dropdown, Spinner } from "react-bootstrap";
// // import {
// //   HiOutlineUser,
// //   HiOutlineHeart,
// //   HiOutlineSearch,
// //   HiOutlineMenuAlt2,
// // } from "react-icons/hi";
// // import {
// //   FiShoppingCart,
// //   FiChevronDown,
// //   FiX,
// //   FiLogOut,
// //   FiChevronRight,
// //   FiArrowRight,
// // } from "react-icons/fi";
// // import { NavLink, useNavigate, useLocation } from "react-router-dom";
// // import axios from "axios";
// // import { useCart } from "../../context/CartContext";
// // import { useWishlist } from "../../context/WishlistContext";
// // import { createSlug } from "../../utils/slugUtils";
// // import "./header.css";

// // // ======================================================
// // // API URLS & CONSTANTS
// // // ======================================================

// // const API_URL = process.env.REACT_APP_API_URL || "https://api.native91.com/api";
// // const VENDOR_API_URL = "https://api-vendor.native91.com/api";
// // const ADMIN_API_URL = "https://api-admin.native91.com/api/category";

// // const SEARCH_TIMEOUT_MS = 5000;
// // const MIN_SEARCH_CHARS = 2;
// // const DEBOUNCE_MS = 250;

// // const HEADER_CATEGORIES = [
// //   "Beauty & Wellness",
// //   "Organic Food & Healthy Snacks",
// //   "Jewellery & Accessories",
// //   "Handmade Home Decor",
// //   "Ethnic Fashion",
// //   "Kids Fashion & Toys",
// // ];

// // const MOBILE_CATEGORY_ORDER = [
// //   "Beauty & Wellness",
// //   "Beauty & Personal Care",
// //   "Organic Food & Healthy Snacks",
// //   "Jewellery & Accessories",
// //   "Gifts & Hampers",
// //   "Handmade Home Decor",
// //   "Home Decor & Handmade Living",
// //   "Ethnic Fashion",
// //   "Ethnic Wear & Fashion",
// //   "Sustainable Lifestyle",
// //   "Sustainable Living",
// //   "Kids Fashion & Toys",
// //   "Pet Care",
// //   "Pet Care & Accessories",
// //   "Desk Essentials",
// //   "Stationery & Desk Essentials",
// // ];

// // const getAuthHeaders = () => {
// //   const token = localStorage.getItem("token");
// //   return token ? { Authorization: `Bearer ${token}` } : {};
// // };

// // // ======================================================
// // // JWT DECODER
// // // ======================================================

// // const decodeJWT = (token) => {
// //   try {
// //     if (!token || typeof token !== "string") return null;
// //     const parts = token.split(".");
// //     if (parts.length !== 3) return null;
// //     const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
// //     const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
// //     return JSON.parse(atob(padded));
// //   } catch (error) {
// //     console.warn("JWT decode failed:", error);
// //     return null;
// //   }
// // };

// // const extractInitial = (userObj, token = null) => {
// //   const candidates = [
// //     userObj?.name,
// //     userObj?.fullName,
// //     userObj?.firstName,
// //     userObj?.email,
// //     userObj?.userEmail,
// //     userObj?.emailId,
// //     userObj?.mail,
// //     userObj?.username,
// //     userObj?.userName,
// //     userObj?.phone,
// //     userObj?.mobile,
// //   ];

// //   for (const value of candidates) {
// //     if (typeof value === "string" && value.trim()) {
// //       return value.trim().charAt(0).toUpperCase();
// //     }
// //   }

// //   const decoded = decodeJWT(token);
// //   const jwtCandidates = [
// //     decoded?.email,
// //     decoded?.userEmail,
// //     decoded?.username,
// //     decoded?.name,
// //     decoded?.given_name,
// //     decoded?.sub,
// //   ];

// //   for (const value of jwtCandidates) {
// //     if (typeof value === "string" && value.trim()) {
// //       const firstChar = value.trim().charAt(0);
// //       if (/[a-zA-Z0-9]/.test(firstChar)) return firstChar.toUpperCase();
// //     }
// //   }

// //   return "U";
// // };

// // // ======================================================
// // // SUBCATEGORY PARSERS
// // // ======================================================

// // const parseSubCategories = (input, depth = 0) => {
// //   if (!input || depth > 10) return [];

// //   if (Array.isArray(input)) {
// //     const out = [];
// //     input.forEach((item) => {
// //       parseSubCategories(item, depth + 1).forEach((p) => {
// //         if (p && !out.includes(p)) out.push(p);
// //       });
// //     });
// //     return out;
// //   }

// //   if (typeof input === "object" && input !== null) {
// //     if (input.status === "inactive") return [];
// //     if (typeof input.name === "string") {
// //       return parseSubCategories(input.name, depth + 1);
// //     }
// //     return [];
// //   }

// //   if (typeof input === "string") {
// //     const s = input.trim();
// //     if (!s) return [];

// //     if (
// //       (s.startsWith("[") && s.endsWith("]")) ||
// //       (s.startsWith("{") && s.endsWith("}")) ||
// //       (s.startsWith('"') && s.endsWith('"'))
// //     ) {
// //       try {
// //         const parsed = JSON.parse(s);
// //         const result = parseSubCategories(parsed, depth + 1);
// //         if (result.length > 0) return result;
// //       } catch {}
// //     }

// //     let cleaned = s;
// //     let prev = null;
// //     while (cleaned !== prev) {
// //       prev = cleaned;
// //       cleaned = cleaned
// //         .replace(/^[\[\]\\"]+/, "")
// //         .replace(/[\[\]\\"]+$/, "")
// //         .trim();
// //     }

// //     if (!cleaned || cleaned.length > 200) return [];

// //     if (cleaned.includes(",") && !cleaned.includes(" & ")) {
// //       const parts = cleaned
// //         .split(",")
// //         .map((p) => p.replace(/^[\[\]\\"]+|[\[\]\\"]+$/g, "").trim())
// //         .filter((p) => p.length > 0 && p.length < 100);
// //       if (parts.length > 1) return parts;
// //     }

// //     return [cleaned];
// //   }

// //   return [];
// // };

// // const pickSubsFromResponse = (data) => {
// //   if (!data) return [];
// //   return (
// //     data.subCategories ||
// //     data.subcategories ||
// //     data.sub_categories ||
// //     data.subCategoryList ||
// //     []
// //   );
// // };

// // // ======================================================
// // // HELPERS
// // // ======================================================

// // const formatProductImage = (image) => {
// //   if (!image) return null;
// //   let img = image;
// //   if (Array.isArray(image)) {
// //     if (image.length === 0) return null;
// //     img = image[0];
// //   }
// //   if (typeof img !== "string" || !img.trim()) return null;
// //   if (img.startsWith("http")) return img;
// //   if (img.startsWith("/uploads"))
// //     return `https://api-vendor.native91.com${img}`;
// //   if (img.startsWith("/images")) return img;
// //   return `https://api-vendor.native91.com${img}`;
// // };

// // // Highlight matched substring — returns React nodes
// // const highlightMatch = (text, query) => {
// //   if (!text || !query) return text;
// //   const safeQ = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// //   const parts = String(text).split(new RegExp(`(${safeQ})`, "i"));
// //   return parts.map((part, i) =>
// //     part.toLowerCase() === query.toLowerCase() ? (
// //       <mark key={i} className="flip-highlight">
// //         {part}
// //       </mark>
// //     ) : (
// //       <span key={i}>{part}</span>
// //     ),
// //   );
// // };

// // // ======================================================
// // // HEADER COMPONENT
// // // ======================================================

// // const Header = () => {
// //   const navigate = useNavigate();
// //   const location = useLocation();

// //   const [isScrolled, setIsScrolled] = useState(false);
// //   const [showMobileMenu, setShowMobileMenu] = useState(false);

// //   const [activeDropdown, setActiveDropdown] = useState(null);
// //   const [megaActiveCategory, setMegaActiveCategory] = useState(0);
// //   const [mobileExpandedCat, setMobileExpandedCat] = useState(null);
// //   const [showAllMobileCategories, setShowAllMobileCategories] = useState(false);

// //   // -------- SEARCH STATE (Flipkart-style) --------
// //   const [searchQuery, setSearchQuery] = useState("");
// //   const [suggestOpen, setSuggestOpen] = useState(false);
// //   const [suggestLoading, setSuggestLoading] = useState(false);
// //   const [suggestData, setSuggestData] = useState({
// //     products: [],
// //     categories: [],
// //     brands: [],
// //   });
// //   const [highlightedIndex, setHighlightedIndex] = useState(-1);

// //   const [backendCategories, setBackendCategories] = useState([]);
// //   const [backendSubcategories, setBackendSubcategories] = useState({});
// //   const [loadingSubcats, setLoadingSubcats] = useState({});
// //   const [loadingCategories, setLoadingCategories] = useState(true);

// //   const [isLoggedIn, setIsLoggedIn] = useState(false);
// //   const [userInitial, setUserInitial] = useState("");
// //   const [userName, setUserName] = useState("");
// //   const [userEmail, setUserEmail] = useState("");
// //   const [loggingOut, setLoggingOut] = useState(false);

// //   const searchTimeout = useRef(null);
// //   const searchRef = useRef(null);
// //   const inputRef = useRef(null);
// //   const dropdownTimeoutRef = useRef(null);

// //   const { cartCount = 0, fetchCart } = useCart() || {};
// //   const { wishlistCount = 0, fetchWishlist } = useWishlist() || {};

// //   // ======================================================
// //   // AUTH
// //   // ======================================================
// //   useEffect(() => {
// //     const loadUser = () => {
// //       try {
// //         const token = localStorage.getItem("token");
// //         const userData =
// //           localStorage.getItem("user") || localStorage.getItem("userData");

// //         if (!token) {
// //           setIsLoggedIn(false);
// //           setUserInitial("");
// //           setUserName("");
// //           setUserEmail("");
// //           return;
// //         }

// //         let parsed = null;
// //         if (userData) {
// //           try {
// //             parsed = JSON.parse(userData);
// //           } catch (error) {
// //             console.warn("User data parse failed:", error);
// //           }
// //         }

// //         setIsLoggedIn(true);
// //         setUserInitial(extractInitial(parsed, token));
// //         setUserName(
// //           parsed?.name || parsed?.fullName || parsed?.firstName || "User",
// //         );
// //         setUserEmail(
// //           parsed?.email || parsed?.userEmail || parsed?.emailId || "",
// //         );
// //       } catch (error) {
// //         console.error("Header authentication error:", error);
// //         setIsLoggedIn(false);
// //         setUserInitial("");
// //         setUserName("");
// //         setUserEmail("");
// //       }
// //     };

// //     loadUser();
// //     const t1 = setTimeout(loadUser, 100);
// //     const t2 = setTimeout(loadUser, 500);
// //     const t3 = setTimeout(loadUser, 1500);

// //     window.addEventListener("storage", loadUser);
// //     window.addEventListener("userUpdated", loadUser);
// //     window.addEventListener("focus", loadUser);
// //     window.addEventListener("pageshow", loadUser);

// //     return () => {
// //       clearTimeout(t1);
// //       clearTimeout(t2);
// //       clearTimeout(t3);
// //       window.removeEventListener("storage", loadUser);
// //       window.removeEventListener("userUpdated", loadUser);
// //       window.removeEventListener("focus", loadUser);
// //       window.removeEventListener("pageshow", loadUser);
// //     };
// //   }, [location.pathname]);

// //   // ======================================================
// //   // CART & WISHLIST
// //   // ======================================================
// //   useEffect(() => {
// //     if (fetchCart) fetchCart();
// //     if (fetchWishlist) fetchWishlist();

// //     const handleCartUpdate = () => {
// //       if (fetchCart) fetchCart();
// //     };
// //     const handleWishlistUpdate = () => {
// //       if (fetchWishlist) fetchWishlist();
// //     };

// //     window.addEventListener("cartUpdated", handleCartUpdate);
// //     window.addEventListener("wishlistUpdated", handleWishlistUpdate);

// //     return () => {
// //       window.removeEventListener("cartUpdated", handleCartUpdate);
// //       window.removeEventListener("wishlistUpdated", handleWishlistUpdate);
// //     };
// //   }, [fetchCart, fetchWishlist]);

// //   // ======================================================
// //   // LOGOUT
// //   // ======================================================
// //   const handleLogout = async () => {
// //     if (loggingOut) return;
// //     if (!window.confirm("Are you sure you want to logout?")) return;

// //     setLoggingOut(true);

// //     try {
// //       const token = localStorage.getItem("token");
// //       if (token) {
// //         try {
// //           await axios.post(
// //             `${API_URL}/auth/logout`,
// //             {},
// //             { headers: { Authorization: `Bearer ${token}` } },
// //           );
// //         } catch (apiError) {
// //           console.warn("Backend logout failed (continuing):", apiError);
// //         }
// //       }
// //     } catch (error) {
// //       console.warn("Logout error:", error);
// //     } finally {
// //       localStorage.removeItem("token");
// //       localStorage.removeItem("user");
// //       localStorage.removeItem("userData");
// //       localStorage.removeItem("appliedCoupon");
// //       localStorage.removeItem("discountedPrice");
// //       localStorage.removeItem("appliedProductId");

// //       setIsLoggedIn(false);
// //       setUserInitial("");
// //       setUserName("");
// //       setUserEmail("");

// //       window.dispatchEvent(new Event("userUpdated"));
// //       window.dispatchEvent(new Event("cartUpdated"));
// //       window.dispatchEvent(new Event("wishlistUpdated"));

// //       setLoggingOut(false);
// //       navigate("/", { replace: true });
// //     }
// //   };

// //   // ======================================================
// //   // CATEGORIES
// //   // ======================================================
// //   useEffect(() => {
// //     const fetchCategories = async () => {
// //       try {
// //         const response = await axios.get(`${ADMIN_API_URL}/categories`, {
// //           headers: getAuthHeaders(),
// //           timeout: SEARCH_TIMEOUT_MS,
// //         });

// //         let cats = [];
// //         if (
// //           response.data?.success &&
// //           Array.isArray(response.data?.categories)
// //         ) {
// //           cats = response.data.categories;
// //         } else if (Array.isArray(response.data)) {
// //           cats = response.data;
// //         }

// //         const activeCats = cats.filter((cat) => {
// //           const name = String(cat.name || "")
// //             .trim()
// //             .toLowerCase();
// //           return cat.status === "active" && name && name !== "all";
// //         });

// //         setBackendCategories(activeCats);

// //         const initialSubs = {};
// //         activeCats.forEach((cat) => {
// //           if (
// //             Array.isArray(cat.subcategories) &&
// //             cat.subcategories.length > 0
// //           ) {
// //             initialSubs[cat.name] = cat.subcategories
// //               .filter((sc) => !sc.status || sc.status === "active")
// //               .map((sc) => {
// //                 const name = typeof sc === "string" ? sc : sc.name;
// //                 return { name, slug: createSlug(name) };
// //               })
// //               .filter((sc) => sc.name);
// //           }
// //         });

// //         setBackendSubcategories((prev) => ({ ...initialSubs, ...prev }));
// //       } catch (error) {
// //         console.warn("Backend categories unavailable:", error?.message);
// //       } finally {
// //         setLoadingCategories(false);
// //       }
// //     };

// //     fetchCategories();
// //   }, []);

// //   const fetchSubCategoriesForCategory = async (catTitle, backendCatName) => {
// //     const key = backendCatName || catTitle;
// //     if (!key) return;

// //     if (backendSubcategories[key] && backendSubcategories[key].length > 0) {
// //       return;
// //     }
// //     if (loadingSubcats[key]) return;

// //     setLoadingSubcats((prev) => ({ ...prev, [key]: true }));

// //     try {
// //       const response = await axios.get(
// //         `${VENDOR_API_URL}/categories/${encodeURIComponent(key)}/subcategories`,
// //         { headers: getAuthHeaders(), timeout: SEARCH_TIMEOUT_MS },
// //       );

// //       const raw = pickSubsFromResponse(response.data);
// //       const parsed = parseSubCategories(raw).map((name) => ({
// //         name,
// //         slug: createSlug(name),
// //       }));

// //       setBackendSubcategories((prev) => ({ ...prev, [key]: parsed }));
// //     } catch (error) {
// //       console.warn(`Subcategory fetch failed for ${key}:`, error?.message);
// //       setBackendSubcategories((prev) => ({ ...prev, [key]: prev[key] || [] }));
// //     } finally {
// //       setLoadingSubcats((prev) => ({ ...prev, [key]: false }));
// //     }
// //   };

// //   // ======================================================
// //   // STICKY
// //   // ======================================================
// //   useEffect(() => {
// //     const handleScroll = () => setIsScrolled(window.scrollY > 40);
// //     handleScroll();
// //     window.addEventListener("scroll", handleScroll, { passive: true });
// //     return () => window.removeEventListener("scroll", handleScroll);
// //   }, []);

// //   // ======================================================
// //   // CLICK OUTSIDE SEARCH
// //   // ======================================================
// //   useEffect(() => {
// //     const handleClickOutside = (event) => {
// //       if (searchRef.current && !searchRef.current.contains(event.target)) {
// //         setSuggestOpen(false);
// //       }
// //     };
// //     document.addEventListener("mousedown", handleClickOutside);
// //     return () => document.removeEventListener("mousedown", handleClickOutside);
// //   }, []);

// //   // ======================================================
// //   // CLEANUP
// //   // ======================================================
// //   useEffect(() => {
// //     return () => {
// //       if (searchTimeout.current) clearTimeout(searchTimeout.current);
// //       if (dropdownTimeoutRef.current) clearTimeout(dropdownTimeoutRef.current);
// //     };
// //   }, []);

// //   // ======================================================
// //   // LIVE SUGGESTIONS (Flipkart-style, debounced)
// //   // ======================================================
// //   const fetchSuggestions = useCallback(async (q) => {
// //     const trimmed = q.trim();
// //     if (trimmed.length < MIN_SEARCH_CHARS) {
// //       setSuggestData({ products: [], categories: [], brands: [] });
// //       setSuggestOpen(false);
// //       return;
// //     }

// //     setSuggestLoading(true);
// //     try {
// //       const res = await axios.get(`${API_URL}/search/suggest`, {
// //         params: { q: trimmed },
// //         timeout: SEARCH_TIMEOUT_MS,
// //         headers: getAuthHeaders(),
// //       });

// //       const data = res.data || {};
// //       const products = data.products || [];
// //       const categories = data.categories || [];
// //       const brands = data.brands || [];

// //       setSuggestData({ products, categories, brands });
// //       setSuggestOpen(
// //         products.length > 0 || categories.length > 0 || brands.length > 0,
// //       );
// //       setHighlightedIndex(-1);
// //     } catch (err) {
// //       // graceful fallback: try the old endpoint shape
// //       try {
// //         const res2 = await axios.get(`${API_URL}/search-suggestions`, {
// //           params: { q: trimmed },
// //           timeout: SEARCH_TIMEOUT_MS,
// //           headers: getAuthHeaders(),
// //         });
// //         const products = (res2.data?.products || []).map((p) => ({
// //           _id: p._id,
// //           name: p.name,
// //           price: p.price,
// //           image: Array.isArray(p.image) ? p.image[0] : p.image,
// //           company: p.company,
// //           category: p.category,
// //         }));
// //         setSuggestData({ products, categories: [], brands: [] });
// //         setSuggestOpen(products.length > 0);
// //         setHighlightedIndex(-1);
// //       } catch (err2) {
// //         setSuggestData({ products: [], categories: [], brands: [] });
// //         setSuggestOpen(false);
// //       }
// //     } finally {
// //       setSuggestLoading(false);
// //     }
// //   }, []);

// //   const handleSearchChange = (e) => {
// //     const value = e.target.value;
// //     setSearchQuery(value);

// //     if (searchTimeout.current) clearTimeout(searchTimeout.current);

// //     if (value.trim().length < MIN_SEARCH_CHARS) {
// //       setSuggestData({ products: [], categories: [], brands: [] });
// //       setSuggestOpen(false);
// //       setHighlightedIndex(-1);
// //       return;
// //     }

// //     searchTimeout.current = setTimeout(() => fetchSuggestions(value), DEBOUNCE_MS);
// //   };

// //   // ======================================================
// //   // FLATTEN SUGGESTIONS (for keyboard nav)
// //   // ======================================================
// //   const flatSuggestions = (() => {
// //     const arr = [];
// //     suggestData.products.forEach((p, i) =>
// //       arr.push({ kind: "product", data: p, key: `p-${i}` }),
// //     );
// //     suggestData.brands.forEach((b, i) =>
// //       arr.push({ kind: "brand", data: b, key: `b-${i}` }),
// //     );
// //     suggestData.categories.forEach((c, i) =>
// //       arr.push({ kind: "category", data: c, key: `c-${i}` }),
// //     );
// //     return arr;
// //   })();

// //   // ======================================================
// //   // OPEN SUGGESTION
// //   // ======================================================
// //   const openSuggestion = (item) => {
// //     if (!item) return;
// //     if (item.kind === "product") {
// //       navigate(`/product/${createSlug(item.data.name)}`);
// //     } else if (item.kind === "brand") {
// //       navigate(`/products/company/${createSlug(item.data.name)}`);
// //     } else if (item.kind === "category") {
// //       navigate(`/category/${createSlug(item.data.name)}`);
// //     }
// //     setSuggestOpen(false);
// //     setSearchQuery("");
// //     setSuggestData({ products: [], categories: [], brands: [] });
// //     setHighlightedIndex(-1);
// //   };

// //   // ======================================================
// //   // SUBMIT (Enter / search button)
// //   // ======================================================
// //   const goToFullSearch = (query) => {
// //     const q = (query || "").trim();
// //     if (!q) return;
// //     setSuggestOpen(false);
// //     // FIXED: Changed 'search' to 'q' to match standard backend expectations
// //     navigate(`/category/All?q=${encodeURIComponent(q)}`);
// //   };

// //   const handleSubmit = (e) => {
// //     e?.preventDefault?.();

// //     if (highlightedIndex >= 0 && flatSuggestions[highlightedIndex]) {
// //       openSuggestion(flatSuggestions[highlightedIndex]);
// //       return;
// //     }

// //     goToFullSearch(searchQuery);
// //   };

// //   // ======================================================
// //   // KEYBOARD
// //   // ======================================================
// //   const handleInputKeyDown = (e) => {
// //     if (!suggestOpen) {
// //       if (e.key === "ArrowDown" && flatSuggestions.length > 0) {
// //         setSuggestOpen(true);
// //         setHighlightedIndex(0);
// //         e.preventDefault();
// //       }
// //       return;
// //     }

// //     const max = flatSuggestions.length - 1;

// //     if (e.key === "ArrowDown") {
// //       e.preventDefault();
// //       setHighlightedIndex((prev) => (prev >= max ? 0 : prev + 1));
// //     } else if (e.key === "ArrowUp") {
// //       e.preventDefault();
// //       setHighlightedIndex((prev) => (prev <= 0 ? max : prev - 1));
// //     } else if (e.key === "Enter") {
// //       e.preventDefault();
// //       if (highlightedIndex >= 0 && flatSuggestions[highlightedIndex]) {
// //         openSuggestion(flatSuggestions[highlightedIndex]);
// //       } else {
// //         goToFullSearch(searchQuery);
// //       }
// //     } else if (e.key === "Escape") {
// //       setSuggestOpen(false);
// //       setHighlightedIndex(-1);
// //     }
// //   };

// //   // ======================================================
// //   // DROPDOWN HOVER (category nav — unchanged)
// //   // ======================================================
// //   const handleDropdownEnter = (id) => {
// //     if (dropdownTimeoutRef.current) clearTimeout(dropdownTimeoutRef.current);
// //     setActiveDropdown(id);

// //     if (typeof id === "number" && headerCategoryList[id]) {
// //       const cat = headerCategoryList[id];
// //       fetchSubCategoriesForCategory(cat.title, cat.backendName);
// //     } else if (id === "all" && allCategoryList[megaActiveCategory]) {
// //       const cat = allCategoryList[megaActiveCategory];
// //       fetchSubCategoriesForCategory(cat.title, cat.backendName);
// //     }
// //   };

// //   const handleDropdownLeave = () => {
// //     dropdownTimeoutRef.current = setTimeout(() => {
// //       setActiveDropdown(null);
// //     }, 200);
// //   };

// //   // ======================================================
// //   // NAV LISTS
// //   // ======================================================
// //   const allCategoryList = backendCategories.map((cat) => {
// //     const key = cat.name;
// //     const subs = backendSubcategories[key] || [];
// //     return {
// //       title: cat.name,
// //       backendName: key,
// //       categorySlug: createSlug(cat.name),
// //       subcategories: subs,
// //       loading: !!loadingSubcats[key],
// //     };
// //   });

// //   const headerCategoryList = HEADER_CATEGORIES.map((headerName) => {
// //     const found = allCategoryList.find(
// //       (cat) =>
// //         cat.title.toLowerCase().trim() === headerName.toLowerCase().trim(),
// //     );
// //     return found || null;
// //   }).filter(Boolean);

// //   const visibleMobileCategories = headerCategoryList.slice(0, 6);
// //   const visibleMobileTitles = new Set(
// //     visibleMobileCategories.map((cat) => cat.title.toLowerCase().trim()),
// //   );

// //   const usedCategoryTitles = new Set(visibleMobileTitles);
// //   const orderedRemainingMobileCategories = MOBILE_CATEGORY_ORDER.map(
// //     (orderName) => {
// //       const found = allCategoryList.find(
// //         (cat) =>
// //           cat.title.toLowerCase().trim() === orderName.toLowerCase().trim() &&
// //           !usedCategoryTitles.has(cat.title.toLowerCase().trim()),
// //       );

// //       if (found) {
// //         usedCategoryTitles.add(found.title.toLowerCase().trim());
// //         return found;
// //       }

// //       return null;
// //     },
// //   ).filter(Boolean);

// //   const unmappedMobileCats = allCategoryList.filter(
// //     (cat) => !usedCategoryTitles.has(cat.title.toLowerCase().trim()),
// //   );

// //   const remainingMobileCategories = [
// //     ...orderedRemainingMobileCategories,
// //     ...unmappedMobileCats,
// //   ];

// //   const renderMobileCategory = (cat, idx) => {
// //     const isExpanded = mobileExpandedCat === idx;

// //     return (
// //       <div key={cat.categorySlug} className="drawer-cat-accordion-group">
// //         <div className="drawer-cat-accordion-header">
// //           <NavLink
// //             to={`/category/${cat.categorySlug}`}
// //             className="drawer-cat-title-link"
// //             onClick={() => setShowMobileMenu(false)}
// //           >
// //             {cat.title}
// //           </NavLink>

// //           <button
// //             type="button"
// //             className="drawer-cat-toggle-btn"
// //             aria-label={`Toggle ${cat.title} subcategories`}
// //             aria-expanded={isExpanded}
// //             onClick={() => {
// //               setMobileExpandedCat(isExpanded ? null : idx);
// //               if (!isExpanded) {
// //                 fetchSubCategoriesForCategory(cat.title, cat.backendName);
// //               }
// //             }}
// //           >
// //             <FiChevronDown
// //               className={`drawer-chevron ${isExpanded ? "rotated" : ""}`}
// //             />
// //           </button>
// //         </div>

// //         {isExpanded && (
// //           <div className="drawer-subcat-list">
// //             {cat.loading ? (
// //               <div className="px-3 py-2 text-muted small">
// //                 Loading subcategories...
// //               </div>
// //             ) : cat.subcategories.length > 0 ? (
// //               cat.subcategories.map((sub, sIdx) => (
// //                 <NavLink
// //                   key={sub.slug || sIdx}
// //                   to={`/category/${cat.categorySlug}/${sub.slug}`}
// //                   className="drawer-subcat-link"
// //                   onClick={() => setShowMobileMenu(false)}
// //                 >
// //                   {sub.name}
// //                 </NavLink>
// //               ))
// //             ) : (
// //               <div className="px-3 py-2 text-muted small">
// //                 No sub-categories available
// //               </div>
// //             )}

// //             <NavLink
// //               to={`/category/${cat.categorySlug}`}
// //               className="drawer-subcat-viewall"
// //               onClick={() => setShowMobileMenu(false)}
// //             >
// //               View All {cat.title} →
// //             </NavLink>
// //           </div>
// //         )}
// //       </div>
// //     );
// //   };

// //   const isHomePage = location.pathname === "/";

// //   // ======================================================
// //   // RENDER
// //   // ======================================================
// //   return (
// //     <header
// //       className={`native-header-root ${
// //         isHomePage ? "is-home-overlay" : ""
// //       } ${isScrolled ? "is-scrolled" : ""}`}
// //     >
// //       <div className="native-main-header">
// //         <Container className="native-main-header-container">
// //           <button
// //             type="button"
// //             className="native-mobile-toggle-btn d-lg-none"
// //             onClick={() => setShowMobileMenu(true)}
// //             aria-label="Toggle navigation"
// //           >
// //             <HiOutlineMenuAlt2 />
// //           </button>

// //           <NavLink to="/" className="native-brand-logo-link">
// //             <img
// //               src="/images/native.png"
// //               alt="native 91 - Reserved for the Remarkable"
// //               className="native-brand-logo-img"
// //             />
// //           </NavLink>

// //           {/* ============================================
// //               FLIPKART-STYLE SEARCH
// //              ============================================ */}
// //           <div className="native-search-container" ref={searchRef}>
// //             <form onSubmit={handleSubmit} className="native-search-pill">
// //               <button
// //                 type="submit"
// //                 className="native-search-submit-btn"
// //                 title="Search"
// //                 disabled={suggestLoading}
// //               >
// //                 {suggestLoading ? (
// //                   <Spinner
// //                     animation="border"
// //                     size="sm"
// //                     className="native-search-spinner"
// //                   />
// //                 ) : (
// //                   <HiOutlineSearch className="native-search-glass-icon" />
// //                 )}
// //               </button>

// //               <input
// //                 ref={inputRef}
// //                 type="text"
// //                 className="native-search-input"
// //                 placeholder="Search for products, brands and more..."
// //                 value={searchQuery}
// //                 onChange={handleSearchChange}
// //                 onFocus={() => {
// //                   if (
// //                     suggestData.products.length ||
// //                     suggestData.categories.length ||
// //                     suggestData.brands.length
// //                   ) {
// //                     setSuggestOpen(true);
// //                   }
// //                 }}
// //                 onKeyDown={handleInputKeyDown}
// //                 autoComplete="off"
// //                 aria-autocomplete="list"
// //                 aria-expanded={suggestOpen}
// //               />

// //               {searchQuery && (
// //                 <button
// //                   type="button"
// //                   className="native-search-clear-btn"
// //                   onClick={() => {
// //                     setSearchQuery("");
// //                     setSuggestData({ products: [], categories: [], brands: [] });
// //                     setSuggestOpen(false);
// //                     setHighlightedIndex(-1);
// //                     inputRef.current?.focus();
// //                   }}
// //                   title="Clear"
// //                 >
// //                   <FiX />
// //                 </button>
// //               )}
// //             </form>

// //             {/* ---- FLIPKART SUGGESTION DROPDOWN ---- */}
// //             {suggestOpen && (
// //               <div className="flip-suggest-panel" role="listbox">
// //                 {/* Products */}
// //                 {suggestData.products.length > 0 && (
// //                   <div className="flip-suggest-section">
// //                     <div className="flip-suggest-header">
// //                       <span>Products</span>
// //                       <small>{suggestData.products.length}</small>
// //                     </div>
// //                     {suggestData.products.map((product, i) => {
// //                       const flatIdx = flatSuggestions.findIndex(
// //                         (f) => f.kind === "product" && f.data._id === product._id,
// //                       );
// //                       const imgUrl =
// //                         typeof product.image === "string"
// //                           ? product.image
// //                           : formatProductImage(product.image);
// //                       return (
// //                         <button
// //                           type="button"
// //                           key={product._id || i}
// //                           className={`flip-suggest-row ${
// //                             highlightedIndex === flatIdx ? "is-active" : ""
// //                           }`}
// //                           onMouseEnter={() => setHighlightedIndex(flatIdx)}
// //                           onMouseDown={(e) => e.preventDefault()}
// //                           onClick={() =>
// //                             openSuggestion({ kind: "product", data: product })
// //                           }
// //                         >
// //                           {imgUrl ? (
// //                             <img
// //                               src={imgUrl}
// //                               alt={product.name}
// //                               className="flip-suggest-thumb"
// //                               onError={(e) => {
// //                                 e.target.style.display = "none";
// //                               }}
// //                             />
// //                           ) : (
// //                             <div className="flip-suggest-thumb placeholder" />
// //                           )}
// //                           <div className="flip-suggest-body">
// //                             <div className="flip-suggest-name">
// //                               {highlightMatch(product.name, searchQuery)}
// //                             </div>
// //                             <div className="flip-suggest-meta">
// //                               <span className="flip-price">
// //                                 ₹
// //                                 {Number(product.price || 0).toLocaleString(
// //                                   "en-IN",
// //                                 )}
// //                               </span>
// //                               {product.company && (
// //                                 <span className="flip-brand">
// //                                   {highlightMatch(product.company, searchQuery)}
// //                                 </span>
// //                               )}
// //                             </div>
// //                           </div>
// //                           <FiChevronRight className="flip-suggest-arrow" />
// //                         </button>
// //                       );
// //                     })}
// //                   </div>
// //                 )}

// //                 {/* Brands */}
// //                 {suggestData.brands.length > 0 && (
// //                   <div className="flip-suggest-section">
// //                     <div className="flip-suggest-header">
// //                       <span>Brands</span>
// //                     </div>
// //                     {suggestData.brands.map((brand, i) => {
// //                       const flatIdx = flatSuggestions.findIndex(
// //                         (f) => f.kind === "brand" && f.data._id === brand._id,
// //                       );
// //                       return (
// //                         <button
// //                           type="button"
// //                           key={brand._id || i}
// //                           className={`flip-suggest-row ${
// //                             highlightedIndex === flatIdx ? "is-active" : ""
// //                           }`}
// //                           onMouseEnter={() => setHighlightedIndex(flatIdx)}
// //                           onMouseDown={(e) => e.preventDefault()}
// //                           onClick={() =>
// //                             openSuggestion({ kind: "brand", data: brand })
// //                           }
// //                         >
// //                           <div className="flip-suggest-thumb brand">
// //                             {brand.logo ? (
// //                               <img src={brand.logo} alt={brand.name} />
// //                             ) : (
// //                               (brand.name || "B").charAt(0).toUpperCase()
// //                             )}
// //                           </div>
// //                           <div className="flip-suggest-body">
// //                             <div className="flip-suggest-name">
// //                               {highlightMatch(brand.name, searchQuery)}
// //                             </div>
// //                             <div className="flip-suggest-meta subtle">
// //                               Brand
// //                             </div>
// //                           </div>
// //                           <FiChevronRight className="flip-suggest-arrow" />
// //                         </button>
// //                       );
// //                     })}
// //                   </div>
// //                 )}

// //                 {/* Categories */}
// //                 {suggestData.categories.length > 0 && (
// //                   <div className="flip-suggest-section">
// //                     <div className="flip-suggest-header">
// //                       <span>Categories</span>
// //                     </div>
// //                     {suggestData.categories.map((cat, i) => {
// //                       const flatIdx = flatSuggestions.findIndex(
// //                         (f) => f.kind === "category" && f.data._id === cat._id,
// //                       );
// //                       return (
// //                         <button
// //                           type="button"
// //                           key={cat._id || i}
// //                           className={`flip-suggest-row ${
// //                             highlightedIndex === flatIdx ? "is-active" : ""
// //                           }`}
// //                           onMouseEnter={() => setHighlightedIndex(flatIdx)}
// //                           onMouseDown={(e) => e.preventDefault()}
// //                           onClick={() =>
// //                             openSuggestion({ kind: "category", data: cat })
// //                           }
// //                         >
// //                           <div className="flip-suggest-thumb brand">
// //                             {cat.image ? (
// //                               <img src={cat.image} alt={cat.name} />
// //                             ) : (
// //                               "C"
// //                             )}
// //                           </div>
// //                           <div className="flip-suggest-body">
// //                             <div className="flip-suggest-name">
// //                               {highlightMatch(cat.name, searchQuery)}
// //                             </div>
// //                             <div className="flip-suggest-meta subtle">
// //                               in Categories
// //                             </div>
// //                           </div>
// //                           <FiChevronRight className="flip-suggest-arrow" />
// //                         </button>
// //                       );
// //                     })}
// //                   </div>
// //                 )}

// //                 {/* Footer: See all */}
// //                 <button
// //                   type="button"
// //                   className="flip-suggest-footer"
// //                   onMouseDown={(e) => e.preventDefault()}
// //                   onClick={() => goToFullSearch(searchQuery)}
// //                 >
// //                   <span>
// //                     See all results for "<strong>{searchQuery}</strong>"
// //                   </span>
// //                   <FiArrowRight />
// //                 </button>
// //               </div>
// //             )}

// //             {/* Empty state (only after typing 2+ chars and nothing found) */}
// //             {searchQuery.trim().length >= MIN_SEARCH_CHARS &&
// //               !suggestLoading &&
// //               suggestData.products.length === 0 &&
// //               suggestData.categories.length === 0 &&
// //               suggestData.brands.length === 0 &&
// //               suggestOpen && (
// //                 <div className="flip-suggest-panel">
// //                   <div className="flip-suggest-empty">
// //                     No results found for "{searchQuery}"
// //                   </div>
// //                   <button
// //                     type="button"
// //                     className="flip-suggest-footer"
// //                     onClick={() => goToFullSearch(searchQuery)}
// //                   >
// //                     <span>Search anyway</span>
// //                     <FiArrowRight />
// //                   </button>
// //                 </div>
// //               )}
// //           </div>

// //           {/* ACCOUNT, WISHLIST, CART */}
// //           <div className="native-actions-wrapper">
// //             {isLoggedIn ? (
// //               <Dropdown align="end" className="native-account-dropdown">
// //                 <Dropdown.Toggle
// //                   as="button"
// //                   className="native-action-item native-account-btn"
// //                 >
// //                   <div className="native-user-avatar">
// //                     {userInitial || "U"}
// //                   </div>
// //                   <span className="native-action-label">
// //                     {userName ? userName.split(" ")[0] : "Account"}
// //                   </span>
// //                 </Dropdown.Toggle>

// //                 <Dropdown.Menu className="native-user-menu">
// //                   <div className="native-user-menu-header">
// //                     <div className="user-name">{userName || "User"}</div>
// //                     {userEmail && (
// //                       <div className="user-email">{userEmail}</div>
// //                     )}
// //                   </div>
// //                   <Dropdown.Item
// //                     onClick={() => navigate("/orderhistory")}
// //                     className="user-menu-link"
// //                   >
// //                     <HiOutlineUser />
// //                     <span>My Profile & Orders</span>
// //                   </Dropdown.Item>
// //                   <Dropdown.Item
// //                     onClick={() => navigate("/wishlist")}
// //                     className="user-menu-link"
// //                   >
// //                     <HiOutlineHeart />
// //                     <span>My Wishlist ({wishlistCount})</span>
// //                   </Dropdown.Item>
// //                   <Dropdown.Divider />
// //                   <Dropdown.Item
// //                     onClick={handleLogout}
// //                     className="user-menu-link logout-link"
// //                     disabled={loggingOut}
// //                   >
// //                     <FiLogOut />
// //                     <span>{loggingOut ? "Logging out..." : "Logout"}</span>
// //                   </Dropdown.Item>
// //                 </Dropdown.Menu>
// //               </Dropdown>
// //             ) : (
// //               <NavLink to="/login" className="native-action-item">
// //                 <HiOutlineUser className="native-action-icon" />
// //                 <span className="native-action-label">Account</span>
// //               </NavLink>
// //             )}

// //             <NavLink to="/wishlist" className="native-action-item">
// //               <div className="native-action-icon-box">
// //                 <HiOutlineHeart className="native-action-icon" />
// //                 <span className="native-action-badge wishlist-badge">
// //                   {wishlistCount > 99 ? "99+" : wishlistCount}
// //                 </span>
// //               </div>
// //               <span className="native-action-label">Wishlist</span>
// //             </NavLink>

// //             <NavLink to="/cart" className="native-action-item">
// //               <div className="native-action-icon-box">
// //                 <FiShoppingCart className="native-action-icon" />
// //                 <span className="native-action-badge cart-badge">
// //                   {cartCount > 99 ? "99+" : cartCount}
// //                 </span>
// //               </div>
// //               <span className="native-action-label">Cart</span>
// //             </NavLink>
// //           </div>
// //         </Container>
// //       </div>

// //       {/* DESKTOP CATEGORY NAV — unchanged */}
// //       <nav className="native-category-nav d-none d-lg-block">
// //         <Container className="native-category-nav-container">
// //           <div className="native-nav-categories-list">
// //             {loadingCategories ? (
// //               <div className="px-3 py-2 text-muted small">
// //                 Loading categories...
// //               </div>
// //             ) : headerCategoryList.length === 0 ? (
// //               <div className="px-3 py-2 text-muted small">
// //                 No categories available
// //               </div>
// //             ) : (
// //               headerCategoryList.map((cat, idx) => (
// //                 <div
// //                   key={cat.categorySlug}
// //                   className="native-nav-category-item"
// //                   onMouseEnter={() => handleDropdownEnter(idx)}
// //                   onMouseLeave={handleDropdownLeave}
// //                 >
// //                   <NavLink
// //                     to={`/category/${cat.categorySlug}`}
// //                     className="native-nav-category-link"
// //                   >
// //                     <span>{cat.title}</span>
// //                     <FiChevronDown className="native-nav-caret" />
// //                   </NavLink>

// //                   {activeDropdown === idx && (
// //                     <div
// //                       className="native-category-dropdown"
// //                       onMouseEnter={() => handleDropdownEnter(idx)}
// //                       onMouseLeave={handleDropdownLeave}
// //                     >
// //                       <div className="category-dropdown-header">
// //                         <span>{cat.title}</span>
// //                       </div>
// //                       <div className="category-dropdown-list">
// //                         {cat.loading ? (
// //                           <div className="px-3 py-2 text-muted small">
// //                             Loading...
// //                           </div>
// //                         ) : cat.subcategories.length > 0 ? (
// //                           cat.subcategories.map((sub, sIdx) => (
// //                             <NavLink
// //                               key={sIdx}
// //                               to={`/category/${cat.categorySlug}/${sub.slug}`}
// //                               className="category-dropdown-subitem"
// //                               onClick={() => setActiveDropdown(null)}
// //                             >
// //                               <span className="subitem-bullet">•</span>
// //                               <span>{sub.name}</span>
// //                             </NavLink>
// //                           ))
// //                         ) : (
// //                           <div className="px-3 py-2 text-muted small">
// //                             No sub-categories available
// //                           </div>
// //                         )}
// //                       </div>
// //                       <div className="category-dropdown-footer">
// //                         <NavLink
// //                           to={`/category/${cat.categorySlug}`}
// //                           className="category-dropdown-viewall"
// //                           onClick={() => setActiveDropdown(null)}
// //                         >
// //                           Explore all in {cat.title} →
// //                         </NavLink>
// //                       </div>
// //                     </div>
// //                   )}
// //                 </div>
// //               ))
// //             )}
// //           </div>

// //           <div
// //             className="native-all-categories-wrapper"
// //             onMouseEnter={() => handleDropdownEnter("all")}
// //             onMouseLeave={handleDropdownLeave}
// //           >
// //             <button
// //               type="button"
// //               className={`native-all-categories-btn ${
// //                 activeDropdown === "all" ? "active" : ""
// //               }`}
// //               onClick={() =>
// //                 setActiveDropdown(activeDropdown === "all" ? null : "all")
// //               }
// //             >
// //               <span>All Categories</span>
// //               <FiChevronDown className="native-caret-icon" />
// //             </button>

// //             {activeDropdown === "all" && (
// //               <div
// //                 className="native-mega-menu"
// //                 onMouseEnter={() => handleDropdownEnter("all")}
// //                 onMouseLeave={handleDropdownLeave}
// //               >
// //                 <div className="mega-menu-inner">
// //                   <div className="mega-menu-categories-col">
// //                     {/* <NavLink
// //                       to=""
// //                       className="mega-cat-item is-all"
// //                       onClick={() => setActiveDropdown(null)}
// //                     >
// //                       <span>All Products</span>
// //                       <FiChevronRight className="mega-arrow" />
// //                     </NavLink> */}

// //                     {loadingCategories ? (
// //                       <div className="px-3 py-3 text-muted small">
// //                         Loading categories...
// //                       </div>
// //                     ) : allCategoryList.length === 0 ? (
// //                       <div className="px-3 py-3 text-muted small">
// //                         No categories available
// //                       </div>
// //                     ) : (
// //                       allCategoryList.map((cat, idx) => (
// //                         <div
// //                           key={cat.categorySlug}
// //                           className={`mega-cat-item ${
// //                             megaActiveCategory === idx ? "active" : ""
// //                           }`}
// //                           onMouseEnter={() => {
// //                             setMegaActiveCategory(idx);
// //                             fetchSubCategoriesForCategory(
// //                               cat.title,
// //                               cat.backendName,
// //                             );
// //                           }}
// //                         >
// //                           <NavLink
// //                             to={`/category/${cat.categorySlug}`}
// //                             className="mega-cat-link"
// //                             onClick={() => setActiveDropdown(null)}
// //                           >
// //                             <span>{cat.title}</span>
// //                             <FiChevronRight className="mega-arrow" />
// //                           </NavLink>
// //                         </div>
// //                       ))
// //                     )}
// //                   </div>

// //                   <div className="mega-menu-subcategories-col">
// //                     {allCategoryList[megaActiveCategory] && (
// //                       <div className="mega-subcat-content">
// //                         <div className="mega-subcat-header">
// //                           <h4 className="mega-subcat-title">
// //                             {allCategoryList[megaActiveCategory].title}
// //                           </h4>
// //                           <NavLink
// //                             to={`/category/${allCategoryList[megaActiveCategory].categorySlug}`}
// //                             className="mega-view-all-link"
// //                             onClick={() => setActiveDropdown(null)}
// //                           >
// //                             View All{" "}
// //                             {allCategoryList[megaActiveCategory].title} →
// //                           </NavLink>
// //                         </div>

// //                         {allCategoryList[megaActiveCategory].loading ? (
// //                           <div className="text-muted small py-2">
// //                             Loading subcategories...
// //                           </div>
// //                         ) : allCategoryList[megaActiveCategory].subcategories
// //                             .length > 0 ? (
// //                           <div className="mega-subcat-grid">
// //                             {allCategoryList[
// //                               megaActiveCategory
// //                             ].subcategories.map((sub, sIdx) => (
// //                               <NavLink
// //                                 key={sIdx}
// //                                 to={`/category/${
// //                                   allCategoryList[megaActiveCategory]
// //                                     .categorySlug
// //                                 }/${sub.slug}`}
// //                                 className="mega-subcat-item"
// //                                 onClick={() => setActiveDropdown(null)}
// //                               >
// //                                 <span className="mega-bullet">•</span>
// //                                 <span>{sub.name}</span>
// //                               </NavLink>
// //                             ))}
// //                           </div>
// //                         ) : (
// //                           <div className="text-muted small py-2">
// //                             No sub-categories available
// //                           </div>
// //                         )}
// //                       </div>
// //                     )}
// //                   </div>
// //                 </div>
// //               </div>
// //             )}
// //           </div>
// //         </Container>
// //       </nav>

// //       {/* MOBILE OFFCANVAS — unchanged */}
// //       <Offcanvas
// //         show={showMobileMenu}
// //         onHide={() => setShowMobileMenu(false)}
// //         placement="start"
// //         className="native-mobile-drawer"
// //       >
// //         <Offcanvas.Header closeButton className="native-drawer-header">
// //           <Offcanvas.Title>
// //             <img
// //               src="/images/native.png"
// //               alt="Native 91"
// //               className="native-drawer-logo"
// //             />
// //           </Offcanvas.Title>
// //         </Offcanvas.Header>

// //         <Offcanvas.Body className="native-drawer-body">
// //           <div className="native-drawer-user-card">
// //             {isLoggedIn ? (
// //               <div className="drawer-user-info">
// //                 <div className="native-user-avatar">{userInitial || "U"}</div>
// //                 <div>
// //                   <div className="drawer-user-name">{userName || "User"}</div>
// //                   {userEmail && (
// //                     <small className="drawer-user-email">{userEmail}</small>
// //                   )}
// //                 </div>
// //               </div>
// //             ) : (
// //               <NavLink
// //                 to="/login"
// //                 className="drawer-login-btn"
// //                 onClick={() => setShowMobileMenu(false)}
// //               >
// //                 <HiOutlineUser />
// //                 <span>Login / Register</span>
// //               </NavLink>
// //             )}
// //           </div>

// //           <div className="native-drawer-categories">
// //             <div className="drawer-section-title">Shop by Category</div>

// //             {loadingCategories ? (
// //               <div className="px-3 py-3 text-muted small">
// //                 Loading categories...
// //               </div>
// //             ) : allCategoryList.length === 0 ? (
// //               <div className="px-3 py-3 text-muted small">
// //                 No categories available
// //               </div>
// //             ) : (
// //               <>
// //                 {visibleMobileCategories.map((cat, idx) =>
// //                   renderMobileCategory(cat, idx),
// //                 )}

// //                 {remainingMobileCategories.length > 0 && (
// //                   <div className="drawer-all-categories-wrapper">
// //                     <button
// //                       type="button"
// //                       className="drawer-all-categories-btn"
// //                       onClick={() => {
// //                         setShowAllMobileCategories((prev) => !prev);
// //                         setMobileExpandedCat(null);
// //                       }}
// //                       aria-expanded={showAllMobileCategories}
// //                     >
// //                       <span>All Categories</span>
// //                       <FiChevronDown
// //                         className={`drawer-chevron ${
// //                           showAllMobileCategories ? "rotated" : ""
// //                         }`}
// //                       />
// //                     </button>

// //                     {showAllMobileCategories && (
// //                       <div className="drawer-all-categories-list">
// //                         {remainingMobileCategories.map((cat, idx) =>
// //                           renderMobileCategory(cat, idx + 6),
// //                         )}
// //                       </div>
// //                     )}
// //                   </div>
// //                 )}
// //               </>
// //             )}
// //           </div>

// //           <div className="native-drawer-footer-links">
// //             {isLoggedIn && (
// //               <button
// //                 type="button"
// //                 className="drawer-logout-btn"
// //                 onClick={() => {
// //                   setShowMobileMenu(false);
// //                   handleLogout();
// //                 }}
// //                 disabled={loggingOut}
// //               >
// //                 <FiLogOut />
// //                 <span>{loggingOut ? "Logging out..." : "Logout"}</span>
// //               </button>
// //             )}
// //           </div>
// //         </Offcanvas.Body>
// //       </Offcanvas>
// //     </header>
// //   );
// // };

// // export default Header;




// import React, { useState, useEffect, useRef, useCallback, useDeferredValue } from "react";
// import { Container, Offcanvas, Dropdown, Spinner } from "react-bootstrap";
// import {
//   HiOutlineUser,
//   HiOutlineHeart,
//   HiOutlineSearch,
//   HiOutlineMenuAlt2,
// } from "react-icons/hi";
// import {
//   FiShoppingCart,
//   FiChevronDown,
//   FiX,
//   FiLogOut,
//   FiChevronRight,
//   FiArrowRight,
// } from "react-icons/fi";
// import { NavLink, useNavigate, useLocation } from "react-router-dom";
// import axios from "axios";
// import { useCart } from "../../context/CartContext";
// import { useWishlist } from "../../context/WishlistContext";
// import { createSlug } from "../../utils/slugUtils";
// import "./header.css";

// // ======================================================
// // API URLS & CONSTANTS
// // ======================================================

// const API_URL = process.env.REACT_APP_API_URL || "https://api.native91.com/api";
// const VENDOR_API_URL = "https://api-vendor.native91.com/api";
// const ADMIN_API_URL = "https://api-admin.native91.com/api/category";

// const SEARCH_TIMEOUT_MS = 5000;
// const MIN_SEARCH_CHARS = 2;

// const HEADER_CATEGORIES = [
//   "Beauty & Wellness",
//   "Organic Food & Healthy Snacks",
//   "Jewellery & Accessories",
//   "Handmade Home Decor",
//   "Ethnic Fashion",
//   "Kids Fashion & Toys",
// ];

// const MOBILE_CATEGORY_ORDER = [
//   "Beauty & Wellness",
//   "Beauty & Personal Care",
//   "Organic Food & Healthy Snacks",
//   "Jewellery & Accessories",
//   "Gifts & Hampers",
//   "Handmade Home Decor",
//   "Home Decor & Handmade Living",
//   "Ethnic Fashion",
//   "Ethnic Wear & Fashion",
//   "Sustainable Lifestyle",
//   "Sustainable Living",
//   "Kids Fashion & Toys",
//   "Pet Care",
//   "Pet Care & Accessories",
//   "Desk Essentials",
//   "Stationery & Desk Essentials",
// ];

// const getAuthHeaders = () => {
//   const token = localStorage.getItem("token");
//   return token ? { Authorization: `Bearer ${token}` } : {};
// };

// // ======================================================
// // JWT DECODER
// // ======================================================

// const decodeJWT = (token) => {
//   try {
//     if (!token || typeof token !== "string") return null;
//     const parts = token.split(".");
//     if (parts.length !== 3) return null;
//     const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
//     const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
//     return JSON.parse(atob(padded));
//   } catch (error) {
//     console.warn("JWT decode failed:", error);
//     return null;
//   }
// };

// const extractInitial = (userObj, token = null) => {
//   const candidates = [
//     userObj?.name,
//     userObj?.fullName,
//     userObj?.firstName,
//     userObj?.email,
//     userObj?.userEmail,
//     userObj?.emailId,
//     userObj?.mail,
//     userObj?.username,
//     userObj?.userName,
//     userObj?.phone,
//     userObj?.mobile,
//   ];

//   for (const value of candidates) {
//     if (typeof value === "string" && value.trim()) {
//       return value.trim().charAt(0).toUpperCase();
//     }
//   }

//   const decoded = decodeJWT(token);
//   const jwtCandidates = [
//     decoded?.email,
//     decoded?.userEmail,
//     decoded?.username,
//     decoded?.name,
//     decoded?.given_name,
//     decoded?.sub,
//   ];

//   for (const value of jwtCandidates) {
//     if (typeof value === "string" && value.trim()) {
//       const firstChar = value.trim().charAt(0);
//       if (/[a-zA-Z0-9]/.test(firstChar)) return firstChar.toUpperCase();
//     }
//   }

//   return "U";
// };

// // ======================================================
// // SUBCATEGORY PARSERS
// // ======================================================

// const parseSubCategories = (input, depth = 0) => {
//   if (!input || depth > 10) return [];

//   if (Array.isArray(input)) {
//     const out = [];
//     input.forEach((item) => {
//       parseSubCategories(item, depth + 1).forEach((p) => {
//         if (p && !out.includes(p)) out.push(p);
//       });
//     });
//     return out;
//   }

//   if (typeof input === "object" && input !== null) {
//     if (input.status === "inactive") return [];
//     if (typeof input.name === "string") {
//       return parseSubCategories(input.name, depth + 1);
//     }
//     return [];
//   }

//   if (typeof input === "string") {
//     const s = input.trim();
//     if (!s) return [];

//     if (
//       (s.startsWith("[") && s.endsWith("]")) ||
//       (s.startsWith("{") && s.endsWith("}")) ||
//       (s.startsWith('"') && s.endsWith('"'))
//     ) {
//       try {
//         const parsed = JSON.parse(s);
//         const result = parseSubCategories(parsed, depth + 1);
//         if (result.length > 0) return result;
//       } catch {}
//     }

//     let cleaned = s;
//     let prev = null;
//     while (cleaned !== prev) {
//       prev = cleaned;
//       cleaned = cleaned
//         .replace(/^[\[\]\\"]+/, "")
//         .replace(/[\[\]\\"]+$/, "")
//         .trim();
//     }

//     if (!cleaned || cleaned.length > 200) return [];

//     if (cleaned.includes(",") && !cleaned.includes(" & ")) {
//       const parts = cleaned
//         .split(",")
//         .map((p) => p.replace(/^[\[\]\\"]+|[\[\]\\"]+$/g, "").trim())
//         .filter((p) => p.length > 0 && p.length < 100);
//       if (parts.length > 1) return parts;
//     }

//     return [cleaned];
//   }

//   return [];
// };

// const pickSubsFromResponse = (data) => {
//   if (!data) return [];
//   return (
//     data.subCategories ||
//     data.subcategories ||
//     data.sub_categories ||
//     data.subCategoryList ||
//     []
//   );
// };

// // ======================================================
// // HELPERS
// // ======================================================

// const formatProductImage = (image) => {
//   if (!image) return null;
//   let img = image;
//   if (Array.isArray(image)) {
//     if (image.length === 0) return null;
//     img = image[0];
//   }
//   if (typeof img !== "string" || !img.trim()) return null;
//   if (img.startsWith("http")) return img;
//   if (img.startsWith("/uploads"))
//     return `https://api-vendor.native91.com${img}`;
//   if (img.startsWith("/images")) return img;
//   return `https://api-vendor.native91.com${img}`;
// };

// const highlightMatch = (text, query) => {
//   if (!text || !query) return text;
//   const safeQ = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
//   const parts = String(text).split(new RegExp(`(${safeQ})`, "i"));
//   return parts.map((part, i) =>
//     part.toLowerCase() === query.toLowerCase() ? (
//       <mark key={i} className="flip-highlight">
//         {part}
//       </mark>
//     ) : (
//       <span key={i}>{part}</span>
//     ),
//   );
// };

// // ======================================================
// // HEADER COMPONENT
// // ======================================================

// const Header = () => {
//   const navigate = useNavigate();
//   const location = useLocation();

//   const [isScrolled, setIsScrolled] = useState(false);
//   const [showMobileMenu, setShowMobileMenu] = useState(false);

//   const [activeDropdown, setActiveDropdown] = useState(null);
//   const [megaActiveCategory, setMegaActiveCategory] = useState(0);
//   const [mobileExpandedCat, setMobileExpandedCat] = useState(null);
//   const [showAllMobileCategories, setShowAllMobileCategories] = useState(false);

//   // -------- SEARCH STATE (Flipkart-style) --------
//   const [searchQuery, setSearchQuery] = useState("");

//   // DEFERRED VALUE: Prevents API spam on every keystroke
//   const deferredSearchQuery = useDeferredValue(searchQuery);

//   const [suggestOpen, setSuggestOpen] = useState(false);
//   const [suggestLoading, setSuggestLoading] = useState(false);
//   const [suggestData, setSuggestData] = useState({
//     products: [],
//     categories: [],
//     brands: [],
//   });
//   const [highlightedIndex, setHighlightedIndex] = useState(-1);

//   const [backendCategories, setBackendCategories] = useState([]);
//   const [backendSubcategories, setBackendSubcategories] = useState({});
//   const [loadingSubcats, setLoadingSubcats] = useState({});
//   const [loadingCategories, setLoadingCategories] = useState(true);

//   const [isLoggedIn, setIsLoggedIn] = useState(false);
//   const [userInitial, setUserInitial] = useState("");
//   const [userName, setUserName] = useState("");
//   const [userEmail, setUserEmail] = useState("");
//   const [loggingOut, setLoggingOut] = useState(false);

//   // 🆕 AI ASSISTANT STATE
//   const [aiOpen, setAiOpen] = useState(false);
//   const [aiInput, setAiInput] = useState("");
//   const [aiMessages, setAiMessages] = useState([]); // [{role:'user'|'assistant', text}]
//   const [aiLoading, setAiLoading] = useState(false);
//   const aiScrollRef = useRef(null);

//   const searchRef = useRef(null);
//   const inputRef = useRef(null);
//   const dropdownTimeoutRef = useRef(null);

//   const { cartCount = 0, fetchCart } = useCart() || {};
//   const { wishlistCount = 0, fetchWishlist } = useWishlist() || {};

//   // ======================================================
//   // AUTH
//   // ======================================================
//   useEffect(() => {
//     const loadUser = () => {
//       try {
//         const token = localStorage.getItem("token");
//         const userData =
//           localStorage.getItem("user") || localStorage.getItem("userData");

//         if (!token) {
//           setIsLoggedIn(false);
//           setUserInitial("");
//           setUserName("");
//           setUserEmail("");
//           return;
//         }

//         let parsed = null;
//         if (userData) {
//           try {
//             parsed = JSON.parse(userData);
//           } catch (error) {
//             console.warn("User data parse failed:", error);
//           }
//         }

//         setIsLoggedIn(true);
//         setUserInitial(extractInitial(parsed, token));
//         setUserName(
//           parsed?.name || parsed?.fullName || parsed?.firstName || "User",
//         );
//         setUserEmail(
//           parsed?.email || parsed?.userEmail || parsed?.emailId || "",
//         );
//       } catch (error) {
//         console.error("Header authentication error:", error);
//         setIsLoggedIn(false);
//         setUserInitial("");
//         setUserName("");
//         setUserEmail("");
//       }
//     };

//     loadUser();
//     const t1 = setTimeout(loadUser, 100);
//     const t2 = setTimeout(loadUser, 500);
//     const t3 = setTimeout(loadUser, 1500);

//     window.addEventListener("storage", loadUser);
//     window.addEventListener("userUpdated", loadUser);
//     window.addEventListener("focus", loadUser);
//     window.addEventListener("pageshow", loadUser);

//     return () => {
//       clearTimeout(t1);
//       clearTimeout(t2);
//       clearTimeout(t3);
//       window.removeEventListener("storage", loadUser);
//       window.removeEventListener("userUpdated", loadUser);
//       window.removeEventListener("focus", loadUser);
//       window.removeEventListener("pageshow", loadUser);
//     };
//   }, [location.pathname]);

//   // ======================================================
//   // CART & WISHLIST
//   // ======================================================
//   useEffect(() => {
//     if (fetchCart) fetchCart();
//     if (fetchWishlist) fetchWishlist();

//     const handleCartUpdate = () => {
//       if (fetchCart) fetchCart();
//     };
//     const handleWishlistUpdate = () => {
//       if (fetchWishlist) fetchWishlist();
//     };

//     window.addEventListener("cartUpdated", handleCartUpdate);
//     window.addEventListener("wishlistUpdated", handleWishlistUpdate);

//     return () => {
//       window.removeEventListener("cartUpdated", handleCartUpdate);
//       window.removeEventListener("wishlistUpdated", handleWishlistUpdate);
//     };
//   }, [fetchCart, fetchWishlist]);

//   // ======================================================
//   // AI: AUTO-SCROLL CHAT
//   // ======================================================
//   useEffect(() => {
//     if (aiScrollRef.current) {
//       aiScrollRef.current.scrollTop = aiScrollRef.current.scrollHeight;
//     }
//   }, [aiMessages, aiLoading, aiOpen]);

//   // ======================================================
//   // AI: SEND MESSAGE TO GEMINI (via backend)
//   // ======================================================
//   const sendAiMessage = async (e) => {
//     e?.preventDefault?.();
//     const text = aiInput.trim();
//     if (!text || aiLoading) return;

//     setAiMessages((prev) => [...prev, { role: "user", text }]);
//     setAiInput("");
//     setAiLoading(true);

//     try {
//       const res = await axios.post(`${API_URL}/assistant`, { message: text });
//       const reply =
//         res.data?.reply ||
//         "Sorry, I couldn't get an answer right now. Please try again.";
//       setAiMessages((prev) => [...prev, { role: "assistant", text: reply }]);
//     } catch (err) {
//       console.error("AI error:", err);
//       setAiMessages((prev) => [
//         ...prev,
//         {
//           role: "assistant",
//           text: "⚠️ AI is unavailable right now. Please try again shortly.",
//         },
//       ]);
//     } finally {
//       setAiLoading(false);
//     }
//   };

//   // ======================================================
//   // LOGOUT
//   // ======================================================
//   const handleLogout = async () => {
//     if (loggingOut) return;
//     if (!window.confirm("Are you sure you want to logout?")) return;

//     setLoggingOut(true);

//     try {
//       const token = localStorage.getItem("token");
//       if (token) {
//         try {
//           await axios.post(
//             `${API_URL}/auth/logout`,
//             {},
//             { headers: { Authorization: `Bearer ${token}` } },
//           );
//         } catch (apiError) {
//           console.warn("Backend logout failed (continuing):", apiError);
//         }
//       }
//     } catch (error) {
//       console.warn("Logout error:", error);
//     } finally {
//       localStorage.removeItem("token");
//       localStorage.removeItem("user");
//       localStorage.removeItem("userData");
//       localStorage.removeItem("appliedCoupon");
//       localStorage.removeItem("discountedPrice");
//       localStorage.removeItem("appliedProductId");

//       setIsLoggedIn(false);
//       setUserInitial("");
//       setUserName("");
//       setUserEmail("");

//       window.dispatchEvent(new Event("userUpdated"));
//       window.dispatchEvent(new Event("cartUpdated"));
//       window.dispatchEvent(new Event("wishlistUpdated"));

//       setLoggingOut(false);
//       navigate("/", { replace: true });
//     }
//   };

//   // ======================================================
//   // CATEGORIES
//   // ======================================================
//   useEffect(() => {
//     const fetchCategories = async () => {
//       try {
//         const response = await axios.get(`${ADMIN_API_URL}/categories`, {
//           headers: getAuthHeaders(),
//           timeout: SEARCH_TIMEOUT_MS,
//         });

//         let cats = [];
//         if (
//           response.data?.success &&
//           Array.isArray(response.data?.categories)
//         ) {
//           cats = response.data.categories;
//         } else if (Array.isArray(response.data)) {
//           cats = response.data;
//         }

//         const activeCats = cats.filter((cat) => {
//           const name = String(cat.name || "")
//             .trim()
//             .toLowerCase();
//           return cat.status === "active" && name && name !== "all";
//         });

//         setBackendCategories(activeCats);

//         const initialSubs = {};
//         activeCats.forEach((cat) => {
//           if (
//             Array.isArray(cat.subcategories) &&
//             cat.subcategories.length > 0
//           ) {
//             initialSubs[cat.name] = cat.subcategories
//               .filter((sc) => !sc.status || sc.status === "active")
//               .map((sc) => {
//                 const name = typeof sc === "string" ? sc : sc.name;
//                 return { name, slug: createSlug(name) };
//               })
//               .filter((sc) => sc.name);
//           }
//         });

//         setBackendSubcategories((prev) => ({ ...initialSubs, ...prev }));
//       } catch (error) {
//         console.warn("Backend categories unavailable:", error?.message);
//       } finally {
//         setLoadingCategories(false);
//       }
//     };

//     fetchCategories();
//   }, []);

//   const fetchSubCategoriesForCategory = async (catTitle, backendCatName) => {
//     const key = backendCatName || catTitle;
//     if (!key) return;

//     if (backendSubcategories[key] && backendSubcategories[key].length > 0) {
//       return;
//     }
//     if (loadingSubcats[key]) return;

//     setLoadingSubcats((prev) => ({ ...prev, [key]: true }));

//     try {
//       const response = await axios.get(
//         `${VENDOR_API_URL}/categories/${encodeURIComponent(key)}/subcategories`,
//         { headers: getAuthHeaders(), timeout: SEARCH_TIMEOUT_MS },
//       );

//       const raw = pickSubsFromResponse(response.data);
//       const parsed = parseSubCategories(raw).map((name) => ({
//         name,
//         slug: createSlug(name),
//       }));

//       setBackendSubcategories((prev) => ({ ...prev, [key]: parsed }));
//     } catch (error) {
//       console.warn(`Subcategory fetch failed for ${key}:`, error?.message);
//       setBackendSubcategories((prev) => ({ ...prev, [key]: prev[key] || [] }));
//     } finally {
//       setLoadingSubcats((prev) => ({ ...prev, [key]: false }));
//     }
//   };

//   // ======================================================
//   // STICKY
//   // ======================================================
//   useEffect(() => {
//     const handleScroll = () => setIsScrolled(window.scrollY > 40);
//     handleScroll();
//     window.addEventListener("scroll", handleScroll, { passive: true });
//     return () => window.removeEventListener("scroll", handleScroll);
//   }, []);

//   // ======================================================
//   // CLICK OUTSIDE SEARCH
//   // ======================================================
//   useEffect(() => {
//     const handleClickOutside = (event) => {
//       if (searchRef.current && !searchRef.current.contains(event.target)) {
//         setSuggestOpen(false);
//       }
//     };
//     document.addEventListener("mousedown", handleClickOutside);
//     return () => document.removeEventListener("mousedown", handleClickOutside);
//   }, []);

//   // ======================================================
//   // CLEANUP
//   // ======================================================
//   useEffect(() => {
//     return () => {
//       if (dropdownTimeoutRef.current) clearTimeout(dropdownTimeoutRef.current);
//     };
//   }, []);

//   // ======================================================
//   // LIVE SUGGESTIONS (Flipkart-style, deferred)
//   // ======================================================
//   const fetchSuggestions = useCallback(async (q) => {
//     const trimmed = q.trim();
//     if (trimmed.length < MIN_SEARCH_CHARS) {
//       setSuggestData({ products: [], categories: [], brands: [] });
//       setSuggestOpen(false);
//       return;
//     }

//     setSuggestLoading(true);
//     try {
//       const res = await axios.get(`${API_URL}/search/suggest`, {
//         params: { q: trimmed },
//         timeout: SEARCH_TIMEOUT_MS,
//         headers: getAuthHeaders(),
//       });

//       const data = res.data || {};
//       const products = data.products || [];
//       const categories = data.categories || [];
//       const brands = data.brands || [];

//       setSuggestData({ products, categories, brands });
//       setSuggestOpen(
//         products.length > 0 || categories.length > 0 || brands.length > 0,
//       );
//       setHighlightedIndex(-1);
//     } catch (err) {
//       // graceful fallback: try the old endpoint shape
//       try {
//         const res2 = await axios.get(`${API_URL}/search-suggestions`, {
//           params: { q: trimmed },
//           timeout: SEARCH_TIMEOUT_MS,
//           headers: getAuthHeaders(),
//         });
//         const products = (res2.data?.products || []).map((p) => ({
//           _id: p._id,
//           name: p.name,
//           price: p.price,
//           image: Array.isArray(p.image) ? p.image[0] : p.image,
//           company: p.company,
//           category: p.category,
//         }));
//         setSuggestData({ products, categories: [], brands: [] });
//         setSuggestOpen(products.length > 0);
//         setHighlightedIndex(-1);
//       } catch (err2) {
//         setSuggestData({ products: [], categories: [], brands: [] });
//         setSuggestOpen(false);
//       }
//     } finally {
//       setSuggestLoading(false);
//     }
//   }, []);

//   // TRIGGER FETCH ON DEFERRED VALUE CHANGE
//   useEffect(() => {
//     if (deferredSearchQuery.trim().length >= MIN_SEARCH_CHARS) {
//       fetchSuggestions(deferredSearchQuery);
//     }
//   }, [deferredSearchQuery, fetchSuggestions]);

//   const handleSearchChange = (e) => {
//     const value = e.target.value;
//     setSearchQuery(value);

//     // If input is cleared or too short, close the dropdown immediately
//     if (value.trim().length < MIN_SEARCH_CHARS) {
//       setSuggestData({ products: [], categories: [], brands: [] });
//       setSuggestOpen(false);
//       setHighlightedIndex(-1);
//     }
//   };

//   // ======================================================
//   // FLATTEN SUGGESTIONS (for keyboard nav)
//   // ======================================================
//   const flatSuggestions = (() => {
//     const arr = [];
//     suggestData.products.forEach((p, i) =>
//       arr.push({ kind: "product", data: p, key: `p-${i}` }),
//     );
//     suggestData.brands.forEach((b, i) =>
//       arr.push({ kind: "brand", data: b, key: `b-${i}` }),
//     );
//     suggestData.categories.forEach((c, i) =>
//       arr.push({ kind: "category", data: c, key: `c-${i}` }),
//     );
//     return arr;
//   })();

//   // ======================================================
//   // OPEN SUGGESTION
//   // ======================================================
//   const openSuggestion = (item) => {
//     if (!item) return;
//     if (item.kind === "product") {
//       navigate(`/product/${createSlug(item.data.name)}`);
//     } else if (item.kind === "brand") {
//       navigate(`/products/company/${createSlug(item.data.name)}`);
//     } else if (item.kind === "category") {
//       navigate(`/category/${createSlug(item.data.name)}`);
//     }
//     setSuggestOpen(false);
//     setSearchQuery("");
//     setSuggestData({ products: [], categories: [], brands: [] });
//     setHighlightedIndex(-1);
//   };

//   // ======================================================
//   // SUBMIT (Enter / search button)
//   // ======================================================
//   const goToFullSearch = (query) => {
//     const q = (query || "").trim();
//     if (!q) return;
//     setSuggestOpen(false);
//     navigate(`/category/All?q=${encodeURIComponent(q)}`);
//   };

//   const handleSubmit = (e) => {
//     e?.preventDefault?.();

//     if (highlightedIndex >= 0 && flatSuggestions[highlightedIndex]) {
//       openSuggestion(flatSuggestions[highlightedIndex]);
//       return;
//     }

//     goToFullSearch(searchQuery);
//   };

//   // ======================================================
//   // KEYBOARD
//   // ======================================================
//   const handleInputKeyDown = (e) => {
//     if (!suggestOpen) {
//       if (e.key === "ArrowDown" && flatSuggestions.length > 0) {
//         setSuggestOpen(true);
//         setHighlightedIndex(0);
//         e.preventDefault();
//       }
//       return;
//     }

//     const max = flatSuggestions.length - 1;

//     if (e.key === "ArrowDown") {
//       e.preventDefault();
//       setHighlightedIndex((prev) => (prev >= max ? 0 : prev + 1));
//     } else if (e.key === "ArrowUp") {
//       e.preventDefault();
//       setHighlightedIndex((prev) => (prev <= 0 ? max : prev - 1));
//     } else if (e.key === "Enter") {
//       e.preventDefault();
//       if (highlightedIndex >= 0 && flatSuggestions[highlightedIndex]) {
//         openSuggestion(flatSuggestions[highlightedIndex]);
//       } else {
//         goToFullSearch(searchQuery);
//       }
//     } else if (e.key === "Escape") {
//       setSuggestOpen(false);
//       setHighlightedIndex(-1);
//     }
//   };

//   // ======================================================
//   // DROPDOWN HOVER (category nav — unchanged)
//   // ======================================================
//   const handleDropdownEnter = (id) => {
//     if (dropdownTimeoutRef.current) clearTimeout(dropdownTimeoutRef.current);
//     setActiveDropdown(id);

//     if (typeof id === "number" && headerCategoryList[id]) {
//       const cat = headerCategoryList[id];
//       fetchSubCategoriesForCategory(cat.title, cat.backendName);
//     } else if (id === "all" && allCategoryList[megaActiveCategory]) {
//       const cat = allCategoryList[megaActiveCategory];
//       fetchSubCategoriesForCategory(cat.title, cat.backendName);
//     }
//   };

//   const handleDropdownLeave = () => {
//     dropdownTimeoutRef.current = setTimeout(() => {
//       setActiveDropdown(null);
//     }, 200);
//   };

//   // ======================================================
//   // NAV LISTS
//   // ======================================================
//   const allCategoryList = backendCategories.map((cat) => {
//     const key = cat.name;
//     const subs = backendSubcategories[key] || [];
//     return {
//       title: cat.name,
//       backendName: key,
//       categorySlug: createSlug(cat.name),
//       subcategories: subs,
//       loading: !!loadingSubcats[key],
//     };
//   });

//   const headerCategoryList = HEADER_CATEGORIES.map((headerName) => {
//     const found = allCategoryList.find(
//       (cat) =>
//         cat.title.toLowerCase().trim() === headerName.toLowerCase().trim(),
//     );
//     return found || null;
//   }).filter(Boolean);

//   const visibleMobileCategories = headerCategoryList.slice(0, 6);
//   const visibleMobileTitles = new Set(
//     visibleMobileCategories.map((cat) => cat.title.toLowerCase().trim()),
//   );

//   const usedCategoryTitles = new Set(visibleMobileTitles);
//   const orderedRemainingMobileCategories = MOBILE_CATEGORY_ORDER.map(
//     (orderName) => {
//       const found = allCategoryList.find(
//         (cat) =>
//           cat.title.toLowerCase().trim() === orderName.toLowerCase().trim() &&
//           !usedCategoryTitles.has(cat.title.toLowerCase().trim()),
//       );

//       if (found) {
//         usedCategoryTitles.add(found.title.toLowerCase().trim());
//         return found;
//       }

//       return null;
//     },
//   ).filter(Boolean);

//   const unmappedMobileCats = allCategoryList.filter(
//     (cat) => !usedCategoryTitles.has(cat.title.toLowerCase().trim()),
//   );

//   const remainingMobileCategories = [
//     ...orderedRemainingMobileCategories,
//     ...unmappedMobileCats,
//   ];

//   const renderMobileCategory = (cat, idx) => {
//     const isExpanded = mobileExpandedCat === idx;

//     return (
//       <div key={cat.categorySlug} className="drawer-cat-accordion-group">
//         <div className="drawer-cat-accordion-header">
//           <NavLink
//             to={`/category/${cat.categorySlug}`}
//             className="drawer-cat-title-link"
//             onClick={() => setShowMobileMenu(false)}
//           >
//             {cat.title}
//           </NavLink>

//           <button
//             type="button"
//             className="drawer-cat-toggle-btn"
//             aria-label={`Toggle ${cat.title} subcategories`}
//             aria-expanded={isExpanded}
//             onClick={() => {
//               setMobileExpandedCat(isExpanded ? null : idx);
//               if (!isExpanded) {
//                 fetchSubCategoriesForCategory(cat.title, cat.backendName);
//               }
//             }}
//           >
//             <FiChevronDown
//               className={`drawer-chevron ${isExpanded ? "rotated" : ""}`}
//             />
//           </button>
//         </div>

//         {isExpanded && (
//           <div className="drawer-subcat-list">
//             {cat.loading ? (
//               <div className="px-3 py-2 text-muted small">
//                 Loading subcategories...
//               </div>
//             ) : cat.subcategories.length > 0 ? (
//               cat.subcategories.map((sub, sIdx) => (
//                 <NavLink
//                   key={sub.slug || sIdx}
//                   to={`/category/${cat.categorySlug}/${sub.slug}`}
//                   className="drawer-subcat-link"
//                   onClick={() => setShowMobileMenu(false)}
//                 >
//                   {sub.name}
//                 </NavLink>
//               ))
//             ) : (
//               <div className="px-3 py-2 text-muted small">
//                 No sub-categories available
//               </div>
//             )}

//             <NavLink
//               to={`/category/${cat.categorySlug}`}
//               className="drawer-subcat-viewall"
//               onClick={() => setShowMobileMenu(false)}
//             >
//               View All {cat.title} →
//             </NavLink>
//           </div>
//         )}
//       </div>
//     );
//   };

//   const isHomePage = location.pathname === "/";

//   // ======================================================
//   // RENDER
//   // ======================================================
//   return (
//     <header
//       className={`native-header-root ${
//         isHomePage ? "is-home-overlay" : ""
//       } ${isScrolled ? "is-scrolled" : ""}`}
//     >
//       <div className="native-main-header">
//         <Container className="native-main-header-container">
//           <button
//             type="button"
//             className="native-mobile-toggle-btn d-lg-none"
//             onClick={() => setShowMobileMenu(true)}
//             aria-label="Toggle navigation"
//           >
//             <HiOutlineMenuAlt2 />
//           </button>

//           <NavLink to="/" className="native-brand-logo-link">
//             <img
//               src="/images/native.png"
//               alt="native 91 - Reserved for the Remarkable"
//               className="native-brand-logo-img"
//             />
//           </NavLink>

//           {/* ============================================
//               FLIPKART-STYLE SEARCH
//              ============================================ */}
//           <div className="native-search-container" ref={searchRef}>
//             <form onSubmit={handleSubmit} className="native-search-pill">
//               <button
//                 type="submit"
//                 className="native-search-submit-btn"
//                 title="Search"
//                 disabled={suggestLoading}
//               >
//                 {suggestLoading ? (
//                   <Spinner
//                     animation="border"
//                     size="sm"
//                     className="native-search-spinner"
//                   />
//                 ) : (
//                   <HiOutlineSearch className="native-search-glass-icon" />
//                 )}
//               </button>

//               <input
//                 ref={inputRef}
//                 type="text"
//                 className="native-search-input"
//                 placeholder="Search for products, brands and more..."
//                 value={searchQuery}
//                 onChange={handleSearchChange}
//                 onFocus={() => {
//                   if (
//                     suggestData.products.length ||
//                     suggestData.categories.length ||
//                     suggestData.brands.length
//                   ) {
//                     setSuggestOpen(true);
//                   }
//                 }}
//                 onKeyDown={handleInputKeyDown}
//                 autoComplete="off"
//                 aria-autocomplete="list"
//                 aria-expanded={suggestOpen}
//               />

//               {searchQuery && (
//                 <button
//                   type="button"
//                   className="native-search-clear-btn"
//                   onClick={() => {
//                     setSearchQuery("");
//                     setSuggestData({ products: [], categories: [], brands: [] });
//                     setSuggestOpen(false);
//                     setHighlightedIndex(-1);
//                     inputRef.current?.focus();
//                   }}
//                   title="Clear"
//                 >
//                   <FiX />
//                 </button>
//               )}
//             </form>

//             {/* ---- FLIPKART SUGGESTION DROPDOWN ---- */}
//             {suggestOpen && (
//               <div className="flip-suggest-panel" role="listbox">
//                 {/* Products */}
//                 {suggestData.products.length > 0 && (
//                   <div className="flip-suggest-section">
//                     <div className="flip-suggest-header">
//                       <span>Products</span>
//                       <small>{suggestData.products.length}</small>
//                     </div>
//                     {suggestData.products.map((product, i) => {
//                       const flatIdx = flatSuggestions.findIndex(
//                         (f) => f.kind === "product" && f.data._id === product._id,
//                       );
//                       const imgUrl =
//                         typeof product.image === "string"
//                           ? product.image
//                           : formatProductImage(product.image);
//                       return (
//                         <button
//                           type="button"
//                           key={product._id || i}
//                           className={`flip-suggest-row ${
//                             highlightedIndex === flatIdx ? "is-active" : ""
//                           }`}
//                           onMouseEnter={() => setHighlightedIndex(flatIdx)}
//                           onMouseDown={(e) => e.preventDefault()}
//                           onClick={() =>
//                             openSuggestion({ kind: "product", data: product })
//                           }
//                         >
//                           {imgUrl ? (
//                             <img
//                               src={imgUrl}
//                               alt={product.name}
//                               className="flip-suggest-thumb"
//                               onError={(e) => {
//                                 e.target.style.display = "none";
//                               }}
//                             />
//                           ) : (
//                             <div className="flip-suggest-thumb placeholder" />
//                           )}
//                           <div className="flip-suggest-body">
//                             <div className="flip-suggest-name">
//                               {highlightMatch(product.name, searchQuery)}
//                             </div>
//                             <div className="flip-suggest-meta">
//                               <span className="flip-price">
//                                 ₹
//                                 {Number(product.price || 0).toLocaleString(
//                                   "en-IN",
//                                 )}
//                               </span>
//                               {product.company && (
//                                 <span className="flip-brand">
//                                   {highlightMatch(product.company, searchQuery)}
//                                 </span>
//                               )}
//                             </div>
//                           </div>
//                           <FiChevronRight className="flip-suggest-arrow" />
//                         </button>
//                       );
//                     })}
//                   </div>
//                 )}

//                 {/* Brands */}
//                 {suggestData.brands.length > 0 && (
//                   <div className="flip-suggest-section">
//                     <div className="flip-suggest-header">
//                       <span>Brands</span>
//                     </div>
//                     {suggestData.brands.map((brand, i) => {
//                       const flatIdx = flatSuggestions.findIndex(
//                         (f) => f.kind === "brand" && f.data._id === brand._id,
//                       );
//                       return (
//                         <button
//                           type="button"
//                           key={brand._id || i}
//                           className={`flip-suggest-row ${
//                             highlightedIndex === flatIdx ? "is-active" : ""
//                           }`}
//                           onMouseEnter={() => setHighlightedIndex(flatIdx)}
//                           onMouseDown={(e) => e.preventDefault()}
//                           onClick={() =>
//                             openSuggestion({ kind: "brand", data: brand })
//                           }
//                         >
//                           <div className="flip-suggest-thumb brand">
//                             {brand.logo ? (
//                               <img src={brand.logo} alt={brand.name} />
//                             ) : (
//                               (brand.name || "B").charAt(0).toUpperCase()
//                             )}
//                           </div>
//                           <div className="flip-suggest-body">
//                             <div className="flip-suggest-name">
//                               {highlightMatch(brand.name, searchQuery)}
//                             </div>
//                             <div className="flip-suggest-meta subtle">
//                               Brand
//                             </div>
//                           </div>
//                           <FiChevronRight className="flip-suggest-arrow" />
//                         </button>
//                       );
//                     })}
//                   </div>
//                 )}

//                 {/* Categories */}
//                 {suggestData.categories.length > 0 && (
//                   <div className="flip-suggest-section">
//                     <div className="flip-suggest-header">
//                       <span>Categories</span>
//                     </div>
//                     {suggestData.categories.map((cat, i) => {
//                       const flatIdx = flatSuggestions.findIndex(
//                         (f) => f.kind === "category" && f.data._id === cat._id,
//                       );
//                       return (
//                         <button
//                           type="button"
//                           key={cat._id || i}
//                           className={`flip-suggest-row ${
//                             highlightedIndex === flatIdx ? "is-active" : ""
//                           }`}
//                           onMouseEnter={() => setHighlightedIndex(flatIdx)}
//                           onMouseDown={(e) => e.preventDefault()}
//                           onClick={() =>
//                             openSuggestion({ kind: "category", data: cat })
//                           }
//                         >
//                           <div className="flip-suggest-thumb brand">
//                             {cat.image ? (
//                               <img src={cat.image} alt={cat.name} />
//                             ) : (
//                               "C"
//                             )}
//                           </div>
//                           <div className="flip-suggest-body">
//                             <div className="flip-suggest-name">
//                               {highlightMatch(cat.name, searchQuery)}
//                             </div>
//                             <div className="flip-suggest-meta subtle">
//                               in Categories
//                             </div>
//                           </div>
//                           <FiChevronRight className="flip-suggest-arrow" />
//                         </button>
//                       );
//                     })}
//                   </div>
//                 )}

//                 {/* Footer: See all */}
//                 <button
//                   type="button"
//                   className="flip-suggest-footer"
//                   onMouseDown={(e) => e.preventDefault()}
//                   onClick={() => goToFullSearch(searchQuery)}
//                 >
//                   <span>
//                     See all results for "<strong>{searchQuery}</strong>"
//                   </span>
//                   <FiArrowRight />
//                 </button>
//               </div>
//             )}

//             {/* Empty state (only after typing 2+ chars and nothing found) */}
//             {searchQuery.trim().length >= MIN_SEARCH_CHARS &&
//               !suggestLoading &&
//               suggestData.products.length === 0 &&
//               suggestData.categories.length === 0 &&
//               suggestData.brands.length === 0 &&
//               suggestOpen && (
//                 <div className="flip-suggest-panel">
//                   <div className="flip-suggest-empty">
//                     No results found for "{searchQuery}"
//                   </div>
//                   <button
//                     type="button"
//                     className="flip-suggest-footer"
//                     onClick={() => goToFullSearch(searchQuery)}
//                   >
//                     <span>Search anyway</span>
//                     <FiArrowRight />
//                   </button>
//                 </div>
//               )}
//           </div>

//           {/* ACCOUNT, WISHLIST, CART */}
//           <div className="native-actions-wrapper">
//             {isLoggedIn ? (
//               <Dropdown align="end" className="native-account-dropdown">
//                 <Dropdown.Toggle
//                   as="button"
//                   className="native-action-item native-account-btn"
//                 >
//                   <div className="native-user-avatar">
//                     {userInitial || "U"}
//                   </div>
//                   <span className="native-action-label">
//                     {userName ? userName.split(" ")[0] : "Account"}
//                   </span>
//                 </Dropdown.Toggle>

//                 <Dropdown.Menu className="native-user-menu">
//                   <div className="native-user-menu-header">
//                     <div className="user-name">{userName || "User"}</div>
//                     {userEmail && (
//                       <div className="user-email">{userEmail}</div>
//                     )}
//                   </div>
//                   <Dropdown.Item
//                     onClick={() => navigate("/orderhistory")}
//                     className="user-menu-link"
//                   >
//                     <HiOutlineUser />
//                     <span>My Profile & Orders</span>
//                   </Dropdown.Item>
//                   <Dropdown.Item
//                     onClick={() => navigate("/wishlist")}
//                     className="user-menu-link"
//                   >
//                     <HiOutlineHeart />
//                     <span>My Wishlist ({wishlistCount})</span>
//                   </Dropdown.Item>
//                   <Dropdown.Divider />
//                   <Dropdown.Item
//                     onClick={handleLogout}
//                     className="user-menu-link logout-link"
//                     disabled={loggingOut}
//                   >
//                     <FiLogOut />
//                     <span>{loggingOut ? "Logging out..." : "Logout"}</span>
//                   </Dropdown.Item>
//                 </Dropdown.Menu>
//               </Dropdown>
//             ) : (
//               <NavLink to="/login" className="native-action-item">
//                 <HiOutlineUser className="native-action-icon" />
//                 <span className="native-action-label">Account</span>
//               </NavLink>
//             )}

//             <NavLink to="/wishlist" className="native-action-item">
//               <div className="native-action-icon-box">
//                 <HiOutlineHeart className="native-action-icon" />
//                 <span className="native-action-badge wishlist-badge">
//                   {wishlistCount > 99 ? "99+" : wishlistCount}
//                 </span>
//               </div>
//               <span className="native-action-label">Wishlist</span>
//             </NavLink>

//             <NavLink to="/cart" className="native-action-item">
//               <div className="native-action-icon-box">
//                 <FiShoppingCart className="native-action-icon" />
//                 <span className="native-action-badge cart-badge">
//                   {cartCount > 99 ? "99+" : cartCount}
//                 </span>
//               </div>
//               <span className="native-action-label">Cart</span>
//             </NavLink>
//           </div>
//         </Container>
//       </div>

//       {/* DESKTOP CATEGORY NAV — unchanged */}
//       <nav className="native-category-nav d-none d-lg-block">
//         <Container className="native-category-nav-container">
//           <div className="native-nav-categories-list">
//             {loadingCategories ? (
//               <div className="px-3 py-2 text-muted small">
//                 Loading categories...
//               </div>
//             ) : headerCategoryList.length === 0 ? (
//               <div className="px-3 py-2 text-muted small">
//                 No categories available
//               </div>
//             ) : (
//               headerCategoryList.map((cat, idx) => (
//                 <div
//                   key={cat.categorySlug}
//                   className="native-nav-category-item"
//                   onMouseEnter={() => handleDropdownEnter(idx)}
//                   onMouseLeave={handleDropdownLeave}
//                 >
//                   <NavLink
//                     to={`/category/${cat.categorySlug}`}
//                     className="native-nav-category-link"
//                   >
//                     <span>{cat.title}</span>
//                     <FiChevronDown className="native-nav-caret" />
//                   </NavLink>

//                   {activeDropdown === idx && (
//                     <div
//                       className="native-category-dropdown"
//                       onMouseEnter={() => handleDropdownEnter(idx)}
//                       onMouseLeave={handleDropdownLeave}
//                     >
//                       <div className="category-dropdown-header">
//                         <span>{cat.title}</span>
//                       </div>
//                       <div className="category-dropdown-list">
//                         {cat.loading ? (
//                           <div className="px-3 py-2 text-muted small">
//                             Loading...
//                           </div>
//                         ) : cat.subcategories.length > 0 ? (
//                           cat.subcategories.map((sub, sIdx) => (
//                             <NavLink
//                               key={sIdx}
//                               to={`/category/${cat.categorySlug}/${sub.slug}`}
//                               className="category-dropdown-subitem"
//                               onClick={() => setActiveDropdown(null)}
//                             >
//                               <span className="subitem-bullet">•</span>
//                               <span>{sub.name}</span>
//                             </NavLink>
//                           ))
//                         ) : (
//                           <div className="px-3 py-2 text-muted small">
//                             No sub-categories available
//                           </div>
//                         )}
//                       </div>
//                       <div className="category-dropdown-footer">
//                         <NavLink
//                           to={`/category/${cat.categorySlug}`}
//                           className="category-dropdown-viewall"
//                           onClick={() => setActiveDropdown(null)}
//                         >
//                           Explore all in {cat.title} →
//                         </NavLink>
//                       </div>
//                     </div>
//                   )}
//                 </div>
//               ))
//             )}
//           </div>

//           <div
//             className="native-all-categories-wrapper"
//             onMouseEnter={() => handleDropdownEnter("all")}
//             onMouseLeave={handleDropdownLeave}
//           >
//             <button
//               type="button"
//               className={`native-all-categories-btn ${
//                 activeDropdown === "all" ? "active" : ""
//               }`}
//               onClick={() =>
//                 setActiveDropdown(activeDropdown === "all" ? null : "all")
//               }
//             >
//               <span>All Categories</span>
//               <FiChevronDown className="native-caret-icon" />
//             </button>

//             {activeDropdown === "all" && (
//               <div
//                 className="native-mega-menu"
//                 onMouseEnter={() => handleDropdownEnter("all")}
//                 onMouseLeave={handleDropdownLeave}
//               >
//                 <div className="mega-menu-inner">
//                   <div className="mega-menu-categories-col">
//                     {loadingCategories ? (
//                       <div className="px-3 py-3 text-muted small">
//                         Loading categories...
//                       </div>
//                     ) : allCategoryList.length === 0 ? (
//                       <div className="px-3 py-3 text-muted small">
//                         No categories available
//                       </div>
//                     ) : (
//                       allCategoryList.map((cat, idx) => (
//                         <div
//                           key={cat.categorySlug}
//                           className={`mega-cat-item ${
//                             megaActiveCategory === idx ? "active" : ""
//                           }`}
//                           onMouseEnter={() => {
//                             setMegaActiveCategory(idx);
//                             fetchSubCategoriesForCategory(
//                               cat.title,
//                               cat.backendName,
//                             );
//                           }}
//                         >
//                           <NavLink
//                             to={`/category/${cat.categorySlug}`}
//                             className="mega-cat-link"
//                             onClick={() => setActiveDropdown(null)}
//                           >
//                             <span>{cat.title}</span>
//                             <FiChevronRight className="mega-arrow" />
//                           </NavLink>
//                         </div>
//                       ))
//                     )}
//                   </div>

//                   <div className="mega-menu-subcategories-col">
//                     {allCategoryList[megaActiveCategory] && (
//                       <div className="mega-subcat-content">
//                         <div className="mega-subcat-header">
//                           <h4 className="mega-subcat-title">
//                             {allCategoryList[megaActiveCategory].title}
//                           </h4>
//                           <NavLink
//                             to={`/category/${allCategoryList[megaActiveCategory].categorySlug}`}
//                             className="mega-view-all-link"
//                             onClick={() => setActiveDropdown(null)}
//                           >
//                             View All{" "}
//                             {allCategoryList[megaActiveCategory].title} →
//                           </NavLink>
//                         </div>

//                         {allCategoryList[megaActiveCategory].loading ? (
//                           <div className="text-muted small py-2">
//                             Loading subcategories...
//                           </div>
//                         ) : allCategoryList[megaActiveCategory].subcategories
//                             .length > 0 ? (
//                           <div className="mega-subcat-grid">
//                             {allCategoryList[
//                               megaActiveCategory
//                             ].subcategories.map((sub, sIdx) => (
//                               <NavLink
//                                 key={sIdx}
//                                 to={`/category/${
//                                   allCategoryList[megaActiveCategory]
//                                     .categorySlug
//                                 }/${sub.slug}`}
//                                 className="mega-subcat-item"
//                                 onClick={() => setActiveDropdown(null)}
//                               >
//                                 <span className="mega-bullet">•</span>
//                                 <span>{sub.name}</span>
//                               </NavLink>
//                             ))}
//                           </div>
//                         ) : (
//                           <div className="text-muted small py-2">
//                             No sub-categories available
//                           </div>
//                         )}
//                       </div>
//                     )}
//                   </div>
//                 </div>
//               </div>
//             )}
//           </div>
//         </Container>
//       </nav>

//       {/* MOBILE OFFCANVAS — unchanged */}
//       <Offcanvas
//         show={showMobileMenu}
//         onHide={() => setShowMobileMenu(false)}
//         placement="start"
//         className="native-mobile-drawer"
//       >
//         <Offcanvas.Header closeButton className="native-drawer-header">
//           <Offcanvas.Title>
//             <img
//               src="/images/native.png"
//               alt="Native 91"
//               className="native-drawer-logo"
//             />
//           </Offcanvas.Title>
//         </Offcanvas.Header>

//         <Offcanvas.Body className="native-drawer-body">
//           <div className="native-drawer-user-card">
//             {isLoggedIn ? (
//               <div className="drawer-user-info">
//                 <div className="native-user-avatar">{userInitial || "U"}</div>
//                 <div>
//                   <div className="drawer-user-name">{userName || "User"}</div>
//                   {userEmail && (
//                     <small className="drawer-user-email">{userEmail}</small>
//                   )}
//                 </div>
//               </div>
//             ) : (
//               <NavLink
//                 to="/login"
//                 className="drawer-login-btn"
//                 onClick={() => setShowMobileMenu(false)}
//               >
//                 <HiOutlineUser />
//                 <span>Login / Register</span>
//               </NavLink>
//             )}
//           </div>

//           <div className="native-drawer-categories">
//             <div className="drawer-section-title">Shop by Category</div>

//             {loadingCategories ? (
//               <div className="px-3 py-3 text-muted small">
//                 Loading categories...
//               </div>
//             ) : allCategoryList.length === 0 ? (
//               <div className="px-3 py-3 text-muted small">
//                 No categories available
//               </div>
//             ) : (
//               <>
//                 {visibleMobileCategories.map((cat, idx) =>
//                   renderMobileCategory(cat, idx),
//                 )}

//                 {remainingMobileCategories.length > 0 && (
//                   <div className="drawer-all-categories-wrapper">
//                     <button
//                       type="button"
//                       className="drawer-all-categories-btn"
//                       onClick={() => {
//                         setShowAllMobileCategories((prev) => !prev);
//                         setMobileExpandedCat(null);
//                       }}
//                       aria-expanded={showAllMobileCategories}
//                     >
//                       <span>All Categories</span>
//                       <FiChevronDown
//                         className={`drawer-chevron ${
//                           showAllMobileCategories ? "rotated" : ""
//                         }`}
//                       />
//                     </button>

//                     {showAllMobileCategories && (
//                       <div className="drawer-all-categories-list">
//                         {remainingMobileCategories.map((cat, idx) =>
//                           renderMobileCategory(cat, idx + 6),
//                         )}
//                       </div>
//                     )}
//                   </div>
//                 )}
//               </>
//             )}
//           </div>

//           <div className="native-drawer-footer-links">
//             {isLoggedIn && (
//               <button
//                 type="button"
//                 className="drawer-logout-btn"
//                 onClick={() => {
//                   setShowMobileMenu(false);
//                   handleLogout();
//                 }}
//                 disabled={loggingOut}
//               >
//                 <FiLogOut />
//                 <span>{loggingOut ? "Logging out..." : "Logout"}</span>
//               </button>
//             )}
//           </div>
//         </Offcanvas.Body>
//       </Offcanvas>

//       {/* 🆕 AI ASSISTANT FLOATING CHAT */}
//       <button
//         type="button"
//         className="ai-fab"
//         onClick={() => setAiOpen((v) => !v)}
//         aria-label="Open AI assistant"
//         title="Ask Native91 AI"
//       >
//         {aiOpen ? <FiX /> : "🤖"}
//       </button>

//       {aiOpen && (
//         <div className="ai-panel">
//           <div className="ai-panel-header">
//             <span>Native91 AI Assistant</span>
//             <button
//               type="button"
//               className="ai-panel-close"
//               onClick={() => setAiOpen(false)}
//               aria-label="Close"
//             >
//               <FiX />
//             </button>
//           </div>

//           <div className="ai-panel-body" ref={aiScrollRef}>
//             {aiMessages.length === 0 && (
//               <div className="ai-empty">
//                 Hi 👋 Ask me anything — products, categories, shipping, returns.
//               </div>
//             )}
//             {aiMessages.map((m, i) => (
//               <div
//                 key={i}
//                 className={`ai-msg ${m.role === "user" ? "user" : "bot"}`}
//               >
//                 {m.text}
//               </div>
//             ))}
//             {aiLoading && (
//               <div className="ai-msg bot typing">
//                 <Spinner animation="border" size="sm" /> thinking...
//               </div>
//             )}
//           </div>

//           <form className="ai-panel-input" onSubmit={sendAiMessage}>
//             <input
//               type="text"
//               placeholder="Type your question..."
//               value={aiInput}
//               onChange={(e) => setAiInput(e.target.value)}
//               disabled={aiLoading}
//             />
//             <button type="submit" disabled={aiLoading || !aiInput.trim()}>
//               <FiArrowRight />
//             </button>
//           </form>
//         </div>
//       )}
//     </header>
//   );
// };

// export default Header;



import React, { useState, useEffect, useRef, useCallback, useDeferredValue } from "react";
import { Container, Offcanvas, Dropdown, Spinner } from "react-bootstrap";
import {
  HiOutlineUser,
  HiOutlineHeart,
  HiOutlineSearch,
  HiOutlineMenuAlt2,
} from "react-icons/hi";
import {
  FiShoppingCart,
  FiChevronDown,
  FiX,
  FiLogOut,
  FiChevronRight,
  FiArrowRight,
} from "react-icons/fi";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import ReactMarkdown from "react-markdown"; // 🆕 IMPORTED REACT MARKDOWN
import { useCart } from "../../context/CartContext";
import { useWishlist } from "../../context/WishlistContext";
import { createSlug } from "../../utils/slugUtils";
import "./header.css";

// ======================================================
// API URLS & CONSTANTS
// ======================================================

const API_URL = process.env.REACT_APP_API_URL || "https://api.native91.com/api";
const VENDOR_API_URL = "https://api-vendor-qa.native91.com/api";
const ADMIN_API_URL = "https://api-admin-qa.native91.com/api/category";

const SEARCH_TIMEOUT_MS = 5000;
const MIN_SEARCH_CHARS = 2;

const HEADER_CATEGORIES = [
  "Beauty & Wellness",
  "Organic Food & Healthy Snacks",
  "Jewellery & Accessories",
  "Handmade Home Decor",
  "Ethnic Fashion",
  "Kids Fashion & Toys",
];

const MOBILE_CATEGORY_ORDER = [
  "Beauty & Wellness",
  "Beauty & Personal Care",
  "Organic Food & Healthy Snacks",
  "Jewellery & Accessories",
  "Gifts & Hampers",
  "Handmade Home Decor",
  "Home Decor & Handmade Living",
  "Ethnic Fashion",
  "Ethnic Wear & Fashion",
  "Sustainable Lifestyle",
  "Sustainable Living",
  "Kids Fashion & Toys",
  "Pet Care",
  "Pet Care & Accessories",
  "Desk Essentials",
  "Stationery & Desk Essentials",
];

const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// ======================================================
// JWT DECODER
// ======================================================

const decodeJWT = (token) => {
  try {
    if (!token || typeof token !== "string") return null;
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    return JSON.parse(atob(padded));
  } catch (error) {
    console.warn("JWT decode failed:", error);
    return null;
  }
};

const extractInitial = (userObj, token = null) => {
  const candidates = [
    userObj?.name,
    userObj?.fullName,
    userObj?.firstName,
    userObj?.email,
    userObj?.userEmail,
    userObj?.emailId,
    userObj?.mail,
    userObj?.username,
    userObj?.userName,
    userObj?.phone,
    userObj?.mobile,
  ];

  for (const value of candidates) {
    if (typeof value === "string" && value.trim()) {
      return value.trim().charAt(0).toUpperCase();
    }
  }

  const decoded = decodeJWT(token);
  const jwtCandidates = [
    decoded?.email,
    decoded?.userEmail,
    decoded?.username,
    decoded?.name,
    decoded?.given_name,
    decoded?.sub,
  ];

  for (const value of jwtCandidates) {
    if (typeof value === "string" && value.trim()) {
      const firstChar = value.trim().charAt(0);
      if (/[a-zA-Z0-9]/.test(firstChar)) return firstChar.toUpperCase();
    }
  }

  return "U";
};

// ======================================================
// SUBCATEGORY PARSERS
// ======================================================

const parseSubCategories = (input, depth = 0) => {
  if (!input || depth > 10) return [];

  if (Array.isArray(input)) {
    const out = [];
    input.forEach((item) => {
      parseSubCategories(item, depth + 1).forEach((p) => {
        if (p && !out.includes(p)) out.push(p);
      });
    });
    return out;
  }

  if (typeof input === "object" && input !== null) {
    if (input.status === "inactive") return [];
    if (typeof input.name === "string") {
      return parseSubCategories(input.name, depth + 1);
    }
    return [];
  }

  if (typeof input === "string") {
    const s = input.trim();
    if (!s) return [];

    if (
      (s.startsWith("[") && s.endsWith("]")) ||
      (s.startsWith("{") && s.endsWith("}")) ||
      (s.startsWith('"') && s.endsWith('"'))
    ) {
      try {
        const parsed = JSON.parse(s);
        const result = parseSubCategories(parsed, depth + 1);
        if (result.length > 0) return result;
      } catch {}
    }

    let cleaned = s;
    let prev = null;
    while (cleaned !== prev) {
      prev = cleaned;
      cleaned = cleaned
        .replace(/^[\[\]\\"]+/, "")
        .replace(/[\[\]\\"]+$/, "")
        .trim();
    }

    if (!cleaned || cleaned.length > 200) return [];

    if (cleaned.includes(",") && !cleaned.includes(" & ")) {
      const parts = cleaned
        .split(",")
        .map((p) => p.replace(/^[\[\]\\"]+|[\[\]\\"]+$/g, "").trim())
        .filter((p) => p.length > 0 && p.length < 100);
      if (parts.length > 1) return parts;
    }

    return [cleaned];
  }

  return [];
};

const pickSubsFromResponse = (data) => {
  if (!data) return [];
  return (
    data.subCategories ||
    data.subcategories ||
    data.sub_categories ||
    data.subCategoryList ||
    []
  );
};

// ======================================================
// HELPERS
// ======================================================

const formatProductImage = (image) => {
  if (!image) return null;
  let img = image;
  if (Array.isArray(image)) {
    if (image.length === 0) return null;
    img = image[0];
  }
  if (typeof img !== "string" || !img.trim()) return null;
  if (img.startsWith("http")) return img;
  if (img.startsWith("/uploads"))
    return `https://api-vendor.native91.com${img}`;
  if (img.startsWith("/images")) return img;
  return `https://api-vendor.native91.com${img}`;
};

const highlightMatch = (text, query) => {
  if (!text || !query) return text;
  const safeQ = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = String(text).split(new RegExp(`(${safeQ})`, "i"));
  return parts.map((part, i) =>
    part.toLowerCase() === query.toLowerCase() ? (
      <mark key={i} className="flip-highlight">
        {part}
      </mark>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
};

// ======================================================
// HEADER COMPONENT
// ======================================================

const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [isScrolled, setIsScrolled] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  const [activeDropdown, setActiveDropdown] = useState(null);
  const [megaActiveCategory, setMegaActiveCategory] = useState(0);
  const [mobileExpandedCat, setMobileExpandedCat] = useState(null);
  const [showAllMobileCategories, setShowAllMobileCategories] = useState(false);

  // -------- SEARCH STATE (Flipkart-style) --------
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearchQuery = useDeferredValue(searchQuery);

  const [suggestOpen, setSuggestOpen] = useState(false);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [suggestData, setSuggestData] = useState({
    products: [],
    categories: [],
    brands: [],
  });
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const [backendCategories, setBackendCategories] = useState([]);
  const [backendSubcategories, setBackendSubcategories] = useState({});
  const [loadingSubcats, setLoadingSubcats] = useState({});
  const [loadingCategories, setLoadingCategories] = useState(true);

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userInitial, setUserInitial] = useState("");
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

  // 🆕 AI ASSISTANT STATE
  const [aiOpen, setAiOpen] = useState(false);
  const [aiInput, setAiInput] = useState("");
  const [aiMessages, setAiMessages] = useState([]); // [{role:'user'|'assistant', text}]
  const [aiLoading, setAiLoading] = useState(false);
  const aiScrollRef = useRef(null);

  const searchRef = useRef(null);
  const inputRef = useRef(null);
  const dropdownTimeoutRef = useRef(null);

  const { cartCount = 0, fetchCart } = useCart() || {};
  const { wishlistCount = 0, fetchWishlist } = useWishlist() || {};

  // ======================================================
  // AUTH
  // ======================================================
  useEffect(() => {
    const loadUser = () => {
      try {
        const token = localStorage.getItem("token");
        const userData =
          localStorage.getItem("user") || localStorage.getItem("userData");

        if (!token) {
          setIsLoggedIn(false);
          setUserInitial("");
          setUserName("");
          setUserEmail("");
          return;
        }

        let parsed = null;
        if (userData) {
          try {
            parsed = JSON.parse(userData);
          } catch (error) {
            console.warn("User data parse failed:", error);
          }
        }

        setIsLoggedIn(true);
        setUserInitial(extractInitial(parsed, token));
        setUserName(
          parsed?.name || parsed?.fullName || parsed?.firstName || "User",
        );
        setUserEmail(
          parsed?.email || parsed?.userEmail || parsed?.emailId || "",
        );
      } catch (error) {
        console.error("Header authentication error:", error);
        setIsLoggedIn(false);
        setUserInitial("");
        setUserName("");
        setUserEmail("");
      }
    };

    loadUser();
    const t1 = setTimeout(loadUser, 100);
    const t2 = setTimeout(loadUser, 500);
    const t3 = setTimeout(loadUser, 1500);

    window.addEventListener("storage", loadUser);
    window.addEventListener("userUpdated", loadUser);
    window.addEventListener("focus", loadUser);
    window.addEventListener("pageshow", loadUser);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      window.removeEventListener("storage", loadUser);
      window.removeEventListener("userUpdated", loadUser);
      window.removeEventListener("focus", loadUser);
      window.removeEventListener("pageshow", loadUser);
    };
  }, [location.pathname]);

  // ======================================================
  // CART & WISHLIST
  // ======================================================
  useEffect(() => {
    if (fetchCart) fetchCart();
    if (fetchWishlist) fetchWishlist();

    const handleCartUpdate = () => {
      if (fetchCart) fetchCart();
    };
    const handleWishlistUpdate = () => {
      if (fetchWishlist) fetchWishlist();
    };

    window.addEventListener("cartUpdated", handleCartUpdate);
    window.addEventListener("wishlistUpdated", handleWishlistUpdate);

    return () => {
      window.removeEventListener("cartUpdated", handleCartUpdate);
      window.removeEventListener("wishlistUpdated", handleWishlistUpdate);
    };
  }, [fetchCart, fetchWishlist]);

  // ======================================================
  // AI: AUTO-SCROLL CHAT
  // ======================================================
  useEffect(() => {
    if (aiScrollRef.current) {
      aiScrollRef.current.scrollTop = aiScrollRef.current.scrollHeight;
    }
  }, [aiMessages, aiLoading, aiOpen]);

  // ======================================================
  // AI: SEND MESSAGE TO GEMINI (via backend)
  // ======================================================
  const sendAiMessage = async (e) => {
    e?.preventDefault?.();
    const text = aiInput.trim();
    if (!text || aiLoading) return;

    setAiMessages((prev) => [...prev, { role: "user", text }]);
    setAiInput("");
    setAiLoading(true);

    try {
      const res = await axios.post(`${API_URL}/assistant`, { message: text });
      const reply =
        res.data?.reply ||
        "Sorry, I couldn't get an answer right now. Please try again.";
      setAiMessages((prev) => [...prev, { role: "assistant", text: reply }]);
    } catch (err) {
      console.error("AI error:", err);
      setAiMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "⚠️ AI is unavailable right now. Please try again shortly.",
        },
      ]);
    } finally {
      setAiLoading(false);
    }
  };

  // ======================================================
  // LOGOUT
  // ======================================================
  const handleLogout = async () => {
    if (loggingOut) return;
    if (!window.confirm("Are you sure you want to logout?")) return;

    setLoggingOut(true);

    try {
      const token = localStorage.getItem("token");
      if (token) {
        try {
          await axios.post(
            `${API_URL}/auth/logout`,
            {},
            { headers: { Authorization: `Bearer ${token}` } },
          );
        } catch (apiError) {
          console.warn("Backend logout failed (continuing):", apiError);
        }
      }
    } catch (error) {
      console.warn("Logout error:", error);
    } finally {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      localStorage.removeItem("userData");
      localStorage.removeItem("appliedCoupon");
      localStorage.removeItem("discountedPrice");
      localStorage.removeItem("appliedProductId");

      setIsLoggedIn(false);
      setUserInitial("");
      setUserName("");
      setUserEmail("");

      window.dispatchEvent(new Event("userUpdated"));
      window.dispatchEvent(new Event("cartUpdated"));
      window.dispatchEvent(new Event("wishlistUpdated"));

      setLoggingOut(false);
      navigate("/", { replace: true });
    }
  };

  // ======================================================
  // CATEGORIES
  // ======================================================
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await axios.get(`${ADMIN_API_URL}/categories`, {
          headers: getAuthHeaders(),
          timeout: SEARCH_TIMEOUT_MS,
        });

        let cats = [];
        if (
          response.data?.success &&
          Array.isArray(response.data?.categories)
        ) {
          cats = response.data.categories;
        } else if (Array.isArray(response.data)) {
          cats = response.data;
        }

        const activeCats = cats.filter((cat) => {
          const name = String(cat.name || "")
            .trim()
            .toLowerCase();
          return cat.status === "active" && name && name !== "all";
        });

        setBackendCategories(activeCats);

        const initialSubs = {};
        activeCats.forEach((cat) => {
          if (
            Array.isArray(cat.subcategories) &&
            cat.subcategories.length > 0
          ) {
            initialSubs[cat.name] = cat.subcategories
              .filter((sc) => !sc.status || sc.status === "active")
              .map((sc) => {
                const name = typeof sc === "string" ? sc : sc.name;
                return { name, slug: createSlug(name) };
              })
              .filter((sc) => sc.name);
          }
        });

        setBackendSubcategories((prev) => ({ ...initialSubs, ...prev }));
      } catch (error) {
        console.warn("Backend categories unavailable:", error?.message);
      } finally {
        setLoadingCategories(false);
      }
    };

    fetchCategories();
  }, []);

  const fetchSubCategoriesForCategory = async (catTitle, backendCatName) => {
    const key = backendCatName || catTitle;
    if (!key) return;

    if (backendSubcategories[key] && backendSubcategories[key].length > 0) {
      return;
    }
    if (loadingSubcats[key]) return;

    setLoadingSubcats((prev) => ({ ...prev, [key]: true }));

    try {
      const response = await axios.get(
        `${VENDOR_API_URL}/categories/${encodeURIComponent(key)}/subcategories`,
        { headers: getAuthHeaders(), timeout: SEARCH_TIMEOUT_MS },
      );

      const raw = pickSubsFromResponse(response.data);
      const parsed = parseSubCategories(raw).map((name) => ({
        name,
        slug: createSlug(name),
      }));

      setBackendSubcategories((prev) => ({ ...prev, [key]: parsed }));
    } catch (error) {
      console.warn(`Subcategory fetch failed for ${key}:`, error?.message);
      setBackendSubcategories((prev) => ({ ...prev, [key]: prev[key] || [] }));
    } finally {
      setLoadingSubcats((prev) => ({ ...prev, [key]: false }));
    }
  };

  // ======================================================
  // STICKY
  // ======================================================
  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 40);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // ======================================================
  // CLICK OUTSIDE SEARCH
  // ======================================================
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setSuggestOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // ======================================================
  // CLEANUP
  // ======================================================
  useEffect(() => {
    return () => {
      if (dropdownTimeoutRef.current) clearTimeout(dropdownTimeoutRef.current);
    };
  }, []);

  // ======================================================
  // LIVE SUGGESTIONS (Flipkart-style, deferred)
  // ======================================================
  const fetchSuggestions = useCallback(async (q) => {
    const trimmed = q.trim();
    if (trimmed.length < MIN_SEARCH_CHARS) {
      setSuggestData({ products: [], categories: [], brands: [] });
      setSuggestOpen(false);
      return;
    }

    setSuggestLoading(true);
    try {
      const res = await axios.get(`${API_URL}/search/suggest`, {
        params: { q: trimmed },
        timeout: SEARCH_TIMEOUT_MS,
        headers: getAuthHeaders(),
      });

      const data = res.data || {};
      const products = data.products || [];
      const categories = data.categories || [];
      const brands = data.brands || [];

      setSuggestData({ products, categories, brands });
      setSuggestOpen(
        products.length > 0 || categories.length > 0 || brands.length > 0,
      );
      setHighlightedIndex(-1);
    } catch (err) {
      // graceful fallback: try the old endpoint shape
      try {
        const res2 = await axios.get(`${API_URL}/search-suggestions`, {
          params: { q: trimmed },
          timeout: SEARCH_TIMEOUT_MS,
          headers: getAuthHeaders(),
        });
        const products = (res2.data?.products || []).map((p) => ({
          _id: p._id,
          name: p.name,
          price: p.price,
          image: Array.isArray(p.image) ? p.image[0] : p.image,
          company: p.company,
          category: p.category,
        }));
        setSuggestData({ products, categories: [], brands: [] });
        setSuggestOpen(products.length > 0);
        setHighlightedIndex(-1);
      } catch (err2) {
        setSuggestData({ products: [], categories: [], brands: [] });
        setSuggestOpen(false);
      }
    } finally {
      setSuggestLoading(false);
    }
  }, []);

  // TRIGGER FETCH ON DEFERRED VALUE CHANGE
  useEffect(() => {
    if (deferredSearchQuery.trim().length >= MIN_SEARCH_CHARS) {
      fetchSuggestions(deferredSearchQuery);
    }
  }, [deferredSearchQuery, fetchSuggestions]);

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchQuery(value);

    // If input is cleared or too short, close the dropdown immediately
    if (value.trim().length < MIN_SEARCH_CHARS) {
      setSuggestData({ products: [], categories: [], brands: [] });
      setSuggestOpen(false);
      setHighlightedIndex(-1);
    }
  };

  // ======================================================
  // FLATTEN SUGGESTIONS (for keyboard nav)
  // ======================================================
  const flatSuggestions = (() => {
    const arr = [];
    suggestData.products.forEach((p, i) =>
      arr.push({ kind: "product", data: p, key: `p-${i}` }),
    );
    suggestData.brands.forEach((b, i) =>
      arr.push({ kind: "brand", data: b, key: `b-${i}` }),
    );
    suggestData.categories.forEach((c, i) =>
      arr.push({ kind: "category", data: c, key: `c-${i}` }),
    );
    return arr;
  })();

  // ======================================================
  // OPEN SUGGESTION
  // ======================================================
  const openSuggestion = (item) => {
    if (!item) return;
    if (item.kind === "product") {
      navigate(`/product/${createSlug(item.data.name)}`);
    } else if (item.kind === "brand") {
      navigate(`/products/company/${createSlug(item.data.name)}`);
    } else if (item.kind === "category") {
      navigate(`/category/${createSlug(item.data.name)}`);
    }
    setSuggestOpen(false);
    setSearchQuery("");
    setSuggestData({ products: [], categories: [], brands: [] });
    setHighlightedIndex(-1);
  };

  // ======================================================
  // SUBMIT (Enter / search button)
  // ======================================================
  const goToFullSearch = (query) => {
    const q = (query || "").trim();
    if (!q) return;
    setSuggestOpen(false);
    navigate(`/category/All?q=${encodeURIComponent(q)}`);
  };

  const handleSubmit = (e) => {
    e?.preventDefault?.();

    if (highlightedIndex >= 0 && flatSuggestions[highlightedIndex]) {
      openSuggestion(flatSuggestions[highlightedIndex]);
      return;
    }

    goToFullSearch(searchQuery);
  };

  // ======================================================
  // KEYBOARD
  // ======================================================
  const handleInputKeyDown = (e) => {
    if (!suggestOpen) {
      if (e.key === "ArrowDown" && flatSuggestions.length > 0) {
        setSuggestOpen(true);
        setHighlightedIndex(0);
        e.preventDefault();
      }
      return;
    }

    const max = flatSuggestions.length - 1;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev >= max ? 0 : prev + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev <= 0 ? max : prev - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (highlightedIndex >= 0 && flatSuggestions[highlightedIndex]) {
        openSuggestion(flatSuggestions[highlightedIndex]);
      } else {
        goToFullSearch(searchQuery);
      }
    } else if (e.key === "Escape") {
      setSuggestOpen(false);
      setHighlightedIndex(-1);
    }
  };

  // ======================================================
  // DROPDOWN HOVER (category nav — unchanged)
  // ======================================================
  const handleDropdownEnter = (id) => {
    if (dropdownTimeoutRef.current) clearTimeout(dropdownTimeoutRef.current);
    setActiveDropdown(id);

    if (typeof id === "number" && headerCategoryList[id]) {
      const cat = headerCategoryList[id];
      fetchSubCategoriesForCategory(cat.title, cat.backendName);
    } else if (id === "all" && allCategoryList[megaActiveCategory]) {
      const cat = allCategoryList[megaActiveCategory];
      fetchSubCategoriesForCategory(cat.title, cat.backendName);
    }
  };

  const handleDropdownLeave = () => {
    dropdownTimeoutRef.current = setTimeout(() => {
      setActiveDropdown(null);
    }, 200);
  };

  // ======================================================
  // NAV LISTS
  // ======================================================
  const allCategoryList = backendCategories.map((cat) => {
    const key = cat.name;
    const subs = backendSubcategories[key] || [];
    return {
      title: cat.name,
      backendName: key,
      categorySlug: createSlug(cat.name),
      subcategories: subs,
      loading: !!loadingSubcats[key],
    };
  });

  const headerCategoryList = HEADER_CATEGORIES.map((headerName) => {
    const found = allCategoryList.find(
      (cat) =>
        cat.title.toLowerCase().trim() === headerName.toLowerCase().trim(),
    );
    return found || null;
  }).filter(Boolean);

  const visibleMobileCategories = headerCategoryList.slice(0, 6);
  const visibleMobileTitles = new Set(
    visibleMobileCategories.map((cat) => cat.title.toLowerCase().trim()),
  );

  const usedCategoryTitles = new Set(visibleMobileTitles);
  const orderedRemainingMobileCategories = MOBILE_CATEGORY_ORDER.map(
    (orderName) => {
      const found = allCategoryList.find(
        (cat) =>
          cat.title.toLowerCase().trim() === orderName.toLowerCase().trim() &&
          !usedCategoryTitles.has(cat.title.toLowerCase().trim()),
      );

      if (found) {
        usedCategoryTitles.add(found.title.toLowerCase().trim());
        return found;
      }

      return null;
    },
  ).filter(Boolean);

  const unmappedMobileCats = allCategoryList.filter(
    (cat) => !usedCategoryTitles.has(cat.title.toLowerCase().trim()),
  );

  const remainingMobileCategories = [
    ...orderedRemainingMobileCategories,
    ...unmappedMobileCats,
  ];

  const renderMobileCategory = (cat, idx) => {
    const isExpanded = mobileExpandedCat === idx;

    return (
      <div key={cat.categorySlug} className="drawer-cat-accordion-group">
        <div className="drawer-cat-accordion-header">
          <NavLink
            to={`/category/${cat.categorySlug}`}
            className="drawer-cat-title-link"
            onClick={() => setShowMobileMenu(false)}
          >
            {cat.title}
          </NavLink>

          <button
            type="button"
            className="drawer-cat-toggle-btn"
            aria-label={`Toggle ${cat.title} subcategories`}
            aria-expanded={isExpanded}
            onClick={() => {
              setMobileExpandedCat(isExpanded ? null : idx);
              if (!isExpanded) {
                fetchSubCategoriesForCategory(cat.title, cat.backendName);
              }
            }}
          >
            <FiChevronDown
              className={`drawer-chevron ${isExpanded ? "rotated" : ""}`}
            />
          </button>
        </div>

        {isExpanded && (
          <div className="drawer-subcat-list">
            {cat.loading ? (
              <div className="px-3 py-2 text-muted small">
                Loading subcategories...
              </div>
            ) : cat.subcategories.length > 0 ? (
              cat.subcategories.map((sub, sIdx) => (
                <NavLink
                  key={sub.slug || sIdx}
                  to={`/category/${cat.categorySlug}/${sub.slug}`}
                  className="drawer-subcat-link"
                  onClick={() => setShowMobileMenu(false)}
                >
                  {sub.name}
                </NavLink>
              ))
            ) : (
              <div className="px-3 py-2 text-muted small">
                No sub-categories available
              </div>
            )}

            <NavLink
              to={`/category/${cat.categorySlug}`}
              className="drawer-subcat-viewall"
              onClick={() => setShowMobileMenu(false)}
            >
              View All {cat.title} →
            </NavLink>
          </div>
        )}
      </div>
    );
  };

  const isHomePage = location.pathname === "/";

  // ======================================================
  // RENDER
  // ======================================================
  return (
    <header
      className={`native-header-root ${
        isHomePage ? "is-home-overlay" : ""
      } ${isScrolled ? "is-scrolled" : ""}`}
    >
      <div className="native-main-header">
        <Container className="native-main-header-container">
          <button
            type="button"
            className="native-mobile-toggle-btn d-lg-none"
            onClick={() => setShowMobileMenu(true)}
            aria-label="Toggle navigation"
          >
            <HiOutlineMenuAlt2 />
          </button>

          <NavLink to="/" className="native-brand-logo-link">
            <img
              src="/images/native.png"
              alt="native 91 - Reserved for the Remarkable"
              className="native-brand-logo-img"
            />
          </NavLink>

          {/* ============================================
              FLIPKART-STYLE SEARCH
             ============================================ */}
          <div className="native-search-container" ref={searchRef}>
            <form onSubmit={handleSubmit} className="native-search-pill">
              <button
                type="submit"
                className="native-search-submit-btn"
                title="Search"
                disabled={suggestLoading}
              >
                {suggestLoading ? (
                  <Spinner
                    animation="border"
                    size="sm"
                    className="native-search-spinner"
                  />
                ) : (
                  <HiOutlineSearch className="native-search-glass-icon" />
                )}
              </button>

              <input
                ref={inputRef}
                type="text"
                className="native-search-input"
                placeholder="Search for products, brands and more..."
                value={searchQuery}
                onChange={handleSearchChange}
                onFocus={() => {
                  if (
                    suggestData.products.length ||
                    suggestData.categories.length ||
                    suggestData.brands.length
                  ) {
                    setSuggestOpen(true);
                  }
                }}
                onKeyDown={handleInputKeyDown}
                autoComplete="off"
                aria-autocomplete="list"
                aria-expanded={suggestOpen}
              />

              {searchQuery && (
                <button
                  type="button"
                  className="native-search-clear-btn"
                  onClick={() => {
                    setSearchQuery("");
                    setSuggestData({ products: [], categories: [], brands: [] });
                    setSuggestOpen(false);
                    setHighlightedIndex(-1);
                    inputRef.current?.focus();
                  }}
                  title="Clear"
                >
                  <FiX />
                </button>
              )}
            </form>

            {/* ---- FLIPKART SUGGESTION DROPDOWN ---- */}
            {suggestOpen && (
              <div className="flip-suggest-panel" role="listbox">
                {/* Products */}
                {suggestData.products.length > 0 && (
                  <div className="flip-suggest-section">
                    <div className="flip-suggest-header">
                      <span>Products</span>
                      <small>{suggestData.products.length}</small>
                    </div>
                    {suggestData.products.map((product, i) => {
                      const flatIdx = flatSuggestions.findIndex(
                        (f) => f.kind === "product" && f.data._id === product._id,
                      );
                      const imgUrl =
                        typeof product.image === "string"
                          ? product.image
                          : formatProductImage(product.image);
                      return (
                        <button
                          type="button"
                          key={product._id || i}
                          className={`flip-suggest-row ${
                            highlightedIndex === flatIdx ? "is-active" : ""
                          }`}
                          onMouseEnter={() => setHighlightedIndex(flatIdx)}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() =>
                            openSuggestion({ kind: "product", data: product })
                          }
                        >
                          {imgUrl ? (
                            <img
                              src={imgUrl}
                              alt={product.name}
                              className="flip-suggest-thumb"
                              onError={(e) => {
                                e.target.style.display = "none";
                              }}
                            />
                          ) : (
                            <div className="flip-suggest-thumb placeholder" />
                          )}
                          <div className="flip-suggest-body">
                            <div className="flip-suggest-name">
                              {highlightMatch(product.name, searchQuery)}
                            </div>
                            <div className="flip-suggest-meta">
                              <span className="flip-price">
                                ₹
                                {Number(product.price || 0).toLocaleString(
                                  "en-IN",
                                )}
                              </span>
                              {product.company && (
                                <span className="flip-brand">
                                  {highlightMatch(product.company, searchQuery)}
                                </span>
                              )}
                            </div>
                          </div>
                          <FiChevronRight className="flip-suggest-arrow" />
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Brands */}
                {suggestData.brands.length > 0 && (
                  <div className="flip-suggest-section">
                    <div className="flip-suggest-header">
                      <span>Brands</span>
                    </div>
                    {suggestData.brands.map((brand, i) => {
                      const flatIdx = flatSuggestions.findIndex(
                        (f) => f.kind === "brand" && f.data._id === brand._id,
                      );
                      return (
                        <button
                          type="button"
                          key={brand._id || i}
                          className={`flip-suggest-row ${
                            highlightedIndex === flatIdx ? "is-active" : ""
                          }`}
                          onMouseEnter={() => setHighlightedIndex(flatIdx)}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() =>
                            openSuggestion({ kind: "brand", data: brand })
                          }
                        >
                          <div className="flip-suggest-thumb brand">
                            {brand.logo ? (
                              <img src={brand.logo} alt={brand.name} />
                            ) : (
                              (brand.name || "B").charAt(0).toUpperCase()
                            )}
                          </div>
                          <div className="flip-suggest-body">
                            <div className="flip-suggest-name">
                              {highlightMatch(brand.name, searchQuery)}
                            </div>
                            <div className="flip-suggest-meta subtle">
                              Brand
                            </div>
                          </div>
                          <FiChevronRight className="flip-suggest-arrow" />
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Categories */}
                {suggestData.categories.length > 0 && (
                  <div className="flip-suggest-section">
                    <div className="flip-suggest-header">
                      <span>Categories</span>
                    </div>
                    {suggestData.categories.map((cat, i) => {
                      const flatIdx = flatSuggestions.findIndex(
                        (f) => f.kind === "category" && f.data._id === cat._id,
                      );
                      return (
                        <button
                          type="button"
                          key={cat._id || i}
                          className={`flip-suggest-row ${
                            highlightedIndex === flatIdx ? "is-active" : ""
                          }`}
                          onMouseEnter={() => setHighlightedIndex(flatIdx)}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() =>
                            openSuggestion({ kind: "category", data: cat })
                          }
                        >
                          <div className="flip-suggest-thumb brand">
                            {cat.image ? (
                              <img src={cat.image} alt={cat.name} />
                            ) : (
                              "C"
                            )}
                          </div>
                          <div className="flip-suggest-body">
                            <div className="flip-suggest-name">
                              {highlightMatch(cat.name, searchQuery)}
                            </div>
                            <div className="flip-suggest-meta subtle">
                              in Categories
                            </div>
                          </div>
                          <FiChevronRight className="flip-suggest-arrow" />
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Footer: See all */}
                <button
                  type="button"
                  className="flip-suggest-footer"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => goToFullSearch(searchQuery)}
                >
                  <span>
                    See all results for "<strong>{searchQuery}</strong>"
                  </span>
                  <FiArrowRight />
                </button>
              </div>
            )}

            {/* Empty state (only after typing 2+ chars and nothing found) */}
            {searchQuery.trim().length >= MIN_SEARCH_CHARS &&
              !suggestLoading &&
              suggestData.products.length === 0 &&
              suggestData.categories.length === 0 &&
              suggestData.brands.length === 0 &&
              suggestOpen && (
                <div className="flip-suggest-panel">
                  <div className="flip-suggest-empty">
                    No results found for "{searchQuery}"
                  </div>
                  <button
                    type="button"
                    className="flip-suggest-footer"
                    onClick={() => goToFullSearch(searchQuery)}
                  >
                    <span>Search anyway</span>
                    <FiArrowRight />
                  </button>
                </div>
              )}
          </div>

          {/* ACCOUNT, WISHLIST, CART */}
          <div className="native-actions-wrapper">
            {isLoggedIn ? (
              <Dropdown align="end" className="native-account-dropdown">
                <Dropdown.Toggle
                  as="button"
                  className="native-action-item native-account-btn"
                >
                  <div className="native-user-avatar">
                    {userInitial || "U"}
                  </div>
                  <span className="native-action-label">
                    {userName ? userName.split(" ")[0] : "Account"}
                  </span>
                </Dropdown.Toggle>

                <Dropdown.Menu className="native-user-menu">
                  <div className="native-user-menu-header">
                    <div className="user-name">{userName || "User"}</div>
                    {userEmail && (
                      <div className="user-email">{userEmail}</div>
                    )}
                  </div>
                  <Dropdown.Item
                    onClick={() => navigate("/orderhistory")}
                    className="user-menu-link"
                  >
                    <HiOutlineUser />
                    <span>My Profile & Orders</span>
                  </Dropdown.Item>
                  <Dropdown.Item
                    onClick={() => navigate("/wishlist")}
                    className="user-menu-link"
                  >
                    <HiOutlineHeart />
                    <span>My Wishlist ({wishlistCount})</span>
                  </Dropdown.Item>
                  <Dropdown.Divider />
                  <Dropdown.Item
                    onClick={handleLogout}
                    className="user-menu-link logout-link"
                    disabled={loggingOut}
                  >
                    <FiLogOut />
                    <span>{loggingOut ? "Logging out..." : "Logout"}</span>
                  </Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown>
            ) : (
              <NavLink to="/login" className="native-action-item">
                <HiOutlineUser className="native-action-icon" />
                <span className="native-action-label">Account</span>
              </NavLink>
            )}

            <NavLink to="/wishlist" className="native-action-item">
              <div className="native-action-icon-box">
                <HiOutlineHeart className="native-action-icon" />
                <span className="native-action-badge wishlist-badge">
                  {wishlistCount > 99 ? "99+" : wishlistCount}
                </span>
              </div>
              <span className="native-action-label">Wishlist</span>
            </NavLink>

            <NavLink to="/cart" className="native-action-item">
              <div className="native-action-icon-box">
                <FiShoppingCart className="native-action-icon" />
                <span className="native-action-badge cart-badge">
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              </div>
              <span className="native-action-label">Cart</span>
            </NavLink>
          </div>
        </Container>
      </div>

      {/* DESKTOP CATEGORY NAV */}
      <nav className="native-category-nav d-none d-lg-block">
        <Container className="native-category-nav-container">
          <div className="native-nav-categories-list">
            {loadingCategories ? (
              <div className="px-3 py-2 text-muted small">
                Loading categories...
              </div>
            ) : headerCategoryList.length === 0 ? (
              <div className="px-3 py-2 text-muted small">
                No categories available
              </div>
            ) : (
              headerCategoryList.map((cat, idx) => (
                <div
                  key={cat.categorySlug}
                  className="native-nav-category-item"
                  onMouseEnter={() => handleDropdownEnter(idx)}
                  onMouseLeave={handleDropdownLeave}
                >
                  <NavLink
                    to={`/category/${cat.categorySlug}`}
                    className="native-nav-category-link"
                  >
                    <span>{cat.title}</span>
                    <FiChevronDown className="native-nav-caret" />
                  </NavLink>

                  {activeDropdown === idx && (
                    <div
                      className="native-category-dropdown"
                      onMouseEnter={() => handleDropdownEnter(idx)}
                      onMouseLeave={handleDropdownLeave}
                    >
                      <div className="category-dropdown-header">
                        <span>{cat.title}</span>
                      </div>
                      <div className="category-dropdown-list">
                        {cat.loading ? (
                          <div className="px-3 py-2 text-muted small">
                            Loading...
                          </div>
                        ) : cat.subcategories.length > 0 ? (
                          cat.subcategories.map((sub, sIdx) => (
                            <NavLink
                              key={sIdx}
                              to={`/category/${cat.categorySlug}/${sub.slug}`}
                              className="category-dropdown-subitem"
                              onClick={() => setActiveDropdown(null)}
                            >
                              <span className="subitem-bullet">•</span>
                              <span>{sub.name}</span>
                            </NavLink>
                          ))
                        ) : (
                          <div className="px-3 py-2 text-muted small">
                            No sub-categories available
                          </div>
                        )}
                      </div>
                      <div className="category-dropdown-footer">
                        <NavLink
                          to={`/category/${cat.categorySlug}`}
                          className="category-dropdown-viewall"
                          onClick={() => setActiveDropdown(null)}
                        >
                          Explore all in {cat.title} →
                        </NavLink>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <div
            className="native-all-categories-wrapper"
            onMouseEnter={() => handleDropdownEnter("all")}
            onMouseLeave={handleDropdownLeave}
          >
            <button
              type="button"
              className={`native-all-categories-btn ${
                activeDropdown === "all" ? "active" : ""
              }`}
              onClick={() =>
                setActiveDropdown(activeDropdown === "all" ? null : "all")
              }
            >
              <span>All Categories</span>
              <FiChevronDown className="native-caret-icon" />
            </button>

            {activeDropdown === "all" && (
              <div
                className="native-mega-menu"
                onMouseEnter={() => handleDropdownEnter("all")}
                onMouseLeave={handleDropdownLeave}
              >
                <div className="mega-menu-inner">
                  <div className="mega-menu-categories-col">
                    {loadingCategories ? (
                      <div className="px-3 py-3 text-muted small">
                        Loading categories...
                      </div>
                    ) : allCategoryList.length === 0 ? (
                      <div className="px-3 py-3 text-muted small">
                        No categories available
                      </div>
                    ) : (
                      allCategoryList.map((cat, idx) => (
                        <div
                          key={cat.categorySlug}
                          className={`mega-cat-item ${
                            megaActiveCategory === idx ? "active" : ""
                          }`}
                          onMouseEnter={() => {
                            setMegaActiveCategory(idx);
                            fetchSubCategoriesForCategory(
                              cat.title,
                              cat.backendName,
                            );
                          }}
                        >
                          <NavLink
                            to={`/category/${cat.categorySlug}`}
                            className="mega-cat-link"
                            onClick={() => setActiveDropdown(null)}
                          >
                            <span>{cat.title}</span>
                            <FiChevronRight className="mega-arrow" />
                          </NavLink>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="mega-menu-subcategories-col">
                    {allCategoryList[megaActiveCategory] && (
                      <div className="mega-subcat-content">
                        <div className="mega-subcat-header">
                          <h4 className="mega-subcat-title">
                            {allCategoryList[megaActiveCategory].title}
                          </h4>
                          <NavLink
                            to={`/category/${allCategoryList[megaActiveCategory].categorySlug}`}
                            className="mega-view-all-link"
                            onClick={() => setActiveDropdown(null)}
                          >
                            View All{" "}
                            {allCategoryList[megaActiveCategory].title} →
                          </NavLink>
                        </div>

                        {allCategoryList[megaActiveCategory].loading ? (
                          <div className="text-muted small py-2">
                            Loading subcategories...
                          </div>
                        ) : allCategoryList[megaActiveCategory].subcategories
                            .length > 0 ? (
                          <div className="mega-subcat-grid">
                            {allCategoryList[
                              megaActiveCategory
                            ].subcategories.map((sub, sIdx) => (
                              <NavLink
                                key={sIdx}
                                to={`/category/${
                                  allCategoryList[megaActiveCategory]
                                    .categorySlug
                                }/${sub.slug}`}
                                className="mega-subcat-item"
                                onClick={() => setActiveDropdown(null)}
                              >
                                <span className="mega-bullet">•</span>
                                <span>{sub.name}</span>
                              </NavLink>
                            ))}
                          </div>
                        ) : (
                          <div className="text-muted small py-2">
                            No sub-categories available
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </Container>
      </nav>

      {/* MOBILE OFFCANVAS */}
      <Offcanvas
        show={showMobileMenu}
        onHide={() => setShowMobileMenu(false)}
        placement="start"
        className="native-mobile-drawer"
      >
        <Offcanvas.Header closeButton className="native-drawer-header">
          <Offcanvas.Title>
            <img
              src="/images/native.png"
              alt="Native 91"
              className="native-drawer-logo"
            />
          </Offcanvas.Title>
        </Offcanvas.Header>

        <Offcanvas.Body className="native-drawer-body">
          <div className="native-drawer-user-card">
            {isLoggedIn ? (
              <div className="drawer-user-info">
                <div className="native-user-avatar">{userInitial || "U"}</div>
                <div>
                  <div className="drawer-user-name">{userName || "User"}</div>
                  {userEmail && (
                    <small className="drawer-user-email">{userEmail}</small>
                  )}
                </div>
              </div>
            ) : (
              <NavLink
                to="/login"
                className="drawer-login-btn"
                onClick={() => setShowMobileMenu(false)}
              >
                <HiOutlineUser />
                <span>Login / Register</span>
              </NavLink>
            )}
          </div>

          <div className="native-drawer-categories">
            <div className="drawer-section-title">Shop by Category</div>

            {loadingCategories ? (
              <div className="px-3 py-3 text-muted small">
                Loading categories...
              </div>
            ) : allCategoryList.length === 0 ? (
              <div className="px-3 py-3 text-muted small">
                No categories available
              </div>
            ) : (
              <>
                {visibleMobileCategories.map((cat, idx) =>
                  renderMobileCategory(cat, idx),
                )}

                {remainingMobileCategories.length > 0 && (
                  <div className="drawer-all-categories-wrapper">
                    <button
                      type="button"
                      className="drawer-all-categories-btn"
                      onClick={() => {
                        setShowAllMobileCategories((prev) => !prev);
                        setMobileExpandedCat(null);
                      }}
                      aria-expanded={showAllMobileCategories}
                    >
                      <span>All Categories</span>
                      <FiChevronDown
                        className={`drawer-chevron ${
                          showAllMobileCategories ? "rotated" : ""
                        }`}
                      />
                    </button>

                    {showAllMobileCategories && (
                      <div className="drawer-all-categories-list">
                        {remainingMobileCategories.map((cat, idx) =>
                          renderMobileCategory(cat, idx + 6),
                        )}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          <div className="native-drawer-footer-links">
            {isLoggedIn && (
              <button
                type="button"
                className="drawer-logout-btn"
                onClick={() => {
                  setShowMobileMenu(false);
                  handleLogout();
                }}
                disabled={loggingOut}
              >
                <FiLogOut />
                <span>{loggingOut ? "Logging out..." : "Logout"}</span>
              </button>
            )}
          </div>
        </Offcanvas.Body>
      </Offcanvas>

      {/* 🆕 AI ASSISTANT FLOATING CHAT */}
      <button
        type="button"
        className="ai-fab"
        onClick={() => setAiOpen((v) => !v)}
        aria-label="Open AI assistant"
        title="Ask Native91 AI"
      >
        {aiOpen ? <FiX /> : "🤖"}
      </button>

      {aiOpen && (
        <div className="ai-panel">
          <div className="ai-panel-header">
            <span>Native91 AI Assistant</span>
            <button
              type="button"
              className="ai-panel-close"
              onClick={() => setAiOpen(false)}
              aria-label="Close"
            >
              <FiX />
            </button>
          </div>

          <div className="ai-panel-body" ref={aiScrollRef}>
            {aiMessages.length === 0 && (
              <div className="ai-empty">
                Hi 👋 Ask me anything — products, categories, shipping, returns.
              </div>
            )}
            {aiMessages.map((m, i) => (
              <div
                key={i}
                className={`ai-msg ${m.role === "user" ? "user" : "bot"}`}
              >
                {/* 🆕 USE REACT MARKDOWN FOR BOT TO RENDER IMAGES AND LINKS */}
                {m.role === "user" ? (
                  m.text
                ) : (
                  <ReactMarkdown>{m.text}</ReactMarkdown>
                )}
              </div>
            ))}
            {aiLoading && (
              <div className="ai-msg bot typing">
                <Spinner animation="border" size="sm" /> thinking...
              </div>
            )}
          </div>

          <form className="ai-panel-input" onSubmit={sendAiMessage}>
            <input
              type="text"
              placeholder="Type your question..."
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              disabled={aiLoading}
            />
            <button type="submit" disabled={aiLoading || !aiInput.trim()}>
              <FiArrowRight />
            </button>
          </form>
        </div>
      )}
    </header>
  );
};

export default Header;
