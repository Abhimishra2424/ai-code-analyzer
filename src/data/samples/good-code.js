// Examples of good code practices

// Modern variable declarations
const API_URL = 'https://api.example.com';
let currentUser = null;

// Proper async/await usage
async function fetchUserData(userId) {
  try {
    const response = await fetch(`${API_URL}/users/${userId}`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Failed to fetch user data:', error);
    throw error;
  }
}

// Safe DOM manipulation
function updateElement(elementId, content) {
  const element = document.getElementById(elementId);
  if (element) {
    element.textContent = content; // Safe from XSS
  }
}

// Proper error handling
function processData(data) {
  if (!data) {
    console.warn('No data provided');
    return;
  }
  
  try {
    const result = JSON.parse(data);
    return result;
  } catch (error) {
    console.error('Invalid JSON data:', error);
    return null;
  }
}

// Modern array methods
const numbers = [1, 2, 3, 4, 5];
const doubled = numbers.map(n => n * 2);
const evens = numbers.filter(n => n % 2 === 0);

// Strict equality checks
function validateInput(input) {
  if (input === null || input === undefined) {
    return false;
  }
  return true;
}

// Proper setTimeout usage
function delayedMessage(message, delay) {
  const handler = () => console.log(message);
  setTimeout(handler, delay);
}