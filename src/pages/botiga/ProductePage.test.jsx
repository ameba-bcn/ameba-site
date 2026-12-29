import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import { Routes, Route } from "react-router-dom";
import renderWithProviders from "../../test/helpers/renderWithProviders";
import axiosInstance from "../../axios";
import ProductePage from "./ProductePage";

vi.mock("../../axios", () => ({
  default: { get: vi.fn() },
  setAuthHeader: vi.fn(),
  onSessionExpired: vi.fn(),
}));

const PRODUCT = {
  id: 3,
  name: "Samarreta Parkfest",
  price: "20.00",
  price_range: "20.00€",
  images: [],
  variants: [],
  discount: 15,
};

const pillText = async () => {
  await screen.findByRole("heading", { name: PRODUCT.name });
  return document.querySelector(".shop-product__price-pill")?.textContent;
};

const renderProduct = () =>
  renderWithProviders(
    <Routes>
      <Route path="/botiga/:id" element={<ProductePage />} />
    </Routes>,
    { route: "/botiga/3" },
  );

beforeEach(() => {
  axiosInstance.get.mockReset();
});

describe("ProductePage discount pill", () => {
  it("labels a members-only discount as the members' price", async () => {
    axiosInstance.get.mockResolvedValue({
      data: { ...PRODUCT, discount_members_only: true },
    });
    renderProduct();

    expect(await pillText()).toBe("SOCIS 17€");
  });

  it("labels a discount open to everyone with its percentage", async () => {
    axiosInstance.get.mockResolvedValue({
      data: { ...PRODUCT, discount_members_only: false },
    });
    renderProduct();

    expect(await pillText()).toBe("-15% 17€");
  });

  it("keeps the members' label when the API omits the flag", async () => {
    axiosInstance.get.mockResolvedValue({ data: PRODUCT });
    renderProduct();

    expect(await pillText()).toBe("SOCIS 17€");
  });
});

describe("ProductePage details list", () => {
  const facts = () =>
    [...document.querySelectorAll(".shop-product__facts li")].map(
      (li) => li.textContent,
    );

  it("lists the lines written in the admin, skipping blank ones", async () => {
    axiosInstance.get.mockResolvedValue({
      data: { ...PRODUCT, features: "Tassa de ceràmica.\r\n\r\n 300 ml. \n" },
    });
    renderProduct();
    await screen.findByRole("heading", { name: PRODUCT.name });

    expect(facts()).toEqual(["Tassa de ceràmica.", "300 ml."]);
  });

  it.each([undefined, null, "", "\n"])(
    "shows no list when there are no details (%j)",
    async (features) => {
      axiosInstance.get.mockResolvedValue({ data: { ...PRODUCT, features } });
      renderProduct();
      await screen.findByRole("heading", { name: PRODUCT.name });

      expect(document.querySelector(".shop-product__facts")).toBeNull();
    },
  );
});
