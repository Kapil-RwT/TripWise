// Format currency
export const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
};

// Format date
export const formatDate = (date) => {
  return new Date(date).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

// Format date and time
export const formatDateTime = (date) => {
  return new Date(date).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

// Get initials from name
export const getInitials = (name) => {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
};

// Get color based on category
export const getCategoryColor = (category) => {
  const colors = {
    Food: '#FF6B6B',
    Travel: '#4ECDC4',
    Shopping: '#FFE66D',
    Bills: '#95E1D3',
    Entertainment: '#F38181',
    Others: '#9B9B9B',
  };
  return colors[category] || '#3b82f6';
};

// Get category emoji
export const getCategoryEmoji = (category) => {
  const emojis = {
    Food: '🍔',
    Travel: '✈️',
    Shopping: '🛍️',
    Bills: '💡',
    Entertainment: '🎬',
    Others: '🧾',
  };
  return emojis[category] || '📌';
};

// Calculate balance color
export const getBalanceColor = (balance) => {
  if (balance > 0.01) return '#10b981'; // green - owed money
  if (balance < -0.01) return '#ef4444'; // red - owes money
  return '#6b7280'; // gray - settled
};

// Get balance text
export const getBalanceText = (balance) => {
  if (balance > 0.01) return `Gets ₹${Math.abs(balance).toFixed(2)}`;
  if (balance < -0.01) return `Owes ₹${Math.abs(balance).toFixed(2)}`;
  return 'Settled';
};

// Validate email
export const validateEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};

// Get month name
export const getMonthName = (month) => {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  return months[month - 1];
};