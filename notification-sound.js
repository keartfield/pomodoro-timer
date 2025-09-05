class NotificationSound {
  constructor() {
    this.audioContext = null;
  }
  
  async initAudioContext() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    
    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
  }
  
  async playStart() {
    await this.initAudioContext();
    
    // Clean, minimal start chime - single tone
    this.createTone(523.25, 0, 0.4, 0.3); // C5 - clear and gentle
  }
  
  async playComplete() {
    await this.initAudioContext();
    
    // Gentle completion chime - two harmonious tones
    this.createTone(523.25, 0, 0.6, 0.2);     // C5
    this.createTone(659.25, 0.15, 0.8, 0.15); // E5 - creates peaceful interval
  }
  
  createTone(frequency, startTime, duration, volume) {
    if (!this.audioContext) return;
    
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();
    const filterNode = this.audioContext.createBiquadFilter();
    
    // Sine wave for clean, minimal sound - Dieter Rams aesthetic
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime + startTime);
    
    // Subtle low-pass filter for warmth without harshness
    filterNode.type = 'lowpass';
    filterNode.frequency.setValueAtTime(2000, this.audioContext.currentTime + startTime);
    filterNode.Q.setValueAtTime(0.5, this.audioContext.currentTime + startTime);
    
    // Gentle envelope - soft attack and decay
    gainNode.gain.setValueAtTime(0, this.audioContext.currentTime + startTime);
    gainNode.gain.linearRampToValueAtTime(
      volume, 
      this.audioContext.currentTime + startTime + 0.05
    );
    gainNode.gain.exponentialRampToValueAtTime(
      0.001, 
      this.audioContext.currentTime + startTime + duration
    );
    
    // Connect nodes
    oscillator.connect(filterNode);
    filterNode.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    // Play the tone
    oscillator.start(this.audioContext.currentTime + startTime);
    oscillator.stop(this.audioContext.currentTime + startTime + duration);
  }
}
