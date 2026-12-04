import React from "react";
import { describe, it, expect, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import renderWithProviders from "../../test/helpers/renderWithProviders";
import useAuthStore from "../../stores/useAuthStore";
import useDataStore from "../../stores/useDataStore";
import SocisDirectory from "./SocisDirectory";

describe("SocisDirectory", () => {
  beforeEach(() => {
    useAuthStore.setState({
      isLoggedIn: false,
      user_member_data: {},
    });
  });

  it("hides the CTA for a guest", () => {
    renderWithProviders(<SocisDirectory />, { route: "/associacio/socis" });
    expect(document.querySelector(".socis-directory__cta")).not.toBeInTheDocument();
  });

  it("hides the CTA for a logged-in account with no memberships", () => {
    useAuthStore.setState({
      isLoggedIn: true,
      user_member_data: { type: "Socio", memberships: [] },
    });
    renderWithProviders(<SocisDirectory />, { route: "/associacio/socis" });
    expect(document.querySelector(".socis-directory__cta")).not.toBeInTheDocument();
  });

  it("shows the CTA for a logged-in account with an active membership", () => {
    useAuthStore.setState({
      isLoggedIn: true,
      user_member_data: { type: "Socio", memberships: [{ id: 1, expires: "2027-01-01" }] },
    });
    renderWithProviders(<SocisDirectory />, { route: "/associacio/socis" });
    expect(document.querySelector(".socis-directory__cta")).toBeInTheDocument();
  });

  it("lists projects by latest expiry first, undated ones last", () => {
    useDataStore.setState({
      isMemberProjectsLoading: false,
      member_projects: [
        { id: 1, project_name: "Soon", expires: "01/02/2027", is_active: true },
        { id: 2, project_name: "Undated", is_active: true },
        { id: 3, project_name: "Late", expires: "28/10/2027", is_active: true },
        { id: 4, project_name: "Mid", expires: "16/07/2027", is_active: true },
      ],
    });
    renderWithProviders(<SocisDirectory />, { route: "/associacio/socis" });
    const order = [...document.querySelectorAll(".ameba-card")].map((card) =>
      card.getAttribute("href"),
    );
    expect(order).toEqual([
      "/associacio/socis/3",
      "/associacio/socis/4",
      "/associacio/socis/1",
      "/associacio/socis/2",
    ]);
  });
});
