
import React from 'react';
import { FiX } from 'react-icons/fi';
import './Alert.css';

function Alert({ type, message, onClose }) {
  if (!message) return null;

  return (
    <div className={`alert alert-${type}`}>
      <span>{message}</span>
      <button className="alert-close" onClick={onClose}>
        <FiX />
      </button>
    </div>
  );
}

export default Alert;