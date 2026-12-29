import React, { useState } from "react";
import "./FreeCheckout.css";
import { Navigate } from "react-router-dom";
import useAuthStore from "../../stores/useAuthStore";
import Button from "../button/Button";
import { useTranslation } from "react-i18next";
import useCartStore from "../../stores/useCartStore";

export default function FreeCheckout({ onRestart = null }) {
  const [t] = useTranslation("translation");
  const { cart_data = {}, checkoutPaymentCart, getCart } = useCartStore();
  const { id = "" } = cart_data;
  const [redirect, setRedirect] = useState(false);
  const getMemberProfile = useAuthStore((state) => state.getMemberProfile);
  const [loading, setLoading] = useState(false);
  const handleFinishPayment = () => {
    setLoading(true);
    checkoutPaymentCart(id).then(
      () => {
        getMemberProfile()?.catch?.(() => {});
        getCart()?.catch?.(() => {});
        setRedirect(true);
      },
      // El store ya avisa del motivo. Se vuelve a repasar la cesta: el
      // checkout ha quedado descartado y hay que pedirlo de nuevo.
      () => {
        setLoading(false);
        onRestart?.();
      },
    );
  };

  if (redirect) {
    return <Navigate to="/resum-comanda" state={{ freeOrder: true }} replace />;
  }

  return (
    <div className="free-checkout">
      <div className="free-checkout__paragraph">
        {t("checkout.pagament-gratis")}
      </div>
      <Button
        variant="contained"
        color="primary"
        buttonSize="boton--medium"
        buttonStyle="boton--primary--solid"
        onClick={handleFinishPayment}
        disabled={loading}
        loading={loading}
      >
        {t("boto.finalitza")}
      </Button>
    </div>
  );
}
