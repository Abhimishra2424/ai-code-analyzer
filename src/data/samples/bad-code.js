// Examples of bad code practices

// Security issues
eval(userInput); // Dangerous - can execute arbitrary code
innerHTML = userContent; // XSS vulnerability
document.write(someData); // XSS risk
Function("return " + data); // Dangerous function constructor

// Performance issues
for (key in obj) { // Bad for arrays
  console.log(obj[key]);
}

var x = 5; // Outdated variable declaration

setTimeout("alert()", 1000); // Uses eval internally

// Bug patterns
if (x == null) { // Should use ===
  // do something
}

catch (e) { // Empty catch block
  // No error handling
}

if (condition) { // Empty blocks
} else {
}

// Poor practices
console.log("Debug message"); // Left in production

function calculate() {
  result = 100; // Implicit global variable
  return result;
}

// Missing validation
function processUserInput(input) {
  return input.toUpperCase(); // No null check
}