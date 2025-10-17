// scripts/progress-tracker.js

class ProgressTracker {
  constructor() {
    this.issues = {
      critical: 158,
      high: 328,
      medium: 479,
      low: 80
    };
    this.fixed = {
      critical: 0,
      high: 0,
      medium: 0,
      low: 0
    };
  }

  markFixed(severity, count = 1) {
    this.fixed[severity] += count;
    this.displayProgress();
  }

  displayProgress() {
    console.log('\n📊 Fix Progress:');
    Object.keys(this.issues).forEach(severity => {
      const total = this.issues[severity];
      const fixed = this.fixed[severity];
      const remaining = total - fixed;
      const percentage = ((fixed / total) * 100).toFixed(1);
      
      const icon = severity === 'critical' ? '🚨' : 
                   severity === 'high' ? '🔴' : 
                   severity === 'medium' ? '🟡' : '🟢';
      
      console.log(`${icon} ${severity}: ${fixed}/${total} (${percentage}%) - ${remaining} remaining`);
    });
  }
}