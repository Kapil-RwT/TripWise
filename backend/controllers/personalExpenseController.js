const PersonalExpense = require('../models/PersonalExpense');

// @desc    Add personal expense
// @route   POST /api/personal-expenses
// @access  Private
const addPersonalExpense = async (req, res) => {
  try {
    const { title, amount, category, date, description } = req.body;

    if (!title || !amount || !category) {
      return res.status(400).json({ message: 'Title, amount, and category are required' });
    }

    const expense = await PersonalExpense.create({
      user: req.user._id,
      title,
      amount,
      category,
      date: date || Date.now(),
      description
    });

    res.status(201).json(expense);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all personal expenses for user
// @route   GET /api/personal-expenses
// @access  Private
const getPersonalExpenses = async (req, res) => {
  try {
    const { startDate, endDate, category } = req.query;

    let filter = { user: req.user._id };

    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }

    if (category) {
      filter.category = category;
    }

    const expenses = await PersonalExpense.find(filter).sort({ date: -1 });

    res.json(expenses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get personal expense analytics/insights
// @route   GET /api/personal-expenses/analytics
// @access  Private
const getExpenseAnalytics = async (req, res) => {
  try {
    const { year, month } = req.query;

    // Build date filter
    let dateFilter = {};
    if (year && month) {
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0, 23, 59, 59);
      dateFilter = { $gte: startDate, $lte: endDate };
    } else if (year) {
      const startDate = new Date(year, 0, 1);
      const endDate = new Date(year, 11, 31, 23, 59, 59);
      dateFilter = { $gte: startDate, $lte: endDate };
    }

    const matchFilter = {
      user: req.user._id,
      ...(Object.keys(dateFilter).length > 0 && { date: dateFilter })
    };

    // Category-wise spending
    const categoryWise = await PersonalExpense.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { total: -1 } }
    ]);

    // Monthly spending (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlySpending = await PersonalExpense.aggregate([
      {
        $match: {
          user: req.user._id,
          date: { $gte: sixMonthsAgo }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$date' },
            month: { $month: '$date' }
          },
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Total spending summary
    const totalResult = await PersonalExpense.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: null,
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      }
    ]);

    const total = totalResult.length > 0 ? totalResult[0].total : 0;
    const count = totalResult.length > 0 ? totalResult[0].count : 0;

    res.json({
      categoryWise,
      monthlySpending,
      total,
      count
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update personal expense
// @route   PUT /api/personal-expenses/:id
// @access  Private
const updatePersonalExpense = async (req, res) => {
  try {
    const expense = await PersonalExpense.findById(req.params.id);

    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    // Check ownership
    if (expense.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { title, amount, category, date, description } = req.body;

    expense.title = title || expense.title;
    expense.amount = amount || expense.amount;
    expense.category = category || expense.category;
    expense.date = date || expense.date;
    expense.description = description !== undefined ? description : expense.description;

    const updatedExpense = await expense.save();

    res.json(updatedExpense);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete personal expense
// @route   DELETE /api/personal-expenses/:id
// @access  Private
const deletePersonalExpense = async (req, res) => {
  try {
    const expense = await PersonalExpense.findById(req.params.id);

    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    // Check ownership
    if (expense.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await expense.deleteOne();

    res.json({ message: 'Expense deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  addPersonalExpense,
  getPersonalExpenses,
  getExpenseAnalytics,
  updatePersonalExpense,
  deletePersonalExpense
};
