class FocusAmbient {
  constructor() {
    this.audioContext = null;
    this.oscillators = [];
    this.gainNodes = [];
    this.filterNodes = [];
    this.delayNodes = [];
    this.isPlaying = false;
    this.loopTimeoutId = null;
    this.currentPhase = 0; // Track harmonic progression
    
    // Inspired by async/Music for Airports - slow evolving textures
    this.harmonicProgression = [
      // Phase 1: Cmaj7 - peaceful opening
      [261.63, 329.63, 392.00, 493.88], // C4, E4, G4, B4
      // Phase 2: Am7 - introspective
      [220.00, 261.63, 329.63, 415.30], // A3, C4, E4, G#4
      // Phase 3: Fmaj7 - floating
      [174.61, 220.00, 261.63, 329.63], // F3, A3, C4, E4
      // Phase 4: G7sus4 - suspended resolution
      [196.00, 261.63, 293.66, 369.99], // G3, C4, D4, F#4
    ];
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
    this.currentPhase = 0;
    this.playPhase();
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
    this.delayNodes = [];
  }
  
  playPhase() {
    if (!this.isPlaying) return;
    
    const phaseDuration = 45; // 45 seconds per harmonic phase - very slow like Eno
    const currentChord = this.harmonicProgression[this.currentPhase];
    
    // Create layered drone textures
    this.createDroneLayer(currentChord[0] * 0.5, 0, phaseDuration, 0.08, 'sawtooth'); // Sub bass
    this.createDroneLayer(currentChord[0], 2, phaseDuration * 0.9, 0.12, 'sine'); // Foundation
    this.createDroneLayer(currentChord[1], 8, phaseDuration * 0.8, 0.10, 'triangle'); // Third
    this.createDroneLayer(currentChord[2], 15, phaseDuration * 0.7, 0.08, 'sine'); // Fifth
    this.createDroneLayer(currentChord[3], 22, phaseDuration * 0.6, 0.06, 'sine'); // Seventh
    
    // Add subtle high frequency sparkles (like Sakamoto's crystalline touches)
    this.createSparkle(currentChord[2] * 2, 12, phaseDuration * 0.3, 0.03);
    this.createSparkle(currentChord[3] * 2, 28, phaseDuration * 0.2, 0.025);
    
    // Very slow LFO modulation for organic breathing
    this.createModulatedDrone(currentChord[1] * 1.5, 35, phaseDuration * 0.4, 0.04);
    
    // Move to next phase
    this.loopTimeoutId = setTimeout(() => {
      if (this.isPlaying) {
        this.currentPhase = (this.currentPhase + 1) % this.harmonicProgression.length;
        this.playPhase();
      }
    }, phaseDuration * 1000);
  }
  
  createDroneLayer(frequency, startTime, duration, volume, waveType = 'sine') {
    if (!this.audioContext || !this.isPlaying) return;
    
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();
    const filterNode = this.audioContext.createBiquadFilter();
    
    oscillator.type = waveType;
    oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime + startTime);
    
    // Very subtle frequency drift for organic feel (Eno style)
    const driftAmount = frequency * 0.002;
    oscillator.frequency.linearRampToValueAtTime(
      frequency + driftAmount, 
      this.audioContext.currentTime + startTime + duration * 0.3
    );
    oscillator.frequency.linearRampToValueAtTime(
      frequency - driftAmount, 
      this.audioContext.currentTime + startTime + duration * 0.7
    );
    oscillator.frequency.linearRampToValueAtTime(
      frequency, 
      this.audioContext.currentTime + startTime + duration
    );
    
    // Warm low-pass filtering
    filterNode.type = 'lowpass';
    filterNode.frequency.setValueAtTime(800, this.audioContext.currentTime + startTime);
    filterNode.Q.setValueAtTime(0.4, this.audioContext.currentTime + startTime);
    
    // Very long, gentle envelope - like breathing
    gainNode.gain.setValueAtTime(0, this.audioContext.currentTime + startTime);
    gainNode.gain.linearRampToValueAtTime(
      volume * 0.3, 
      this.audioContext.currentTime + startTime + duration * 0.2
    );
    gainNode.gain.linearRampToValueAtTime(
      volume, 
      this.audioContext.currentTime + startTime + duration * 0.4
    );
    gainNode.gain.linearRampToValueAtTime(
      volume * 0.8, 
      this.audioContext.currentTime + startTime + duration * 0.8
    );
    gainNode.gain.linearRampToValueAtTime(
      0, 
      this.audioContext.currentTime + startTime + duration
    );
    
    // Connect with subtle delay for spaciousness
    const delayNode = this.audioContext.createDelay(2.0);
    delayNode.delayTime.setValueAtTime(0.3, this.audioContext.currentTime + startTime);
    
    const delayGain = this.audioContext.createGain();
    delayGain.gain.setValueAtTime(0.15, this.audioContext.currentTime + startTime);
    
    oscillator.connect(filterNode);
    filterNode.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    // Delay send
    gainNode.connect(delayNode);
    delayNode.connect(delayGain);
    delayGain.connect(this.audioContext.destination);
    
    this.oscillators.push(oscillator);
    this.gainNodes.push(gainNode);
    this.filterNodes.push(filterNode);
    this.delayNodes.push(delayNode);
    
    oscillator.start(this.audioContext.currentTime + startTime);
    oscillator.stop(this.audioContext.currentTime + startTime + duration);
    
    oscillator.onended = () => {
      const oscIndex = this.oscillators.indexOf(oscillator);
      if (oscIndex > -1) {
        this.oscillators.splice(oscIndex, 1);
        this.gainNodes.splice(oscIndex, 1);
        this.filterNodes.splice(oscIndex, 1);
        this.delayNodes.splice(oscIndex, 1);
      }
    };
  }
  
  createSparkle(frequency, startTime, duration, volume) {
    if (!this.audioContext || !this.isPlaying) return;
    
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();
    const filterNode = this.audioContext.createBiquadFilter();
    
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime + startTime);
    
    // High-pass filter for crystalline quality
    filterNode.type = 'highpass';
    filterNode.frequency.setValueAtTime(1000, this.audioContext.currentTime + startTime);
    filterNode.Q.setValueAtTime(2, this.audioContext.currentTime + startTime);
    
    // Quick attack, long decay like piano harmonics
    gainNode.gain.setValueAtTime(0, this.audioContext.currentTime + startTime);
    gainNode.gain.linearRampToValueAtTime(
      volume, 
      this.audioContext.currentTime + startTime + 0.1
    );
    gainNode.gain.exponentialRampToValueAtTime(
      volume * 0.01, 
      this.audioContext.currentTime + startTime + duration
    );
    
    oscillator.connect(filterNode);
    filterNode.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    this.oscillators.push(oscillator);
    this.gainNodes.push(gainNode);
    this.filterNodes.push(filterNode);
    
    oscillator.start(this.audioContext.currentTime + startTime);
    oscillator.stop(this.audioContext.currentTime + startTime + duration);
    
    oscillator.onended = () => {
      const oscIndex = this.oscillators.indexOf(oscillator);
      if (oscIndex > -1) {
        this.oscillators.splice(oscIndex, 1);
        this.gainNodes.splice(oscIndex, 1);
        this.filterNodes.splice(oscIndex, 1);
      }
    };
  }
  
  createModulatedDrone(frequency, startTime, duration, volume) {
    if (!this.audioContext || !this.isPlaying) return;
    
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();
    const filterNode = this.audioContext.createBiquadFilter();
    const lfoOscillator = this.audioContext.createOscillator();
    const lfoGain = this.audioContext.createGain();
    
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime + startTime);
    
    // Very slow LFO for breathing modulation
    lfoOscillator.type = 'sine';
    lfoOscillator.frequency.setValueAtTime(0.05, this.audioContext.currentTime + startTime); // 20 second cycle
    lfoGain.gain.setValueAtTime(2, this.audioContext.currentTime + startTime); // ±2Hz modulation
    
    lfoOscillator.connect(lfoGain);
    lfoGain.connect(oscillator.frequency);
    
    filterNode.type = 'lowpass';
    filterNode.frequency.setValueAtTime(600, this.audioContext.currentTime + startTime);
    filterNode.Q.setValueAtTime(0.5, this.audioContext.currentTime + startTime);
    
    gainNode.gain.setValueAtTime(0, this.audioContext.currentTime + startTime);
    gainNode.gain.linearRampToValueAtTime(
      volume, 
      this.audioContext.currentTime + startTime + duration * 0.3
    );
    gainNode.gain.linearRampToValueAtTime(
      0, 
      this.audioContext.currentTime + startTime + duration
    );
    
    oscillator.connect(filterNode);
    filterNode.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    this.oscillators.push(oscillator, lfoOscillator);
    this.gainNodes.push(gainNode, lfoGain);
    this.filterNodes.push(filterNode);
    
    oscillator.start(this.audioContext.currentTime + startTime);
    lfoOscillator.start(this.audioContext.currentTime + startTime);
    oscillator.stop(this.audioContext.currentTime + startTime + duration);
    lfoOscillator.stop(this.audioContext.currentTime + startTime + duration);
    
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