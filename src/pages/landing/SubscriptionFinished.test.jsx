import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import SubscriptionFinished from "./SubscriptionFinished";
import profileService from "../../store/services/profile.services";
import renderWithProviders from "../../test/helpers/renderWithProviders";

vi.mock("react-toastify", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}));
vi.mock("../../store/services/profile.services", () => ({
  default: { subscribeNewsletter: vi.fn(), getCarnet: vi.fn() },
}));

const DONE = "Ja ets a la llista.";
const FAILED = "No hem pogut confirmar-ho.";
const open = (route) => renderWithProviders(<SubscriptionFinished />, { route });

describe("SubscriptionFinished", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("confirms the subscription", async () => {
    profileService.subscribeNewsletter.mockResolvedValue({ data: { detail: "ok" } });
    open("/subscribe?email=some+one@ameba.cat");
    expect(await screen.findByText(DONE)).toBeInTheDocument();
    expect(profileService.subscribeNewsletter).toHaveBeenCalledWith("some+one@ameba.cat");
  });

  it("does not confirm it when the request fails", async () => {
    profileService.subscribeNewsletter.mockRejectedValue({ response: { status: 500 } });
    open("/subscribe?email=someone@ameba.cat");
    expect(await screen.findByText(FAILED)).toBeInTheDocument();
    expect(screen.queryByText(DONE)).not.toBeInTheDocument();
  });

  it("shows the error without an email", async () => {
    open("/subscribe");
    expect(await screen.findByText(FAILED)).toBeInTheDocument();
    expect(profileService.subscribeNewsletter).not.toHaveBeenCalled();
  });
});
