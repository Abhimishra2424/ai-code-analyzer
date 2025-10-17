const fs = require('fs');
const path = require('path');

class TrainingDataGenerator {
  constructor() {
    this.samples = [];
  }

  // Add more realistic examples from your codebase
  addRealisticExamples() {
    const realisticExamples = [
      // True positives (real issues)
      {
        code: 'eval(userInput)',
        severity: 'critical',
        type: 'bad',
        context: 'security',
        reason: 'Code injection vulnerability'
      },
      {
        code: 'innerHTML = userContent',
        severity: 'high',
        type: 'bad',
        context: 'security',
        reason: 'XSS vulnerability'
      },
      {
        code: 'for (key in array)',
        severity: 'medium',
        type: 'bad',
        context: 'performance',
        reason: 'Wrong iteration method for arrays'
      },

      // False positives (good code that might be flagged)
      {
        code: 'const result = await fetchData();',
        severity: 'low',
        type: 'good',
        context: 'async',
        reason: 'Proper async/await usage'
      },
      {
        code: 'try { ... } catch (error) { handleError(error); }',
        severity: 'low',
        type: 'good',
        context: 'error-handling',
        reason: 'Proper error handling'
      },
      {
        code: 'const config = { key: "value" };',
        severity: 'low',
        type: 'good',
        context: 'configuration',
        reason: 'Object literal is fine'
      }
    ];

    this.samples.push(...realisticExamples);
  }

  // Add context-aware examples
  addContextualExamples() {
    const contextualExamples = [
      // Context matters - eval in test vs production
      {
        code: 'eval("assert(someCondition)")',
        severity: 'medium',
        type: 'bad',
        context: 'test',
        reason: 'Eval in tests is less dangerous but still not ideal'
      },
      {
        code: 'const obj = { eval: "method name" };',
        severity: 'low',
        type: 'good',
        context: 'property',
        reason: 'Just a property name, not function call'
      }
    ];

    this.samples.push(...contextualExamples);
  }

  // Learn from your actual codebase
  learnFromProject(projectData, userFeedback = []) {
    Object.values(projectData.files).forEach(file => {
      const lines = file.content.split('\n');

      lines.forEach((line, index) => {
        // Check if user has provided feedback on similar lines
        const feedback = userFeedback.find(f =>
          f.line === line.trim() ||
          f.pattern && line.match(f.pattern)
        );

        if (feedback) {
          this.samples.push({
            code: line,
            severity: feedback.severity,
            type: feedback.type,
            file: file.path,
            line: index + 1,
            userCorrected: true
          });
        }
      });
    });
  }

  generateFromProject(projectData) {
    Object.values(projectData.files).forEach(file => {
      const lines = file.content.split('\n');

      lines.forEach((line, index) => {
        // Skip empty lines and comments
        if (line.trim().length === 0 || line.trim().startsWith('//')) {
          return;
        }

        // Create positive examples (good code)
        if (this.isGoodCode(line)) {
          this.samples.push({
            code: line,
            severity: 'low',
            file: file.path,
            line: index + 1,
            type: 'good'
          });
        }

        // Create negative examples (bad code)
        if (this.isBadCode(line)) {
          this.samples.push({
            code: line,
            severity: this.inferSeverity(line),
            file: file.path,
            line: index + 1,
            type: 'bad'
          });
        }
      });
    });

    return this.samples;
  }

  addManualExamples() {
    const examples = [
      // Security issues
      { code: 'eval(userInput)', severity: 'critical', type: 'bad' },
      { code: 'innerHTML = userContent', severity: 'high', type: 'bad' },
      { code: 'document.write(someData)', severity: 'high', type: 'bad' },
      { code: 'Function("return " + data)', severity: 'high', type: 'bad' },

      // Performance issues
      { code: 'for (key in obj) { console.log(obj[key]); }', severity: 'medium', type: 'bad' },
      { code: 'var x = 5;', severity: 'low', type: 'bad' },
      { code: 'setTimeout("alert()", 1000)', severity: 'medium', type: 'bad' },

      // Bug patterns
      { code: 'if (x == null) { ... }', severity: 'medium', type: 'bad' },
      { code: 'catch (e) {}', severity: 'medium', type: 'bad' },
      { code: 'if (condition) {} else {}', severity: 'low', type: 'bad' },

      // Good examples
      { code: 'const result = await fetchData();', severity: 'low', type: 'good' },
      { code: 'try { ... } catch (error) { console.error(error); }', severity: 'low', type: 'good' },
      { code: 'if (x === null) { ... }', severity: 'low', type: 'good' },
      { code: 'textContent = userContent', severity: 'low', type: 'good' },
      { code: 'Object.keys(obj).forEach(key => console.log(obj[key]));', severity: 'low', type: 'good' },
      { code: 'const handler = () => alert(); setTimeout(handler, 1000);', severity: 'low', type: 'good' }
    ];

    this.samples.push(...examples);
    console.log(`✅ Added ${examples.length} manual examples`);
  }

  isGoodCode(line) {
    const goodPatterns = [
      /const\s+\w+\s*=/,
      /let\s+\w+\s*=/,
      /await\s+\w+/,
      /try\s*{/,
      /catch\s*\(\s*\w+\s*\)\s*{[^}]*}/,
      /console\.error/,
      /textContent\s*=/,
      /Object\.keys/,
      /Array\.prototype\.map/,
      /===\s*null/,
      /!==\s*undefined/
    ];

    return goodPatterns.some(pattern => pattern.test(line));
  }

  isBadCode(line) {
    const badPatterns = [
      /eval\s*\(/,
      /innerHTML\s*=/,
      /document\.write\s*\(/,
      /Function\s*\(\s*["']/,
      /for\s*\(\s*\w+\s+in\s+/,
      /var\s+/,
      /setTimeout\s*\(\s*["']/,
      /==\s*null/,
      /catch\s*\(\s*\w*\s*\)\s*{\s*}/,
      /if\s*\([^)]*\)\s*{\s*}\s*else\s*{\s*}/,
      /console\.log/
    ];

    return badPatterns.some(pattern => pattern.test(line));
  }

  inferSeverity(line) {
    if (line.includes('eval(') || line.includes('Function(')) return 'critical';
    if (line.includes('innerHTML') || line.includes('document.write')) return 'high';
    if (line.includes('== null') || line.includes('catch (e) {}')) return 'medium';
    if (line.includes('var ') || line.includes('console.log')) return 'low';
    return 'medium';
  }

  saveTrainingData(dataPath) {
    const dir = path.dirname(dataPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(dataPath, JSON.stringify(this.samples, null, 2));
    console.log(`✅ Training data saved to ${dataPath}`);
  }

  loadTrainingData(dataPath) {
    if (fs.existsSync(dataPath)) {
      this.samples = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
      console.log(`✅ Training data loaded from ${dataPath} (${this.samples.length} samples)`);
    }
  }

  getStatistics() {
    const stats = {
      total: this.samples.length,
      bySeverity: {
        critical: 0,
        high: 0,
        medium: 0,
        low: 0
      },
      byType: {
        good: 0,
        bad: 0
      }
    };

    this.samples.forEach(sample => {
      stats.bySeverity[sample.severity]++;
      stats.byType[sample.type]++;
    });

    return stats;
  }
}

module.exports = { TrainingDataGenerator };