const fs = require('fs');
const path = require('path');

class ReportGenerator {
  constructor(config) {
    this.config = config;
  }

  generate(results) {
    let report = this.generateHeader(results);
    report += this.generateSummary(results);
    report += this.generateIssues(results.combined);
    report += this.generateFooter(results);
    
    return report;
  }

  generateHeader(results) {
    return `# 🔍 Custom AI Analysis Report

**Generated:** ${new Date(results.timestamp).toLocaleString()}
**Analyzer:** Custom AI Code Review Bot

---

`;
  }

  generateSummary(results) {
    const combined = results.combined;
    const totalIssues = Object.values(combined).reduce((sum, issues) => sum + issues.length, 0);
    
    let summary = `## 📊 Analysis Summary

- **Total Files Analyzed:** ${results.summary.totalFiles}
- **Total Lines of Code:** ${results.summary.totalLines.toLocaleString()}
- **Total Issues Found:** ${totalIssues}

### Issue Breakdown
| Severity | Count | Percentage |
|----------|-------|------------|
| 🚨 Critical | ${combined.critical.length} | ${totalIssues > 0 ? ((combined.critical.length / totalIssues) * 100).toFixed(1) : 0}% |
| 🔴 High | ${combined.high.length} | ${totalIssues > 0 ? ((combined.high.length / totalIssues) * 100).toFixed(1) : 0}% |
| 🟡 Medium | ${combined.medium.length} | ${totalIssues > 0 ? ((combined.medium.length / totalIssues) * 100).toFixed(1) : 0}% |
| 🟢 Low | ${combined.low.length} | ${totalIssues > 0 ? ((combined.low.length / totalIssues) * 100).toFixed(1) : 0}% |

`;

    return summary;
  }

  generateIssues(issues) {
    let report = '';

    const severityOrder = ['critical', 'high', 'medium', 'low'];
    const severityIcons = {
      critical: '🚨',
      high: '🔴',
      medium: '🟡',
      low: '🟢'
    };

    severityOrder.forEach(severity => {
      if (issues[severity].length > 0) {
        report += `## ${severityIcons[severity]} ${severity.toUpperCase()} ISSUES (${issues[severity].length})\n\n`;
        
        // Group by file
        const issuesByFile = {};
        issues[severity].forEach(issue => {
          if (!issuesByFile[issue.file]) {
            issuesByFile[issue.file] = [];
          }
          issuesByFile[issue.file].push(issue);
        });

        Object.keys(issuesByFile).sort().forEach(file => {
          report += `### 📁 ${file}\n\n`;
          
          issuesByFile[file].forEach(issue => {
            report += `- **Line ${issue.line}:** ${issue.message}\n`;
            
            if (issue.recommendation) {
              report += `  - 💡 **Recommendation:** ${issue.recommendation}\n`;
            }
            
            if (issue.source) {
              report += `  - 🔍 **Detected by:** ${issue.source === 'ml' ? 'ML Model' : 'Rule Engine'}\n`;
            }
            
            if (this.config.includeCodeSnippets && issue.code) {
              const code = issue.code.length > this.config.maxSnippetLength 
                ? issue.code.substring(0, this.config.maxSnippetLength) + '...'
                : issue.code;
              report += `  \`\`\`javascript\n${code}\n\`\`\`\n`;
            }
            
            report += '\n';
          });
        });
        
        report += '\n';
      }
    });

    return report;
  }

  generateFooter(results) {
    return `---

## 🎯 Next Steps

1. **Address Critical Issues First** - These may pose security risks or cause crashes
2. **Fix High Priority Issues** - Important for stability and performance
3. **Review Medium Priority** - Improve code quality and maintainability
4. **Consider Low Priority** - Optional improvements for best practices

## 📈 Improving the AI Model

This AI model learns from your codebase. To improve its accuracy:
- Run the analyzer regularly
- Provide feedback on false positives/negatives
- Add more training examples
- Retrain the model periodically

## 🔧 Technical Details

- **Analysis Date:** ${new Date(results.timestamp).toLocaleString()}
- **Analysis Method:** Hybrid (Rule-based + Machine Learning)
- **Model Version:** Custom Trained
- **Report Format:** Markdown

---

**⚠️ Disclaimer:** This is an AI-generated analysis. Always review suggested changes carefully and test thoroughly before applying them to production code.

**💡 Tip:** Use this report as a guide, not a mandate. Context matters - some "issues" might be intentional design choices.
`;
  }

  saveReport(report, outputPath) {
    if (!fs.existsSync(this.config.outputDir)) {
      fs.mkdirSync(this.config.outputDir, { recursive: true });
    }
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `analysis-report-${timestamp}.md`;
    const fullPath = path.join(this.config.outputDir, filename);
    
    fs.writeFileSync(fullPath, report);
    return fullPath;
  }
}

module.exports = { ReportGenerator };