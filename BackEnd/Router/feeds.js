// BackEnd/Router/feeds.js
const express = require("express");
const Product = require("../Models/Product");
const Vendor = require("../Models/Vendor");
const Category = require("../Models/Category");
const { buildRssXml, effectiveStock } = require("../utils/googleProductFeed");

const router = express.Router();

const toHandle = (s = "") =>
  String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

async function getSuspendedVendorIds() {
  const suspended = await Vendor.find({ status: "suspended" }).select("_id").lean();
  return new Set(suspended.map((v) => v._id.toString()));
}

async function fetchActiveProducts(extraFilter = {}) {
  const suspendedIds = await getSuspendedVendorIds();
  const filter = { isActive: true, ...extraFilter };
  const products = await Product.find(filter).lean();

  return products.filter((p) => {
    if (!p.vendorId) return true;
    return !suspendedIds.has(p.vendorId.toString());
  });
}

function sendXml(res, xml) {
  res.set("Content-Type", "application/xml; charset=utf-8");
  res.set("Cache-Control", "public, max-age=3600");
  res.send(xml);
}

// ---------- All active products ----------
router.get("/feeds/all-products.xml", async (req, res) => {
  try {
    const products = await fetchActiveProducts({});
    const xml = buildRssXml({
      title: "Native91 All Products",
      description: "Native91 full product catalogue",
      products,
    });
    sendXml(res, xml);
  } catch (err) {
    console.error("❌ all-products feed error:", err);
    res.status(500).type("text/plain").send("Feed generation failed");
  }
});

// ---------- Stock > 10 ----------
router.get("/feeds/stock-above-10.xml", async (req, res) => {
  try {
    const products = await fetchActiveProducts({
      $or: [{ stockQuantity: { $gt: 10 } }, { stock: { $gt: 10 } }],
    });
    const filtered = products.filter((p) => effectiveStock(p) > 10);

    const xml = buildRssXml({
      title: "Native91 Stock Above 10",
      description: "Products with stock greater than 10",
      products: filtered,
    });
    sendXml(res, xml);
  } catch (err) {
    console.error("❌ stock-above-10 feed error:", err);
    res.status(500).type("text/plain").send("Feed generation failed");
  }
});

// ---------- Category by slug ----------
router.get("/feeds/category/:slug.xml", async (req, res) => {
  try {
    const slug = String(req.params.slug || "").toLowerCase();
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
    sendXml(res, xml);
  } catch (err) {
    console.error("❌ category feed error:", err);
    res.status(500).type("text/plain").send("Feed generation failed");
  }
});

module.exports = router;

