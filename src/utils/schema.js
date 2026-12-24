
const SITE = "https://native91.com";

const abs = (url) => {
  if (!url) return "";
  try {
    return new URL(url, SITE).href;
  } catch {
    return "";
  }
};

const plain = (html) =>
  String(html || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const crumbs = (items) => ({
  "@type": "BreadcrumbList",
  itemListElement: items.map((item, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: item.name,
    item: abs(item.path),
  })),
});

// HOME PAGE
export const organizationSchema = () => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE}/#org`,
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
      "@id": `${SITE}/#website`,
      url: SITE,
      name: "Native91",
      publisher: {
        "@id": `${SITE}/#org`,
      },
    },
  ],
});

// PRODUCT PAGE

export const productSchema = (p = {}) => {
  const slug = p.slug || "";
  const url = `${SITE}/product/${slug}`;

  // Actual Native91 database field
  const ratings = Array.isArray(p.ratings) ? p.ratings : [];

  const validRatings = ratings.filter((r) => {
    const rating = Number(r.rating);
    return Number.isFinite(rating) && rating >= 1 && rating <= 5;
  });

  const ratingCount = validRatings.length;

  // Use the actual averageRating field, or calculate from valid ratings.
  const calculatedAverage =
    ratingCount > 0
      ? validRatings.reduce(
          (total, r) => total + Number(r.rating),
          0
        ) / ratingCount
      : 0;

  const averageRating =
    Number(p.averageRating) > 0
      ? Number(p.averageRating)
      : calculatedAverage;

  const aggregateRating =
    ratingCount > 0 && averageRating > 0 && averageRating <= 5
      ? {
          "@type": "AggregateRating",
          ratingValue: Number(averageRating.toFixed(1)),
          reviewCount: ratingCount,
          bestRating: 5,
          worstRating: 1,
        }
      : undefined;

  // Actual Native91 review fields
  const reviews = validRatings
    .filter((r) => r.review && String(r.review).trim())
    .map((r) => ({
      "@type": "Review",
      author: {
        "@type": "Person",
        name:
          r.userName && r.userName !== "Anonymous"
            ? r.userName
            : "Anonymous",
      },
      datePublished: r.createdAt
        ? new Date(r.createdAt).toISOString().split("T")[0]
        : undefined,
      reviewBody: plain(r.review),
      reviewRating: {
        "@type": "Rating",
        ratingValue: Number(r.rating),
        bestRating: 5,
        worstRating: 1,
      },
    }));

  const images = Array.isArray(p.images)
    ? p.images.map(abs).filter(Boolean)
    : Array.isArray(p.image)
      ? p.image.map(abs).filter(Boolean)
      : [];

  const product = {
    "@type": "Product",
    name: p.name || "",
    url,
    description: plain(p.description),
    image: images,
    sku: String(p.sku || p.id || p._id || ""),
    brand: p.company
      ? {
          "@type": "Brand",
          name: p.company,
        }
      : undefined,
    category: p.category || undefined,

    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "INR",
      price: Number(p.price || 0).toFixed(2),
      itemCondition: "https://schema.org/NewCondition",
      availability:
        Number(p.stock) > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },

    ...(aggregateRating ? { aggregateRating } : {}),
    ...(reviews.length > 0 ? { review: reviews } : {}),
  };

  return {
    "@context": "https://schema.org",
    "@graph": [
      product,
      crumbs([
        { name: "Home", path: "/" },
        {
          name: p.category || "Products",
          path: p.categorySlug
            ? `/category/${p.categorySlug}`
            : "/",
        },
        { name: p.name || "Product", path: `/product/${slug}` },
      ]),
    ],
  };
};

// CATEGORY AND BRAND LISTING PAGE
export const listingSchema = ({
  name = "",
  path = "/",
  products = [],
}) => ({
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
      itemListElement: products.map((product, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: `${SITE}/product/${product.slug || ""}`,
        name: product.name || "",
      })),
    },
    crumbs([
      { name: "Home", path: "/" },
      { name, path },
    ]),
  ],
});

// FAQ PAGE
export const faqSchema = (faqs = []) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((faq) => ({
    "@type": "Question",
    name: plain(faq.question),
    acceptedAnswer: {
      "@type": "Answer",
      text: plain(faq.answer),
    },
  })),
});
