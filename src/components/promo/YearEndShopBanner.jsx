import React from "react";
import { useTranslation } from "react-i18next";
import AmebaBlob from "../ui/logo/AmebaBlob";
import { isYearEndPromoActive } from "./yearEndPromo";
import "./YearEndPromo.css";

const STEPS = ["amarillo", "naranja", "cream", "rojo", "amarillo", "naranja", "cream", "rojo", "amarillo"];

/** Botiga banner: end-of-year −15 % on all merch (until 31/12/2026). */
export default function YearEndShopBanner() {
  const [t] = useTranslation("translation");
  if (!isYearEndPromoActive()) return null;

  return (
    <section className="year-end-shop" aria-labelledby="year-end-shop-title">
      <div className="year-end-shop__blob-area">
        <div className="year-end-shop__blob">
          <span className="year-end-morph" aria-hidden="true">
            <AmebaBlob color="rojo" size="100%" />
          </span>
          <span className="year-end-shop__percent">{t("promoFiAny.percent")}</span>
          <span className="year-end-drift year-end-shop__decor" aria-hidden="true">
            <AmebaBlob color="amarillo" size="100%" />
          </span>
        </div>
      </div>

      <div className="year-end-shop__text">
        <p className="year-end-eyebrow">
          <span className="year-end-square year-end-square--rojo" aria-hidden="true" />
          {t("promoFiAny.eyebrow")}
        </p>
        <h2 id="year-end-shop-title" className="year-end-shop__title">
          {t("promoFiAny.shop.title-1")}
          <br />
          {t("promoFiAny.shop.title-2")}
        </h2>
        <p className="year-end-shop__body">{t("promoFiAny.shop.body")}</p>
        <p className="year-end-validity">
          <span className="year-end-square year-end-square--amarillo" aria-hidden="true" />
          {t("promoFiAny.validity")}
        </p>
      </div>

      <div className="year-end-shop__steps" aria-hidden="true">
        {STEPS.map((color, i) => (
          <span key={i} className={`year-end-step year-end-step--${color}`} />
        ))}
      </div>
    </section>
  );
}
