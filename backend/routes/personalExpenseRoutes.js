const express = require('express');
const router = express.Router();
const {
  addPersonalExpense,
  getPersonalExpenses,
  getExpenseAnalytics,
  updatePersonalExpense,
  deletePersonalExpense
} = require('../controllers/personalExpenseController');
const { protect } = require('../middleware/authMiddleware');

router.route('/')
  .post(protect, addPersonalExpense)
  .get(protect, getPersonalExpenses);

router.get('/analytics', protect, getExpenseAnalytics);

router.route('/:id')
  .put(protect, updatePersonalExpense)
  .delete(protect, deletePersonalExpense);

module.exports = router;
