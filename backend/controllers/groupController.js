const Group = require('../models/Group');
const User = require('../models/User');

// Helper function to initialize balance matrix
const initializeBalanceMatrix = (members) => {
  const userIds = members.map(m => m.user || m._id);

  return userIds.map(userId => ({
    userId,
    balances: userIds
      .filter(u => u.toString() !== userId.toString())
      .map(creditorId => ({
        creditorUserId: creditorId,
        amount: 0
      }))
  }));
};

// @desc    Create a new group
// @route   POST /api/groups
// @access  Private
const createGroup = async (req, res) => {
  try {
    const { name, purpose, memberEmails } = req.body;

    if (!name || name.trim() === '') {
      return res.status(400).json({ message: 'Group name is required' });
    }

    // Get creator details
    const creator = await User.findById(req.user._id);

    // Initialize members with creator
    let members = [
      {
        user: req.user._id,
        name: creator.name,
        email: creator.email,
        joinedAt: Date.now()
      }
    ];

    // Add additional members by email
    if (memberEmails && Array.isArray(memberEmails) && memberEmails.length > 0) {
      const validEmails = memberEmails
        .map(e => e.trim())
        .filter(e => e && e !== creator.email);

      for (const email of validEmails) {
        const user = await User.findOne({ email });
        if (user) {
          // Check if already added
          const exists = members.some(m => m.user.toString() === user._id.toString());
          if (!exists) {
            members.push({
              user: user._id,
              name: user.name,
              email: user.email,
              joinedAt: Date.now()
            });
          }
        }
      }
    }

    // Initialize balance matrix for all members
    const balanceMatrix = initializeBalanceMatrix(members);

    const group = await Group.create({
      name,
      purpose: purpose || '',
      createdBy: req.user._id,
      members,
      balanceMatrix,
      expenses: []
    });

    const populatedGroup = await Group.findById(group._id)
      .populate('createdBy', 'name email')
      .populate('members.user', 'name email')
      .populate('expenses');

    res.status(201).json(populatedGroup);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all groups where user is a member (NOT just creator)
// @route   GET /api/groups
// @access  Private
const getGroups = async (req, res) => {
  try {
    // Find all groups where the user is in the members array
    const groups = await Group.find({
      'members.user': req.user._id
    })
      .populate('createdBy', 'name email')
      .populate('members.user', 'name email')
      .populate('expenses')
      .sort({ createdAt: -1 });

    res.json(groups);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single group details
// @route   GET /api/groups/:id
// @access  Private
const getGroupById = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('members.user', 'name email')
      .populate('expenses');

    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    // Check if user is a member
    const isMember = group.members.some(
      member => member.user._id.toString() === req.user._id.toString()
    );

    if (!isMember) {
      return res.status(403).json({ message: 'Access denied. You are not a member of this group.' });
    }

    res.json(group);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add member to group
// @route   POST /api/groups/:id/members
// @access  Private
const addMember = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || email.trim() === '') {
      return res.status(400).json({ message: 'Email is required' });
    }

    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    // Check if user is a member (any member can add others)
    const isMember = group.members.some(
      member => member.user.toString() === req.user._id.toString()
    );

    if (!isMember) {
      return res.status(403).json({ message: 'Access denied. Only group members can add new members.' });
    }

    // Find user by email
    const newUser = await User.findOne({ email: email.trim() });

    if (!newUser) {
      return res.status(404).json({ message: 'User with that email not found' });
    }

    // Check if already a member
    const alreadyMember = group.members.some(
      m => m.user.toString() === newUser._id.toString()
    );

    if (alreadyMember) {
      return res.status(400).json({ message: 'User is already a member of this group' });
    }

    // Add new member
    group.members.push({
      user: newUser._id,
      name: newUser.name,
      email: newUser.email,
      joinedAt: Date.now()
    });

    // Update balance matrix to include new member
    const allMemberIds = group.members.map(m => m.user);

    group.balanceMatrix = allMemberIds.map(userId => {
      const existingEntry = group.balanceMatrix.find(
        entry => entry.userId.toString() === userId.toString()
      );

      if (existingEntry) {
        // Add balances for new members
        const newCreditors = allMemberIds.filter(
          id => id.toString() !== userId.toString() &&
            !existingEntry.balances.some(b => b.creditorUserId.toString() === id.toString())
        );

        newCreditors.forEach(creditorId => {
          existingEntry.balances.push({
            creditorUserId: creditorId,
            amount: 0
          });
        });

        return existingEntry;
      } else {
        // New member entry
        return {
          userId,
          balances: allMemberIds
            .filter(id => id.toString() !== userId.toString())
            .map(creditorId => ({
              creditorUserId: creditorId,
              amount: 0
            }))
        };
      }
    });

    await group.save();

    const updatedGroup = await Group.findById(group._id)
      .populate('createdBy', 'name email')
      .populate('members.user', 'name email')
      .populate('expenses');

    res.json(updatedGroup);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get balance matrix row for logged-in user
// @route   GET /api/groups/:id/my-balances
// @access  Private
const getMyBalances = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id)
      .populate('members.user', 'name email')
      .populate('balanceMatrix.userId', 'name email')
      .populate('balanceMatrix.balances.creditorUserId', 'name email');

    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    // Check if user is a member
    const isMember = group.members.some(
      member => member.user._id.toString() === req.user._id.toString()
    );

    if (!isMember) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Get only the logged-in user's balance row
    const myBalanceRow = group.balanceMatrix.find(
      row => row.userId._id.toString() === req.user._id.toString()
    );

    if (!myBalanceRow) {
      return res.status(404).json({ message: 'Balance matrix entry not found' });
    }

    // Format response: show who I owe and who owes me
    const balanceDetails = myBalanceRow.balances.map(balance => {
      const creditor = group.members.find(
        m => m.user._id.toString() === balance.creditorUserId._id.toString()
      );

      return {
        userId: balance.creditorUserId._id,
        name: balance.creditorUserId.name,
        email: balance.creditorUserId.email,
        amount: balance.amount,
        status: balance.amount > 0 ? 'OWES_ME' : balance.amount < 0 ? 'I_OWE' : 'SETTLED'
      };
    });

    res.json({
      groupId: group._id,
      groupName: group.name,
      myId: req.user._id,
      balances: balanceDetails,
      totalIOwed: balanceDetails
        .filter(b => b.amount < 0)
        .reduce((sum, b) => sum + Math.abs(b.amount), 0),
      totalOwedToMe: balanceDetails
        .filter(b => b.amount > 0)
        .reduce((sum, b) => sum + b.amount, 0)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Simplify debts in group
// @route   GET /api/groups/:id/simplify
// @access  Private
const simplifyDebts = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id)
      .populate('members.user', 'name email')
      .populate('balanceMatrix.userId', 'name email')
      .populate('balanceMatrix.balances.creditorUserId', 'name email');

    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    // Check if user is a member
    const isMember = group.members.some(
      member => member.user._id.toString() === req.user._id.toString()
    );

    if (!isMember) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Get all members
    const memberIds = group.members.map(m => m.user._id.toString());

    // Calculate net balance for each member
    const balances = {};
    memberIds.forEach(id => {
      balances[id] = 0;
    });

    // Go through all rows and sum up
    group.balanceMatrix.forEach(row => {
      const userId = row.userId._id.toString();
      row.balances.forEach(balance => {
        const creditorId = balance.creditorUserId._id.toString();
        // If I (userId) owe creditorId positive amount
        balances[userId] -= balance.amount;
        balances[creditorId] += balance.amount;
      });
    });

    // Greedy settlement algorithm
    const transactions = [];
    const creditors = [];
    const debtors = [];

    Object.entries(balances).forEach(([userId, balance]) => {
      if (balance > 0.01) {
        creditors.push({
          userId,
          amount: balance,
          user: group.members.find(m => m.user._id.toString() === userId)
        });
      } else if (balance < -0.01) {
        debtors.push({
          userId,
          amount: -balance,
          user: group.members.find(m => m.user._id.toString() === userId)
        });
      }
    });

    // Match creditors with debtors
    let i = 0, j = 0;
    while (i < creditors.length && j < debtors.length) {
      const minAmount = Math.min(creditors[i].amount, debtors[j].amount);

      transactions.push({
        from: {
          userId: debtors[j].userId,
          name: debtors[j].user.user.name,
          email: debtors[j].user.user.email
        },
        to: {
          userId: creditors[i].userId,
          name: creditors[i].user.user.name,
          email: creditors[i].user.user.email
        },
        amount: parseFloat(minAmount.toFixed(2))
      });

      creditors[i].amount -= minAmount;
      debtors[j].amount -= minAmount;

      if (creditors[i].amount < 0.01) i++;
      if (debtors[j].amount < 0.01) j++;
    }

    res.json({
      transactions,
      message: `Simplified to ${transactions.length} transaction(s)`
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createGroup,
  getGroups,
  getGroupById,
  addMember,
  getMyBalances,
  simplifyDebts
};