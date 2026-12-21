
import { useEffect } from "react";

export default function MetaTags({
  title,
  description,
  image,
  url,
  type = "website",
  robots = "index, follow",
}) {
  const siteUrl = "https://native91.com";

  const currentUrl =
    url || (typeof window !== "undefined" ? window.location.href : siteUrl);

  // Always use non-www as the preferred canonical domain
  const parsedUrl = new URL(currentUrl, siteUrl);
  const fullUrl = `${siteUrl}${parsedUrl.pathname}`;

  // Support both string and array product images
  const imageValue = Array.isArray(image) ? image[0] : image;

  const fullImage = imageValue
    ? new URL(imageValue, siteUrl).href
    : `${siteUrl}/images/native.png`;

  useEffect(() => {
    if (title) document.title = title;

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

    setMeta("name", "description", description);
    setMeta("name", "robots", robots);

    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);
    setMeta("property", "og:image", fullImage);
    setMeta("property", "og:url", fullUrl);
    setMeta("property", "og:type", type);

    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", description);
    setMeta("name", "twitter:image", fullImage);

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

