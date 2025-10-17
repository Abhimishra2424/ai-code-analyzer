const { CompleteCodeAnalyzer } = require('../src/analyzer/index');
const path = require('path');

async function runTests() {
  console.log('🧪 Running Analyzer Tests...\n');
  
  const analyzer = new CompleteCodeAnalyzer();
  
  try {
    // Test initialization
    console.log('1. Testing initialization...');
    await analyzer.initialize();
    console.log('✅ Initialization successful\n');
    
    // Test project scanning
    console.log('2. Testing project scanning...');
    const testProjectPath = path.join(__dirname, '../data/samples');
    const projectData = await analyzer.scanProject(testProjectPath);
    console.log(`✅ Scanned ${projectData.totalFiles} files\n`);
    
    // Test rule-based analysis
    console.log('3. Testing rule-based analysis...');
    const ruleResults = analyzer.ruleEngine.analyze(projectData);
    console.log(`✅ Found ${Object.values(ruleResults).reduce((sum, arr) => sum + arr.length, 0)} issues\n`);
    
    // Test report generation
    console.log('4. Testing report generation...');
    const mockResults = {
      timestamp: new Date().toISOString(),
      summary: { totalFiles: 2, totalLines: 100 },
      combined: {
        critical: [],
        high: [],
        medium: [],
        low: []
      }
    };
    const report = analyzer.generateReport(mockResults);
    console.log(`✅ Generated report (${report.length} characters)\n`);
    
    console.log('🎉 All tests passed!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  runTests();
}

module.exports = { runTests };