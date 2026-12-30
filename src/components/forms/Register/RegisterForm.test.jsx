import React from "react";
import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import renderWithProviders from "../../../test/helpers/renderWithProviders";
import RegisterForm from "./RegisterForm";

describe("RegisterForm", () => {
  it("tells people they also join the newsletter, before the submit button", () => {
    renderWithProviders(<RegisterForm />, { route: "/registre" });

    const note = screen.getByText(/també t'apuntes a la nostra newsletter/i);
    const submit = screen.getByRole("button", { name: /registra't/i });
    expect(
      note.compareDocumentPosition(submit) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
