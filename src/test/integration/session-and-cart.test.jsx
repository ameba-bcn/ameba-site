import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen } from "@testing-library/react";
import { AxiosError } from "axios";
import { Routes, Route, useLocation } from "react-router-dom";
import axiosInstance, { setAuthHeader } from "../../axios";
import useAuthStore from "../../stores/useAuthStore";
import useCartStore from "../../stores/useCartStore";
import useProfileStore from "../../stores/useProfileStore";
import SignedOutRedirect from "../../components/routing/SignedOutRedirect";
import renderWithProviders from "../helpers/renderWithProviders";
import { isDeliveryComplete } from "../../utils/utils";
import { getSavedAddress, setSavedAddress } from "../../utils/savedAddress";

vi.mock("react-toastify", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}));

// Un backend mínimo detrás del axios real: interceptores, servicios y stores
// son los de verdad.
const jwt = (secondsLeft) =>
  `h.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + secondsLeft }))}.s`;
const USER_CART = "user-cart";

let api;
let calls;
const originalAdapter = axiosInstance.defaults.adapter;

const adapter = async (config) => {
  const path = config.url.replace(/^https?:\/\/[^/]+/, "").replace(/^\/?(api\/)?/, "");
  const method = config.method.toUpperCase();
  const token = String(config.headers.Authorization || "").replace("Bearer ", "");
  const body = config.data ? JSON.parse(config.data) : undefined;
  calls.push({ method, path, token, body });
  await new Promise((resolve) => setTimeout(resolve, 1));
  const [status, data] = api({ method, path, token, body });
  const response = { status, data, config, headers: {}, statusText: "" };
  if (status < 400) return response;
  throw new AxiosError(`${status}`, "ERR", config, null, response);
};

const NOT_VALID = [401, { code: "token_not_valid" }];
const cartOf = (id, ids, extra) => ({ id, item_variant_ids: ids, item_variants: [], ...extra });

function backend({ carts = {}, refreshStatus = 200 } = {}) {
  return ({ method, path, token, body }) => {
    if (path === "token/refresh/") {
      if (refreshStatus === 200) return [200, { access: "fresh" }];
      return [refreshStatus, refreshStatus === 401 ? NOT_VALID[1] : {}];
    }
    if (token && token !== "fresh") return NOT_VALID;
    if (path === "events/") return [200, [{ id: 12 }]];
    if (path.startsWith("carts/")) {
      const id = path.split("/")[1];
      if (id === "current" && !token) return [401, { code: "not_authenticated" }];
      const key = id === "current" ? USER_CART : id;
      if (!carts[key]) return [404, {}];
      if (method === "PATCH") carts[key] = { ...carts[key], ...body };
      return [200, carts[key]];
    }
    return [404, {}];
  };
}

const signIn = (access, secondsLeft) => {
  localStorage.setItem("access", access);
  localStorage.setItem("refresh", jwt(secondsLeft));
  setAuthHeader(access);
  useAuthStore.setState({ isLoggedIn: true, sessionExpired: false });
  useProfileStore.setState({ user_profile: "LOGGED" });
};
const cartState = () => useCartStore.getState();
const sent = (method, path) => calls.filter((c) => c.method === method && c.path === path);

beforeEach(() => {
  calls = [];
  api = backend();
  setAuthHeader(null);
  useAuthStore.setState({ sessionExpired: false });
  axiosInstance.defaults.adapter = adapter;
});
afterEach(() => {
  axiosInstance.defaults.adapter = originalAdapter;
});

describe("sesión", () => {
  it("con el refresh caducado, lo público se carga como invitado", async () => {
    signIn("old", -60);
    const { data } = await axiosInstance.get("/events/");
    expect(data).toEqual([{ id: 12 }]);
    expect(calls.at(-1).token).toBe("");
    expect(sent("POST", "token/refresh/")).toHaveLength(0);
    expect(localStorage.getItem("refresh")).toBeNull();
    expect(useAuthStore.getState()).toMatchObject({ isLoggedIn: false, sessionExpired: true });
    expect(useProfileStore.getState().user_profile).toBe("GUEST");
  });

  it("igual si es el backend quien rechaza el refresh", async () => {
    api = backend({ refreshStatus: 401 });
    signIn("old", 3600);
    const responses = await Promise.all([1, 2, 3].map(() => axiosInstance.get("/events/")));
    expect(responses.map((r) => r.status)).toEqual([200, 200, 200]);
    expect(sent("POST", "token/refresh/")).toHaveLength(1);
    expect(useAuthStore.getState().isLoggedIn).toBe(false);
  });

  it("varias peticiones a la vez comparten un solo refresh", async () => {
    signIn("old", 3600);
    await Promise.all([1, 2, 3].map(() => axiosInstance.get("/events/")));
    expect(sent("POST", "token/refresh/")).toHaveLength(1);
    expect(localStorage.getItem("access")).toBe("fresh");
  });

  it("un fallo temporal no cierra la sesión ni deja peticiones colgadas", async () => {
    api = backend({ refreshStatus: 503 });
    signIn("old", 3600);
    const results = await Promise.allSettled([1, 2, 3].map(() => axiosInstance.get("/events/")));
    expect(results.map((r) => r.status)).toEqual(["rejected", "rejected", "rejected"]);
    await expect(
      useAuthStore.getState().validateLocalToken(localStorage.getItem("refresh")),
    ).rejects.toThrow();
    expect(localStorage.getItem("refresh")).not.toBeNull();
    expect(useAuthStore.getState().isLoggedIn).toBe(true);

    // Y en cuanto el backend vuelve, sigue funcionando.
    api = backend();
    expect((await axiosInstance.get("/events/")).status).toBe(200);
  });

  it("un error de la petición repetida no cierra la sesión", async () => {
    signIn("old", 3600);
    await expect(axiosInstance.get("/nope/")).rejects.toThrow("404");
    expect(localStorage.getItem("access")).toBe("fresh");
    expect(useAuthStore.getState().isLoggedIn).toBe(true);
  });

  it("cerrar sesión borra los tokens aunque el backend falle", async () => {
    signIn("fresh", 3600);
    api = () => [500, {}];
    await useAuthStore.getState().logout();
    expect(localStorage.getItem("access")).toBeNull();
    expect(localStorage.getItem("refresh")).toBeNull();
    expect(useAuthStore.getState().isLoggedIn).toBe(false);
  });

  it("la dirección guardada se borra al cerrar sesión, no si solo caduca", async () => {
    const address = { shipping_address: "Carrer Fictici, 1" };
    setSavedAddress("jane@ameba.cat", address);
    signIn("old", -60);
    await axiosInstance.get("/events/");
    expect(useAuthStore.getState().sessionExpired).toBe(true);
    expect(getSavedAddress("jane@ameba.cat")).toMatchObject(address);

    signIn("fresh", 3600);
    await useAuthStore.getState().logout();
    expect(getSavedAddress("jane@ameba.cat")).toBeNull();
  });

  const Where = () => {
    const { pathname, state } = useLocation();
    return <output>{`${pathname} ${state?.from ?? ""}`}</output>;
  };
  it.each([
    [true, "/inicia-sessio /compte/dades"],
    [false, "/"],
  ])("página privada con sessionExpired=%s", async (sessionExpired, expected) => {
    useAuthStore.setState({ sessionExpired });
    renderWithProviders(
      <Routes>
        <Route path="/compte/*" element={<SignedOutRedirect />} />
        <Route path="*" element={<Where />} />
      </Routes>,
      { route: "/compte/dades" },
    );
    expect((await screen.findByRole("status")).textContent.trim()).toBe(expected);
  });
});

describe("carrito", () => {
  it("recargar conserva las unidades y no vuelve a guardar el carrito", async () => {
    signIn("fresh", 3600);
    localStorage.setItem("cart_id", USER_CART);
    api = backend({ carts: { [USER_CART]: cartOf(USER_CART, [5, 5]) } });
    await cartState().getCart();
    expect(cartState().cart_data.item_variant_ids).toEqual([5, 5]);
    expect(calls).toHaveLength(1);
  });

  it("al entrar se junta con el de invitado, con sus unidades", async () => {
    signIn("fresh", 3600);
    localStorage.setItem("cart_id", "guest");
    api = backend({
      carts: { [USER_CART]: cartOf(USER_CART, [5]), guest: cartOf("guest", [5, 5, 7]) },
    });
    await cartState().getCart();
    expect(cartState().cart_data.item_variant_ids).toEqual([5, 5, 7]);
    expect(localStorage.getItem("cart_id")).toBe(USER_CART);
  });

  it("un cart_id que ya no existe no vacía el carrito del usuario", async () => {
    signIn("fresh", 3600);
    localStorage.setItem("cart_id", "deleted");
    api = backend({ carts: { [USER_CART]: cartOf(USER_CART, [5]) } });
    await cartState().getCart();
    expect(cartState().cart_data.item_variant_ids).toEqual([5]);
    expect(localStorage.getItem("cart_id")).toBe(USER_CART);
  });

  it("con la sesión caducada queda vacío, sin mostrar errores", async () => {
    const { toast } = await import("react-toastify");
    toast.error.mockClear();
    signIn("old", -60);
    localStorage.setItem("cart_id", USER_CART);
    await cartState().getCart();
    expect(cartState()).toMatchObject({ cart_data: {}, cartLoaded: true });
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("un invitado conserva su carrito si el backend falla un momento", async () => {
    localStorage.setItem("cart_id", "guest");
    api = () => [503, {}];
    await cartState().getCart();
    expect(localStorage.getItem("cart_id")).toBe("guest");
    api = backend();
    await cartState().getCart();
    expect(localStorage.getItem("cart_id")).toBeNull();
  });

  it("un código de descuento conserva el método de entrega", async () => {
    signIn("fresh", 3600);
    const delivery = { delivery_method: "pickup", pickup_location: "trama" };
    api = backend({ carts: { [USER_CART]: cartOf(USER_CART, [5], delivery) } });
    const cart = await cartState().applyDiscount("ABC123");
    expect(calls).toMatchObject([
      { method: "PATCH", path: "carts/current/", body: { discount_code: "ABC123" } },
    ]);
    expect(cart).toMatchObject(delivery);
    expect(cartState().cart_data).toEqual(cart);
  });

  it("sin método de entrega no se puede pasar al pago de un artículo", () => {
    const item_variants = [{ item_type: "article" }];
    expect(isDeliveryComplete({ item_variants })).toBe(false);
    expect(
      isDeliveryComplete({ item_variants, delivery_method: "pickup", pickup_location: "trama" }),
    ).toBe(true);
    expect(isDeliveryComplete({ item_variants: [{ item_type: "event" }] })).toBe(true);
  });
});
