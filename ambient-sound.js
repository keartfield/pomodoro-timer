class AmbientSound {
  constructor() {
    this.audioContext = null;
    this.oscillators = [];
    this.gainNodes = [];
    this.filterNodes = [];
    this.isPlaying = false;
    this.loopTimeoutId = null;
  }
  
  async initAudioContext() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    
    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
  }
  
  async start() {
    if (this.isPlaying) return;
    
    await this.initAudioContext();
    this.isPlaying = true;
    this.playLoop();
  }
  
  stop() {
    this.isPlaying = false;
    
    if (this.loopTimeoutId) {
      clearTimeout(this.loopTimeoutId);
      this.loopTimeoutId = null;
    }
    
    this.oscillators.forEach(osc => {
      try {
        osc.stop();
      } catch (e) {
        // Ignore already stopped oscillators
      }
    });
    
    this.oscillators = [];
    this.gainNodes = [];
    this.filterNodes = [];
  }
  
  playLoop() {
    if (!this.isPlaying) return;
    
    const duration = 12; // 12 second loop for more meditative feel
    
    // Peaceful break-time chord progression in different key
    this.createAmbientTone(196, 0, duration * 0.8, 0.10);   // G3
    this.createAmbientTone(293.66, 1.5, duration * 0.9, 0.08); // D4
    this.createAmbientTone(392, 3, duration * 0.7, 0.06);   // G4
    this.createAmbientTone(587.33, 4.5, duration * 0.5, 0.05); // D5
    this.createAmbientTone(783.99, 6, duration * 0.4, 0.04); // G5
    
    // Next loop
    this.loopTimeoutId = setTimeout(() => {
      if (this.isPlaying) {
        this.playLoop();
      }
    }, duration * 1000);
  }
  
  createAmbientTone(frequency, startTime, duration, volume) {
    if (!this.audioContext || !this.isPlaying) return;
    
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();
    const filterNode = this.audioContext.createBiquadFilter();
    
    // Sine wave for gentle, meditative sound
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime + startTime);
    
    // Very subtle frequency modulation for organic feel
    oscillator.frequency.linearRampToValueAtTime(
      frequency * 1.001, 
      this.audioContext.currentTime + startTime + duration * 0.5
    );
    oscillator.frequency.linearRampToValueAtTime(
      frequency * 0.999, 
      this.audioContext.currentTime + startTime + duration
    );
    
    // Low-pass filter for warmth
    filterNode.type = 'lowpass';
    filterNode.frequency.setValueAtTime(500, this.audioContext.currentTime + startTime);
    filterNode.Q.setValueAtTime(0.3, this.audioContext.currentTime + startTime);
    
    // Very gentle envelope for break time relaxation
    gainNode.gain.setValueAtTime(0, this.audioContext.currentTime + startTime);
    gainNode.gain.linearRampToValueAtTime(
      volume, 
      this.audioContext.currentTime + startTime + duration * 0.5
    );
    gainNode.gain.linearRampToValueAtTime(
      volume * 0.6, 
      this.audioContext.currentTime + startTime + duration * 0.85
    );
    gainNode.gain.linearRampToValueAtTime(
      0, 
      this.audioContext.currentTime + startTime + duration
    );
    
    // Connect audio nodes
    oscillator.connect(filterNode);
    filterNode.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    // Store references for cleanup
    this.oscillators.push(oscillator);
    this.gainNodes.push(gainNode);
    this.filterNodes.push(filterNode);
    
    // Start and schedule stop
    oscillator.start(this.audioContext.currentTime + startTime);
    oscillator.stop(this.audioContext.currentTime + startTime + duration);
    
    // Clean up after oscillator ends
    oscillator.onended = () => {
      const oscIndex = this.oscillators.indexOf(oscillator);
      if (oscIndex > -1) {
        this.oscillators.splice(oscIndex, 1);
        this.gainNodes.splice(oscIndex, 1);
        this.filterNodes.splice(oscIndex, 1);
      }
    };
  }
}
