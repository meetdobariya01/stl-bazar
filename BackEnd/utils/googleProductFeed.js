// BackEnd/utils/googleProductFeed.js
// Generates Google Merchant Center RSS 2.0 XML from Native91 Product docs.
// Field mapping verified against BackEnd/Router/routerproduct.js

const VENDOR_IMAGE_BASE = "https://api-vendor.native91.com";
const ADMIN_IMAGE_BASE  = "https://api-admin.native91.com";
const SITE_BASE         = "https://native91.com";

// --- XML escaping ---
function xmlEsc(v) {
  if (v === null || v === undefined) return "";
  return String(v)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// --- Strip HTML tags + decode common entities from descriptions ---
function stripHtml(input) {
  if (!input) return "";
  let s = String(input);
  // Replace block-level tags with spaces so words don't glue together
  s = s.replace(/<\s*(br|\/p|\/div|\/li)\s*\/?>/gi, " ");
  // Remove all remaining tags
  s = s.replace(/<[^>]*>/g, "");
  // Decode common entities
  s = s
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
  // Collapse whitespace
  return s.replace(/\s+/g, " ").trim();
}

// --- Same logic as routerproduct.js getFullImageUrl ---
function getFullImageUrl(image) {
  if (!image) return "";
  let img = image;
  if (Array.isArray(img)) img = img[0];
  if (!img || typeof img !== "string") return "";
  const imgStr = String(img).trim();
  if (!imgStr) return "";
  if (imgStr.startsWith("http://") || imgStr.startsWith("https://")) return imgStr;
  if (imgStr.startsWith("/uploads") || imgStr.startsWith("/public"))
    return `${VENDOR_IMAGE_BASE}${imgStr}`;
  if (imgStr.startsWith("/images")) return `${ADMIN_IMAGE_BASE}${imgStr}`;
  if (!imgStr.startsWith("/")) return `${VENDOR_IMAGE_BASE}/uploads/${imgStr}`;
  return `${VENDOR_IMAGE_BASE}${imgStr}`;
}

// --- Collect all product images into a clean array of absolute HTTPS URLs ---
function collectImages(product) {
  const out = [];
  const raw = product.image;
  if (Array.isArray(raw)) {
    raw.forEach((i) => {
      const u = getFullImageUrl(i);
      if (u) out.push(u);
    });
  } else if (typeof raw === "string" && raw.trim()) {
    const u = getFullImageUrl(raw);
    if (u) out.push(u);
  }
  return [...new Set(out)];
}

// --- Effective stock: mirrors your formatProduct logic ---
function effectiveStock(product) {
  const topStock =
    typeof product.stockQuantity === "number"
      ? product.stockQuantity
      : typeof product.stock === "number"
      ? product.stock
      : 0;
  const reserved = product.reservedStock || 0;
  let top = Math.max(0, topStock - reserved);

  // If top-level stock is 0 but variants have stock, sum them
  if (top === 0 && Array.isArray(product.variants) && product.variants.length) {
    top = product.variants.reduce(
      (sum, v) => sum + Math.max(0, (v.stock || 0) - (v.reservedStock || 0)),
      0
    );
  }
  return top;
}

// --- Product link (OPTION A: use _id) ---
// If you chose B (slug from name), swap to:
//   const slug = (product.name||"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
//   return `${SITE_BASE}/product/${slug}`;
function productLink(product) {
  return `${SITE_BASE}/product/${product._id.toString()}`;
}

// --- One <item> block ---
function buildItem(product) {
  const images   = collectImages(product);
  if (images.length === 0) return ""; // skip products with no valid image

  const id          = product.sku && String(product.sku).trim()
                        ? String(product.sku).trim()
                        : product._id.toString();
  const title       = product.name || product.ProductName || "Unnamed Product";
  const description = stripHtml(product.description) || title;
  const link        = productLink(product);
  const priceNum    = Number(product.price || 0);
  if (!Number.isFinite(priceNum) || priceNum <= 0) return ""; // skip invalid price

  const priceStr    = `${priceNum.toFixed(2)} INR`;
  const stock       = effectiveStock(product);
  const availability = stock > 0 ? "in_stock" : "out_of_stock";
  const brand       = product.company || "Native91";
  const productType = product.category || "";
  const gtin        = product.gtin ? String(product.gtin).trim() : "";
  const mpn         = product.mpn  ? String(product.mpn).trim()  : "";
  const identifierExists = gtin || mpn ? "yes" : "no";

  const extraImages = images
    .slice(1, 11) // Google allows up to 10 additional
    .map((u) => `      <g:additional_image_link>${xmlEsc(u)}</g:additional_image_link>`)
    .join("\n");

  return `
    <item>
      <g:id>${xmlEsc(id)}</g:id>
      <g:title>${xmlEsc(title)}</g:title>
      <g:description>${xmlEsc(description)}</g:description>
      <g:link>${xmlEsc(link)}</g:link>
      <g:image_link>${xmlEsc(images[0])}</g:image_link>
${extraImages ? extraImages + "\n" : ""}      <g:price>${xmlEsc(priceStr)}</g:price>
      <g:availability>${availability}</g:availability>
      <g:brand>${xmlEsc(brand)}</g:brand>
      <g:condition>new</g:condition>
      <g:identifier_exists>${identifierExists}</g:identifier_exists>
${gtin ? `      <g:gtin>${xmlEsc(gtin)}</g:gtin>\n` : ""}${mpn ? `      <g:mpn>${xmlEsc(mpn)}</g:mpn>\n` : ""}      <g:product_type>${xmlEsc(productType)}</g:product_type>
    </item>`;
}

// --- Full RSS document ---
function buildRssXml({ title, description, products }) {
  const items = products.map(buildItem).filter(Boolean).join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>${xmlEsc(title)}</title>
    <link>${SITE_BASE}</link>
    <description>${xmlEsc(description)}</description>
${items}
  </channel>
</rss>`;
}

module.exports = {
  buildRssXml,
  buildItem,
  stripHtml,
  getFullImageUrl,
  effectiveStock,
};
