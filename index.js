


const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { InteractiveCLI } = require('./src/cli/interactive');
const { CompleteCodeAnalyzer } = require('./src/analyzer/index');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(query) {
  return new Promise(resolve => rl.question(query, resolve));
}

async function main() {
  console.log('🤖 Custom AI Code Analyzer\n');
  console.log('═'.repeat(60));

  const cli = new InteractiveCLI(rl);
  
  try {
    // Get project path
    const projectPath = await cli.getProjectPath();
    
    // Initialize analyzer
    const analyzer = new CompleteCodeAnalyzer();
    await analyzer.initialize();

    // Read project files
    console.log('\n📂 Reading project files...');
    const projectData = await analyzer.scanProject(projectPath);
    
    console.log(`✅ Found ${projectData.totalFiles} files to analyze`);
    console.log(`📊 Total lines of code: ${Object.values(projectData.files).reduce((sum, f) => sum + f.lines, 0)}`);

    // Train model if needed
    if (!analyzer.isModelTrained) {
      const shouldTrain = await question('\n🏋️ Model not trained yet. Train now? (y/n): ');
      if (shouldTrain.toLowerCase() === 'y') {
        await analyzer.trainModel(projectData);
      }
    }

    // Analyze project
    console.log('\n🔍 Analyzing with custom AI...\n');
    const results = await analyzer.analyzeProject(projectData);

    // Generate and save report
    const report = analyzer.generateReport(results);
    const reportPath = await cli.saveReport(report, projectPath);

    // Display results
    cli.displayResults(results, reportPath);

  } catch (error) {
    console.error(`\n❌ Error: ${error.message}`);
    process.exit(1);
  } finally {
    rl.close();
  }
}

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error.message);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection:', reason);
  process.exit(1);
});

// Run the application
if (require.main === module) {
  main();
}

module.exports = { main };