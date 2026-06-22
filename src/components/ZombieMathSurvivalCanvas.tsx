import React, { useEffect, useRef, useState } from 'react';
import { Shield, Heart, HelpCircle, Clock, Zap, Volume2, VolumeX } from 'lucide-react';
import { parseFraction, formatMathSymbols, drawMathText } from './SpaceMathDefenderCanvas';

interface QuestionPart {
  id: number;
  question: string;
  choices: string[] | number[];
  correct_answer: string | number;
  explanation: string;
  topic?: string;
  reward_points: number;
  time_limit_seconds?: number;
}

interface ZombieMathSurvivalCanvasProps {
  activeQuestionPart: QuestionPart;
  streakCount: number;
  setStreakCount: React.Dispatch<React.SetStateAction<number>>;
  scoreCount: number;
  setScoreCount: React.Dispatch<React.SetStateAction<number>>;
  wrongCount: number;
  setWrongCount: React.Dispatch<React.SetStateAction<number>>;
  correctCount: number;
  setCorrectCount: React.Dispatch<React.SetStateAction<number>>;
  gameOver: boolean;
  setGameOver: React.Dispatch<React.SetStateAction<boolean>>;
  registerAnswerSelection: (choice: string) => void;
  gameExplanation: string | null;
  setGameExplanation: React.Dispatch<React.SetStateAction<string | null>>;
  onNext: () => void;
  customQuestionTime?: number;
  fontSize?: number | 'small' | 'medium' | 'large';
  isFullscreen?: boolean;
}

class Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  decay: number;

  constructor(x: number, y: number, color: string) {
    this.x = x;
    this.y = y;
    this.vx = (Math.random() - 0.5) * 8;
    this.vy = (Math.random() - 0.5) * 8;
    this.radius = Math.random() * 4 + 3;
    this.color = color;
    this.alpha = 1;
    this.decay = Math.random() * 0.02 + 0.015;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.alpha -= this.decay;
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, this.alpha);
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

class Laser {
  y: number;
  targetX: number;
  color: string;
  life: number;
  maxLife: number;

  constructor(y: number, targetX: number, isCorrect: boolean) {
    this.y = y;
    this.targetX = targetX;
    this.color = isCorrect ? '#10B981' : '#EF4444';
    this.life = 12;
    this.maxLife = 12;
  }

  update() {
    this.life--;
  }

  draw(ctx: CanvasRenderingContext2D, startX: number) {
    ctx.save();
    const pct = this.life / this.maxLife;
    ctx.globalAlpha = pct;
    ctx.strokeStyle = this.color;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(startX, this.y);
    ctx.lineTo(this.targetX, this.y);
    ctx.stroke();

    // White core laser
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(startX, this.y);
    ctx.lineTo(this.targetX, this.y);
    ctx.stroke();
    ctx.restore();
  }
}

class ZombieEntity {
  text: string;
  isCorrect: boolean;
  x: number;
  y: number;
  laneIdx: number;
  speed: number;
  width: number;
  height: number;
  wobbleOffset: number;

  constructor(text: string, isCorrect: boolean, x: number, y: number, speed: number, laneIdx: number) {
    this.text = text;
    this.isCorrect = isCorrect;
    this.x = x;
    this.y = y;
    this.laneIdx = laneIdx;
    this.speed = speed;
    this.width = 90;
    this.height = 70;
    this.wobbleOffset = Math.random() * Math.PI * 2;
  }

  update() {
    this.x -= this.speed;
  }

  draw(ctx: CanvasRenderingContext2D, time: number) {
    ctx.save();
    
    // Slow swing/wobble floating effect
    const wobble = Math.sin(time * 0.005 + this.wobbleOffset) * 4;
    const drawY = this.y - this.height / 2 + wobble;

    // Outer Zombie Capsule (Shadow)
    ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;

    // Body container (Vibrant Green cybernetic shield)
    ctx.fillStyle = '#059669';
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(this.x, drawY, this.width, this.height, 14);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0; // reset shadow

    // Drawing Cybernetic Glowing Red Eye Ports
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(this.x + 25, drawY + 22, 6, 0, Math.PI * 2);
    ctx.arc(this.x + 65, drawY + 22, 6, 0, Math.PI * 2);
    ctx.fill();

    // Small white pupils
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(this.x + 25, drawY + 22, 2, 0, Math.PI * 2);
    ctx.arc(this.x + 65, drawY + 22, 2, 0, Math.PI * 2);
    ctx.fill();

    // Dark titanium mask or teeth
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.roundRect(this.x + 20, drawY + 44, 50, 14, 4);
    ctx.fill();

    // Metal teeth lines
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;
    for (let tx = this.x + 26; tx <= this.x + 64; tx += 8) {
      ctx.beginPath();
      ctx.moveTo(tx, drawY + 44);
      ctx.lineTo(tx, drawY + 58);
      ctx.stroke();
    }

    // Lane identifier tag bubble (indicates keyboard shortcuts)
    ctx.fillStyle = 'rgba(245, 158, 11, 0.9)';
    ctx.beginPath();
    ctx.roundRect(this.x - 24, drawY + this.height/2 - 12, 20, 24, 6);
    ctx.fill();
    
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 12px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${this.laneIdx + 1}`, this.x - 14, drawY + this.height/2);

    // Draw the answer math text elegantly using space defender math library
    drawMathText(
      ctx,
      this.text,
      this.x + this.width / 2,
      drawY + this.height / 2,
      'bold 16px Inter, sans-serif',
      '#FFFFFF'
    );

    ctx.restore();
  }
}

export const ZombieMathSurvivalCanvas: React.FC<ZombieMathSurvivalCanvasProps> = ({
  activeQuestionPart,
  streakCount,
  setStreakCount,
  scoreCount,
  setScoreCount,
  wrongCount,
  setWrongCount,
  correctCount,
  setCorrectCount,
  gameOver,
  setGameOver,
  registerAnswerSelection,
  gameExplanation,
  setGameExplanation,
  onNext,
  customQuestionTime = 25,
  fontSize = 115,
  isFullscreen = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  
  // Local state for countdown & statistics inside current stage
  const [timeLeft, setTimeLeft] = useState(customQuestionTime);
  const [wallHp, setWallHp] = useState(3);
  const maxWallHp = 3;

  // Watchtower configuration properties for drawing
  const defenderWallX = 180;
  const laneYPositions = [140, 240, 340, 440]; // Center Y-planes of 4 pathways

  // References to keep entities for animation loop
  const zombiesRef = useRef<ZombieEntity[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const lasersRef = useRef<Laser[]>([]);
  const shakeRef = useRef<number>(0);
  const animationFrameId = useRef<number | null>(null);

  // Synthesize game effects using standard Web Audio API
  const playSynthSound = (type: 'laser' | 'explosion' | 'hurt') => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const audioCtx = new AudioCtx();
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      const now = audioCtx.currentTime;

      if (type === 'laser') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.15);
        gainNode.gain.setValueAtTime(0.2, now);
        gainNode.gain.linearRampToValueAtTime(0.001, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.15);
      } else if (type === 'explosion') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(30, now + 0.35);
        gainNode.gain.setValueAtTime(0.4, now);
        gainNode.gain.linearRampToValueAtTime(0.001, now + 0.35);
        
        // Add white noise for real explosion crash representation
        const bufferSize = audioCtx.sampleRate * 0.35;
        const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        const noiseNode = audioCtx.createBufferSource();
        noiseNode.buffer = buffer;
        const noiseFilter = audioCtx.createBiquadFilter();
        noiseFilter.type = 'lowpass';
        noiseFilter.frequency.value = 800;
        
        const noiseGain = audioCtx.createGain();
        noiseGain.gain.setValueAtTime(0.3, now);
        noiseGain.gain.linearRampToValueAtTime(0.001, now + 0.35);
        
        noiseNode.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        noiseGain.connect(audioCtx.destination);
        
        osc.start(now);
        osc.stop(now + 0.35);
        noiseNode.start(now);
        noiseNode.stop(now + 0.35);
      } else if (type === 'hurt') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(130, now);
        osc.frequency.setValueAtTime(80, now + 0.1);
        gainNode.gain.setValueAtTime(0.5, now);
        gainNode.gain.linearRampToValueAtTime(0.001, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
      }
    } catch (e) {
      console.warn("Audio synthesis error: ", e);
    }
  };

  // Setup/Reset stage when there's a new loaded active question part
  const resetZombiesForNewQuestion = () => {
    const choices = activeQuestionPart.choices;
    const correct = activeQuestionPart.correct_answer;
    const list: ZombieEntity[] = [];

    // Reset temporary states
    lasersRef.current = [];

    choices.forEach((choice, idx) => {
      if (idx >= laneYPositions.length) return;
      const isCorrect = String(choice) === String(correct);
      
      // Speed increases with high score to trigger dynamic survival tension
      const baseSpeed = 0.5 + Math.min(1.0, scoreCount * 0.003);
      const speed = baseSpeed + Math.random() * 0.3;

      // Spawning on the far right edge of the arena
      list.push(
        new ZombieEntity(
          String(choice),
          isCorrect,
          850, // Starting X coord
          laneYPositions[idx],
          speed,
          idx
        )
      );
    });

    zombiesRef.current = list;
    setTimeLeft(activeQuestionPart.time_limit_seconds || customQuestionTime);
  };

  useEffect(() => {
    resetZombiesForNewQuestion();
  }, [activeQuestionPart]);

  // Main countdown timer ticked by side effects
  useEffect(() => {
    if (gameOver || gameExplanation) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          // Time expired penalty
          triggerWrongChoiceResult(null);
          return activeQuestionPart.time_limit_seconds || customQuestionTime;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [gameOver, gameExplanation, activeQuestionPart]);

  // Shoot lane mechanic
  const shootLane = (laneIdx: number) => {
    if (gameOver || gameExplanation) return;

    // Locate matching zombie inside lane
    const targetZombie = zombiesRef.current.find(z => z.laneIdx === laneIdx);
    if (!targetZombie) return;

    const correctChoice = String(activeQuestionPart.correct_answer);
    const selectedChoice = String(activeQuestionPart.choices[laneIdx]);
    const isCorrect = selectedChoice === correctChoice;

    // Spawn Laser beam visual
    lasersRef.current.push(new Laser(laneYPositions[laneIdx], targetZombie.x, isCorrect));
    playSynthSound('laser');

    if (isCorrect) {
      playSynthSound('explosion');
      
      // Explosion splash particles
      for (let i = 0; i < 30; i++) {
        particlesRef.current.push(new Particle(targetZombie.x + 45, laneYPositions[laneIdx], '#34D399')); // Gold emerald
        particlesRef.current.push(new Particle(targetZombie.x + 45, laneYPositions[laneIdx], '#FBBF24')); // Yellow spark
      }

      // Add scores and go to next
      setScoreCount(prev => prev + activeQuestionPart.reward_points);
      setCorrectCount(prev => prev + 1);
      setStreakCount(prev => prev + 1);

      // Setup explanation block
      setGameExplanation(activeQuestionPart.explanation || "Đáp án hoàn toàn chính xác!");
    } else {
      playSynthSound('hurt');
      shakeRef.current = 15;

      // Failure particles
      for (let i = 0; i < 20; i++) {
        particlesRef.current.push(new Particle(targetZombie.x + 45, laneYPositions[laneIdx], '#EF4444')); // Red sparks
      }

      triggerWrongChoiceResult(laneIdx);
    }
  };

  // Process a failure scenario (wrong key/click or timer elapse)
  const triggerWrongChoiceResult = (failedLaneIdx: number | null) => {
    setWrongCount(prev => prev + 1);
    setStreakCount(0);
    
    setWallHp((prevHp) => {
      const nextHp = prevHp - 1;
      if (nextHp <= 0) {
        setGameOver(true);
      }
      return nextHp;
    });

    setGameExplanation(activeQuestionPart.explanation || "Rất tiếc, bạn đã chọn sai!");
  };

  // Bind hotkeys [1, 2, 3, 4] to shooting lanes
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '1') shootLane(0);
      else if (e.key === '2') shootLane(1);
      else if (e.key === '3') shootLane(2);
      else if (e.key === '4') shootLane(3);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameOver, gameExplanation, activeQuestionPart]);

  // Handle canvas sizing and responsiveness via ResizeObserver
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = 900;
      canvas.height = 550;
    };

    handleResize();
    const observer = new ResizeObserver(handleResize);
    if (containerRef.current) observer.observe(containerRef.current);

    return () => {
      observer.disconnect();
    };
  }, []);

  // Frame simulation loop (animation loops)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let localTime = 0;

    const gameLoop = () => {
      localTime++;
      
      // Shake decay
      if (shakeRef.current > 0) {
        shakeRef.current *= 0.9;
        if (shakeRef.current < 0.2) shakeRef.current = 0;
      }

      ctx.save();
      // Apply screen shake
      if (shakeRef.current > 0) {
        const dx = (Math.random() - 0.5) * shakeRef.current;
        const dy = (Math.random() - 0.5) * shakeRef.current;
        ctx.translate(dx, dy);
      }

      // Draw dark midnight gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      skyGrad.addColorStop(0, '#0F172A'); // Slate 900
      skyGrad.addColorStop(1, '#1E293B'); // Slate 800
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Star constellations
      ctx.fillStyle = 'rgba(148, 163, 184, 0.4)';
      for (let i = 0; i < 20; i++) {
        const sx = (Math.sin(i * 999) + 1) * 0.5 * canvas.width;
        const sy = (Math.cos(i * 123) + 1) * 0.4 * canvas.height;
        ctx.beginPath();
        ctx.arc(sx, sy, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw beautiful lanes
      laneYPositions.forEach((y, lIdx) => {
        // Lane background
        ctx.fillStyle = 'rgba(30, 41, 59, 0.6)';
        ctx.fillRect(defenderWallX, y - 35, canvas.width - defenderWallX, 70);

        // Grid borders
        ctx.strokeStyle = 'rgba(51, 65, 85, 0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(defenderWallX, y - 35);
        ctx.lineTo(canvas.width, y - 35);
        ctx.moveTo(defenderWallX, y + 35);
        ctx.lineTo(canvas.width, y + 35);
        ctx.stroke();

        // Lane center dashed guide
        ctx.strokeStyle = 'rgba(71, 85, 105, 0.7)';
        ctx.setLineDash([15, 15]);
        ctx.beginPath();
        ctx.moveTo(defenderWallX, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
        ctx.setLineDash([]); // clear dash
      });

      // Draw Main defensive Watchtower fort on the left
      ctx.fillStyle = '#334155'; // Wall base plate
      ctx.fillRect(0, 0, defenderWallX, canvas.height);

      // Bricks details overlay on the watchtower
      ctx.fillStyle = 'rgba(15, 23, 42, 0.15)';
      for (let cy = 0; cy < canvas.height; cy += 24) {
        ctx.fillRect(0, cy, defenderWallX, 2);
        for (let cx = 0; cx < defenderWallX; cx += 40) {
          ctx.fillRect(cx + (cy % 2 ? 20 : 0), cy, 2, 24);
        }
      }

      // Shooter platforms (Watchtowers) for each lane
      laneYPositions.forEach((y, lIdx) => {
        // Pad border
        ctx.fillStyle = '#64748B';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(defenderWallX - 25, y - 20, 25, 40, 6);
        ctx.fill();
        ctx.stroke();

        // Cyber energy core indicator orb (Glows based on key state)
        ctx.shadowColor = '#38BDF8';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(defenderWallX - 12, y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0; // clear glow shader

        // Shooter cannon barrel
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(defenderWallX - 5, y - 4, 12, 8);

        // Tower shooter name
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 11px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`THÁP CANH ${lIdx + 1}`, 16, y);
      });

      // Update and Draw Zombies
      if (!gameOver && !gameExplanation) {
        zombiesRef.current.forEach((zombie) => {
          zombie.update();
          
          // Breach detector
          if (zombie.x <= defenderWallX) {
            playSynthSound('hurt');
            shakeRef.current = 24;
            
            // Spawn debris particles on impact
            for (let i = 0; i < 40; i++) {
              particlesRef.current.push(new Particle(defenderWallX, zombie.y, '#94A3B8'));
              particlesRef.current.push(new Particle(defenderWallX, zombie.y, '#EF4444'));
            }

            triggerWrongChoiceResult(zombie.laneIdx);
          }
        });
      }

      zombiesRef.current.forEach((zombie) => {
        zombie.draw(ctx, localTime);
      });

      // Update & Draw projectile lasers
      lasersRef.current.forEach((laser) => {
        laser.update();
        laser.draw(ctx, defenderWallX);
      });
      lasersRef.current = lasersRef.current.filter((laser) => laser.life > 0);

      // Update & Draw explosion particles
      particlesRef.current.forEach((particle) => {
        particle.update();
        particle.draw(ctx);
      });
      particlesRef.current = particlesRef.current.filter((p) => p.alpha > 0);

      ctx.restore(); // Restore after screen shake

      animationFrameId.current = requestAnimationFrame(gameLoop);
    };

    animationFrameId.current = requestAnimationFrame(gameLoop);

    return () => {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, [gameOver, gameExplanation]);

  const clickCanvasEvent = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    // Calculate accurate mouse position based on original dimensions 900x550
    const mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const mouseY = ((e.clientY - rect.top) / rect.height) * canvas.height;

    // Check which zombie entity got clicked
    zombiesRef.current.forEach((zombie) => {
      const zDrawY = zombie.y - zombie.height / 2;
      const isWithinX = mouseX >= zombie.x && mouseX <= zombie.x + zombie.width;
      const isWithinY = mouseY >= zDrawY && mouseY <= zDrawY + zombie.height;

      if (isWithinX && isWithinY) {
        shootLane(zombie.laneIdx);
      }
    });
  };

  const currentFontSizeScale = typeof fontSize === 'string'
    ? (fontSize === 'small' ? 0.8 : fontSize === 'large' ? 1.3 : 1.0)
    : 1.0;

  return (
    <div
      ref={containerRef}
      className="flex flex-col items-center bg-slate-950 border border-slate-900 rounded-3xl p-4 md:p-6 shadow-2xl relative w-full overflow-hidden select-none"
    >
      {/* Game Header Bar */}
      <div className="w-full flex items-center justify-between mb-4 flex-wrap gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500 animate-pulse">
            🧟
          </div>
          <div>
            <h3 className="text-base font-black text-white leading-none">THÁP CANH THẦY MA</h3>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mt-1">Cấp lớp và Điểm cộng dồn</span>
          </div>
        </div>

        {/* Life bars / Hearts */}
        <div className="flex items-center gap-4 bg-slate-900/60 border border-slate-800 rounded-2xl px-4 py-1.5">
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-slate-400 font-black">HP THÀNH:</span>
            <div className="flex gap-1 text-sm">
              {Array.from({ length: maxWallHp }).map((_, i) => (
                <Heart
                  key={i}
                  className={`w-4 h-4 ${
                    i < wallHp ? 'text-rose-500 fill-rose-500' : 'text-slate-700'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="w-px h-4 bg-slate-800" />

          {/* Time Limit Remaining */}
          <div className="flex items-center gap-2 text-yellow-400">
            <Clock className="w-4 h-4 animate-spin-slow" />
            <span className="text-xs font-black font-mono">{timeLeft} Giây</span>
          </div>

          <div className="w-px h-4 bg-slate-800" />

          {/* Audio volume toggler */}
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main math question banner card */}
      <div className="w-full max-w-2xl bg-slate-900 border border-sky-500/10 rounded-2xl p-4 text-center mb-4 relative overflow-hidden shadow-inner">
        <div className="absolute top-2 right-2 flex items-center gap-1">
          <HelpCircle className="w-3.5 h-3.5 text-sky-400" />
          <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Đề bài</span>
        </div>
        
        <h4 className="text-lg md:text-xl font-extrabold text-white tracking-tight mt-1">
          {activeQuestionPart.question}
        </h4>
      </div>

      {/* Interactive HTML5 Graphics Canvas viewport */}
      <div className="relative w-full aspect-[900/550] bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
        <canvas
          ref={canvasRef}
          onClick={clickCanvasEvent}
          className="w-full h-full block cursor-crosshair"
        />

        {/* Dynamic game overlay explanation cards inside canvas region */}
        {gameExplanation && (
          <div className="absolute inset-x-0 bottom-0 p-5 bg-slate-950/95 border-t border-indigo-500/20 flex flex-col items-center justify-center text-center animate-fade-in gap-3">
            <div className="flex flex-col items-center">
              <span className="text-[10px] font-bold text-sky-400 uppercase tracking-widest mb-1 block">💡 GIẢI THÍCH CHI TIẾT</span>
              <p className="text-sm font-semibold text-slate-200 leading-relaxed max-w-xl">
                {gameExplanation}
              </p>
            </div>
            <button
              onClick={() => {
                setGameExplanation(null);
                onNext();
              }}
              className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-xs text-white font-black rounded-xl cursor-pointer transition-all shadow-md active:scale-95"
            >
              Tiếp Tục Bảo Vệ Thành →
            </button>
          </div>
        )}
      </div>

      {/* Quick visual instruction details footer */}
      <div className="w-full flex justify-between items-center text-[11px] text-slate-400 mt-3 font-semibold px-2">
        <span>🎮 Nhấp trực tiếp vào Zombie hoặc dùng Phím nóng: <strong className="text-amber-500">1, 2, 3, 4</strong></span>
        <span>🔥 Đầy lùi thây ma để bảo vệ thành trì!</span>
      </div>
    </div>
  );
};
