import React, { useEffect, useRef, useState } from 'react';
import { Target, Shield, Heart, Clock, Zap, Volume2, VolumeX, ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';
import { parseAndRenderMath, drawMathText, setGlobalFontScale } from './SpaceMathDefenderCanvas';

interface QuestionPart {
  id: number;
  grade: number;
  topic: string;
  difficulty: string;
  question: string;
  choices: string[];
  correct_answer: string;
  explanation: string;
  reward_points: number;
  time_limit_seconds: number;
}

interface SnakeMathCanvasProps {
  activeQuestionPart: QuestionPart | null;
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
  customTimerSpeed?: number;
  customQuestionTime?: number;
  setCustomQuestionTime?: React.Dispatch<React.SetStateAction<number>>;
  fontSize?: number | 'small' | 'medium' | 'large';
  isFullscreen?: boolean;
}

class SnakeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number = 1.0;
  maxAge: number = 30;
  age: number = 0;

  constructor(x: number, y: number, color: string) {
    this.x = x;
    this.y = y;
    const a = Math.random() * Math.PI * 2;
    const s = 0.5 + Math.random() * 3.5;
    this.vx = Math.cos(a) * s;
    this.vy = Math.sin(a) * s;
    this.radius = 1.5 + Math.random() * 2.5;
    this.color = color;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.age++;
    this.alpha = Math.max(0, 1 - this.age / this.maxAge);
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

class FloatingScore {
  x: number;
  y: number;
  text: string;
  color: string;
  alpha: number = 1.0;
  age: number = 0;
  duration: number = 45;

  constructor(x: number, y: number, text: string, color: string) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
  }

  update() {
    this.y -= 0.65;
    this.age++;
    this.alpha = Math.max(0, 1 - this.age / this.duration);
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.fillStyle = this.color;
    ctx.font = "bold 15px sans-serif";
    ctx.textAlign = 'center';
    ctx.shadowBlur = 4;
    ctx.shadowColor = "black";
    ctx.fillText(this.text, this.x, this.y);
    ctx.restore();
  }
}

class SnakeSoundManager {
  private ctx: AudioContext | null = null;
  public enabled: boolean = true;

  private init() {
    if (!this.ctx) {
      try {
        const AudioClass = window.AudioContext || (window as any).webkitAudioContext;
        this.ctx = new AudioClass();
      } catch (e) {
        console.warn("Sound aborted");
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public playBite() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(400, now);
    osc.frequency.exponentialRampToValueAtTime(1200, now + 0.15);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playHurt() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.linearRampToValueAtTime(55, now + 0.35);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  public playTick() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1000, now);

    gain.gain.setValueAtTime(0.03, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }
}

export const SnakeMathCanvas: React.FC<SnakeMathCanvasProps> = ({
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
  customQuestionTime = 30,
  fontSize = 'medium',
  isFullscreen
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof fontSize === 'number') {
      setGlobalFontScale(fontSize / 100);
    } else if (fontSize === 'small') {
      setGlobalFontScale(0.85);
    } else if (fontSize === 'large') {
      setGlobalFontScale(1.45);
    } else {
      setGlobalFontScale(1.15);
    }
  }, [fontSize]);

  const [timeLeft, setTimeLeft] = useState<number>(customQuestionTime);
  const [totalTime] = useState<number>(customQuestionTime);
  const [feedbackOverlay, setFeedbackOverlay] = useState<{ text: string; color: string } | null>(null);
  const [combatLog, setCombatLog] = useState<string>("🐍 Pilot chú rắn Neon xanh ăn kẹo chứa đáp án chính xác!");
  const [isMuted, setIsMuted] = useState<boolean>(() => {
    return localStorage.getItem('snakemath_muted') === 'true';
  });

  const soundRef = useRef<SnakeSoundManager | null>(null);
  if (!soundRef.current) {
    soundRef.current = new SnakeSoundManager();
  }

  useEffect(() => {
    if (soundRef.current) {
      soundRef.current.enabled = !isMuted;
    }
    localStorage.setItem('snakemath_muted', String(isMuted));
  }, [isMuted]);

  // Handle Game Coordinates & Status loops
  const gameStateRef = useRef<{
    snake: Array<{ x: number; y: number }>;
    direction: { x: number; y: number };
    customCandies: Array<{ label: string; ansStr: string; x: number; y: number; active: boolean; pulse: number }>;
    particles: SnakeParticle[];
    floatingTexts: FloatingScore[];
    isResolving: boolean;
    timeLeft: number;
    lastTimeLeftSet: number;
    gameInitialized: boolean;
    pathfindTargetIdx: number | null; // index of autowalk candy
  }>({
    snake: [
      { x: 200, y: 240 },
      { x: 180, y: 240 },
      { x: 160, y: 240 },
      { x: 140, y: 240 },
    ],
    direction: { x: 20, y: 0 }, // Steer speed block grid
    customCandies: [],
    particles: [],
    floatingTexts: [],
    isResolving: false,
    timeLeft: customQuestionTime,
    lastTimeLeftSet: customQuestionTime,
    gameInitialized: false,
    pathfindTargetIdx: null,
  });

  // Keyboard handler for steer manually
  useEffect(() => {
    const handleKeys = (e: KeyboardEvent) => {
      const state = gameStateRef.current;
      if (state.isResolving || gameOver) return;

      // prevent scrolling arrows inside iframe
      const keys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyS", "KeyA", "KeyD"];
      if (keys.includes(e.code)) {
        e.preventDefault();
      }

      const dir = state.direction;
      if ((e.code === 'ArrowUp' || e.code === 'KeyW') && dir.y === 0) {
        state.direction = { x: 0, y: -20 };
        state.pathfindTargetIdx = null; // disable autopilot
      } else if ((e.code === 'ArrowDown' || e.code === 'KeyS') && dir.y === 0) {
        state.direction = { x: 0, y: 20 };
        state.pathfindTargetIdx = null;
      } else if ((e.code === 'ArrowLeft' || e.code === 'KeyA') && dir.x === 0) {
        state.direction = { x: -20, y: 0 };
        state.pathfindTargetIdx = null;
      } else if ((e.code === 'ArrowRight' || e.code === 'KeyD') && dir.x === 0) {
        state.direction = { x: 20, y: 0 };
        state.pathfindTargetIdx = null;
      }
    };

    window.addEventListener('keydown', handleKeys);
    return () => window.removeEventListener('keydown', handleKeys);
  }, [gameOver]);

  // Listen to keyboard digits (1, 2, 3, 4) for choosing answers without conflict
  useEffect(() => {
    const handleChoiceKeys = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === "INPUT" || document.activeElement?.tagName === "TEXTAREA") return;
      if (gameOver || !activeQuestionPart || gameStateRef.current.isResolving || gameExplanation !== null) return;

      if (['1', '2', '3', '4'].includes(e.key)) {
        const choiceIndex = parseInt(e.key, 10) - 1;
        const choice = activeQuestionPart.choices[choiceIndex];
        if (choice !== undefined) {
          handleChoiceButtonChoose(String(choice));
        }
      } else if (e.key === 'Enter') {
        if (gameExplanation) {
          gameStateRef.current.isResolving = false;
          onNext();
        }
      }
    };

    window.addEventListener('keydown', handleChoiceKeys);
    return () => {
      window.removeEventListener('keydown', handleChoiceKeys);
    };
  }, [activeQuestionPart, gameOver, gameExplanation]);

  // Load question and set candies positions randomly
  useEffect(() => {
    const state = gameStateRef.current;
    state.isResolving = false;
    state.timeLeft = customQuestionTime;
    setTimeLeft(customQuestionTime);
    setFeedbackOverlay(null);
    setGameExplanation(null);
    state.pathfindTargetIdx = null;

    // Snake starts in center
    state.snake = [
      { x: 400, y: 240 },
      { x: 380, y: 240 },
      { x: 360, y: 240 },
      { x: 340, y: 240 },
    ];
    state.direction = { x: 20, y: 0 };

    if (activeQuestionPart) {
      // Position 4 candies strategically in different quadrats
      const quadrants = [
        { minX: 80, maxX: 300, minY: 80, maxY: 180 },
        { minX: 500, maxX: 720, minY: 80, maxY: 180 },
        { minX: 80, maxX: 300, minY: 300, maxY: 420 },
        { minX: 500, maxX: 720, minY: 300, maxY: 420 }
      ];

      // Shuffle quadrants so answer positions randomize
      const shuffledQuads = [...quadrants].sort(() => Math.random() - 0.5);

      const candies = activeQuestionPart.choices.map((choice, i) => {
        const quad = shuffledQuads[i];
        const gridX = Math.floor((quad.minX + Math.random() * (quad.maxX - quad.minX)) / 20) * 20;
        const gridY = Math.floor((quad.minY + Math.random() * (quad.maxY - quad.minY)) / 20) * 20;
        return {
          label: ['A', 'B', 'C', 'D'][i],
          ansStr: String(choice),
          x: gridX,
          y: gridY,
          active: true,
          pulse: 0
        };
      });
      state.customCandies = candies;
    }
  }, [activeQuestionPart, customQuestionTime, setGameExplanation]);

  // Game loops
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let isActive = true;
    let animId: number;
    let framesCount = 0;
    const state = gameStateRef.current;

    const gameLoop = () => {
      if (!isActive) return;
      // Render matrix board background
      ctx.fillStyle = "#030712";
      ctx.fillRect(0, 0, 800, 480);

      // Draw faint cybernetic grid
      ctx.strokeStyle = "rgba(16, 185, 129, 0.05)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x < 800; x += 20) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 480);
      }
      for (let y = 0; y < 480; y += 20) {
        ctx.moveTo(0, y);
        ctx.lineTo(800, y);
      }
      ctx.stroke();

      // Cyber glowing borders
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(4, 4, 792, 472, 16);
      ctx.stroke();

      // Render Floating Text elements
      state.floatingTexts.forEach(t => {
        t.update();
        t.draw(ctx);
      });
      state.floatingTexts = state.floatingTexts.filter(t => t.alpha > 0);

      // Render Candies
      state.customCandies.forEach((c) => {
        if (!c.active) return;
        c.pulse += 0.08;
        const radius = 10 + Math.sin(c.pulse) * 2.5;

        // Bouncing background glow pod
        ctx.save();
        ctx.shadowBlur = 12;
        ctx.shadowColor = "#3b82f6";
        ctx.fillStyle = "#2563eb"; // Cyber blue candy
        ctx.beginPath();
        ctx.arc(c.x, c.y, radius, 0, Math.PI * 2);
        ctx.fill();

        // Text display on top of fruit candy
        ctx.fillStyle = "#ffffff";
        ctx.font = "black 10px monospace";
        ctx.textAlign = 'center';
        ctx.fillText(c.label, c.x, c.y - radius - 5);

        // Candy value text label
        drawMathText(ctx, c.ansStr, c.x, c.y + radius + 15, "bold 13px Inter, sans-serif", "#93c5fd");
        ctx.restore();
      });

      // Update snake physics selectively at a standard grid step speed (e.g. once every 7 frames)
      framesCount++;
      const speedStep = 6; // lower is faster snake
      if (framesCount >= speedStep) {
        framesCount = 0;

        if (!gameOver && !state.isResolving) {
          // Autopilot algorithm to pathfind choice candy
          if (state.pathfindTargetIdx !== null) {
            const targetCandy = state.customCandies[state.pathfindTargetIdx];
            const head = state.snake[0];
            
            // Steer in axis towards candy
            if (head.x < targetCandy.x && state.direction.x === 0) {
              state.direction = { x: 20, y: 0 };
            } else if (head.x > targetCandy.x && state.direction.x === 0) {
              state.direction = { x: -20, y: 0 };
            } else if (head.y < targetCandy.y && state.direction.y === 0) {
              state.direction = { x: 0, y: 20 };
            } else if (head.y > targetCandy.y && state.direction.y === 0) {
              state.direction = { x: 0, y: -20 };
            } else {
              // Same lane axis adjustment
              if (head.x !== targetCandy.x) {
                state.direction = { x: head.x < targetCandy.x ? 20 : -20, y: 0 };
              } else if (head.y !== targetCandy.y) {
                state.direction = { x: 0, y: head.y < targetCandy.y ? 20 : -20 };
              }
            }
          }

          // Move the snake body elements
          const head = state.snake[0];
          const dir = state.direction;
          const newHead = { x: head.x + dir.x, y: head.y + dir.y };

          // Boundaries loops wrapping around matrix edges safely
          if (newHead.x < 10) newHead.x = 770;
          if (newHead.x > 780) newHead.x = 20;
          if (newHead.y < 10) newHead.y = 450;
          if (newHead.y > 460) newHead.y = 20;

          // Check if snake bites candy
          let eatenIndex = -1;
          state.customCandies.forEach((c, idx) => {
            if (!c.active) return;
            const dist = Math.hypot(newHead.x - c.x, newHead.y - c.y);
            if (dist < 25) {
              eatenIndex = idx;
            }
          });

          if (eatenIndex !== -1) {
            // Bite candy!
            evaluateEatingCandy(eatenIndex);
          } else {
            // Regular walk segment update: pop last item
            state.snake.pop();
          }

          // Add new head segment
          state.snake.unshift(newHead);
        }
      }

      // Draw Snake body
      state.snake.forEach((segment, i) => {
        const isHead = i === 0;
        ctx.save();
        
        ctx.shadowBlur = isHead ? 14 : 6;
        ctx.shadowColor = isHead ? "#34d399" : "#10b981";
        ctx.fillStyle = isHead ? "#34d399" : "rgba(16, 185, 129, 0.7)";

        ctx.beginPath();
        if (isHead) {
          ctx.arc(segment.x, segment.y, 9.5, 0, Math.PI * 2);
          ctx.fill();
          // Draw cute eyes
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(segment.x - 3, segment.y - 3, 2.5, 0, Math.PI * 2);
          ctx.arc(segment.x + 3, segment.y - 3, 2.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Rounded scales
          ctx.arc(segment.x, segment.y, 7.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      // Update and Draw particles
      state.particles.forEach(p => {
        p.update();
        p.draw(ctx);
      });
      state.particles = state.particles.filter(p => p.alpha > 0);

      // Tick Countdown
      if (!gameOver && !state.isResolving) {
        const elapsed = (1000 / 60); // frame times
        state.timeLeft -= elapsed / 1000;
        const calcTimeLeft = Math.max(0, Math.ceil(state.timeLeft));
        if (calcTimeLeft !== state.lastTimeLeftSet) {
          state.lastTimeLeftSet = calcTimeLeft;
          setTimeLeft(calcTimeLeft);
          if (calcTimeLeft === 0) {
            triggerActionRegister("TIMEOUT_FALLBACK_TRIGGER");
          }
        }
      }

      animId = requestAnimationFrame(gameLoop);
    };

    animId = requestAnimationFrame(gameLoop);
    return () => {
      isActive = false;
      cancelAnimationFrame(animId);
    };
  }, [activeQuestionPart, gameOver]);

  // Evaluate Snake biting candy
  const evaluateEatingCandy = (index: number) => {
    const state = gameStateRef.current;
    if (state.isResolving || gameOver) return;

    state.isResolving = true;
    const targetCandy = state.customCandies[index];
    const isCorrect = targetCandy.ansStr === String(activeQuestionPart?.correct_answer);

    if (isCorrect) {
      setFeedbackOverlay({ text: "🐍 TUYỆT ĐỈNH SỐ HỌC!", color: "text-emerald-400 border-emerald-500 bg-emerald-950/90 shadow-[0_0_20px_rgba(16,185,129,0.3)]" });
      setCombatLog(`🎉 Chúc mừng! Chú rắn đã tiêu hóa thành công viên kẹo ngon [${targetCandy.ansStr}] chuẩn xác.`);
      
      soundRef.current?.playBite();
      state.floatingTexts.push(new FloatingScore(targetCandy.x, targetCandy.y - 12, `+${activeQuestionPart?.reward_points} ĐIỂM`, "#10b981"));

      // Particles bite burst
      for (let i = 0; i < 20; i++) {
        state.particles.push(new SnakeParticle(targetCandy.x, targetCandy.y, "#34d399"));
        state.particles.push(new SnakeParticle(targetCandy.x, targetCandy.y, "#ffffff"));
      }

    } else {
      setFeedbackOverlay({ text: "💥 SẬP BẪY SAI SỐ!", color: "text-red-400 border-red-500 bg-red-950/90 shadow-[0_0_20px_rgba(239,68,68,0.3)]" });
      setCombatLog(`⚠️ Chú rắn đã ăn nhầm nấm độc [${targetCandy.ansStr}] chưa đúng! Hệ thống giáp giảm bớt.`);

      soundRef.current?.playHurt();
      state.floatingTexts.push(new FloatingScore(targetCandy.x, targetCandy.y - 12, "-1 GIÁP", "#f43f5e"));

      // Hurt glow burst
      for (let i = 0; i < 20; i++) {
        state.particles.push(new SnakeParticle(targetCandy.x, targetCandy.y, "#ef4444"));
        state.particles.push(new SnakeParticle(targetCandy.x, targetCandy.y, "#f97316"));
      }
    }

    // Call register
    registerAnswerSelection(targetCandy.ansStr);
  };

  // Direct trigger choice buttons below (sets snake autopilot pathing!)
  const handleChoiceButtonChoose = (ansVal: string) => {
    const state = gameStateRef.current;
    if (state.isResolving || gameOver) return;

    // Set Autopilot Target
    const candyIdx = state.customCandies.findIndex(c => c.ansStr === ansVal);
    if (candyIdx !== -1) {
      state.pathfindTargetIdx = candyIdx;
      setCombatLog(`🚀 Rắn xanh đã kích hoạt chế độ tự lái! Đang rượt kẹo mật [${ansVal}]...`);
    } else {
      triggerActionRegister("FALLBACK_SELECTION");
    }
  };

  const triggerActionRegister = (ansVal: string) => {
    registerAnswerSelection(ansVal);
  };

  return (
    <div className={`relative w-full flex flex-col pointer-events-auto bg-slate-950 border-4 border-slate-900 rounded-3xl shadow-2xl select-none ${isFullscreen ? 'overflow-visible' : 'overflow-hidden'}`}>
      
      {/* HUD Header */}
      <div className="absolute top-4 left-4 right-4 z-20 flex justify-between items-center bg-black/80 backdrop-blur-md border border-white/10 px-4 py-2.5 rounded-2xl">
        <div className="flex flex-col text-left">
          <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest leading-none">Chế độ game</span>
          <span className="text-xs font-bold text-white mt-1">SÀN ĐẤU ARCADE MATRIX</span>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 px-3 py-1 bg-white/5 border border-white/10 rounded-xl">
            <Clock className="w-3.5 h-3.5 text-yellow-400 animate-spin" />
            <span className="text-xs font-mono font-extrabold text-yellow-500">{timeLeft} Giây</span>
          </div>

          <button
            onClick={() => setIsMuted(prev => !prev)}
            className="w-8 h-8 rounded-lg flex items-center justify-center bg-black/90 border border-white/10 text-slate-300 hover:text-white cursor-pointer"
            title={isMuted ? "Bật âm" : "Tắt âm"}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-teal-400" />}
          </button>
        </div>
      </div>

      {/* HTML5 Canvas */}
      <canvas 
        ref={canvasRef}
        width={800}
        height={480}
        className="w-auto max-w-full h-auto max-h-[40vh] md:max-h-[45vh] lg:max-h-[50vh] xl:max-h-[52vh] bg-slate-950 aspect-[5/3] block mx-auto pointer-events-auto"
      />

      {feedbackOverlay && (
        <div className="absolute inset-x-0 top-36 z-30 flex flex-col items-center justify-center pointer-events-none animate-bounce">
          <div className={`px-6 py-2.5 rounded-2xl border text-sm font-black uppercase tracking-wider ${feedbackOverlay.color}`}>
            {feedbackOverlay.text}
          </div>
        </div>
      )}

      {/* Manual direction hint icons overlay */}
      <div className="absolute right-5 bottom-24 bg-black/60 border border-white/10 backdrop-blur-md flex flex-col gap-1.5 p-2 rounded-xl scale-90 md:scale-100 shadow-lg pointer-events-auto">
        <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider text-center block pb-0.5">Steer Rắn</span>
        <div className="flex justify-center">
          <button 
            onClick={() => {
              const state = gameStateRef.current;
              if (state.direction.y === 0) { state.direction = { x: 0, y: -20 }; state.pathfindTargetIdx = null; }
            }}
            className="w-7 h-7 bg-slate-800 hover:bg-emerald-600 rounded flex items-center justify-center text-white cursor-pointer hover:scale-105 active:scale-95"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        </div>
        <div className="flex gap-1.5 justify-center">
          <button 
            onClick={() => {
              const state = gameStateRef.current;
              if (state.direction.x === 0) { state.direction = { x: -20, y: 0 }; state.pathfindTargetIdx = null; }
            }}
            className="w-7 h-7 bg-slate-800 hover:bg-emerald-600 rounded flex items-center justify-center text-white cursor-pointer hover:scale-105 active:scale-95"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button 
            onClick={() => {
              const state = gameStateRef.current;
              if (state.direction.y === 0) { state.direction = { x: 0, y: 20 }; state.pathfindTargetIdx = null; }
            }}
            className="w-7 h-7 bg-slate-800 hover:bg-emerald-600 rounded flex items-center justify-center text-white cursor-pointer hover:scale-105 active:scale-95"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
          <button 
            onClick={() => {
              const state = gameStateRef.current;
              if (state.direction.x === 0) { state.direction = { x: 20, y: 0 }; state.pathfindTargetIdx = null; }
            }}
            className="w-7 h-7 bg-slate-800 hover:bg-emerald-600 rounded flex items-center justify-center text-white cursor-pointer hover:scale-105 active:scale-95"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Control console panel */}
      <div className="p-4 bg-slate-900 border-t border-slate-950 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="flex flex-col text-left max-w-sm">
          <span className="text-[10px] font-black text-emerald-400 bg-emerald-950/80 border border-emerald-800/50 px-2 py-0.5 rounded uppercase tracking-wider w-fit mb-1.5">
            MỤC TIÊU MA TRẬN NEON
          </span>
          <h4 className="text-white text-sm font-black leading-snug flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            {activeQuestionPart?.question ? parseAndRenderMath(activeQuestionPart.question) : "Đang lấy đề toán ăn kẹo..."}
          </h4>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 w-full md:w-auto">
          {activeQuestionPart?.choices.map((choice, i) => {
            const letter = ['A', 'B', 'C', 'D'][i];
            const isExplaning = gameExplanation !== null;
            return (
              <button
                key={i}
                disabled={isExplaning || gameStateRef.current.isResolving}
                onClick={() => handleChoiceButtonChoose(String(choice))}
                className="px-4 py-2.5 bg-slate-850 hover:bg-emerald-650 disabled:bg-slate-900 border border-slate-800 hover:border-emerald-500 rounded-xl text-emerald-300 hover:text-white font-extrabold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer hover:scale-102"
              >
                <span className="px-1.5 py-0.5 bg-black/40 text-emerald-400 rounded-md font-mono text-[9px]">{letter}</span>
                <span>{parseAndRenderMath(String(choice))}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Control Quick Guide Tip Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-[10px] text-slate-500 font-bold uppercase tracking-wider border-t border-slate-950/70 p-3 bg-slate-950 px-5">
        <div className="flex items-center gap-1.5 ">
          <Zap className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
          <span>Điều khiển rắn bằng phím mũi tên. Chọn nhanh đáp án bằng phím số <kbd className="bg-slate-800 text-slate-200 px-1 py-0.5 rounded font-mono border border-slate-700">1</kbd> <kbd className="bg-slate-800 text-slate-200 px-1 py-0.5 rounded font-mono border border-slate-700">2</kbd> <kbd className="bg-slate-800 text-slate-200 px-1 py-0.5 rounded font-mono border border-slate-700">3</kbd> <kbd className="bg-slate-800 text-slate-200 px-1 py-0.5 rounded font-mono border border-slate-700">4</kbd> hoặc click chọn đáp án</span>
        </div>
        <span className="text-emerald-500 font-mono text-[9px]">Matrix Snake Engine v2.0</span>
      </div>
    </div>
  );
};
