const express = require('express');
const router = express.Router();

const {
  addExpense,
  getGroupExpenses,
  getExpenseById,
  deleteExpense
} = require('../controllers/expenseController');

const { protect } = require('../middleware/authMiddleware');

// Get all expenses for a group (ANY member can view)
router.get('/groups/:groupId', protect, getGroupExpenses);

// Add expense to group (ANY member can add)
router.post('/groups/:groupId', protect, addExpense);

// Get single expense
router.get('/:id', protect, getExpenseById);

// Delete expense (only payer)
router.delete('/:id', protect, deleteExpense);

module.exports = router;