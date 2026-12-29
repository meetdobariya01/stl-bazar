const express = require("express");
const router = express.Router();
const crypto = require("crypto");
const Order = require("../Models/Order");
const Cart = require("../Models/Cart");
const Vendor = require("../Models/Vendor");
const SellerDocument = require("../Models/SellerDocument");
const Product = require("../Models/Product");
const Coupon = require("../Models/Coupon");
const axios = require("axios");

const emailConfig = require("../Comfig/emailConfig");
const sendEmail = emailConfig.sendEmail;
const getCustomerOrderEmail = emailConfig.getCustomerOrderEmail;
const getAdminOrderEmail = emailConfig.getAdminOrderEmail;
const getVendorOrderEmail = emailConfig.getVendorOrderEmail;
const emailMode = emailConfig.emailMode;

const shiprocketService = require("../utils/shiprocketService");

const VENDOR_API_URL =
  process.env.VENDOR_API_URL ||
  "https://api.brandelvendor.starlighttechlabsindia.com/api";

// ============================================
// HELPER: Order visibility filter
// ============================================
const getVisibleOrdersFilter = (extraFilter = {}) => {
  return {
    ...extraFilter,
    orderStatus: { $nin: ["Cancelled", "PENDING_PAYMENT"] },
    $and: [
      {
        $or: [
          { "shippingAddress.email": { $ne: "pending@fastrr-checkout.com" } },
          { "shippingAddress.email": { $exists: false } },
        ],
      },
      {
        $or: [
          {
            paymentMethod: {
              $in: [
                "COD",
                "cod",
                "Cod",
                "Cash on Delivery",
                "cash on delivery",
                "cash_on_delivery",
              ],
            },
          },
          { paymentStatus: "Paid" },
        ],
      },
    ],
  };
};

// ============================================
// HELPER: Detect placeholder addresses
// ============================================
const isPlaceholderAddress = (addr) => {
  if (!addr) return true;
  const a = String(addr.address || "").toLowerCase();
  const e = String(addr.email || "").toLowerCase();
  const p = String(addr.phone || "");
  return (
    !a ||
    a.includes("pending") ||
    a.includes("will be provided") ||
    a.includes("will be captured") ||
    e === "pending@fastrr-checkout.com" ||
    e === "guest@native91.com" ||
    p === "0000000000" ||
    p === "9999999999"
  );
};

// ============================================
// PAYU HELPER FUNCTIONS
// ============================================
const generatePayUHash = (data) => {
  const { key, txnid, amount, productinfo, firstname, email, salt } = data;
  const hashString = `${key}|${txnid}|${amount}|${productinfo}|${firstname}|${email}|||||||||||${salt}`;
  return crypto.createHash("sha512").update(hashString).digest("hex");
};

const verifyPayUHash = (data) => {
  const {
    key,
    salt,
    status,
    txnid,
    amount,
    productinfo,
    firstname,
    email,
    hash,
    additionalCharges,
  } = data;

  let hashString;
  if (additionalCharges) {
    hashString = `${additionalCharges}|${salt}|${status}||||||${data.udf5 || ""}|${data.udf4 || ""}|${data.udf3 || ""}|${data.udf2 || ""}|${data.udf1 || ""}|${email}|${firstname}|${productinfo}|${amount}|${txnid}|${key}`;
  } else {
    hashString = `${salt}|${status}||||||${data.udf5 || ""}|${data.udf4 || ""}|${data.udf3 || ""}|${data.udf2 || ""}|${data.udf1 || ""}|${email}|${firstname}|${productinfo}|${amount}|${txnid}|${key}`;
  }

  const calculatedHash = crypto
    .createHash("sha512")
    .update(hashString)
    .digest("hex");
  return calculatedHash === hash;
};

// ============================================
// HELPER: Get complete vendor data
// ============================================
async function getCompleteVendorData(vendorId) {
  try {
    const vendor = await Vendor.findById(vendorId);
    if (!vendor) return null;

    const sellerDoc = await SellerDocument.findOne({ vendorId: vendorId });

    return {
      _id: vendor._id,
      name: vendor.name || vendor.company,
      company: vendor.company || "N/A",
      email: vendor.email,
      phone: vendor.phone || sellerDoc?.contact?.phone || "9876543210",
      address: sellerDoc?.contact?.address || "Default Address",
      city: sellerDoc?.contact?.city || "Mumbai",
      state: sellerDoc?.contact?.state || "Maharashtra",
      pincode: sellerDoc?.contact?.pincode || "400001",
      country: sellerDoc?.contact?.country || "India",
    };
  } catch (error) {
    console.error("Error fetching vendor data:", error.message);
    return null;
  }
}

// ============================================
// HELPER: Normalize string
// ============================================
const normalizeString = (s) =>
  (s || "")
    .toString()
    .trim()
    .toLowerCase()
    .replace(/[^\w\s]/g, "")
    .replace(/\s+/g, " ");

// ============================================
// HELPER: Fetch final order amounts from Shiprocket Logistics API
// ============================================
async function fetchShiprocketOrderAmounts(numericOrderId, shipmentId) {
  try {
    console.log(
      `🔎 fetchShiprocketOrderAmounts → orderId=${numericOrderId}, shipmentId=${shipmentId}`
    );

    if (!process.env.SHIPROCKET_EMAIL || !process.env.SHIPROCKET_PASSWORD) {
      console.warn("⚠️ Missing SHIPROCKET_EMAIL or SHIPROCKET_PASSWORD");
      return null;
    }

    // 1. Authenticate
    const authRes = await axios.post(
      "https://apiv2.shiprocket.in/v1/external/auth/login",
      {
        email: process.env.SHIPROCKET_EMAIL,
        password: process.env.SHIPROCKET_PASSWORD,
      },
      { timeout: 10000 }
    );

    const token = authRes.data?.token;
    if (!token) {
      console.warn("⚠️ No Shiprocket token");
      return null;
    }
    const headers = { Authorization: `Bearer ${token}` };

    let data = null;

    // 2. Try order by numeric order_id first
    if (numericOrderId && /^\d+$/.test(String(numericOrderId))) {
      try {
        const res = await axios.get(
          `https://apiv2.shiprocket.in/v1/external/orders/${numericOrderId}`,
          { headers, timeout: 10000 }
        );
        data = res.data?.data || res.data;
        console.log("✅ Fetched by order_id");
      } catch (e) {
        console.warn(
          "⚠️ Order fetch failed:",
          e.response?.data?.message || e.message
        );
      }
    }

    // 3. Fall back to shipment lookup
    if (!data && shipmentId) {
      try {
        const res = await axios.get(
          `https://apiv2.shiprocket.in/v1/external/shipments/${shipmentId}`,
          { headers, timeout: 10000 }
        );
        data = res.data?.data || res.data;
        console.log("✅ Fetched by shipment_id");
      } catch (e) {
        console.warn(
          "⚠️ Shipment fetch failed:",
          e.response?.data?.message || e.message
        );
      }
    }

    if (!data) {
      console.warn("⚠️ No Shiprocket data found");
      return null;
    }

    console.log("🔍 Raw API response:", JSON.stringify(data, null, 2));

    // 4. Parse charges
    const shippingCharges = Number(
      data?.shipping_charges ||
        data?.charges?.shipping ||
        data?.charges?.freight ||
        data?.total_shipping_charges ||
        data?.shipping_charge ||
        data?.freight_charges ||
        data?.order_total_shipping_charges ||
        0
    );

    const codCharges = Number(
      data?.cod_charges ||
        data?.charges?.cod ||
        data?.cod_fee ||
        data?.codCharge ||
        0
    );

    const totalPayable = Number(
      data?.total ||
        data?.total_amount_payable ||
        data?.charges?.total ||
        data?.order_total ||
        0
    );

    console.log(
      `💰 Extracted → shipping: ₹${shippingCharges}, cod: ₹${codCharges}, total: ₹${totalPayable}`
    );
    return { shippingCharges, codCharges, totalPayable };
  } catch (err) {
    console.warn(
      "⚠️ Shiprocket fetch failed:",
      err.response?.data || err.message
    );
    return null;
  }
}

// ============================================
// HELPER: Send order emails (customer + admin)
// ============================================
async function sendOrderEmails(order) {
  console.log("=========================================");
  console.log(`📧 SENDING ORDER EMAILS for Order #${order._id}`);
  console.log(
    `   Shipping email: ${order.shippingAddress?.email || "MISSING"}`
  );
  console.log("=========================================");

  // ---- CUSTOMER EMAIL ----
  try {
    const customerEmail = order.shippingAddress?.email;
    console.log(`📧 Attempting customer email to: ${customerEmail}`);

    if (!customerEmail || !customerEmail.includes("@")) {
      console.warn("⚠️ Customer email skipped — no valid email on order");
    } else if (typeof getCustomerOrderEmail !== "function") {
      console.error("❌ getCustomerOrderEmail is not a function");
    } else {
      const html = getCustomerOrderEmail(order, order._id);
      const result = await sendEmail(
        customerEmail,
        `Order Confirmed! - Order #${order._id}`,
        html
      );
      if (result.success) {
        console.log(`✅ Customer email SENT to ${customerEmail}`);
      } else {
        console.error(`❌ Customer email FAILED: ${result.error}`);
      }
    }
  } catch (emailErr) {
    console.error(
      "❌ Customer email exception:",
      emailErr.message,
      emailErr.stack
    );
  }

  // ---- ADMIN EMAIL ----
  try {
    const adminEmail = process.env.ADMIN_EMAIL || "orders@native91.com";
    console.log(`📧 Attempting admin email to: ${adminEmail}`);

    if (typeof getAdminOrderEmail !== "function") {
      console.error("❌ getAdminOrderEmail is not a function");
    } else {
      const adminHtml = getAdminOrderEmail(order, order._id);
      const result = await sendEmail(
        adminEmail,
        `New Order - #${order._id}`,
        adminHtml
      );
      if (result.success) {
        console.log(`✅ Admin email SENT to ${adminEmail}`);
      } else {
        console.error(`❌ Admin email FAILED: ${result.error}`);
      }
    }
  } catch (emailErr) {
    console.error(
      "❌ Admin email exception:",
      emailErr.message,
      emailErr.stack
    );
  }

  console.log("=========================================");
}

// ============================================
// HELPER: Push order to Shiprocket Logistics (with AWB)
// ============================================
async function pushOrderToShiprocket(order) {
  try {
    if (process.env.SHIPROCKET_ENABLED !== "true") {
      console.log("ℹ️ Shiprocket disabled — skipping push");
      order.shiprocketSyncStatus = "disabled";
      await order.save();
      return;
    }

    console.log(`🚀 Pushing order ${order._id} to Shiprocket Logistics...`);
    console.log(
      `💰 Order Total: ₹${order.totalPrice}, COD: ₹${order.codCharges || 0}, Delivery: ₹${order.deliveryCharge || 0}`
    );

    const vendorItemsMap = {};
    for (const item of order.items) {
      const vid = item.vendorId?.toString();
      if (!vid) continue;
      if (!vendorItemsMap[vid]) vendorItemsMap[vid] = [];
      vendorItemsMap[vid].push(item);
    }

    const vendorIds = Object.keys(vendorItemsMap);

    if (vendorIds.length === 0) {
      console.warn("⚠️ No vendor IDs found — skipping Shiprocket push");
      order.shiprocketSyncStatus = "skipped";
      order.shiprocketError = "No vendor IDs found in items";
      await order.save();
      return;
    }

    const shipmentResults = [];

    for (const vendorId of vendorIds) {
      try {
        const vendorData = await getCompleteVendorData(vendorId);
        if (!vendorData) {
          shipmentResults.push({
            vendorId,
            success: false,
            error: "Vendor not found",
          });
          continue;
        }

        const vendorItems = vendorItemsMap[vendorId];

        const result = await shiprocketService.createVendorShipment(
          order,
          vendorData,
          vendorItems,
          order.shippingAddress
        );

        shipmentResults.push(result);

        if (result.success) {
          console.log(
            `✅ Shipment created for ${vendorData.company}: ${result.shipmentId}`
          );

          // ✅ FIX: ONLY save numeric Logistics order_id (guard with regex)
          if (
            result.orderId &&
            /^\d+$/.test(String(result.orderId)) &&
            !order.shiprocketLogisticsOrderId
          ) {
            order.shiprocketLogisticsOrderId = String(result.orderId);
            console.log(
              `💾 Saved shiprocketLogisticsOrderId: ${result.orderId}`
            );
          } else if (result.orderId && !/^\d+$/.test(String(result.orderId))) {
            console.warn(
              `⚠️ Ignoring non-numeric orderId from createVendorShipment: ${result.orderId}`
            );
          }
        } else {
          console.error(
            `❌ Shipment failed for ${vendorData.company}: ${result.error}`
          );
        }
      } catch (vendorErr) {
        console.error(
          `❌ Vendor shipment error (${vendorId}):`,
          vendorErr.message
        );
        shipmentResults.push({
          vendorId,
          success: false,
          error: vendorErr.message,
        });
      }
    }

    const successfulShipments = shipmentResults.filter((r) => r.success);

    const shipmentsWithAWB = [];
    for (const r of successfulShipments) {
      let awbCode = r.awbCode || "UNKNOWN";
      let labelUrl = r.labelUrl || "";

      if (
        r.shipmentId &&
        r.shipmentId !== "UNKNOWN" &&
        awbCode === "UNKNOWN"
      ) {
        try {
          console.log(`🚚 Assigning AWB for shipment: ${r.shipmentId}`);
          const awbResult = await shiprocketService.assignAWB(r.shipmentId);

          if (awbResult.success) {
            awbCode = awbResult.awbCode || "UNKNOWN";
            console.log(`✅ AWB assigned: ${awbCode}`);

            try {
              const labelResult = await shiprocketService.generateLabel(
                r.shipmentId
              );
              if (labelResult.success) {
                labelUrl = labelResult.labelUrl || "";
                console.log(`✅ Label generated`);
              }
            } catch (labelErr) {
              console.warn(
                `⚠️ Label generation failed: ${labelErr.message}`
              );
            }
          } else {
            console.warn(
              `⚠️ AWB assign failed: ${awbResult.error || "unknown"}`
            );
          }
        } catch (awbErr) {
          console.error(`❌ AWB assign error: ${awbErr.message}`);
        }
      }

      shipmentsWithAWB.push({
        vendorId: r.vendorId,
        company: r.company,
        shipmentId: r.shipmentId,
        orderId: r.orderId,
        awbCode: awbCode,
        labelUrl: labelUrl,
        status: "created",
        createdAt: new Date(),
      });
    }

    order.shipments = shipmentsWithAWB;

    if (successfulShipments.length === shipmentResults.length) {
      order.shiprocketSyncStatus = "synced";
    } else if (successfulShipments.length > 0) {
      order.shiprocketSyncStatus = "partial";
    } else {
      order.shiprocketSyncStatus = "failed";
    }

    await order.save();

    console.log(
      `📦 Shiprocket sync: ${successfulShipments.length}/${shipmentResults.length} — status: ${order.shiprocketSyncStatus}`
    );
  } catch (err) {
    console.error("❌ Shiprocket push error:", err.message);
    order.shiprocketSyncStatus = "failed";
    order.shiprocketError = err.message;
    await order.save();
  }
}

// ============================================
// SHIPROCKET CHECKOUT — CREATE ORDER (PENDING_PAYMENT)
// ============================================
router.post("/shiprocket-checkout", async (req, res) => {
  try {
    const { guestId, shippingAddress, cartItems, couponCode, subtotal, total } =
      req.body;

    if (!guestId || !cartItems || cartItems.length === 0) {
      return res.status(400).json({ success: false, message: "Invalid cart" });
    }

    if (!shippingAddress || !shippingAddress.name || !shippingAddress.email) {
      return res
        .status(400)
        .json({ success: false, message: "Shipping address required" });
    }

    const BASE_URL =
      process.env.BACKEND_URL || "https://api.native91.com";

    let apiProducts = [];
    try {
      const apiRes = await axios.get(
        `${BASE_URL}/api/v2/products?page=1&limit=500`,
        { timeout: 10000 }
      );
      apiProducts = apiRes.data?.data?.products || [];
      console.log(`📦 Fetched ${apiProducts.length} Fastrr products`);
    } catch (apiErr) {
      console.error("❌ Failed to fetch Fastrr catalog:", apiErr.message);
      return res.status(500).json({
        success: false,
        code: "FASTRR_CATALOG_UNAVAILABLE",
        message:
          "Fastrr catalog temporarily unavailable. Please use standard checkout.",
      });
    }

    const itemsWithVendorInfo = [];

    for (const item of cartItems) {
      const product = await Product.findById(item.productId).populate({
        path: "vendorId",
        select: "company name email _id",
      });

      if (!product) {
        return res
          .status(404)
          .json({ success: false, message: `Product not found: ${item.name}` });
      }

      let effectiveStock = product.stock || 0;
      let variantIdx = 0;
      let variantDoc = null;

      if (
        item.variantId &&
        product.variants &&
        product.variants.length > 0
      ) {
        variantDoc = product.variants.id(item.variantId);
        if (!variantDoc) {
          return res.status(400).json({
            success: false,
            message: `Variant not found for ${product.name}`,
          });
        }
        effectiveStock = variantDoc.stock || 0;
        variantIdx = product.variants.findIndex(
          (v) => v._id && v._id.toString() === item.variantId.toString()
        );
        if (variantIdx < 0) variantIdx = 0;
      }

      if (effectiveStock < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${product.name}. Available: ${effectiveStock}`,
        });
      }

      let vendorId = null;
      if (product.vendorId && product.vendorId._id)
        vendorId = product.vendorId._id;
      else if (product.vendorId) vendorId = product.vendorId;
      else if (product.vendor) vendorId = product.vendor;

      const productName = (product.name || product.ProductName || "").trim();

      let matchedApiProduct = apiProducts.find((p) => {
        const apiTitle = (p.title || "").trim().toLowerCase();
        return apiTitle === productName.toLowerCase();
      });

      if (!matchedApiProduct) {
        const normalizedDbName = normalizeString(productName);
        matchedApiProduct = apiProducts.find(
          (p) => normalizeString(p.title) === normalizedDbName
        );
      }

      if (!matchedApiProduct) {
        return res.status(400).json({
          success: false,
          code: "FASTRR_CATALOG_MISSING",
          message: `"${productName}" is not yet available for Fastrr checkout. Please use standard checkout.`,
          productName,
          productId: item.productId,
        });
      }

      let shiprocketVariantId = null;

      if (
        matchedApiProduct.variants &&
        matchedApiProduct.variants.length > 0
      ) {
        if (variantDoc) {
          const variantTitle = (
            variantDoc.color ||
            variantDoc.size ||
            variantDoc.variant ||
            ""
          )
            .trim()
            .toLowerCase();
          const matchedApiVariant = matchedApiProduct.variants.find((av) => {
            const apiVariantTitle = (av.title || "").trim().toLowerCase();
            return apiVariantTitle === variantTitle;
          });

          if (matchedApiVariant) {
            shiprocketVariantId = matchedApiVariant.id;
          } else {
            shiprocketVariantId =
              matchedApiProduct.variants[variantIdx]?.id ||
              matchedApiProduct.variants[0]?.id ||
              null;
          }
        } else {
          shiprocketVariantId = matchedApiProduct.variants[0]?.id || null;
        }
      }

      if (!shiprocketVariantId) {
        return res.status(400).json({
          success: false,
          code: "FASTRR_VARIANT_MISSING",
          message: `Variant for "${productName}" is not available in Fastrr catalog. Please use standard checkout.`,
        });
      }

      itemsWithVendorInfo.push({
        productId: item.productId,
        variantId: item.variantId || null,
        shiprocketVariantId,
        name: item.name || product.name,
        price: item.price || product.price,
        quantity: item.quantity,
        stock: effectiveStock,
        image: Array.isArray(item.image) ? item.image : [item.image],
        vendorId,
        company: product.company || product.vendorId?.company || "N/A",
        weight: product.weight || 0.5,
        selectedColor: item.selectedColor || "",
        selectedSize: item.selectedSize || "",
        variantImage: item.variantImage || "",
        variantPrice: item.variantPrice || 0,
        customFieldLabel: item.customFieldLabel || null,
        customFieldValue: item.customFieldValue || null,
        sku: item.sku || "",
      });
    }

    const order = new Order({
      guestId,
      items: itemsWithVendorInfo,
      shippingAddress,
      paymentMethod: "Shiprocket",
      paymentStatus: "Pending",
      subtotal,
      totalPrice: total,
      orderStatus: "PENDING_PAYMENT",
      coupon: couponCode
        ? {
            code: couponCode,
            discountAmount: Number((subtotal - total).toFixed(2)),
          }
        : { code: null, discountAmount: 0 },
    });

    await order.save();

    const accessTokenPayload = {
      cart_data: {
        items: itemsWithVendorInfo.map((i) => ({
          variant_id: String(i.shiprocketVariantId),
          quantity: Number(i.quantity),
        })),
      },
      redirect_url: `${process.env.FRONTEND_URL}/order-complete?orderId=${order._id}`,
      timestamp: new Date().toISOString(),
    };

    const payloadString = JSON.stringify(accessTokenPayload);
    const hmac = crypto
      .createHmac("sha256", process.env.SHIPROCKET_CHECKOUT_SECRET)
      .update(payloadString)
      .digest("base64");

    console.log("🔑 Fastrr Access Token Request");

    let accessToken = null;
    let shiprocketOrderId = null;

    try {
      const tokenResponse = await axios.post(
        "https://checkout-api.shiprocket.com/api/v1/access-token/checkout",
        payloadString,
        {
          headers: {
            "X-Api-Key": process.env.SHIPROCKET_CHECKOUT_API_KEY,
            "X-Api-HMAC-SHA256": hmac,
            "Content-Type": "application/json",
          },
          timeout: 15000,
        }
      );

      accessToken =
        tokenResponse.data?.result?.token ||
        tokenResponse.data?.token ||
        null;
      shiprocketOrderId =
        tokenResponse.data?.result?.data?.order_id ||
        tokenResponse.data?.result?.order_id ||
        tokenResponse.data?.order_id ||
        null;

      const fastrrCartId =
        tokenResponse.data?.result?.data?.cart_id ||
        tokenResponse.data?.result?.cart_id ||
        tokenResponse.data?.cart_id ||
        null;

      console.log(
        `🔍 Extracted: orderId=${shiprocketOrderId}, cartId=${fastrrCartId}`
      );

      if (shiprocketOrderId) {
        order.shiprocketOrderId = shiprocketOrderId;
        if (fastrrCartId) order.fastrrCartId = fastrrCartId;
        await order.save();
      }
    } catch (tokenErr) {
      console.error(
        "❌ Fastrr Token API error:",
        tokenErr.response?.data || tokenErr.message
      );
      return res.status(500).json({
        success: false,
        message: "Failed to generate checkout token",
        error: tokenErr.response?.data || tokenErr.message,
      });
    }

    if (!accessToken) {
      return res.status(500).json({
        success: false,
        message: "No access token received from Fastrr",
      });
    }

    res.json({
      success: true,
      orderId: order._id,
      accessToken,
      shiprocketOrderId,
      fastrrCartId: order.fastrrCartId,
    });
  } catch (err) {
    console.error("Shiprocket checkout create error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ============================================
// SHIPROCKET CHECKOUT — ORDER WEBHOOK
// ============================================
router.post("/shiprocket-webhook", async (req, res) => {
  try {
    console.log(
      "📩 Shiprocket Checkout Webhook received:",
      JSON.stringify(req.body, null, 2)
    );

    const {
      cart_id,
      latest_stage,
      email,
      phone_number,
      total_price,
      total_amount_payable,
      shipping_address,
      paymentDetails,
      order_id,
      payment_method,
      payment_type,
      is_cod,
    } = req.body;

    const codCharges = Number(
      paymentDetails?.codCharges ||
        paymentDetails?.cod_charges ||
        req.body.codCharges ||
        req.body.cod_charges ||
        req.body.cod_price ||
        req.body.cod_fee ||
        0
    );

    const deliveryCharge = Number(
      req.body.shipping_price ||
        req.body.shippingPrice ||
        req.body.shipping_charges ||
        req.body.shippingCharges ||
        req.body.delivery_charges ||
        req.body.deliveryCharges ||
        req.body.shipping_charge ||
        req.body.delivery_charge ||
        paymentDetails?.shippingCharges ||
        paymentDetails?.shipping_charges ||
        paymentDetails?.deliveryCharges ||
        paymentDetails?.delivery_charges ||
        paymentDetails?.shipping_charge ||
        paymentDetails?.shipping_price ||
        0
    );

    console.log(
      `💰 Webhook → total_price: ${total_price}, payable: ${total_amount_payable}, shipping_price: ${req.body.shipping_price}, cod: ${codCharges}, delivery: ${deliveryCharge}`
    );

    const rawPaymentMode = String(
      paymentDetails?.paymentMode || payment_method || payment_type || ""
    )
      .toLowerCase()
      .trim();

    const isCOD =
      is_cod === true ||
      is_cod === "true" ||
      rawPaymentMode === "cod" ||
      rawPaymentMode === "cash on delivery" ||
      rawPaymentMode === "cash_on_delivery";

    const isPaid =
      latest_stage === "ORDER_PLACED" &&
      !isCOD &&
      (paymentDetails?.transactionId ||
        ["upi", "card", "netbanking", "wallet", "prepaid"].includes(
          rawPaymentMode
        ));

    const assumeCOD =
      latest_stage === "ORDER_PLACED" && !isPaid && !rawPaymentMode;

    // ---- 4-step order matching ----
    let order = null;
    let matchSource = null;

    if (cart_id) {
      order = await Order.findOne({ fastrrCartId: cart_id });
      if (order) matchSource = "fastrrCartId";
    }

    if (!order && order_id) {
      order = await Order.findOne({ shiprocketOrderId: order_id });
      if (order) matchSource = "shiprocketOrderId";
    }

    if (!order && (email || phone_number)) {
      const orConditions = [];
      if (email) orConditions.push({ "shippingAddress.email": email });
      if (phone_number)
        orConditions.push({ "shippingAddress.phone": phone_number });

      order = await Order.findOne({
        paymentMethod: "Shiprocket",
        orderStatus: "PENDING_PAYMENT",
        $and: [
          {
            $or: [
              { fastrrCartId: null },
              { fastrrCartId: { $exists: false } },
            ],
          },
          { $or: orConditions },
        ],
        createdAt: { $gte: new Date(Date.now() - 60 * 60 * 1000) },
      }).sort({ createdAt: -1 });
      if (order) matchSource = "email/phone";
    }

    if (!order) {
      order = await Order.findOne({
        paymentMethod: "Shiprocket",
        orderStatus: "PENDING_PAYMENT",
        $or: [{ fastrrCartId: null }, { fastrrCartId: { $exists: false } }],
        createdAt: { $gte: new Date(Date.now() - 30 * 60 * 1000) },
      }).sort({ createdAt: -1 });
      if (order) matchSource = "recent-fallback";
    }

    if (!order) {
      console.warn("⚠️ No matching order found. cart_id:", cart_id);
      return res.json({ success: true, message: "Order not found" });
    }

    console.log(`✅ Order matched via ${matchSource}: ${order._id}`);

    if (cart_id && !order.fastrrCartId) order.fastrrCartId = cart_id;

    if (order.orderStatus === "Cancelled") {
      await order.save();
      return res.json({ success: true, message: "Order cancelled" });
    }

    const buildAddressFromFastrr = (addr, fallbackEmail, fallbackPhone) => {
      if (!addr) return null;
      const fullName =
        `${addr.first_name || ""} ${addr.last_name || ""}`.trim() ||
        addr.name ||
        "Customer";
      return {
        name: fullName,
        email:
          fallbackEmail && fallbackEmail !== "pending@fastrr-checkout.com"
            ? fallbackEmail
            : order.shippingAddress?.email &&
              order.shippingAddress.email !== "pending@fastrr-checkout.com"
            ? order.shippingAddress.email
            : fallbackEmail || "customer@native91.com",
        phone: addr.phone || fallbackPhone || order.shippingAddress?.phone || "",
        address:
          [addr.address1, addr.address2].filter(Boolean).join(", ") ||
          "Address not provided",
        city: addr.city || "",
        state: addr.state || "",
        pincode: addr.zip || addr.pincode || "",
        country: addr.country || "India",
      };
    };

    const realShippingAddress = buildAddressFromFastrr(
      shipping_address,
      email,
      phone_number
    );

    // ============================================================
    // CASE 1: ORDER_PLACED
    // ============================================================
    if (latest_stage === "ORDER_PLACED") {
      console.log(`🟢 ORDER_PLACED detected for order ${order._id}`);

      if (order.orderStatus !== "PENDING_PAYMENT") {
        console.log(
          `ℹ️ Already processed (${order.orderStatus}) — skipping`
        );
        return res.json({
          success: true,
          orderId: order._id,
          type: "ORDER_PLACED_ALREADY_PROCESSED",
        });
      }

      // ---- Payment classification ----
      if (isCOD || assumeCOD) {
        order.paymentMethod = "COD";
        order.paymentStatus = "Pending";
      } else if (isPaid) {
        order.paymentMethod = rawPaymentMode
          ? rawPaymentMode.charAt(0).toUpperCase() + rawPaymentMode.slice(1)
          : "Prepaid";
        order.paymentStatus = "Paid";
        if (paymentDetails?.transactionId) {
          order.shiprocketPaymentId = String(paymentDetails.transactionId);
        }
      } else {
        order.paymentMethod = "COD";
        order.paymentStatus = "Pending";
      }

      order.orderStatus = "Processing";

      // ---- Compute initial totals from webhook ----
      const priceOnly = Number(total_price || 0);
      const payable = Number(total_amount_payable || 0);

      let finalTotalPrice;
      if (payable > 0 && payable > priceOnly) {
        finalTotalPrice = payable;
        console.log(`💰 Using webhook payable: ₹${finalTotalPrice}`);
      } else if (priceOnly > 0) {
        finalTotalPrice = priceOnly + deliveryCharge + codCharges;
        console.log(
          `💰 Initial total: ${priceOnly} + ${deliveryCharge} + ${codCharges} = ₹${finalTotalPrice}`
        );
      } else {
        finalTotalPrice =
          Number(order.totalPrice || 0) + deliveryCharge + codCharges;
      }

      order.totalPrice = finalTotalPrice;
      if (codCharges > 0) order.codCharges = codCharges;
      if (deliveryCharge > 0) {
        order.deliveryCharge = deliveryCharge;
        order.shippingCharge = deliveryCharge;
        console.log(`✅ Delivery charge stored: ₹${deliveryCharge}`);
      }

      // ---- Address ----
      if (realShippingAddress) order.shippingAddress = realShippingAddress;

      const currentEmail = String(
        order.shippingAddress?.email || ""
      ).toLowerCase();
      const isPlaceholderEmail =
        !currentEmail ||
        currentEmail === "guest@native91.com" ||
        currentEmail === "pending@fastrr-checkout.com" ||
        currentEmail === "customer@native91.com";

      if (isPlaceholderEmail && email && email.includes("@")) {
        order.shippingAddress = order.shippingAddress || {};
        order.shippingAddress.email = email;
        console.log(`✅ Fallback email applied from webhook → ${email}`);
      }

      // ---- Status history ----
      order.statusUpdatedAt = new Date();
      order.statusHistory = order.statusHistory || [];
      order.statusHistory.push({
        status: "Processing",
        updatedAt: new Date(),
        updatedBy: null,
        note:
          isCOD || assumeCOD
            ? `COD order confirmed via Shiprocket (Total: ₹${order.totalPrice}, Delivery: ₹${deliveryCharge}, COD: ₹${codCharges})`
            : `Paid via ${order.paymentMethod} (Total: ₹${order.totalPrice}, Delivery: ₹${deliveryCharge})`,
      });

      console.log("💾 SAVING ORDER (pre-push):", {
        totalPrice: order.totalPrice,
        subtotal: order.subtotal,
        codCharges: order.codCharges,
        deliveryCharge: order.deliveryCharge,
        paymentMethod: order.paymentMethod,
      });

      await order.save();

      // ---- Stock decrement ----
      for (const item of order.items) {
        if (item.variantId) {
          await Product.updateOne(
            { _id: item.productId, "variants._id": item.variantId },
            { $inc: { "variants.$.stock": -item.quantity } }
          );
        } else {
          await Product.findByIdAndUpdate(item.productId, {
            $inc: { stock: -item.quantity },
          });
        }
      }

      await Cart.findOneAndDelete({ guestId: order.guestId });

      // ---- Push to Shiprocket Logistics ----
      await pushOrderToShiprocket(order);

      // ---- 🆕 POST-PUSH: fetch COD charges from Shiprocket API ----
      try {
        const numericOrderId =
          order.shiprocketLogisticsOrderId &&
          /^\d+$/.test(String(order.shiprocketLogisticsOrderId))
            ? order.shiprocketLogisticsOrderId
            : order.shipments?.[0]?.orderId &&
              /^\d+$/.test(String(order.shipments[0].orderId))
            ? String(order.shipments[0].orderId)
            : null;
        const shipmentId = order.shipments?.[0]?.shipmentId || null;

        if (numericOrderId || shipmentId) {
          console.log(
            `🔎 Post-push API fetch → orderId=${numericOrderId}, shipmentId=${shipmentId}`
          );
          const apiAmounts = await fetchShiprocketOrderAmounts(
            numericOrderId,
            shipmentId
          );

          if (apiAmounts) {
            let changed = false;

            if (
              apiAmounts.codCharges > 0 &&
              apiAmounts.codCharges !== order.codCharges
            ) {
              order.codCharges = apiAmounts.codCharges;
              changed = true;
              console.log(`✅ Post-push COD: ₹${apiAmounts.codCharges}`);
            }

            if (
              apiAmounts.shippingCharges > 0 &&
              apiAmounts.shippingCharges !== order.deliveryCharge
            ) {
              order.deliveryCharge = apiAmounts.shippingCharges;
              order.shippingCharge = apiAmounts.shippingCharges;
              changed = true;
              console.log(
                `✅ Post-push delivery: ₹${apiAmounts.shippingCharges}`
              );
            }

            // ✅ CRITICAL: never let API total be smaller than computed min
            const minExpectedTotal =
              Number(order.subtotal || 0) +
              Number(order.deliveryCharge || 0) +
              Number(order.codCharges || 0);

            if (
              apiAmounts.totalPayable > 0 &&
              apiAmounts.totalPayable >= minExpectedTotal &&
              apiAmounts.totalPayable !== order.totalPrice
            ) {
              order.totalPrice = apiAmounts.totalPayable;
              changed = true;
              console.log(
                `✅ Post-push total: ₹${apiAmounts.totalPayable}`
              );
            } else if (
              apiAmounts.totalPayable > 0 &&
              apiAmounts.totalPayable < minExpectedTotal
            ) {
              console.log(
                `⚠️ API total ₹${apiAmounts.totalPayable} < min ₹${minExpectedTotal} — keeping computed`
              );
            }

            // ✅ Always enforce totalPrice >= subtotal + delivery + cod
            const recalculated =
              Number(order.subtotal || 0) +
              Number(order.deliveryCharge || 0) +
              Number(order.codCharges || 0);
            if (order.totalPrice < recalculated) {
              order.totalPrice = recalculated;
              changed = true;
              console.log(`✅ Recalculated totalPrice: ₹${recalculated}`);
            }

            if (changed) {
              order.statusHistory.push({
                status: "Processing",
                updatedAt: new Date(),
                updatedBy: null,
                note: `Charges synced from Shiprocket API: Delivery ₹${order.deliveryCharge}, COD ₹${order.codCharges}, Total ₹${order.totalPrice}`,
              });
              await order.save();
              console.log("💾 Order re-saved with API charges");
            }
          }
        }
      } catch (e) {
        console.warn("⚠️ Post-push API fetch failed:", e.message);
      }

      // ---- Emails ----
      await sendOrderEmails(order);

      return res.json({
        success: true,
        orderId: order._id,
        type: "ORDER_PLACED",
        totalPrice: order.totalPrice,
        codCharges: order.codCharges || 0,
        deliveryCharge: order.deliveryCharge || 0,
      });
    }

    // ============================================================
    // CASE 2: PAYMENT_INITIATED
    // ============================================================
    if (latest_stage === "PAYMENT_INITIATED") {
      console.log(`🟡 PAYMENT_INITIATED — saving address + charges`);

      if (realShippingAddress) order.shippingAddress = realShippingAddress;
      if (codCharges > 0) order.codCharges = codCharges;
      if (deliveryCharge > 0) {
        order.deliveryCharge = deliveryCharge;
        order.shippingCharge = deliveryCharge;
        console.log(`✅ PAYMENT_INITIATED delivery: ₹${deliveryCharge}`);
      }
      if (cart_id) order.fastrrCartId = cart_id;
      await order.save();

      return res.json({
        success: true,
        orderId: order._id,
        type: "PAYMENT_INITIATED",
      });
    }

    // ============================================================
    // CASE 3: INIT
    // ============================================================
    if (latest_stage === "INIT") {
      if (cart_id) order.fastrrCartId = cart_id;
      await order.save();
      return res.json({ success: true, orderId: order._id, type: "INIT" });
    }

    // ============================================================
    // CASE 4: CANCELLED / FAILED
    // ============================================================
    if (latest_stage === "CANCELLED" || latest_stage === "FAILED") {
      order.paymentStatus = "Failed";
      order.orderStatus = "Cancelled";
      order.statusUpdatedAt = new Date();
      order.statusHistory = order.statusHistory || [];
      order.statusHistory.push({
        status: "Cancelled",
        updatedAt: new Date(),
        updatedBy: null,
        note: `Auto-cancelled via Shiprocket (${latest_stage})`,
      });
      await order.save();
      return res.json({
        success: true,
        orderId: order._id,
        type: latest_stage,
      });
    }

    res.json({ success: true, orderId: order._id, type: "UNKNOWN" });
  } catch (err) {
    console.error("Shiprocket webhook error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ============================================
// SHIPROCKET LOGISTICS WEBHOOK
// ============================================
router.post("/shiprocket-logistics-webhook", async (req, res) => {
  try {
    console.log("📩 Shiprocket Logistics Webhook received:");
    console.log(JSON.stringify(req.body, null, 2));

    const incomingToken = req.headers["x-api-key"];
    const expectedToken =
      process.env.SHIPROCKET_WEBHOOK_TOKEN || "starlight-secret-2026";

    if (incomingToken && incomingToken !== expectedToken) {
      console.warn(`⚠️ Invalid webhook token`);
      return res.status(401).json({ success: false, message: "Invalid token" });
    }

    const {
      awb,
      current_status,
      shipment_id,
      order_id,
      channel_order_id,
      courier_name,
      scans,
    } = req.body;

    console.log(
      `📦 Webhook → AWB: ${awb}, Status: ${current_status}, Shipment: ${shipment_id}`
    );

    let order = null;

    if (awb) {
      order = await Order.findOne({ "shipments.awbCode": awb });
    }

    if (!order && shipment_id) {
      order = await Order.findOne({
        "shipments.shipmentId": String(shipment_id),
      });
    }

    if (!order && channel_order_id) {
      const nativeOrderId = String(channel_order_id).split("-")[0];
      if (nativeOrderId) {
        order = await Order.findById(nativeOrderId).catch(() => null);
      }
    }

    if (!order) {
      console.warn(`⚠️ No order found for webhook`);
      return res.json({
        success: true,
        message: "Order not found but webhook received",
      });
    }

    console.log(`✅ Order matched: ${order._id}`);

    const statusMap = {
      "PICKED UP": "pickup_scheduled",
      "IN TRANSIT": "in_transit",
      "OUT FOR DELIVERY": "in_transit",
      DELIVERED: "delivered",
      RTO: "cancelled",
      CANCELLED: "cancelled",
      UNDELIVERED: "cancelled",
    };

    const mappedStatus =
      statusMap[String(current_status || "").toUpperCase()] || "created";

    order.shipments = (order.shipments || []).map((s) => {
      const shipmentObj = s.toObject ? s.toObject() : s;
      if (
        shipmentObj.awbCode === awb ||
        shipmentObj.shipmentId === String(shipment_id)
      ) {
        return {
          ...shipmentObj,
          status: mappedStatus,
          trackingUrl: awb
            ? `https://www.shiprocket.in/tracking?awb=${awb}`
            : shipmentObj.trackingUrl,
        };
      }
      return shipmentObj;
    });

    if (mappedStatus === "delivered") {
      order.orderStatus = "Delivered";
    } else if (mappedStatus === "in_transit") {
      order.orderStatus = "Shipped";
    } else if (mappedStatus === "cancelled") {
      order.orderStatus = "Cancelled";
    }

    order.statusUpdatedAt = new Date();
    order.statusHistory = order.statusHistory || [];
    order.statusHistory.push({
      status: order.orderStatus,
      updatedAt: new Date(),
      updatedBy: null,
      note: `Shiprocket Logistics: ${current_status} (AWB: ${awb || "N/A"})`,
    });

    await order.save();

    console.log(
      `✅ Order ${order._id} updated → ${order.orderStatus} (${mappedStatus})`
    );

    res.json({ success: true, orderId: order._id });
  } catch (err) {
    console.error("❌ Shiprocket Logistics webhook error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ============================================
// SHIPROCKET CHECKOUT — CONFIRM (from frontend)
// ============================================
router.post("/shiprocket-confirm", async (req, res) => {
  try {
    const {
      orderId,
      shiprocketPaymentId,
      shiprocketOrderId,
      status,
      totalAmountPayable,
      codCharges,
      deliveryCharge,
      shippingCharges,
    } = req.body;

    if (!orderId) {
      return res
        .status(400)
        .json({ success: false, message: "orderId required" });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }

    if (order.orderStatus !== "PENDING_PAYMENT") {
      console.log(
        `ℹ️ Order ${order._id} already processed (${order.orderStatus}) — skipping confirm`
      );
      return res.json({ success: true, order, alreadyProcessed: true });
    }

    if (status === "success") {
      order.paymentStatus = "Paid";
      order.orderStatus = "Processing";
      order.shiprocketPaymentId = shiprocketPaymentId || null;
      order.shiprocketOrderId =
        shiprocketOrderId || order.shiprocketOrderId || null;

      let apiAmounts = null;
      try {
        const numericOrderId =
          order.shiprocketLogisticsOrderId &&
          /^\d+$/.test(String(order.shiprocketLogisticsOrderId))
            ? order.shiprocketLogisticsOrderId
            : null;
        const shipmentId = order.shipments?.[0]?.shipmentId || null;
        if (numericOrderId || shipmentId) {
          apiAmounts = await fetchShiprocketOrderAmounts(
            numericOrderId,
            shipmentId
          );
        }
      } catch (e) {
        console.warn("⚠️ Confirm API fetch threw:", e.message);
      }

      const payableNum = Number(
        totalAmountPayable || apiAmounts?.totalPayable || 0
      );
      const codNum = Number(codCharges || apiAmounts?.codCharges || 0);
      const delivNum = Number(
        deliveryCharge ||
          shippingCharges ||
          apiAmounts?.shippingCharges ||
          0
      );

      if (payableNum > 0) order.totalPrice = payableNum;
      if (codNum > 0) order.codCharges = codNum;
      if (delivNum > 0) {
        order.deliveryCharge = delivNum;
        order.shippingCharge = delivNum;
      }

      // Guard totalPrice
      const recalculated =
        Number(order.subtotal || 0) +
        Number(order.deliveryCharge || 0) +
        Number(order.codCharges || 0);
      if (order.totalPrice < recalculated) {
        order.totalPrice = recalculated;
      }

      order.statusUpdatedAt = new Date();
      order.statusHistory = order.statusHistory || [];
      order.statusHistory.push({
        status: "Processing",
        updatedAt: new Date(),
        updatedBy: null,
        note: `Confirmed via frontend (Total: ₹${order.totalPrice}, Delivery: ₹${order.deliveryCharge || 0}, COD: ₹${order.codCharges || 0})`,
      });

      for (const item of order.items) {
        if (item.variantId) {
          await Product.updateOne(
            { _id: item.productId, "variants._id": item.variantId },
            { $inc: { "variants.$.stock": -item.quantity } }
          );
        } else {
          await Product.findByIdAndUpdate(item.productId, {
            $inc: { stock: -item.quantity },
          });
        }
      }

      await Cart.findOneAndDelete({ guestId: order.guestId });
      await pushOrderToShiprocket(order);
      await sendOrderEmails(order);
    } else {
      order.paymentStatus = "Failed";
      order.orderStatus = "Cancelled";
    }

    await order.save();
    res.json({ success: true, order });
  } catch (err) {
    console.error("Confirm error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ============================================
// GET ORDERS BY GUEST — FILTERED
// ============================================
router.get("/guest/:guestId", async (req, res) => {
  try {
    const filter = getVisibleOrdersFilter({ guestId: req.params.guestId });
    const orders = await Order.find(filter).sort({ createdAt: -1 });

    console.log(`📋 Guest orders: ${orders.length} visible`);
    res.json(orders);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// ============================================
// GET USER ORDERS — FILTERED
// ============================================
router.get("/user/:userId", async (req, res) => {
  try {
    const filter = getVisibleOrdersFilter({ userId: req.params.userId });
    const orders = await Order.find(filter).sort({ createdAt: -1 });

    console.log(`📋 User orders: ${orders.length} visible`);
    res.json(orders);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// ============================================
// GET SINGLE ORDER
// ============================================
router.get("/single/:orderId", async (req, res) => {
  try {
    const order = await Order.findById(req.params.orderId);
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// ============================================
// CHECK FASTRR COMPATIBILITY
// ============================================
router.post("/check-fastrr-compatibility", async (req, res) => {
  try {
    const { cartItems } = req.body;

    if (!cartItems || !Array.isArray(cartItems) || cartItems.length === 0) {
      return res
        .status(400)
        .json({ compatible: false, reason: "Cart is empty" });
    }

    const BASE_URL =
      process.env.BACKEND_URL || "https://api.native91.com";
    let apiProducts = [];

    try {
      const apiRes = await axios.get(
        `${BASE_URL}/api/v2/products?page=1&limit=500`,
        { timeout: 10000 }
      );
      apiProducts = apiRes.data?.data?.products || [];
    } catch (apiErr) {
      return res
        .status(500)
        .json({ compatible: false, reason: "Fastrr catalog unavailable" });
    }

    for (const item of cartItems) {
      let productName = (item.name || "").trim();

      if (item.productId) {
        try {
          const product = await Product.findById(item.productId);
          if (product)
            productName = (
              product.name ||
              product.ProductName ||
              productName
            ).trim();
        } catch (dbErr) {}
      }

      if (!productName)
        return res.json({ compatible: false, reason: "Product name missing" });

      const lowerName = productName.toLowerCase();
      const normalizedName = normalizeString(productName);

      let matched = apiProducts.find(
        (p) => (p.title || "").trim().toLowerCase() === lowerName
      );
      if (!matched)
        matched = apiProducts.find(
          (p) => normalizeString(p.title) === normalizedName
        );

      if (!matched) {
        return res.json({
          compatible: false,
          reason: `"${productName}" is not yet available for Fastrr checkout.`,
          productName,
        });
      }
    }

    return res.json({ compatible: true });
  } catch (error) {
    return res
      .status(500)
      .json({ compatible: false, reason: "Check failed", error: error.message });
  }
});

// ============================================
// FASTrr STATUS CHECK
// ============================================
router.get("/fastrr-status/:productId", async (req, res) => {
  try {
    const product = await Product.findById(req.params.productId);
    if (!product)
      return res.json({ synced: false, reason: "product_not_found" });

    const BASE_URL =
      process.env.BACKEND_URL || "https://api.native91.com";
    const apiRes = await axios.get(
      `${BASE_URL}/api/v2/products?limit=500`,
      { timeout: 10000 }
    );
    const apiProducts = apiRes.data?.data?.products || [];

    const productName = (product.name || "").trim();
    const normalizedDbName = normalizeString(productName);

    const matched = apiProducts.find(
      (p) => normalizeString(p.title) === normalizedDbName
    );

    res.json({
      synced: !!matched,
      productName,
      matchedTitle: matched?.title || null,
    });
  } catch (err) {
    console.error("Fastrr status check error:", err.message);
    res.json({
      synced: false,
      reason: "api_error",
      error: err.message,
    });
  }
});

// ============================================
// STANDARD PLACE ORDER (COD/PayU)
// ============================================
router.post("/place", async (req, res) => {
  const { guestId, shippingAddress, paymentMethod, couponCode } = req.body;

  if (!guestId || !shippingAddress) {
    return res
      .status(400)
      .json({ success: false, message: "Incomplete data" });
  }

  try {
    const cart = await Cart.findOne({ guestId });
    if (!cart || cart.items.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "Cart is empty" });
    }

    const itemsWithVendorInfo = await Promise.all(
      cart.items.map(async (item) => {
        const product = await Product.findById(item.productId).populate({
          path: "vendorId",
          select: "company name email _id",
        });

        let company = null;
        let vendorId = null;

        if (product?.vendorId) {
          vendorId = product.vendorId._id || product.vendorId;
        }
        if (!vendorId && product?.vendor) vendorId = product.vendor;
        if (!vendorId && item.company) {
          const v = await Vendor.findOne({
            company: { $regex: new RegExp(`^${item.company}$`, "i") },
          });
          if (v) vendorId = v._id;
        }

        if (product && product.company) company = product.company;
        else if (product && product.vendorId && product.vendorId.company)
          company = product.vendorId.company;
        else if (product && product.vendor) {
          const vd = await Vendor.findById(product.vendor);
          if (vd && vd.company) company = vd.company;
        }
        if (!company && vendorId) {
          const v = await Vendor.findById(vendorId);
          if (v && v.company) company = v.company;
        }
        if (!company && item.company) company = item.company;

        return {
          productId: item.productId,
          name: item.name || product?.name || "Unknown Product",
          price: item.price || product?.price || 0,
          quantity: item.quantity || 1,
          stock: product?.stock || 0,
          image:
            item.variantImage ||
            (Array.isArray(item.image) ? item.image[0] : item.image) ||
            product?.image?.[0] ||
            null,
          vendorId,
          company: company || "N/A",
          weight: product?.weight || 0.5,
          variantId: item.variantId || null,
          selectedColor: item.selectedColor || "",
          selectedSize: item.selectedSize || "",
          variantImage: item.variantImage || "",
          variantPrice: item.variantPrice || 0,
          customFieldLabel: item.customFieldLabel || null,
          customFieldValue: item.customFieldValue || null,
        };
      })
    );

    for (const item of itemsWithVendorInfo) {
      const product = await Product.findById(item.productId);
      if (!product)
        return res
          .status(404)
          .json({ success: false, message: `Product not found: ${item.name}` });

      if (item.variantId && product.variants?.length > 0) {
        const variant = product.variants.id(item.variantId);
        if (!variant || variant.stock < item.quantity) {
          return res
            .status(400)
            .json({ success: false, message: `Insufficient stock: ${product.name}` });
        }
      } else if (product.stock < item.quantity) {
        return res
          .status(400)
          .json({ success: false, message: `Insufficient stock: ${product.name}` });
      }
    }

    let subtotal = cart.items.reduce((a, i) => a + i.price * i.quantity, 0);
    let totalPrice = subtotal;
    let couponData = {
      code: null,
      discountType: null,
      discountValue: 0,
      discountAmount: 0,
      couponId: null,
    };

    if (couponCode) {
      try {
        const coupon = await Coupon.findOne({
          code: couponCode.toUpperCase(),
          isActive: true,
        });
        if (coupon) {
          const isExpired =
            coupon.expiryDate && new Date(coupon.expiryDate) < new Date();
          const limitReached =
            coupon.usageLimit && (coupon.usageCount || 0) >= coupon.usageLimit;
          const minNotMet =
            coupon.minOrderAmount && subtotal < coupon.minOrderAmount;

          if (!isExpired && !limitReached && !minNotMet) {
            let discount = 0;
            if (coupon.discountType === "percentage") {
              discount = (subtotal * coupon.discountValue) / 100;
              if (coupon.maxDiscountAmount)
                discount = Math.min(discount, coupon.maxDiscountAmount);
            } else {
              discount = Math.min(coupon.discountValue, subtotal);
            }
            totalPrice = subtotal - discount;
            couponData = {
              code: coupon.code,
              discountType: coupon.discountType,
              discountValue: coupon.discountValue,
              discountAmount: Number(discount.toFixed(2)),
              couponId: coupon._id,
            };
            coupon.usageCount = (coupon.usageCount || 0) + 1;
            await coupon.save();
          }
        }
      } catch (couponError) {}
    }

    const order = new Order({
      guestId,
      items: itemsWithVendorInfo.map((item) => ({
        productId: item.productId,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        stockAtPurchase: item.stock,
        image: item.image ? [item.image] : [],
        vendorId: item.vendorId,
        company: item.company,
        weight: item.weight || 0.5,
        variantId: item.variantId || null,
        selectedColor: item.selectedColor || "",
        selectedSize: item.selectedSize || "",
        variantImage: item.variantImage || "",
        variantPrice: item.variantPrice || 0,
        customFieldLabel: item.customFieldLabel || null,
        customFieldValue: item.customFieldValue || null,
      })),
      shippingAddress,
      paymentMethod: paymentMethod || "COD",
      paymentStatus: "Pending",
      subtotal,
      totalPrice,
      coupon: couponData,
      orderStatus: "Pending",
    });

    await order.save();

    for (const item of itemsWithVendorInfo) {
      if (item.variantId) {
        await Product.updateOne(
          { _id: item.productId, "variants._id": item.variantId },
          { $inc: { "variants.$.stock": -item.quantity } }
        );
      } else {
        await Product.findByIdAndUpdate(item.productId, {
          $inc: { stock: -item.quantity },
        });
      }
    }

    await Cart.findOneAndDelete({ guestId });
    await pushOrderToShiprocket(order);
    await sendOrderEmails(order);

    res.json({
      success: true,
      message: "Order placed successfully",
      orderId: order._id,
      order: {
        _id: order._id,
        subtotal: order.subtotal,
        totalPrice: order.totalPrice,
        coupon: order.coupon,
      },
    });
  } catch (err) {
    console.error("Order placement error:", err);
    res
      .status(500)
      .json({ success: false, message: "Server error", error: err.message });
  }
});

module.exports = router;

























// const express = require("express");
// const router = express.Router();
// const crypto = require("crypto");
// const mongoose = require("mongoose");
// const Order = require("../Models/Order");
// const Cart = require("../Models/Cart");
// const Vendor = require("../Models/Vendor");
// const SellerDocument = require("../Models/SellerDocument");
// const Product = require("../Models/Product");
// const Coupon = require("../Models/Coupon");
// const axios = require("axios");

// const emailConfig = require("../Comfig/emailConfig");
// const sendEmail = emailConfig.sendEmail;
// const getCustomerOrderEmail = emailConfig.getCustomerOrderEmail;
// const getAdminOrderEmail = emailConfig.getAdminOrderEmail;
// const getVendorOrderEmail = emailConfig.getVendorOrderEmail;

// const shiprocketService = require("../utils/shiprocketService");

// // ============================================
// // HELPER: Order visibility filter
// // ============================================
// const getVisibleOrdersFilter = (extraFilter = {}) => {
//   return {
//     ...extraFilter,
//     orderStatus: { $nin: ["Cancelled", "PENDING_PAYMENT"] },
//     $and: [
//       {
//         $or: [
//           { "shippingAddress.email": { $ne: "pending@fastrr-checkout.com" } },
//           { "shippingAddress.email": { $exists: false } },
//         ],
//       },
//       {
//         $or: [
//           {
//             paymentMethod: {
//               $in: [
//                 "COD",
//                 "cod",
//                 "Cod",
//                 "Cash on Delivery",
//                 "cash on delivery",
//                 "cash_on_delivery",
//               ],
//             },
//           },
//           { paymentStatus: "Paid" },
//         ],
//       },
//     ],
//   };
// };

// // ============================================
// // HELPER: Find product safely by ObjectId OR slug
// // ============================================
// async function findProductSafe(productIdOrSlug) {
//   if (!productIdOrSlug) return null;

//   const val = String(productIdOrSlug).trim();

//   if (mongoose.Types.ObjectId.isValid(val)) {
//     const byId = await Product.findById(val).populate({
//       path: "vendorId",
//       select: "company name email _id",
//     });
//     if (byId) return byId;
//   }

//   // Fallback: slug lookup so "ruby-bloom-suzani-jacket" doesn't throw CastError
//   const bySlug = await Product.findOne({ slug: val }).populate({
//     path: "vendorId",
//     select: "company name email _id",
//   });
//   return bySlug;
// }

// // ============================================
// // HELPER: Get complete vendor data
// // ============================================
// async function getCompleteVendorData(vendorId) {
//   try {
//     if (!vendorId || !mongoose.Types.ObjectId.isValid(String(vendorId))) return null;
//     const vendor = await Vendor.findById(vendorId);
//     if (!vendor) return null;

//     const sellerDoc = await SellerDocument.findOne({ vendorId: vendorId });

//     return {
//       _id: vendor._id,
//       name: vendor.name || vendor.company,
//       company: vendor.company || "N/A",
//       email: vendor.email,
//       phone: vendor.phone || sellerDoc?.contact?.phone || "9876543210",
//       address: sellerDoc?.contact?.address || "Default Address",
//       city: sellerDoc?.contact?.city || "Mumbai",
//       state: sellerDoc?.contact?.state || "Maharashtra",
//       pincode: sellerDoc?.contact?.pincode || "400001",
//       country: sellerDoc?.contact?.country || "India",
//     };
//   } catch (error) {
//     console.error("Error fetching vendor data:", error.message);
//     return null;
//   }
// }

// // ============================================
// // HELPER: Normalize string
// // ============================================
// const normalizeString = (s) =>
//   (s || "").toString().trim().toLowerCase().replace(/[^\w\s]/g, "").replace(/\s+/g, " ");

// // ============================================
// // HELPER: Send order emails (Customer + Admin + Vendor)
// // ============================================
// async function sendOrderEmails(order) {
//   console.log("=========================================");
//   console.log(`📧 SENDING ORDER EMAILS for Order #${order._id}`);
//   console.log(`   Shipping email: ${order.shippingAddress?.email || "MISSING"}`);
//   console.log("=========================================");

//   // ---- 1. CUSTOMER EMAIL ----
//   try {
//     const customerEmail = order.shippingAddress?.email;
//     if (!customerEmail || !customerEmail.includes("@") || customerEmail === "pending@fastrr-checkout.com") {
//       console.warn("⚠️ Customer email skipped — no valid email on order");
//     } else if (typeof getCustomerOrderEmail === "function") {
//       const html = getCustomerOrderEmail(order, order._id);
//       const result = await sendEmail(customerEmail, `Order Confirmed! - Order #${order._id}`, html);
//       console.log(result.success ? `✅ Customer email SENT to ${customerEmail}` : `❌ Customer email FAILED: ${result.error}`);
//     }
//   } catch (err) {
//     console.error("❌ Customer email exception:", err.message);
//   }

//   // ---- 2. ADMIN EMAIL ----
//   try {
//     const adminEmail = process.env.ADMIN_EMAIL || "orders@native91.com";
//     if (typeof getAdminOrderEmail === "function") {
//       const adminHtml = getAdminOrderEmail(order, order._id);
//       const result = await sendEmail(adminEmail, `New Order - #${order._id}`, adminHtml);
//       console.log(result.success ? `✅ Admin email SENT to ${adminEmail}` : `❌ Admin email FAILED: ${result.error}`);
//     }
//   } catch (err) {
//     console.error("❌ Admin email exception:", err.message);
//   }

//   // ---- 3. VENDOR EMAIL (Group items by vendor) ----
//   try {
//     if (typeof getVendorOrderEmail !== "function") {
//       console.error("❌ getVendorOrderEmail is not a function");
//     } else {
//       const vendorItemsMap = {};
//       for (const item of order.items || []) {
//         const vid = item.vendorId?.toString();
//         if (!vid) continue;
//         if (!vendorItemsMap[vid]) vendorItemsMap[vid] = [];
//         vendorItemsMap[vid].push(item);
//       }

//       const vendorIds = Object.keys(vendorItemsMap);
//       console.log(`📧 Sending vendor emails to ${vendorIds.length} vendor(s)...`);

//       for (const vendorId of vendorIds) {
//         try {
//           const vendorData = await getCompleteVendorData(vendorId);
//           if (!vendorData || !vendorData.email || !vendorData.email.includes("@")) {
//             console.warn(`⚠️ Vendor ${vendorId} has no valid email — skipping`);
//             continue;
//           }

//           const vendorOrder = {
//             ...(order.toObject ? order.toObject() : order),
//             items: vendorItemsMap[vendorId],
//             vendor: vendorData,
//           };

//           const vendorHtml = getVendorOrderEmail(vendorOrder, order._id);
//           const result = await sendEmail(
//             vendorData.email,
//             `New Order - #${order._id} - ${vendorData.company}`,
//             vendorHtml
//           );

//           if (result.success) {
//             console.log(`✅ Vendor email SENT to ${vendorData.email} (${vendorData.company})`);
//           } else {
//             console.error(`❌ Vendor email FAILED for ${vendorData.company}: ${result.error}`);
//           }
//         } catch (vendorErr) {
//           console.error(`❌ Vendor email exception (${vendorId}):`, vendorErr.message);
//         }
//       }
//     }
//   } catch (err) {
//     console.error("❌ Vendor email block error:", err.message);
//   }

//   console.log("=========================================");
// }

// // ============================================
// // HELPER: Push order to Shiprocket Logistics (with AWB)
// // ============================================
// async function pushOrderToShiprocket(order) {
//   try {
//     if (process.env.SHIPROCKET_ENABLED !== "true") {
//       console.log("ℹ️ Shiprocket disabled — skipping push");
//       order.shiprocketSyncStatus = "disabled";
//       await order.save();
//       return;
//     }

//     console.log(`🚀 Pushing order ${order._id} to Shiprocket Logistics...`);
//     console.log(`💰 Order Total: ₹${order.totalPrice}, COD Charges: ₹${order.codCharges || 0}`);

//     const vendorItemsMap = {};
//     for (const item of order.items) {
//       const vid = item.vendorId?.toString();
//       if (!vid) continue;
//       if (!vendorItemsMap[vid]) vendorItemsMap[vid] = [];
//       vendorItemsMap[vid].push(item);
//     }

//     const vendorIds = Object.keys(vendorItemsMap);
//     if (vendorIds.length === 0) {
//       console.warn("⚠️ No vendor IDs found — skipping Shiprocket push");
//       order.shiprocketSyncStatus = "skipped";
//       order.shiprocketError = "No vendor IDs found in items";
//       await order.save();
//       return;
//     }

//     const shipmentResults = [];

//     for (const vendorId of vendorIds) {
//       try {
//         const vendorData = await getCompleteVendorData(vendorId);
//         if (!vendorData) {
//           shipmentResults.push({ vendorId, success: false, error: "Vendor not found" });
//           continue;
//         }

//         const vendorItems = vendorItemsMap[vendorId];
//         const result = await shiprocketService.createVendorShipment(
//           order,
//           vendorData,
//           vendorItems,
//           order.shippingAddress
//         );

//         shipmentResults.push(result);

//         if (result.success) {
//           console.log(`✅ Shipment created for ${vendorData.company}: ${result.shipmentId}`);
//         } else {
//           console.error(`❌ Shipment failed for ${vendorData.company}: ${result.error}`);
//         }
//       } catch (vendorErr) {
//         console.error(`❌ Vendor shipment error (${vendorId}):`, vendorErr.message);
//         shipmentResults.push({ vendorId, success: false, error: vendorErr.message });
//       }
//     }

//     const successfulShipments = shipmentResults.filter((r) => r.success);
//     const shipmentsWithAWB = [];

//     for (const r of successfulShipments) {
//       let awbCode = r.awbCode || "UNKNOWN";
//       let labelUrl = r.labelUrl || "";

//       if (r.shipmentId && r.shipmentId !== "UNKNOWN" && awbCode === "UNKNOWN") {
//         try {
//           console.log(`🚚 Assigning AWB for shipment: ${r.shipmentId}`);
//           const awbResult = await shiprocketService.assignAWB(r.shipmentId);

//           if (awbResult.success) {
//             awbCode = awbResult.awbCode || "UNKNOWN";
//             console.log(`✅ AWB assigned: ${awbCode}`);

//             try {
//               const labelResult = await shiprocketService.generateLabel(r.shipmentId);
//               if (labelResult.success) {
//                 labelUrl = labelResult.labelUrl || "";
//                 console.log(`✅ Label generated`);
//               }
//             } catch (labelErr) {
//               console.warn(`⚠️ Label generation failed: ${labelErr.message}`);
//             }
//           }
//         } catch (awbErr) {
//           console.error(`❌ AWB assign error: ${awbErr.message}`);
//         }
//       }

//       shipmentsWithAWB.push({
//         vendorId: r.vendorId,
//         company: r.company,
//         shipmentId: r.shipmentId,
//         orderId: r.orderId,
//         awbCode: awbCode,
//         labelUrl: labelUrl,
//         status: "created",
//         createdAt: new Date(),
//       });
//     }

//     order.shipments = shipmentsWithAWB;

//     if (successfulShipments.length === shipmentResults.length) {
//       order.shiprocketSyncStatus = "synced";
//     } else if (successfulShipments.length > 0) {
//       order.shiprocketSyncStatus = "partial";
//     } else {
//       order.shiprocketSyncStatus = "failed";
//     }

//     await order.save();
//     console.log(`📦 Shiprocket sync: ${successfulShipments.length}/${shipmentResults.length} — status: ${order.shiprocketSyncStatus}`);
//   } catch (err) {
//     console.error("❌ Shiprocket push error:", err.message);
//     order.shiprocketSyncStatus = "failed";
//     order.shiprocketError = err.message;
//     await order.save();
//   }
// }

// // ============================================
// // ✅ CHECK FASTRR COMPATIBILITY (Restored)
// // ============================================
// router.post("/check-fastrr-compatibility", async (req, res) => {
//   try {
//     const { cartItems } = req.body || {};

//     if (!cartItems || !Array.isArray(cartItems) || cartItems.length === 0) {
//       return res.status(400).json({ compatible: false, reason: "Cart is empty" });
//     }

//     const BASE_URL = process.env.BACKEND_URL || "https://api.native91.com";
//     let apiProducts = [];

//     try {
//       const apiRes = await axios.get(`${BASE_URL}/api/v2/products?page=1&limit=500`, { timeout: 10000 });
//       apiProducts = apiRes.data?.data?.products || [];
//     } catch (apiErr) {
//       console.error("Fastrr catalog fetch error:", apiErr.message);
//       return res.status(500).json({ compatible: false, reason: "Fastrr catalog unavailable" });
//     }

//     for (const item of cartItems) {
//       let productName = (item.name || "").trim();

//       if (item.productId) {
//         try {
//           const product = await findProductSafe(item.productId);
//           if (product) {
//             productName = (product.name || product.ProductName || productName).trim();
//           }
//         } catch (dbErr) {
//           console.warn("findProductSafe error:", dbErr.message);
//         }
//       }

//       if (!productName) {
//         return res.json({ compatible: false, reason: "Product name missing" });
//       }

//       const lowerName = productName.toLowerCase();
//       const normalizedName = normalizeString(productName);

//       let matched = apiProducts.find((p) => (p.title || "").trim().toLowerCase() === lowerName);
//       if (!matched) matched = apiProducts.find((p) => normalizeString(p.title) === normalizedName);

//       if (!matched) {
//         return res.json({
//           compatible: false,
//           reason: `"${productName}" is not yet available for Fastrr checkout.`,
//           productName,
//         });
//       }
//     }

//     return res.json({ compatible: true });
//   } catch (error) {
//     console.error("Compatibility check error:", error);
//     return res.status(500).json({ compatible: false, reason: "Check failed", error: error.message });
//   }
// });

// // ============================================
// // ✅ FASTRR STATUS CHECK (Restored)
// // ============================================
// router.get("/fastrr-status/:productId", async (req, res) => {
//   try {
//     const product = await findProductSafe(req.params.productId);
//     if (!product) return res.json({ synced: false, reason: "product_not_found" });

//     const BASE_URL = process.env.BACKEND_URL || "https://api.native91.com";
//     const apiRes = await axios.get(`${BASE_URL}/api/v2/products?limit=500`, { timeout: 10000 });
//     const apiProducts = apiRes.data?.data?.products || [];

//     const productName = (product.name || "").trim();
//     const normalizedDbName = normalizeString(productName);

//     const matched = apiProducts.find((p) => normalizeString(p.title) === normalizedDbName);

//     res.json({ synced: !!matched, productName, matchedTitle: matched?.title || null });
//   } catch (err) {
//     console.error("Fastrr status check error:", err.message);
//     res.json({ synced: false, reason: "api_error", error: err.message });
//   }
// });

// // ============================================
// // FASTrr CHECKOUT — CREATE ORDER (PENDING_PAYMENT)
// // ============================================
// router.post("/shiprocket-checkout", async (req, res) => {
//   try {
//     const { guestId, shippingAddress, cartItems, couponCode, subtotal, total } = req.body;

//     if (!guestId || !cartItems || cartItems.length === 0) {
//       return res.status(400).json({ success: false, message: "Invalid cart" });
//     }

//     if (!shippingAddress || !shippingAddress.name || !shippingAddress.email) {
//       return res.status(400).json({ success: false, message: "Shipping address required" });
//     }

//     const BASE_URL = process.env.BACKEND_URL || "https://api.native91.com";

//     let apiProducts = [];
//     try {
//       const apiRes = await axios.get(`${BASE_URL}/api/v2/products?page=1&limit=500`, { timeout: 10000 });
//       apiProducts = apiRes.data?.data?.products || [];
//       console.log(`📦 Fetched ${apiProducts.length} Fastrr products`);
//     } catch (apiErr) {
//       console.error("❌ Failed to fetch Fastrr catalog:", apiErr.message);
//       return res.status(500).json({
//         success: false,
//         code: "FASTRR_CATALOG_UNAVAILABLE",
//         message: "Fastrr catalog temporarily unavailable. Please use standard checkout.",
//       });
//     }

//     const itemsWithVendorInfo = [];

//     for (const item of cartItems) {
//       const product = await findProductSafe(item.productId);

//       if (!product) {
//         return res.status(404).json({ success: false, message: `Product not found: ${item.name}` });
//       }

//       let effectiveStock = product.stock || 0;
//       let variantIdx = 0;
//       let variantDoc = null;

//       if (item.variantId && product.variants && product.variants.length > 0) {
//         variantDoc = product.variants.id(item.variantId);
//         if (!variantDoc) {
//           return res.status(400).json({ success: false, message: `Variant not found for ${product.name}` });
//         }
//         effectiveStock = variantDoc.stock || 0;
//         variantIdx = product.variants.findIndex(
//           (v) => v._id && v._id.toString() === item.variantId.toString()
//         );
//         if (variantIdx < 0) variantIdx = 0;
//       }

//       if (effectiveStock < item.quantity) {
//         return res.status(400).json({
//           success: false,
//           message: `Insufficient stock for ${product.name}. Available: ${effectiveStock}`,
//         });
//       }

//       let vendorId = null;
//       if (product.vendorId && product.vendorId._id) vendorId = product.vendorId._id;
//       else if (product.vendorId) vendorId = product.vendorId;
//       else if (product.vendor) vendorId = product.vendor;

//       const productName = (product.name || product.ProductName || "").trim();

//       let matchedApiProduct = apiProducts.find((p) => {
//         const apiTitle = (p.title || "").trim().toLowerCase();
//         return apiTitle === productName.toLowerCase();
//       });

//       if (!matchedApiProduct) {
//         const normalizedDbName = normalizeString(productName);
//         matchedApiProduct = apiProducts.find((p) => normalizeString(p.title) === normalizedDbName);
//       }

//       if (!matchedApiProduct) {
//         return res.status(400).json({
//           success: false,
//           code: "FASTRR_CATALOG_MISSING",
//           message: `"${productName}" is not yet available for Fastrr checkout. Please use standard checkout.`,
//           productName,
//           productId: item.productId,
//         });
//       }

//       let shiprocketVariantId = null;

//       if (matchedApiProduct.variants && matchedApiProduct.variants.length > 0) {
//         if (variantDoc) {
//           const variantTitle = (variantDoc.color || variantDoc.size || variantDoc.variant || "").trim().toLowerCase();
//           const matchedApiVariant = matchedApiProduct.variants.find((av) => {
//             const apiVariantTitle = (av.title || "").trim().toLowerCase();
//             return apiVariantTitle === variantTitle;
//           });

//           if (matchedApiVariant) {
//             shiprocketVariantId = matchedApiVariant.id;
//           } else {
//             shiprocketVariantId = matchedApiProduct.variants[variantIdx]?.id
//               || matchedApiProduct.variants[0]?.id
//               || null;
//           }
//         } else {
//           shiprocketVariantId = matchedApiProduct.variants[0]?.id || null;
//         }
//       }

//       if (!shiprocketVariantId) {
//         return res.status(400).json({
//           success: false,
//           code: "FASTRR_VARIANT_MISSING",
//           message: `Variant for "${productName}" is not available in Fastrr catalog. Please use standard checkout.`,
//         });
//       }

//       itemsWithVendorInfo.push({
//         productId: product._id, // always store valid ObjectId
//         variantId: item.variantId || null,
//         shiprocketVariantId,
//         name: item.name || product.name,
//         price: item.price || product.price,
//         quantity: item.quantity,
//         stock: effectiveStock,
//         image: Array.isArray(item.image) ? item.image : [item.image],
//         vendorId,
//         company: product.company || product.vendorId?.company || "N/A",
//         weight: product.weight || 0.5,
//         selectedColor: item.selectedColor || "",
//         selectedSize: item.selectedSize || "",
//         variantImage: item.variantImage || "",
//         variantPrice: item.variantPrice || 0,
//         customFieldLabel: item.customFieldLabel || null,
//         customFieldValue: item.customFieldValue || null,
//         sku: item.sku || "",
//       });
//     }

//     const order = new Order({
//       guestId,
//       items: itemsWithVendorInfo,
//       shippingAddress,
//       paymentMethod: "Shiprocket",
//       paymentStatus: "Pending",
//       subtotal,
//       totalPrice: total,
//       orderStatus: "PENDING_PAYMENT",
//       coupon: couponCode
//         ? { code: couponCode, discountAmount: Number((subtotal - total).toFixed(2)) }
//         : { code: null, discountAmount: 0 },
//     });

//     await order.save();

//     const accessTokenPayload = {
//       cart_data: {
//         items: itemsWithVendorInfo.map((i) => ({
//           variant_id: String(i.shiprocketVariantId),
//           quantity: Number(i.quantity),
//         })),
//       },
//       redirect_url: `${process.env.FRONTEND_URL}/order-complete?orderId=${order._id}`,
//       timestamp: new Date().toISOString(),
//     };

//     const payloadString = JSON.stringify(accessTokenPayload);
//     const hmac = crypto
//       .createHmac("sha256", process.env.SHIPROCKET_CHECKOUT_SECRET)
//       .update(payloadString)
//       .digest("base64");

//     let accessToken = null;
//     let shiprocketOrderId = null;

//     try {
//       const tokenResponse = await axios.post(
//         "https://checkout-api.shiprocket.com/api/v1/access-token/checkout",
//         payloadString,
//         {
//           headers: {
//             "X-Api-Key": process.env.SHIPROCKET_CHECKOUT_API_KEY,
//             "X-Api-HMAC-SHA256": hmac,
//             "Content-Type": "application/json",
//           },
//           timeout: 15000,
//         }
//       );

//       accessToken = tokenResponse.data?.result?.token || tokenResponse.data?.token || null;
//       shiprocketOrderId = tokenResponse.data?.result?.data?.order_id
//         || tokenResponse.data?.result?.order_id
//         || tokenResponse.data?.order_id
//         || null;

//       const fastrrCartId =
//         tokenResponse.data?.result?.data?.cart_id ||
//         tokenResponse.data?.result?.cart_id ||
//         tokenResponse.data?.cart_id ||
//         null;

//       if (shiprocketOrderId) {
//         order.shiprocketOrderId = shiprocketOrderId;
//         if (fastrrCartId) order.fastrrCartId = fastrrCartId;
//         await order.save();
//       }
//     } catch (tokenErr) {
//       console.error("❌ Fastrr Token API error:", tokenErr.response?.data || tokenErr.message);
//       return res.status(500).json({
//         success: false,
//         message: "Failed to generate checkout token",
//       });
//     }

//     if (!accessToken) {
//       return res.status(500).json({ success: false, message: "No access token received from Fastrr" });
//     }

//     res.json({
//       success: true,
//       orderId: order._id,
//       accessToken,
//       shiprocketOrderId,
//       fastrrCartId: order.fastrrCartId,
//     });
//   } catch (err) {
//     console.error("Shiprocket checkout create error:", err);
//     res.status(500).json({ success: false, message: err.message });
//   }
// });

// // ============================================
// // FASTrr CHECKOUT — ORDER WEBHOOK
// // ============================================
// router.post("/shiprocket-webhook", async (req, res) => {
//   try {
//     console.log("🔥 FASTRR WEBHOOK HIT:", JSON.stringify(req.body, null, 2));

//     const {
//       cart_id,
//       latest_stage,
//       email,
//       phone_number,
//       total_price,
//       total_amount_payable,
//       shipping_address,
//       paymentDetails,
//       order_id,
//       payment_method,
//       payment_type,
//       is_cod,
//     } = req.body;

//     const codCharges = Number(
//       paymentDetails?.codCharges ||
//       paymentDetails?.cod_charges ||
//       req.body.codCharges ||
//       req.body.cod_charges ||
//       0
//     );

//     const rawPaymentMode = String(
//       paymentDetails?.paymentMode || payment_method || payment_type || ""
//     ).toLowerCase().trim();

//     const isCOD =
//       is_cod === true ||
//       is_cod === "true" ||
//       rawPaymentMode === "cod" ||
//       rawPaymentMode === "cash on delivery" ||
//       rawPaymentMode === "cash_on_delivery";

//     const isPaid =
//       latest_stage === "ORDER_PLACED" &&
//       !isCOD &&
//       (paymentDetails?.transactionId ||
//         ["upi", "card", "netbanking", "wallet", "prepaid"].includes(rawPaymentMode));

//     const assumeCOD = latest_stage === "ORDER_PLACED" && !isPaid && !rawPaymentMode;

//     let order = null;
//     let matchSource = null;

//     if (cart_id) {
//       order = await Order.findOne({ fastrrCartId: cart_id });
//       if (order) matchSource = "fastrrCartId";
//     }

//     if (!order && order_id) {
//       order = await Order.findOne({ shiprocketOrderId: order_id });
//       if (order) matchSource = "shiprocketOrderId";
//     }

//     if (!order && (email || phone_number)) {
//       const orConditions = [];
//       if (email) orConditions.push({ "shippingAddress.email": email });
//       if (phone_number) orConditions.push({ "shippingAddress.phone": phone_number });

//       order = await Order.findOne({
//         paymentMethod: "Shiprocket",
//         orderStatus: "PENDING_PAYMENT",
//         $and: [
//           { $or: [{ fastrrCartId: null }, { fastrrCartId: { $exists: false } }] },
//           { $or: orConditions },
//         ],
//         createdAt: { $gte: new Date(Date.now() - 60 * 60 * 1000) },
//       }).sort({ createdAt: -1 });
//       if (order) matchSource = "email/phone";
//     }

//     if (!order) {
//       order = await Order.findOne({
//         paymentMethod: "Shiprocket",
//         orderStatus: "PENDING_PAYMENT",
//         $or: [{ fastrrCartId: null }, { fastrrCartId: { $exists: false } }],
//         createdAt: { $gte: new Date(Date.now() - 30 * 60 * 1000) },
//       }).sort({ createdAt: -1 });
//       if (order) matchSource = "recent-fallback";
//     }

//     if (!order) {
//       console.warn("⚠️ No matching order found. cart_id:", cart_id);
//       return res.json({ success: true, message: "Order not found" });
//     }

//     console.log(`✅ Order matched via ${matchSource}: ${order._id}`);

//     const finalTotalPrice = Number(total_amount_payable || total_price || order.totalPrice || 0);

//     if (cart_id && !order.fastrrCartId) {
//       order.fastrrCartId = cart_id;
//     }

//     if (order.orderStatus === "Cancelled") {
//       await order.save();
//       return res.json({ success: true, message: "Order cancelled" });
//     }

//     const buildAddressFromFastrr = (addr, fallbackEmail, fallbackPhone) => {
//       if (!addr) return null;
//       const fullName = `${addr.first_name || ""} ${addr.last_name || ""}`.trim() || addr.name || "Customer";
//       return {
//         name: fullName,
//         email: fallbackEmail && fallbackEmail !== "pending@fastrr-checkout.com"
//           ? fallbackEmail
//           : (order.shippingAddress?.email && order.shippingAddress.email !== "pending@fastrr-checkout.com"
//             ? order.shippingAddress.email
//             : fallbackEmail || "customer@native91.com"),
//         phone: addr.phone || fallbackPhone || order.shippingAddress?.phone || "",
//         address: [addr.address1, addr.address2].filter(Boolean).join(", ") || "Address not provided",
//         city: addr.city || "",
//         state: addr.state || "",
//         pincode: addr.zip || addr.pincode || "",
//         country: addr.country || "India",
//       };
//     };

//     const realShippingAddress = buildAddressFromFastrr(shipping_address, email, phone_number);

//     if (latest_stage === "ORDER_PLACED") {
//       if (order.orderStatus !== "PENDING_PAYMENT") {
//         return res.json({ success: true, orderId: order._id, type: "ALREADY_PROCESSED" });
//       }

//       if (isCOD || assumeCOD) {
//         order.paymentMethod = "COD";
//         order.paymentStatus = "Pending";
//       } else if (isPaid) {
//         order.paymentMethod = "Prepaid";
//         order.paymentStatus = "Paid";
//         if (paymentDetails?.transactionId) {
//           order.shiprocketPaymentId = String(paymentDetails.transactionId);
//         }
//       } else {
//         order.paymentMethod = "COD";
//         order.paymentStatus = "Pending";
//       }

//       order.orderStatus = "Processing";

//       if (finalTotalPrice > 0) order.totalPrice = finalTotalPrice;
//       if (codCharges > 0) order.codCharges = codCharges;
//       if (realShippingAddress) order.shippingAddress = realShippingAddress;

//       const currentEmail = String(order.shippingAddress?.email || "").toLowerCase();
//       const isPlaceholder =
//         !currentEmail ||
//         currentEmail === "guest@native91.com" ||
//         currentEmail === "pending@fastrr-checkout.com" ||
//         currentEmail === "customer@native91.com";

//       if (isPlaceholder && email && email.includes("@") && email !== "pending@fastrr-checkout.com") {
//         order.shippingAddress = order.shippingAddress || {};
//         order.shippingAddress.email = email;
//       }

//       order.statusUpdatedAt = new Date();
//       order.statusHistory = order.statusHistory || [];
//       order.statusHistory.push({
//         status: "Processing",
//         updatedAt: new Date(),
//         updatedBy: null,
//         note: isCOD || assumeCOD
//           ? `COD order confirmed via Fastrr webhook`
//           : `Paid via ${order.paymentMethod} (Fastrr webhook)`,
//       });

//       await order.save();

//       res.json({
//         success: true,
//         orderId: order._id,
//         type: "ORDER_PLACED",
//         totalPrice: order.totalPrice,
//         codCharges: order.codCharges || 0,
//       });

//       (async () => {
//         try {
//           for (const item of order.items) {
//             if (item.variantId) {
//               await Product.updateOne(
//                 { _id: item.productId, "variants._id": item.variantId },
//                 { $inc: { "variants.$.stock": -item.quantity } }
//               );
//             } else {
//               await Product.findByIdAndUpdate(item.productId, { $inc: { stock: -item.quantity } });
//             }
//           }
//           await Cart.findOneAndDelete({ guestId: order.guestId });
//           await pushOrderToShiprocket(order);
//           await sendOrderEmails(order);
//         } catch (bgErr) {
//           console.error("❌ Background order processing error:", bgErr);
//         }
//       })();

//       return;
//     }

//     if (latest_stage === "PAYMENT_INITIATED" || latest_stage === "INIT") {
//       if (realShippingAddress) order.shippingAddress = realShippingAddress;
//       if (cart_id) order.fastrrCartId = cart_id;
//       await order.save();
//       return res.json({ success: true, orderId: order._id, type: latest_stage });
//     }

//     if (latest_stage === "CANCELLED" || latest_stage === "FAILED") {
//       order.paymentStatus = "Failed";
//       order.orderStatus = "Cancelled";
//       order.statusUpdatedAt = new Date();
//       order.statusHistory = order.statusHistory || [];
//       order.statusHistory.push({
//         status: "Cancelled",
//         updatedAt: new Date(),
//         updatedBy: null,
//         note: `Auto-cancelled via Fastrr webhook (${latest_stage})`,
//       });
//       await order.save();
//       return res.json({ success: true, orderId: order._id, type: latest_stage });
//     }

//     res.json({ success: true, orderId: order._id, type: "UNKNOWN" });
//   } catch (err) {
//     console.error("Fastrr webhook error:", err);
//     res.status(500).json({ success: false, message: err.message });
//   }
// });

// // ============================================
// // SHIPROCKET LOGISTICS WEBHOOK
// // ============================================
// router.post("/shiprocket-logistics-webhook", async (req, res) => {
//   try {
//     console.log("📩 Shiprocket Logistics Webhook:", JSON.stringify(req.body, null, 2));

//     const incomingToken = req.headers["x-api-key"];
//     const expectedToken = process.env.SHIPROCKET_WEBHOOK_TOKEN || "starlight-2026";

//     if (incomingToken && incomingToken !== expectedToken) {
//       return res.status(401).json({ success: false, message: "Invalid token" });
//     }

//     const { awb, current_status, shipment_id, channel_order_id } = req.body;

//     let order = null;
//     if (awb) order = await Order.findOne({ "shipments.awbCode": awb });
//     if (!order && shipment_id) order = await Order.findOne({ "shipments.shipmentId": String(shipment_id) });
//     if (!order && channel_order_id) {
//       const nativeOrderId = String(channel_order_id).split("-")[0];
//       if (nativeOrderId) order = await Order.findById(nativeOrderId).catch(() => null);
//     }

//     if (!order) return res.json({ success: true, message: "Order not found" });

//     const statusMap = {
//       "PICKED UP": "pickup_scheduled",
//       "IN TRANSIT": "in_transit",
//       "OUT FOR DELIVERY": "in_transit",
//       "DELIVERED": "delivered",
//       "RTO": "cancelled",
//       "CANCELLED": "cancelled",
//       "UNDELIVERED": "cancelled",
//     };
//     const mappedStatus = statusMap[String(current_status || "").toUpperCase()] || "created";

//     order.shipments = (order.shipments || []).map((s) => {
//       const obj = s.toObject ? s.toObject() : s;
//       if (obj.awbCode === awb || obj.shipmentId === String(shipment_id)) {
//         return {
//           ...obj,
//           status: mappedStatus,
//           trackingUrl: awb ? `https://www.shiprocket.in/tracking?awb=${awb}` : obj.trackingUrl,
//         };
//       }
//       return obj;
//     });

//     if (mappedStatus === "delivered") order.orderStatus = "Delivered";
//     else if (mappedStatus === "in_transit") order.orderStatus = "Shipped";
//     else if (mappedStatus === "cancelled") order.orderStatus = "Cancelled";

//     order.statusUpdatedAt = new Date();
//     order.statusHistory = order.statusHistory || [];
//     order.statusHistory.push({
//       status: order.orderStatus,
//       updatedAt: new Date(),
//       updatedBy: null,
//       note: `Shiprocket Logistics: ${current_status} (AWB: ${awb || "N/A"})`,
//     });

//     await order.save();
//     res.json({ success: true, orderId: order._id });
//   } catch (err) {
//     console.error("❌ Logistics webhook error:", err);
//     res.status(500).json({ success: false, message: err.message });
//   }
// });

// // ============================================
// // FASTrr CHECKOUT — CONFIRM (FROM FRONTEND)
// // ============================================
// router.post("/shiprocket-confirm", async (req, res) => {
//   try {
//     const { orderId, shiprocketPaymentId, shiprocketOrderId, status } = req.body;
//     if (!orderId) return res.status(400).json({ success: false, message: "orderId required" });

//     const order = await Order.findById(orderId);
//     if (!order) return res.status(404).json({ success: false, message: "Order not found" });

//     if (order.orderStatus !== "PENDING_PAYMENT") {
//       return res.json({ success: true, order, alreadyProcessed: true });
//     }

//     if (status === "success") {
//       order.paymentStatus = "Paid";
//       order.paymentMethod = "Prepaid";
//       order.orderStatus = "Processing";
//       order.shiprocketPaymentId = shiprocketPaymentId || null;
//       order.shiprocketOrderId = shiprocketOrderId || order.shiprocketOrderId;
//       order.statusUpdatedAt = new Date();
//       order.statusHistory = order.statusHistory || [];
//       order.statusHistory.push({
//         status: "Processing",
//         updatedAt: new Date(),
//         updatedBy: null,
//         note: "Payment confirmed via frontend /shiprocket-confirm",
//       });

//       await order.save();

//       res.json({ success: true, order });

//       (async () => {
//         try {
//           for (const item of order.items) {
//             if (item.variantId) {
//               await Product.updateOne(
//                 { _id: item.productId, "variants._id": item.variantId },
//                 { $inc: { "variants.$.stock": -item.quantity } }
//               );
//             } else {
//               await Product.findByIdAndUpdate(item.productId, { $inc: { stock: -item.quantity } });
//             }
//           }
//           await Cart.findOneAndDelete({ guestId: order.guestId });
//           await pushOrderToShiprocket(order);
//           await sendOrderEmails(order);
//         } catch (bgErr) {
//           console.error("❌ Background confirm error:", bgErr);
//         }
//       })();
//       return;
//     } else {
//       order.paymentStatus = "Failed";
//       order.orderStatus = "Cancelled";
//       await order.save();
//       return res.json({ success: true, order });
//     }
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// });

// // ============================================
// // GET SINGLE ORDER (Full Info + GA4 Flag)
// // ============================================
// router.get("/single/:orderId", async (req, res) => {
//   try {
//     const order = await Order.findById(req.params.orderId).lean();
//     if (!order) return res.status(404).json({ message: "Order not found" });

//     const itemsWithVendor = await Promise.all(
//       (order.items || []).map(async (item) => {
//         if (item.company && item.company !== "N/A") return item;
//         if (!item.vendorId) return item;
//         try {
//           const vendor = await Vendor.findById(item.vendorId).select("company name").lean();
//           return {
//             ...item,
//             company: vendor?.company || vendor?.name || "N/A",
//           };
//         } catch (e) {
//           return item;
//         }
//       })
//     );

//     const isConfirmed =
//       order.orderStatus !== "PENDING_PAYMENT" &&
//       order.orderStatus !== "Cancelled" &&
//       (order.paymentStatus === "Paid" || order.paymentMethod === "COD");

//     res.json({
//       ...order,
//       items: itemsWithVendor,
//       shouldTrackPurchase: isConfirmed && !order.ga4PurchaseSent,
//     });
//   } catch (err) {
//     res.status(500).json({ message: "Server error" });
//   }
// });

// // ============================================
// // MARK GA4 PURCHASE AS SENT
// // ============================================
// router.post("/mark-purchase-sent/:orderId", async (req, res) => {
//   try {
//     await Order.findByIdAndUpdate(req.params.orderId, { $set: { ga4PurchaseSent: true } });
//     res.json({ success: true });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// });

// // ============================================
// // GET ORDERS BY GUEST / USER
// // ============================================
// router.get("/guest/:guestId", async (req, res) => {
//   try {
//     const filter = getVisibleOrdersFilter({ guestId: req.params.guestId });
//     const orders = await Order.find(filter).sort({ createdAt: -1 });
//     res.json(orders);
//   } catch (err) {
//     res.status(500).json({ message: "Server error" });
//   }
// });

// router.get("/user/:userId", async (req, res) => {
//   try {
//     const filter = getVisibleOrdersFilter({ userId: req.params.userId });
//     const orders = await Order.find(filter).sort({ createdAt: -1 });
//     res.json(orders);
//   } catch (err) {
//     res.status(500).json({ message: "Server error" });
//   }
// });

// // ============================================
// // STANDARD PLACE ORDER (COD/PayU)
// // ============================================
// router.post("/place", async (req, res) => {
//   const { guestId, shippingAddress, paymentMethod, couponCode } = req.body;
//   if (!guestId || !shippingAddress) {
//     return res.status(400).json({ success: false, message: "Incomplete data" });
//   }

//   try {
//     const cart = await Cart.findOne({ guestId });
//     if (!cart || cart.items.length === 0) {
//       return res.status(400).json({ success: false, message: "Cart is empty" });
//     }

//     const itemsWithVendorInfo = await Promise.all(
//       cart.items.map(async (item) => {
//         const product = await findProductSafe(item.productId);

//         let company = product?.company || product?.vendorId?.company || item.company || "N/A";
//         let vendorId = product?.vendorId?._id || product?.vendorId || product?.vendor || null;

//         if (!vendorId && item.company) {
//           const v = await Vendor.findOne({ company: { $regex: new RegExp(`^${item.company}$`, "i") } });
//           if (v) vendorId = v._id;
//         }

//         return {
//           productId: product?._id || item.productId,
//           name: item.name || product?.name || "Unknown Product",
//           price: item.price || product?.price || 0,
//           quantity: item.quantity || 1,
//           stock: product?.stock || 0,
//           image: item.variantImage || (Array.isArray(item.image) ? item.image[0] : item.image) || product?.image?.[0] || null,
//           vendorId,
//           company,
//           weight: product?.weight || 0.5,
//           variantId: item.variantId || null,
//           selectedColor: item.selectedColor || "",
//           selectedSize: item.selectedSize || "",
//           variantImage: item.variantImage || "",
//           variantPrice: item.variantPrice || 0,
//           customFieldLabel: item.customFieldLabel || null,
//           customFieldValue: item.customFieldValue || null,
//         };
//       })
//     );

//     let subtotal = cart.items.reduce((a, i) => a + i.price * i.quantity, 0);
//     let totalPrice = subtotal;
//     let couponData = { code: null, discountType: null, discountValue: 0, discountAmount: 0, couponId: null };

//     if (couponCode) {
//       try {
//         const coupon = await Coupon.findOne({ code: couponCode.toUpperCase(), isActive: true });
//         if (coupon) {
//           const isExpired = coupon.expiryDate && new Date(coupon.expiryDate) < new Date();
//           const limitReached = coupon.usageLimit && (coupon.usageCount || 0) >= coupon.usageLimit;
//           const minNotMet = coupon.minOrderAmount && subtotal < coupon.minOrderAmount;

//           if (!isExpired && !limitReached && !minNotMet) {
//             let discount = 0;
//             if (coupon.discountType === "percentage") {
//               discount = (subtotal * coupon.discountValue) / 100;
//               if (coupon.maxDiscountAmount) discount = Math.min(discount, coupon.maxDiscountAmount);
//             } else {
//               discount = Math.min(coupon.discountValue, subtotal);
//             }
//             totalPrice = subtotal - discount;
//             couponData = {
//               code: coupon.code,
//               discountType: coupon.discountType,
//               discountValue: coupon.discountValue,
//               discountAmount: Number(discount.toFixed(2)),
//               couponId: coupon._id,
//             };
//             coupon.usageCount = (coupon.usageCount || 0) + 1;
//             await coupon.save();
//           }
//         }
//       } catch (couponError) {}
//     }

//     const order = new Order({
//       guestId,
//       items: itemsWithVendorInfo.map((item) => ({
//         productId: item.productId,
//         name: item.name,
//         price: item.price,
//         quantity: item.quantity,
//         stockAtPurchase: item.stock,
//         image: item.image ? [item.image] : [],
//         vendorId: item.vendorId,
//         company: item.company,
//         weight: item.weight || 0.5,
//         variantId: item.variantId || null,
//         selectedColor: item.selectedColor || "",
//         selectedSize: item.selectedSize || "",
//         variantImage: item.variantImage || "",
//         variantPrice: item.variantPrice || 0,
//         customFieldLabel: item.customFieldLabel || null,
//         customFieldValue: item.customFieldValue || null,
//       })),
//       shippingAddress,
//       paymentMethod: paymentMethod || "COD",
//       paymentStatus: "Pending",
//       subtotal,
//       totalPrice,
//       coupon: couponData,
//       orderStatus: "Pending",
//     });

//     await order.save();

//     for (const item of itemsWithVendorInfo) {
//       if (item.variantId) {
//         await Product.updateOne(
//           { _id: item.productId, "variants._id": item.variantId },
//           { $inc: { "variants.$.stock": -item.quantity } }
//         );
//       } else {
//         await Product.findByIdAndUpdate(item.productId, { $inc: { stock: -item.quantity } });
//       }
//     }

//     await Cart.findOneAndDelete({ guestId });
//     await pushOrderToShiprocket(order);
//     await sendOrderEmails(order);

//     res.json({
//       success: true,
//       message: "Order placed successfully",
//       orderId: order._id,
//       order: { _id: order._id, subtotal: order.subtotal, totalPrice: order.totalPrice, coupon: order.coupon },
//     });
//   } catch (err) {
//     console.error("Order placement error:", err);
//     res.status(500).json({ success: false, message: "Server error", error: err.message });
//   }
// });

// module.exports = router;














// const express = require("express");
// const router = express.Router();
// const crypto = require("crypto");
// const Order = require("../Models/Order");
// const Cart = require("../Models/Cart");
// const Vendor = require("../Models/Vendor");
// const SellerDocument = require("../Models/SellerDocument");
// const Product = require("../Models/Product");
// const Coupon = require("../Models/Coupon");
// const axios = require("axios");

// const emailConfig = require("../Comfig/emailConfig");
// const sendEmail = emailConfig.sendEmail;
// const getCustomerOrderEmail = emailConfig.getCustomerOrderEmail;
// const getAdminOrderEmail = emailConfig.getAdminOrderEmail;
// const getVendorOrderEmail = emailConfig.getVendorOrderEmail;
// const emailMode = emailConfig.emailMode;

// const shiprocketService = require("../utils/shiprocketService");

// const VENDOR_API_URL =
//   process.env.VENDOR_API_URL ||
//   "https://api.brandelvendor.starlighttechlabsindia.com/api";

// // ============================================
// // HELPER: Order visibility filter
// // ============================================
// const getVisibleOrdersFilter = (extraFilter = {}) => {
//   return {
//     ...extraFilter,
//     orderStatus: { $nin: ["Cancelled", "PENDING_PAYMENT"] },
//     $and: [
//       {
//         $or: [
//           { "shippingAddress.email": { $ne: "pending@fastrr-checkout.com" } },
//           { "shippingAddress.email": { $exists: false } },
//         ],
//       },
//       {
//         $or: [
//           {
//             paymentMethod: {
//               $in: [
//                 "COD",
//                 "cod",
//                 "Cod",
//                 "Cash on Delivery",
//                 "cash on delivery",
//                 "cash_on_delivery",
//               ],
//             },
//           },
//           { paymentStatus: "Paid" },
//         ],
//       },
//     ],
//   };
// };

// // ============================================
// // HELPER: Detect placeholder addresses
// // ============================================
// const isPlaceholderAddress = (addr) => {
//   if (!addr) return true;
//   const a = String(addr.address || "").toLowerCase();
//   const e = String(addr.email || "").toLowerCase();
//   const p = String(addr.phone || "");
//   return (
//     !a ||
//     a.includes("pending") ||
//     a.includes("will be provided") ||
//     a.includes("will be captured") ||
//     e === "pending@fastrr-checkout.com" ||
//     e === "guest@native91.com" ||
//     p === "0000000000" ||
//     p === "9999999999"
//   );
// };

// // ============================================
// // PAYU HELPER FUNCTIONS
// // ============================================
// const generatePayUHash = (data) => {
//   const { key, txnid, amount, productinfo, firstname, email, salt } = data;
//   const hashString = `${key}|${txnid}|${amount}|${productinfo}|${firstname}|${email}|||||||||||${salt}`;
//   return crypto.createHash("sha512").update(hashString).digest("hex");
// };

// const verifyPayUHash = (data) => {
//   const {
//     key,
//     salt,
//     status,
//     txnid,
//     amount,
//     productinfo,
//     firstname,
//     email,
//     hash,
//     additionalCharges,
//   } = data;

//   let hashString;
//   if (additionalCharges) {
//     hashString = `${additionalCharges}|${salt}|${status}||||||${data.udf5 || ""}|${data.udf4 || ""}|${data.udf3 || ""}|${data.udf2 || ""}|${data.udf1 || ""}|${email}|${firstname}|${productinfo}|${amount}|${txnid}|${key}`;
//   } else {
//     hashString = `${salt}|${status}||||||${data.udf5 || ""}|${data.udf4 || ""}|${data.udf3 || ""}|${data.udf2 || ""}|${data.udf1 || ""}|${email}|${firstname}|${productinfo}|${amount}|${txnid}|${key}`;
//   }

//   const calculatedHash = crypto
//     .createHash("sha512")
//     .update(hashString)
//     .digest("hex");
//   return calculatedHash === hash;
// };

// // ============================================
// // HELPER: Get complete vendor data
// // ============================================
// async function getCompleteVendorData(vendorId) {
//   try {
//     const vendor = await Vendor.findById(vendorId);
//     if (!vendor) return null;

//     const sellerDoc = await SellerDocument.findOne({ vendorId: vendorId });

//     return {
//       _id: vendor._id,
//       name: vendor.name || vendor.company,
//       company: vendor.company || "N/A",
//       email: vendor.email,
//       phone: vendor.phone || sellerDoc?.contact?.phone || "9876543210",
//       address: sellerDoc?.contact?.address || "Default Address",
//       city: sellerDoc?.contact?.city || "Mumbai",
//       state: sellerDoc?.contact?.state || "Maharashtra",
//       pincode: sellerDoc?.contact?.pincode || "400001",
//       country: sellerDoc?.contact?.country || "India",
//     };
//   } catch (error) {
//     console.error("Error fetching vendor data:", error.message);
//     return null;
//   }
// }

// // ============================================
// // HELPER: Normalize string
// // ============================================
// const normalizeString = (s) =>
//   (s || "")
//     .toString()
//     .trim()
//     .toLowerCase()
//     .replace(/[^\w\s]/g, "")
//     .replace(/\s+/g, " ");

// // ============================================
// // HELPER: Fetch final order amounts from Shiprocket Logistics API
// // ============================================
// async function fetchShiprocketOrderAmounts(numericOrderId, shipmentId) {
//   try {
//     console.log(
//       `🔎 fetchShiprocketOrderAmounts → orderId=${numericOrderId}, shipmentId=${shipmentId}`
//     );

//     if (!process.env.SHIPROCKET_EMAIL || !process.env.SHIPROCKET_PASSWORD) {
//       console.warn("⚠️ Missing SHIPROCKET_EMAIL or SHIPROCKET_PASSWORD");
//       return null;
//     }

//     // 1. Authenticate
//     const authRes = await axios.post(
//       "https://apiv2.shiprocket.in/v1/external/auth/login",
//       {
//         email: process.env.SHIPROCKET_EMAIL,
//         password: process.env.SHIPROCKET_PASSWORD,
//       },
//       { timeout: 10000 }
//     );

//     const token = authRes.data?.token;
//     if (!token) {
//       console.warn("⚠️ No Shiprocket token");
//       return null;
//     }
//     const headers = { Authorization: `Bearer ${token}` };

//     let data = null;

//     // 2. Try order by numeric order_id first
//     if (numericOrderId && /^\d+$/.test(String(numericOrderId))) {
//       try {
//         const res = await axios.get(
//           `https://apiv2.shiprocket.in/v1/external/orders/${numericOrderId}`,
//           { headers, timeout: 10000 }
//         );
//         data = res.data?.data || res.data;
//         console.log("✅ Fetched by order_id");
//       } catch (e) {
//         console.warn(
//           "⚠️ Order fetch failed:",
//           e.response?.data?.message || e.message
//         );
//       }
//     }

//     // 3. Fall back to shipment lookup
//     if (!data && shipmentId) {
//       try {
//         const res = await axios.get(
//           `https://apiv2.shiprocket.in/v1/external/shipments/${shipmentId}`,
//           { headers, timeout: 10000 }
//         );
//         data = res.data?.data || res.data;
//         console.log("✅ Fetched by shipment_id");
//       } catch (e) {
//         console.warn(
//           "⚠️ Shipment fetch failed:",
//           e.response?.data?.message || e.message
//         );
//       }
//     }

//     if (!data) {
//       console.warn("⚠️ No Shiprocket data found");
//       return null;
//     }

//     console.log("🔍 Raw API response:", JSON.stringify(data, null, 2));

//     // 4. Parse charges
//     const shippingCharges = Number(
//       data?.shipping_charges ||
//         data?.charges?.shipping ||
//         data?.charges?.freight ||
//         data?.total_shipping_charges ||
//         data?.shipping_charge ||
//         data?.freight_charges ||
//         data?.order_total_shipping_charges ||
//         0
//     );

//     const codCharges = Number(
//       data?.cod_charges ||
//         data?.charges?.cod ||
//         data?.cod_fee ||
//         data?.codCharge ||
//         0
//     );

//     const totalPayable = Number(
//       data?.total ||
//         data?.total_amount_payable ||
//         data?.charges?.total ||
//         data?.order_total ||
//         0
//     );

//     console.log(
//       `💰 Extracted → shipping: ₹${shippingCharges}, cod: ₹${codCharges}, total: ₹${totalPayable}`
//     );
//     return { shippingCharges, codCharges, totalPayable };
//   } catch (err) {
//     console.warn(
//       "⚠️ Shiprocket fetch failed:",
//       err.response?.data || err.message
//     );
//     return null;
//   }
// }

// // ============================================
// // HELPER: Send order emails (customer + admin)
// // ============================================
// async function sendOrderEmails(order) {
//   console.log("=========================================");
//   console.log(`📧 SENDING ORDER EMAILS for Order #${order._id}`);
//   console.log(
//     `   Shipping email: ${order.shippingAddress?.email || "MISSING"}`
//   );
//   console.log("=========================================");

//   // ---- CUSTOMER EMAIL ----
//   try {
//     const customerEmail = order.shippingAddress?.email;
//     console.log(`📧 Attempting customer email to: ${customerEmail}`);

//     if (!customerEmail || !customerEmail.includes("@")) {
//       console.warn("⚠️ Customer email skipped — no valid email on order");
//     } else if (typeof getCustomerOrderEmail !== "function") {
//       console.error("❌ getCustomerOrderEmail is not a function");
//     } else {
//       const html = getCustomerOrderEmail(order, order._id);
//       const result = await sendEmail(
//         customerEmail,
//         `Order Confirmed! - Order #${order._id}`,
//         html
//       );
//       if (result.success) {
//         console.log(`✅ Customer email SENT to ${customerEmail}`);
//       } else {
//         console.error(`❌ Customer email FAILED: ${result.error}`);
//       }
//     }
//   } catch (emailErr) {
//     console.error(
//       "❌ Customer email exception:",
//       emailErr.message,
//       emailErr.stack
//     );
//   }

//   // ---- ADMIN EMAIL ----
//   try {
//     const adminEmail = process.env.ADMIN_EMAIL || "orders@native91.com";
//     console.log(`📧 Attempting admin email to: ${adminEmail}`);

//     if (typeof getAdminOrderEmail !== "function") {
//       console.error("❌ getAdminOrderEmail is not a function");
//     } else {
//       const adminHtml = getAdminOrderEmail(order, order._id);
//       const result = await sendEmail(
//         adminEmail,
//         `New Order - #${order._id}`,
//         adminHtml
//       );
//       if (result.success) {
//         console.log(`✅ Admin email SENT to ${adminEmail}`);
//       } else {
//         console.error(`❌ Admin email FAILED: ${result.error}`);
//       }
//     }
//   } catch (emailErr) {
//     console.error(
//       "❌ Admin email exception:",
//       emailErr.message,
//       emailErr.stack
//     );
//   }

//   console.log("=========================================");
// }

// // ============================================
// // HELPER: Push order to Shiprocket Logistics (with AWB)
// // ============================================
// async function pushOrderToShiprocket(order) {
//   try {
//     if (process.env.SHIPROCKET_ENABLED !== "true") {
//       console.log("ℹ️ Shiprocket disabled — skipping push");
//       order.shiprocketSyncStatus = "disabled";
//       await order.save();
//       return;
//     }

//     console.log(`🚀 Pushing order ${order._id} to Shiprocket Logistics...`);
//     console.log(
//       `💰 Order Total: ₹${order.totalPrice}, COD: ₹${order.codCharges || 0}, Delivery: ₹${order.deliveryCharge || 0}`
//     );

//     const vendorItemsMap = {};
//     for (const item of order.items) {
//       const vid = item.vendorId?.toString();
//       if (!vid) continue;
//       if (!vendorItemsMap[vid]) vendorItemsMap[vid] = [];
//       vendorItemsMap[vid].push(item);
//     }

//     const vendorIds = Object.keys(vendorItemsMap);

//     if (vendorIds.length === 0) {
//       console.warn("⚠️ No vendor IDs found — skipping Shiprocket push");
//       order.shiprocketSyncStatus = "skipped";
//       order.shiprocketError = "No vendor IDs found in items";
//       await order.save();
//       return;
//     }

//     const shipmentResults = [];

//     for (const vendorId of vendorIds) {
//       try {
//         const vendorData = await getCompleteVendorData(vendorId);
//         if (!vendorData) {
//           shipmentResults.push({
//             vendorId,
//             success: false,
//             error: "Vendor not found",
//           });
//           continue;
//         }

//         const vendorItems = vendorItemsMap[vendorId];

//         const result = await shiprocketService.createVendorShipment(
//           order,
//           vendorData,
//           vendorItems,
//           order.shippingAddress
//         );

//         shipmentResults.push(result);

//         if (result.success) {
//           console.log(
//             `✅ Shipment created for ${vendorData.company}: ${result.shipmentId}`
//           );

//           // ✅ FIX: ONLY save numeric Logistics order_id (guard with regex)
//           if (
//             result.orderId &&
//             /^\d+$/.test(String(result.orderId)) &&
//             !order.shiprocketLogisticsOrderId
//           ) {
//             order.shiprocketLogisticsOrderId = String(result.orderId);
//             console.log(
//               `💾 Saved shiprocketLogisticsOrderId: ${result.orderId}`
//             );
//           } else if (result.orderId && !/^\d+$/.test(String(result.orderId))) {
//             console.warn(
//               `⚠️ Ignoring non-numeric orderId from createVendorShipment: ${result.orderId}`
//             );
//           }
//         } else {
//           console.error(
//             `❌ Shipment failed for ${vendorData.company}: ${result.error}`
//           );
//         }
//       } catch (vendorErr) {
//         console.error(
//           `❌ Vendor shipment error (${vendorId}):`,
//           vendorErr.message
//         );
//         shipmentResults.push({
//           vendorId,
//           success: false,
//           error: vendorErr.message,
//         });
//       }
//     }

//     const successfulShipments = shipmentResults.filter((r) => r.success);

//     const shipmentsWithAWB = [];
//     for (const r of successfulShipments) {
//       let awbCode = r.awbCode || "UNKNOWN";
//       let labelUrl = r.labelUrl || "";

//       if (
//         r.shipmentId &&
//         r.shipmentId !== "UNKNOWN" &&
//         awbCode === "UNKNOWN"
//       ) {
//         try {
//           console.log(`🚚 Assigning AWB for shipment: ${r.shipmentId}`);
//           const awbResult = await shiprocketService.assignAWB(r.shipmentId);

//           if (awbResult.success) {
//             awbCode = awbResult.awbCode || "UNKNOWN";
//             console.log(`✅ AWB assigned: ${awbCode}`);

//             try {
//               const labelResult = await shiprocketService.generateLabel(
//                 r.shipmentId
//               );
//               if (labelResult.success) {
//                 labelUrl = labelResult.labelUrl || "";
//                 console.log(`✅ Label generated`);
//               }
//             } catch (labelErr) {
//               console.warn(
//                 `⚠️ Label generation failed: ${labelErr.message}`
//               );
//             }
//           } else {
//             console.warn(
//               `⚠️ AWB assign failed: ${awbResult.error || "unknown"}`
//             );
//           }
//         } catch (awbErr) {
//           console.error(`❌ AWB assign error: ${awbErr.message}`);
//         }
//       }

//       shipmentsWithAWB.push({
//         vendorId: r.vendorId,
//         company: r.company,
//         shipmentId: r.shipmentId,
//         orderId: r.orderId,
//         awbCode: awbCode,
//         labelUrl: labelUrl,
//         status: "created",
//         createdAt: new Date(),
//       });
//     }

//     order.shipments = shipmentsWithAWB;

//     if (successfulShipments.length === shipmentResults.length) {
//       order.shiprocketSyncStatus = "synced";
//     } else if (successfulShipments.length > 0) {
//       order.shiprocketSyncStatus = "partial";
//     } else {
//       order.shiprocketSyncStatus = "failed";
//     }

//     await order.save();

//     console.log(
//       `📦 Shiprocket sync: ${successfulShipments.length}/${shipmentResults.length} — status: ${order.shiprocketSyncStatus}`
//     );
//   } catch (err) {
//     console.error("❌ Shiprocket push error:", err.message);
//     order.shiprocketSyncStatus = "failed";
//     order.shiprocketError = err.message;
//     await order.save();
//   }
// }

// // ============================================
// // SHIPROCKET CHECKOUT — CREATE ORDER (PENDING_PAYMENT)
// // ============================================
// router.post("/shiprocket-checkout", async (req, res) => {
//   try {
//     const { guestId, shippingAddress, cartItems, couponCode, subtotal, total } =
//       req.body;

//     if (!guestId || !cartItems || cartItems.length === 0) {
//       return res.status(400).json({ success: false, message: "Invalid cart" });
//     }

//     if (!shippingAddress || !shippingAddress.name || !shippingAddress.email) {
//       return res
//         .status(400)
//         .json({ success: false, message: "Shipping address required" });
//     }

//     const BASE_URL =
//       process.env.BACKEND_URL || "https://api.native91.com";

//     let apiProducts = [];
//     try {
//       const apiRes = await axios.get(
//         `${BASE_URL}/api/v2/products?page=1&limit=500`,
//         { timeout: 10000 }
//       );
//       apiProducts = apiRes.data?.data?.products || [];
//       console.log(`📦 Fetched ${apiProducts.length} Fastrr products`);
//     } catch (apiErr) {
//       console.error("❌ Failed to fetch Fastrr catalog:", apiErr.message);
//       return res.status(500).json({
//         success: false,
//         code: "FASTRR_CATALOG_UNAVAILABLE",
//         message:
//           "Fastrr catalog temporarily unavailable. Please use standard checkout.",
//       });
//     }

//     const itemsWithVendorInfo = [];

//     for (const item of cartItems) {
//       const product = await Product.findById(item.productId).populate({
//         path: "vendorId",
//         select: "company name email _id",
//       });

//       if (!product) {
//         return res
//           .status(404)
//           .json({ success: false, message: `Product not found: ${item.name}` });
//       }

//       let effectiveStock = product.stock || 0;
//       let variantIdx = 0;
//       let variantDoc = null;

//       if (
//         item.variantId &&
//         product.variants &&
//         product.variants.length > 0
//       ) {
//         variantDoc = product.variants.id(item.variantId);
//         if (!variantDoc) {
//           return res.status(400).json({
//             success: false,
//             message: `Variant not found for ${product.name}`,
//           });
//         }
//         effectiveStock = variantDoc.stock || 0;
//         variantIdx = product.variants.findIndex(
//           (v) => v._id && v._id.toString() === item.variantId.toString()
//         );
//         if (variantIdx < 0) variantIdx = 0;
//       }

//       if (effectiveStock < item.quantity) {
//         return res.status(400).json({
//           success: false,
//           message: `Insufficient stock for ${product.name}. Available: ${effectiveStock}`,
//         });
//       }

//       let vendorId = null;
//       if (product.vendorId && product.vendorId._id)
//         vendorId = product.vendorId._id;
//       else if (product.vendorId) vendorId = product.vendorId;
//       else if (product.vendor) vendorId = product.vendor;

//       const productName = (product.name || product.ProductName || "").trim();

//       let matchedApiProduct = apiProducts.find((p) => {
//         const apiTitle = (p.title || "").trim().toLowerCase();
//         return apiTitle === productName.toLowerCase();
//       });

//       if (!matchedApiProduct) {
//         const normalizedDbName = normalizeString(productName);
//         matchedApiProduct = apiProducts.find(
//           (p) => normalizeString(p.title) === normalizedDbName
//         );
//       }

//       if (!matchedApiProduct) {
//         return res.status(400).json({
//           success: false,
//           code: "FASTRR_CATALOG_MISSING",
//           message: `"${productName}" is not yet available for Fastrr checkout. Please use standard checkout.`,
//           productName,
//           productId: item.productId,
//         });
//       }

//       let shiprocketVariantId = null;

//       if (
//         matchedApiProduct.variants &&
//         matchedApiProduct.variants.length > 0
//       ) {
//         if (variantDoc) {
//           const variantTitle = (
//             variantDoc.color ||
//             variantDoc.size ||
//             variantDoc.variant ||
//             ""
//           )
//             .trim()
//             .toLowerCase();
//           const matchedApiVariant = matchedApiProduct.variants.find((av) => {
//             const apiVariantTitle = (av.title || "").trim().toLowerCase();
//             return apiVariantTitle === variantTitle;
//           });

//           if (matchedApiVariant) {
//             shiprocketVariantId = matchedApiVariant.id;
//           } else {
//             shiprocketVariantId =
//               matchedApiProduct.variants[variantIdx]?.id ||
//               matchedApiProduct.variants[0]?.id ||
//               null;
//           }
//         } else {
//           shiprocketVariantId = matchedApiProduct.variants[0]?.id || null;
//         }
//       }

//       if (!shiprocketVariantId) {
//         return res.status(400).json({
//           success: false,
//           code: "FASTRR_VARIANT_MISSING",
//           message: `Variant for "${productName}" is not available in Fastrr catalog. Please use standard checkout.`,
//         });
//       }

//       itemsWithVendorInfo.push({
//         productId: item.productId,
//         variantId: item.variantId || null,
//         shiprocketVariantId,
//         name: item.name || product.name,
//         price: item.price || product.price,
//         quantity: item.quantity,
//         stock: effectiveStock,
//         image: Array.isArray(item.image) ? item.image : [item.image],
//         vendorId,
//         company: product.company || product.vendorId?.company || "N/A",
//         weight: product.weight || 0.5,
//         selectedColor: item.selectedColor || "",
//         selectedSize: item.selectedSize || "",
//         variantImage: item.variantImage || "",
//         variantPrice: item.variantPrice || 0,
//         customFieldLabel: item.customFieldLabel || null,
//         customFieldValue: item.customFieldValue || null,
//         sku: item.sku || "",
//       });
//     }

//     const order = new Order({
//       guestId,
//       items: itemsWithVendorInfo,
//       shippingAddress,
//       paymentMethod: "Shiprocket",
//       paymentStatus: "Pending",
//       subtotal,
//       totalPrice: total,
//       orderStatus: "PENDING_PAYMENT",
//       coupon: couponCode
//         ? {
//             code: couponCode,
//             discountAmount: Number((subtotal - total).toFixed(2)),
//           }
//         : { code: null, discountAmount: 0 },
//     });

//     await order.save();

//     const accessTokenPayload = {
//       cart_data: {
//         items: itemsWithVendorInfo.map((i) => ({
//           variant_id: String(i.shiprocketVariantId),
//           quantity: Number(i.quantity),
//         })),
//       },
//       redirect_url: `${process.env.FRONTEND_URL}/order-complete?orderId=${order._id}`,
//       timestamp: new Date().toISOString(),
//     };

//     const payloadString = JSON.stringify(accessTokenPayload);
//     const hmac = crypto
//       .createHmac("sha256", process.env.SHIPROCKET_CHECKOUT_SECRET)
//       .update(payloadString)
//       .digest("base64");

//     console.log("🔑 Fastrr Access Token Request");

//     let accessToken = null;
//     let shiprocketOrderId = null;

//     try {
//       const tokenResponse = await axios.post(
//         "https://checkout-api.shiprocket.com/api/v1/access-token/checkout",
//         payloadString,
//         {
//           headers: {
//             "X-Api-Key": process.env.SHIPROCKET_CHECKOUT_API_KEY,
//             "X-Api-HMAC-SHA256": hmac,
//             "Content-Type": "application/json",
//           },
//           timeout: 15000,
//         }
//       );

//       accessToken =
//         tokenResponse.data?.result?.token ||
//         tokenResponse.data?.token ||
//         null;
//       shiprocketOrderId =
//         tokenResponse.data?.result?.data?.order_id ||
//         tokenResponse.data?.result?.order_id ||
//         tokenResponse.data?.order_id ||
//         null;

//       const fastrrCartId =
//         tokenResponse.data?.result?.data?.cart_id ||
//         tokenResponse.data?.result?.cart_id ||
//         tokenResponse.data?.cart_id ||
//         null;

//       console.log(
//         `🔍 Extracted: orderId=${shiprocketOrderId}, cartId=${fastrrCartId}`
//       );

//       if (shiprocketOrderId) {
//         order.shiprocketOrderId = shiprocketOrderId;
//         if (fastrrCartId) order.fastrrCartId = fastrrCartId;
//         await order.save();
//       }
//     } catch (tokenErr) {
//       console.error(
//         "❌ Fastrr Token API error:",
//         tokenErr.response?.data || tokenErr.message
//       );
//       return res.status(500).json({
//         success: false,
//         message: "Failed to generate checkout token",
//         error: tokenErr.response?.data || tokenErr.message,
//       });
//     }

//     if (!accessToken) {
//       return res.status(500).json({
//         success: false,
//         message: "No access token received from Fastrr",
//       });
//     }

//     res.json({
//       success: true,
//       orderId: order._id,
//       accessToken,
//       shiprocketOrderId,
//       fastrrCartId: order.fastrrCartId,
//     });
//   } catch (err) {
//     console.error("Shiprocket checkout create error:", err);
//     res.status(500).json({ success: false, message: err.message });
//   }
// });

// // ============================================
// // SHIPROCKET CHECKOUT — ORDER WEBHOOK
// // ============================================
// router.post("/shiprocket-webhook", async (req, res) => {
//   try {
//     console.log(
//       "📩 Shiprocket Checkout Webhook received:",
//       JSON.stringify(req.body, null, 2)
//     );

//     const {
//       cart_id,
//       latest_stage,
//       email,
//       phone_number,
//       total_price,
//       total_amount_payable,
//       shipping_address,
//       paymentDetails,
//       order_id,
//       payment_method,
//       payment_type,
//       is_cod,
//     } = req.body;

//     const codCharges = Number(
//       paymentDetails?.codCharges ||
//         paymentDetails?.cod_charges ||
//         req.body.codCharges ||
//         req.body.cod_charges ||
//         req.body.cod_price ||
//         req.body.cod_fee ||
//         0
//     );

//     const deliveryCharge = Number(
//       req.body.shipping_price ||
//         req.body.shippingPrice ||
//         req.body.shipping_charges ||
//         req.body.shippingCharges ||
//         req.body.delivery_charges ||
//         req.body.deliveryCharges ||
//         req.body.shipping_charge ||
//         req.body.delivery_charge ||
//         paymentDetails?.shippingCharges ||
//         paymentDetails?.shipping_charges ||
//         paymentDetails?.deliveryCharges ||
//         paymentDetails?.delivery_charges ||
//         paymentDetails?.shipping_charge ||
//         paymentDetails?.shipping_price ||
//         0
//     );

//     console.log(
//       `💰 Webhook → total_price: ${total_price}, payable: ${total_amount_payable}, shipping_price: ${req.body.shipping_price}, cod: ${codCharges}, delivery: ${deliveryCharge}`
//     );

//     const rawPaymentMode = String(
//       paymentDetails?.paymentMode || payment_method || payment_type || ""
//     )
//       .toLowerCase()
//       .trim();

//     const isCOD =
//       is_cod === true ||
//       is_cod === "true" ||
//       rawPaymentMode === "cod" ||
//       rawPaymentMode === "cash on delivery" ||
//       rawPaymentMode === "cash_on_delivery";

//     const isPaid =
//       latest_stage === "ORDER_PLACED" &&
//       !isCOD &&
//       (paymentDetails?.transactionId ||
//         ["upi", "card", "netbanking", "wallet", "prepaid"].includes(
//           rawPaymentMode
//         ));

//     const assumeCOD =
//       latest_stage === "ORDER_PLACED" && !isPaid && !rawPaymentMode;

//     // ---- 4-step order matching ----
//     let order = null;
//     let matchSource = null;

//     if (cart_id) {
//       order = await Order.findOne({ fastrrCartId: cart_id });
//       if (order) matchSource = "fastrrCartId";
//     }

//     if (!order && order_id) {
//       order = await Order.findOne({ shiprocketOrderId: order_id });
//       if (order) matchSource = "shiprocketOrderId";
//     }

//     if (!order && (email || phone_number)) {
//       const orConditions = [];
//       if (email) orConditions.push({ "shippingAddress.email": email });
//       if (phone_number)
//         orConditions.push({ "shippingAddress.phone": phone_number });

//       order = await Order.findOne({
//         paymentMethod: "Shiprocket",
//         orderStatus: "PENDING_PAYMENT",
//         $and: [
//           {
//             $or: [
//               { fastrrCartId: null },
//               { fastrrCartId: { $exists: false } },
//             ],
//           },
//           { $or: orConditions },
//         ],
//         createdAt: { $gte: new Date(Date.now() - 60 * 60 * 1000) },
//       }).sort({ createdAt: -1 });
//       if (order) matchSource = "email/phone";
//     }

//     if (!order) {
//       order = await Order.findOne({
//         paymentMethod: "Shiprocket",
//         orderStatus: "PENDING_PAYMENT",
//         $or: [{ fastrrCartId: null }, { fastrrCartId: { $exists: false } }],
//         createdAt: { $gte: new Date(Date.now() - 30 * 60 * 1000) },
//       }).sort({ createdAt: -1 });
//       if (order) matchSource = "recent-fallback";
//     }

//     if (!order) {
//       console.warn("⚠️ No matching order found. cart_id:", cart_id);
//       return res.json({ success: true, message: "Order not found" });
//     }

//     console.log(`✅ Order matched via ${matchSource}: ${order._id}`);

//     if (cart_id && !order.fastrrCartId) order.fastrrCartId = cart_id;

//     if (order.orderStatus === "Cancelled") {
//       await order.save();
//       return res.json({ success: true, message: "Order cancelled" });
//     }

//     const buildAddressFromFastrr = (addr, fallbackEmail, fallbackPhone) => {
//       if (!addr) return null;
//       const fullName =
//         `${addr.first_name || ""} ${addr.last_name || ""}`.trim() ||
//         addr.name ||
//         "Customer";
//       return {
//         name: fullName,
//         email:
//           fallbackEmail && fallbackEmail !== "pending@fastrr-checkout.com"
//             ? fallbackEmail
//             : order.shippingAddress?.email &&
//               order.shippingAddress.email !== "pending@fastrr-checkout.com"
//             ? order.shippingAddress.email
//             : fallbackEmail || "customer@native91.com",
//         phone: addr.phone || fallbackPhone || order.shippingAddress?.phone || "",
//         address:
//           [addr.address1, addr.address2].filter(Boolean).join(", ") ||
//           "Address not provided",
//         city: addr.city || "",
//         state: addr.state || "",
//         pincode: addr.zip || addr.pincode || "",
//         country: addr.country || "India",
//       };
//     };

//     const realShippingAddress = buildAddressFromFastrr(
//       shipping_address,
//       email,
//       phone_number
//     );

//     // ============================================================
//     // CASE 1: ORDER_PLACED
//     // ============================================================
//     if (latest_stage === "ORDER_PLACED") {
//       console.log(`🟢 ORDER_PLACED detected for order ${order._id}`);

//       if (order.orderStatus !== "PENDING_PAYMENT") {
//         console.log(
//           `ℹ️ Already processed (${order.orderStatus}) — skipping`
//         );
//         return res.json({
//           success: true,
//           orderId: order._id,
//           type: "ORDER_PLACED_ALREADY_PROCESSED",
//         });
//       }

//       // ---- Payment classification ----
//       if (isCOD || assumeCOD) {
//         order.paymentMethod = "COD";
//         order.paymentStatus = "Pending";
//       } else if (isPaid) {
//         order.paymentMethod = rawPaymentMode
//           ? rawPaymentMode.charAt(0).toUpperCase() + rawPaymentMode.slice(1)
//           : "Prepaid";
//         order.paymentStatus = "Paid";
//         if (paymentDetails?.transactionId) {
//           order.shiprocketPaymentId = String(paymentDetails.transactionId);
//         }
//       } else {
//         order.paymentMethod = "COD";
//         order.paymentStatus = "Pending";
//       }

//       order.orderStatus = "Processing";

//       // ---- Compute initial totals from webhook ----
//       const priceOnly = Number(total_price || 0);
//       const payable = Number(total_amount_payable || 0);

//       let finalTotalPrice;
//       if (payable > 0 && payable > priceOnly) {
//         finalTotalPrice = payable;
//         console.log(`💰 Using webhook payable: ₹${finalTotalPrice}`);
//       } else if (priceOnly > 0) {
//         finalTotalPrice = priceOnly + deliveryCharge + codCharges;
//         console.log(
//           `💰 Initial total: ${priceOnly} + ${deliveryCharge} + ${codCharges} = ₹${finalTotalPrice}`
//         );
//       } else {
//         finalTotalPrice =
//           Number(order.totalPrice || 0) + deliveryCharge + codCharges;
//       }

//       order.totalPrice = finalTotalPrice;
//       if (codCharges > 0) order.codCharges = codCharges;
//       if (deliveryCharge > 0) {
//         order.deliveryCharge = deliveryCharge;
//         order.shippingCharge = deliveryCharge;
//         console.log(`✅ Delivery charge stored: ₹${deliveryCharge}`);
//       }

//       // ---- Address ----
//       if (realShippingAddress) order.shippingAddress = realShippingAddress;

//       const currentEmail = String(
//         order.shippingAddress?.email || ""
//       ).toLowerCase();
//       const isPlaceholderEmail =
//         !currentEmail ||
//         currentEmail === "guest@native91.com" ||
//         currentEmail === "pending@fastrr-checkout.com" ||
//         currentEmail === "customer@native91.com";

//       if (isPlaceholderEmail && email && email.includes("@")) {
//         order.shippingAddress = order.shippingAddress || {};
//         order.shippingAddress.email = email;
//         console.log(`✅ Fallback email applied from webhook → ${email}`);
//       }

//       // ---- Status history ----
//       order.statusUpdatedAt = new Date();
//       order.statusHistory = order.statusHistory || [];
//       order.statusHistory.push({
//         status: "Processing",
//         updatedAt: new Date(),
//         updatedBy: null,
//         note:
//           isCOD || assumeCOD
//             ? `COD order confirmed via Shiprocket (Total: ₹${order.totalPrice}, Delivery: ₹${deliveryCharge}, COD: ₹${codCharges})`
//             : `Paid via ${order.paymentMethod} (Total: ₹${order.totalPrice}, Delivery: ₹${deliveryCharge})`,
//       });

//       console.log("💾 SAVING ORDER (pre-push):", {
//         totalPrice: order.totalPrice,
//         subtotal: order.subtotal,
//         codCharges: order.codCharges,
//         deliveryCharge: order.deliveryCharge,
//         paymentMethod: order.paymentMethod,
//       });

//       await order.save();

//       // ---- Stock decrement ----
//       for (const item of order.items) {
//         if (item.variantId) {
//           await Product.updateOne(
//             { _id: item.productId, "variants._id": item.variantId },
//             { $inc: { "variants.$.stock": -item.quantity } }
//           );
//         } else {
//           await Product.findByIdAndUpdate(item.productId, {
//             $inc: { stock: -item.quantity },
//           });
//         }
//       }

//       await Cart.findOneAndDelete({ guestId: order.guestId });

//       // ---- Push to Shiprocket Logistics ----
//       await pushOrderToShiprocket(order);

//       // ---- 🆕 POST-PUSH: fetch COD charges from Shiprocket API ----
//       try {
//         const numericOrderId =
//           order.shiprocketLogisticsOrderId &&
//           /^\d+$/.test(String(order.shiprocketLogisticsOrderId))
//             ? order.shiprocketLogisticsOrderId
//             : order.shipments?.[0]?.orderId &&
//               /^\d+$/.test(String(order.shipments[0].orderId))
//             ? String(order.shipments[0].orderId)
//             : null;
//         const shipmentId = order.shipments?.[0]?.shipmentId || null;

//         if (numericOrderId || shipmentId) {
//           console.log(
//             `🔎 Post-push API fetch → orderId=${numericOrderId}, shipmentId=${shipmentId}`
//           );
//           const apiAmounts = await fetchShiprocketOrderAmounts(
//             numericOrderId,
//             shipmentId
//           );

//           if (apiAmounts) {
//             let changed = false;

//             if (
//               apiAmounts.codCharges > 0 &&
//               apiAmounts.codCharges !== order.codCharges
//             ) {
//               order.codCharges = apiAmounts.codCharges;
//               changed = true;
//               console.log(`✅ Post-push COD: ₹${apiAmounts.codCharges}`);
//             }

//             if (
//               apiAmounts.shippingCharges > 0 &&
//               apiAmounts.shippingCharges !== order.deliveryCharge
//             ) {
//               order.deliveryCharge = apiAmounts.shippingCharges;
//               order.shippingCharge = apiAmounts.shippingCharges;
//               changed = true;
//               console.log(
//                 `✅ Post-push delivery: ₹${apiAmounts.shippingCharges}`
//               );
//             }

//             // ✅ CRITICAL: never let API total be smaller than computed min
//             const minExpectedTotal =
//               Number(order.subtotal || 0) +
//               Number(order.deliveryCharge || 0) +
//               Number(order.codCharges || 0);

//             if (
//               apiAmounts.totalPayable > 0 &&
//               apiAmounts.totalPayable >= minExpectedTotal &&
//               apiAmounts.totalPayable !== order.totalPrice
//             ) {
//               order.totalPrice = apiAmounts.totalPayable;
//               changed = true;
//               console.log(
//                 `✅ Post-push total: ₹${apiAmounts.totalPayable}`
//               );
//             } else if (
//               apiAmounts.totalPayable > 0 &&
//               apiAmounts.totalPayable < minExpectedTotal
//             ) {
//               console.log(
//                 `⚠️ API total ₹${apiAmounts.totalPayable} < min ₹${minExpectedTotal} — keeping computed`
//               );
//             }

//             // ✅ Always enforce totalPrice >= subtotal + delivery + cod
//             const recalculated =
//               Number(order.subtotal || 0) +
//               Number(order.deliveryCharge || 0) +
//               Number(order.codCharges || 0);
//             if (order.totalPrice < recalculated) {
//               order.totalPrice = recalculated;
//               changed = true;
//               console.log(`✅ Recalculated totalPrice: ₹${recalculated}`);
//             }

//             if (changed) {
//               order.statusHistory.push({
//                 status: "Processing",
//                 updatedAt: new Date(),
//                 updatedBy: null,
//                 note: `Charges synced from Shiprocket API: Delivery ₹${order.deliveryCharge}, COD ₹${order.codCharges}, Total ₹${order.totalPrice}`,
//               });
//               await order.save();
//               console.log("💾 Order re-saved with API charges");
//             }
//           }
//         }
//       } catch (e) {
//         console.warn("⚠️ Post-push API fetch failed:", e.message);
//       }

//       // ---- Emails ----
//       await sendOrderEmails(order);

//       return res.json({
//         success: true,
//         orderId: order._id,
//         type: "ORDER_PLACED",
//         totalPrice: order.totalPrice,
//         codCharges: order.codCharges || 0,
//         deliveryCharge: order.deliveryCharge || 0,
//       });
//     }

//     // ============================================================
//     // CASE 2: PAYMENT_INITIATED
//     // ============================================================
//     if (latest_stage === "PAYMENT_INITIATED") {
//       console.log(`🟡 PAYMENT_INITIATED — saving address + charges`);

//       if (realShippingAddress) order.shippingAddress = realShippingAddress;
//       if (codCharges > 0) order.codCharges = codCharges;
//       if (deliveryCharge > 0) {
//         order.deliveryCharge = deliveryCharge;
//         order.shippingCharge = deliveryCharge;
//         console.log(`✅ PAYMENT_INITIATED delivery: ₹${deliveryCharge}`);
//       }
//       if (cart_id) order.fastrrCartId = cart_id;
//       await order.save();

//       return res.json({
//         success: true,
//         orderId: order._id,
//         type: "PAYMENT_INITIATED",
//       });
//     }

//     // ============================================================
//     // CASE 3: INIT
//     // ============================================================
//     if (latest_stage === "INIT") {
//       if (cart_id) order.fastrrCartId = cart_id;
//       await order.save();
//       return res.json({ success: true, orderId: order._id, type: "INIT" });
//     }

//     // ============================================================
//     // CASE 4: CANCELLED / FAILED
//     // ============================================================
//     if (latest_stage === "CANCELLED" || latest_stage === "FAILED") {
//       order.paymentStatus = "Failed";
//       order.orderStatus = "Cancelled";
//       order.statusUpdatedAt = new Date();
//       order.statusHistory = order.statusHistory || [];
//       order.statusHistory.push({
//         status: "Cancelled",
//         updatedAt: new Date(),
//         updatedBy: null,
//         note: `Auto-cancelled via Shiprocket (${latest_stage})`,
//       });
//       await order.save();
//       return res.json({
//         success: true,
//         orderId: order._id,
//         type: latest_stage,
//       });
//     }

//     res.json({ success: true, orderId: order._id, type: "UNKNOWN" });
//   } catch (err) {
//     console.error("Shiprocket webhook error:", err);
//     res.status(500).json({ success: false, message: err.message });
//   }
// });

// // ============================================
// // SHIPROCKET LOGISTICS WEBHOOK
// // ============================================
// router.post("/shiprocket-logistics-webhook", async (req, res) => {
//   try {
//     console.log("📩 Shiprocket Logistics Webhook received:");
//     console.log(JSON.stringify(req.body, null, 2));

//     const incomingToken = req.headers["x-api-key"];
//     const expectedToken =
//       process.env.SHIPROCKET_WEBHOOK_TOKEN || "starlight-secret-2026";

//     if (incomingToken && incomingToken !== expectedToken) {
//       console.warn(`⚠️ Invalid webhook token`);
//       return res.status(401).json({ success: false, message: "Invalid token" });
//     }

//     const {
//       awb,
//       current_status,
//       shipment_id,
//       order_id,
//       channel_order_id,
//       courier_name,
//       scans,
//     } = req.body;

//     console.log(
//       `📦 Webhook → AWB: ${awb}, Status: ${current_status}, Shipment: ${shipment_id}`
//     );

//     let order = null;

//     if (awb) {
//       order = await Order.findOne({ "shipments.awbCode": awb });
//     }

//     if (!order && shipment_id) {
//       order = await Order.findOne({
//         "shipments.shipmentId": String(shipment_id),
//       });
//     }

//     if (!order && channel_order_id) {
//       const nativeOrderId = String(channel_order_id).split("-")[0];
//       if (nativeOrderId) {
//         order = await Order.findById(nativeOrderId).catch(() => null);
//       }
//     }

//     if (!order) {
//       console.warn(`⚠️ No order found for webhook`);
//       return res.json({
//         success: true,
//         message: "Order not found but webhook received",
//       });
//     }

//     console.log(`✅ Order matched: ${order._id}`);

//     const statusMap = {
//       "PICKED UP": "pickup_scheduled",
//       "IN TRANSIT": "in_transit",
//       "OUT FOR DELIVERY": "in_transit",
//       DELIVERED: "delivered",
//       RTO: "cancelled",
//       CANCELLED: "cancelled",
//       UNDELIVERED: "cancelled",
//     };

//     const mappedStatus =
//       statusMap[String(current_status || "").toUpperCase()] || "created";

//     order.shipments = (order.shipments || []).map((s) => {
//       const shipmentObj = s.toObject ? s.toObject() : s;
//       if (
//         shipmentObj.awbCode === awb ||
//         shipmentObj.shipmentId === String(shipment_id)
//       ) {
//         return {
//           ...shipmentObj,
//           status: mappedStatus,
//           trackingUrl: awb
//             ? `https://www.shiprocket.in/tracking?awb=${awb}`
//             : shipmentObj.trackingUrl,
//         };
//       }
//       return shipmentObj;
//     });

//     if (mappedStatus === "delivered") {
//       order.orderStatus = "Delivered";
//     } else if (mappedStatus === "in_transit") {
//       order.orderStatus = "Shipped";
//     } else if (mappedStatus === "cancelled") {
//       order.orderStatus = "Cancelled";
//     }

//     order.statusUpdatedAt = new Date();
//     order.statusHistory = order.statusHistory || [];
//     order.statusHistory.push({
//       status: order.orderStatus,
//       updatedAt: new Date(),
//       updatedBy: null,
//       note: `Shiprocket Logistics: ${current_status} (AWB: ${awb || "N/A"})`,
//     });

//     await order.save();

//     console.log(
//       `✅ Order ${order._id} updated → ${order.orderStatus} (${mappedStatus})`
//     );

//     res.json({ success: true, orderId: order._id });
//   } catch (err) {
//     console.error("❌ Shiprocket Logistics webhook error:", err);
//     res.status(500).json({ success: false, message: err.message });
//   }
// });

// // ============================================
// // SHIPROCKET CHECKOUT — CONFIRM (from frontend)
// // ============================================
// router.post("/shiprocket-confirm", async (req, res) => {
//   try {
//     const {
//       orderId,
//       shiprocketPaymentId,
//       shiprocketOrderId,
//       status,
//       totalAmountPayable,
//       codCharges,
//       deliveryCharge,
//       shippingCharges,
//     } = req.body;

//     if (!orderId) {
//       return res
//         .status(400)
//         .json({ success: false, message: "orderId required" });
//     }

//     const order = await Order.findById(orderId);
//     if (!order) {
//       return res
//         .status(404)
//         .json({ success: false, message: "Order not found" });
//     }

//     if (order.orderStatus !== "PENDING_PAYMENT") {
//       console.log(
//         `ℹ️ Order ${order._id} already processed (${order.orderStatus}) — skipping confirm`
//       );
//       return res.json({ success: true, order, alreadyProcessed: true });
//     }

//     if (status === "success") {
//       order.paymentStatus = "Paid";
//       order.orderStatus = "Processing";
//       order.shiprocketPaymentId = shiprocketPaymentId || null;
//       order.shiprocketOrderId =
//         shiprocketOrderId || order.shiprocketOrderId || null;

//       let apiAmounts = null;
//       try {
//         const numericOrderId =
//           order.shiprocketLogisticsOrderId &&
//           /^\d+$/.test(String(order.shiprocketLogisticsOrderId))
//             ? order.shiprocketLogisticsOrderId
//             : null;
//         const shipmentId = order.shipments?.[0]?.shipmentId || null;
//         if (numericOrderId || shipmentId) {
//           apiAmounts = await fetchShiprocketOrderAmounts(
//             numericOrderId,
//             shipmentId
//           );
//         }
//       } catch (e) {
//         console.warn("⚠️ Confirm API fetch threw:", e.message);
//       }

//       const payableNum = Number(
//         totalAmountPayable || apiAmounts?.totalPayable || 0
//       );
//       const codNum = Number(codCharges || apiAmounts?.codCharges || 0);
//       const delivNum = Number(
//         deliveryCharge ||
//           shippingCharges ||
//           apiAmounts?.shippingCharges ||
//           0
//       );

//       if (payableNum > 0) order.totalPrice = payableNum;
//       if (codNum > 0) order.codCharges = codNum;
//       if (delivNum > 0) {
//         order.deliveryCharge = delivNum;
//         order.shippingCharge = delivNum;
//       }

//       // Guard totalPrice
//       const recalculated =
//         Number(order.subtotal || 0) +
//         Number(order.deliveryCharge || 0) +
//         Number(order.codCharges || 0);
//       if (order.totalPrice < recalculated) {
//         order.totalPrice = recalculated;
//       }

//       order.statusUpdatedAt = new Date();
//       order.statusHistory = order.statusHistory || [];
//       order.statusHistory.push({
//         status: "Processing",
//         updatedAt: new Date(),
//         updatedBy: null,
//         note: `Confirmed via frontend (Total: ₹${order.totalPrice}, Delivery: ₹${order.deliveryCharge || 0}, COD: ₹${order.codCharges || 0})`,
//       });

//       for (const item of order.items) {
//         if (item.variantId) {
//           await Product.updateOne(
//             { _id: item.productId, "variants._id": item.variantId },
//             { $inc: { "variants.$.stock": -item.quantity } }
//           );
//         } else {
//           await Product.findByIdAndUpdate(item.productId, {
//             $inc: { stock: -item.quantity },
//           });
//         }
//       }

//       await Cart.findOneAndDelete({ guestId: order.guestId });
//       await pushOrderToShiprocket(order);
//       await sendOrderEmails(order);
//     } else {
//       order.paymentStatus = "Failed";
//       order.orderStatus = "Cancelled";
//     }

//     await order.save();
//     res.json({ success: true, order });
//   } catch (err) {
//     console.error("Confirm error:", err);
//     res.status(500).json({ success: false, message: err.message });
//   }
// });

// // ============================================
// // GET ORDERS BY GUEST — FILTERED
// // ============================================
// router.get("/guest/:guestId", async (req, res) => {
//   try {
//     const filter = getVisibleOrdersFilter({ guestId: req.params.guestId });
//     const orders = await Order.find(filter).sort({ createdAt: -1 });

//     console.log(`📋 Guest orders: ${orders.length} visible`);
//     res.json(orders);
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ message: "Server error" });
//   }
// });

// // ============================================
// // GET USER ORDERS — FILTERED
// // ============================================
// router.get("/user/:userId", async (req, res) => {
//   try {
//     const filter = getVisibleOrdersFilter({ userId: req.params.userId });
//     const orders = await Order.find(filter).sort({ createdAt: -1 });

//     console.log(`📋 User orders: ${orders.length} visible`);
//     res.json(orders);
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ message: "Server error" });
//   }
// });

// // ============================================
// // GET SINGLE ORDER
// // ============================================
// router.get("/single/:orderId", async (req, res) => {
//   try {
//     const order = await Order.findById(req.params.orderId);
//     if (!order) return res.status(404).json({ message: "Order not found" });
//     res.json(order);
//   } catch (err) {
//     res.status(500).json({ message: "Server error" });
//   }
// });

// // ============================================
// // CHECK FASTRR COMPATIBILITY
// // ============================================
// router.post("/check-fastrr-compatibility", async (req, res) => {
//   try {
//     const { cartItems } = req.body;

//     if (!cartItems || !Array.isArray(cartItems) || cartItems.length === 0) {
//       return res
//         .status(400)
//         .json({ compatible: false, reason: "Cart is empty" });
//     }

//     const BASE_URL =
//       process.env.BACKEND_URL || "https://api.native91.com";
//     let apiProducts = [];

//     try {
//       const apiRes = await axios.get(
//         `${BASE_URL}/api/v2/products?page=1&limit=500`,
//         { timeout: 10000 }
//       );
//       apiProducts = apiRes.data?.data?.products || [];
//     } catch (apiErr) {
//       return res
//         .status(500)
//         .json({ compatible: false, reason: "Fastrr catalog unavailable" });
//     }

//     for (const item of cartItems) {
//       let productName = (item.name || "").trim();

//       if (item.productId) {
//         try {
//           const product = await Product.findById(item.productId);
//           if (product)
//             productName = (
//               product.name ||
//               product.ProductName ||
//               productName
//             ).trim();
//         } catch (dbErr) {}
//       }

//       if (!productName)
//         return res.json({ compatible: false, reason: "Product name missing" });

//       const lowerName = productName.toLowerCase();
//       const normalizedName = normalizeString(productName);

//       let matched = apiProducts.find(
//         (p) => (p.title || "").trim().toLowerCase() === lowerName
//       );
//       if (!matched)
//         matched = apiProducts.find(
//           (p) => normalizeString(p.title) === normalizedName
//         );

//       if (!matched) {
//         return res.json({
//           compatible: false,
//           reason: `"${productName}" is not yet available for Fastrr checkout.`,
//           productName,
//         });
//       }
//     }

//     return res.json({ compatible: true });
//   } catch (error) {
//     return res
//       .status(500)
//       .json({ compatible: false, reason: "Check failed", error: error.message });
//   }
// });

// // ============================================
// // FASTrr STATUS CHECK
// // ============================================
// router.get("/fastrr-status/:productId", async (req, res) => {
//   try {
//     const product = await Product.findById(req.params.productId);
//     if (!product)
//       return res.json({ synced: false, reason: "product_not_found" });

//     const BASE_URL =
//       process.env.BACKEND_URL || "https://api.native91.com";
//     const apiRes = await axios.get(
//       `${BASE_URL}/api/v2/products?limit=500`,
//       { timeout: 10000 }
//     );
//     const apiProducts = apiRes.data?.data?.products || [];

//     const productName = (product.name || "").trim();
//     const normalizedDbName = normalizeString(productName);

//     const matched = apiProducts.find(
//       (p) => normalizeString(p.title) === normalizedDbName
//     );

//     res.json({
//       synced: !!matched,
//       productName,
//       matchedTitle: matched?.title || null,
//     });
//   } catch (err) {
//     console.error("Fastrr status check error:", err.message);
//     res.json({
//       synced: false,
//       reason: "api_error",
//       error: err.message,
//     });
//   }
// });

// // ============================================
// // STANDARD PLACE ORDER (COD/PayU)
// // ============================================
// router.post("/place", async (req, res) => {
//   const { guestId, shippingAddress, paymentMethod, couponCode } = req.body;

//   if (!guestId || !shippingAddress) {
//     return res
//       .status(400)
//       .json({ success: false, message: "Incomplete data" });
//   }

//   try {
//     const cart = await Cart.findOne({ guestId });
//     if (!cart || cart.items.length === 0) {
//       return res
//         .status(400)
//         .json({ success: false, message: "Cart is empty" });
//     }

//     const itemsWithVendorInfo = await Promise.all(
//       cart.items.map(async (item) => {
//         const product = await Product.findById(item.productId).populate({
//           path: "vendorId",
//           select: "company name email _id",
//         });

//         let company = null;
//         let vendorId = null;

//         if (product?.vendorId) {
//           vendorId = product.vendorId._id || product.vendorId;
//         }
//         if (!vendorId && product?.vendor) vendorId = product.vendor;
//         if (!vendorId && item.company) {
//           const v = await Vendor.findOne({
//             company: { $regex: new RegExp(`^${item.company}$`, "i") },
//           });
//           if (v) vendorId = v._id;
//         }

//         if (product && product.company) company = product.company;
//         else if (product && product.vendorId && product.vendorId.company)
//           company = product.vendorId.company;
//         else if (product && product.vendor) {
//           const vd = await Vendor.findById(product.vendor);
//           if (vd && vd.company) company = vd.company;
//         }
//         if (!company && vendorId) {
//           const v = await Vendor.findById(vendorId);
//           if (v && v.company) company = v.company;
//         }
//         if (!company && item.company) company = item.company;

//         return {
//           productId: item.productId,
//           name: item.name || product?.name || "Unknown Product",
//           price: item.price || product?.price || 0,
//           quantity: item.quantity || 1,
//           stock: product?.stock || 0,
//           image:
//             item.variantImage ||
//             (Array.isArray(item.image) ? item.image[0] : item.image) ||
//             product?.image?.[0] ||
//             null,
//           vendorId,
//           company: company || "N/A",
//           weight: product?.weight || 0.5,
//           variantId: item.variantId || null,
//           selectedColor: item.selectedColor || "",
//           selectedSize: item.selectedSize || "",
//           variantImage: item.variantImage || "",
//           variantPrice: item.variantPrice || 0,
//           customFieldLabel: item.customFieldLabel || null,
//           customFieldValue: item.customFieldValue || null,
//         };
//       })
//     );

//     for (const item of itemsWithVendorInfo) {
//       const product = await Product.findById(item.productId);
//       if (!product)
//         return res
//           .status(404)
//           .json({ success: false, message: `Product not found: ${item.name}` });

//       if (item.variantId && product.variants?.length > 0) {
//         const variant = product.variants.id(item.variantId);
//         if (!variant || variant.stock < item.quantity) {
//           return res
//             .status(400)
//             .json({ success: false, message: `Insufficient stock: ${product.name}` });
//         }
//       } else if (product.stock < item.quantity) {
//         return res
//           .status(400)
//           .json({ success: false, message: `Insufficient stock: ${product.name}` });
//       }
//     }

//     let subtotal = cart.items.reduce((a, i) => a + i.price * i.quantity, 0);
//     let totalPrice = subtotal;
//     let couponData = {
//       code: null,
//       discountType: null,
//       discountValue: 0,
//       discountAmount: 0,
//       couponId: null,
//     };

//     if (couponCode) {
//       try {
//         const coupon = await Coupon.findOne({
//           code: couponCode.toUpperCase(),
//           isActive: true,
//         });
//         if (coupon) {
//           const isExpired =
//             coupon.expiryDate && new Date(coupon.expiryDate) < new Date();
//           const limitReached =
//             coupon.usageLimit && (coupon.usageCount || 0) >= coupon.usageLimit;
//           const minNotMet =
//             coupon.minOrderAmount && subtotal < coupon.minOrderAmount;

//           if (!isExpired && !limitReached && !minNotMet) {
//             let discount = 0;
//             if (coupon.discountType === "percentage") {
//               discount = (subtotal * coupon.discountValue) / 100;
//               if (coupon.maxDiscountAmount)
//                 discount = Math.min(discount, coupon.maxDiscountAmount);
//             } else {
//               discount = Math.min(coupon.discountValue, subtotal);
//             }
//             totalPrice = subtotal - discount;
//             couponData = {
//               code: coupon.code,
//               discountType: coupon.discountType,
//               discountValue: coupon.discountValue,
//               discountAmount: Number(discount.toFixed(2)),
//               couponId: coupon._id,
//             };
//             coupon.usageCount = (coupon.usageCount || 0) + 1;
//             await coupon.save();
//           }
//         }
//       } catch (couponError) {}
//     }

//     const order = new Order({
//       guestId,
//       items: itemsWithVendorInfo.map((item) => ({
//         productId: item.productId,
//         name: item.name,
//         price: item.price,
//         quantity: item.quantity,
//         stockAtPurchase: item.stock,
//         image: item.image ? [item.image] : [],
//         vendorId: item.vendorId,
//         company: item.company,
//         weight: item.weight || 0.5,
//         variantId: item.variantId || null,
//         selectedColor: item.selectedColor || "",
//         selectedSize: item.selectedSize || "",
//         variantImage: item.variantImage || "",
//         variantPrice: item.variantPrice || 0,
//         customFieldLabel: item.customFieldLabel || null,
//         customFieldValue: item.customFieldValue || null,
//       })),
//       shippingAddress,
//       paymentMethod: paymentMethod || "COD",
//       paymentStatus: "Pending",
//       subtotal,
//       totalPrice,
//       coupon: couponData,
//       orderStatus: "Pending",
//     });

//     await order.save();

//     for (const item of itemsWithVendorInfo) {
//       if (item.variantId) {
//         await Product.updateOne(
//           { _id: item.productId, "variants._id": item.variantId },
//           { $inc: { "variants.$.stock": -item.quantity } }
//         );
//       } else {
//         await Product.findByIdAndUpdate(item.productId, {
//           $inc: { stock: -item.quantity },
//         });
//       }
//     }

//     await Cart.findOneAndDelete({ guestId });
//     await pushOrderToShiprocket(order);
//     await sendOrderEmails(order);

//     res.json({
//       success: true,
//       message: "Order placed successfully",
//       orderId: order._id,
//       order: {
//         _id: order._id,
//         subtotal: order.subtotal,
//         totalPrice: order.totalPrice,
//         coupon: order.coupon,
//       },
//     });
//   } catch (err) {
//     console.error("Order placement error:", err);
//     res
//       .status(500)
//       .json({ success: false, message: "Server error", error: err.message });
//   }
// });

// module.exports = router;

























// // const express = require("express");
// // const router = express.Router();
// // const crypto = require("crypto");
// // const mongoose = require("mongoose");
// // const Order = require("../Models/Order");
// // const Cart = require("../Models/Cart");
// // const Vendor = require("../Models/Vendor");
// // const SellerDocument = require("../Models/SellerDocument");
// // const Product = require("../Models/Product");
// // const Coupon = require("../Models/Coupon");
// // const axios = require("axios");

// // const emailConfig = require("../Comfig/emailConfig");
// // const sendEmail = emailConfig.sendEmail;
// // const getCustomerOrderEmail = emailConfig.getCustomerOrderEmail;
// // const getAdminOrderEmail = emailConfig.getAdminOrderEmail;
// // const getVendorOrderEmail = emailConfig.getVendorOrderEmail;

// // const shiprocketService = require("../utils/shiprocketService");

// // // ============================================
// // // HELPER: Order visibility filter
// // // ============================================
// // const getVisibleOrdersFilter = (extraFilter = {}) => {
// //   return {
// //     ...extraFilter,
// //     orderStatus: { $nin: ["Cancelled", "PENDING_PAYMENT"] },
// //     $and: [
// //       {
// //         $or: [
// //           { "shippingAddress.email": { $ne: "pending@fastrr-checkout.com" } },
// //           { "shippingAddress.email": { $exists: false } },
// //         ],
// //       },
// //       {
// //         $or: [
// //           {
// //             paymentMethod: {
// //               $in: [
// //                 "COD",
// //                 "cod",
// //                 "Cod",
// //                 "Cash on Delivery",
// //                 "cash on delivery",
// //                 "cash_on_delivery",
// //               ],
// //             },
// //           },
// //           { paymentStatus: "Paid" },
// //         ],
// //       },
// //     ],
// //   };
// // };

// // // ============================================
// // // HELPER: Find product safely by ObjectId OR slug
// // // ============================================
// // async function findProductSafe(productIdOrSlug) {
// //   if (!productIdOrSlug) return null;

// //   const val = String(productIdOrSlug).trim();

// //   if (mongoose.Types.ObjectId.isValid(val)) {
// //     const byId = await Product.findById(val).populate({
// //       path: "vendorId",
// //       select: "company name email _id",
// //     });
// //     if (byId) return byId;
// //   }

// //   // Fallback: slug lookup so "ruby-bloom-suzani-jacket" doesn't throw CastError
// //   const bySlug = await Product.findOne({ slug: val }).populate({
// //     path: "vendorId",
// //     select: "company name email _id",
// //   });
// //   return bySlug;
// // }

// // // ============================================
// // // HELPER: Get complete vendor data
// // // ============================================
// // async function getCompleteVendorData(vendorId) {
// //   try {
// //     if (!vendorId || !mongoose.Types.ObjectId.isValid(String(vendorId))) return null;
// //     const vendor = await Vendor.findById(vendorId);
// //     if (!vendor) return null;

// //     const sellerDoc = await SellerDocument.findOne({ vendorId: vendorId });

// //     return {
// //       _id: vendor._id,
// //       name: vendor.name || vendor.company,
// //       company: vendor.company || "N/A",
// //       email: vendor.email,
// //       phone: vendor.phone || sellerDoc?.contact?.phone || "9876543210",
// //       address: sellerDoc?.contact?.address || "Default Address",
// //       city: sellerDoc?.contact?.city || "Mumbai",
// //       state: sellerDoc?.contact?.state || "Maharashtra",
// //       pincode: sellerDoc?.contact?.pincode || "400001",
// //       country: sellerDoc?.contact?.country || "India",
// //     };
// //   } catch (error) {
// //     console.error("Error fetching vendor data:", error.message);
// //     return null;
// //   }
// // }

// // // ============================================
// // // HELPER: Normalize string
// // // ============================================
// // const normalizeString = (s) =>
// //   (s || "").toString().trim().toLowerCase().replace(/[^\w\s]/g, "").replace(/\s+/g, " ");

// // // ============================================
// // // HELPER: Send order emails (Customer + Admin + Vendor)
// // // ============================================
// // async function sendOrderEmails(order) {
// //   console.log("=========================================");
// //   console.log(`📧 SENDING ORDER EMAILS for Order #${order._id}`);
// //   console.log(`   Shipping email: ${order.shippingAddress?.email || "MISSING"}`);
// //   console.log("=========================================");

// //   // ---- 1. CUSTOMER EMAIL ----
// //   try {
// //     const customerEmail = order.shippingAddress?.email;
// //     if (!customerEmail || !customerEmail.includes("@") || customerEmail === "pending@fastrr-checkout.com") {
// //       console.warn("⚠️ Customer email skipped — no valid email on order");
// //     } else if (typeof getCustomerOrderEmail === "function") {
// //       const html = getCustomerOrderEmail(order, order._id);
// //       const result = await sendEmail(customerEmail, `Order Confirmed! - Order #${order._id}`, html);
// //       console.log(result.success ? `✅ Customer email SENT to ${customerEmail}` : `❌ Customer email FAILED: ${result.error}`);
// //     }
// //   } catch (err) {
// //     console.error("❌ Customer email exception:", err.message);
// //   }

// //   // ---- 2. ADMIN EMAIL ----
// //   try {
// //     const adminEmail = process.env.ADMIN_EMAIL || "orders@native91.com";
// //     if (typeof getAdminOrderEmail === "function") {
// //       const adminHtml = getAdminOrderEmail(order, order._id);
// //       const result = await sendEmail(adminEmail, `New Order - #${order._id}`, adminHtml);
// //       console.log(result.success ? `✅ Admin email SENT to ${adminEmail}` : `❌ Admin email FAILED: ${result.error}`);
// //     }
// //   } catch (err) {
// //     console.error("❌ Admin email exception:", err.message);
// //   }

// //   // ---- 3. VENDOR EMAIL (Group items by vendor) ----
// //   try {
// //     if (typeof getVendorOrderEmail !== "function") {
// //       console.error("❌ getVendorOrderEmail is not a function");
// //     } else {
// //       const vendorItemsMap = {};
// //       for (const item of order.items || []) {
// //         const vid = item.vendorId?.toString();
// //         if (!vid) continue;
// //         if (!vendorItemsMap[vid]) vendorItemsMap[vid] = [];
// //         vendorItemsMap[vid].push(item);
// //       }

// //       const vendorIds = Object.keys(vendorItemsMap);
// //       console.log(`📧 Sending vendor emails to ${vendorIds.length} vendor(s)...`);

// //       for (const vendorId of vendorIds) {
// //         try {
// //           const vendorData = await getCompleteVendorData(vendorId);
// //           if (!vendorData || !vendorData.email || !vendorData.email.includes("@")) {
// //             console.warn(`⚠️ Vendor ${vendorId} has no valid email — skipping`);
// //             continue;
// //           }

// //           const vendorOrder = {
// //             ...(order.toObject ? order.toObject() : order),
// //             items: vendorItemsMap[vendorId],
// //             vendor: vendorData,
// //           };

// //           const vendorHtml = getVendorOrderEmail(vendorOrder, order._id);
// //           const result = await sendEmail(
// //             vendorData.email,
// //             `New Order - #${order._id} - ${vendorData.company}`,
// //             vendorHtml
// //           );

// //           if (result.success) {
// //             console.log(`✅ Vendor email SENT to ${vendorData.email} (${vendorData.company})`);
// //           } else {
// //             console.error(`❌ Vendor email FAILED for ${vendorData.company}: ${result.error}`);
// //           }
// //         } catch (vendorErr) {
// //           console.error(`❌ Vendor email exception (${vendorId}):`, vendorErr.message);
// //         }
// //       }
// //     }
// //   } catch (err) {
// //     console.error("❌ Vendor email block error:", err.message);
// //   }

// //   console.log("=========================================");
// // }

// // // ============================================
// // // HELPER: Push order to Shiprocket Logistics (with AWB)
// // // ============================================
// // async function pushOrderToShiprocket(order) {
// //   try {
// //     if (process.env.SHIPROCKET_ENABLED !== "true") {
// //       console.log("ℹ️ Shiprocket disabled — skipping push");
// //       order.shiprocketSyncStatus = "disabled";
// //       await order.save();
// //       return;
// //     }

// //     console.log(`🚀 Pushing order ${order._id} to Shiprocket Logistics...`);
// //     console.log(`💰 Order Total: ₹${order.totalPrice}, COD Charges: ₹${order.codCharges || 0}`);

// //     const vendorItemsMap = {};
// //     for (const item of order.items) {
// //       const vid = item.vendorId?.toString();
// //       if (!vid) continue;
// //       if (!vendorItemsMap[vid]) vendorItemsMap[vid] = [];
// //       vendorItemsMap[vid].push(item);
// //     }

// //     const vendorIds = Object.keys(vendorItemsMap);
// //     if (vendorIds.length === 0) {
// //       console.warn("⚠️ No vendor IDs found — skipping Shiprocket push");
// //       order.shiprocketSyncStatus = "skipped";
// //       order.shiprocketError = "No vendor IDs found in items";
// //       await order.save();
// //       return;
// //     }

// //     const shipmentResults = [];

// //     for (const vendorId of vendorIds) {
// //       try {
// //         const vendorData = await getCompleteVendorData(vendorId);
// //         if (!vendorData) {
// //           shipmentResults.push({ vendorId, success: false, error: "Vendor not found" });
// //           continue;
// //         }

// //         const vendorItems = vendorItemsMap[vendorId];
// //         const result = await shiprocketService.createVendorShipment(
// //           order,
// //           vendorData,
// //           vendorItems,
// //           order.shippingAddress
// //         );

// //         shipmentResults.push(result);

// //         if (result.success) {
// //           console.log(`✅ Shipment created for ${vendorData.company}: ${result.shipmentId}`);
// //         } else {
// //           console.error(`❌ Shipment failed for ${vendorData.company}: ${result.error}`);
// //         }
// //       } catch (vendorErr) {
// //         console.error(`❌ Vendor shipment error (${vendorId}):`, vendorErr.message);
// //         shipmentResults.push({ vendorId, success: false, error: vendorErr.message });
// //       }
// //     }

// //     const successfulShipments = shipmentResults.filter((r) => r.success);
// //     const shipmentsWithAWB = [];

// //     for (const r of successfulShipments) {
// //       let awbCode = r.awbCode || "UNKNOWN";
// //       let labelUrl = r.labelUrl || "";

// //       if (r.shipmentId && r.shipmentId !== "UNKNOWN" && awbCode === "UNKNOWN") {
// //         try {
// //           console.log(`🚚 Assigning AWB for shipment: ${r.shipmentId}`);
// //           const awbResult = await shiprocketService.assignAWB(r.shipmentId);

// //           if (awbResult.success) {
// //             awbCode = awbResult.awbCode || "UNKNOWN";
// //             console.log(`✅ AWB assigned: ${awbCode}`);

// //             try {
// //               const labelResult = await shiprocketService.generateLabel(r.shipmentId);
// //               if (labelResult.success) {
// //                 labelUrl = labelResult.labelUrl || "";
// //                 console.log(`✅ Label generated`);
// //               }
// //             } catch (labelErr) {
// //               console.warn(`⚠️ Label generation failed: ${labelErr.message}`);
// //             }
// //           }
// //         } catch (awbErr) {
// //           console.error(`❌ AWB assign error: ${awbErr.message}`);
// //         }
// //       }

// //       shipmentsWithAWB.push({
// //         vendorId: r.vendorId,
// //         company: r.company,
// //         shipmentId: r.shipmentId,
// //         orderId: r.orderId,
// //         awbCode: awbCode,
// //         labelUrl: labelUrl,
// //         status: "created",
// //         createdAt: new Date(),
// //       });
// //     }

// //     order.shipments = shipmentsWithAWB;

// //     if (successfulShipments.length === shipmentResults.length) {
// //       order.shiprocketSyncStatus = "synced";
// //     } else if (successfulShipments.length > 0) {
// //       order.shiprocketSyncStatus = "partial";
// //     } else {
// //       order.shiprocketSyncStatus = "failed";
// //     }

// //     await order.save();
// //     console.log(`📦 Shiprocket sync: ${successfulShipments.length}/${shipmentResults.length} — status: ${order.shiprocketSyncStatus}`);
// //   } catch (err) {
// //     console.error("❌ Shiprocket push error:", err.message);
// //     order.shiprocketSyncStatus = "failed";
// //     order.shiprocketError = err.message;
// //     await order.save();
// //   }
// // }

// // // ============================================
// // // ✅ CHECK FASTRR COMPATIBILITY (Restored)
// // // ============================================
// // router.post("/check-fastrr-compatibility", async (req, res) => {
// //   try {
// //     const { cartItems } = req.body || {};

// //     if (!cartItems || !Array.isArray(cartItems) || cartItems.length === 0) {
// //       return res.status(400).json({ compatible: false, reason: "Cart is empty" });
// //     }

// //     const BASE_URL = process.env.BACKEND_URL || "https://api.native91.com";
// //     let apiProducts = [];

// //     try {
// //       const apiRes = await axios.get(`${BASE_URL}/api/v2/products?page=1&limit=500`, { timeout: 10000 });
// //       apiProducts = apiRes.data?.data?.products || [];
// //     } catch (apiErr) {
// //       console.error("Fastrr catalog fetch error:", apiErr.message);
// //       return res.status(500).json({ compatible: false, reason: "Fastrr catalog unavailable" });
// //     }

// //     for (const item of cartItems) {
// //       let productName = (item.name || "").trim();

// //       if (item.productId) {
// //         try {
// //           const product = await findProductSafe(item.productId);
// //           if (product) {
// //             productName = (product.name || product.ProductName || productName).trim();
// //           }
// //         } catch (dbErr) {
// //           console.warn("findProductSafe error:", dbErr.message);
// //         }
// //       }

// //       if (!productName) {
// //         return res.json({ compatible: false, reason: "Product name missing" });
// //       }

// //       const lowerName = productName.toLowerCase();
// //       const normalizedName = normalizeString(productName);

// //       let matched = apiProducts.find((p) => (p.title || "").trim().toLowerCase() === lowerName);
// //       if (!matched) matched = apiProducts.find((p) => normalizeString(p.title) === normalizedName);

// //       if (!matched) {
// //         return res.json({
// //           compatible: false,
// //           reason: `"${productName}" is not yet available for Fastrr checkout.`,
// //           productName,
// //         });
// //       }
// //     }

// //     return res.json({ compatible: true });
// //   } catch (error) {
// //     console.error("Compatibility check error:", error);
// //     return res.status(500).json({ compatible: false, reason: "Check failed", error: error.message });
// //   }
// // });

// // // ============================================
// // // ✅ FASTRR STATUS CHECK (Restored)
// // // ============================================
// // router.get("/fastrr-status/:productId", async (req, res) => {
// //   try {
// //     const product = await findProductSafe(req.params.productId);
// //     if (!product) return res.json({ synced: false, reason: "product_not_found" });

// //     const BASE_URL = process.env.BACKEND_URL || "https://api.native91.com";
// //     const apiRes = await axios.get(`${BASE_URL}/api/v2/products?limit=500`, { timeout: 10000 });
// //     const apiProducts = apiRes.data?.data?.products || [];

// //     const productName = (product.name || "").trim();
// //     const normalizedDbName = normalizeString(productName);

// //     const matched = apiProducts.find((p) => normalizeString(p.title) === normalizedDbName);

// //     res.json({ synced: !!matched, productName, matchedTitle: matched?.title || null });
// //   } catch (err) {
// //     console.error("Fastrr status check error:", err.message);
// //     res.json({ synced: false, reason: "api_error", error: err.message });
// //   }
// // });

// // // ============================================
// // // FASTrr CHECKOUT — CREATE ORDER (PENDING_PAYMENT)
// // // ============================================
// // router.post("/shiprocket-checkout", async (req, res) => {
// //   try {
// //     const { guestId, shippingAddress, cartItems, couponCode, subtotal, total } = req.body;

// //     if (!guestId || !cartItems || cartItems.length === 0) {
// //       return res.status(400).json({ success: false, message: "Invalid cart" });
// //     }

// //     if (!shippingAddress || !shippingAddress.name || !shippingAddress.email) {
// //       return res.status(400).json({ success: false, message: "Shipping address required" });
// //     }

// //     const BASE_URL = process.env.BACKEND_URL || "https://api.native91.com";

// //     let apiProducts = [];
// //     try {
// //       const apiRes = await axios.get(`${BASE_URL}/api/v2/products?page=1&limit=500`, { timeout: 10000 });
// //       apiProducts = apiRes.data?.data?.products || [];
// //       console.log(`📦 Fetched ${apiProducts.length} Fastrr products`);
// //     } catch (apiErr) {
// //       console.error("❌ Failed to fetch Fastrr catalog:", apiErr.message);
// //       return res.status(500).json({
// //         success: false,
// //         code: "FASTRR_CATALOG_UNAVAILABLE",
// //         message: "Fastrr catalog temporarily unavailable. Please use standard checkout.",
// //       });
// //     }

// //     const itemsWithVendorInfo = [];

// //     for (const item of cartItems) {
// //       const product = await findProductSafe(item.productId);

// //       if (!product) {
// //         return res.status(404).json({ success: false, message: `Product not found: ${item.name}` });
// //       }

// //       let effectiveStock = product.stock || 0;
// //       let variantIdx = 0;
// //       let variantDoc = null;

// //       if (item.variantId && product.variants && product.variants.length > 0) {
// //         variantDoc = product.variants.id(item.variantId);
// //         if (!variantDoc) {
// //           return res.status(400).json({ success: false, message: `Variant not found for ${product.name}` });
// //         }
// //         effectiveStock = variantDoc.stock || 0;
// //         variantIdx = product.variants.findIndex(
// //           (v) => v._id && v._id.toString() === item.variantId.toString()
// //         );
// //         if (variantIdx < 0) variantIdx = 0;
// //       }

// //       if (effectiveStock < item.quantity) {
// //         return res.status(400).json({
// //           success: false,
// //           message: `Insufficient stock for ${product.name}. Available: ${effectiveStock}`,
// //         });
// //       }

// //       let vendorId = null;
// //       if (product.vendorId && product.vendorId._id) vendorId = product.vendorId._id;
// //       else if (product.vendorId) vendorId = product.vendorId;
// //       else if (product.vendor) vendorId = product.vendor;

// //       const productName = (product.name || product.ProductName || "").trim();

// //       let matchedApiProduct = apiProducts.find((p) => {
// //         const apiTitle = (p.title || "").trim().toLowerCase();
// //         return apiTitle === productName.toLowerCase();
// //       });

// //       if (!matchedApiProduct) {
// //         const normalizedDbName = normalizeString(productName);
// //         matchedApiProduct = apiProducts.find((p) => normalizeString(p.title) === normalizedDbName);
// //       }

// //       if (!matchedApiProduct) {
// //         return res.status(400).json({
// //           success: false,
// //           code: "FASTRR_CATALOG_MISSING",
// //           message: `"${productName}" is not yet available for Fastrr checkout. Please use standard checkout.`,
// //           productName,
// //           productId: item.productId,
// //         });
// //       }

// //       let shiprocketVariantId = null;

// //       if (matchedApiProduct.variants && matchedApiProduct.variants.length > 0) {
// //         if (variantDoc) {
// //           const variantTitle = (variantDoc.color || variantDoc.size || variantDoc.variant || "").trim().toLowerCase();
// //           const matchedApiVariant = matchedApiProduct.variants.find((av) => {
// //             const apiVariantTitle = (av.title || "").trim().toLowerCase();
// //             return apiVariantTitle === variantTitle;
// //           });

// //           if (matchedApiVariant) {
// //             shiprocketVariantId = matchedApiVariant.id;
// //           } else {
// //             shiprocketVariantId = matchedApiProduct.variants[variantIdx]?.id
// //               || matchedApiProduct.variants[0]?.id
// //               || null;
// //           }
// //         } else {
// //           shiprocketVariantId = matchedApiProduct.variants[0]?.id || null;
// //         }
// //       }

// //       if (!shiprocketVariantId) {
// //         return res.status(400).json({
// //           success: false,
// //           code: "FASTRR_VARIANT_MISSING",
// //           message: `Variant for "${productName}" is not available in Fastrr catalog. Please use standard checkout.`,
// //         });
// //       }

// //       itemsWithVendorInfo.push({
// //         productId: product._id, // always store valid ObjectId
// //         variantId: item.variantId || null,
// //         shiprocketVariantId,
// //         name: item.name || product.name,
// //         price: item.price || product.price,
// //         quantity: item.quantity,
// //         stock: effectiveStock,
// //         image: Array.isArray(item.image) ? item.image : [item.image],
// //         vendorId,
// //         company: product.company || product.vendorId?.company || "N/A",
// //         weight: product.weight || 0.5,
// //         selectedColor: item.selectedColor || "",
// //         selectedSize: item.selectedSize || "",
// //         variantImage: item.variantImage || "",
// //         variantPrice: item.variantPrice || 0,
// //         customFieldLabel: item.customFieldLabel || null,
// //         customFieldValue: item.customFieldValue || null,
// //         sku: item.sku || "",
// //       });
// //     }

// //     const order = new Order({
// //       guestId,
// //       items: itemsWithVendorInfo,
// //       shippingAddress,
// //       paymentMethod: "Shiprocket",
// //       paymentStatus: "Pending",
// //       subtotal,
// //       totalPrice: total,
// //       orderStatus: "PENDING_PAYMENT",
// //       coupon: couponCode
// //         ? { code: couponCode, discountAmount: Number((subtotal - total).toFixed(2)) }
// //         : { code: null, discountAmount: 0 },
// //     });

// //     await order.save();

// //     const accessTokenPayload = {
// //       cart_data: {
// //         items: itemsWithVendorInfo.map((i) => ({
// //           variant_id: String(i.shiprocketVariantId),
// //           quantity: Number(i.quantity),
// //         })),
// //       },
// //       redirect_url: `${process.env.FRONTEND_URL}/order-complete?orderId=${order._id}`,
// //       timestamp: new Date().toISOString(),
// //     };

// //     const payloadString = JSON.stringify(accessTokenPayload);
// //     const hmac = crypto
// //       .createHmac("sha256", process.env.SHIPROCKET_CHECKOUT_SECRET)
// //       .update(payloadString)
// //       .digest("base64");

// //     let accessToken = null;
// //     let shiprocketOrderId = null;

// //     try {
// //       const tokenResponse = await axios.post(
// //         "https://checkout-api.shiprocket.com/api/v1/access-token/checkout",
// //         payloadString,
// //         {
// //           headers: {
// //             "X-Api-Key": process.env.SHIPROCKET_CHECKOUT_API_KEY,
// //             "X-Api-HMAC-SHA256": hmac,
// //             "Content-Type": "application/json",
// //           },
// //           timeout: 15000,
// //         }
// //       );

// //       accessToken = tokenResponse.data?.result?.token || tokenResponse.data?.token || null;
// //       shiprocketOrderId = tokenResponse.data?.result?.data?.order_id
// //         || tokenResponse.data?.result?.order_id
// //         || tokenResponse.data?.order_id
// //         || null;

// //       const fastrrCartId =
// //         tokenResponse.data?.result?.data?.cart_id ||
// //         tokenResponse.data?.result?.cart_id ||
// //         tokenResponse.data?.cart_id ||
// //         null;

// //       if (shiprocketOrderId) {
// //         order.shiprocketOrderId = shiprocketOrderId;
// //         if (fastrrCartId) order.fastrrCartId = fastrrCartId;
// //         await order.save();
// //       }
// //     } catch (tokenErr) {
// //       console.error("❌ Fastrr Token API error:", tokenErr.response?.data || tokenErr.message);
// //       return res.status(500).json({
// //         success: false,
// //         message: "Failed to generate checkout token",
// //       });
// //     }

// //     if (!accessToken) {
// //       return res.status(500).json({ success: false, message: "No access token received from Fastrr" });
// //     }

// //     res.json({
// //       success: true,
// //       orderId: order._id,
// //       accessToken,
// //       shiprocketOrderId,
// //       fastrrCartId: order.fastrrCartId,
// //     });
// //   } catch (err) {
// //     console.error("Shiprocket checkout create error:", err);
// //     res.status(500).json({ success: false, message: err.message });
// //   }
// // });

// // // ============================================
// // // FASTrr CHECKOUT — ORDER WEBHOOK
// // // ============================================
// // router.post("/shiprocket-webhook", async (req, res) => {
// //   try {
// //     console.log("🔥 FASTRR WEBHOOK HIT:", JSON.stringify(req.body, null, 2));

// //     const {
// //       cart_id,
// //       latest_stage,
// //       email,
// //       phone_number,
// //       total_price,
// //       total_amount_payable,
// //       shipping_address,
// //       paymentDetails,
// //       order_id,
// //       payment_method,
// //       payment_type,
// //       is_cod,
// //     } = req.body;

// //     const codCharges = Number(
// //       paymentDetails?.codCharges ||
// //       paymentDetails?.cod_charges ||
// //       req.body.codCharges ||
// //       req.body.cod_charges ||
// //       0
// //     );

// //     const rawPaymentMode = String(
// //       paymentDetails?.paymentMode || payment_method || payment_type || ""
// //     ).toLowerCase().trim();

// //     const isCOD =
// //       is_cod === true ||
// //       is_cod === "true" ||
// //       rawPaymentMode === "cod" ||
// //       rawPaymentMode === "cash on delivery" ||
// //       rawPaymentMode === "cash_on_delivery";

// //     const isPaid =
// //       latest_stage === "ORDER_PLACED" &&
// //       !isCOD &&
// //       (paymentDetails?.transactionId ||
// //         ["upi", "card", "netbanking", "wallet", "prepaid"].includes(rawPaymentMode));

// //     const assumeCOD = latest_stage === "ORDER_PLACED" && !isPaid && !rawPaymentMode;

// //     let order = null;
// //     let matchSource = null;

// //     if (cart_id) {
// //       order = await Order.findOne({ fastrrCartId: cart_id });
// //       if (order) matchSource = "fastrrCartId";
// //     }

// //     if (!order && order_id) {
// //       order = await Order.findOne({ shiprocketOrderId: order_id });
// //       if (order) matchSource = "shiprocketOrderId";
// //     }

// //     if (!order && (email || phone_number)) {
// //       const orConditions = [];
// //       if (email) orConditions.push({ "shippingAddress.email": email });
// //       if (phone_number) orConditions.push({ "shippingAddress.phone": phone_number });

// //       order = await Order.findOne({
// //         paymentMethod: "Shiprocket",
// //         orderStatus: "PENDING_PAYMENT",
// //         $and: [
// //           { $or: [{ fastrrCartId: null }, { fastrrCartId: { $exists: false } }] },
// //           { $or: orConditions },
// //         ],
// //         createdAt: { $gte: new Date(Date.now() - 60 * 60 * 1000) },
// //       }).sort({ createdAt: -1 });
// //       if (order) matchSource = "email/phone";
// //     }

// //     if (!order) {
// //       order = await Order.findOne({
// //         paymentMethod: "Shiprocket",
// //         orderStatus: "PENDING_PAYMENT",
// //         $or: [{ fastrrCartId: null }, { fastrrCartId: { $exists: false } }],
// //         createdAt: { $gte: new Date(Date.now() - 30 * 60 * 1000) },
// //       }).sort({ createdAt: -1 });
// //       if (order) matchSource = "recent-fallback";
// //     }

// //     if (!order) {
// //       console.warn("⚠️ No matching order found. cart_id:", cart_id);
// //       return res.json({ success: true, message: "Order not found" });
// //     }

// //     console.log(`✅ Order matched via ${matchSource}: ${order._id}`);

// //     const finalTotalPrice = Number(total_amount_payable || total_price || order.totalPrice || 0);

// //     if (cart_id && !order.fastrrCartId) {
// //       order.fastrrCartId = cart_id;
// //     }

// //     if (order.orderStatus === "Cancelled") {
// //       await order.save();
// //       return res.json({ success: true, message: "Order cancelled" });
// //     }

// //     const buildAddressFromFastrr = (addr, fallbackEmail, fallbackPhone) => {
// //       if (!addr) return null;
// //       const fullName = `${addr.first_name || ""} ${addr.last_name || ""}`.trim() || addr.name || "Customer";
// //       return {
// //         name: fullName,
// //         email: fallbackEmail && fallbackEmail !== "pending@fastrr-checkout.com"
// //           ? fallbackEmail
// //           : (order.shippingAddress?.email && order.shippingAddress.email !== "pending@fastrr-checkout.com"
// //             ? order.shippingAddress.email
// //             : fallbackEmail || "customer@native91.com"),
// //         phone: addr.phone || fallbackPhone || order.shippingAddress?.phone || "",
// //         address: [addr.address1, addr.address2].filter(Boolean).join(", ") || "Address not provided",
// //         city: addr.city || "",
// //         state: addr.state || "",
// //         pincode: addr.zip || addr.pincode || "",
// //         country: addr.country || "India",
// //       };
// //     };

// //     const realShippingAddress = buildAddressFromFastrr(shipping_address, email, phone_number);

// //     if (latest_stage === "ORDER_PLACED") {
// //       if (order.orderStatus !== "PENDING_PAYMENT") {
// //         return res.json({ success: true, orderId: order._id, type: "ALREADY_PROCESSED" });
// //       }

// //       if (isCOD || assumeCOD) {
// //         order.paymentMethod = "COD";
// //         order.paymentStatus = "Pending";
// //       } else if (isPaid) {
// //         order.paymentMethod = "Prepaid";
// //         order.paymentStatus = "Paid";
// //         if (paymentDetails?.transactionId) {
// //           order.shiprocketPaymentId = String(paymentDetails.transactionId);
// //         }
// //       } else {
// //         order.paymentMethod = "COD";
// //         order.paymentStatus = "Pending";
// //       }

// //       order.orderStatus = "Processing";

// //       if (finalTotalPrice > 0) order.totalPrice = finalTotalPrice;
// //       if (codCharges > 0) order.codCharges = codCharges;
// //       if (realShippingAddress) order.shippingAddress = realShippingAddress;

// //       const currentEmail = String(order.shippingAddress?.email || "").toLowerCase();
// //       const isPlaceholder =
// //         !currentEmail ||
// //         currentEmail === "guest@native91.com" ||
// //         currentEmail === "pending@fastrr-checkout.com" ||
// //         currentEmail === "customer@native91.com";

// //       if (isPlaceholder && email && email.includes("@") && email !== "pending@fastrr-checkout.com") {
// //         order.shippingAddress = order.shippingAddress || {};
// //         order.shippingAddress.email = email;
// //       }

// //       order.statusUpdatedAt = new Date();
// //       order.statusHistory = order.statusHistory || [];
// //       order.statusHistory.push({
// //         status: "Processing",
// //         updatedAt: new Date(),
// //         updatedBy: null,
// //         note: isCOD || assumeCOD
// //           ? `COD order confirmed via Fastrr webhook`
// //           : `Paid via ${order.paymentMethod} (Fastrr webhook)`,
// //       });

// //       await order.save();

// //       res.json({
// //         success: true,
// //         orderId: order._id,
// //         type: "ORDER_PLACED",
// //         totalPrice: order.totalPrice,
// //         codCharges: order.codCharges || 0,
// //       });

// //       (async () => {
// //         try {
// //           for (const item of order.items) {
// //             if (item.variantId) {
// //               await Product.updateOne(
// //                 { _id: item.productId, "variants._id": item.variantId },
// //                 { $inc: { "variants.$.stock": -item.quantity } }
// //               );
// //             } else {
// //               await Product.findByIdAndUpdate(item.productId, { $inc: { stock: -item.quantity } });
// //             }
// //           }
// //           await Cart.findOneAndDelete({ guestId: order.guestId });
// //           await pushOrderToShiprocket(order);
// //           await sendOrderEmails(order);
// //         } catch (bgErr) {
// //           console.error("❌ Background order processing error:", bgErr);
// //         }
// //       })();

// //       return;
// //     }

// //     if (latest_stage === "PAYMENT_INITIATED" || latest_stage === "INIT") {
// //       if (realShippingAddress) order.shippingAddress = realShippingAddress;
// //       if (cart_id) order.fastrrCartId = cart_id;
// //       await order.save();
// //       return res.json({ success: true, orderId: order._id, type: latest_stage });
// //     }

// //     if (latest_stage === "CANCELLED" || latest_stage === "FAILED") {
// //       order.paymentStatus = "Failed";
// //       order.orderStatus = "Cancelled";
// //       order.statusUpdatedAt = new Date();
// //       order.statusHistory = order.statusHistory || [];
// //       order.statusHistory.push({
// //         status: "Cancelled",
// //         updatedAt: new Date(),
// //         updatedBy: null,
// //         note: `Auto-cancelled via Fastrr webhook (${latest_stage})`,
// //       });
// //       await order.save();
// //       return res.json({ success: true, orderId: order._id, type: latest_stage });
// //     }

// //     res.json({ success: true, orderId: order._id, type: "UNKNOWN" });
// //   } catch (err) {
// //     console.error("Fastrr webhook error:", err);
// //     res.status(500).json({ success: false, message: err.message });
// //   }
// // });

// // // ============================================
// // // SHIPROCKET LOGISTICS WEBHOOK
// // // ============================================
// // router.post("/shiprocket-logistics-webhook", async (req, res) => {
// //   try {
// //     console.log("📩 Shiprocket Logistics Webhook:", JSON.stringify(req.body, null, 2));

// //     const incomingToken = req.headers["x-api-key"];
// //     const expectedToken = process.env.SHIPROCKET_WEBHOOK_TOKEN || "starlight-2026";

// //     if (incomingToken && incomingToken !== expectedToken) {
// //       return res.status(401).json({ success: false, message: "Invalid token" });
// //     }

// //     const { awb, current_status, shipment_id, channel_order_id } = req.body;

// //     let order = null;
// //     if (awb) order = await Order.findOne({ "shipments.awbCode": awb });
// //     if (!order && shipment_id) order = await Order.findOne({ "shipments.shipmentId": String(shipment_id) });
// //     if (!order && channel_order_id) {
// //       const nativeOrderId = String(channel_order_id).split("-")[0];
// //       if (nativeOrderId) order = await Order.findById(nativeOrderId).catch(() => null);
// //     }

// //     if (!order) return res.json({ success: true, message: "Order not found" });

// //     const statusMap = {
// //       "PICKED UP": "pickup_scheduled",
// //       "IN TRANSIT": "in_transit",
// //       "OUT FOR DELIVERY": "in_transit",
// //       "DELIVERED": "delivered",
// //       "RTO": "cancelled",
// //       "CANCELLED": "cancelled",
// //       "UNDELIVERED": "cancelled",
// //     };
// //     const mappedStatus = statusMap[String(current_status || "").toUpperCase()] || "created";

// //     order.shipments = (order.shipments || []).map((s) => {
// //       const obj = s.toObject ? s.toObject() : s;
// //       if (obj.awbCode === awb || obj.shipmentId === String(shipment_id)) {
// //         return {
// //           ...obj,
// //           status: mappedStatus,
// //           trackingUrl: awb ? `https://www.shiprocket.in/tracking?awb=${awb}` : obj.trackingUrl,
// //         };
// //       }
// //       return obj;
// //     });

// //     if (mappedStatus === "delivered") order.orderStatus = "Delivered";
// //     else if (mappedStatus === "in_transit") order.orderStatus = "Shipped";
// //     else if (mappedStatus === "cancelled") order.orderStatus = "Cancelled";

// //     order.statusUpdatedAt = new Date();
// //     order.statusHistory = order.statusHistory || [];
// //     order.statusHistory.push({
// //       status: order.orderStatus,
// //       updatedAt: new Date(),
// //       updatedBy: null,
// //       note: `Shiprocket Logistics: ${current_status} (AWB: ${awb || "N/A"})`,
// //     });

// //     await order.save();
// //     res.json({ success: true, orderId: order._id });
// //   } catch (err) {
// //     console.error("❌ Logistics webhook error:", err);
// //     res.status(500).json({ success: false, message: err.message });
// //   }
// // });

// // // ============================================
// // // FASTrr CHECKOUT — CONFIRM (FROM FRONTEND)
// // // ============================================
// // router.post("/shiprocket-confirm", async (req, res) => {
// //   try {
// //     const { orderId, shiprocketPaymentId, shiprocketOrderId, status } = req.body;
// //     if (!orderId) return res.status(400).json({ success: false, message: "orderId required" });

// //     const order = await Order.findById(orderId);
// //     if (!order) return res.status(404).json({ success: false, message: "Order not found" });

// //     if (order.orderStatus !== "PENDING_PAYMENT") {
// //       return res.json({ success: true, order, alreadyProcessed: true });
// //     }

// //     if (status === "success") {
// //       order.paymentStatus = "Paid";
// //       order.paymentMethod = "Prepaid";
// //       order.orderStatus = "Processing";
// //       order.shiprocketPaymentId = shiprocketPaymentId || null;
// //       order.shiprocketOrderId = shiprocketOrderId || order.shiprocketOrderId;
// //       order.statusUpdatedAt = new Date();
// //       order.statusHistory = order.statusHistory || [];
// //       order.statusHistory.push({
// //         status: "Processing",
// //         updatedAt: new Date(),
// //         updatedBy: null,
// //         note: "Payment confirmed via frontend /shiprocket-confirm",
// //       });

// //       await order.save();

// //       res.json({ success: true, order });

// //       (async () => {
// //         try {
// //           for (const item of order.items) {
// //             if (item.variantId) {
// //               await Product.updateOne(
// //                 { _id: item.productId, "variants._id": item.variantId },
// //                 { $inc: { "variants.$.stock": -item.quantity } }
// //               );
// //             } else {
// //               await Product.findByIdAndUpdate(item.productId, { $inc: { stock: -item.quantity } });
// //             }
// //           }
// //           await Cart.findOneAndDelete({ guestId: order.guestId });
// //           await pushOrderToShiprocket(order);
// //           await sendOrderEmails(order);
// //         } catch (bgErr) {
// //           console.error("❌ Background confirm error:", bgErr);
// //         }
// //       })();
// //       return;
// //     } else {
// //       order.paymentStatus = "Failed";
// //       order.orderStatus = "Cancelled";
// //       await order.save();
// //       return res.json({ success: true, order });
// //     }
// //   } catch (err) {
// //     res.status(500).json({ success: false, message: err.message });
// //   }
// // });

// // // ============================================
// // // GET SINGLE ORDER (Full Info + GA4 Flag)
// // // ============================================
// // router.get("/single/:orderId", async (req, res) => {
// //   try {
// //     const order = await Order.findById(req.params.orderId).lean();
// //     if (!order) return res.status(404).json({ message: "Order not found" });

// //     const itemsWithVendor = await Promise.all(
// //       (order.items || []).map(async (item) => {
// //         if (item.company && item.company !== "N/A") return item;
// //         if (!item.vendorId) return item;
// //         try {
// //           const vendor = await Vendor.findById(item.vendorId).select("company name").lean();
// //           return {
// //             ...item,
// //             company: vendor?.company || vendor?.name || "N/A",
// //           };
// //         } catch (e) {
// //           return item;
// //         }
// //       })
// //     );

// //     const isConfirmed =
// //       order.orderStatus !== "PENDING_PAYMENT" &&
// //       order.orderStatus !== "Cancelled" &&
// //       (order.paymentStatus === "Paid" || order.paymentMethod === "COD");

// //     res.json({
// //       ...order,
// //       items: itemsWithVendor,
// //       shouldTrackPurchase: isConfirmed && !order.ga4PurchaseSent,
// //     });
// //   } catch (err) {
// //     res.status(500).json({ message: "Server error" });
// //   }
// // });

// // // ============================================
// // // MARK GA4 PURCHASE AS SENT
// // // ============================================
// // router.post("/mark-purchase-sent/:orderId", async (req, res) => {
// //   try {
// //     await Order.findByIdAndUpdate(req.params.orderId, { $set: { ga4PurchaseSent: true } });
// //     res.json({ success: true });
// //   } catch (err) {
// //     res.status(500).json({ success: false, message: err.message });
// //   }
// // });

// // // ============================================
// // // GET ORDERS BY GUEST / USER
// // // ============================================
// // router.get("/guest/:guestId", async (req, res) => {
// //   try {
// //     const filter = getVisibleOrdersFilter({ guestId: req.params.guestId });
// //     const orders = await Order.find(filter).sort({ createdAt: -1 });
// //     res.json(orders);
// //   } catch (err) {
// //     res.status(500).json({ message: "Server error" });
// //   }
// // });

// // router.get("/user/:userId", async (req, res) => {
// //   try {
// //     const filter = getVisibleOrdersFilter({ userId: req.params.userId });
// //     const orders = await Order.find(filter).sort({ createdAt: -1 });
// //     res.json(orders);
// //   } catch (err) {
// //     res.status(500).json({ message: "Server error" });
// //   }
// // });

// // // ============================================
// // // STANDARD PLACE ORDER (COD/PayU)
// // // ============================================
// // router.post("/place", async (req, res) => {
// //   const { guestId, shippingAddress, paymentMethod, couponCode } = req.body;
// //   if (!guestId || !shippingAddress) {
// //     return res.status(400).json({ success: false, message: "Incomplete data" });
// //   }

// //   try {
// //     const cart = await Cart.findOne({ guestId });
// //     if (!cart || cart.items.length === 0) {
// //       return res.status(400).json({ success: false, message: "Cart is empty" });
// //     }

// //     const itemsWithVendorInfo = await Promise.all(
// //       cart.items.map(async (item) => {
// //         const product = await findProductSafe(item.productId);

// //         let company = product?.company || product?.vendorId?.company || item.company || "N/A";
// //         let vendorId = product?.vendorId?._id || product?.vendorId || product?.vendor || null;

// //         if (!vendorId && item.company) {
// //           const v = await Vendor.findOne({ company: { $regex: new RegExp(`^${item.company}$`, "i") } });
// //           if (v) vendorId = v._id;
// //         }

// //         return {
// //           productId: product?._id || item.productId,
// //           name: item.name || product?.name || "Unknown Product",
// //           price: item.price || product?.price || 0,
// //           quantity: item.quantity || 1,
// //           stock: product?.stock || 0,
// //           image: item.variantImage || (Array.isArray(item.image) ? item.image[0] : item.image) || product?.image?.[0] || null,
// //           vendorId,
// //           company,
// //           weight: product?.weight || 0.5,
// //           variantId: item.variantId || null,
// //           selectedColor: item.selectedColor || "",
// //           selectedSize: item.selectedSize || "",
// //           variantImage: item.variantImage || "",
// //           variantPrice: item.variantPrice || 0,
// //           customFieldLabel: item.customFieldLabel || null,
// //           customFieldValue: item.customFieldValue || null,
// //         };
// //       })
// //     );

// //     let subtotal = cart.items.reduce((a, i) => a + i.price * i.quantity, 0);
// //     let totalPrice = subtotal;
// //     let couponData = { code: null, discountType: null, discountValue: 0, discountAmount: 0, couponId: null };

// //     if (couponCode) {
// //       try {
// //         const coupon = await Coupon.findOne({ code: couponCode.toUpperCase(), isActive: true });
// //         if (coupon) {
// //           const isExpired = coupon.expiryDate && new Date(coupon.expiryDate) < new Date();
// //           const limitReached = coupon.usageLimit && (coupon.usageCount || 0) >= coupon.usageLimit;
// //           const minNotMet = coupon.minOrderAmount && subtotal < coupon.minOrderAmount;

// //           if (!isExpired && !limitReached && !minNotMet) {
// //             let discount = 0;
// //             if (coupon.discountType === "percentage") {
// //               discount = (subtotal * coupon.discountValue) / 100;
// //               if (coupon.maxDiscountAmount) discount = Math.min(discount, coupon.maxDiscountAmount);
// //             } else {
// //               discount = Math.min(coupon.discountValue, subtotal);
// //             }
// //             totalPrice = subtotal - discount;
// //             couponData = {
// //               code: coupon.code,
// //               discountType: coupon.discountType,
// //               discountValue: coupon.discountValue,
// //               discountAmount: Number(discount.toFixed(2)),
// //               couponId: coupon._id,
// //             };
// //             coupon.usageCount = (coupon.usageCount || 0) + 1;
// //             await coupon.save();
// //           }
// //         }
// //       } catch (couponError) {}
// //     }

// //     const order = new Order({
// //       guestId,
// //       items: itemsWithVendorInfo.map((item) => ({
// //         productId: item.productId,
// //         name: item.name,
// //         price: item.price,
// //         quantity: item.quantity,
// //         stockAtPurchase: item.stock,
// //         image: item.image ? [item.image] : [],
// //         vendorId: item.vendorId,
// //         company: item.company,
// //         weight: item.weight || 0.5,
// //         variantId: item.variantId || null,
// //         selectedColor: item.selectedColor || "",
// //         selectedSize: item.selectedSize || "",
// //         variantImage: item.variantImage || "",
// //         variantPrice: item.variantPrice || 0,
// //         customFieldLabel: item.customFieldLabel || null,
// //         customFieldValue: item.customFieldValue || null,
// //       })),
// //       shippingAddress,
// //       paymentMethod: paymentMethod || "COD",
// //       paymentStatus: "Pending",
// //       subtotal,
// //       totalPrice,
// //       coupon: couponData,
// //       orderStatus: "Pending",
// //     });

// //     await order.save();

// //     for (const item of itemsWithVendorInfo) {
// //       if (item.variantId) {
// //         await Product.updateOne(
// //           { _id: item.productId, "variants._id": item.variantId },
// //           { $inc: { "variants.$.stock": -item.quantity } }
// //         );
// //       } else {
// //         await Product.findByIdAndUpdate(item.productId, { $inc: { stock: -item.quantity } });
// //       }
// //     }

// //     await Cart.findOneAndDelete({ guestId });
// //     await pushOrderToShiprocket(order);
// //     await sendOrderEmails(order);

// //     res.json({
// //       success: true,
// //       message: "Order placed successfully",
// //       orderId: order._id,
// //       order: { _id: order._id, subtotal: order.subtotal, totalPrice: order.totalPrice, coupon: order.coupon },
// //     });
// //   } catch (err) {
// //     console.error("Order placement error:", err);
// //     res.status(500).json({ success: false, message: "Server error", error: err.message });
// //   }
// // });

// // module.exports = router;