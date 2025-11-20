/**
 * Currency utility functions for Indian Rupees
 */

/**
 * Format amount to Indian Rupees with proper formatting
 * @param {number} amount - Amount to format
 * @param {boolean} showSymbol - Whether to show ₹ symbol
 * @returns {string} Formatted currency string
 */
export const formatCurrency = (amount, showSymbol = true) => {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return showSymbol ? '₹0' : '0';
  }

  const numAmount = parseFloat(amount);
  
  // Format with Indian numbering system (lakhs, crores)
  const formatted = numAmount.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

  return showSymbol ? `₹${formatted}` : formatted;
};

/**
 * Format amount for display in cards/summaries
 * @param {number} amount - Amount to format
 * @returns {string} Formatted currency with symbol
 */
export const formatDisplayCurrency = (amount) => {
  return formatCurrency(amount, true);
};

/**
 * Format amount for input fields (without symbol)
 * @param {number} amount - Amount to format
 * @returns {string} Formatted amount without symbol
 */
export const formatInputCurrency = (amount) => {
  return formatCurrency(amount, false);
};

/**
 * Parse currency string to number
 * @param {string} currencyString - Currency string to parse
 * @returns {number} Parsed amount
 */
export const parseCurrency = (currencyString) => {
  if (!currencyString) return 0;
  
  // Remove currency symbol and commas
  const cleanString = currencyString.replace(/[₹,\s]/g, '');
  const parsed = parseFloat(cleanString);
  
  return isNaN(parsed) ? 0 : parsed;
};

/**
 * Format large amounts with K, L, Cr suffixes
 * @param {number} amount - Amount to format
 * @returns {string} Formatted amount with suffix
 */
export const formatCompactCurrency = (amount) => {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return '₹0';
  }

  const numAmount = parseFloat(amount);
  
  if (numAmount >= 10000000) { // 1 Crore
    return `₹${(numAmount / 10000000).toFixed(1)}Cr`;
  } else if (numAmount >= 100000) { // 1 Lakh
    return `₹${(numAmount / 100000).toFixed(1)}L`;
  } else if (numAmount >= 1000) { // 1 Thousand
    return `₹${(numAmount / 1000).toFixed(1)}K`;
  } else {
    return `₹${numAmount.toFixed(0)}`;
  }
};

/**
 * Get currency symbol
 * @returns {string} Indian Rupee symbol
 */
export const getCurrencySymbol = () => '₹';

/**
 * Validate currency input
 * @param {string} input - Input to validate
 * @returns {boolean} Whether input is valid currency
 */
export const isValidCurrency = (input) => {
  if (!input) return false;
  
  // Remove currency symbol and commas
  const cleanInput = input.replace(/[₹,\s]/g, '');
  
  // Check if it's a valid number
  const regex = /^\d+(\.\d{0,2})?$/;
  return regex.test(cleanInput);
};

/**
 * Format currency for different contexts
 */
export const CurrencyFormatter = {
  // For dashboard cards
  dashboard: (amount) => formatCompactCurrency(amount),
  
  // For expense lists
  list: (amount) => formatDisplayCurrency(amount),
  
  // For input fields
  input: (amount) => formatInputCurrency(amount),
  
  // For reports
  report: (amount) => formatDisplayCurrency(amount),
  
  // For compact display
  compact: (amount) => formatCompactCurrency(amount)
};

export default {
  formatCurrency,
  formatDisplayCurrency,
  formatInputCurrency,
  formatCompactCurrency,
  parseCurrency,
  getCurrencySymbol,
  isValidCurrency,
  CurrencyFormatter
};
