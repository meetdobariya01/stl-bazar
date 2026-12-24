import React, { useEffect, useState, useRef } from "react";
import "./ordercomplate.css";
import { NavLink, useSearchParams } from "react-router-dom";
import { Container, Button } from "react-bootstrap";
import { motion } from "framer-motion";
import axios from "axios";
import { FaArrowRight } from "react-icons/fa";
import Header from "../../components/header/header";
import Footer from "../../components/footer/footer";

// ✅ Ensure API_BASE does NOT end with /api (we append /api/orders/... below)
const RAW_BASE = (process.env.REACT_APP_API_URL || "https://api.native91.com").replace(/\/+$/, "");
const API_BASE = RAW_BASE.endsWith("/api") ? RAW_BASE : `${RAW_BASE}/api`;

const pushPurchase = (order) => {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ ecommerce: null });
  window.dataLayer.push({
    event: "purchase",
    ecommerce: {
      transaction_id: String(order._id),
      value: Number(order.totalPrice || 0),
      tax: 0,
      shipping: Number(order.codCharges || 0),
      currency: "INR",
      items: (order.items || []).map((item) => ({
        item_id: String(item.productId || item._id),
        item_name: item.name || "Product",
        item_brand: item.company || "Native91",
        item_category: "Handmade Home Decor",
        item_variant:
          [item.selectedColor, item.selectedSize].filter(Boolean).join(" / ") || undefined,
        price: Number(item.variantPrice || item.price || 0),
        quantity: Number(item.quantity || 1),
      })),
    },
  });
};

const Ordercomplate = () => {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get("orderId");
  const oid = searchParams.get("oid");
  const ost = searchParams.get("ost");

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(!!orderId);
  const [error, setError] = useState(null);
  const purchaseFiredRef = useRef(false);

  useEffect(() => {
    if (!orderId) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

    const loadOrder = async () => {
      try {
        // 1. Confirm payment if redirected with ost=SUCCESS
        if (ost === "SUCCESS") {
          try {
            await axios.post(`${API_BASE}/orders/shiprocket-confirm`, {
              orderId,
              shiprocketOrderId: oid || null,
              status: "success",
            });
          } catch (confirmErr) {
            console.warn(
              "Confirm call warning:",
              confirmErr?.response?.data || confirmErr.message
            );
          }
        }

        // 2. Fetch order details (retry up to 3 times in case webhook is still processing)
        let res = null;
        let lastErr = null;

        for (let attempt = 1; attempt <= 3; attempt++) {
          try {
            res = await axios.get(`${API_BASE}/orders/single/${orderId}`);
            break;
          } catch (fetchErr) {
            lastErr = fetchErr;
            if (fetchErr?.response?.status === 404 && attempt < 3) {
              await sleep(1500); // wait 1.5s and retry
              continue;
            }
            throw fetchErr;
          }
        }

        if (!cancelled && res) {
          const data = res.data?.order || res.data;
          setOrder(data);
          setError(null);
        }
      } catch (err) {
        console.error("Order fetch failed:", err);
        if (!cancelled) {
          setError(
            err?.response?.status === 404
              ? `Order #${orderId} not found yet. Please refresh in a few seconds.`
              : "Unable to load order details."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadOrder();

    return () => {
      cancelled = true;
    };
  }, [orderId, oid, ost]);

  // GA4 purchase (once per order, confirmed payments only)
  useEffect(() => {
    if (!order || purchaseFiredRef.current) return;
    if (!order.shouldTrackPurchase) return;

    const dedupeKey = `ga4_purchase_sent_${order._id}`;
    if (sessionStorage.getItem(dedupeKey)) return;

    purchaseFiredRef.current = true;
    sessionStorage.setItem(dedupeKey, "1");

    pushPurchase(order);
    axios.post(`${API_BASE}/orders/mark-purchase-sent/${order._id}`).catch(() => {});
  }, [order]);

  return (
    <div className="lexend">
      <Header />

      <section className="thankyou-banner">
        <img src="./images/order-complete.png" alt="Thank You Banner" />
      </section>

      {/* ---------- FULL ORDER SUMMARY ---------- */}
      {orderId && (
        <section className="order-summary-section py-4">
          <Container>
            {loading && <div className="text-center py-4">Loading your order…</div>}
            {error && <div className="text-center text-danger py-4">{error}</div>}

            {order && (
              <div className="order-summary-card">
                <div className="d-flex flex-wrap justify-content-between align-items-center mb-3">
                  <h3 className="funnel-sans mb-0">Order #{order._id}</h3>
                  <span className="order-status-badge">{order.orderStatus}</span>
                </div>

                <div className="order-meta mb-3">
                  <p className="mb-1">
                    <strong>Payment:</strong> {order.paymentMethod || "N/A"} —{" "}
                    {order.paymentStatus || "Pending"}
                  </p>
                  <p className="mb-1">
                    <strong>Order Date:</strong>{" "}
                    {order.createdAt ? new Date(order.createdAt).toLocaleString() : "N/A"}
                  </p>
                  {order.shiprocketOrderId && (
                    <p className="mb-0">
                      <strong>Shiprocket Order ID:</strong> {order.shiprocketOrderId}
                    </p>
                  )}
                </div>

                {order.shippingAddress && (
                  <div className="order-address mb-3">
                    <h5 className="mb-2">Shipping Address</h5>
                    <p className="mb-0">
                      <strong>{order.shippingAddress.name}</strong>
                      <br />
                      {order.shippingAddress.address}
                      <br />
                      {order.shippingAddress.city}, {order.shippingAddress.state} -{" "}
                      {order.shippingAddress.pincode}
                      <br />
                      {order.shippingAddress.country}
                      <br />
                      {order.shippingAddress.phone}
                      <br />
                      {order.shippingAddress.email}
                    </p>
                  </div>
                )}

                <div className="order-items">
                  <h5 className="mb-2">Items</h5>
                  {(order.items || []).map((item, idx) => (
                    <div className="order-item-row" key={idx}>
                      <div className="order-item-info">
                        <span className="order-item-name">{item.name}</span>
                        {item.company && item.company !== "N/A" && (
                          <span className="order-item-vendor">by {item.company}</span>
                        )}
                        {(item.selectedColor || item.selectedSize) && (
                          <span className="order-item-variant">
                            {[item.selectedColor, item.selectedSize]
                              .filter(Boolean)
                              .join(" / ")}
                          </span>
                        )}
                      </div>
                      <div className="order-item-qty">× {item.quantity}</div>
                      <div className="order-item-price">
                        ₹
                        {(
                          Number(item.variantPrice || item.price || 0) *
                          Number(item.quantity || 1)
                        ).toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="order-totals mt-3">
                  <div>
                    <span>Subtotal</span>
                    <span>₹{Number(order.subtotal || 0).toFixed(2)}</span>
                  </div>
                  {Number(order.coupon?.discountAmount || 0) > 0 && (
                    <div>
                      <span>Discount ({order.coupon.code})</span>
                      <span>−₹{Number(order.coupon.discountAmount).toFixed(2)}</span>
                    </div>
                  )}
                  {Number(order.codCharges || 0) > 0 && (
                    <div>
                      <span>Shipping / COD Charges</span>
                      <span>₹{Number(order.codCharges).toFixed(2)}</span>
                    </div>
                  )}
                  <div className="order-total-row">
                    <span>Total</span>
                    <span>₹{Number(order.totalPrice || 0).toFixed(2)}</span>
                  </div>
                </div>

                {order.shipments && order.shipments.length > 0 && (
                  <div className="order-shipments mt-4">
                    <h5 className="mb-2">Shipments</h5>
                    {order.shipments.map((s, idx) => (
                      <div key={idx} className="shipment-row">
                        <span>
                          <strong>{s.company}</strong>
                        </span>
                        <span>Status: {s.status}</span>
                        {s.awbCode && s.awbCode !== "UNKNOWN" && (
                          <span>AWB: {s.awbCode}</span>
                        )}
                        {s.trackingUrl && (
                          <a href={s.trackingUrl} target="_blank" rel="noreferrer">
                            Track
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </Container>
        </section>
      )}

      <section className="next-step-section">
        <Container>
          <motion.div
            className="support-box mt-5"
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
          >
            <div className="support-content">
              <h4 className="Funnel-sans">Have questions?</h4>
              <p>Our support team is here to help.</p>

              <Button as={NavLink} to="/contactus" className="support-btn">
                Contact Support <FaArrowRight className="ms-2" />
              </Button>
            </div>

            <div className="leaf-design">
              <img src="./images/rose.png" alt="leaf" />
            </div>
          </motion.div>
        </Container>
      </section>

      <Footer />
    </div>
  );
};

export default Ordercomplate;
