import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { useLocation } from "react-router-dom";
import FreeCheckout from "./FreeCheckout";
import useCartStore from "../../stores/useCartStore";
import useAuthStore from "../../stores/useAuthStore";
import renderWithProviders from "../../test/helpers/renderWithProviders";
import { mockCartFree } from "../../test/mocks/data";

describe("FreeCheckout", () => {
  const setupMocks = () => {
    const mockCheckoutPaymentCart = vi.fn().mockResolvedValue();
    const mockGetCart = vi.fn().mockResolvedValue();
    const mockGetMemberProfile = vi.fn().mockResolvedValue();

    useCartStore.setState({
      cart_data: mockCartFree,
      checkoutPaymentCart: mockCheckoutPaymentCart,
      getCart: mockGetCart,
    });
    useAuthStore.setState({
      getMemberProfile: mockGetMemberProfile,
    });

    return { mockCheckoutPaymentCart, mockGetCart, mockGetMemberProfile };
  };

  it("renders free checkout text", () => {
    setupMocks();
    renderWithProviders(<FreeCheckout />);
    expect(screen.getByText(/no suposa cap càrreg/i)).toBeInTheDocument();
  });

  it("renders finalitza button", () => {
    setupMocks();
    renderWithProviders(<FreeCheckout />);
    expect(screen.getByText("finalitza")).toBeInTheDocument();
  });

  it("calls checkoutPaymentCart on button click", () => {
    const { mockCheckoutPaymentCart } = setupMocks();
    renderWithProviders(<FreeCheckout />);
    fireEvent.click(screen.getByText("finalitza"));
    expect(mockCheckoutPaymentCart).toHaveBeenCalledWith("cart-uuid-789");
  });

  it("calls getMemberProfile after successful checkout", async () => {
    const { mockGetMemberProfile } = setupMocks();
    renderWithProviders(<FreeCheckout />);
    fireEvent.click(screen.getByText("finalitza"));
    await vi.waitFor(() => {
      expect(mockGetMemberProfile).toHaveBeenCalled();
    });
  });

  it("calls getCart after successful checkout", async () => {
    const { mockGetCart } = setupMocks();
    renderWithProviders(<FreeCheckout />);
    fireEvent.click(screen.getByText("finalitza"));
    await vi.waitFor(() => {
      expect(mockGetCart).toHaveBeenCalled();
    });
  });

  const LocationProbe = () => {
    const { pathname, state } = useLocation();
    return <output data-testid="where">{`${pathname} ${JSON.stringify(state)}`}</output>;
  };

  it("goes to the summary only once the order is confirmed", async () => {
    let confirm;
    setupMocks();
    useCartStore.setState({
      checkoutPaymentCart: vi.fn(() => new Promise((resolve) => (confirm = resolve))),
    });
    renderWithProviders(<><FreeCheckout /><LocationProbe /></>, { route: "/pagament" });
    fireEvent.click(screen.getByText("finalitza"));
    expect(screen.getByRole("button")).toBeDisabled();
    expect(screen.getByTestId("where")).toHaveTextContent("/pagament");
    confirm();
    await vi.waitFor(() =>
      expect(screen.getByTestId("where")).toHaveTextContent(
        '/resum-comanda {"freeOrder":true}',
      ),
    );
  });

  it("goes back to the review step, without a summary, if the order fails", async () => {
    const onRestart = vi.fn();
    setupMocks();
    useCartStore.setState({ checkoutPaymentCart: vi.fn().mockRejectedValue() });
    renderWithProviders(
      <><FreeCheckout onRestart={onRestart} /><LocationProbe /></>,
      { route: "/pagament" },
    );
    fireEvent.click(screen.getByText("finalitza"));
    await vi.waitFor(() => expect(onRestart).toHaveBeenCalled());
    expect(screen.getByTestId("where")).toHaveTextContent("/pagament");
  });
});
