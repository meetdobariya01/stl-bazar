import React from "react";
import "./pricing.css";
import { Container, Row, Col } from "react-bootstrap";
import { motion } from "framer-motion";
import {
  FaRocket,
  FaChartLine,
  FaGem,
  FaCheckCircle,
  FaAward,
  FaBullhorn,
  FaCalendarAlt,
  FaBookOpen,
  FaMedal,
  FaGift,
  FaStore,
  FaArrowRight,
  FaArrowDown,
  FaCheck,
} from "react-icons/fa";

const plans = [
  {
    title: "STARTER",
    price: "₹499",
    monthly: "/ month",
    commission: "12% Commission",
    text: "Offer Valid Until - First 3 Months OR First 10 Orders Completed (whichever comes first)",
    text2: "After offer period ➨ 10% Commission on sales applies",
    icon: <FaRocket />,
    featured: false,

    features: [
      // "Seller storefront & order management",/
      "Up to 25 product listings",
      "1 Homepage Feature/month",
      "2 Category Features/month",
      "1 Social Media Feature/month",
      "Seller Dashboard & Analytics",
      "Access to Seasonal Campaigns",
    ],
  },

  {
    title: "GROWTH ",
    price: "₹1,499",
    monthly: "/ month",
    commission: "9% Commission ",
    icon: <FaChartLine />,
    featured: true,

    features: [
      "Up to 100 product listings",
      "2 Homepage Feature/month",
      "4 Category Features/month",
      "2 Social Media Features/month",
      "Seller Dashboard & Analytics",
      "Order Management",
      "Access to Seasonal Campaigns",
    ],
  },

  {
    title: "PREMIUM",
    price: "₹3,999",
    monthly: "/ month",
    commission: "6% Commission",
    icon: <FaGem />,
    featured: false,

    features: [
      "Unlimited Listings",
      "4 Homepage Features/month",
      "8 Category Features/month",
      "4 Social Media Features/month",
      "Newsletter Inclusion",
      "Advanced Analytics",
      "Priority Support",
    ],
  },
];

// const leftFeatures = [
//   "Free onboarding",
//   "No monthly subscription",
//   "No commission",
//   "Full access to the platform",
// ];
const Pricing = () => {
  return (
    <div>
      <section className="pricing-section py-5 lexend">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h1 className="pricing-title funnel-sans">Seller Pricing Plans</h1>

            {/* <h3 className="pricing-subtitle">
              Launch Offer:{" "}
              <span className="">
                <b>SEP & OCT 2026</b>
              </span>
            </h3>
            <h4 className="pricing-subtitle">
              Exclusive Founding Brand Offer: 100% Free in September &
              October
            </h4> */}

            {/* <p className="pricing-subtitle">Curated • Premium • Seller First</p> */}
          </motion.div>

          <div className="row g-4">
            {plans.map((plan, index) => (
              <div className="col-lg-4" key={index}>
                <motion.div
                  initial={{ opacity: 0, y: 80 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{
                    duration: 0.6,
                    delay: index * 0.2,
                  }}
                  whileHover={{
                    y: -12,
                    scale: 1.03,
                  }}
                  className={`pricing-card ${
                    plan.featured ? "featured-card-pricing" : ""
                  }`}
                >
                  <div className="pricing-mobile-header">
                    <div className="icon-circle">{plan.icon}</div>

                    <div className="pricing-mobile-info">
                      <h3>{plan.title}</h3>

                      <h2>
                        {plan.price}
                        <span>{plan.monthly}</span>
                      </h2>
                    </div>
                  </div>

                  <p className="commission">{plan.commission}</p>

                  <ul>
                    {plan.features.map((item, i) => (
                      <li key={i}>
                        <FaCheckCircle />
                        {item}
                      </li>
                    ))}
                  </ul>
                </motion.div>
              </div>
            ))}
          </div>
          <motion.div
            className="bottom-note"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
          >
            <FaCheckCircle />
            Only selected brands are accepted - ensuring your products never get
            lost among thousands of listings.
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default Pricing;
