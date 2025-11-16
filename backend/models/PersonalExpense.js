const mongoose = require('mongoose');

const personalExpenseSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: [true, 'Expense title is required'],
    trim: true
  },
  amount: {
    type: Number,
    required: [true, 'Amount is required'],
    min: 0
  },
  category: {
    type: String,
    required: true,
    enum: ['Food', 'Travel', 'Shopping', 'Bills', 'Entertainment', 'Others'],
    default: 'Others'
  },
  date: {
    type: Date,
    default: Date.now,
    required: true
  },
  description: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

// Index for faster queries
personalExpenseSchema.index({ user: 1, date: -1 });
personalExpenseSchema.index({ user: 1, category: 1 });

module.exports = mongoose.model('PersonalExpense', personalExpenseSchema);
