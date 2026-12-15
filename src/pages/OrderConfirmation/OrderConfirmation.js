// import React from "react";
// import "./ordercomplate.css";
// import { NavLink } from "react-router-dom";
// import { Container, Row, Col, Button } from "react-bootstrap";
// import { motion } from "framer-motion";
// import {
//   FaBoxOpen,
//   FaShieldAlt,
//   FaLeaf,
//   FaUsers,
//   FaEnvelope,
//   FaPhoneAlt,
//   FaStore,
//   FaArrowRight,
// } from "react-icons/fa";
// import Header from "../../components/header/header";
// import Footer from "../../components/footer/footer";

// const features = [
//   {
//     icon: <FaBoxOpen />,
//     title: "Quality Marketplace",
//     desc: "We welcome only authentic, high-quality products.",
//   },
//   {
//     icon: <FaShieldAlt />,
//     title: "Secure & Trusted",
//     desc: "Safe payments, clear policies and dedicated support.",
//   },
//   {
//     icon: <FaLeaf />,
//     title: "Grow Together",
//     desc: "We support sellers in growing their brand.",
//   },
//   {
//     icon: <FaUsers />,
//     title: "Community First",
//     desc: "Be a part of a community that values craftsmanship.",
//   },
// ];

// const steps = [
//   {
//     icon: <FaEnvelope />,
//     title: "1. Review",
//     desc: "We'll review your application and details carefully.",
//   },
//   {
//     icon: <FaPhoneAlt />,
//     title: "2. Get in Touch",
//     desc: "Our team will contact you within 2 business days.",
//   },
//   {
//     icon: <FaStore />,
//     title: "3. Onboard & Start Selling",
//     desc: "Once approved, we'll help you set up your store.",
//   },
// ];
// const Ordercomplate = () => {
//   return (
//     <div className="lexend">
//       <Header />

//       <section className="thankyou-banner">
//         <img src="./images/thankyou-banner.png" alt="Thank You Banner" />
//       </section>

//       <section className="features-section">
//         <Container>
//           <div className="features-wrapper">
//             <Row className="g-0">
//               {features.map((item, index) => (
//                 <Col lg={3} md={6} sm={6} xs={12} key={index}>
//                   <motion.div
//                     className="feature-card-order-complete"
//                     initial={{ opacity: 0, y: 40 }}
//                     whileInView={{ opacity: 1, y: 0 }}
//                     transition={{
//                       duration: 0.5,
//                       delay: index * 0.1,
//                     }}
//                     viewport={{ once: true }}
//                     whileHover={{ y: -8 }}
//                   >
//                     <div className="feature-icon">{item.icon}</div>

//                     <h4 className="funnel-sans">{item.title}</h4>

//                     <p className="lexend">{item.desc}</p>
//                   </motion.div>
//                 </Col>
//               ))}
//             </Row>
//           </div>
//         </Container>
//       </section>

//       <section className="next-step-section">
//         <Container>
//           {/* Heading */}
//           <motion.div
//             className="text-center mb-5"
//             initial={{ opacity: 0, y: 40 }}
//             whileInView={{ opacity: 1, y: 0 }}
//             transition={{ duration: 0.6 }}
//             viewport={{ once: true }}
//           >
//             <h2 className="section-heading funnel-sans">What Happens Next?</h2>
//           </motion.div>

//           {/* Steps */}
//           <Row className="g-4 justify-content-center">
//             {steps.map((step, index) => (
//               <Col lg={4} md={6} key={index}>
//                 <motion.div
//                   className="step-card"
//                   initial={{ opacity: 0, y: 50 }}
//                   whileInView={{ opacity: 1, y: 0 }}
//                   transition={{ duration: 0.5, delay: index * 0.2 }}
//                   whileHover={{ y: -8 }}
//                   viewport={{ once: true }}
//                 >
//                   <div className="icon-box">{step.icon}</div>

//                   <div className="step-content">
//                     <h5>{step.title}</h5>
//                     <p>{step.desc}</p>
//                   </div>
//                 </motion.div>
//               </Col>
//             ))}
//           </Row>

//           {/* Support Box */}
//           <motion.div
//             className="support-box mt-5"
//             initial={{ opacity: 0, scale: 0.9 }}
//             whileInView={{ opacity: 1, scale: 1 }}
//             transition={{ duration: 0.6 }}
//             viewport={{ once: true }}
//           >
//             <div className="support-content">
//               <h4 className="Funnel-sans">Have questions?</h4>
//               <p>Our support team is here to help.</p>

//               <Button as={NavLink} to="/contactus" className="support-btn">
//                 Contact Support <FaArrowRight className="ms-2" />
//               </Button>
//             </div>

//             <div className="leaf-design">
//               <img src="./images/rose.png" alt="leaf" />
//             </div>
//           </motion.div>
//         </Container>
//       </section>
//       <Footer />
//     </div>
//   );
// };

// export default Ordercomplate;



import React, { useEffect, useState, useRef } from "react";
import "./ordercomplate.css";
import { NavLink, useSearchParams } from "react-router-dom";
import { Container, Row, Col, Button } from "react-bootstrap";
import { motion } from "framer-motion";
import axios from "axios";
import {
  FaBoxOpen,
  FaShieldAlt,
  FaLeaf,
  FaUsers,
  FaEnvelope,
  FaPhoneAlt,
  FaStore,
  FaArrowRight,
} from "react-icons/fa";
import Header from "../../components/header/header";
import Footer from "../../components/footer/footer";

const API_BASE =
  process.env.REACT_APP_API_URL || "https://api.native91.com";

const features = [
  {
    icon: <FaBoxOpen />,
    title: "Quality Marketplace",
    desc: "We welcome only authentic, high-quality products.",
  },
  {
    icon: <FaShieldAlt />,
    title: "Secure & Trusted",
    desc: "Safe payments, clear policies and dedicated support.",
  },
  {
    icon: <FaLeaf />,
    title: "Grow Together",
    desc: "We support sellers in growing their brand.",
  },
  {
    icon: <FaUsers />,
    title: "Community First",
    desc: "Be a part of a community that values craftsmanship.",
  },
];

const steps = [
  {
    icon: <FaEnvelope />,
    title: "1. Review",
    desc: "We'll review your application and details carefully.",
  },
  {
    icon: <FaPhoneAlt />,
    title: "2. Get in Touch",
    desc: "Our team will contact you within 2 business days.",
  },
  {
    icon: <FaStore />,
    title: "3. Onboard & Start Selling",
    desc: "Once approved, we'll help you set up your store.",
  },
];

// ---------- GA4 helpers ----------
const pushDataLayer = (payload) => {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ ecommerce: null }); // clear previous ecommerce object
  window.dataLayer.push(payload);
};

const buildPurchaseItems = (order) => {
  return (order.items || []).map((item) => ({
    item_id: String(item.productId || item.sku || item._id),
    item_name: item.name || "Product",
    item_brand: item.company || "Native91",
    item_category: item.category || "Home Decor",
    item_variant:
      [item.selectedColor, item.selectedSize].filter(Boolean).join(" / ") ||
      undefined,
    price: Number(item.variantPrice || item.price || 0),
    quantity: Number(item.quantity || 1),
  }));
};

const Ordercomplate = () => {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get("orderId");

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(!!orderId);
  const [error, setError] = useState(null);
  const purchaseFiredRef = useRef(false);

  // ---------- Fetch order ----------
  useEffect(() => {
    if (!orderId) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    axios
      .get(`${API_BASE}/api/orders/single/${orderId}`)
      .then((res) => {
        if (!cancelled) setOrder(res.data);
      })
      .catch((err) => {
        console.error("Order fetch failed:", err);
        if (!cancelled) setError("Unable to load order details.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [orderId]);

  // ---------- GA4 purchase (once per order, confirmed payments only) ----------
  useEffect(() => {
    if (!order || purchaseFiredRef.current) return;
    if (!order.shouldTrackPurchase) return;

    // Client-side dedupe (extra safety against refresh / double mount)
    const dedupeKey = `ga4_purchase_sent_${order._id}`;
    if (sessionStorage.getItem(dedupeKey)) return;

    purchaseFiredRef.current = true;
    sessionStorage.setItem(dedupeKey, "1");

    const itemsTotal = (order.items || []).reduce(
      (sum, i) => sum + Number(i.variantPrice || i.price || 0) * Number(i.quantity || 1),
      0
    );

    pushDataLayer({
      event: "purchase",
      ecommerce: {
        transaction_id: String(order._id),
        value: Number(order.totalPrice || itemsTotal || 0),
        tax: 0,
        shipping: Number(order.codCharges || 0),
        currency: "INR",
        items: buildPurchaseItems(order),
      },
    });

    // Tell backend it's been sent so future loads/refreshes never re-fire
    axios
      .post(`${API_BASE}/api/orders/mark-purchase-sent/${order._id}`)
      .catch((err) => console.error("mark-purchase-sent failed:", err));
  }, [order]);

  return (
    <div className="lexend">
      <Header />

      <section className="thankyou-banner">
        <img src="./images/thankyou-banner.png" alt="Thank You Banner" />
      </section>

      {/* ---------- Order summary (only when orderId is present) ---------- */}
      {orderId && (
        <section className="order-summary-section py-4">
          <Container>
            {loading && (
              <div className="text-center py-4">Loading your order…</div>
            )}

            {error && (
              <div className="text-center text-danger py-4">{error}</div>
            )}

            {order && (
              <div className="order-summary-card">
                <div className="d-flex flex-wrap justify-content-between align-items-center mb-3">
                  <h3 className="funnel-sans mb-0">
                    Order #{order._id}
                  </h3>
                  <span className="order-status-badge">
                    {order.orderStatus}
                  </span>
                </div>

                <p className="mb-2">
                  <strong>Payment:</strong> {order.paymentMethod} —{" "}
                  {order.paymentStatus}
                </p>

                {order.shippingAddress?.name && (
                  <p className="mb-3">
                    <strong>Shipping to:</strong>{" "}
                    {order.shippingAddress.name},{" "}
                    {order.shippingAddress.address},{" "}
                    {order.shippingAddress.city}{" "}
                    {order.shippingAddress.pincode}
                  </p>
                )}

                <div className="order-items">
                  {(order.items || []).map((item, idx) => (
                    <div className="order-item-row" key={idx}>
                      <div className="order-item-info">
                        <span className="order-item-name">{item.name}</span>
                        {(item.selectedColor || item.selectedSize) && (
                          <span className="order-item-variant">
                            {[item.selectedColor, item.selectedSize]
                              .filter(Boolean)
                              .join(" / ")}
                          </span>
                        )}
                      </div>
                      <div className="order-item-qty">
                        × {item.quantity}
                      </div>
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
                      <span>
                        −₹{Number(order.coupon.discountAmount).toFixed(2)}
                      </span>
                    </div>
                  )}
                  {Number(order.codCharges || 0) > 0 && (
                    <div>
                      <span>Shipping / COD</span>
                      <span>₹{Number(order.codCharges).toFixed(2)}</span>
                    </div>
                  )}
                  <div className="order-total-row">
                    <span>Total</span>
                    <span>₹{Number(order.totalPrice || 0).toFixed(2)}</span>
                  </div>
                </div>
              </div>
            )}
          </Container>
        </section>
      )}

      <section className="features-section">
        <Container>
          <div className="features-wrapper">
            <Row className="g-0">
              {features.map((item, index) => (
                <Col lg={3} md={6} sm={6} xs={12} key={index}>
                  <motion.div
                    className="feature-card-order-complete"
                    initial={{ opacity: 0, y: 40 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.5,
                      delay: index * 0.1,
                    }}
                    viewport={{ once: true }}
                    whileHover={{ y: -8 }}
                  >
                    <div className="feature-icon">{item.icon}</div>
                    <h4 className="funnel-sans">{item.title}</h4>
                    <p className="lexend">{item.desc}</p>
                  </motion.div>
                </Col>
              ))}
            </Row>
          </div>
        </Container>
      </section>

      <section className="next-step-section">
        <Container>
          <motion.div
            className="text-center mb-5"
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
          >
            <h2 className="section-heading funnel-sans">What Happens Next?</h2>
          </motion.div>

          <Row className="g-4 justify-content-center">
            {steps.map((step, index) => (
              <Col lg={4} md={6} key={index}>
                <motion.div
                  className="step-card"
                  initial={{ opacity: 0, y: 50 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.2 }}
                  whileHover={{ y: -8 }}
                  viewport={{ once: true }}
                >
                  <div className="icon-box">{step.icon}</div>
                  <div className="step-content">
                    <h5>{step.title}</h5>
                    <p>{step.desc}</p>
                  </div>
                </motion.div>
              </Col>
            ))}
          </Row>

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