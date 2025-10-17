// scripts/auto-fix.js - Helper script

const fs = require('fs');
const path = require('path');

class AutoFixer {
  constructor(projectPath) {
    this.projectPath = projectPath;
    this.fixes = {
      eval: this.fixEval.bind(this),
      innerHTML: this.fixInnerHTML.bind(this),
      varDeclaration: this.fixVarDeclaration.bind(this),
      equality: this.fixEquality.bind(this)
    };
  }

  async fixEval(filePath) {
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Replace dangerous eval patterns
    content = content.replace(/eval\s*\([^)]*\)/g, 
      '/* SECURITY: eval() removed - please use safer alternative */');
    
    fs.writeFileSync(filePath, content);
    console.log(`✅ Fixed eval() in ${filePath}`);
  }

  async fixInnerHTML(filePath) {
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Replace innerHTML with textContent where safe
    content = content.replace(/\.innerHTML\s*=\s*["']([^"']*)["']/g, 
      '.textContent = "$1"');
    
    fs.writeFileSync(filePath, content);
    console.log(`✅ Fixed innerHTML in ${filePath}`);
  }

  async fixVarDeclaration(filePath) {
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Replace var with let (simple cases)
    content = content.replace(/\bvar\s+(\w+)\s*=/g, 'let $1 =');
    
    fs.writeFileSync(filePath, content);
    console.log(`✅ Fixed var declarations in ${filePath}`);
  }

  async fixEquality(filePath) {
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Replace == with ===
    content = content.replace(/([^=])==([^=])/g, '$1===$2');
    content = content.replace(/([^=])!=([^=])/g, '$1!==$2');
    
    fs.writeFileSync(filePath, content);
    console.log(`✅ Fixed equality checks in ${filePath}`);
  }

  async runAutoFixes() {
    const files = this.getAllFiles();
    
    for (const file of files) {
      if (file.endsWith('.js')) {
        await this.fixEval(file);
        await this.fixInnerHTML(file);
        await this.fixVarDeclaration(file);
        await this.fixEquality(file);
      }
    }
  }
}

// Usage
const fixer = new AutoFixer('./src');
fixer.runAutoFixes();