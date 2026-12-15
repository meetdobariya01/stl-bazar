
const SITE = "https://native91.com";

const abs = (u) => new URL(u, SITE).href;

const plain = (h) =>
  (h || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const crumbs = (items) => ({
  "@type": "BreadcrumbList",
  itemListElement: items.map((c, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: c.name,
    item: abs(c.path),
  })),
});

// HOME PAGE
export const organizationSchema = () => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": SITE + "/#org",
      name: "Native91",
      url: SITE,
      logo: abs("/images/native.png"),
      email: "support@native91.com",
      telephone: "+91-99983-23998",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Ahmedabad",
        addressCountry: "IN",
      },
      sameAs: [
        "https://www.instagram.com/native91.official",
      ],
    },
    {
      "@type": "WebSite",
      "@id": SITE + "/#website",
      url: SITE,
      name: "Native91",
      publisher: { "@id": SITE + "/#org" },
    },
  ],
});

// PRODUCT PAGE
export const productSchema = (p) => {
  const url = `${SITE}/product/${p.slug}`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        name: p.name,
        url,
        description: plain(p.description),
        image: (p.images || []).map(abs),
        sku: String(p.id),
        brand: {
          "@type": "Brand",
          name: p.company,
        },
        category: p.category,
        offers: {
          "@type": "Offer",
          url,
          priceCurrency: "INR",
          price: Number(p.price).toFixed(2),
          itemCondition: "https://schema.org/NewCondition",
          availability:
            p.stock > 0
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
        },
      },
      crumbs([
        { name: "Home", path: "/" },
        { name: p.category, path: `/category/${p.categorySlug}` },
        { name: p.name, path: `/product/${p.slug}` },
      ]),
    ],
  };
};

// CATEGORY AND BRAND PAGE
export const listingSchema = ({ name, path, products }) => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "CollectionPage",
      name,
      url: abs(path),
    },
    {
      "@type": "ItemList",
      numberOfItems: products.length,
      itemListElement: products.map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: `${SITE}/product/${p.slug}`,
        name: p.name,
      })),
    },
    crumbs([
      { name: "Home", path: "/" },
      { name, path },
    ]),
  ],
});

// FAQ PAGE
export const faqSchema = (faqs) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({
    "@type": "Question",
    name: f.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: plain(f.answer),
    },
  })),
});
