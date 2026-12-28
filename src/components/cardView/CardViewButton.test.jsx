import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import renderWithProviders from "../../test/helpers/renderWithProviders";
import CardViewButton from "./CardViewButton";

const renderButton = (props) =>
  renderWithProviders(
    <CardViewButton
      type="ACTIVITAT"
      datetime="2099-01-10T19:00:00Z"
      onAddToCart={vi.fn()}
      {...props}
    />,
  );

describe("CardViewButton for events", () => {
  it.each([
    ["free with places", 0, 10],
    ["free and full", 0, 0],
    ["free without sign-up", 0, -1],
    ["paid with places", 12, 10],
    ["paid and sold out", 12, 0],
    ["paid at the door", 12, -1],
  ])("shows a cancelled event as cancelled: %s", (_, price, stock) => {
    renderButton({ price, stock, cancelled: true });

    const button = screen.getByRole("button");
    expect(button).toHaveTextContent(/^(cancelat|cancelado)$/i);
    expect(button).toBeDisabled();
  });

  it("still lets people sign up for a free event with places", () => {
    renderButton({ price: 0, stock: 10 });

    expect(screen.getByRole("button")).toBeEnabled();
  });

  it("disables a free event that is full", () => {
    renderButton({ price: 0, stock: 0 });

    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("shows no button for a free event without sign-up", () => {
    renderButton({ price: 0, stock: -1 });

    expect(screen.queryByRole("button")).toBeNull();
  });

  it.each([
    ["free with places", 0, 10],
    ["free and full", 0, 0],
    ["paid with places", 12, 10],
    ["paid at the door", 12, -1],
  ])("shows no button once the event has passed: %s", (_, price, stock) => {
    renderButton({ price, stock, datetime: "2020-01-10T19:00:00+01:00" });

    expect(screen.queryByRole("button")).toBeNull();
  });

  it("compares the date taking its time zone into account", () => {
    vi.useFakeTimers({ now: new Date("2026-12-28T18:30:00Z"), toFake: ["Date"] });
    try {
      // 19:00 in Barcelona is 18:00 UTC: it started half an hour ago
      renderButton({ price: 0, stock: 10, datetime: "2026-12-28T19:00:00+01:00" });
      expect(screen.queryByRole("button")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps the button when the event has no date", () => {
    renderButton({ price: 0, stock: 10, datetime: null });

    expect(screen.getByRole("button")).toBeEnabled();
  });
});
