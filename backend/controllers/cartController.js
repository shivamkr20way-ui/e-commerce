const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Product = require('../models/Product');

// Find a customer's cart, or create an empty one.
async function findOrCreateCart(customerId) {
  let cart = await Cart.findOne({ customer: customerId });
  if (!cart) {
    cart = new Cart({ customer: customerId, items: [] });
    await cart.save();
  }
  return cart;
}

// Build the cart response and calculate its total from current product prices.
async function getCartDetails(cart) {
  const items = [];
  let totalPrice = 0;

  for (const cartItem of cart.items) {
    const product = await Product.findById(cartItem.product);
    if (product) {
      const itemTotal = Math.round(product.price * 100) * cartItem.quantity / 100;
      totalPrice += itemTotal;
      items.push({
        product: {
          id: product._id,
          name: product.name,
          description: product.description,
          price: product.price,
          category: product.category,
          stock: product.stock,
          imageUrl: product.imageUrl,
        },
        quantity: cartItem.quantity,
        subtotal: itemTotal,
      });
    }
  }

  totalPrice = Math.round(totalPrice * 100) / 100;
  return { id: cart._id, items, totalPrice };
}

// Return the signed-in customer's cart with its current total.
async function getCart(req, res) {
  try {
    const cart = await findOrCreateCart(req.user._id);
    return res.json({ cart: await getCartDetails(cart) });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

// Add a product to the cart or increase its existing quantity.
async function addItem(req, res) {
  try {
    const { productId, quantity } = req.body || {};
    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({ message: 'A valid product ID is required.' });
    }
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      return res.status(400).json({ message: 'Quantity must be a positive whole number.' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    const cart = await findOrCreateCart(req.user._id);
    const existingItem = cart.items.find(
      (item) => item.product.toString() === product._id.toString(),
    );
    const newQuantity = (existingItem ? existingItem.quantity : 0) + quantity;
    if (newQuantity > product.stock) {
      return res.status(409).json({ message: 'Requested quantity exceeds available stock.' });
    }

    if (existingItem) {
      existingItem.quantity = newQuantity;
    } else {
      cart.items.push({ product: product._id, quantity });
    }

    await cart.save();
    return res.json({ cart: await getCartDetails(cart) });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

// Set a cart item's quantity.
async function updateItem(req, res) {
  try {
    const { productId } = req.params;
    const { quantity } = req.body || {};
    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({ message: 'A valid product ID is required.' });
    }
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      return res.status(400).json({ message: 'Quantity must be a positive whole number.' });
    }

    const cart = await Cart.findOne({ customer: req.user._id });
    const product = await Product.findById(productId);
    if (!cart || !product) {
      return res.status(404).json({ message: 'Cart item not found.' });
    }

    const cartItem = cart.items.find(
      (item) => item.product.toString() === product._id.toString(),
    );
    if (!cartItem) {
      return res.status(404).json({ message: 'Cart item not found.' });
    }
    if (quantity > product.stock) {
      return res.status(409).json({ message: 'Requested quantity exceeds available stock.' });
    }

    cartItem.quantity = quantity;
    await cart.save();
    return res.json({ cart: await getCartDetails(cart) });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

// Remove a product from the customer's cart.
async function removeItem(req, res) {
  try {
    const { productId } = req.params;
    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({ message: 'A valid product ID is required.' });
    }

    const cart = await Cart.findOne({ customer: req.user._id });
    if (!cart) {
      return res.status(404).json({ message: 'Cart item not found.' });
    }

    const itemIndex = cart.items.findIndex(
      (item) => item.product.toString() === productId.toLowerCase(),
    );
    if (itemIndex === -1) {
      return res.status(404).json({ message: 'Cart item not found.' });
    }

    cart.items.splice(itemIndex, 1);
    await cart.save();
    return res.json({ cart: await getCartDetails(cart) });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

module.exports = { getCart, addItem, updateItem, removeItem };
