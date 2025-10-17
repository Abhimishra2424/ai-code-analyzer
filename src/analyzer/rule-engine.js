class RuleEngine {
  constructor(rules) {
    this.rules = rules;
  }

  analyze(projectData) {
    const issues = {
      critical: [],
      high: [],
      medium: [],
      low: []
    };

    Object.values(projectData.files).forEach(file => {
      const lines = file.content.split('\n');
      
      lines.forEach((line, index) => {
        // Check all rules
        Object.values(this.rules).flat().forEach(rule => {
          if (rule.pattern.test(line)) {
            const issue = {
              file: file.path,
              line: index + 1,
              message: rule.message,
              category: rule.category,
              code: line.trim(),
              recommendation: rule.recommendation || 'Review and fix the issue',
              source: 'rule'
            };
            
            issues[rule.severity].push(issue);
          }
        });
      });
    });

    // Sort issues by file and line
    Object.keys(issues).forEach(severity => {
      issues[severity].sort((a, b) => {
        if (a.file !== b.file) return a.file.localeCompare(b.file);
        return a.line - b.line;
      });
    });

    return issues;
  }
}

module.exports = { RuleEngine };