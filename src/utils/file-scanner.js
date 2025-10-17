const fs = require('fs');
const path = require('path');

class FileScanner {
  constructor(config) {
    this.config = config;
  }

  scanProject(projectPath) {
    const files = this.getAllFiles(projectPath);
    const structure = {
      totalFiles: files.length,
      files: {}
    };

    files.forEach(file => {
      const relativePath = path.relative(projectPath, file);
      try {
        const content = fs.readFileSync(file, 'utf-8');
        structure.files[relativePath] = {
          path: relativePath,
          content: content,
          lines: content.split('\n').length,
          size: fs.statSync(file).size
        };
      } catch (error) {
        console.warn(`⚠️  Could not read file: ${relativePath}`);
      }
    });

    return structure;
  }

  getAllFiles(dirPath, arrayOfFiles = []) {
    try {
      const files = fs.readdirSync(dirPath);

      files.forEach(file => {
        const filePath = path.join(dirPath, file);
        
        if (this.isIgnored(filePath)) {
          return;
        }

        if (fs.statSync(filePath).isDirectory()) {
          arrayOfFiles = this.getAllFiles(filePath, arrayOfFiles);
        } else {
          const ext = path.extname(file);
          const size = fs.statSync(filePath).size;
          
          if (this.config.extensions.includes(ext) && size <= this.config.maxFileSize) {
            arrayOfFiles.push(filePath);
          }
        }
      });
    } catch (error) {
      console.warn(`⚠️  Could not read directory: ${dirPath}`);
    }

    return arrayOfFiles;
  }

  isIgnored(filePath) {
    const parts = filePath.split(path.sep);
    
    // Check if any folder in path is ignored
    for (const folder of this.config.ignoreFolders) {
      if (parts.includes(folder)) return true;
    }
    
    // Check if file is ignored
    const fileName = path.basename(filePath);
    if (this.config.ignoreFiles.some(pattern => {
      // Support wildcards
      const regex = new RegExp(pattern.replace('*', '.*'));
      return regex.test(fileName);
    })) {
      return true;
    }
    
    return false;
  }
}

module.exports = { FileScanner };