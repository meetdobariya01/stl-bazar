// import { useEffect } from "react";

// export default function MetaTags({
//   title,
//   description,
//   image,
//   url,
//   type = "website",
//   robots = "index, follow",
// }) {
//   const siteUrl = "https://native91.com";
//   const currentUrl =
//     url || (typeof window !== "undefined" ? window.location.href : "");
//   const fullUrl = currentUrl.startsWith("http")
//     ? currentUrl
//     : `${siteUrl}${currentUrl}`;
//   const fullImage = image
//     ? image.startsWith("http")
//       ? image
//       : `${siteUrl}${image}`
//     : `${siteUrl}/images/native.png`;

//   useEffect(() => {
//     if (title) document.title = title;

//     const setMeta = (attr, key, content) => {
//       if (!content) return;
//       let el = document.querySelector(`meta[${attr}="${key}"]`);
//       if (!el) {
//         el = document.createElement("meta");
//         el.setAttribute(attr, key);
//         document.head.appendChild(el);
//       }
//       el.setAttribute("content", content);
//     };

//     setMeta("name", "description", description);
//     setMeta("name", "robots", robots);

//     setMeta("property", "og:title", title);
//     setMeta("property", "og:description", description);
//     setMeta("property", "og:image", fullImage);
//     setMeta("property", "og:url", fullUrl);
//     setMeta("property", "og:type", type);

//     setMeta("name", "twitter:card", "summary_large_image");
//     setMeta("name", "twitter:title", title);
//     setMeta("name", "twitter:description", description);
//     setMeta("name", "twitter:image", fullImage);

//     let canonical = document.querySelector('link[rel="canonical"]');
//     if (!canonical) {
//       canonical = document.createElement("link");
//       canonical.setAttribute("rel", "canonical");
//       document.head.appendChild(canonical);
//     }
//     canonical.setAttribute("href", fullUrl);
//   }, [title, description, image, url, type, robots, fullUrl, fullImage]);

//   return null;
// }




import { Helmet } from "react-helmet-async";

export default function MetaTags({
  title,
  description,
  image,
  url,
  type = "product",
  robots = "index, follow",
  keywords = "",
  price,
  currency = "INR",
  availability,
  brand,
}) {
  const siteUrl = "https://native91.com";

<<<<<<< HEAD
  const fullUrl = url
    ? url.startsWith("http")
      ? url
      : `${siteUrl}${url.startsWith("/") ? "" : "/"}${url}`
    : siteUrl;

  const fullImage = image
    ? image.startsWith("http")
      ? image
      : `${siteUrl}${image.startsWith("/") ? "" : "/"}${image}`
=======
  const currentUrl =
    url || (typeof window !== "undefined" ? window.location.href : siteUrl);

  // Always use non-www as the preferred canonical domain
  const parsedUrl = new URL(currentUrl, siteUrl);
  const fullUrl = `${siteUrl}${parsedUrl.pathname}`;

  // Support both string and array product images
  const imageValue = Array.isArray(image) ? image[0] : image;

  const fullImage = imageValue
    ? new URL(imageValue, siteUrl).href
>>>>>>> 175879a80b91da185ef9ce6e4561ecfdad7a2498
    : `${siteUrl}/images/native.png`;

  const cleanDescription = String(description || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

<<<<<<< HEAD
  return (
    <Helmet>
      {/* Primary SEO */}
      <title>{title || "Native91 | Shop Online"}</title>
      <meta name="description" content={cleanDescription} />
      <meta name="robots" content={robots} />
      <meta name="googlebot" content={robots} />
      {keywords && <meta name="keywords" content={keywords} />}
=======
    const setMeta = (attr, key, content) => {
      if (content == null) return;

      let el = document.querySelector(`meta[${attr}="${key}"]`);

      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }

      el.setAttribute("content", String(content));
    };
>>>>>>> 175879a80b91da185ef9ce6e4561ecfdad7a2498

      <meta name="author" content="Native91" />
      <meta name="publisher" content="Native91" />

      {/* Canonical URL */}
      <link rel="canonical" href={fullUrl} />

      {/* Open Graph / Facebook */}
      <meta property="og:site_name" content="Native91" />
      <meta property="og:type" content={type} />
      <meta property="og:title" content={title || "Native91"} />
      <meta property="og:description" content={cleanDescription} />
      <meta property="og:url" content={fullUrl} />
      <meta property="og:image" content={fullImage} />
      <meta property="og:image:alt" content={title || "Native91"} />
      <meta property="og:locale" content="en_IN" />

<<<<<<< HEAD
      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title || "Native91"} />
      <meta name="twitter:description" content={cleanDescription} />
      <meta name="twitter:image" content={fullImage} />

      {/* Product information */}
      {price != null && (
        <>
          <meta property="product:price:amount" content={String(price)} />
          <meta property="product:price:currency" content={currency} />
        </>
      )}

      {availability && (
        <meta property="product:availability" content={availability} />
      )}

      {brand && (
        <meta property="product:brand" content={brand} />
      )}
    </Helmet>
  );
}
=======
    let canonical = document.querySelector(
      'link[rel="canonical"]'
    );

    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }

    canonical.href = fullUrl;

  }, [title, description, robots, type, fullUrl, fullImage]);

  return null;
}

>>>>>>> 175879a80b91da185ef9ce6e4561ecfdad7a2498
