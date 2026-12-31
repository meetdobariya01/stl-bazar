
import React, { useMemo, useState, useEffect } from "react";
import "./que.css";
import { NavLink, useLocation } from "react-router-dom";
import Header from "../../components/header/header";
import Footer from "../../components/footer/footer";
import JsonLd from "../../components/JsonLd";
import { faqSchema } from "../../utils/schema";
import MetaTags from "../../components/MetaTags";

// Replace with the exact WhatsApp number used in your existing Footer.
const WHATSAPP_LINK = "https://wa.me/919998323998";

const faqData = [
  {
    category: "about",
    section: "About Native91",
    questions: [
      {
        question: "What is Native91?",
        answer:
          "A curated, premium, invite-only online marketplace for exceptional homegrown Indian brands, built around discovery, quality and meaningful brand visibility.",
      },
      {
        question: "How is Native91 different from mass marketplaces?",
        answer:
          "Mass marketplaces focus on scale and thousands of sellers. We focus on curation, discovery and quality, and intentionally limit representation within categories so strong brands stand out.",
      },
      {
        question: "Who can join?",
        answer:
          "Artisans, startups, small businesses, entrepreneurs, manufacturers, D2C brands and established Indian businesses offering quality products across our 10 categories: Organic Food & Healthy Snacks; Beauty & Wellness; Gifts & Hampers; Handmade Home Decor; Sustainable Lifestyle; Jewellery & Accessories; Pet Care; Kids Fashion & Toys; Desk Essentials & Stationery; Ethnic Fashion.",
      },
      {
        question:
          "Can I join if I already sell on my website or other marketplaces?",
        answer:
          "Yes. Native91 works alongside your existing channels as an additional discovery and sales channel.",
      },
    ],
  },
  {
    category: "commercials",
    section: "Commercials",
    questions: [
      {
        question: "What does it cost to sell on Native91?",
        answer:
          "Basic plan: ₹499 per month. Your first 3 successful orders are commission-free. From the 4th successful order, 12% commission applies.",
      },
      {
        question: "Is there a free plan?",
        answer:
          "No. Sellers select a paid subscription plan to activate their account. The first 3 commission-free orders are an introductory benefit after plan activation, not a free trial.",
      },
      {
        question: "Is ₹499 one-time?",
        answer:
          "No, it is a monthly subscription for access to the seller platform, separate from commission on sales.",
      },
      {
        question: "Are there hidden charges?",
        answer:
          "No hidden surprises. Our subscription and commission structure is communicated transparently; any other applicable charges follow the relevant service terms.",
      },
    ],
  },
  {
    category: "getting-started",
    section: "Getting Started",
    questions: [
      {
        question: "How do I register?",
        answer:
          "Visit www.native91.com/sell, fill in your brand details and submit. Our team reviews your application.",
      },
      {
        question: "What happens after registration?",
        answer:
          "Complete onboarding with business details, documents and bank information, choose your plan, upload products, and go live after review.",
      },
      {
        question: "How long does seller approval take?",
        answer:
          "Once you complete onboarding and submit the required information, our team reviews your application. Approval time depends on verification and the completeness of your details.",
      },
      {
        question: "What documents do I need?",
        answer:
          "PAN, identity verification, bank details and applicable licences. GST where applicable; FSSAI for food brands.",
      },
      {
        question: "I don't have a website. Can I still join?",
        answer:
          "Yes. You do not need a separate website to register and sell through Native91.",
      },
      {
        question: "Can home-based, small or women-led businesses join?",
        answer:
          "Absolutely. We welcome emerging, home-based and women-led businesses, independent entrepreneurs and small brands offering quality products.",
      },
    ],
  },
  {
    category: "selling",
    section: "Selling on Native91",
    questions: [
      {
        question: "Who uploads products?",
        answer:
          "You manage listings through your seller dashboard — images, description, price, category and stock. Our team may review listings for quality.",
      },
      {
        question: "Will I get a brand page?",
        answer:
          "Yes, a dedicated brand presence where customers discover your business and products.",
      },
      {
        question: "Can I update prices and products later?",
        answer:
          "Yes, anytime through your seller dashboard.",
      },
    ],
  },
  {
    category: "orders",
    section: "Orders, Shipping & Payments",
    questions: [
      {
        question: "How will I receive orders?",
        answer:
          "Order details appear in your seller dashboard when a customer orders.",
      },
      {
        question: "Who handles shipping?",
        answer:
          "You pack and prepare the product; shipping is facilitated through Native91's integrated logistics partners, with pickup from you and delivery to the buyer.",
      },
      {
        question: "When will I receive payment?",
        answer:
          "Payouts are processed fortnightly after settlement, less applicable commission and adjustments.",
      },
      {
        question: "What about returns?",
        answer:
          "Returns are generally not accepted. Exchanges may be permitted for damaged, defective or incorrect products, subject to policy.",
      },
    ],
  },
  {
    category: "visibility",
    section: "Visibility & Growth",
    questions: [
      {
        question: "How will customers discover my brand?",
        answer:
          "Through categories, search, curated collections, featured sections, campaigns and social media initiatives.",
      },
      {
        question: "Will Native91 guarantee sales?",
        answer:
          "No marketplace can guarantee sales. We provide curated discovery and visibility; sales depend on product quality, pricing and customer demand.",
      },
      {
        question: "Can I share my Native91 store link?",
        answer:
          "Yes, through social media, WhatsApp and your own marketing channels.",
      },
    ],
  },
  {
    category: "edge-cases",
    section: "Edge Cases",
    questions: [
      {
        question: "Can individual artisans register?",
        answer:
          "Yes, subject to seller eligibility and the applicable subscription plan.",
      },
      {
        question: "Can an NGO register?",
        answer:
          "NGOs can explore registration if they meet seller eligibility requirements. NGO status does not automatically exempt a seller from subscription charges.",
      },
      {
        question: "Can I register multiple brands?",
        answer:
          "Yes, considered separately, subject to registration, verification and subscription requirements.",
      },
      {
        question: "Can multiple artisans share the subscription cost?",
        answer:
          "Yes. If you represent multiple artisans, you can divide the ₹499 monthly cost among them.",
      },
      {
        question: "Can I register without GST?",
        answer:
          "Yes, if legally eligible to operate without GST registration. Other applicable details and documents are still required.",
      },
      {
        question: "Can I sell handmade, customised or made-to-order products?",
        answer:
          "Yes, where supported, with preparation and delivery timelines clearly communicated.",
      },
      {
        question: "Can I sell products manufactured by someone else?",
        answer:
          "Yes, provided you have the necessary rights, permissions and documentation.",
      },
      {
        question: "Can I sell only a few products?",
        answer:
          "Yes, you can start with your available products, subject to plan listing requirements.",
      },
      {
        question: "What if I am not technically comfortable?",
        answer:
          "Our team can guide you through registration, onboarding and the basic seller dashboard process.",
      },
      {
        question: "What if my registration is rejected?",
        answer:
          "Our team may communicate the reason and any possible next steps.",
      },
    ],
  },
];

const FoundingBrandFAQ = () => {
  const [openIndex, setOpenIndex] = useState(null);
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "instant",
    });
  }, [pathname]);

  const allQuestions = useMemo(
    () =>
      faqData.flatMap((section) =>
        section.questions.map((item) => ({
          question: item.question,
          answer: item.answer,
        }))
      ),
    []
  );

  const handleAccordion = (sectionCategory, index) => {
    const key = `${sectionCategory}-${index}`;

    setOpenIndex((current) => (current === key ? null : key));
  };

  return (
    <div className="lexend">
      <JsonLd id="ld-faq" data={faqSchema(allQuestions)} />

      <MetaTags
        title="Seller FAQ | Native91"
        description="Find everything you need to know about selling on Native91, including seller registration, subscription plans, commissions, onboarding, shipping and payments."
        image="https://native91.com/images/native.png"
        url="https://native91.com/faqseller"
      />

      <Header />

      <div className="native91-faq-page">

        {/* Hero */}
        <header className="native91-hero">
          <div className="native91-wrap">

            <div className="native91-tag">
              Seller Help Centre
            </div>

            <h1>
              Everything you need to know about Native91.
            </h1>

            <p>
              A curated, premium, invite-only marketplace for
              exceptional homegrown Indian brands.
            </p>

            <div className="mt-4">
              <NavLink to="/sell" className="native91-btn">
                Start Your Onboarding →
              </NavLink>
            </div>

          </div>
        </header>

        {/* Trust Strip */}
        <div className="container">
          <div className="row justify-content-center g-3 py-4">

            {[
              "Curated brands only",
              "Clear commercials",
              "Fortnightly payouts",
              "Shipping support",
            ].map((item) => (
              <div className="col-6 col-md-3" key={item}>
                <div className="h-100 text-center bg-white border rounded-3 p-3 small fw-semibold">
                  <span className="text-success me-2">✓</span>
                  {item}
                </div>
              </div>
            ))}

          </div>
        </div>

        {/* FAQ Content */}
        <main className="container pb-5">

          <div className="bg-white rounded-4 shadow-sm p-3 p-md-4">

            {faqData.map((section) => (

              <section
                className="native91-section"
                data-section={section.category}
                key={section.category}
              >

                <h2>{section.section}</h2>

                <div className="accordion accordion-flush">

                  {section.questions.map((item, index) => {

                    const accordionKey =
                      `${section.category}-${index}`;

                    const isOpen = openIndex === accordionKey;

                    return (
                      <div
                        className={`accordion-item native91-detail ${
                          isOpen ? "open" : ""
                        }`}
                        key={item.question}
                      >

                        <h3 className="accordion-header">

                          <button
                            type="button"
                            className={`accordion-button ${
                              isOpen ? "" : "collapsed"
                            }`}
                            aria-expanded={isOpen}
                            onClick={() =>
                              handleAccordion(section.category, index)
                            }
                          >

                            <span className="fw-semibold">
                              {item.question}
                            </span>

                          </button>

                        </h3>

                        {isOpen && (
                          <div className="accordion-collapse show">
                            <div className="accordion-body native91-answer">
                              {item.answer}
                            </div>
                          </div>
                        )}

                      </div>
                    );

                  })}

                </div>

              </section>

            ))}

            {/* Closing CTA */}
            <section className="native91-cta mt-4">

              <h2>
                Ready to be part of Native91?
              </h2>

              <p>
                Register your brand and start your onboarding today.
              </p>

              <NavLink to="/sell" className="native91-btn">
                Register Your Brand →
              </NavLink>

              <div className="mt-4 position-relative">
                <p className="mb-2">
                  Still have a question? Message us on WhatsApp —
                  our team will help.
                </p>

                <a
                  href={WHATSAPP_LINK}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="native91-btn"
                >
                  <i className="bi bi-whatsapp me-2"></i>
                  Chat on WhatsApp
                </a>
              </div>

            </section>

            <div className="native91-footer">
              Native91 · Reserved for the Remarkable
            </div>

          </div>

        </main>

      </div>

      <Footer />

    </div>
  );
};

export default FoundingBrandFAQ;
