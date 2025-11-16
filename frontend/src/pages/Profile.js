import React, { useState } from 'react';
import api from '../utils/api';
import Alert from '../components/Alert';
import { validateEmail } from '../utils/helpers';
import './Profile.css';

function Profile({ user, onUpdate }) {
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState({ type: '', message: '' });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation
    if (!formData.name.trim() || !formData.email.trim()) {
      setAlert({ type: 'error', message: 'Name and email are required' });
      return;
    }

    if (!validateEmail(formData.email)) {
      setAlert({ type: 'error', message: 'Please enter a valid email' });
      return;
    }

    // If password change is requested
    if (formData.newPassword || formData.confirmPassword) {
      if (!formData.newPassword || !formData.confirmPassword) {
        setAlert({ type: 'error', message: 'Please fill in both password fields' });
        return;
      }

      if (formData.newPassword.length < 6) {
        setAlert({ type: 'error', message: 'New password must be at least 6 characters' });
        return;
      }

      if (formData.newPassword !== formData.confirmPassword) {
        setAlert({ type: 'error', message: 'Passwords do not match' });
        return;
      }
    }

    setLoading(true);

    try {
      const updateData = {
        name: formData.name,
        email: formData.email,
      };

      if (formData.newPassword) {
        updateData.password = formData.newPassword;
      }

      const response = await api.put('/users/profile', updateData);

      onUpdate({
        ...response.data,
        _id: user._id,
      });

      setFormData({
        ...formData,
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });

      setAlert({ type: 'success', message: 'Profile updated successfully!' });
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to update profile';
      setAlert({ type: 'error', message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="profile-page">
        <div className="profile-header">
          <div className="profile-avatar">{user?.name.charAt(0).toUpperCase()}</div>
          <div className="profile-info">
            <h1>{user?.name}</h1>
            <p>{user?.email}</p>
          </div>
        </div>

        <Alert
          type={alert.type}
          message={alert.message}
          onClose={() => setAlert({ type: '', message: '' })}
        />

        <div className="profile-card">
          <h2>Update Profile</h2>

          <form onSubmit={handleSubmit} className="profile-form">
            <div className="form-group">
              <label>Full Name *</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Your name"
                required
              />
            </div>

            <div className="form-group">
              <label>Email *</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="your@email.com"
                required
              />
            </div>

            <div className="form-divider">
              <h3>Change Password (Optional)</h3>
            </div>

            <div className="form-group">
              <label>Current Password</label>
              <input
                type="password"
                name="currentPassword"
                value={formData.currentPassword}
                onChange={handleChange}
                placeholder="••••••••"
              />
              <small>Leave blank if you don't want to change password</small>
            </div>

            <div className="form-group">
              <label>New Password</label>
              <input
                type="password"
                name="newPassword"
                value={formData.newPassword}
                onChange={handleChange}
                placeholder="••••••••"
              />
            </div>

            <div className="form-group">
              <label>Confirm New Password</label>
              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="••••••••"
              />
            </div>

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Updating...' : 'Update Profile'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default Profile;