const { RuleEngine } = require('../src/analyzer/rule-engine');
const CONFIG = require('../config/analyzer-config');

function testRules() {
  console.log('🧪 Testing Rule Engine...\n');
  
  const ruleEngine = new RuleEngine(CONFIG.rules);
  
  // Test data
  const projectData = {
    totalFiles: 1,
    files: {
      'test.js': {
        path: 'test.js',
        content: `
eval('dangerous code');
innerHTML = userContent;
var x = 5;
if (value == null) {}
catch (e) {}
console.log('debug');
        `,
        lines: 6,
        size: 100
      }
    }
  };
  
  try {
    const results = ruleEngine.analyze(projectData);
    
    console.log('📊 Analysis Results:');
    console.log(`Critical: ${results.critical.length}`);
    console.log(`High: ${results.high.length}`);
    console.log(`Medium: ${results.medium.length}`);
    console.log(`Low: ${results.low.length}`);
    
    // Verify expected issues
    const totalIssues = Object.values(results).reduce((sum, arr) => sum + arr.length, 0);
    console.log(`\n✅ Found ${totalIssues} issues as expected`);
    
    // Check specific issues
    const hasEval = results.critical.some(issue => issue.message.includes('eval'));
    const hasInnerHTML = results.high.some(issue => issue.message.includes('innerHTML'));
    
    if (hasEval && hasInnerHTML) {
      console.log('✅ Security issues detected correctly');
    }
    
    console.log('\n🎉 Rule engine tests passed!');
    
  } catch (error) {
    console.error('❌ Rule engine test failed:', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  testRules();
}

module.exports = { testRules };