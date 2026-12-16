import React from "react";
import { useTranslation } from "react-i18next";
import { formatPrice } from "../../utils/utils";
import "./MemberPrice.css";

// Price after a percentage discount, rounded to cents.
export function discountedPrice(price, discount) {
  const num = parseFloat(price);
  const pct = Number(discount) || 0;
  if (isNaN(num) || pct <= 0) return num;
  return Math.round(num * (100 - pct)) / 100;
}

// Shows an item's price and, when the API returns a discount for the current
// user (members), the original price struck through, the discounted price and
// a "-X% soci/a" tag, so members see what they save before buying.
export default function MemberPrice({ price, discount, className = "" }) {
  const [t] = useTranslation("translation");
  const pct = Number(discount) || 0;

  if (pct <= 0 || isNaN(parseFloat(price))) {
    return <span className={className}>{formatPrice(price)}</span>;
  }

  return (
    <span className={`member-price ${className}`.trim()}>
      <s className="member-price__original">
        <span className="sr-only">{t("lab.preu-original")} </span>
        {formatPrice(price)}
      </s>
      <span className="member-price__final">
        {formatPrice(discountedPrice(price, pct))}
      </span>
      <span className="member-price__tag">
        -{pct}% {t("lab.preu-soci")}
      </span>
    </span>
  );
}
