import axios from "axios";
import * as Sentry from "@sentry/react";
import { BASE_URL } from "./utils/constants";
import { safeLocalStorage } from "./utils/safeStorage";

const storedLang = safeLocalStorage.getItem("i18nextLng") || "ca";

const axiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 120000,
  headers: {
    Authorization: safeLocalStorage.getItem("access")
      ? `Bearer ${safeLocalStorage.getItem("access")}`
      : null,
    "Content-Type": "application/json",
    Accept: "application/json, text/plain, */*",
    "Accept-Language": storedLang,
  },
});

// Protección contra race conditions: si múltiples requests fallan con 401
// simultáneamente, solo una hace el refresh y todas esperan la misma promesa
// (también si falla: ninguna se queda colgada).
let refreshPromise = null;
let sessionExpiredListener = null;

// El store de auth se registra aquí: importarlo desde este módulo crearía un
// ciclo, porque los servicios que usa importan axios.
export function onSessionExpired(listener) {
  sessionExpiredListener = listener;
}

// Solo cuando la sesión ya no vale (refresh ausente, caducado o rechazado por
// el backend). Un fallo de red o un 5xx no es motivo para cerrarla.
function expireSession() {
  localStorage.removeItem("access");
  localStorage.removeItem("refresh");
  // El carrito guardado es el del usuario: de invitado no se puede leer. Lo
  // recupera del backend al volver a entrar.
  localStorage.removeItem("cart_id");
  setAuthHeader(null);
  sessionExpiredListener?.();
}

function hasUsableRefreshToken() {
  try {
    const refresh = localStorage.getItem("refresh");
    const { exp } = JSON.parse(atob(refresh.split(".")[1]));
    return exp > Math.ceil(Date.now() / 1000);
  } catch {
    return false;
  }
}

function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = axiosInstance
      .post("/token/refresh/", { refresh: localStorage.getItem("refresh") })
      .then((response) => {
        const { access, refresh } = response.data;
        localStorage.setItem("access", access);
        if (refresh) localStorage.setItem("refresh", refresh);
        setAuthHeader(access);
        return access;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

axiosInstance.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    // No volcar el objeto de error completo: error.config.headers.Authorization
    // contiene el Bearer token. Log solo de metadatos no sensibles.
    console.warn(
      "Axios error:",
      error.response?.status,
      error.config?.url
    );
    const originalRequest = error.config;

    if (typeof error.response === "undefined") {
      // Ruido de cliente no accionable — no reportar a Sentry:
      // - abortos/cancelaciones (navegación, cierre de pestaña)
      // - ERR_NETWORK (sin conexión, adblockers, WiFi caída); la
      //   disponibilidad del backend se monitoriza en servidor.
      // Los timeouts (ECONNABORTED por timeout) sí se reportan.
      const isClientNoise =
        axios.isCancel(error) ||
        error.code === "ERR_CANCELED" ||
        error.code === "ERR_NETWORK" ||
        (error.code === "ECONNABORTED" && error.message === "Request aborted");
      if (!isClientNoise) {
        console.warn(
          "A server/network error occurred. " +
            "Sorry about this - we will get it fixed shortly."
        );
        Sentry.captureException(error);
      }
      return Promise.reject(error);
    }

    // El refresh interno de este interceptor se lanza con la URL relativa
    // ("/token/refresh/"), así que comparar contra BASE_URL + "token/refresh/"
    // no lo reconocía y un 401 ahí volvía a entrar en la rama de refresh,
    // reintentando en bucle. Reconocemos ambas formas.
    const isRefreshRequest = String(originalRequest.url || "").endsWith(
      "token/refresh/"
    );

    if (error.response.status === 401 && isRefreshRequest) {
      expireSession();
      return Promise.reject(error);
    }

    if (
      error.response.data?.code === "token_not_valid" &&
      error.response.status === 401 &&
      !originalRequest._retry
    ) {
      originalRequest._retry = true;

      let newAccessToken = null;
      if (hasUsableRefreshToken()) {
        try {
          newAccessToken = await refreshAccessToken();
        } catch (refreshError) {
          console.warn("Token refresh failed", refreshError?.response?.status);
          // Fallo temporal: la sesión sigue guardada para el próximo intento.
          if (refreshError?.response?.status !== 401) {
            return Promise.reject(refreshError);
          }
        }
      } else {
        expireSession();
      }

      // Sin sesión se repite como invitado: el contenido público se ve igual y
      // lo privado responde 401. De llevar al login se encargan las páginas
      // privadas (SignedOutRedirect).
      if (newAccessToken) {
        originalRequest.headers["Authorization"] = `Bearer ${newAccessToken}`;
      } else {
        delete originalRequest.headers["Authorization"];
      }
      return axiosInstance(originalRequest);
    }
    return Promise.reject(error);
  }
);

// The default Authorization header is read from storage only once, when this
// module loads. Whenever the access token changes (login, email activation,
// token refresh, logout) it must be updated here too, or later requests keep
// going out anonymous and the API answers without the user's personal data
// (e.g. member discounts on events).
export function setAuthHeader(token) {
  if (token) {
    axiosInstance.defaults.headers["Authorization"] = `Bearer ${token}`;
  } else {
    delete axiosInstance.defaults.headers["Authorization"];
  }
}

export default axiosInstance;
