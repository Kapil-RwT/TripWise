const express = require('express');
const router = express.Router();

const {
  createGroup,
  getGroups,
  getGroupById,
  addMember,
  getMyBalances,
  simplifyDebts
} = require('../controllers/groupController');

const { protect } = require('../middleware/authMiddleware');

// Get all groups where user is a member
router.get('/', protect, getGroups);

// Create new group
router.post('/', protect, createGroup);

// Get single group by ID
router.get('/:id', protect, getGroupById);

// Add member to group
router.post('/:id/members', protect, addMember);

// Get my balance row for this group
router.get('/:id/my-balances', protect, getMyBalances);

// Simplify debts
router.get('/:id/simplify', protect, simplifyDebts);

module.exports = router;