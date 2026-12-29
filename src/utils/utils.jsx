import React from "react";
import { toast } from "react-toastify";
import i18next from "../i18next";

export function getIDValuesFromArrayObj(ObjectArray = []) {
  let resultArray = [];
  ObjectArray.map((i) => resultArray.push(i.id));
  return resultArray;
}

export function formatPrice(price = "") {
  const str = String(price) || "";
  if (str.includes("€")) {
    const fields = str.split(".");
    if (fields.length > 1 && fields[1] === "00€") return fields[0] + "€";
    return str;
  }
  const num = parseFloat(str);
  if (isNaN(num)) return str;
  return num % 1 === 0 ? num + "€" : num.toFixed(2) + "€";
}

export function formatISODateToDate(sDate) {
  let date = new Date(sDate);
  return (
    date.getDate() + "-" + (date.getMonth() + 1) + "-" + date.getFullYear()
  );
}

export function formatDateToHour(datetime) {
  if (datetime !== undefined) {
    const myDate = new Date(datetime);
    const hours = myDate.getHours();
    const mins = myDate.getMinutes();
    return (
      (String(hours).length === 1 ? `0${hours}` : hours) +
      ":" +
      (String(mins).length === 1 ? `0${mins}` : mins)
    );
  }
  return "";
}

export function deepComparision(obj1, obj2) {
  if (obj1 && obj2) return JSON.stringify(obj1) === JSON.stringify(obj2);
  return false;
}

export function isEmptyObject(obj) {
  return JSON.stringify(obj) === "{}";
}

export function isMemberCheckout(input) {
  const membershipInCart = input.find((x) => x.is_subscription === true);
  return !!membershipInCart;
}

// Only article (shop/Botiga) purchases need a delivery method — events and
// memberships never ship/get picked up.
export function hasArticlesCheckout(input) {
  return input.some((x) => x.item_type === "article");
}

// Catalan/Spanish checkout copy always renders prices as "20,00 €"
// (Intl.NumberFormat, comma decimal) regardless of what shape the backend
// sent ("25.00 €", "25.00", 25).
export function formatPriceCA(price = "") {
  const num =
    typeof price === "number"
      ? price
      : parseFloat(String(price).replace(/[^\d,.-]/g, "").replace(",", "."));
  if (isNaN(num)) return price;
  return new Intl.NumberFormat("ca-ES", {
    style: "currency",
    currency: "EUR",
  }).format(num);
}

export function isDeliveryComplete(cart_data = {}) {
  const {
    item_variants = [],
    delivery_method = "",
    pickup_location = "",
    shipping_name = "",
    shipping_address = "",
    shipping_postal_code = "",
    shipping_city = "",
  } = cart_data;
  if (!hasArticlesCheckout(item_variants)) return true;
  if (delivery_method === "pickup") return !!pickup_location;
  if (delivery_method === "shipping") {
    return (
      !!shipping_name &&
      !!shipping_address &&
      !!shipping_city &&
      !!shipping_postal_code
    );
  }
  return false;
}

// Cada id se repite una vez por unidad. De los que están en los dos carritos
// se conserva la cantidad mayor.
export function mergeCartIds(arr1, arr2) {
  const pending = [...arr1];
  const onlyInSecond = arr2.filter((id) => {
    const index = pending.indexOf(id);
    if (index === -1) return true;
    pending.splice(index, 1);
    return false;
  });
  return [...arr1, ...onlyInSecond];
}

// Funcion que calcula cuantas celdas vacias hay en ultima fila y permite alinear el ultimo elemento
// Requiere Styling del ancho del elemento i
export function createLastRowIterator(arr, boxWidth, padding) {
  const ifPadding = padding ? parseInt(padding) : 0;
  const rowLen = ~~((window.innerWidth - ifPadding) / boxWidth);
  const lengthEmptyCells = rowLen - (arr.length % rowLen);
  return arr.length && rowLen !== 0
    ? Array.apply(null, Array(lengthEmptyCells))
    : [];
}

export const sortByDate = (array) => {
  array.sort((a, b) => {
    // Turn your strings into dates, and then subtract them
    // to get a value that is either negative, positive, or zero.
    return new Date(b.datetime) - new Date(a.datetime);
  });
  return array;
};

// Canonical apparel size order — variants come back from the API in
// whatever order they were created, not size order.
const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"];

// Variant values can carry more than the size code (e.g. "XL - Extra
// Large", as split on elsewhere by ProductDetails' `el.split(" ")[0]`)
// — match on just the leading token, same as what's actually displayed.
const sizeCode = (size) => size.trim().split(" ")[0].toUpperCase();

export const sortSizes = (sizes = []) => {
  return [...sizes].sort((a, b) => {
    const indexA = SIZE_ORDER.indexOf(sizeCode(a));
    const indexB = SIZE_ORDER.indexOf(sizeCode(b));
    if (indexA === -1 && indexB === -1) return 0;
    if (indexA === -1) return 1;
    if (indexB === -1) return -1;
    return indexA - indexB;
  });
};

export const sortByProperty = (array, property, asc = true) => {
  if (asc) {
    return array.sort((a, b) =>
      a[property] > b[property] ? 1 : b[property] > a[property] ? -1 : 0,
    );
  } else {
    return array.sort((a, b) =>
      a[property] > b[property] ? -1 : b[property] > a[property] ? 1 : 0,
    );
  }
};

export function deleteStringDecimals(price) {
  if (price) return `${price.split(".")[0]}€`;
  return "";
}

export const truncate = (string, length) => {
  if (string.length < length) return string;
  return string.substring(0, length).concat("...");
};

export const urlify = (text) => {
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  return text?.split(urlRegex).map((part, i) => {
    if (part.match(urlRegex)) {
      return (
        // eslint-disable-next-line
        <a key={i} href={part}>{part}</a>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
};

export const priceMayDiscount = (
  price,
  discount,
  discountName,
  descompteText,
  subtotal = "",
) => {
  if (discount) {
    return (
      <>
        <span style={{ textDecoration: "line-through" }}>{price}</span>{" "}
        <span>
          {` `}
          {subtotal}
          {discountName
            ? ` ${discountName}`
            : ` -> ${discount}% ${descompteText}`}
        </span>
      </>
    );
  }
  return price;
};

export default function notificationToast(text = "", type = "success") {
  const finalMessage = () => {
    if (text === "") {
      if (type === "error") {
        return i18next.t("errors.general");
      }
      return i18next.t("toast.success");
    }
    return text;
  };

  if (type === "success") {
    return toast.success(finalMessage, {
      position: "top-right",
      autoClose: 3000, //3 seconds
      hideProgressBar: false,
      closeOnClick: true,
      draggable: true,
      className: "notificationToast-success",
      theme: "success",
    });
  }
  if (type === "error") {
    return toast.error(finalMessage, {
      position: "top-right",
      autoClose: 3000, //3 seconds
      hideProgressBar: false,
      closeOnClick: true,
      draggable: true,
      className: "notificationToast-error",
      theme: "error",
    });
  }
  if (type === "warning") {
    return toast.warning(finalMessage, {
      position: "top-right",
      autoClose: 3000, //3 seconds
      hideProgressBar: false,
      closeOnClick: true,
      draggable: true,
      className: "notificationToast-warning",
      theme: "warning",
    });
  }
  return toast.info(finalMessage, {
    position: "top-right",
    autoClose: 3000, //3 seconds
    hideProgressBar: false,
    closeOnClick: true,
    pauseOnHover: true,
    draggable: true,
    className: "notificationToast-info",
    theme: "info",
  });
}

export const tinymceTextAreaFormatter = (val) =>
  val
    ?.replaceAll(/&nbsp;/g, "")
    ?.replaceAll("<p></p>", "")
    ?.replace(/^<p>\s*(<p>)/i, "$1")
    ?.replace(/(<\/p>)\s*<\/p>$/i, "$1");

export function isDateExpired(expiringMembershipDate) {
  if (!expiringMembershipDate) return false;
  const [day, month, year] = expiringMembershipDate.split("/").map(Number);

  const expiringDate = new Date(year, month - 1, day);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return expiringDate < today;
}

// `expires` comes back from the API as "DD/MM/YYYY", which `new Date(...)`
// can't parse (it reads "18/06/2027" as month 18 and returns Invalid Date,
// whose .getFullYear() is NaN) — pull the year out of the string directly
// instead, same as isDateExpired already does above.
export function getExpiryYear(expiringMembershipDate) {
  if (!expiringMembershipDate) return null;
  const year = Number(expiringMembershipDate.split("/")[2]);
  return Number.isNaN(year) ? null : year;
}

// Same "DD/MM/YYYY" format as above. Returns a timestamp to sort by, or null
// when the date is missing or unparseable.
export function getExpiryTime(expiringMembershipDate) {
  if (!expiringMembershipDate) return null;
  const [day, month, year] = expiringMembershipDate.split("/").map(Number);
  const time = new Date(year, month - 1, day).getTime();
  return Number.isNaN(time) ? null : time;
}
