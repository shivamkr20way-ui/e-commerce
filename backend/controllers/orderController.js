const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Product = require('../models/Product');

const orderStatuses = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

// Place an order from the active cart and reduce stock in one transaction.
async function placeOrder(req, res) {
  let session;

  try {
    session = await mongoose.startSession();
    let order;

    await session.withTransaction(async () => {
      const cart = await Cart.findOne({ customer: req.user._id }).session(session);
      if (!cart || cart.items.length === 0) {
        const error = new Error('Your cart is empty.');
        error.status = 400;
        throw error;
      }

      const orderItems = [];
      let totalCents = 0;

      for (const cartItem of cart.items) {
        const product = await Product.findById(cartItem.product).session(session);
        if (!product) {
          const error = new Error('A product in your cart is no longer available.');
          error.status = 409;
          throw error;
        }
        if (product.stock < cartItem.quantity) {
          const error = new Error(`Insufficient stock for "${product.name}".`);
          error.status = 409;
          throw error;
        }

        product.stock -= cartItem.quantity;
        await product.save({ session });

        const priceCents = Math.round(product.price * 100);
        totalCents += priceCents * cartItem.quantity;
        orderItems.push({
          product: product._id,
          name: product.name,
          imageUrl: product.imageUrl,
          price: priceCents / 100,
          quantity: cartItem.quantity,
        });
      }

      order = new Order({
        customerId: req.user._id,
        orderItems,
        totalAmount: totalCents / 100,
        orderStatus: 'Pending',
      });
      await order.save({ session });

      cart.items = [];
      await cart.save({ session });
    });

    return res.status(201).json({ order });
  } catch (error) {
    if (
      error.code === 20 ||
      /transaction numbers are only allowed|replica set|mongos/i.test(error.message)
    ) {
      return res.status(503).json({
        message: 'Checkout requires MongoDB to run as a replica set. Configure a replica set and retry.',
      });
    }
    return res.status(error.status || 500).json({ message: error.message });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
}

// Return order history for the signed-in customer.
async function getOrders(req, res) {
  try {
    const orders = await Order.find({ customerId: req.user._id }).sort({ createdAt: -1 });
    return res.json({ orders });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

// Return all orders for an administrator.
async function getAllOrders(req, res) {
  try {
    const orders = await Order.find()
      .populate('customerId', 'name email')
      .sort({ createdAt: -1 });
    return res.json({ orders });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

// Change an order's status.
async function updateOrderStatus(req, res) {
  try {
    const { orderStatus } = req.body || {};
    if (!orderStatuses.includes(orderStatus)) {
      return res.status(400).json({
        message: `Order status must be one of: ${orderStatuses.join(', ')}.`,
      });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    order.orderStatus = orderStatus;
    await order.save();
    return res.json({ order });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

module.exports = { placeOrder, getOrders, getAllOrders, updateOrderStatus };
