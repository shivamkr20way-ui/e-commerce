import api from './api.js';

export async function getCustomerOrders() {
  const response = await api.get('/orders');
  return response.data.orders;
}

export async function getAllOrders() {
  const response = await api.get('/orders/all');
  return response.data.orders;
}

export async function placeOrder() {
  const response = await api.post('/orders');
  return response.data.order;
}

export async function updateOrderStatus(orderId, orderStatus) {
  const response = await api.patch(`/orders/${orderId}/status`, { orderStatus });
  return response.data.order;
}
