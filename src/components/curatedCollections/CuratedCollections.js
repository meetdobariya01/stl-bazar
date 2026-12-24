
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

            {/* <NavLink to="/category/All" className="section-text-link">
              Explore All Collections →
            </NavLink> */}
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



// import React from "react";
// import { Container } from "react-bootstrap";
// import { NavLink, useNavigate } from "react-router-dom";
// import { createSlug } from "../../utils/slugUtils";
// import "./CuratedCollections.css";

// // Monthly collections
// const MONTHLY_COLLECTIONS = {
//   0: {
//     heading: "New Year, New Beginnings",
//     description: "Start the year with thoughtfully curated essentials.",
//     products: [
//       {
//         title: "New Year Edit",
//         subtitle: "Fresh beginnings, beautiful choices.",
//         slug: "handmade-home-decor",
//         productName: "love-in-bloom",
//         image: "https://api-vendor.native91.com/uploads/1788249733591-595002567.jpeg",
//       },
//       {
//         title: "Winter Style",
//         subtitle: "Style that feels as good as it looks.",
//         slug: "ethnic-fashion",
//         productName: "crimson-flora-suzani-jacket",
//         image: "https://api-vendor.native91.com/uploads/1790862439976-996185474.webp",
//       },
//       {
//         title: "Everyday Luxury",
//         subtitle: "Little things that make life special.",
//         slug: "ethnic-fashion",
//         productName: "copper-gold-tissue-saree-with-stitched-full-sleeve-zardozi-work-blouse",
//         image: "https://api-vendor.native91.com/uploads/1791518976801-571499111.jpeg",
//       },
//     ],
//   },

//   1: {
//     heading: "Made With Love",
//     description: "Celebrate love with meaningful gifts and handcrafted treasures.",
//     products: [
//       // Add February products here
//     ],
//   },

//   2: {
//     heading: "Celebrate Spring",
//     description: "Discover fresh styles and handcrafted favourites.",
//     products: [],
//   },

//   3: {
//     heading: "Summer Is Calling",
//     description: "Explore thoughtfully selected summer essentials.",
//     products: [],
//   },

//   4: {
//     heading: "A Mother's Love",
//     description: "Beautiful finds for the most special people.",
//     products: [],
//   },

//   5: {
//     heading: "Monsoon Edit",
//     description: "Bring warmth and charm to your everyday moments.",
//     products: [],
//   },

//   6: {
//     heading: "Monsoon Essentials",
//     description: "Discover unique picks for the rainy season.",
//     products: [],
//   },

//   7: {
//     heading: "The Indian Edit",
//     description: "Celebrate Indian craftsmanship and heritage.",
//     products: [],
//   },

//   8: {
//     heading: "Festive Beginnings",
//     description: "Get ready for a season full of celebrations.",
//     products: [],
//   },

//   9: {
//     heading: "Diwali Gifting Edit",
//     description: "Thoughtful gifts, timeless traditions.",
//     products: [],
//   },

//   10: {
//     heading: "The Wedding Edit",
//     description: "Standout style for every celebration.",
//     products: [],
//   },

//   11: {
//     heading: "Christmas Gifting Edit",
//     description: "Thoughtful gifts, wrapped in magic.",
//     products: [
//       {
//         title: "Christmas Gifting",
//         subtitle: "Make every moment memorable.",
//         slug: "handmade-home-decor",
//         productName: "love-in-bloom",
//         image: "https://api-vendor.native91.com/uploads/1788249733591-595002567.jpeg",
//       },
//       {
//         title: "Indian Wedding Edit",
//         subtitle: "Standout style for every celebration.",
//         slug: "ethnic-fashion",
//         productName: "copper-gold-tissue-saree-with-stitched-full-sleeve-zardozi-work-blouse",
//         image: "https://api-vendor.native91.com/uploads/1791518976801-571499111.jpeg",
//       },
//       {
//         title: "Winter Is Here",
//         subtitle: "Cozy layers for cooler days.",
//         slug: "ethnic-fashion",
//         productName: "crimson-flora-suzani-jacket",
//         image: "https://api-vendor.native91.com/uploads/1790862439976-996185474.webp",
//       },
//     ],
//   },
// };

// const MONTH_NAMES = [
//   "January", "February", "March", "April",
//   "May", "June", "July", "August",
//   "September", "October", "November", "December",
// ];

// const CuratedCollections = () => {
//   const navigate = useNavigate();

//   // Automatically detect current month
//   const currentMonth = new Date().getMonth();

//   const currentCollection = MONTHLY_COLLECTIONS[currentMonth];

//   // Fallback to December products if a month has no products configured
//   const displayProducts =
//     currentCollection.products.length > 0
//       ? currentCollection.products
//       : MONTHLY_COLLECTIONS[11].products;

//   const handleBuyNow = (e, productName) => {
//     e.stopPropagation();
//     navigate(`/product/${createSlug(productName)}`);
//   };

//   const handleCardKeyDown = (e, slug) => {
//     if (e.key === "Enter" || e.key === " ") {
//       e.preventDefault();
//       navigate(`/category/${slug}`);
//     }
//   };

//   return (
//     <section className="home-curated-section">
//       <Container>
//         <div className="home-split-layout">

//           {/* Left Introduction */}
//           <div className="home-section-intro">
//             <span className="section-eyebrow">
//               {MONTH_NAMES[currentMonth].toUpperCase()} EDIT
//             </span>

//             <h2 className="section-serif-heading">
//               {currentCollection.heading}
//             </h2>

//             <p className="section-intro-desc">
//               {currentCollection.description}
//             </p>

//             <NavLink
//               to="/category/All"
//               className="section-text-link"
//             >
//               Explore All Collections →
//             </NavLink>
//           </div>

//           {/* Collection Cards */}
//           <div className="curated-cards-grid">
//             {displayProducts.map((col) => (
//               <div
//                 key={col.title}
//                 className="curated-edit-card"
//                 onClick={() =>
//                   navigate(`/category/${col.slug}`)
//                 }
//                 role="button"
//                 tabIndex={0}
//                 onKeyDown={(e) =>
//                   handleCardKeyDown(e, col.slug)
//                 }
//                 aria-label={`Explore ${col.title}`}
//               >
//                 <img
//                   src={col.image}
//                   alt={col.title}
//                   className="curated-edit-img"
//                   loading="lazy"
//                 />

//                 <div className="curated-edit-overlay" />

//                 <div className="curated-edit-content">
//                   <h3>{col.title}</h3>

//                   <p>{col.subtitle}</p>

//                   <button
//                     type="button"
//                     className="curated-edit-link"
//                     onClick={(e) =>
//                       handleBuyNow(e, col.productName)
//                     }
//                   >
//                     Buy Now →
//                   </button>
//                 </div>
//               </div>
//             ))}
//           </div>

//         </div>
//       </Container>
//     </section>
//   );
// };

// export default CuratedCollections;
