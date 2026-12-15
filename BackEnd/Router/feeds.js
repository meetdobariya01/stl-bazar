// routes/feeds.js
const express = require("express");
const router = express.Router();
const Product = require("../Models/Product");
const Vendor = require("../Models/Vendor");
const Category = require("../Models/Category");

// ---------- CONFIG ----------
const SITE_BASE = "https://native91.com";
// Change to `${SITE_BASE}/product/${id}` if your frontend uses the Mongo _id.
const PRODUCT_URL = (p) => `${SITE_BASE}/product/${toHandle(p.name)}`;
const CATEGORY_URL = (slug) => `${SITE_BASE}/category/${slug}`;

const VENDOR_IMAGE_BASE = "https://api-vendor.native91.com";
const ADMIN_IMAGE_BASE = "https://api-admin.native91.com";
const DEFAULT_IMAGE = `${VENDOR_IMAGE_BASE}/uploads/1788930082029-619764029.jpeg`;

// Same logic as your existing getFullImageUrl
function getFullImageUrl(image) {
  if (!image) return "";
  let img = Array.isArray(image) ? image[0] : image;
  if (!img || typeof img !== "string") return "";
  const s = img.trim();
  if (!s) return "";
  if (s.startsWith("http://") || s.startsWith("https://")) return s;
  if (s.startsWith("/uploads") || s.startsWith("/public")) return `${VENDOR_IMAGE_BASE}${s}`;
  if (s.startsWith("/images")) return `${ADMIN_IMAGE_BASE}${s}`;
  if (!s.startsWith("/")) return `${VENDOR_IMAGE_BASE}/uploads/${s}`;
  return `${VENDOR_IMAGE_BASE}${s}`;
}

const toHandle = (str) =>
  String(str || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

// Strip HTML, decode entities, collapse whitespace, truncate to Google's 5000-char limit
function cleanDescription(html) {
  let text = String(html ?? "");
  // Decode common entities first
  text = text
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&rsquo;/gi, "'")
    .replace(/&lsquo;/gi, "'")
    .replace(/&rdquo;/gi, '"')
    .replace(/&ldquo;/gi, '"')
    .replace(/&ndash;/gi, "-")
    .replace(/&mdash;/gi, "-");
  // Strip tags
  text = text.replace(/<[^>]*>/g, " ");
  // Collapse whitespace
  text = text.replace(/\s+/g, " ").trim();
  return text.slice(0, 5000);
}

// Effective available stock — tune this if counts don't match client's CSV
function effectiveStock(p) {
  const reserved = Number(p.reservedStock || 0);
  const topQty = Number(
    typeof p.stockQuantity === "number" ? p.stockQuantity : p.stock || 0
  );
  // If variants exist, sum their available stock (matches formatProduct's variant logic)
  if (Array.isArray(p.variants) && p.variants.length > 0) {
    const variantSum = p.variants.reduce(
      (sum, v) => sum + Math.max(0, Number(v.stock || 0) - Number(v.reservedStock || 0)),
      0
    );
    // Use whichever is greater: top-level qty or variant sum
    return Math.max(0, Math.max(topQty - reserved, variantSum));
  }
  return Math.max(0, topQty - reserved);
}

// Canonical category name (merge duplicate)
const CATEGORY_MERGE = {
  "Jewelry & Accessories": "Jewellery & Accessories",
};
function canonicalCategory(name) {
  if (!name) return "";
  return CATEGORY_MERGE[name] || name;
}

// Google taxonomy mapping — extend as needed. Omit if no confident match.
const GOOGLE_CATEGORY_MAP = {
  "Handmade Home Decor": "Home & Garden > Home Décor",
  "Jewellery & Accessories": "Apparel & Accessories > Jewelry",
  "Organic Food": "Food, Beverages & Tobacco > Food Items",
  "Beauty & Wellness": "Health & Beauty > Personal Care",
  "Ethnic Fashion": "Apparel & Accessories > Clothing",
  // add your categories here
};
function googleCategory(name) {
  return GOOGLE_CATEGORY_MAP[canonicalCategory(name)] || null;
}

// ---------- FEED BUILDER ----------
function buildFeedXml({ title, items }) {
  const parts = [];
  parts.push('<?xml version="1.0" encoding="UTF-8"?>');
  parts.push('<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">');
  parts.push("  <channel>");
  parts.push(`    <title>${esc(title)}</title>`);
  parts.push(`    <link>${esc(SITE_BASE)}</link>`);
  parts.push("    <description>Native91 product feed for Google Merchant Center</description>");

  for (const p of items) {
    const stock = effectiveStock(p);
    const availability = stock > 0 ? "in_stock" : "out_of_stock";
    const cat = canonicalCategory(p.category || (p.categories && p.categories[0]) || "");

    const imgs = (Array.isArray(p.image) ? p.image : p.image ? [p.image] : [])
      .map(getFullImageUrl)
      .filter(Boolean);
    const mainImage = imgs[0] || DEFAULT_IMAGE;
    const extraImages = imgs.slice(1);

    const priceNum = Number(p.price || (p.variants?.[0]?.price) || 0);
    const price = `${priceNum.toFixed(2)} INR`;

    parts.push("    <item>");
    parts.push(`      <g:id>${esc(p.sku || String(p._id))}</g:id>`);
    parts.push(`      <g:title>${esc(p.name || "Unnamed Product")}</g:title>`);
    parts.push(`      <g:description>${esc(cleanDescription(p.description))}</g:description>`);
    parts.push(`      <g:link>${esc(PRODUCT_URL(p))}</g:link>`);
    parts.push(`      <g:image_link>${esc(mainImage)}</g:image_link>`);
    for (const img of extraImages) {
      parts.push(`      <g:additional_image_link>${esc(img)}</g:additional_image_link>`);
    }
    parts.push(`      <g:price>${esc(price)}</g:price>`);
    parts.push(`      <g:availability>${availability}</g:availability>`);
    parts.push(`      <g:brand>${esc(p.company || "Native91")}</g:brand>`);
    parts.push("      <g:condition>new</g:condition>");

    if (p.gtin) {
      parts.push(`      <g:gtin>${esc(p.gtin)}</g:gtin>`);
      parts.push("      <g:identifier_exists>yes</g:identifier_exists>");
    } else if (p.mpn) {
      parts.push(`      <g:mpn>${esc(p.mpn)}</g:mpn>`);
      parts.push("      <g:identifier_exists>yes</g:identifier_exists>");
    } else {
      parts.push("      <g:identifier_exists>no</g:identifier_exists>");
    }

    parts.push(`      <g:product_type>${esc(cat)}</g:product_type>`);
    const gcat = googleCategory(cat);
    if (gcat) parts.push(`      <g:google_product_category>${esc(gcat)}</g:google_product_category>`);
    parts.push("    </item>");
  }

  parts.push("  </channel>");
  parts.push("</rss>");
  return parts.join("\n");
}

// ---------- SHARED QUERY ----------
async function getActiveProducts(extraFilter = {}) {
  // Exclude products whose vendor is suspended (same as your public routes)
  const suspended = await Vendor.find({ status: "suspended" }).select("_id").lean();
  const suspendedIds = suspended.map((v) => v._id);

  const filter = { isActive: true, ...extraFilter };
  if (suspendedIds.length > 0) {
    filter.vendorId = { $nin: suspendedIds };
  }

  return Product.find(filter)
    .select(
      "_id sku name description price category categories company image stock stockQuantity reservedStock variants gtin mpn"
    )
    .sort({ _id: 1 })
    .lean();
}

function sendXml(res, xml) {
  res.set("Content-Type", "application/xml; charset=UTF-8");
  res.set("Cache-Control", "public, max-age=3600");
  res.status(200).send(xml);
}

// ---------- ROUTES ----------

// GET /feeds/all-products.xml — every active product, incl. out-of-stock
router.get("/feeds/all-products.xml", async (req, res) => {
  try {
    const items = await getActiveProducts();
    sendXml(res, buildFeedXml({ title: "Native91 - All Products", items }));
  } catch (err) {
    console.error("feeds/all-products error:", err);
    res.status(500).send("Feed generation failed");
  }
});

// GET /feeds/stock-above-10.xml — only products with > 10 available units
router.get("/feeds/stock-above-10.xml", async (req, res) => {
  try {
    const items = await getActiveProducts();
    const filtered = items.filter((p) => effectiveStock(p) > 10);
    sendXml(res, buildFeedXml({ title: "Native91 - Stock Above 10", items: filtered }));
  } catch (err) {
    console.error("feeds/stock-above-10 error:", err);
    res.status(500).send("Feed generation failed");
  }
});

// GET /feeds/category/:slug.xml — one feed per category, slug = toHandle(category.name)
router.get("/feeds/category/:slug.xml", async (req, res) => {
  try {
    const slug = String(req.params.slug || "").toLowerCase();

    // Resolve slug -> canonical category name via Category collection
    const cats = await Category.find({ status: "active" }).select("name").lean();
    let matched = cats.find((c) => toHandle(c.name) === slug);

    // Fallback: match against product.category strings directly
    let categoryName = matched ? canonicalCategory(matched.name) : null;

    if (!categoryName) {
      // Also allow merged slug "jewelry-accessories" -> "Jewellery & Accessories"
      if (slug === "jewelry-accessories") categoryName = "Jewellery & Accessories";
    }
    if (!categoryName) {
      return res.status(404).send("Category not found");
    }

    const items = await getActiveProducts({ category: categoryName });
    if (items.length === 0) return res.status(404).send("Category has no active products");

    sendXml(res, buildFeedXml({ title: `Native91 - ${categoryName}`, items }));
  } catch (err) {
    console.error("feeds/category error:", err);
    res.status(500).send("Feed generation failed");
  }
});

module.exports = router;