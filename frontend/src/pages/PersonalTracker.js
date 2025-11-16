import React, { useState, useEffect } from 'react';
import { FiPlus, FiFilter } from 'react-icons/fi';
import api from '../utils/api';
import ExpenseCard from '../components/ExpenseCard';
import ExpenseChart from '../components/ExpenseChart';
import Modal from '../components/Modal';
import Alert from '../components/Alert';
import Loading from '../components/Loading';
import { formatCurrency } from '../utils/helpers';
import './PersonalTracker.css';

function PersonalTracker() {
  const [expenses, setExpenses] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [alert, setAlert] = useState({ type: '', message: '' });
  const [filters, setFilters] = useState({
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
    category: '',
  });
  const [formData, setFormData] = useState({
    title: '',
    amount: '',
    category: 'Food',
    date: new Date().toISOString().split('T')[0],
    description: '',
  });

  useEffect(() => {
    fetchExpenses();
    fetchAnalytics();
  }, [filters]);

  const fetchExpenses = async () => {
    try {
      const params = {};
      if (filters.category) params.category = filters.category;

      const response = await api.get('/personal-expenses', { params });
      setExpenses(response.data);
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to fetch expenses';
      setAlert({ type: 'error', message });
    }
  };

  const fetchAnalytics = async () => {
    try {
      const response = await api.get('/personal-expenses/analytics', {
        params: {
          year: filters.year,
          month: filters.month,
        },
      });
      setAnalytics(response.data);
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to fetch analytics';
      setAlert({ type: 'error', message });
    } finally {
      setLoading(false);
    }
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();

    if (!formData.title.trim() || !formData.amount) {
      setAlert({ type: 'error', message: 'Please fill in all required fields' });
      return;
    }

    try {
      await api.post('/personal-expenses', {
        title: formData.title,
        amount: parseFloat(formData.amount),
        category: formData.category,
        date: new Date(formData.date),
        description: formData.description,
      });

      setFormData({
        title: '',
        amount: '',
        category: 'Food',
        date: new Date().toISOString().split('T')[0],
        description: '',
      });
      setShowModal(false);
      setAlert({ type: 'success', message: 'Expense added successfully!' });
      fetchExpenses();
      fetchAnalytics();
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to add expense';
      setAlert({ type: 'error', message });
    }
  };

  const handleDeleteExpense = async (expenseId) => {
    try {
      await api.delete(`/personal-expenses/${expenseId}`);
      setAlert({ type: 'success', message: 'Expense deleted successfully!' });
      fetchExpenses();
      fetchAnalytics();
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to delete expense';
      setAlert({ type: 'error', message });
    }
  };

  if (loading) {
    return <Loading message="Loading personal tracker..." />;
  }

  return (
    <div className="container">
      <div className="personal-tracker">
        <div className="tracker-header">
          <h1>📊 Personal Expense Tracker</h1>
          <button className="btn-primary" onClick={() => setShowModal(true)}>
            <FiPlus /> Add Expense
          </button>
        </div>

        <Alert
          type={alert.type}
          message={alert.message}
          onClose={() => setAlert({ type: '', message: '' })}
        />

        {analytics && (
          <div className="analytics-section">
            <div className="stats-grid">
              <div className="stat-card">
                <h3>Total Spent</h3>
                <p className="stat-value">{formatCurrency(analytics.total || 0)}</p>
                <p className="stat-count">{analytics.count} transactions</p>
              </div>
            </div>

            {analytics.categoryWise && analytics.categoryWise.length > 0 && (
              <ExpenseChart
                chartType="pie"
                data={analytics.categoryWise}
                title="Spending by Category"
              />
            )}

            {analytics.monthlySpending && analytics.monthlySpending.length > 0 && (
              <ExpenseChart
                chartType="bar"
                data={analytics.monthlySpending}
                title="Monthly Spending Trends"
              />
            )}
          </div>
        )}

        <div className="expenses-section">
          <div className="section-header">
            <h2>💰 Expenses</h2>
            <div className="filters">
              <select
                value={filters.category}
                onChange={(e) => setFilters({ ...filters, category: e.target.value })}
              >
                <option value="">All Categories</option>
                <option value="Food">Food</option>
                <option value="Travel">Travel</option>
                <option value="Shopping">Shopping</option>
                <option value="Bills">Bills</option>
                <option value="Entertainment">Entertainment</option>
                <option value="Others">Others</option>
              </select>
            </div>
          </div>

          {expenses.length === 0 ? (
            <div className="empty-state">No expenses found</div>
          ) : (
            <div className="expenses-list">
              {expenses.map((expense) => (
                <ExpenseCard
                  key={expense._id}
                  expense={expense}
                  onDelete={handleDeleteExpense}
                  showDelete={true}
                />
              ))}
            </div>
          )}
        </div>

        <Modal
          isOpen={showModal}
          title="Add Personal Expense"
          onClose={() => setShowModal(false)}
        >
          <form onSubmit={handleAddExpense} className="expense-form">
            <div className="form-group">
              <label>Title *</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g., Grocery shopping"
                required
              />
            </div>

            <div className="form-group">
              <label>Amount *</label>
              <input
                type="number"
                step="0.01"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                placeholder="0.00"
                required
              />
            </div>

            <div className="form-group">
              <label>Category *</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                required
              >
                <option>Food</option>
                <option>Travel</option>
                <option>Shopping</option>
                <option>Bills</option>
                <option>Entertainment</option>
                <option>Others</option>
              </select>
            </div>

            <div className="form-group">
              <label>Date *</label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Add a note (optional)"
                rows="3"
              />
            </div>

            <button type="submit" className="btn-primary">
              Add Expense
            </button>
          </form>
        </Modal>
      </div>
    </div>
  );
}

export default PersonalTracker;