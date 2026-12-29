import axiosInstance from "../../axios";
import { API_URL } from "../../utils/constants";
import { mergeCartIds } from "../../utils/utils";

const addInCart = (id) => {
  //  Detected user on LS case
  const accessToken = localStorage.getItem("access");

  if (accessToken) {
    return axiosInstance
      .get(API_URL + "carts/current/", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("access")}`,
        },
      })
      .then((response) => {
        const cart_uuid = response?.data.id;
        localStorage.setItem("cart_id", cart_uuid);
        const cartItems = response.data.item_variant_ids;
        cartItems.push(id);

        return axiosInstance
          .patch(
            `${API_URL}carts/${cart_uuid}/`,
            { item_variant_ids: cartItems },
            {
              headers: {
                Authorization: `Bearer ${accessToken}`,
              },
            }
          )
          .then((response) => {
            return response?.data;
          });
      });
  } else {
    //  Not detected user on LS case
    //  Primer producto del carrito
    const cart_uuid = localStorage.getItem("cart_id");
    if (!cart_uuid) {
      return axiosInstance.post(`${API_URL}carts/`).then((response) => {
        localStorage.setItem("cart_id", response?.data.id);
        return axiosInstance
          .patch(`${API_URL}carts/${response?.data.id}/`, {
            item_variant_ids: [id],
          })
          .then((response) => {
            return response?.data;
          });
      });
    } else {
      //  No es primer producto del carrito
      return axiosInstance
        .get(`${API_URL}carts/${cart_uuid}/`)
        .then((response) => {
          const cartItems = response.data.item_variant_ids;
          cartItems.push(id);
          return axiosInstance
            .patch(`${API_URL}carts/${cart_uuid}/`, {
              item_variant_ids: cartItems,
            })
            .then((response) => {
              localStorage.setItem("cart_id", response?.data.id);
              return response?.data;
            });
        });
    }
  }
};

const removeItemCart = (id) => {
  const accessToken = localStorage.getItem("access");
  if (accessToken) {
    return axiosInstance
      .get(API_URL + "carts/current/", {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      })
      .then((response) => {
        const cartItems = response.data.item_variant_ids;
        const index = cartItems.indexOf(id);

        if (index > -1) {
          cartItems.splice(index, 1);
        }
        return axiosInstance
          .patch(
            `${API_URL}carts/current/`,
            { item_variant_ids: cartItems },
            {
              headers: {
                Authorization: `Bearer ${accessToken}`,
              },
            }
          )
          .then((response) => {
            localStorage.setItem("cart_id", response?.data.id);
            return response?.data;
          });
      });
    //  Not detected user on LS case
  } else {
    const cart_uuid = localStorage.getItem("cart_id");
    return axiosInstance
      .get(`${API_URL}carts/${cart_uuid}/`)
      .then((response) => {
        const cartItems = response.data.item_variant_ids;
        const index = cartItems.indexOf(id);
        if (index > -1) {
          cartItems.splice(index, 1);
        }
        return axiosInstance
          .patch(`${API_URL}carts/${cart_uuid}/`, {
            item_variant_ids: cartItems,
          })
          .then((response) => {
            localStorage.setItem("cart_id", response?.data.id);
            return response?.data;
          });
      });
  }
};

const checkoutCart = () => {
  return axiosInstance
    .get(`${API_URL}carts/current/checkout/`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("access")}` },
    })
    .then((response) => {
      return response?.data;
    });
};

const checkoutPaymentCart = (cartId) => {
  return axiosInstance
    .get(`${API_URL}carts/current/payment/?id=${cartId}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("access")}` },
    })
    .then((response) => {
      return response?.data;
    });
};

const deleteFullCart = () => {
  let cart_uuid = JSON.parse(localStorage.getItem("cart_id"));
  return axiosInstance.delete(`${API_URL}carts/${cart_uuid}`, {
    headers: {
      Authorization: `Bearer ${localStorage.getItem("access")}`,
    },
  });
};

const authHeaders = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("access")}` },
});

const saveCartId = (cart) => {
  localStorage.setItem("cart_id", cart?.id);
  return cart;
};

// El carrito de cart_id ya no existe o es de otro usuario.
const isUnavailableCart = (error) =>
  [401, 403, 404].includes(error.response?.status);

const getUserCart = async () => {
  const { data: current } = await axiosInstance.get(
    `${API_URL}carts/current/`,
    authHeaders(),
  );
  const cart_uuid = localStorage.getItem("cart_id");
  if (!cart_uuid || cart_uuid === current.id) return saveCartId(current);

  // Lo que añadió antes de entrar está en otro carrito: se juntan.
  let guest;
  try {
    guest = await axiosInstance.get(
      `${API_URL}carts/${cart_uuid}/`,
      authHeaders(),
    );
  } catch (error) {
    if (isUnavailableCart(error)) return saveCartId(current);
    throw error;
  }
  const { data: merged } = await axiosInstance.patch(
    `${API_URL}carts/current/`,
    {
      item_variant_ids: mergeCartIds(
        current.item_variant_ids,
        guest.data.item_variant_ids,
      ),
    },
    authHeaders(),
  );
  return saveCartId(merged);
};

const getCart = () => {
  if (localStorage.getItem("access")) {
    return getUserCart().catch((error) => {
      // La sesión ha caducado por el camino: es un invitado sin carrito.
      if (!localStorage.getItem("access")) return {};
      throw error;
    });
  }
  const cart_uuid = localStorage.getItem("cart_id");
  if (!cart_uuid) return Promise.resolve({});
  return axiosInstance
    .get(`${API_URL}carts/${cart_uuid}/`)
    .then((response) => saveCartId(response?.data))
    .catch((error) => {
      // Con un fallo temporal se conserva para la próxima carga.
      if (isUnavailableCart(error)) localStorage.removeItem("cart_id");
      return {};
    });
};

const deleteCartAfterSuccesfullCheckout = () => {
  return axiosInstance
    .delete(`${API_URL}carts/current/`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("access")}`,
      },
    })
    .then((response) => {
      localStorage.removeItem("cart_id");
      return response?.data;
    });
};

// PATCH y no POST: un POST crea otro carrito y borra este, con su método de
// entrega y su dirección.
const applyDiscount = (discountCode) => {
  return axiosInstance
    .patch(
      `${API_URL}carts/current/`,
      { discount_code: discountCode },
      authHeaders(),
    )
    .then((response) => response?.data);
};

const setDeliveryMethod = (payload) => {
  return axiosInstance
    .patch(`${API_URL}carts/current/`, payload, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("access")}`,
      },
    })
    .then((response) => {
      return response?.data;
    });
};

export default {
  addInCart,
  deleteFullCart,
  removeItemCart,
  checkoutCart,
  checkoutPaymentCart,
  getCart,
  deleteCartAfterSuccesfullCheckout,
  applyDiscount,
  setDeliveryMethod,
};
