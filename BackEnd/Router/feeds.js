// BackEnd/Router/feeds.js
const express = require("express");
const Product = require("../Models/Product");
const Vendor  = require("../Models/Vendor");
const Category = require("../Models/Category");
const { buildRssXml, effectiveStock } = require("../utils/googleProductFeed");

const router = express.Router();

// --- slugify (same as toHandle in routerproduct.js) ---
const toHandle = (s = "") =>
  String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

// --- Active vendor ids (exclude suspended) ---
async function getSuspendedVendorIds() {
  const suspended = await Vendor.find({ status: "suspended" }).select("_id").lean();
  return new Set(suspended.map((v) => v._id.toString()));
}

// --- Fetch products, apply common "active" filter ---
async function fetchActiveProducts(extraFilter = {}) {
  const suspendedIds = await getSuspendedVendorIds();

  const filter = { isActive: true, ...extraFilter };

  const products = await Product.find(filter).lean();

  // Exclude products whose vendor is suspended
  return products.filter((p) => {
    if (!p.vendorId) return true; // no vendor link → keep (company-string only)
    return !suspendedIds.has(p.vendorId.toString());
  });
}

// --- Feed: ALL active products (including out-of-stock) ---
router.get("/feeds/all-products.xml", async (req, res) => {
  try {
    const products = await fetchActiveProducts({});
    const xml = buildRssXml({
      title: "Native91 All Products",
      description: "Native91 full product catalogue",
      products,
    });
    res.set("Content-Type", "application/xml; charset=utf-8");
    res.send(xml);
  } catch (err) {
    console.error("❌ all-products feed error:", err);
    res.status(500).type("text/plain").send("Feed generation failed");
  }
});

// --- Feed: stock > 10 ---
router.get("/feeds/stock-above-10.xml", async (req, res) => {
  try {
    // Pre-filter in DB by stockQuantity > 10, then re-verify effective stock in JS
    // (because variants[] may add stock, or reservedStock may reduce it)
    const products = await fetchActiveProducts({
      $or: [{ stockQuantity: { $gt: 10 } }, { stock: { $gt: 10 } }],
    });
    const filtered = products.filter((p) => effectiveStock(p) > 10);

    const xml = buildRssXml({
      title: "Native91 Stock Above 10",
      description: "Products with stock greater than 10",
      products: filtered,
    });
    res.set("Content-Type", "application/xml; charset=utf-8");
    res.send(xml);
  } catch (err) {
    console.error("❌ stock-above-10 feed error:", err);
    res.status(500).type("text/plain").send("Feed generation failed");
  }
});

// --- Feed: category by slug ---
router.get("/feeds/category/:slug.xml", async (req, res) => {
  try {
    const slug = String(req.params.slug || "").toLowerCase();

    // Match Category by slugified name (your v2/collections uses this exact pattern)
    const allCategories = await Category.find({ status: "active" }).lean();
    const matched = allCategories.find((c) => toHandle(c.name) === slug);

    if (!matched) {
      return res.status(404).type("text/plain").send("Category not found");
    }

    const products = await fetchActiveProducts({ category: matched.name });

    const xml = buildRssXml({
      title: `Native91 - ${matched.name}`,
      description: `Native91 products in ${matched.name}`,
      products,
    });
    res.set("Content-Type", "application/xml; charset=utf-8");
    res.send(xml);
  } catch (err) {
    console.error("❌ category feed error:", err);
    res.status(500).type("text/plain").send("Feed generation failed");
  }
});

module.exports = router;

