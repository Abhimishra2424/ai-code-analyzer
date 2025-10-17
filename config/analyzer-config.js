const CONFIG = {
  // File scanning configuration
  scanner: {
    // File extensions to analyze
    extensions: ['.js', '.ts', '.jsx', '.tsx', '.json', '.env.example'],
    
    // Folders to ignore
    ignoreFolders: [
      'node_modules', 
      'dist', 
      'build', 
      '.git', 
      'coverage', 
      '.next', 
      'out',
      '.vscode',
      '.idea'
    ],
    
    // Files to ignore
    ignoreFiles: [
      '.DS_Store', 
      'package-lock.json', 
      'yarn.lock',
      '.env',
      '*.log'
    ],
    
    // Maximum file size (in bytes) - 500KB
    maxFileSize: 500 * 1024
  },

  // ML Model configuration
  model: {
    // Model architecture parameters
    vocabularySize: 10000,
    embeddingDim: 128,
    lstmUnits: [64, 32],
    dropoutRate: 0.2,
    maxSequenceLength: 100,
    
    // Training parameters
    epochs: 50,
    batchSize: 32,
    validationSplit: 0.2,
    learningRate: 0.001,
    
    // Model paths
    modelPath: './models/code-analyzer',
    dataPath: './data/training-data.json'
  },

  // Analysis rules
  rules: {
    security: [
      {
        pattern: /eval\s*\(/g,
        severity: 'critical',
        message: 'Use of eval() function is dangerous',
        recommendation: 'Use JSON.parse() or alternative safe methods',
        // No eval needed here
      },
      {
        pattern: /innerHTML\s*=/g,
        severity: 'high',
        message: 'Potential XSS vulnerability with innerHTML',
        category: 'security',
        recommendation: 'Use textContent or sanitize HTML first'
      },
      {
        pattern: /document\.write\s*\(/g,
        severity: 'high',
        message: 'document.write() can cause XSS issues',
        category: 'security',
        recommendation: 'Use DOM manipulation methods instead'
      },
      {
        pattern: /Function\s*\(\s*["'].*["']\s*\)/g,
        severity: 'high',
        message: 'Function constructor can execute arbitrary code',
        category: 'security',
        recommendation: 'Use regular function declarations'
      }
    ],
    
    performance: [
      {
        pattern: /for\s*\(\s*.*\s*in\s*.*\s*\)/g,
        severity: 'medium',
        message: 'Consider using for...of or Array methods instead of for...in',
        category: 'performance',
        recommendation: 'Use Object.keys() or Array.forEach() for better performance'
      },
      {
        pattern: /var\s+/g,
        severity: 'low',
        message: 'Consider using let or const instead of var',
        category: 'code-quality',
        recommendation: 'Use const for constants, let for variables'
      },
      {
        pattern: /setTimeout\s*\(\s*["'].*["']\s*,/g,
        severity: 'medium',
        message: 'setTimeout with string argument uses eval()',
        category: 'performance',
        recommendation: 'Pass function reference instead of string'
      }
    ],
    
    bugs: [
      {
        pattern: /==\s*null/g,
        severity: 'medium',
        message: 'Use === null for strict equality',
        category: 'bugs',
        recommendation: 'Always use strict equality operators (===, !==)'
      },
      {
        pattern: /catch\s*\(\s*\w*\s*\)\s*{\s*}/g,
        severity: 'medium',
        message: 'Empty catch block - should handle or log error',
        category: 'bugs',
        recommendation: 'Add error handling or logging in catch blocks'
      },
      {
        pattern: /if\s*\(\s*.*\s*\)\s*{\s*}\s*else\s*{\s*}/g,
        severity: 'low',
        message: 'Empty if/else blocks',
        category: 'bugs',
        recommendation: 'Remove empty blocks or add meaningful logic'
      }
    ],
    
    bestPractices: [
      {
        pattern: /console\.log\s*\(/g,
        severity: 'low',
        message: 'Console.log statement found in production code',
        category: 'best-practices',
        recommendation: 'Remove or replace with proper logging'
      },
      {
        pattern: /\/\*\*[\s\S]*?\*\//g,
        severity: 'low',
        message: 'Consider adding JSDoc comments for better documentation',
        category: 'best-practices',
        recommendation: 'Document functions with JSDoc format'
      }
    ]
  },

  // Report configuration
  report: {
    outputDir: './reports',
    template: 'markdown',
    includeCodeSnippets: true,
    maxSnippetLength: 100
  }
};

module.exports = CONFIG;