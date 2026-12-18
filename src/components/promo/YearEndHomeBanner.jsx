import React from "react";
import { Trans, useTranslation } from "react-i18next";
import AmebaBlob from "../ui/logo/AmebaBlob";
import HeroButton from "../ui/HeroButton";
import { isYearEndPromoActive } from "./yearEndPromo";
import "./YearEndPromo.css";

// Floating decorative blobs. "d*" only show on desktop, "m*" only on
// mobile; positions, sizes and timings live in YearEndPromo.css.
const DECOR = [
  { id: "d1", color: "amarillo" },
  { id: "d2", color: "amarillo" },
  { id: "d3", color: "cream" },
  { id: "d4", color: "naranja" },
  { id: "m1", color: "amarillo" },
  { id: "m2", color: "cream" },
  { id: "m3", color: "naranja" },
];

/** Home banner: end-of-year −15 % on all merch (until 31/12/2026). */
export default function YearEndHomeBanner() {
  const [t] = useTranslation("translation");
  if (!isYearEndPromoActive()) return null;

  return (
    <section className="year-end-home" aria-labelledby="year-end-home-title">
      <div className="year-end-home__inner">
        <span className="year-end-home__outline" aria-hidden="true">
          {t("promoFiAny.outline")}
        </span>

        {DECOR.map((d) => (
          <span
            key={d.id}
            className={`year-end-drift year-end-home__decor year-end-home__decor--${d.id}`}
            aria-hidden="true"
          >
            <AmebaBlob color={d.color} size="100%" />
          </span>
        ))}

        <div className="year-end-home__text">
          <p className="year-end-eyebrow">
            <span className="year-end-square year-end-square--rojo" aria-hidden="true" />
            {t("promoFiAny.eyebrow")}
          </p>
          <h2 id="year-end-home-title" className="year-end-home__title">
            <span>{t("promoFiAny.home.title-1")}</span>{" "}
            <span>{t("promoFiAny.home.title-2")}</span>
          </h2>
          <p className="year-end-home__body">
            <Trans t={t} i18nKey="promoFiAny.home.body" components={{ b: <strong /> }} />
          </p>
          <p className="year-end-validity">
            <span className="year-end-square year-end-square--amarillo" aria-hidden="true" />
            {t("promoFiAny.validity")}
          </p>
        </div>

        <div className="year-end-home__offer">
          <span className="year-end-morph" aria-hidden="true">
            <AmebaBlob color="rojo" size="100%" />
          </span>
          <div className="year-end-home__offer-content">
            <span className="year-end-home__percent">{t("promoFiAny.percent")}</span>
            <span className="year-end-home__scope">{t("promoFiAny.scope")}</span>
            <HeroButton to="/botiga" className="year-end-home__cta">
              {t("promoFiAny.home.cta")}
            </HeroButton>
          </div>
        </div>
      </div>
    </section>
  );
}
