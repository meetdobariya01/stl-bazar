import React from "react";
import Header from "../../components/header/header";
import Footer from "../../components/footer/footer";
import "./home.css";
import Category from "../../components/category/category";
import Details from "../../components/details/details";
import Explore from "../../components/explore/explore";
import Features from "../../components/features/features";
import Collections from "../collections/collections";
import Arrival from "../../components/new-arrival/arrival";
import Bestseller from "../../components/bestseller/bestseller";
import StatsSection from "../../components/details/details";
import NativeHero from "../../components/banner/banner";
import CuratedCollections from "../../components/curatedCollections/CuratedCollections";
import JewelleryCarousel from "../../components/banner/banner";
import JsonLd from "../../components/JsonLd";
import { organizationSchema } from "../../utils/schema";
import MetaTags from "../../components/MetaTags";
import HOME_SEO from "./homeSeo";

// ============================================================
// SEO LOOKUP (safe fallback if HOME_SEO["/"] is missing)
// ============================================================

const getHomeSeo = () => {
  const seo = HOME_SEO["/"] || {};

  return {
    title: seo.title || "Native91 - Curated Premium Indian Brands",
    description:
      seo.description ||
      "Discover exceptional homegrown Indian brands on Native91. A curated, premium, invite-only marketplace.",
  };
};

const Home = () => {
  const { title, description } = getHomeSeo();

  return (
    <div>
      <JsonLd id="organization" data={organizationSchema()} />

      {/* header */}
      <MetaTags
        title={title}
        description={description}
        image="https://native91.com/images/native.png"
        url="https://native91.com/"
      />

      <Header />
      {/* <Native91HeroBanner /> */}
      <JewelleryCarousel />
      {/* <OfferMarquee /> */}

      {/* carousel */}
      {/* <Carouselhero /> */}
      {/* <NativeHero /> */}

      {/* explore */}
      <Explore />

      {/* category */}
      <Category />

      {/* curated collections */}
      <CuratedCollections />

      {/* collection */}
      {/* <Collections /> */}

      {/* New Arrivals */}
      <Arrival />

      {/* best seller */}
      <Bestseller />

      {/* boxes */}
      {/* <Boxes /> */}

      {/* features */}
      <Features />

      {/* Details */}
      {/* <StatsSection /> */}

      {/* Email subscription */}
      {/* <CTASection /> */}

      {/* footer */}
      <Footer />
    </div>
  );
};

export default Home;
