const fs = require('fs');
const path = require('path');
const CONFIG = require('../../config/analyzer-config');
const { RuleEngine } = require('./rule-engine');
const { MLCodeAnalyzer } = require('./ml-model');
const { TrainingDataGenerator } = require('./data-generator');
const { FileScanner } = require('../utils/file-scanner');
const { ReportGenerator } = require('../utils/report-generator');

class CompleteCodeAnalyzer {
  constructor() {
    this.ruleEngine = new RuleEngine(CONFIG.rules);
    this.mlModel = new MLCodeAnalyzer(CONFIG.model);
    this.dataGenerator = new TrainingDataGenerator();
    this.fileScanner = new FileScanner(CONFIG.scanner);
    this.reportGenerator = new ReportGenerator(CONFIG.report);
    this.isModelTrained = false;
  }

  async initialize() {
    console.log('🚀 Initializing Custom AI Analyzer...');

    // Create necessary directories
    this.ensureDirectories();

    // Try to load existing model
    try {
      if (fs.existsSync(CONFIG.model.modelPath)) {
        await this.mlModel.loadModel(CONFIG.model.modelPath);
        this.isModelTrained = true;
        console.log('✅ Existing model loaded');
      } else {
        await this.mlModel.createModel();
        console.log('✅ New model created - needs training');
      }
    } catch (error) {
      console.warn('⚠️ Could not load model, creating new one...');
      await this.mlModel.createModel();
    }

    // Load training data
    this.dataGenerator.loadTrainingData(CONFIG.model.dataPath);

    // Add manual examples
    this.dataGenerator.addManualExamples();

    console.log('✅ AI Analyzer initialized');
  }

  ensureDirectories() {
    const dirs = [
      CONFIG.model.modelPath,
      path.dirname(CONFIG.model.dataPath),
      CONFIG.report.outputDir
    ];

    dirs.forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }

  async scanProject(projectPath) {
    return this.fileScanner.scanProject(projectPath);
  }

  async trainModel(projectData) {
    if (this.isModelTrained) {
      console.log('Model already trained');
      return;
    }

    console.log('🏋️ Training custom AI model...');

    // Generate training data from project
    const trainingData = this.dataGenerator.generateFromProject(projectData);

    if (this.dataGenerator.samples.length < 10) {
      console.log('⚠️ Not enough training data, adding more examples...');
      this.dataGenerator.addManualExamples();
    }

    // Train the model
    await this.mlModel.trainModel(this.dataGenerator.samples);

    // Save the model
    await this.mlModel.saveModel(CONFIG.model.modelPath);

    // Save training data
    this.dataGenerator.saveTrainingData(CONFIG.model.dataPath);

    this.isModelTrained = true;
    console.log('✅ Model training complete!');
  }

  async analyzeProject(projectData) {
    console.log('🔍 Analyzing project with custom AI...');

    const results = {
      timestamp: new Date().toISOString(),
      summary: {
        totalFiles: projectData.totalFiles,
        totalLines: Object.values(projectData.files).reduce((sum, f) => sum + f.lines, 0)
      },
      ruleBased: null,
      mlBased: null,
      combined: null
    };

    // Rule-based analysis
    console.log('📋 Running rule-based analysis...');
    results.ruleBased = this.ruleEngine.analyze(projectData);

    // ML-based analysis (if model is trained)
    if (this.isModelTrained) {
      console.log('🧠 Running ML-based analysis...');
      results.mlBased = await this.mlAnalyze(projectData);
    } else {
      console.log('⚠️ ML model not trained yet, using rule-based only');
      results.mlBased = { message: 'Model not trained' };
    }

    // Combine results
    results.combined = this.combineResults(results.ruleBased, results.mlBased);

    return results;
  }

  async mlAnalyze(projectData) {
    const issues = {
      critical: [],
      high: [],
      medium: [],
      low: []
    };

    console.log('Starting ML analysis...');

    try {
      for (const file of Object.values(projectData.files)) {
        console.log(`Analyzing file: ${file.path}`);

        // Check if file object has the expected properties
        if (!file || !file.path || !file.content) {
          console.warn('Skipping invalid file object');
          continue;
        }

        const lines = file.content.split('\n');

        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          if (line.trim().length === 0) continue;

          try {
            console.log(`Analyzing line ${i + 1}: ${line.substring(0, 50)}...`);
            const severity = await this.mlModel.analyze(line);

            // Only add issues that are not low severity
            if (severity && typeof severity === 'string') {
              const severityLower = severity.toLowerCase();

              if (severityLower !== 'low') {
                issues[severityLower].push({
                  file: file.path,
                  line: i + 1,
                  message: `ML detected ${severityLower} severity issue`,
                  code: line.trim(),
                  confidence: 'high',
                  source: 'ml'
                });
              }
            }
          } catch (error) {
            console.error(`Error analyzing line: ${error.message}`);
            // Continue with next line instead of failing the entire analysis
          }
        }
      }
    } catch (error) {
      console.error(`Error in ML analysis: ${error.message}`);
      console.error(`Stack trace: ${error.stack}`);
    }

    return issues;
  }

  combineResults(ruleBased, mlBased) {
    const combined = {
      critical: [...(ruleBased.critical || [])],
      high: [...(ruleBased.high || [])],
      medium: [...(ruleBased.medium || [])],
      low: [...(ruleBased.low || [])]
    };

    // Add ML results (avoid duplicates)
    if (mlBased && !mlBased.message) {
      Object.keys(mlBased).forEach(severity => {
        if (mlBased[severity] && Array.isArray(mlBased[severity])) {
          mlBased[severity].forEach(issue => {
            // Check if issue is valid
            if (!issue || !issue.file || !issue.line) {
              console.warn('Skipping invalid issue object');
              return;
            }

            const exists = combined[severity].some(existing =>
              existing.file === issue.file &&
              existing.line === issue.line &&
              existing.code === issue.code
            );

            if (!exists) {
              combined[severity].push(issue);
            }
          });
        }
      });
    }

    // Sort by file and line number
    Object.keys(combined).forEach(severity => {
      if (combined[severity] && Array.isArray(combined[severity])) {
        combined[severity].sort((a, b) => {
          if (a.file !== b.file) return a.file.localeCompare(b.file);
          return a.line - b.line;
        });
      }
    });

    return combined;
  }
  generateReport(results) {
    return this.reportGenerator.generate(results);
  }

  // Static method for training new model
  static async trainNewModel() {
    const analyzer = new CompleteCodeAnalyzer();
    await analyzer.initialize();

    const projectPath = process.cwd();
    const projectData = await analyzer.scanProject(projectPath);
    await analyzer.trainModel(projectData);

    console.log('✅ Model training complete!');
  }
}

module.exports = { CompleteCodeAnalyzer };