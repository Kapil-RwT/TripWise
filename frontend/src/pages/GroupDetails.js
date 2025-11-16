import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { FiPlus, FiArrowDown, FiArrowUp } from 'react-icons/fi';
import api from '../utils/api';
import ExpenseCard from '../components/ExpenseCard';
import Modal from '../components/Modal';
import Alert from '../components/Alert';
import Loading from '../components/Loading';
import { formatCurrency, getBalanceColor, getBalanceText } from '../utils/helpers';
import './GroupDetails.css';

function GroupDetails() {
  const { groupId } = useParams();
  const [group, setGroup] = useState(null);
  const [myBalances, setMyBalances] = useState(null);
  const [debts, setDebts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showDebtsModal, setShowDebtsModal] = useState(false);
  const [alert, setAlert] = useState({ type: '', message: '' });
  const [expenseForm, setExpenseForm] = useState({
    title: '',
    amount: '',
    category: 'Food',
    description: '',
  });

  useEffect(() => {
    fetchGroupDetails();
    fetchMyBalances();
  }, [groupId]);

  const fetchGroupDetails = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/groups/${groupId}`);
      setGroup(response.data);
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to fetch group details';
      setAlert({ type: 'error', message });
    } finally {
      setLoading(false);
    }
  };

  const fetchMyBalances = async () => {
    try {
      const response = await api.get(`/groups/${groupId}/my-balances`);
      setMyBalances(response.data);
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to fetch balances';
      setAlert({ type: 'error', message });
    }
  };

  const handleExpenseSubmit = async (e) => {
    e.preventDefault();

    if (!expenseForm.title.trim() || !expenseForm.amount) {
      setAlert({ type: 'error', message: 'Please fill in all required fields' });
      return;
    }

    try {
      // Get all group members for equal split
      const participantIds = group.members.map(m => m.user._id);

      await api.post(`/expenses/groups/${groupId}`, {
        title: expenseForm.title,
        amount: parseFloat(expenseForm.amount),
        category: expenseForm.category,
        description: expenseForm.description,
        splitType: 'equal',
        participants: participantIds,
      });

      setExpenseForm({ title: '', amount: '', category: 'Food', description: '' });
      setShowExpenseModal(false);
      setAlert({ type: 'success', message: 'Expense added successfully!' });

      // Refresh data
      fetchGroupDetails();
      fetchMyBalances();
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to add expense';
      setAlert({ type: 'error', message });
    }
  };

  const handleSimplifyDebts = async () => {
    try {
      const response = await api.get(`/groups/${groupId}/simplify`);
      setDebts(response.data.transactions || []);
      setShowDebtsModal(true);
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to simplify debts';
      setAlert({ type: 'error', message });
    }
  };

  const handleDeleteExpense = async (expenseId) => {
    try {
      await api.delete(`/expenses/${expenseId}`);
      setAlert({ type: 'success', message: 'Expense deleted successfully!' });
      fetchGroupDetails();
      fetchMyBalances();
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to delete expense';
      setAlert({ type: 'error', message });
    }
  };

  if (loading) {
    return <Loading message="Loading group details..." />;
  }

  if (!group) {
    return <div className="container"><p>Group not found</p></div>;
  }

  return (
    <div className="container">
      <div className="group-details">
        <div className="group-header">
          <h1>{group.name}</h1>
          <p>{group.purpose || 'No description'}</p>
        </div>

        <Alert
          type={alert.type}
          message={alert.message}
          onClose={() => setAlert({ type: '', message: '' })}
        />

        <div className="group-tabs">
          <div className="tab-content">

            {/* MY BALANCES SECTION - Shows how much user owes/is owed by each member */}
            <div className="section">
              <div className="section-header">
                <h2>💰 My Balances</h2>
                <button className="btn-primary" onClick={handleSimplifyDebts}>
                  Simplify Debts
                </button>
              </div>

              {myBalances && myBalances.balances.length > 0 ? (
                <div className="balances-grid">
                  {myBalances.balances.map((balance) => (
                    <div key={balance.userId} className="balance-card">
                      <div className="balance-info">
                        <h4>{balance.name}</h4>
                        <p className="balance-email">{balance.email}</p>
                      </div>
                      <div className="balance-status">
                        {balance.status === 'OWES_ME' && (
                          <>
                            <span style={{ color: '#10b981' }}>Owes me</span>
                            <span className="balance-amount" style={{ color: '#10b981' }}>
                              {formatCurrency(balance.amount)}
                            </span>
                          </>
                        )}
                        {balance.status === 'I_OWE' && (
                          <>
                            <span style={{ color: '#ef4444' }}>I owe</span>
                            <span className="balance-amount" style={{ color: '#ef4444' }}>
                              {formatCurrency(Math.abs(balance.amount))}
                            </span>
                          </>
                        )}
                        {balance.status === 'SETTLED' && (
                          <span style={{ color: '#6b7280' }}>Settled</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">All balances settled! 🎉</div>
              )}

              {myBalances && (
                <div className="balance-summary">
                  <div className="summary-item">
                    <span>Total I Owe:</span>
                    <strong style={{ color: '#ef4444' }}>
                      {formatCurrency(myBalances.totalIOwed)}
                    </strong>
                  </div>
                  <div className="summary-item">
                    <span>Total Owed to Me:</span>
                    <strong style={{ color: '#10b981' }}>
                      {formatCurrency(myBalances.totalOwedToMe)}
                    </strong>
                  </div>
                </div>
              )}
            </div>

            {/* EXPENSES SECTION */}
            <div className="section">
              <div className="section-header">
                <h2>📊 Expenses</h2>
                <button className="btn-primary" onClick={() => setShowExpenseModal(true)}>
                  <FiPlus /> Add Expense
                </button>
              </div>

              {group.expenses && group.expenses.length > 0 ? (
                <div className="expenses-list">
                  {group.expenses.map((expense) => (
                    <ExpenseCard
                      key={expense._id}
                      expense={expense}
                      onDelete={handleDeleteExpense}
                      showDelete={true}
                    />
                  ))}
                </div>
              ) : (
                <div className="empty-state">No expenses yet</div>
              )}
            </div>

            {/* GROUP MEMBERS SECTION */}
            <div className="section">
              <h2>👥 Group Members ({group.members.length})</h2>
              <div className="members-list">
                {group.members.map((member) => (
                  <div key={member.user._id} className="member-item">
                    <div className="member-avatar">
                      {member.user.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="member-info">
                      <p className="member-name">{member.user.name}</p>
                      <p className="member-email">{member.user.email}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ADD EXPENSE MODAL */}
        <Modal
          isOpen={showExpenseModal}
          title="Add Expense"
          onClose={() => setShowExpenseModal(false)}
        >
          <form onSubmit={handleExpenseSubmit} className="expense-form">
            <div className="form-group">
              <label>Title *</label>
              <input
                type="text"
                value={expenseForm.title}
                onChange={(e) => setExpenseForm({ ...expenseForm, title: e.target.value })}
                placeholder="e.g., Dinner at restaurant"
                required
              />
            </div>

            <div className="form-group">
              <label>Amount *</label>
              <input
                type="number"
                step="0.01"
                value={expenseForm.amount}
                onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                placeholder="0.00"
                required
              />
            </div>

            <div className="form-group">
              <label>Category</label>
              <select
                value={expenseForm.category}
                onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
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
              <label>Description</label>
              <textarea
                value={expenseForm.description}
                onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
                placeholder="Add a note (optional)"
                rows="3"
              />
            </div>

            <p className="info-text">💡 Expense will be split equally among all group members</p>

            <button type="submit" className="btn-primary">
              Add Expense
            </button>
          </form>
        </Modal>

        {/* SIMPLIFY DEBTS MODAL */}
        <Modal
          isOpen={showDebtsModal}
          title="Settle Debts - Simplified Transactions"
          onClose={() => setShowDebtsModal(false)}
        >
          <div className="debts-list">
            {debts.length === 0 ? (
              <p>All debts are settled! 🎉</p>
            ) : (
              debts.map((debt, index) => (
                <div key={index} className="debt-item">
                  <p>
                    <strong>{debt.from.name}</strong> pays{' '}
                    <strong>{formatCurrency(debt.amount)}</strong> to{' '}
                    <strong>{debt.to.name}</strong>
                  </p>
                </div>
              ))
            )}
          </div>
        </Modal>
      </div>
    </div>
  );
}

export default GroupDetails;