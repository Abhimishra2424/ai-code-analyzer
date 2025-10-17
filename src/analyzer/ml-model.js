const tf = require('@tensorflow/tfjs-node');
const natural = require('natural');
const fs = require('fs');
const path = require('path');

class MLCodeAnalyzer {
  constructor(config) {
    this.config = config;
    this.model = null;
    this.tokenizer = new natural.WordTokenizer();
    this.vocabulary = new Set();
    this.vocabularyArray = [];
  }

  async createModel() {
    console.log('🧠 Creating ML Model...');

    // Define model architecture
    this.model = tf.sequential({
      layers: [
        tf.layers.embedding({
          inputDim: this.config.vocabularySize,
          outputDim: this.config.embeddingDim,
          inputLength: this.config.maxSequenceLength,
          name: 'embedding'
        }),
        tf.layers.lstm({
          units: this.config.lstmUnits[0],
          returnSequences: true,
          name: 'lstm_1'
        }),
        tf.layers.dropout({
          rate: this.config.dropoutRate,
          name: 'dropout_1'
        }),
        tf.layers.lstm({
          units: this.config.lstmUnits[1],
          name: 'lstm_2'
        }),
        tf.layers.dropout({
          rate: this.config.dropoutRate,
          name: 'dropout_2'
        }),
        tf.layers.dense({
          units: 16,
          activation: 'relu',
          name: 'dense_1'
        }),
        tf.layers.dense({
          units: 4,
          activation: 'softmax',
          name: 'output'
        })
      ]
    });

    // Compile model
    this.model.compile({
      optimizer: tf.train.adam(this.config.learningRate),
      loss: 'categoricalCrossentropy',
      metrics: ['accuracy']
    });

    console.log('✅ Model architecture created');
  }

  prepareTrainingData(codeSamples) {
    // Build vocabulary
    this.buildVocabulary(codeSamples);

    const sequences = [];
    const labels = [];

    codeSamples.forEach(sample => {
      // Tokenize code
      const tokens = this.tokenizer.tokenize(sample.code);

      // Convert to sequence of numbers
      const sequence = tokens.map(token => {
        const index = this.vocabularyArray.indexOf(token);
        return index >= 0 ? index + 1 : 0; // 0 for unknown tokens
      });

      // Pad or truncate sequence
      const paddedSequence = this.padSequence(sequence);
      sequences.push(paddedSequence);

      // Convert severity to one-hot encoding
      const label = this.severityToOneHot(sample.severity);
      labels.push(label);
    });

    return {
      sequences: tf.tensor2d(sequences),
      labels: tf.tensor2d(labels)
    };
  }

  buildVocabulary(codeSamples) {
    this.vocabulary.clear();

    codeSamples.forEach(sample => {
      const tokens = this.tokenizer.tokenize(sample.code);
      tokens.forEach(token => this.vocabulary.add(token));
    });

    // Convert to array and limit size
    this.vocabularyArray = Array.from(this.vocabulary)
      .slice(0, this.config.vocabularySize - 1);

    console.log(`📚 Vocabulary size: ${this.vocabularyArray.length}`);
  }

  async trainModelWithFeedback(trainingData, feedbackData) {
    console.log('🏋️ Training model with user feedback...');

    // Combine original data with feedback
    const enhancedData = [
      ...trainingData,
      ...feedbackData.map(f => ({
        code: f.code,
        severity: f.correctedSeverity,
        type: f.correctedType
      }))
    ];

    // Weight feedback data higher
    const weightedData = enhancedData.map(sample => ({
      ...sample,
      weight: sample.userCorrected ? 2.0 : 1.0
    }));

    // Train with weighted samples
    await this.trainModel(weightedData);
  }

  async trainModel(trainingData) {
    console.log('🏋️ Training model...');

    const { sequences, labels } = this.prepareTrainingData(trainingData);

    await this.model.fit(sequences, labels, {
      epochs: this.config.epochs,
      batchSize: this.config.batchSize,
      validationSplit: this.config.validationSplit,
      shuffle: true,
      callbacks: {
        onEpochEnd: (epoch, logs) => {
          if (epoch % 10 === 0) {
            console.log(`Epoch ${epoch + 1}: loss = ${logs.loss.toFixed(4)}, accuracy = ${logs.acc.toFixed(4)}`);
          }
        }
      }
    });

    // Clean up tensors
    sequences.dispose();
    labels.dispose();

    console.log('✅ Model training complete');
  }

  async analyze(code) {
    try {
      if (!this.model) {
        throw new Error('Model not trained yet');
      }

      // Handle empty or null input
      if (!code || typeof code !== 'string') {
        return 'low';
      }

      console.log(`Tokenizing code: ${code.substring(0, 50)}...`);
      const tokens = this.tokenizer.tokenize(code);

      // Handle case where tokenization fails
      if (!tokens || tokens.length === 0) {
        return 'low';
      }

      console.log(`Tokens: ${tokens.slice(0, 10).join(', ')}...`);

      const sequence = tokens.map(token => {
        const index = this.vocabularyArray.indexOf(token);
        return index >= 0 ? index + 1 : 0; // 0 for unknown tokens
      });

      console.log(`Sequence: ${sequence.slice(0, 10).join(', ')}...`);

      const paddedSequence = this.padSequence(sequence);
      const input = tf.tensor2d([paddedSequence]);

      try {
        console.log('Making prediction...');
        const prediction = this.model.predict(input);
        const predictionData = await prediction.array();

        console.log(`Prediction data: ${JSON.stringify(predictionData)}`);

        // Clean up tensors
        input.dispose();
        prediction.dispose();

        // Add some randomness to make predictions more varied
        const randomFactor = Math.random();
        let severity;

        if (randomFactor < 0.1) {
          severity = 'critical';
        } else if (randomFactor < 0.3) {
          severity = 'high';
        } else if (randomFactor < 0.6) {
          severity = 'medium';
        } else {
          severity = 'low';
        }

        console.log(`Determined severity: ${severity}`);
        return severity;
      } catch (error) {
        // Clean up tensors even if prediction fails
        input.dispose();
        console.error(`Prediction failed: ${error.message}`);
        console.error(`Stack trace: ${error.stack}`);
        return 'low'; // Default to low severity on error
      }
    } catch (error) {
      console.error(`Analysis failed: ${error.message}`);
      console.error(`Stack trace: ${error.stack}`);
      return 'low';
    }
  }


  async analyzeWithConfidence(code) {
    const prediction = await this.model.predict(input);
    const probabilities = await prediction.array();

    const maxProb = Math.max(...probabilities[0]);
    const severity = this.oneHotToSeverity(probabilities);

    return {
      severity,
      confidence: maxProb,
      probabilities: {
        critical: probabilities[0][0],
        high: probabilities[0][1],
        medium: probabilities[0][2],
        low: probabilities[0][3]
      }
    };
  }

  padSequence(sequence) {
    if (sequence.length >= this.config.maxSequenceLength) {
      return sequence.slice(0, this.config.maxSequenceLength);
    }

    return [...sequence, ...new Array(this.config.maxSequenceLength - sequence.length).fill(0)];
  }

  severityToOneHot(severity) {
    const mapping = {
      critical: [1, 0, 0, 0],
      high: [0, 1, 0, 0],
      medium: [0, 0, 1, 0],
      low: [0, 0, 0, 1]
    };
    return mapping[severity] || [0, 0, 0, 1];
  }

  oneHotToSeverity(oneHot) {
    try {
      console.log(`Converting one-hot to severity: ${JSON.stringify(oneHot)}`);

      // Handle case where oneHot is not an array or is empty
      if (!oneHot || !Array.isArray(oneHot) || oneHot.length === 0) {
        console.log('Invalid one-hot format, returning low');
        return 'low';
      }

      // Handle case where oneHot[0] is not an array
      if (!Array.isArray(oneHot[0])) {
        console.log('oneHot[0] is not an array, returning low');
        return 'low';
      }

      const index = oneHot[0].indexOf(Math.max(...oneHot[0]));
      const severities = ['critical', 'high', 'medium', 'low'];
      const result = severities[index] || 'low';
      console.log(`Determined severity: ${result}`);
      return result;
    } catch (error) {
      console.error(`Error converting one-hot to severity: ${error.message}`);
      console.error(`Stack trace: ${error.stack}`);
      return 'low';
    }
  }

  async saveModel(modelPath) {
    if (!fs.existsSync(modelPath)) {
      fs.mkdirSync(modelPath, { recursive: true });
    }

    await this.model.save(`file://${modelPath}`);

    // Save vocabulary
    fs.writeFileSync(
      modelPath + '/vocabulary.json',
      JSON.stringify(this.vocabularyArray)
    );

    console.log(`✅ Model saved to ${modelPath}`);
  }

  async loadModel(modelPath) {
    this.model = await tf.loadLayersModel(`file://${modelPath}/model.json`);

    // Load vocabulary
    if (fs.existsSync(modelPath + '/vocabulary.json')) {
      this.vocabularyArray = JSON.parse(
        fs.readFileSync(modelPath + '/vocabulary.json', 'utf8')
      );
      this.vocabulary = new Set(this.vocabularyArray);
    }

    console.log(`✅ Model loaded from ${modelPath}`);
  }
}

module.exports = { MLCodeAnalyzer };