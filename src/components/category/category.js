// // // CategoriesSection.js - Updated version
// // import React, { useEffect, useState } from "react";
// // import { Container, Row, Col, Spinner } from "react-bootstrap";
// // import { motion } from "framer-motion";
// // import { useNavigate } from "react-router-dom";
// // import axios from "axios";
// // import "./category.css";

// // const API_URL = process.env.REACT_APP_API_URL;
// // const ADMIN_BACKEND_URL = "https://api-admin.native91.com";

// // const CategoriesSection = () => {
// //   const [categories, setCategories] = useState([]);
// //   const [loading, setLoading] = useState(true);
// //   const [error, setError] = useState(null); 
// //   const navigate = useNavigate();

// //   useEffect(() => {
// //     fetchCategories();
// //   }, []);

// //   const fetchCategories = async () => {
// //     try {
// //       setLoading(true);
// //       const response = await axios.get(`${API_URL}/categories`, {
// //         params: {
// //           _t: Date.now(), // This ensures fresh data every time
// //         },
// //       });
// //       console.log("Categories from API:", response.data);

// //       // Handle both response formats
// //       let categoriesData = [];
// //       if (response.data.success && Array.isArray(response.data.categories)) {
// //         categoriesData = response.data.categories;
// //       } else if (Array.isArray(response.data)) {
// //         categoriesData = response.data;
// //       } else if (
// //         response.data.categories &&
// //         Array.isArray(response.data.categories)
// //       ) {
// //         categoriesData = response.data.categories;
// //       } else {
// //         categoriesData = response.data || [];
// //       }

// //       setCategories(categoriesData);
// //       setError(null);
// //     } catch (error) {
// //       console.error("Error fetching categories:", error);
// //       setError("Failed to load categories");
// //       setCategories([]);
// //     } finally {
// //       setLoading(false);
// //     }
// //   };

// //   const handleCategoryClick = (categoryName) => {
// //     navigate(`/category/${encodeURIComponent(categoryName)}`);
// //   };

// //   // ✅ FIXED: Get correct image URL from admin backend
// //   const getImageUrl = (imagePath) => {
// //     if (!imagePath) return null;

// //     // If it's already a full URL
// //     if (imagePath.startsWith("http://") || imagePath.startsWith("https://")) {
// //       return imagePath;
// //     }

// //     // If it starts with /images/categories/ (stored by admin)
// //     if (imagePath.startsWith("/images/categories/")) {
// //       // return `${ADMIN_BACKEND_URL}${imagePath}`;
// //       return `${ADMIN_BACKEND_URL}${imagePath}`;
// //     }

// //     // If it's just a filename
// //     if (!imagePath.startsWith("/")) {
// //       return `${ADMIN_BACKEND_URL}/images/categories/${imagePath}`;
// //     }

// //     // Default fallback
// //     return `${imagePath}`;
// //   };

// //   if (loading) {
// //     return (
// //       <section className="category-section">
// //         <Container>
// //           <div className="category-heading text-start mb-5">
// //             <span>POPULAR CATEGORIES</span>
// //             <h2>Shop By Category</h2>
// //             <p>Explore premium collections for your modern lifestyle.</p>
// //           </div>
// //           <div className="text-center py-5">
// //             <Spinner animation="border" variant="primary" />
// //             <p className="mt-3">Loading categories...</p>
// //           </div>
// //         </Container>
// //       </section>
// //     );
// //   }

// //   if (error) {
// //     return (
// //       <section className="category-section">
// //         <Container>
// //           <div className="category-heading text-start mb-5">
// //             <span>POPULAR CATEGORIES</span>
// //             <h2>Shop By Category</h2>
// //             <p>Explore premium collections for your modern lifestyle.</p>
// //           </div>
// //           <div className="text-center py-5 text-danger">
// //             <p>{error}</p>
// //             <button className="btn btn-primary" onClick={fetchCategories}>
// //               Try Again
// //             </button>
// //           </div>
// //         </Container>
// //       </section>
// //     );
// //   }

// //   return (
// //     <Row className="g-4 justify-content-center container mx-auto lexend mt-2">
// //       <div className="category-heading text-start mt-5">
// //         <span>POPULAR CATEGORIES</span>
// //         <h2 className="funnel-sans category-title">Explore Our World</h2>
// //         {/* <p>Explore premium collections for your modern lifestyle.</p> */}
// //       </div>
// //       {categories.map((category, index) => {
// //         const imageUrl = getImageUrl(category.image);

// //         return (
// //           <Col lg={2} md={3} sm={3} xs={3} key={category._id || index} className="p-1">
// //             <motion.div
// //               className="premium-category-card"
// //               initial={{ opacity: 0, y: 40 }}
// //               whileInView={{ opacity: 1, y: 0 }}
// //               transition={{ duration: 0.5, delay: index * 0.08 }}
// //               whileHover={{
// //                 y: -10,
// //                 scale: 1.03,
// //               }}
// //               onClick={() => handleCategoryClick(category.name)}
// //             >
// //               <div className="premium-category-image">  
// //                 <img
// //                   src={imageUrl}
// //                   alt={category.name}
// //                   className="category-image"
// //                 />
// //               </div>

// //               <div className="premium-category-content">
// //                 <h5>{category.name}</h5>
// //                 {/* <span>Explore Collection</span> */}
// //               </div>
// //             </motion.div>
// //           </Col>
// //         );
// //       })}
// //     </Row>
// //   );
// // };

// // export default CategoriesSection;

// import React, { useEffect, useState, useRef } from "react";
// import { Container } from "react-bootstrap";
// import { NavLink } from "react-router-dom";
// import axios from "axios";
// import { createSlug } from "../../utils/slugUtils";
// import "./category.css";

// const API_URL =
//   process.env.REACT_APP_API_URL || "https://api.native91.com/api";
// const ADMIN_BACKEND_URL = "https://api-admin.native91.com";

// const FALLBACK_CATEGORIES = [
//   {
//     _id: "cat-1",
//     name: "Ethnic Fashion",
//     slug: "ethnic-fashion",
//     image: "/images/navaratri-edits.webp",
//   },
//   {
//     _id: "cat-2",
//     name: "Jewelry & Accessories",
//     slug: "jewellery-accessories",
//     image: "/images/Category/jewellery.png",
//   },
//   {
//     _id: "cat-3",
//     name: "Beauty & Wellness",
//     slug: "beauty-wellness",
//     image: "/images/Category/Natural_Skin_Care.webp",
//   },
//   {
//     _id: "cat-4",
//     name: "Handmade Home Decor",
//     slug: "handmade-home-decor",
//     image: "/images/Category/Handmade.webp",
//   },
//   {
//     _id: "cat-5",
//     name: "Organic Food",
//     slug: "organic-food-healthy-snacks",
//     image: "/images/Category/Organic-Food.webp",
//   },
//   {
//     _id: "cat-6",
//     name: "Sustainable Lifestyle",
//     slug: "sustainable-lifestyle",
//     image: "/images/Category/lifestyle.webp",
//   },
//   {
//     _id: "cat-7",
//     name: "Gift & Hampers",
//     slug: "gifts-hampers",
//     image: "/images/Category/Gifting.webp",
//   },
//   {
//     _id: "cat-8",
//     name: "Pet Care",
//     slug: "pet-care",
//     image: "/images/Category/pet-care.png",
//   },
//   {
//     _id: "cat-9",
//     name: "Kids fashion & Toys",
//     slug: "kids-fashion-toys",
//     image: "/images/storycontent.webp",
//   },
//   {
//     _id: "cat-10",
//     name: "Desk Essentials",
//     slug: "desk-essentials",
//     image: "/images/storycontent3.webp",
//   },
// ];

// const getImageUrl = (imagePath, name) => {
//   if (imagePath) {
//     if (imagePath.startsWith("http://") || imagePath.startsWith("https://")) {
//       return imagePath;
//     }
//     if (imagePath.startsWith("/images/categories/")) {
//       return `${ADMIN_BACKEND_URL}${imagePath}`;
//     }
//     if (imagePath.startsWith("/images/")) {
//       return imagePath;
//     }
//     return `${ADMIN_BACKEND_URL}/images/categories/${imagePath}`;
//   }
//   const match = FALLBACK_CATEGORIES.find(
//     (c) =>
//       c.name.toLowerCase() === String(name || "").toLowerCase() ||
//       c.slug === createSlug(name)
//   );
//   return match ? match.image : "/images/navaratri-edits.webp";
// };

// const CategoriesSection = () => {
//   const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
//   const archTrackRef = useRef(null);
//   const archDragState = useRef({
//     isDown: false,
//     startX: 0,
//     scrollLeft: 0,
//     hasMoved: false,
//   });

//   useEffect(() => {
//     let mounted = true;
//     const fetchCategories = async () => {
//       try {
//         const response = await axios.get(`${API_URL}/categories`, {
//           params: { _t: Date.now() },
//           timeout: 5000,
//         });

//         let categoriesData = [];
//         if (
//           response.data?.success &&
//           Array.isArray(response.data.categories)
//         ) {
//           categoriesData = response.data.categories;
//         } else if (Array.isArray(response.data)) {
//           categoriesData = response.data;
//         } else if (Array.isArray(response.data?.categories)) {
//           categoriesData = response.data.categories;
//         }

//         const active = categoriesData.filter((cat) => {
//           const name = String(cat.name || "").trim().toLowerCase();
//           return (!cat.status || cat.status === "active") && name && name !== "all";
//         });

//         if (mounted && active.length > 0) {
//           setCategories(active);
//         }
//       } catch (error) {
//         // Fallback categories remain rendered if API is unreachable
//       }
//     };

//     fetchCategories();
//     return () => {
//       mounted = false;
//     };
//   }, []);

//   const handleArchMouseDown = (e) => {
//     const track = archTrackRef.current;
//     if (!track) return;
//     archDragState.current = {
//       isDown: true,
//       startX: e.pageX - track.offsetLeft,
//       scrollLeft: track.scrollLeft,
//       hasMoved: false,
//     };
//   };

//   const handleArchMouseMove = (e) => {
//     const track = archTrackRef.current;
//     if (!archDragState.current.isDown || !track) return;
//     e.preventDefault();
//     const x = e.pageX - track.offsetLeft;
//     const walk = x - archDragState.current.startX;
//     if (Math.abs(walk) > 6) {
//       archDragState.current.hasMoved = true;
//     }
//     track.scrollLeft = archDragState.current.scrollLeft - walk * 1.3;
//   };

//   const handleArchMouseEnd = () => {
//     if (!archDragState.current.isDown) return;
//     archDragState.current.isDown = false;
//     setTimeout(() => {
//       archDragState.current.hasMoved = false;
//     }, 0);
//   };

//   return (
//     <section className="home-arch-categories">
//       <Container fluid className="arch-section-container">
//         <div className="arch-categories-wrapper">
//           <div
//             ref={archTrackRef}
//             className="arch-categories-grid"
//             onMouseDown={handleArchMouseDown}
//             onMouseMove={handleArchMouseMove}
//             onMouseUp={handleArchMouseEnd}
//             onMouseLeave={handleArchMouseEnd}
//           >
//             {categories.map((cat) => {
//               const title = cat.name || cat.title;
//               const slug = cat.slug || createSlug(title);
//               return (
//                 <NavLink
//                   key={cat._id || slug}
//                   to={`/category/${slug}`}
//                   className="arch-category-card"
//                   draggable={false}
//                   onClick={(e) => {
//                     if (archDragState.current.hasMoved) {
//                       e.preventDefault();
//                     }
//                   }}
//                 >
//                   <div className="arch-image-frame">
//                     <img
//                       src={getImageUrl(cat.image, title)}
//                       alt={title}
//                       loading="lazy"
//                       draggable={false}
//                     />
//                   </div>
//                   <span className="arch-category-label">{title}</span>
//                 </NavLink>
//               );
//             })}
//           </div>
//         </div>
//       </Container>
//     </section>
//   );
// };

// export default CategoriesSection;


import React, { useEffect, useState, useRef } from "react";
import { Container } from "react-bootstrap";
import { NavLink } from "react-router-dom";
import axios from "axios";
import { createSlug } from "../../utils/slugUtils"; 
import "./category.css";

// ✅ API URLs
const API_URL = process.env.REACT_APP_API_URL || "https://api.native91.com/api";
const ADMIN_BACKEND_URL = "https://api-admin.native91.com";

// ✅ Image URL logic (Removed fallback logic)
const getImageUrl = (imagePath) => {
  if (!imagePath) return null; // No image? Return null.

  if (imagePath.startsWith("http://") || imagePath.startsWith("https://")) {
    return imagePath;
  }
  if (imagePath.startsWith("/images/categories/")) {
    return `${ADMIN_BACKEND_URL}${imagePath}`;
  }
  if (imagePath.startsWith("/images/")) {
    return imagePath;
  }
  // If it's just a filename
  if (!imagePath.startsWith("/")) {
    return `${ADMIN_BACKEND_URL}/images/categories/${imagePath}`;
  }
  return `${ADMIN_BACKEND_URL}${imagePath}`;
};

const CategoriesSection = () => {
  // ✅ Start with an empty array instead of fallback categories
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const archTrackRef = useRef(null);

  // Drag state for the arch scroll
  const archDragState = useRef({
    isDown: false,
    startX: 0,
    scrollLeft: 0,
    hasMoved: false,
  });

  // ✅ Fetch categories directly from DB
  useEffect(() => {
    let mounted = true;
    const fetchCategories = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`${API_URL}/categories`, {
          params: { _t: Date.now() },
          timeout: 5000,
        });

        // Handle response formats
        let categoriesData = [];
        if (response.data?.success && Array.isArray(response.data.categories)) {
          categoriesData = response.data.categories;
        } else if (Array.isArray(response.data)) {
          categoriesData = response.data;
        } else if (Array.isArray(response.data?.categories)) {
          categoriesData = response.data.categories;
        }

        // Filter active categories
        const active = categoriesData.filter((cat) => {
          const name = String(cat.name || "").trim().toLowerCase();
          return (!cat.status || cat.status === "active") && name && name !== "all";
        });

        if (mounted) {
          setCategories(active);
        }
      } catch (error) {
        console.error("Error fetching categories:", error);
        if (mounted) {
          setCategories([]);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchCategories();
    return () => {
      mounted = false;
    };
  }, []);

  // Drag handlers
  const handleArchMouseDown = (e) => {
    const track = archTrackRef.current;
    if (!track) return;
    archDragState.current = {
      isDown: true,
      startX: e.pageX - track.offsetLeft,
      scrollLeft: track.scrollLeft,
      hasMoved: false,
    };
  };

  const handleArchMouseMove = (e) => {
    const track = archTrackRef.current;
    if (!archDragState.current.isDown || !track) return;
    e.preventDefault();
    const x = e.pageX - track.offsetLeft;
    const walk = x - archDragState.current.startX;
    if (Math.abs(walk) > 6) {
      archDragState.current.hasMoved = true;
    }
    track.scrollLeft = archDragState.current.scrollLeft - walk * 1.3;
  };

  const handleArchMouseEnd = () => {
    if (!archDragState.current.isDown) return;
    archDragState.current.isDown = false;
    setTimeout(() => {
      archDragState.current.hasMoved = false;
    }, 0);
  };

  // ✅ Don't render the section at all if loading is done and there are no categories
  if (!loading && categories.length === 0) {
    return null; 
    // Or if you want to show a message:
    // return <div className="text-center py-4">No categories found.</div>;
  }

  return (
    <section className="home-arch-categories">
      <Container fluid className="arch-section-container">
        <div className="arch-categories-wrapper">
          <div
            ref={archTrackRef}
            className="arch-categories-grid"
            onMouseDown={handleArchMouseDown}
            onMouseMove={handleArchMouseMove}
            onMouseUp={handleArchMouseEnd}
            onMouseLeave={handleArchMouseEnd}
          >
            {categories.map((cat, index) => {
              const title = cat.name || cat.title;
              const slug = cat.slug || createSlug(title);
              const imageUrl = getImageUrl(cat.image);

              return (
                <NavLink
                  key={cat._id || slug || index}
                  to={`/category/${encodeURIComponent(slug)}`}
                  className="arch-category-card"
                  draggable={false}
                  onClick={(e) => {
                    if (archDragState.current.hasMoved) {
                      e.preventDefault();
                    }
                  }}
                >
                  <div className="arch-image-frame">
                    {/* Only show image if imageUrl exists */}
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={title}
                        loading="lazy"
                        draggable={false}
                      />
                    ) : (
                      <div style={{ padding: '20px', textAlign: 'center', color: '#999' }}>
                        No Image
                      </div>
                    )}
                  </div>
                  <span className="arch-category-label">{title}</span>
                </NavLink>
              );
            })}
          </div>
        </div>
      </Container>
    </section>
  );
};

export default CategoriesSection;