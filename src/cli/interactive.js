const path = require('path');
const fs = require('fs');
const { ReportGenerator } = require('../utils/report-generator');

class InteractiveCLI {
  constructor(rl) {
    this.rl = rl;
    this.reportGenerator = new ReportGenerator({ outputDir: './reports' });
  }

  async getProjectPath() {
    const input = await this.rl.question('Enter project path to analyze (default: current directory): ');
    return input || process.cwd();
  }

  async saveReport(report, projectPath) {
    const shouldSave = await this.rl.question('\n💾 Save report to file? (y/n): ');
    
    // Check if shouldSave is defined before calling toLowerCase()
    if (shouldSave && shouldSave.toLowerCase() === 'y') {
      const customPath = await this.rl.question('Enter custom path (press Enter for default): ');
      
      let reportPath;
      if (customPath && customPath.trim()) {
        // Ensure .md extension
        if (!customPath.endsWith('.md')) {
          customPath += '.md';
        }
        reportPath = path.isAbsolute(customPath) ? customPath : path.join(projectPath, customPath);
      } else {
        reportPath = this.reportGenerator.saveReport(report, projectPath);
      }
      
      return reportPath;
    }
    
    return null;
  }

  displayResults(results, reportPath) {
    console.log('\n✅ Analysis complete!\n');
    console.log('═'.repeat(60));
    
    // Display summary
    const combined = results.combined;
    const totalIssues = Object.values(combined).reduce((sum, issues) => sum + issues.length, 0);
    
    console.log('\n📊 SUMMARY:');
    console.log(`Total Issues Found: ${totalIssues}`);
    console.log(`🚨 Critical: ${combined.critical.length}`);
    console.log(`🔴 High: ${combined.high.length}`);
    console.log(`🟡 Medium: ${combined.medium.length}`);
    console.log(`🟢 Low: ${combined.low.length}`);
    
    // Show top issues
    if (totalIssues > 0) {
      console.log('\n🔍 TOP ISSUES:');
      const allIssues = [
        ...combined.critical.map(i => ({...i, severity: 'CRITICAL'})),
        ...combined.high.map(i => ({...i, severity: 'HIGH'}))
      ].slice(0, 5);
      
      allIssues.forEach(issue => {
        console.log(`  ${issue.severity}: ${issue.file}:${issue.line} - ${issue.message}`);
      });
    }
    
    console.log('\n═'.repeat(60));
    
    if (reportPath) {
      console.log(`\n📁 Full report saved to: ${reportPath}`);
    }
    
    console.log('\n💡 Tips:');
    console.log('   1. Start with CRITICAL issues');
    console.log('   2. Test changes in a development environment');
    console.log('   3. Use version control to track changes');
    console.log('   4. Run the analyzer regularly');
  }
}

module.exports = { InteractiveCLI };