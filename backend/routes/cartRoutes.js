const express = require('express');
const { getCart, addItem, updateItem, removeItem } = require('../controllers/cartController');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate, requireRole('customer'));

// Show the customer's active cart.
router.get('/', getCart);
// Add, update, or remove a cart item.
router.post('/items', addItem);
router.patch('/items/:productId', updateItem);
router.delete('/items/:productId', removeItem);

module.exports = router;
