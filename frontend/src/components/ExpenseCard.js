import React from 'react';
import { FiTrash2 } from 'react-icons/fi';
import { formatCurrency, formatDate, getCategoryEmoji } from '../utils/helpers';
import './ExpenseCard.css';

function ExpenseCard({ expense, onDelete, showDelete = false }) {
  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this expense?')) {
      onDelete(expense._id);
    }
  };

  return (
    <div className="expense-card">
      <div className="expense-card-header">
        <div className="expense-title">
          <span className="category-emoji">{getCategoryEmoji(expense.category)}</span>
          <div>
            <h4>{expense.title}</h4>
            <p className="expense-date">{formatDate(expense.date)}</p>
          </div>
        </div>
        {showDelete && (
          <button className="delete-btn" onClick={handleDelete} title="Delete">
            <FiTrash2 />
          </button>
        )}
      </div>

      <div className="expense-card-body">
        {expense.paidBy && (
          <div className="expense-info">
            <span className="label">Paid by:</span>
            <span className="value">{expense.paidBy.name}</span>
          </div>
        )}
        <div className="expense-info">
          <span className="label">Amount:</span>
          <span className="value amount">{formatCurrency(expense.amount)}</span>
        </div>
        {expense.category && (
          <div className="expense-info">
            <span className="label">Category:</span>
            <span className="value">{expense.category}</span>
          </div>
        )}
      </div>

      {expense.description && (
        <div className="expense-card-footer">
          <p className="description">{expense.description}</p>
        </div>
      )}
    </div>
  );
}

export default ExpenseCard;