import { safeLocalStorage } from "./safeStorage";

// Dirección de envío para próximas compras. Vive solo en este navegador (el
// backend no guarda direcciones por usuario) y va ligada al email de la
// cuenta, para no enseñársela a otra que entre después.
const KEY = "saved_address";

const FIELDS = [
  "shipping_name",
  "shipping_address",
  "shipping_postal_code",
  "shipping_city",
];

const pickAddress = (values) =>
  Object.fromEntries(FIELDS.map((field) => [field, values?.[field] || ""]));

export const hasAddress = (values) => FIELDS.some((field) => !!values?.[field]);

export const getSavedAddress = (email) => {
  if (!email) return null;
  try {
    const saved = JSON.parse(safeLocalStorage.getItem(KEY));
    return saved?.email === email ? pickAddress(saved.address) : null;
  } catch {
    return null;
  }
};

export const setSavedAddress = (email, values) => {
  if (!email) return;
  safeLocalStorage.setItem(
    KEY,
    JSON.stringify({ email, address: pickAddress(values) }),
  );
};

export const clearSavedAddress = () => safeLocalStorage.removeItem(KEY);
