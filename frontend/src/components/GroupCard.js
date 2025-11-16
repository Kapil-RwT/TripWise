import React from 'react';
import { Link } from 'react-router-dom';
import { FiUsers, FiArrowRight } from 'react-icons/fi';
import './GroupCard.css';

function GroupCard({ group }) {
  const memberCount = group.members?.length || 0;
  const expenseCount = group.expenses?.length || 0;

  return (
    <Link to={`/groups/${group._id}`} className="group-card-link">
      <div className="group-card">
        <div className="group-card-header">
          <div className="group-avatar">{group.name.charAt(0).toUpperCase()}</div>
          <div className="group-info">
            <h3>{group.name}</h3>
            <p className="group-purpose">{group.purpose || 'No description'}</p>
          </div>
        </div>

        <div className="group-card-stats">
          <div className="stat">
            <FiUsers /> {memberCount} members
          </div>
          <div className="stat">
            💰 {expenseCount} expenses
          </div>
        </div>

        <div className="group-card-footer">
          <button className="view-btn">
            View Details <FiArrowRight />
          </button>
        </div>
      </div>
    </Link>
  );
}

export default GroupCard;