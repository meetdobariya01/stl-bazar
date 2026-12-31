// BackEnd/utils/googleProductFeed.js
// Generates Google Merchant Center RSS 2.0 XML from Native91 Product docs.

const VENDOR_IMAGE_BASE = "https://api-vendor.native91.com";
const ADMIN_IMAGE_BASE = "https://api-admin.native91.com";
const SITE_BASE = "https://native91.com";

// ---------------- XML escaping ----------------
function xmlEsc(v) {
  if (v === null || v === undefined) return "";
  return String(v)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// ---------------- Strip HTML / entities from descriptions ----------------
function stripHtml(input) {
  if (!input) return "";
  let s = String(input);
  s = s.replace(/<\s*(br|\/p|\/div|\/li)\s*\/?>/gi, " ");
  s = s.replace(/<[^>]*>/g, "");
  s = s
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
  return s.replace(/\s+/g, " ").trim();
}

// ---------------- Image URL resolution ----------------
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

// ---------------- Effective stock ----------------
function effectiveStock(product) {
  const topStock =
    typeof product.stockQuantity === "number"
      ? product.stockQuantity
      : typeof product.stock === "number"
      ? product.stock
      : 0;
  const reserved = product.reservedStock || 0;
  let top = Math.max(0, topStock - reserved);

  if (top === 0 && Array.isArray(product.variants) && product.variants.length) {
    top = product.variants.reduce(
      (sum, v) => sum + Math.max(0, (v.stock || 0) - (v.reservedStock || 0)),
      0
    );
  }
  return top;
}

// ---------------- Slug + link ----------------
function productSlug(product) {
  const base = product.name || product.ProductName || product._id.toString();
  return String(base)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function productLink(product) {
  return `${SITE_BASE}/product/${productSlug(product)}`;
}

// ---------------- Google category mapping ----------------
const CATEGORY_TO_GOOGLE = {
  "organic food": "Food, Beverages & Tobacco > Food Items",
  "healthy snacks": "Food, Beverages & Tobacco > Food Items",
  "handmade home decor": "Home & Garden > Decor",
  "home decor": "Home & Garden > Decor",
  "jewellery": "Apparel & Accessories > Jewelry",
  "jewelry": "Apparel & Accessories > Jewelry",
  "gifts & hampers": "Home & Garden > Decor",
  "gifts and hampers": "Home & Garden > Decor",
  "beauty & wellness": "Health & Beauty > Personal Care",
  "beauty and wellness": "Health & Beauty > Personal Care",
  "kids fashion & toys": "Baby & Toddler > Toys",
  "kids fashion and toys": "Baby & Toddler > Toys",
  "sustainable lifestyle": "Home & Garden > Household Supplies",
};

function guessGoogleCategory(category = "") {
  const key = String(category).toLowerCase().trim();
  for (const [k, v] of Object.entries(CATEGORY_TO_GOOGLE)) {
    if (key.includes(k)) return v;
  }
  return "";
}

function normalizeProductType(t = "") {
  return String(t).replace(/jewelry/gi, "Jewellery");
}

// ---------------- Description fallback ----------------
function baseDescription(product) {
  const title = product.name || product.ProductName || "Product";
  const brand = product.company || "Native91";
  const desc = stripHtml(product.description);
  if (desc && desc.length >= 80) return desc;
  return `${title} from ${brand}. Handcrafted and curated on Native91. ${desc || ""}`.trim();
}

// ---------------- Shipping ----------------
function shippingXml() {
  return `      <g:shipping><g:country>IN</g:country><g:service>Standard</g:service><g:price>0.00 INR</g:price></g:shipping>`;
}

// ---------------- Single item builder ----------------
function buildSingleItem({
  id,
  groupId,
  title,
  description,
  link,
  images,
  price,
  stock,
  brand,
  productType,
  googleCategory,
  color,
  size,
}) {
  const priceStr = `${Number(price).toFixed(2)} INR`;
  const availability = stock > 0 ? "in_stock" : "out_of_stock";
  const extraImages = images
    .slice(1, 11)
    .map((u) => `      <g:additional_image_link>${xmlEsc(u)}</g:additional_image_link>`)
    .join("\n");

  return `
    <item>
      <g:id>${xmlEsc(id)}</g:id>
      ${groupId ? `<g:item_group_id>${xmlEsc(groupId)}</g:item_group_id>\n      ` : ""}<g:sku>${xmlEsc(id)}</g:sku>
      <g:title>${xmlEsc(title)}</g:title>
      <g:description>${xmlEsc(description)}</g:description>
      <g:link>${xmlEsc(link)}</g:link>
      <g:image_link>${xmlEsc(images[0])}</g:image_link>
${extraImages ? extraImages + "\n" : ""}      <g:price>${xmlEsc(priceStr)}</g:price>
      <g:availability>${availability}</g:availability>
      <g:brand>${xmlEsc(brand)}</g:brand>
      <g:condition>new</g:condition>
      <g:identifier_exists>no</g:identifier_exists>
      <g:product_type>${xmlEsc(productType)}</g:product_type>
${googleCategory ? `      <g:google_product_category>${xmlEsc(googleCategory)}</g:google_product_category>\n` : ""}${color ? `      <g:color>${xmlEsc(color)}</g:color>\n` : ""}${size ? `      <g:size>${xmlEsc(size)}</g:size>\n` : ""}${shippingXml()}
    </item>`;
}

// ---------------- Variant expansion ----------------
function buildVariantItems(product) {
  const images = collectImages(product);
  if (images.length === 0) return [];

  const productId = product._id.toString();
  const link = productLink(product);
  const priceNum = Number(product.price || 0);
  const brand = product.company || "Native91";
  const productType = normalizeProductType(product.category || "");
  const googleCategory = guessGoogleCategory(product.category || "");
  const description = baseDescription(product);

  const variants = Array.isArray(product.variants) ? product.variants : [];

  if (variants.length === 0) {
    if (!Number.isFinite(priceNum) || priceNum <= 0) return [];
    return [
      buildSingleItem({
        id: productId,
        title: product.name || product.ProductName || "Unnamed Product",
        description,
        link,
        images,
        price: priceNum,
        stock: effectiveStock(product),
        brand,
        productType,
        googleCategory,
      }),
    ];
  }

  const groupId = `grp-${productId}`;

  return variants
    .map((v, idx) => {
      const variantId = v._id ? v._id.toString() : `${productId}-v${idx}`;
      const vPrice = Number(v.price || product.price || 0);
      if (!Number.isFinite(vPrice) || vPrice <= 0) return null;

      const vStock = Math.max(0, (v.stock || 0) - (v.reservedStock || 0));
      const vTitle =
        [product.name || product.ProductName, v.color, v.size]
          .filter(Boolean)
          .join(" - ") || `Variant ${idx + 1}`;

      let vImages = images;
      if (v.image) {
        const raw = typeof v.image === "object" && v.image.src ? v.image.src : v.image;
        const vImg = getFullImageUrl(raw);
        if (vImg) vImages = [vImg, ...images.filter((i) => i !== vImg)];
      }

      const vDescription = [
        description,
        v.color ? `Colour: ${v.color}.` : "",
        v.size ? `Size: ${v.size}.` : "",
      ]
        .filter(Boolean)
        .join(" ");

      return buildSingleItem({
        id: variantId,
        groupId,
        title: vTitle,
        description: vDescription,
        link,
        images: vImages,
        price: vPrice,
        stock: vStock,
        brand,
        productType,
        googleCategory,
        color: v.color || "",
        size: v.size || "",
      });
    })
    .filter(Boolean);
}

function buildItem(product) {
  return buildVariantItems(product).join("\n");
}

// ---------------- Full RSS document ----------------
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
