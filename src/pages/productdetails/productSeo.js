// src/productSeo.js
// Auto-generated product SEO mapping.
// Key   = product URL path (must match the `slug` used in Productdetails.js)
// Value = { title, description }

export const PRODUCT_SEO = {
  "/product/vita-blush": {
    title: "Vita Blush Collagen Smoothie - Buy Online | Native91",
    description:
      "Shop Vita Blush Collagen Smoothie by Nuravia online for ₹200. Quick, healthy smoothie blend for busy days. Order today on Native91 – delivery across India.",
  },

  // ─────────────────────────────────────────────────────────────
  // PASTE THE REMAINING 215 ENTRIES BELOW IN THIS EXACT FORMAT:
  //
  // "/product/your-product-slug": {
  //   title: "Your Meta Title | Native91",
  //   description: "Your meta description here...",
  // },
  // ─────────────────────────────────────────────────────────────
};

// Safe lookup helper with slug normalization
export function getProductSeo(slug) {
  if (!slug) return undefined;
  const clean = String(slug).replace(/^\/+|\/+$/g, "");
  return (
    PRODUCT_SEO[`/product/${clean}`] ||
    PRODUCT_SEO[`/product/${clean.toLowerCase()}`]
  );
}

export default PRODUCT_SEO;

