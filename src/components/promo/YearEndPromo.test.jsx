import React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { screen } from "@testing-library/react";
import renderWithProviders from "../../test/helpers/renderWithProviders";
import YearEndHomeBanner from "./YearEndHomeBanner";
import YearEndShopBanner from "./YearEndShopBanner";
import { isYearEndPromoActive } from "./yearEndPromo";

const DURING = new Date("2026-12-18T12:00:00+01:00");
const AFTER = new Date("2027-01-01T00:00:01+01:00");

function at(date) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(date);
}

afterEach(() => {
  vi.useRealTimers();
});

describe("isYearEndPromoActive", () => {
  it("is active until the end of 31 December 2026 (Barcelona time)", () => {
    expect(isYearEndPromoActive(DURING)).toBe(true);
    expect(isYearEndPromoActive(new Date("2026-12-31T23:59:59+01:00"))).toBe(true);
    expect(isYearEndPromoActive(AFTER)).toBe(false);
  });
});

describe("YearEndHomeBanner", () => {
  it("renders the Catalan copy with a link to the shop", () => {
    at(DURING);
    renderWithProviders(<YearEndHomeBanner />);

    expect(
      screen.getByRole("heading", { name: /Tanquem l'any en comunitat/ }),
    ).toBeInTheDocument();
    expect(screen.getByText("Descompte de fi d'any")).toBeInTheDocument();
    expect(screen.getByText("15 % de descompte")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Anar a la botiga" })).toHaveAttribute(
      "href",
      "/botiga",
    );
  });

  it("renders the Spanish copy", async () => {
    at(DURING);
    const { i18n } = renderWithProviders(<YearEndHomeBanner />);
    await i18n.changeLanguage("es");

    expect(
      await screen.findByRole("heading", { name: /Cerramos el año en comunidad/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir a la tienda" })).toBeInTheDocument();
    await i18n.changeLanguage("ca");
  });

  it("is hidden once the promo has ended", () => {
    at(AFTER);
    const { container } = renderWithProviders(<YearEndHomeBanner />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("YearEndShopBanner", () => {
  it("renders the Catalan copy", () => {
    at(DURING);
    renderWithProviders(<YearEndShopBanner />);

    expect(
      screen.getByRole("heading", { name: /15\s% de descompte\s*en tot el merch/ }),
    ).toBeInTheDocument();
    expect(screen.getByText(/festivals gratuïts, tallers i suport al talent local/)).toBeInTheDocument();
    expect(screen.getByText("Vàlid fins al 31 de desembre de 2026")).toBeInTheDocument();
  });

  it("is hidden once the promo has ended", () => {
    at(AFTER);
    const { container } = renderWithProviders(<YearEndShopBanner />);
    expect(container).toBeEmptyDOMElement();
  });
});
