import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import useAuthStore from "../../stores/useAuthStore";

// Para las páginas privadas. Si la sesión ha caducado lleva al login, que
// devuelve aquí después de entrar; a quien nunca ha entrado, a la portada.
export default function SignedOutRedirect() {
  const { pathname } = useLocation();
  const sessionExpired = useAuthStore((state) => state.sessionExpired);
  if (!sessionExpired) return <Navigate to="/" replace />;
  return <Navigate to="/inicia-sessio" state={{ from: pathname }} replace />;
}
