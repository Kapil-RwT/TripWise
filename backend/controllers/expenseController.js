const Expense = require('../models/Expense');
const Group = require('../models/Group');

// Helper function to update balance matrix
const updateBalanceMatrix = async (groupId, payerId, participants, amount) => {
  try {
    const group = await Group.findById(groupId);

    if (!group) {
      throw new Error('Group not found');
    }

    // Calculate per-person share
    const perPersonShare = amount / participants.length;

    // Update balance matrix
    // For each participant (except payer)
    participants.forEach(participantId => {
      if (participantId.toString() !== payerId.toString()) {
        // Find payer's balance row
        const payerRow = group.balanceMatrix.find(
          row => row.userId.toString() === payerId.toString()
        );

        if (payerRow) {
          // Find the balance entry for this participant
          const balanceEntry = payerRow.balances.find(
            b => b.creditorUserId.toString() === participantId.toString()
          );

          if (balanceEntry) {
            // Payer receives money: balanceEntry increases
            balanceEntry.amount += perPersonShare;
          }
        }

        // Find participant's balance row
        const participantRow = group.balanceMatrix.find(
          row => row.userId.toString() === participantId.toString()
        );

        if (participantRow) {
          // Find the balance entry for the payer
          const balanceEntry = participantRow.balances.find(
            b => b.creditorUserId.toString() === payerId.toString()
          );

          if (balanceEntry) {
            // Participant owes money: balanceEntry becomes more negative
            balanceEntry.amount -= perPersonShare;
          }
        }
      }
    });

    await group.save();
  } catch (error) {
    console.error('Error updating balance matrix:', error);
    throw error;
  }
};

// @desc    Add expense to group (ALL MEMBERS can add)
// @route   POST /api/expenses/groups/:groupId
// @access  Private
const addExpense = async (req, res) => {
  try {
    const { title, amount, category, participants, splitType, date, description } = req.body;
    const groupId = req.params.groupId;

    if (!title || !amount) {
      return res.status(400).json({ message: 'Title and amount are required' });
    }

    const group = await Group.findById(groupId);

    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    // Check if user is a member (ANY member can add expense)
    const isMember = group.members.some(
      member => member.user.toString() === req.user._id.toString()
    );

    if (!isMember) {
      return res.status(403).json({ message: 'Access denied. You must be a group member to add expenses.' });
    }

    // Calculate shares
    let participantShares = [];

    if (splitType === 'equal') {
      const shareAmount = amount / (participants?.length || group.members.length);
      const participantsList = participants?.length
        ? participants
        : group.members.map(m => m.user.toString());

      participantShares = participantsList.map(userId => {
        const member = group.members.find(m => m.user.toString() === userId);
        return {
          user: userId,
          name: member?.name,
          email: member?.email,
          share: parseFloat(shareAmount.toFixed(2))
        };
      });
    } else if (splitType === 'custom' && participants) {
      participantShares = participants.map(p => {
        const member = group.members.find(m => m.user.toString() === p.userId);
        return {
          user: p.userId,
          name: member?.name,
          email: member?.email,
          share: p.share
        };
      });
    }

    const payer = group.members.find(m => m.user.toString() === req.user._id.toString());

    const expense = await Expense.create({
      group: groupId,
      title,
      amount,
      category: category || 'Others',
      paidBy: {
        user: req.user._id,
        name: payer.name,
        email: payer.email
      },
      participants: participantShares,
      splitType: splitType || 'equal',
      date: date || Date.now(),
      description
    });

    // Add expense to group
    await Group.findByIdAndUpdate(groupId, {
      $push: { expenses: expense._id }
    });

    // Update balance matrix with new expense
    const participantIds = participantShares.map(p => p.user);
    await updateBalanceMatrix(groupId, req.user._id.toString(), participantIds, amount);

    const populatedExpense = await Expense.findById(expense._id)
      .populate('paidBy.user', 'name email')
      .populate('participants.user', 'name email');

    res.status(201).json(populatedExpense);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all expenses for a group (ANY member can view)
// @route   GET /api/expenses/groups/:groupId
// @access  Private
const getGroupExpenses = async (req, res) => {
  try {
    const groupId = req.params.groupId;

    const group = await Group.findById(groupId);

    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    // Check if user is a member
    const isMember = group.members.some(
      member => member.user.toString() === req.user._id.toString()
    );

    if (!isMember) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const expenses = await Expense.find({ group: groupId })
      .populate('paidBy.user', 'name email')
      .populate('participants.user', 'name email')
      .sort({ date: -1 });

    res.json(expenses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single expense
// @route   GET /api/expenses/:id
// @access  Private
const getExpenseById = async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id)
      .populate('paidBy.user', 'name email')
      .populate('participants.user', 'name email')
      .populate('group', 'name members');

    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    // Check if user is member of group
    const group = await Group.findById(expense.group._id);
    const isMember = group.members.some(
      member => member.user.toString() === req.user._id.toString()
    );

    if (!isMember) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(expense);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete expense (only payer or group members can delete)
// @route   DELETE /api/expenses/:id
// @access  Private
const deleteExpense = async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id);

    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    // Only the payer can delete
    if (expense.paidBy.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the payer can delete this expense' });
    }

    const group = await Group.findById(expense.group);

    // Reverse the balance matrix update
    const participantIds = expense.participants.map(p => p.user);
    const perPersonShare = expense.amount / expense.participants.length;

    // Reverse the update: subtract instead of add
    participantIds.forEach(participantId => {
      if (participantId.toString() !== expense.paidBy.user.toString()) {
        const payerRow = group.balanceMatrix.find(
          row => row.userId.toString() === expense.paidBy.user.toString()
        );

        if (payerRow) {
          const balanceEntry = payerRow.balances.find(
            b => b.creditorUserId.toString() === participantId.toString()
          );

          if (balanceEntry) {
            balanceEntry.amount -= perPersonShare;
          }
        }

        const participantRow = group.balanceMatrix.find(
          row => row.userId.toString() === participantId.toString()
        );

        if (participantRow) {
          const balanceEntry = participantRow.balances.find(
            b => b.creditorUserId.toString() === expense.paidBy.user.toString()
          );

          if (balanceEntry) {
            balanceEntry.amount += perPersonShare;
          }
        }
      }
    });

    await group.save();

    // Remove from group
    await Group.findByIdAndUpdate(expense.group, {
      $pull: { expenses: expense._id }
    });

    await expense.deleteOne();

    res.json({ message: 'Expense deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  addExpense,
  getGroupExpenses,
  getExpenseById,
  deleteExpense
};