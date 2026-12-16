import React from "react";
import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import renderWithProviders from "../../test/helpers/renderWithProviders";
import MemberPrice, { discountedPrice } from "./MemberPrice";

describe("discountedPrice", () => {
  it("applies the percentage and rounds to cents", () => {
    expect(discountedPrice("15.00", 20)).toBe(12);
    expect(discountedPrice(9.99, 15)).toBe(8.49);
  });
});

describe("MemberPrice", () => {
  it("shows only the price when there is no discount", () => {
    const { container } = renderWithProviders(<MemberPrice price="15.00" discount={0} />);
    expect(container.textContent).toBe("15€");
    expect(container.querySelector(".member-price__tag")).toBeNull();
  });

  it("shows original, discounted price and member tag when discounted", () => {
    const { container } = renderWithProviders(<MemberPrice price="15.00" discount={20} />);
    expect(container.querySelector(".member-price__original").textContent).toContain("15€");
    expect(container.querySelector(".member-price__final").textContent).toBe("12€");
    expect(screen.getByText(/-20%/)).toBeInTheDocument();
  });
});
