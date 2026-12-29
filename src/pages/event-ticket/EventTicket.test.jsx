import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import renderWithProviders from "../../test/helpers/renderWithProviders";
import cat from "../../translations/cat/translation.json";
import ticketService from "../../store/services/ticket.service";
import EventTicket from "./EventTicket";

vi.mock("../../store/services/ticket.service", () => ({
  default: { getEventTicket: vi.fn() },
}));

const ticket = {
  event: "Taller de modulars",
  user_name: "laia",
  first_name: "Laia",
  last_name: "Serra",
  variants: null,
};

const renderTicket = () =>
  renderWithProviders(<EventTicket />, { route: "/event-ticket?token=abc" });

describe("EventTicket", () => {
  beforeEach(() => vi.clearAllMocks());

  // Entradas abiertas antes del cambio pueden llegar marcadas como usadas.
  it.each([true, false])(
    "muestra la entrada como válida con checked_in=%s",
    async (checked_in) => {
      ticketService.getEventTicket.mockResolvedValue({ ...ticket, checked_in });
      renderTicket();
      expect(await screen.findByText(cat.ticket.valid)).toBeInTheDocument();
      expect(screen.getAllByText("Laia Serra").length).toBeGreaterThan(0);
    },
  );

  it("no muestra ninguna entrada si el token no es válido", async () => {
    ticketService.getEventTicket.mockRejectedValue(new Error("401"));
    renderTicket();
    expect(await screen.findByText(cat.errors.general)).toBeInTheDocument();
    expect(screen.queryByText(cat.ticket.valid)).not.toBeInTheDocument();
  });
});
