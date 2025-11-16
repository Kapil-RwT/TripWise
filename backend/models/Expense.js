const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true
    },
    title: {
      type: String,
      required: [true, 'Please provide expense title'],
      trim: true,
      maxlength: 200
    },
    amount: {
      type: Number,
      required: [true, 'Please provide amount'],
      min: 0
    },
    category: {
      type: String,
      enum: ['Food', 'Travel', 'Shopping', 'Bills', 'Entertainment', 'Others'],
      default: 'Others'
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500
    },
    paidBy: {
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
      },
      name: String,
      email: String
    },
    // List of participants and their share amounts
    participants: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          required: true
        },
        name: String,
        email: String,
        share: {
          type: Number,
          required: true,
          min: 0
        }
      }
    ],
    splitType: {
      type: String,
      enum: ['equal', 'custom'],
      default: 'equal'
    },
    date: {
      type: Date,
      default: Date.now
    },
    createdAt: {
      type: Date,
      default: Date.now
    },
    updatedAt: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Expense', expenseSchema);