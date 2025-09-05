class PomodoroTimer {
  constructor() {
    // DOM elements
    this.modeText = document.getElementById('modeText');
    this.sessionCount = document.getElementById('sessionCount');
    this.timeDisplay = document.getElementById('timeDisplay');
    this.startBtn = document.getElementById('startBtn');
    this.pauseBtn = document.getElementById('pauseBtn');
    this.resetBtn = document.getElementById('resetBtn');
    this.focusMinutes = document.getElementById('focusMinutes');
    this.breakMinutes = document.getElementById('breakMinutes');
    this.maxSetsInput = document.getElementById('maxSets');
    
    // Timer state
    this.isRunning = false;
    this.isPaused = false;
    this.currentMode = 'focus'; // 'focus' or 'break'
    this.currentSet = 1;
    this.maxSets = 4;
    this.currentSession = 1; // 1=focus, 2=break within current set
    
    // Time settings (in seconds)
    this.focusTime = 25 * 60; // 25 minutes
    this.breakTime = 5 * 60;  // 5 minutes
    
    // Current timer state
    this.currentTime = this.focusTime;
    this.totalTime = this.focusTime;
    this.intervalId = null;
    
    // Audio
    this.ambientSound = new AmbientSound(); // For break mode
    this.focusAmbient = new FocusAmbient(); // For focus mode
    this.notificationSound = new NotificationSound();
    
    this.init();
  }
  
  init() {
    this.startBtn.addEventListener('click', () => this.start());
    this.pauseBtn.addEventListener('click', () => this.pause());
    this.resetBtn.addEventListener('click', () => this.reset());
    
    this.focusMinutes.addEventListener('change', () => this.updateFocusTime());
    this.breakMinutes.addEventListener('change', () => this.updateBreakTime());
    this.maxSetsInput.addEventListener('change', () => this.updateMaxSets());
    
    // Initialize display
    this.updateDisplay();
    this.updateSessionDisplay();
    this.updateButtonStates();
  }
  
  updateFocusTime() {
    const minutes = parseInt(this.focusMinutes.value) || 25;
    this.focusTime = minutes * 60;
    
    if (this.currentMode === 'focus' && !this.isRunning) {
      this.currentTime = this.focusTime;
      this.totalTime = this.focusTime;
      this.updateDisplay();
    }
  }
  
  updateBreakTime() {
    const minutes = parseInt(this.breakMinutes.value) || 5;
    this.breakTime = minutes * 60;
    
    if (this.currentMode === 'break' && !this.isRunning) {
      this.currentTime = this.breakTime;
      this.totalTime = this.breakTime;
      this.updateDisplay();
    }
  }
  
  updateMaxSets() {
    const sets = parseInt(this.maxSetsInput.value) || 4;
    this.maxSets = sets;
    this.updateSessionDisplay();
  }
  
  start() {
    if (this.isPaused) {
      this.resume();
      return;
    }
    
    this.isRunning = true;
    this.isPaused = false;
    
    // Play start notification
    this.notificationSound.playStart();
    
    // Start appropriate ambient sound based on mode
    if (this.currentMode === 'focus') {
      this.focusAmbient.start();
    }
    
    this.updateButtonStates();
    
    this.intervalId = setInterval(() => {
      this.currentTime--;
      this.updateDisplay();
      
      if (this.currentTime <= 0) {
        this.complete();
      }
    }, 1000);
  }
  
  pause() {
    this.isRunning = false;
    this.isPaused = true;
    
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    
    // Stop all ambient sounds
    this.ambientSound.stop();
    this.focusAmbient.stop();
    
    this.updateButtonStates();
  }
  
  resume() {
    this.isRunning = true;
    this.isPaused = false;
    
    // Resume appropriate ambient sound based on mode
    if (this.currentMode === 'break') {
      this.ambientSound.start();
    } else if (this.currentMode === 'focus') {
      this.focusAmbient.start();
    }
    
    this.updateButtonStates();
    
    this.intervalId = setInterval(() => {
      this.currentTime--;
      this.updateDisplay();
      
      if (this.currentTime <= 0) {
        this.complete();
      }
    }, 1000);
  }
  
  reset() {
    this.isRunning = false;
    this.isPaused = false;
    
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    
    // Stop all sounds and effects
    this.ambientSound.stop();
    this.focusAmbient.stop();
    document.body.classList.remove('gradient-animation');
    
    // Reset to focus mode
    this.currentMode = 'focus';
    this.currentSet = 1;
    this.currentSession = 1;
    this.currentTime = this.focusTime;
    this.totalTime = this.focusTime;
    
    // Update UI
    this.updateModeDisplay();
    this.updateDisplay();
    this.updateSessionDisplay();
    this.updateButtonStates();
  }
  
  complete() {
    this.isRunning = false;
    this.isPaused = false;
    
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    
    if (this.currentMode === 'focus') {
      // Focus session completed
      this.notificationSound.playComplete();
      
      // Switch to break
      this.currentSession = 2; // Now in break phase
      this.currentMode = 'break';
      this.currentTime = this.breakTime;
      this.totalTime = this.breakTime;
      
      // Start ambient sound for break
      this.ambientSound.start();
      document.body.classList.add('gradient-animation');
      
      // Update UI first
      this.updateModeDisplay();
      this.updateDisplay();
      this.updateSessionDisplay();
      
      // Auto-start break timer
      this.isRunning = true;
      this.isPaused = false;
      this.updateButtonStates();
      
      this.intervalId = setInterval(() => {
        this.currentTime--;
        this.updateDisplay();
        
        if (this.currentTime <= 0) {
          this.complete();
        }
      }, 1000);
      return; // Exit early to avoid double UI updates
    } else {
      // Break completed
      this.notificationSound.playComplete();
      this.ambientSound.stop();
      document.body.classList.remove('gradient-animation');
      
      if (this.currentSet >= this.maxSets) {
        // All sets completed - reset to beginning
        this.currentSet = 1;
        this.currentSession = 1;
        this.currentMode = 'focus';
        this.currentTime = this.focusTime;
        this.totalTime = this.focusTime;
      } else {
        // Move to next set
        this.currentSet++;
        this.currentSession = 1;
        this.currentMode = 'focus';
        this.currentTime = this.focusTime;
        this.totalTime = this.focusTime;
        
        // Update UI first
        this.updateModeDisplay();
        this.updateDisplay();
        this.updateSessionDisplay();
        
        // Auto-start focus timer
        this.isRunning = true;
        this.isPaused = false;
        
        // Start focus ambient music
        this.focusAmbient.start();
        
        this.updateButtonStates();
        
        this.intervalId = setInterval(() => {
          this.currentTime--;
          this.updateDisplay();
          
          if (this.currentTime <= 0) {
            this.complete();
          }
        }, 1000);
        return; // Exit early to avoid double UI updates
      }
    }
    
    this.updateModeDisplay();
    this.updateDisplay();
    this.updateSessionDisplay();
    this.updateButtonStates();
  }
  
  updateDisplay() {
    const minutes = Math.floor(this.currentTime / 60);
    const seconds = this.currentTime % 60;
    this.timeDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
  
  updateSessionDisplay() {
    this.sessionCount.textContent = `${this.currentSet}/${this.maxSets}`;
  }
  
  updateModeDisplay() {
    if (this.currentMode === 'focus') {
      this.modeText.textContent = 'FOCUS';
      document.body.classList.remove('break-mode');
    } else {
      this.modeText.textContent = 'BREAK';
      document.body.classList.add('break-mode');
    }
  }
  
  
  updateButtonStates() {
    if (this.isRunning) {
      this.startBtn.disabled = true;
      this.pauseBtn.disabled = false;
      this.resetBtn.disabled = false;
      this.startBtn.textContent = 'START';
    } else if (this.isPaused) {
      this.startBtn.disabled = false;
      this.pauseBtn.disabled = true;
      this.resetBtn.disabled = false;
      this.startBtn.textContent = 'RESUME';
    } else {
      this.startBtn.disabled = false;
      this.pauseBtn.disabled = true;
      this.resetBtn.disabled = false;
      this.startBtn.textContent = 'START';
    }
  }
}

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
  new PomodoroTimer();
});
