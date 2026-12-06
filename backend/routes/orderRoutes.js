const express = require('express');
const {
  placeOrder,
  getOrders,
  getAllOrders,
  updateOrderStatus,
} = require('../controllers/orderController');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// Let customers place orders and view their own history.
router.post('/', requireRole('customer'), placeOrder);
router.get('/', requireRole('customer'), getOrders);
// Let administrators view and update orders.
router.get('/all', requireRole('admin'), getAllOrders);
router.patch('/:id/status', requireRole('admin'), updateOrderStatus);

module.exports = router;
