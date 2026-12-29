import React, { useMemo, useState } from "react";
import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import PaymentForm from "../forms/Payment/PaymentForm";
import FreeCheckout from "./FreeCheckout";
import Spinner from "../spinner/Spinner";
import "./Payment.style.css";
import useCartStore from "../../stores/useCartStore";
import notificationToast from "../../utils/utils";

export default function Payment({ onRestart = null }) {
  const [t] = useTranslation("translation");
  const { checkout = {}, clearPendingPayment } = useCartStore();
  const { checkout_stripe = {}, amount } = checkout;
  const isPaymentFree = amount === 0;
  const { client_secret = "", stripe_public = "" } = checkout_stripe;
  const [terms, setTerms] = useState(false);

  const stripePromise = useMemo(
    () => (stripe_public ? loadStripe(stripe_public) : null),
    [stripe_public],
  );

  const options = useMemo(
    () => ({
      clientSecret: client_secret,
      appearance: { theme: "stripe" },
    }),
    [client_secret],
  );

  const handleUnavailable = () => {
    clearPendingPayment();
    notificationToast(t("checkout.pagament-caducat"), "error");
    onRestart?.();
  };

  const isStripeReady = !!(stripe_public && client_secret && stripePromise);

  const termsCheckbox = (
    <label className="payment-terms">
      <input
        type="checkbox"
        checked={terms}
        onChange={(e) => setTerms(e.target.checked)}
      />
      <span>
        {t("checkout.acceptar-pre")}
        <Link to="/legal">{t("checkout.acceptar-link")}</Link>
        {t("checkout.acceptar-post")}
      </span>
    </label>
  );

  return (
    <div className="payment-content">
      {!isPaymentFree && (
        <div className="payment-secure-note">
          <span className="ck-lbl">{t("checkout.pago-seguro-titol")}</span>
          <span className="payment-secure-note__text">
            {t("checkout.pago-seguro-text")}
          </span>
        </div>
      )}

      <div className="payment-box">
        {isPaymentFree ? (
          <FreeCheckout onRestart={onRestart} />
        ) : isStripeReady ? (
          <Elements stripe={stripePromise} options={options}>
            <PaymentForm
              disabled={!terms}
              beforeSubmit={termsCheckbox}
              clientSecret={client_secret}
              onUnavailable={handleUnavailable}
            />
          </Elements>
        ) : (
          <Spinner size={40} alone />
        )}
      </div>
    </div>
  );
}
