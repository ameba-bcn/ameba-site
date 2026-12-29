import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import { Routes, Route } from "react-router-dom";
import renderWithProviders from "../../test/helpers/renderWithProviders";
import useProfileStore from "../../stores/useProfileStore";
import axiosInstance from "../../axios";
import LabDetail from "./LabDetail";

vi.mock("../../axios", () => ({
  default: { get: vi.fn() },
  setAuthHeader: vi.fn(),
  onSessionExpired: vi.fn(),
}));

const EVENT = {
  id: 7,
  name: "Taller de synth",
  price: "20.00",
  stock: 10,
  discount: 0,
  member_discount: 25,
  datetime: "2099-01-10T19:00:00Z",
  images: [],
  variants: [{ id: 1 }],
};

const renderDetail = () =>
  renderWithProviders(
    <Routes>
      <Route path="/lab/:id" element={<LabDetail />} />
    </Routes>,
    { route: "/lab/7" },
  );

beforeEach(() => {
  axiosInstance.get.mockReset();
});

describe("LabDetail member discount teaser", () => {
  it("shows guests the member price and a login link", async () => {
    useProfileStore.setState({ user_profile: "GUEST" });
    axiosInstance.get.mockResolvedValue({ data: EVENT });
    renderDetail();

    expect(await screen.findByText(/Preu socis/)).toBeInTheDocument();
    expect(screen.getByText(/et surt a 15€ \(-25%\)/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ja ets soci\/a/ })).toBeInTheDocument();
  });

  it("does not show the teaser to members", async () => {
    useProfileStore.setState({ user_profile: "MEMBER" });
    axiosInstance.get.mockResolvedValue({ data: { ...EVENT, discount: 25 } });
    renderDetail();

    expect(await screen.findByRole("heading", { name: "Taller de synth" })).toBeInTheDocument();
    expect(screen.queryByText(/Preu socis/)).not.toBeInTheDocument();
    expect(screen.getByText(/tens un descompte del 25%/)).toBeInTheDocument();
  });

  it("falls back to the generic promo when there is no member discount", async () => {
    useProfileStore.setState({ user_profile: "GUEST" });
    axiosInstance.get.mockResolvedValue({ data: { ...EVENT, member_discount: 0 } });
    renderDetail();

    expect(await screen.findByRole("heading", { name: "Taller de synth" })).toBeInTheDocument();
    expect(screen.queryByText(/Preu socis/)).not.toBeInTheDocument();
  });
});
