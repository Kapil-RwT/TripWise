import React, { useState, useEffect } from 'react';
import { FiPlus } from 'react-icons/fi';
import api from '../utils/api';
import GroupCard from '../components/GroupCard';
import Modal from '../components/Modal';
import Alert from '../components/Alert';
import Loading from '../components/Loading';
import './Dashboard.css';

function Dashboard() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [alert, setAlert] = useState({ type: '', message: '' });
  const [formData, setFormData] = useState({
    name: '',
    purpose: '',
    memberEmails: '',
  });

  useEffect(() => {
    fetchGroups();
  }, []);

  const fetchGroups = async () => {
    try {
      setLoading(true);
      // This now fetches ALL groups where user is a member, not just created ones
      const response = await api.get('/groups');
      setGroups(response.data);
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to fetch groups';
      setAlert({ type: 'error', message });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      setAlert({ type: 'error', message: 'Group name is required' });
      return;
    }

    try {
      const memberEmails = formData.memberEmails
        .split(',')
        .map((email) => email.trim())
        .filter((email) => email);

      const response = await api.post('/groups', {
        name: formData.name,
        purpose: formData.purpose,
        memberEmails,
      });

      setGroups([...groups, response.data]);
      setFormData({ name: '', purpose: '', memberEmails: '' });
      setShowModal(false);
      setAlert({ type: 'success', message: 'Group created successfully!' });
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to create group';
      setAlert({ type: 'error', message });
    }
  };

  if (loading) {
    return <Loading message="Loading groups..." />;
  }

  return (
    <div className="container">
      <div className="dashboard">
        <div className="dashboard-header">
          <h1>👥 My Groups</h1>
          <button className="btn-primary" onClick={() => setShowModal(true)}>
            <FiPlus /> Create Group
          </button>
        </div>

        <Alert
          type={alert.type}
          message={alert.message}
          onClose={() => setAlert({ type: '', message: '' })}
        />

        <Modal
          isOpen={showModal}
          title="Create New Group"
          onClose={() => setShowModal(false)}
        >
          <form onSubmit={handleSubmit} className="group-form">
            <div className="form-group">
              <label>Group Name *</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g., Trip to Goa"
                required
              />
            </div>

            <div className="form-group">
              <label>Purpose</label>
              <textarea
                name="purpose"
                value={formData.purpose}
                onChange={handleChange}
                placeholder="What is this group for?"
                rows="3"
              />
            </div>

            <div className="form-group">
              <label>Member Emails (comma-separated)</label>
              <input
                type="text"
                name="memberEmails"
                value={formData.memberEmails}
                onChange={handleChange}
                placeholder="alice@example.com, bob@example.com"
              />
              <small>Leave empty to invite members later</small>
            </div>

            <button type="submit" className="btn-primary">
              Create Group
            </button>
          </form>
        </Modal>

        {groups.length === 0 ? (
          <div className="empty-state">
            <p>No groups yet. Create one or join an existing group to get started!</p>
          </div>
        ) : (
          <div className="groups-grid">
            {groups.map((group) => (
              <GroupCard key={group._id} group={group} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;