import React, { useEffect, useRef, useState } from 'react';
import { Target, Shield, Heart, Clock, Zap, Volume2, VolumeX, ArrowRight } from 'lucide-react';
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

interface MathRacingCanvasProps {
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
  teamDistances: { rongDo: number; sieuToan: number; tiaChop: number; buaRiu: number; phuongHoang: number };
  totalQuestions: number;
  answeredCount: number;
  racingNames?: Record<'rongDo' | 'sieuToan' | 'tiaChop' | 'buaRiu' | 'phuongHoang', string>;
  racingTurn?: 'rongDo' | 'sieuToan' | 'tiaChop' | 'buaRiu' | 'phuongHoang';
  racingActiveTeams?: Record<'rongDo' | 'sieuToan' | 'tiaChop' | 'buaRiu' | 'phuongHoang', boolean>;
  racingScores?: Record<'rongDo' | 'sieuToan' | 'tiaChop' | 'buaRiu' | 'phuongHoang', { score: number; correct: number; wrong: number }>;
  isFullscreen?: boolean;
}

class SpeedLine {
  x: number = 0;
  y: number = 0;
  length: number = 0;
  speed: number = 0;
  width: number = 1;

  constructor(width: number, height: number) {
    this.x = Math.random() * width;
    this.y = Math.random() * height;
    this.length = 10 + Math.random() * 30;
    this.speed = 12 + Math.random() * 15;
    this.width = 1 + Math.random() * 2;
  }

  update(height: number, speedMultiplier: number) {
    this.y += this.speed * speedMultiplier;
    if (this.y > height) {
      this.y = -this.length;
      this.x = Math.random() * 800; // default boundary
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.strokeStyle = "rgba(147, 51, 234, 0.45)"; // Deep violet speed trace
    ctx.lineWidth = this.width;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x, this.y + this.length);
    ctx.stroke();
  }
}

class RacingParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number = 1.0;
  fadeSpeed: number = 0.035;

  constructor(x: number, y: number, color: string, isExplosion = false) {
    this.x = x;
    this.y = y;
    if (isExplosion) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 5;
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed;
      this.radius = 2 + Math.random() * 4;
      this.fadeSpeed = 0.015 + Math.random() * 0.02;
    } else {
      // Thrust particles flowing upwards/backwards
      this.vx = (Math.random() - 0.5) * 1.5;
      this.vy = 4 + Math.random() * 5; // flow down
      this.radius = 1.5 + Math.random() * 2.5;
      this.fadeSpeed = 0.02 + Math.random() * 0.025;
    }
    this.color = color;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.alpha -= this.fadeSpeed;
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

class TextFeedback {
  x: number;
  y: number;
  text: string;
  color: string;
  alpha: number = 1.0;
  age: number = 0;
  duration: number = 50;

  constructor(x: number, y: number, text: string, color: string) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
  }

  update() {
    this.y -= 0.6;
    this.age++;
    this.alpha = Math.max(0, 1 - this.age / this.duration);
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.fillStyle = this.color;
    ctx.font = "bold 16px Inter, sans-serif";
    ctx.shadowBlur = 6;
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.textAlign = 'center';
    ctx.fillText(this.text, this.x, this.y);
    ctx.restore();
  }
}

// Sound synthesizer
class RacingSound {
  private ctx: AudioContext | null = null;
  public enabled: boolean = true;

  private init() {
    if (!this.ctx) {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        this.ctx = new AudioCtx();
      } catch (err) {
        console.warn("Audio Context init cancelled");
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public playEngineStart() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(80, now);
    osc.frequency.linearRampToValueAtTime(320, now + 0.5);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.55);
  }

  public playZoomPass() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(1000, now + 0.3);
    osc.frequency.exponentialRampToValueAtTime(400, now + 0.6);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.61);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.61);
  }

  public playCrash() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.linearRampToValueAtTime(45, now + 0.4);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  public playLaneShift() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(350, now);
    osc.frequency.linearRampToValueAtTime(550, now + 0.15);

    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }
}

const drawCar = (ctx: CanvasRenderingContext2D, cx: number, cy: number, primaryColor: string, secondaryColor: string, isGlowing: boolean) => {
  ctx.save();
  // Under-glowing light
  const shadowColor = isGlowing ? "rgba(16, 185, 129, 0.65)" : "rgba(139, 92, 246, 0.4)";
  ctx.shadowBlur = 15;
  ctx.shadowColor = shadowColor;
  ctx.fillStyle = shadowColor;
  ctx.beginPath();
  ctx.arc(cx, cy + 18, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  // Tires
  ctx.fillStyle = "#1e293b";
  ctx.beginPath();
  ctx.roundRect(cx - 21, cy + 5, 7, 15, 3); // Front Wheel Left
  ctx.roundRect(cx + 14, cy + 5, 7, 15, 3); // Front Wheel Right
  ctx.roundRect(cx - 23, cy + 24, 8, 18, 3); // Back Wheel Left
  ctx.roundRect(cx + 15, cy + 24, 8, 18, 3); // Back Wheel Right
  ctx.fill();

  // Spoilers wing
  ctx.fillStyle = primaryColor;
  ctx.fillRect(cx - 26, cy + 36, 52, 5);
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(cx - 26, cy + 34, 4, 8);
  ctx.fillRect(cx + 22, cy + 34, 4, 8);

  // Aerodynamic body
  ctx.fillStyle = primaryColor;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 12);
  ctx.lineTo(cx - 12, cy + 10);
  ctx.lineTo(cx - 13, cy + 32);
  ctx.lineTo(cx + 13, cy + 32);
  ctx.lineTo(cx + 12, cy + 10);
  ctx.closePath();
  ctx.fill();

  // Nose
  ctx.fillStyle = secondaryColor;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 12);
  ctx.lineTo(cx - 6, cy - 2);
  ctx.lineTo(cx + 6, cy - 2);
  ctx.closePath();
  ctx.fill();

  // Cockpit view
  ctx.fillStyle = "#38bdf8";
  ctx.beginPath();
  ctx.ellipse(cx, cy + 12, 4, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Double stripes
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(cx - 2.5, cy, 1, 20);
  ctx.fillRect(cx + 1.5, cy, 1, 20);

  ctx.restore();
};

const drawCarTag = (ctx: CanvasRenderingContext2D, name: string, cx: number, cy: number, color: string, isTurn: boolean = false) => {
  ctx.save();
  ctx.fillStyle = isTurn ? "rgba(15, 23, 42, 0.9)" : "rgba(15, 23, 42, 0.85)";
  ctx.strokeStyle = isTurn ? "#10b981" : color;
  ctx.lineWidth = isTurn ? 2.5 : 1.25;
  ctx.beginPath();
  ctx.roundRect(cx - 50, cy - 35, 100, 16, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isTurn ? "#facc15" : "#ffffff";
  ctx.font = isTurn ? "bold 9px Inter, sans-serif" : "bold 8.5px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(name, cx, cy - 24);
  ctx.restore();
};

export const MathRacingCanvas: React.FC<MathRacingCanvasProps> = ({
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
  teamDistances,
  totalQuestions,
  answeredCount,
  racingNames,
  racingTurn = 'rongDo',
  racingActiveTeams,
  racingScores,
  isFullscreen
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const propsRef = useRef({ teamDistances, answeredCount, totalQuestions, racingNames, racingTurn, racingActiveTeams, racingScores });
  useEffect(() => {
    propsRef.current = { teamDistances, answeredCount, totalQuestions, racingNames, racingTurn, racingActiveTeams, racingScores };
  }, [teamDistances, answeredCount, totalQuestions, racingNames, racingTurn, racingActiveTeams, racingScores]);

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
  const [combatLog, setCombatLog] = useState<string>("🏎️ Khởi động chiến xa đua thức! Chọn câu trả lời để rượt đuổi!");
  const [customSpeed, setCustomSpeed] = useState<number>(100);

  const [isMuted, setIsMuted] = useState<boolean>(() => {
    return localStorage.getItem('mathracing_muted') === 'true';
  });

  const soundRef = useRef<RacingSound | null>(null);
  if (!soundRef.current) {
    soundRef.current = new RacingSound();
  }

  useEffect(() => {
    if (soundRef.current) {
      soundRef.current.enabled = !isMuted;
    }
    localStorage.setItem('mathracing_muted', String(isMuted));
  }, [isMuted]);

  // Game internal coordinates state ref
  const gameStateRef = useRef<{
    carX: number; // calculated vehicle target coordinates
    targetCarX: number;
    carY: number;
    speedLines: SpeedLine[];
    particles: RacingParticle[];
    floatingTexts: TextFeedback[];
    lanePortals: Array<{ label: string; answerStr: string; x: number; y: number; width: number; pulse: number }>;
    isResolving: boolean;
    timeLeft: number;
    lastTimeLeftSet: number;
    gameInitialized: boolean;
  }>({
    carX: 400,
    targetCarX: 400,
    carY: 370,
    speedLines: [],
    particles: [],
    floatingTexts: [],
    lanePortals: [],
    isResolving: false,
    timeLeft: customQuestionTime,
    lastTimeLeftSet: customQuestionTime,
    gameInitialized: false,
  });

  // Init layout components
  useEffect(() => {
    const state = gameStateRef.current;
    if (!state.gameInitialized) {
      const lines: SpeedLine[] = [];
      for (let i = 0; i < 22; i++) {
        lines.push(new SpeedLine(800, 480));
      }
      state.speedLines = lines;
      state.gameInitialized = true;
      soundRef.current?.playEngineStart();
    }
  }, []);

  // Update dynamic question values
  useEffect(() => {
    const state = gameStateRef.current;
    state.isResolving = false;
    state.timeLeft = customQuestionTime;
    setTimeLeft(customQuestionTime);
    setFeedbackOverlay(null);
    setGameExplanation(null);

    // Reposition lane portals horizontally
    if (activeQuestionPart) {
      const portals = activeQuestionPart.choices.map((choice, idx) => {
        const laneWidth = 800 / 4;
        const xCenter = laneWidth * idx + laneWidth / 2;
        return {
          label: ['A', 'B', 'C', 'D'][idx],
          answerStr: String(choice),
          x: xCenter,
          y: 65, // top slot portals
          width: 140,
          pulse: 0
        };
      });
      state.lanePortals = portals;
    }
  }, [activeQuestionPart, customQuestionTime, setGameExplanation]);

  // Main canvas pipeline animation ticks
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let isActive = true;
    let animId: number;
    const state = gameStateRef.current;

    const gameLoop = () => {
      if (!isActive) return;
      // Clear viewport black/dark purple star space
      ctx.fillStyle = "#0c0a1c";
      ctx.fillRect(0, 0, 800, 480);

      // Render aesthetic neon racing track highway boundaries
      ctx.save();
      ctx.strokeStyle = "rgba(14, 165, 233, 0.4)";
      ctx.lineWidth = 1.5;
      
      // Draw grid lines
      ctx.beginPath();
      for (let x = 0; x <= 800; x += 200) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 480);
      }
      ctx.stroke();

      // Border bounds glowing cyber line matching
      ctx.strokeStyle = "#0ea5e9";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(10, 480);
      ctx.moveTo(790, 0);
      ctx.lineTo(790, 480);
      ctx.stroke();
      ctx.restore();

      // Update and draw scrolling sky speed traces
      const currentSpeedCoeff = state.isResolving ? 2.5 : 1.0;
      state.speedLines.forEach(line => {
        line.update(480, currentSpeedCoeff);
        line.draw(ctx);
      });

      // Update and Draw floating text labels
      state.floatingTexts.forEach(txt => {
        txt.update();
        txt.draw(ctx);
      });
      state.floatingTexts = state.floatingTexts.filter(t => t.alpha > 0);

      // Draw highway lane lines dividers dashes
      ctx.save();
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([20, 30]);
      ctx.beginPath();
      // Scrolling lane shift
      const offsetDash = (Date.now() / 15) % 50;
      ctx.lineDashOffset = -offsetDash;
      ctx.moveTo(200, 0);
      ctx.lineTo(200, 480);
      ctx.moveTo(400, 0);
      ctx.lineTo(400, 480);
      ctx.moveTo(600, 0);
      ctx.lineTo(600, 480);
      ctx.stroke();
      ctx.restore();

      // Draw custom Lane Portals ahead with multiple choice texts
      state.lanePortals.forEach((p, idx) => {
        p.pulse += 0.05;
        const offsetGlow = Math.sin(p.pulse) * 4;
        const isCorrectChoice = String(p.answerStr) === String(activeQuestionPart?.correct_answer);

        // Portal background bounding bubble
        ctx.save();
        const baseColor = isCorrectChoice ? "rgba(16, 185, 129, 0.05)" : "rgba(14, 165, 233, 0.04)";
        const strokeColor = state.isResolving
          ? (isCorrectChoice ? "#10b981" : "rgba(239, 68, 68, 0.3)")
          : "#6366f1";

        ctx.fillStyle = baseColor;
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 2.5;
        ctx.shadowBlur = 10 + offsetGlow;
        ctx.shadowColor = strokeColor;

        // Draws curved bubble pods
        ctx.beginPath();
        ctx.roundRect(p.x - p.width / 2, p.y - 22, p.width, 45, 12);
        ctx.fill();
        ctx.stroke();

        // Portal letters bubble indicators (A, B, C, D)
        ctx.fillStyle = strokeColor;
        ctx.font = "black 14px Inter, system-ui";
        ctx.beginPath();
        ctx.arc(p.x - p.width / 2 + 20, p.y, 11, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 11px JetBrains Mono";
        ctx.textAlign = 'center';
        ctx.fillText(p.label, p.x - p.width / 2 + 20, p.y + 4);

        // Core Choice Text Value inside pod
        drawMathText(ctx, p.answerStr, p.x + 10, p.y + 4, "bold 13px Inter, sans-serif", "#ffffff");

        ctx.restore();
      });

      // Get latest metrics
      const currentRd = propsRef.current.teamDistances?.rongDo ?? 0;
      const currentSt = propsRef.current.teamDistances?.sieuToan ?? 0;
      const currentTc = propsRef.current.teamDistances?.tiaChop ?? 0;
      const currentBr = propsRef.current.teamDistances?.buaRiu ?? 0;
      const currentPh = propsRef.current.teamDistances?.phuongHoang ?? 0;

      const y_rd = 410 - (currentRd / 100) * 290;
      const y_st = 410 - (currentSt / 100) * 290;
      const y_tc = 410 - (currentTc / 100) * 290;
      const y_br = 410 - (currentBr / 100) * 290;
      const y_ph = 410 - (currentPh / 100) * 290;

      const activeTurn = propsRef.current.racingTurn || 'rongDo';
      let activeX = 140;
      let activeY = y_rd;
      if (activeTurn === 'sieuToan') {
        activeX = 270;
        activeY = y_st;
      } else if (activeTurn === 'tiaChop') {
        activeX = 400;
        activeY = y_tc;
      } else if (activeTurn === 'buaRiu') {
        activeX = 530;
        activeY = y_br;
      } else if (activeTurn === 'phuongHoang') {
        activeX = 660;
        activeY = y_ph;
      }

      if (!state.isResolving) {
        state.carX = activeX;
        state.targetCarX = activeX;
        state.carY = activeY;
      }

      // Update vehicle lane interpolation
      const lerpSpeed = 0.16;
      state.carX += (state.targetCarX - state.carX) * lerpSpeed;

      // Draw racing vehicle thruster dust sparks particles
      if (!gameOver) {
        const exhaustLeftX = state.carX - 14;
        const exhaustRightX = state.carX + 14;
        const exhaustY = state.carY + 45;

        // Emit particles
        const particleColor = state.isResolving ? "#10b981" : "#06b6d4";
        state.particles.push(new RacingParticle(exhaustLeftX, exhaustY, particleColor));
        state.particles.push(new RacingParticle(exhaustRightX, exhaustY, particleColor));
      }

      state.particles.forEach(p => {
        p.update();
        p.draw(ctx);
      });
      state.particles = state.particles.filter(p => p.alpha > 0);

      // RENDER THE FORMULA RACING SUPER-CAR ON CANVAS
      const cx = state.carX;
      const cy = state.carY;

      // Get names
      const rdName = propsRef.current.racingNames?.rongDo ?? "Rồng Đỏ";
      const stName = propsRef.current.racingNames?.sieuToan ?? "Siêu Toán";
      const tcName = propsRef.current.racingNames?.tiaChop ?? "Tia Chớp";
      const brName = propsRef.current.racingNames?.buaRiu ?? "Búa Rìu";
      const phName = propsRef.current.racingNames?.phuongHoang ?? "Phượng Hoàng";

      // Draw Red Car (Rồng Đỏ)
      if (propsRef.current.racingActiveTeams?.rongDo !== false) {
        const isTurn = activeTurn === 'rongDo';
        const carXVal = isTurn ? cx : 140;
        const carYVal = isTurn ? cy : y_rd;
        drawCar(ctx, carXVal, carYVal, isTurn && state.isResolving ? "#10b981" : "#ef4444", "#fb7185", isTurn && state.isResolving);
        drawCarTag(ctx, isTurn ? `* ${rdName} *` : rdName, carXVal, carYVal, "#ef4444", isTurn);
      }

      // Draw Blue Car (Siêu Toán)
      if (propsRef.current.racingActiveTeams?.sieuToan !== false) {
        const isTurn = activeTurn === 'sieuToan';
        const carXVal = isTurn ? cx : 270;
        const carYVal = isTurn ? cy : y_st;
        drawCar(ctx, carXVal, carYVal, isTurn && state.isResolving ? "#10b981" : "#3b82f6", "#60a5fa", isTurn && state.isResolving);
        drawCarTag(ctx, isTurn ? `* ${stName} *` : stName, carXVal, carYVal, "#3b82f6", isTurn);
      }

      // Draw Yellow Car (Tia Chớp)
      if (propsRef.current.racingActiveTeams?.tiaChop !== false) {
        const isTurn = activeTurn === 'tiaChop';
        const carXVal = isTurn ? cx : 400;
        const carYVal = isTurn ? cy : y_tc;
        drawCar(ctx, carXVal, carYVal, isTurn && state.isResolving ? "#10b981" : "#f59e0b", "#fcd34d", isTurn && state.isResolving);
        drawCarTag(ctx, isTurn ? `* ${tcName} *` : tcName, carXVal, carYVal, "#f59e0b", isTurn);
      }

      // Draw Purple Car (Búa Rìu)
      if (propsRef.current.racingActiveTeams?.buaRiu !== false) {
        const isTurn = activeTurn === 'buaRiu';
        const carXVal = isTurn ? cx : 530;
        const carYVal = isTurn ? cy : y_br;
        drawCar(ctx, carXVal, carYVal, isTurn && state.isResolving ? "#10b981" : "#a855f7", "#c084fc", isTurn && state.isResolving);
        drawCarTag(ctx, isTurn ? `* ${brName} *` : brName, carXVal, carYVal, "#a855f7", isTurn);
      }

      // Draw Pink Car (Phượng Hoàng)
      if (propsRef.current.racingActiveTeams?.phuongHoang !== false) {
        const isTurn = activeTurn === 'phuongHoang';
        const carXVal = isTurn ? cx : 660;
        const carYVal = isTurn ? cy : y_ph;
        drawCar(ctx, carXVal, carYVal, isTurn && state.isResolving ? "#10b981" : "#ec4899", "#f472b6", isTurn && state.isResolving);
        drawCarTag(ctx, isTurn ? `* ${phName} *` : phName, carXVal, carYVal, "#ec4899", isTurn);
      }

      // DRAW ROUTE TIMELINE TRACK HUD
      ctx.save();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(775, 120);
      ctx.lineTo(775, 410);
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.font = "12px Inter";
      ctx.textAlign = "center";
      ctx.fillText("🏁", 775, 108);

      const drawMiniDot = (pct: number, color: string, label: string) => {
        const yVal = 410 - (Math.min(100, Math.max(0, pct)) / 100) * 290;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(775, yVal, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 8px monospace";
        ctx.textAlign = "left";
        ctx.fillText(label, 784, yVal + 3);
      };

      if (propsRef.current.racingActiveTeams?.rongDo !== false) {
        drawMiniDot(currentRd, "#ef4444", rdName.substring(0, 3).toUpperCase());
      }
      if (propsRef.current.racingActiveTeams?.sieuToan !== false) {
        drawMiniDot(currentSt, "#3b82f6", stName.substring(0, 3).toUpperCase());
      }
      if (propsRef.current.racingActiveTeams?.tiaChop !== false) {
        drawMiniDot(currentTc, "#f59e0b", tcName.substring(0, 3).toUpperCase());
      }
      if (propsRef.current.racingActiveTeams?.buaRiu !== false) {
        drawMiniDot(currentBr, "#a855f7", brName.substring(0, 3).toUpperCase());
      }
      if (propsRef.current.racingActiveTeams?.phuongHoang !== false) {
        drawMiniDot(currentPh, "#ec4899", phName.substring(0, 3).toUpperCase());
      }
      ctx.restore();

      // If resolving correct action, animate car zooming off to the top of screen!
      if (state.isResolving && state.carY > -30) {
        state.carY -= 7.5;
      } else if (!state.isResolving && state.carY < 370) {
        // Return back down
        state.carY += 4.5;
      }

      // Check timer tickers
      if (!gameOver && !state.isResolving) {
        // Simple internal timer handle for precise countdown seconds sync
        const elapsed = (1000 / 60); // approx timeframe
        state.timeLeft -= elapsed / 1000;
        const calcTimeLeft = Math.max(0, Math.ceil(state.timeLeft));
        if (calcTimeLeft !== state.lastTimeLeftSet) {
          state.lastTimeLeftSet = calcTimeLeft;
          setTimeLeft(calcTimeLeft);
          if (calcTimeLeft === 0) {
            evaluateChoice("TIMEOUT_TRIGGER_MOCK_VAL");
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

  // Listen to keyboard strokes (A, B, C, D) for choices selection
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }

      if (gameOver || !activeQuestionPart) return;

      const key = e.key.toUpperCase();
      const isResolving = gameStateRef.current.isResolving;

      if (!isResolving && ['A', 'B', 'C', 'D'].includes(key)) {
        const choiceIndex = ['A', 'B', 'C', 'D'].indexOf(key);
        const choice = activeQuestionPart.choices[choiceIndex];
        if (choice !== undefined) {
          evaluateChoice(String(choice));
        }
      } else if (e.key === 'Enter') {
        if (gameExplanation) {
          gameStateRef.current.isResolving = false;
          onNext();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeQuestionPart, gameOver, gameExplanation]);

  // Choice evaluations engine
  const evaluateChoice = (chosenStr: string) => {
    const state = gameStateRef.current;
    if (state.isResolving || gameOver) return;

    state.isResolving = true;
    const isCorrect = chosenStr === String(activeQuestionPart?.correct_answer);

    // Pick targeted lane portals index
    const portalIndex = state.lanePortals.findIndex(p => p.answerStr === chosenStr);
    if (portalIndex !== -1) {
      const activePortal = state.lanePortals[portalIndex];
      state.targetCarX = activePortal.x;
      soundRef.current?.playLaneShift();
    } else {
      // center lane shift for Timeout
      state.targetCarX = 400;
    }

    if (isCorrect) {
      setFeedbackOverlay({ text: "🏎️ THẦN TỐC CHUẨN XÁC!", color: "text-emerald-400 border-emerald-500 bg-emerald-950/90 shadow-[0_0_20px_rgba(16,185,129,0.35)]" });
      setCombatLog("🎉 Tuyệt đối an toàn! Chiến xa của bạn tăng tốc hết cỡ vượt qua chướng ngại vật!");
      
      // Floating points popups
      state.floatingTexts.push(new TextFeedback(state.carX, state.carY - 10, `+${activeQuestionPart?.reward_points} ĐIỂM`, "#10b981"));
      setCustomSpeed(prev => Math.min(prev + 45, 340));
      
      // Trigger zoom sound
      soundRef.current?.playZoomPass();
    } else {
      setFeedbackOverlay({ text: "💥 VA CHẠM THẤT BẠI!", color: "text-red-400 border-red-500 bg-red-950/90 shadow-[0_0_20px_rgba(239,68,68,0.35)]" });
      setCombatLog("⚠️ Rầm! Chiến xa đâm vào rào chắn rác điện tử do tính nhầm lộ trình!");
      
      // Floating lives penalty popups
      state.floatingTexts.push(new TextFeedback(state.carX, state.carY - 10, "-1 GIÁP", "#ef4444"));
      
      // Particles explosion crash
      for (let i = 0; i < 24; i++) {
        state.particles.push(new RacingParticle(state.carX, state.carY, "#f97316", true));
        state.particles.push(new RacingParticle(state.carX, state.carY, "#ef4444", true));
      }
      
      setCustomSpeed(prev => Math.max(prev - 60, 60));
      soundRef.current?.playCrash();
    }

    // Call upstream register answers
    registerAnswerSelection(chosenStr);
  };

  const handleLaneSelectButton = (ansStr: string) => {
    evaluateChoice(ansStr);
  };

  return (
    <div ref={containerRef} className={`relative w-full flex flex-col pointer-events-auto bg-slate-950 border-4 border-slate-900 rounded-3xl shadow-2xl select-none ${isFullscreen ? 'overflow-visible' : 'overflow-hidden'}`}>
      
      {/* Active Multiplayer Player Turn Indicator Banner */}
      <div className={`p-3 text-center font-black uppercase text-xs tracking-widest flex items-center justify-center gap-2 select-none duration-150 ${
        racingTurn === 'rongDo' ? "bg-red-950 text-red-400 border-b border-b-red-500/30" :
        racingTurn === 'sieuToan' ? "bg-blue-950 text-blue-400 border-b border-b-blue-500/30" :
        racingTurn === 'tiaChop' ? "bg-amber-950 text-yellow-500 border-b border-b-amber-500/30" :
        racingTurn === 'buaRiu' ? "bg-purple-950 text-purple-400 border-b border-b-purple-500/30" :
        "bg-pink-950 text-pink-400 border-b border-b-pink-500/30"
      }`}>
        <span className="animate-pulse">🏎️ ĐẾN LƯỢT ĐUA CỦA ĐỘI:</span>
        <span className="text-sm font-black underline decoration-2 tracking-normal px-2 py-0.5 rounded bg-white/5">
          {racingNames?.[racingTurn] || (
            racingTurn === 'rongDo' ? "Rồng Đỏ" :
            racingTurn === 'sieuToan' ? "Siêu Toán" :
            racingTurn === 'tiaChop' ? "Tia Chớp" :
            racingTurn === 'buaRiu' ? "Búa Rìu" : "Phượng Hoàng"
          )}
        </span>
        <span className="text-[8px] bg-white/20 px-1.5 py-0.5 rounded font-mono font-bold text-white tracking-widest">NGƯỜI CHƠI</span>
      </div>

      {/* Dynamic Cyber Race Progress Bar Bar */}
      <div className="bg-slate-900/90 border-b border-slate-950 p-4 select-none flex flex-col gap-2">
        <div className="flex justify-between items-center text-[10px] md:text-xs font-black tracking-wider text-sky-450 uppercase">
          <span>🚀 TIẾN ĐỘ CUỘC ĐUA ĐƯỜNG PHỐ</span>
          <span className="font-mono bg-sky-950/80 border border-sky-850 px-2 py-0.5 rounded text-[11px] text-white">
            ĐÃ SỬ DỤNG: {answeredCount} / {totalQuestions} CÂU HỎI
          </span>
        </div>

        {/* ASCII / Modern Style Track progress bar */}
        <div className="flex gap-2 items-center">
          <div className="flex-1 bg-slate-950 border border-slate-800 rounded-lg p-2 font-mono text-sm tracking-widest text-[#10b981] overflow-hidden flex items-center">
            {(() => {
              const blocksCount = 20;
              const ratio = totalQuestions > 0 ? answeredCount / totalQuestions : 0;
              const activeCount = Math.min(blocksCount, Math.round(ratio * blocksCount));
              let visualStr = "";
              for (let i = 0; i < blocksCount; i++) {
                if (i < activeCount) visualStr += "█";
                else visualStr += "░";
              }
              return (
                <div className="flex justify-between w-full items-center">
                  <span className="text-emerald-400 font-bold tracking-tight">{visualStr}</span>
                  <span className="text-slate-400 text-xs pl-2 font-bold font-sans">
                    {Math.round(ratio * 100)}% HOÀN THÀNH
                  </span>
                </div>
              );
            })()}
          </div>
          
          <div className="flex gap-1.5 shrink-0">
            <span className="text-[10px] bg-sky-950/70 border border-sky-800/40 rounded px-2.5 py-1.5 text-sky-350 font-bold uppercase leading-none">
              Còn lại: {Math.max(0, totalQuestions - answeredCount)} câu
            </span>
          </div>
        </div>
      </div>

      {/* Game HUD Panel Bar */}
      <div className="absolute top-22 left-4 right-4 z-20 flex justify-between items-center bg-black/80 backdrop-blur-md border border-white/10 px-4 py-2.5 rounded-2xl">
        <div className="flex items-center gap-3">
          <div className="flex flex-col">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">Vận Tốc Xe</span>
            <span className="text-sm font-mono font-black text-emerald-400 leading-none mt-1">{customSpeed} KM/H</span>
          </div>
          <div className="w-16 h-1.5 bg-slate-800 rounded-full overflow-hidden border border-white/5">
            <div 
              className="h-full bg-gradient-to-r from-teal-400 to-emerald-500 transition-all duration-300"
              style={{ width: `${(customSpeed / 340) * 100}%` }}
            />
          </div>
        </div>

        {/* Quest HUD */}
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

      {/* Main HTML5 Canvas container */}
      <canvas 
        ref={canvasRef}
        width={800}
        height={480}
        className="w-auto max-w-full h-auto max-h-[40vh] md:max-h-[45vh] lg:max-h-[50vh] xl:max-h-[52vh] bg-slate-950 aspect-[5/3] block mx-auto pointer-events-auto"
      />

      {/* Feedback floating banner */}
      {feedbackOverlay && (
        <div className="absolute inset-x-0 top-36 z-30 flex flex-col items-center justify-center pointer-events-none animate-bounce">
          <div className={`px-6 py-2.5 rounded-2xl border text-sm font-black uppercase tracking-wider ${feedbackOverlay.color}`}>
            {feedbackOverlay.text}
          </div>
        </div>
      )}

      {/* Control console controls widgets */}
      <div className="p-4 bg-slate-900 border-t border-slate-950 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="flex flex-col text-left max-w-md">
          <span className="text-[10px] font-black text-sky-400 bg-sky-950/80 border border-sky-800/50 px-2 py-0.5 rounded uppercase tracking-wider w-fit mb-1.5">
            CHỈ THỊ TOÁN HỌC: F1 RACING TEAM
          </span>
          <h4 className="text-white text-sm font-black leading-snug flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            {activeQuestionPart?.question ? parseAndRenderMath(activeQuestionPart.question) : "Đang lấy đề toán đua xe..."}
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
                onClick={() => handleLaneSelectButton(String(choice))}
                className="px-4 py-2 bg-slate-850 hover:bg-sky-650 disabled:bg-slate-900 border border-slate-800 hover:border-sky-500 rounded-xl text-teal-300 hover:text-white font-extrabold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer hover:scale-102"
              >
                <span className="px-1.5 py-0.5 bg-black/40 text-sky-400 rounded-md font-mono text-[9px]">{letter}</span>
                <span>{parseAndRenderMath(String(choice))}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Control Quick Guide Tip Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-[10px] text-slate-500 font-bold uppercase tracking-wider border-t border-slate-950/70 p-3 bg-slate-950 px-5">
        <div className="flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 text-sky-400 animate-pulse" />
          <span>Lái xe chuyển làn bằng phím <kbd className="bg-slate-800 text-slate-200 px-1 py-0.5 rounded font-mono border border-slate-700">A</kbd> <kbd className="bg-slate-800 text-slate-200 px-1 py-0.5 rounded font-mono border border-slate-700">B</kbd> <kbd className="bg-slate-800 text-slate-200 px-1 py-0.5 rounded font-mono border border-slate-700">C</kbd> <kbd className="bg-slate-800 text-slate-200 px-1 py-0.5 rounded font-mono border border-slate-700">D</kbd> hoặc click chọn đáp án</span>
        </div>
        <span className="text-sky-500 font-mono text-[9px]">Cyber Racing Engine v2.0</span>
      </div>

      {/* Explanation text section */}
      {gameExplanation && (
        <div className="p-5 bg-slate-950 border-t border-slate-900 w-full text-center flex flex-col items-center gap-3">
          <div>
            <h5 className="text-xs font-black text-indigo-400 uppercase tracking-widest mb-1.5 animate-pulse">💡 LỜI GIẢI CHI TIẾT:</h5>
            <div className="text-slate-350 text-xs md:text-sm leading-relaxed flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5">
              {parseAndRenderMath(gameExplanation)}
            </div>
          </div>
          
          <button
            onClick={() => {
              gameStateRef.current.isResolving = false;
              onNext();
            }}
            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs uppercase rounded-xl tracking-widest cursor-pointer duration-150 shadow-lg shadow-indigo-500/10 active:scale-95"
          >
            Đến lượt tiếp theo ➔
          </button>
        </div>
      )}
    </div>
  );
};
