const mongoose = require('mongoose');

const groupSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide a group name'],
      trim: true,
      maxlength: 100
    },
    purpose: {
      type: String,
      trim: true,
      maxlength: 500
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    members: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          required: true
        },
        name: String,
        email: String,
        joinedAt: {
          type: Date,
          default: Date.now
        }
      }
    ],
    expenses: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Expense'
      }
    ],
    // N×N Balance Matrix
    // balanceMatrix[i][j] = how much user i owes user j
    // Each element contains:
    // {
    //   userId: ObjectId,
    //   amount: Number
    // }
    balanceMatrix: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          required: true
        },
        balances: [
          {
            creditorUserId: {
              type: mongoose.Schema.Types.ObjectId,
              ref: 'User',
              required: true
            },
            amount: {
              type: Number,
              default: 0
            }
          }
        ]
      }
    ],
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

module.exports = mongoose.model('Group', groupSchema);