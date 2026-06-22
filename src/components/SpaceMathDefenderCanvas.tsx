import React, { useEffect, useRef, useState } from 'react';
import { Target, Shield, Heart, HelpCircle, Clock, Zap, Volume2, VolumeX } from 'lucide-react';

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

interface SpaceMathDefenderCanvasProps {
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
  customMeteorSpeed?: number;
  setCustomMeteorSpeed?: (speed: number) => void;
  customQuestionTime?: number;
  setCustomQuestionTime?: (time: number) => void;
  fontSize?: number | 'small' | 'medium' | 'large';
}

// Helper to parse dynamic LaTeX fractions or standard / format fractions
export function parseFraction(text: string): { numerator: string; denominator: string; isFraction: boolean; prefix?: string; suffix?: string } {
  if (!text) return { isFraction: false, numerator: "", denominator: "" };
  
  // Try to match \dfrac{a}{b} or \\dfrac{a}{b} anywhere
  const dfracRegex = /(.*?)\\\\?dfrac\{([^}]+)\}\{([^}]+)\}(.*)/;
  const dfracMatch = text.match(dfracRegex);
  if (dfracMatch) {
    return {
      isFraction: true,
      prefix: dfracMatch[1],
      numerator: dfracMatch[2],
      denominator: dfracMatch[3],
      suffix: dfracMatch[4]
    };
  }

  // Next try a/b fraction if it's purely a fraction like 3/5
  const slashRegex = /^(\d+)\/(\d+)$/;
  const slashMatch = text.match(slashRegex);
  if (slashMatch) {
    return {
      isFraction: true,
      prefix: "",
      numerator: slashMatch[1],
      denominator: slashMatch[2],
      suffix: ""
    };
  }

  // Also match prefix plus fraction, like choice "A. 3/5" or "Calculate 4/9"
  const midSlashRegex = /^(.*?)(?:^|\s)(\d+)\/(\d+)(?:\s|$)(.*)$/;
  const midMatch = text.match(midSlashRegex);
  if (midMatch) {
    return {
      isFraction: true,
      prefix: midMatch[1],
      numerator: midMatch[2],
      denominator: midMatch[3],
      suffix: midMatch[4]
    };
  }

  return { isFraction: false, numerator: "", denominator: "" };
}

// Format mathematical LaTeX symbols to human readable symbols (e.g. element of, subsets)
export function formatMathSymbols(text: string | null | undefined): string {
  if (!text) return "";
  let res = text;
  
  // Standard set theory Symbols
  res = res.replace(/\\notin\b/g, ' ∉ ');
  res = res.replace(/\\in\b/g, ' ∈ ');
  res = res.replace(/\\subseteq\b/g, ' ⊆ ');
  res = res.replace(/\\subset\b/g, ' ⊂ ');
  res = res.replace(/\\supseteq\b/g, ' ⊇ ');
  res = res.replace(/\\supset\b/g, ' ⊃ ');
  res = res.replace(/\\emptyset\b/g, ' ∅ ');
  res = res.replace(/\\cap\b/g, ' ∩ ');
  res = res.replace(/\\cup\b/g, ' ∪ ');
  res = res.replace(/\\setminus\b/g, ' \\ ');
  res = res.replace(/\\triangle\b/g, ' △ ');
  res = res.replace(/\\angle\b/g, ' ∠ ');
  res = res.replace(/\\parallel\b/g, ' ∥ ');
  res = res.replace(/\\perp\b/g, ' ⊥ ');
  
  // Algebra & Relational operators
  res = res.replace(/\\neq\b/g, ' ≠ ');
  res = res.replace(/\\ne\b/g, ' ≠ ');
  res = res.replace(/\\leq\b/g, ' ≤ ');
  res = res.replace(/\\le\b/g, ' ≤ ');
  res = res.replace(/\\geq\b/g, ' ≥ ');
  res = res.replace(/\\ge\b/g, ' ≥ ');
  res = res.replace(/\\times\b/g, ' × ');
  res = res.replace(/\\div\b/g, ' ÷ ');
  res = res.replace(/\\pm\b/g, ' ± ');
  
  // Greek letters & constants
  res = res.replace(/\\pi\b/g, 'π');
  res = res.replace(/\\alpha\b/g, 'α');
  res = res.replace(/\\beta\b/g, 'β');
  res = res.replace(/\\gamma\b/g, 'γ');
  res = res.replace(/\\infty\b/g, '∞');
  res = res.replace(/\\degree\b/g, '°');
  res = res.replace(/\^\\circ/g, '°');

  // Square roots: \sqrt{x} -> √x
  res = res.replace(/\\sqrt\{([^}]+)\}/g, '√$1');
  
  // Set brackets \{ and \}
  res = res.replace(/\\\{/g, '{');
  res = res.replace(/\\\}/g, '}');
  
  // Strip standard inline dollar symbols ($) completely
  res = res.replace(/\$/g, '');

  return res;
}

export let globalFontScale = 1.0;

export function setGlobalFontScale(scale: number) {
  globalFontScale = scale;
}

// Draw mathematical text with fraction on HTML5 Canvas
export function drawMathText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  fontStyle: string = "bold 13px Inter, sans-serif",
  fontColor: string = "#ffffff"
) {
  let scaledFontStyle = fontStyle;
  if (globalFontScale !== 1.0) {
    scaledFontStyle = fontStyle.replace(/(\d+)px/g, (_, size) => {
      return `${Math.round(parseInt(size, 10) * globalFontScale)}px`;
    });
  }

  const formattedText = formatMathSymbols(text);
  const parsed = parseFraction(formattedText);
  if (!parsed.isFraction) {
    ctx.fillStyle = fontColor;
    ctx.font = scaledFontStyle;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(formattedText, cx, cy);
    return;
  }

  ctx.save();
  ctx.font = scaledFontStyle;
  ctx.fillStyle = fontColor;
  ctx.strokeStyle = fontColor;
  ctx.lineWidth = 1.3;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";

  const prefix = parsed.prefix || "";
  const suffix = parsed.suffix || "";
  const num = parsed.numerator;
  const den = parsed.denominator;

  // Measure sizes
  const prefixWidth = prefix ? ctx.measureText(prefix).width : 0;
  const numWidth = ctx.measureText(num).width;
  const denWidth = ctx.measureText(den).width;
  
  // horizontal dimensions
  const maxContentWidth = Math.max(numWidth, denWidth);
  const fracWidth = maxContentWidth + 8; // generous padding for fraction line
  const suffixWidth = suffix ? ctx.measureText(suffix).width : 0;
  const totalWidth = prefixWidth + fracWidth + suffixWidth;

  let startX = cx - totalWidth / 2;

  // 1. Prefix text
  if (prefix) {
    ctx.fillText(prefix, startX, cy);
    startX += prefixWidth;
  }

  // 2. Vertical Fraction
  const fracCenterX = startX + fracWidth / 2;

  // Render Numerator above center
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  // Lift slightly up
  ctx.fillText(num, fracCenterX, cy - 3.5);
  ctx.restore();

  // Draw division line
  ctx.beginPath();
  ctx.moveTo(startX + 1, cy - 0.5);
  ctx.lineTo(startX + fracWidth - 1, cy - 0.5);
  ctx.stroke();

  // Render Denominator below center
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  // Drop slightly down
  ctx.fillText(den, fracCenterX, cy + 3.5);
  ctx.restore();

  startX += fracWidth;

  // 3. Suffix text
  if (suffix) {
    ctx.fillText(suffix, startX, cy);
  }

  ctx.restore();
}

// Convert equations containing fractions to React HTML node elements
export function parseAndRenderMath(text: string | null | undefined): React.ReactNode {
  if (!text) return "";

  // Standardize any simple x/y fractions inside question strings to \\dfrac{x}{y} to simplify rendering
  // Ensure we don't accidentally split dates like 20/06 or grade levels like "lớp 3/4" unless in question math context
  let standardized = text;
  
  // Convert standard x/y fractions into dfrac
  standardized = standardized.replace(/(\d+)\/(\d+)/g, '\\dfrac{$1}{$2}');

  // Split and parse pieces
  const parts = [];
  let lastIndex = 0;
  const regex = /\\\\?dfrac\{([^}]+)\}\{([^}]+)\}/g;
  let match;

  while ((match = regex.exec(standardized)) !== null) {
    const precedingText = standardized.substring(lastIndex, match.index);
    if (precedingText) {
      parts.push(formatMathSymbols(precedingText));
    }
    const num = formatMathSymbols(match[1]);
    const den = formatMathSymbols(match[2]);
    parts.push(
      <span key={match.index} className="inline-flex flex-col items-center justify-center align-middle mx-1 px-1.5 leading-none select-none">
        <span className="border-b border-indigo-400/45 pb-[1.5px] text-center text-sm md:text-md font-extrabold text-sky-300 leading-none">{num}</span>
        <span className="pt-[1.5px] text-center text-sm md:text-md font-extrabold text-sky-200 leading-none">{den}</span>
      </span>
    );
    lastIndex = regex.lastIndex;
  }

  const remaining = standardized.substring(lastIndex);
  if (remaining) {
    parts.push(formatMathSymbols(remaining));
  }

  return parts.length > 0 ? <>{parts}</> : formatMathSymbols(text);
}

// -----------------------------------------------------------------
// GAME RENDERING HELPER CLASSES
// -----------------------------------------------------------------
class Bullet {
  x: number;
  y: number;
  speed: number;
  active: boolean = true;

  constructor(x: number, y: number, speed: number) {
    this.x = x;
    this.y = y;
    this.speed = speed;
  }

  update() {
    this.y -= this.speed;
    if (this.y < 0) this.active = false;
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.roundRect(this.x - 3, this.y - 15, 6, 15, 3);
    ctx.fill();
    
    // Core white light
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(this.x - 1, this.y - 12, 2, 10, 1);
    ctx.fill();
  }
}

class PlayerShip {
  x: number;
  y: number;
  width: number = 70;
  height: number = 75;
  speed: number = 20; // swift movement speed
  targetX: number | null = null;
  playArea: { left: number; right: number; top: number; bottom: number };

  constructor(playArea: { left: number; right: number; top: number; bottom: number }) {
    this.playArea = playArea;
    this.x = (playArea.left + playArea.right) / 2;
    this.y = playArea.bottom - 50;
  }

  setTargetX(x: number) {
    const halfWidth = this.width / 2;
    this.targetX = Math.max(this.playArea.left + halfWidth, Math.min(this.playArea.right - halfWidth, x));
  }

  move() {
    if (this.targetX === null) return true;
    const distance = this.targetX - this.x;
    if (Math.abs(distance) <= this.speed) {
      this.x = this.targetX;
      this.targetX = null;
      return true; // reached
    }
    this.x += distance > 0 ? this.speed : -this.speed;
    return false; // moving
  }

  draw(ctx: CanvasRenderingContext2D) {
    const x = this.x;
    const y = this.y;
    const scale = 0.65;

    // Dual Rocket Thrusters cyan engine exhausts
    ctx.save();
    const pulseHeight = 40 + Math.random() * 20;
    
    // Draw left and right engine flames
    [x - 12, x + 12].forEach((thrusterX) => {
      // Outer bright blue glow
      const grad = ctx.createLinearGradient(thrusterX, y + 10, thrusterX, y + pulseHeight);
      grad.addColorStop(0, "rgba(56, 189, 248, 0.8)");
      grad.addColorStop(0.5, "rgba(14, 165, 233, 0.4)");
      grad.addColorStop(1, "rgba(2, 6, 23, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(thrusterX - 6, y + 10);
      ctx.lineTo(thrusterX, y + pulseHeight);
      ctx.lineTo(thrusterX + 6, y + 10);
      ctx.closePath();
      ctx.fill();

      // Inner white hot core
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(thrusterX - 3, y + 10);
      ctx.lineTo(thrusterX, y + pulseHeight * 0.5);
      ctx.lineTo(thrusterX + 3, y + 10);
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();

    // DELTA WINGS (Rear wing plates)
    ctx.save();
    ctx.fillStyle = "#0c4a6e"; // dark blue metal
    ctx.strokeStyle = "#38bdf8"; // bright neon blue
    ctx.lineWidth = 1.5;
    
    // Left Wing
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 52 * scale, y + 25 * scale);
    ctx.lineTo(x - 12 * scale, y + 20 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Right Wing
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 52 * scale, y + 25 * scale);
    ctx.lineTo(x + 12 * scale, y + 20 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wing stabilizer fins
    ctx.fillStyle = "#ef4444"; // red accents
    ctx.beginPath();
    ctx.moveTo(x - 52 * scale, y + 25 * scale);
    ctx.lineTo(x - 60 * scale, y + 15 * scale);
    ctx.lineTo(x - 45 * scale, y + 20 * scale);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x + 52 * scale, y + 25 * scale);
    ctx.lineTo(x + 60 * scale, y + 15 * scale);
    ctx.lineTo(x + 45 * scale, y + 20 * scale);
    ctx.closePath();
    ctx.fill();

    // PRIMARY FUSELAGE / HULL BODY
    const bodyGrad = ctx.createLinearGradient(x - 15, y - 50, x + 15, y + 30);
    bodyGrad.addColorStop(0, "#0284c7"); // brilliant sky blue
    bodyGrad.addColorStop(0.5, "#0369a1");
    bodyGrad.addColorStop(1, "#1e3a8a"); // deep royal blue
    
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y - 64 * scale); // Sharp nose
    ctx.lineTo(x - 16 * scale, y + 15 * scale);
    ctx.lineTo(x - 8 * scale, y + 30 * scale);
    ctx.lineTo(x + 8 * scale, y + 30 * scale);
    ctx.lineTo(x + 16 * scale, y + 15 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cyber panel grids on hull
    ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(x - 8 * scale, y - 10 * scale);
    ctx.lineTo(x + 8 * scale, y - 10 * scale);
    ctx.moveTo(x, y - 30 * scale);
    ctx.lineTo(x, y + 15 * scale);
    ctx.stroke();

    // NOSE CONE TIP
    ctx.fillStyle = "#ef4444"; // bright red tip
    ctx.beginPath();
    ctx.moveTo(x, y - 65 * scale);
    ctx.lineTo(x - 5 * scale, y - 48 * scale);
    ctx.lineTo(x + 5 * scale, y - 48 * scale);
    ctx.closePath();
    ctx.fill();

    // GLOSSY COCKPIT DOME GLASS
    ctx.save();
    const glassGrad = ctx.createRadialGradient(x - 2, y - 18 * scale, 1, x, y - 16 * scale, 10);
    glassGrad.addColorStop(0, "#ffffff");
    glassGrad.addColorStop(0.4, "#22d3ee"); // cyan neon
    glassGrad.addColorStop(1, "#0891b2"); // darker teal glass
    ctx.fillStyle = glassGrad;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(x, y - 14 * scale, 7 * scale, 14 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }
}

class MeteorEnemy {
  x: number;
  y: number;
  startY: number;
  label: string;
  answer: string;
  baseSpeed: number;
  speed: number;
  active: boolean = true;
  angle: number;
  rotationSpeed: number;
  radius: number = 34;
  points: { dx: number; dy: number }[] = [];
  craters: { cx: number; cy: number; r: number }[] = [];
  cracks: { x1: number; y1: number; x2: number; y2: number }[] = [];
  color: string;
  palette: { base: string; shad: string; light: string; crater: string };
  sparks: { offsetY: number; rx: number; r: number; alpha: number; speed: number }[] = [];

  constructor(x: number, y: number, label: string, answer: string, speed: number) {
    this.x = x;
    this.y = y;
    this.startY = y;
    this.label = label;
    this.answer = answer;
    this.baseSpeed = speed;
    this.speed = speed;
    this.angle = Math.random() * 360;
    this.rotationSpeed = (Math.random() * 0.8 + 0.6) * (Math.random() < 0.5 ? -1 : 1); // ensure visible rotation speed
    this.color = label === 'A' ? '#38bdf8' : label === 'B' ? '#fbbf24' : label === 'C' ? '#f87171' : '#34d399';

    // Build random bumpy asteroid polygon with highly varied sides and radii
    const sides = 8 + Math.floor(Math.random() * 6); // 8 to 13 sides for diverse shapes
    for (let i = 0; i < sides; i++) {
      const a = (i * Math.PI * 2) / sides;
      // larger bumpy variation to satisfy "đủ hình dạng"
      const r = this.radius + (Math.random() * 19 - 8);
      this.points.push({ dx: r * Math.cos(a), dy: r * Math.sin(a) });
    }

    // Build asteroid craters
    const numCraters = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < numCraters; i++) {
      this.craters.push({
        cx: (Math.random() * 18 - 9),
        cy: (Math.random() * 18 - 9),
        r: 3 + Math.random() * 4
      });
    }

    // Build rotating magma cracks
    const numCracks = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < numCracks; i++) {
      this.cracks.push({
        x1: (Math.random() * 20 - 10),
        y1: (Math.random() * 20 - 10),
        x2: (Math.random() * 20 - 10),
        y2: (Math.random() * 20 - 10)
      });
    }

    // Palette with space rock colors (heavy charcoal grey, deep red basalt, and lava)
    const palettes = [
      { base: "#403a3d", shad: "#1c1719", light: "#625d61", crater: "#130f11" }, // dark basalt
      { base: "#58483f", shad: "#2d211a", light: "#806d62", crater: "#1b110b" }, // dusty brown
      { base: "#373a40", shad: "#1a1c20", light: "#525760", crater: "#0a0c0e" }, // meteor metal
    ];
    this.palette = palettes[Math.floor(Math.random() * palettes.length)];

    // Pre-populate climbing fire embers
    for (let i = 0; i < 12; i++) {
      this.sparks.push({
        offsetY: Math.random() * -65 - 10,
        rx: (Math.random() - 0.5) * 35,
        r: 1 + Math.random() * 3,
        alpha: 0.3 + Math.random() * 0.7,
        speed: 1 + Math.random() * 2
      });
    }
  }

  update(multiplier: number) {
    this.speed = this.baseSpeed * multiplier;
    this.y += this.speed;
    this.angle += this.rotationSpeed;

    // Update trailing flame particles (rising upwards relative to falling meteor)
    this.sparks.forEach(sp => {
      sp.offsetY -= sp.speed; // drift upwards
      sp.rx += (Math.random() - 0.5) * 1.5;
      sp.alpha -= 0.02;
      if (sp.alpha <= 0 || sp.offsetY < -110) {
        sp.offsetY = Math.random() * -15 - 5;
        sp.rx = (Math.random() - 0.5) * 25;
        sp.r = 1 + Math.random() * 3;
        sp.alpha = 0.8 + Math.random() * 0.2;
        sp.speed = 1.2 + Math.random() * 2.5;
      }
    });
  }

  draw(ctx: CanvasRenderingContext2D) {
    const cx = this.x;
    const cy = this.y;
    const rad = (this.angle * Math.PI) / 180;

    // 1. DRAW GLOWING METEOR FIRE TRAILS (pointing upwards)
    ctx.save();
    // Ambient red/orange background tail glow
    const tailGrad = ctx.createLinearGradient(cx, cy, cx, cy - 85);
    tailGrad.addColorStop(0, "rgba(249, 115, 22, 0.7)");
    tailGrad.addColorStop(0.3, "rgba(239, 68, 68, 0.45)");
    tailGrad.addColorStop(1, "rgba(120, 11, 11, 0)");
    
    ctx.fillStyle = tailGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 30, cy);
    ctx.quadraticCurveTo(cx - 15, cy - 40, cx, cy - 90);
    ctx.quadraticCurveTo(cx + 15, cy - 40, cx + 30, cy);
    ctx.closePath();
    ctx.fill();

    // Inner bright yellow flame tongue
    const innerTailGrad = ctx.createLinearGradient(cx, cy, cx, cy - 50);
    innerTailGrad.addColorStop(0, "rgba(253, 224, 71, 0.95)");
    innerTailGrad.addColorStop(0.5, "rgba(249, 115, 22, 0.6)");
    innerTailGrad.addColorStop(1, "rgba(239, 68, 68, 0)");
    ctx.fillStyle = innerTailGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 15, cy);
    ctx.quadraticCurveTo(cx - 5, cy - 25, cx, cy - 65);
    ctx.quadraticCurveTo(cx + 5, cy - 25, cx + 15, cy);
    ctx.closePath();
    ctx.fill();

    // Render individual ember spark circles
    this.sparks.forEach(sp => {
      ctx.fillStyle = sp.offsetY < -45 
        ? `rgba(239, 68, 68, ${sp.alpha * 0.75})` 
        : `rgba(253, 186, 116, ${sp.alpha})`;
      ctx.beginPath();
      ctx.arc(cx + sp.rx, cy + sp.offsetY, sp.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // 2. DETAILED ROCK CORE POLYGON WITH FIRE CRACKS
    ctx.save();
    // Shadow backing
    ctx.fillStyle = "rgba(9, 9, 11, 0.85)";
    ctx.beginPath();
    this.points.forEach((pt, idx) => {
      const rx = pt.dx * Math.cos(rad) - pt.dy * Math.sin(rad);
      const ry = pt.dx * Math.sin(rad) + pt.dy * Math.cos(rad);
      if (idx === 0) ctx.moveTo(cx + rx + 3, cy + ry + 4);
      else ctx.lineTo(cx + rx + 3, cy + ry + 4);
    });
    ctx.closePath();
    ctx.fill();

    // Asteroid Body
    ctx.fillStyle = this.palette.base;
    ctx.beginPath();
    this.points.forEach((pt, idx) => {
      const rx = pt.dx * Math.cos(rad) - pt.dy * Math.sin(rad);
      const ry = pt.dx * Math.sin(rad) + pt.dy * Math.cos(rad);
      if (idx === 0) ctx.moveTo(cx + rx, cy + ry);
      else ctx.lineTo(cx + rx, cy + ry);
    });
    ctx.closePath();
    ctx.fill();

    // Highlight light reflection accent
    ctx.strokeStyle = this.palette.light;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Glowing Lava Cracks (Fiery structural cracks!) that rotate seamlessly
    ctx.strokeStyle = "rgba(249, 115, 22, 0.9)"; // orange magma glowing cracks
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    this.cracks.forEach(crack => {
      const rx1 = crack.x1 * Math.cos(rad) - crack.y1 * Math.sin(rad);
      const ry1 = crack.x1 * Math.sin(rad) + crack.y1 * Math.cos(rad);
      const rx2 = crack.x2 * Math.cos(rad) - crack.y2 * Math.sin(rad);
      const ry2 = crack.x2 * Math.sin(rad) + crack.y2 * Math.cos(rad);
      ctx.moveTo(cx + rx1, cy + ry1);
      ctx.lineTo(cx + rx2, cy + ry2);
    });
    ctx.stroke();

    // Glowing yellow magma intersections inside cracks
    ctx.fillStyle = "#fde047";
    this.cracks.forEach((crack, idx) => {
      if (idx % 2 === 0) {
        const rx1 = crack.x1 * Math.cos(rad) - crack.y1 * Math.sin(rad);
        const ry1 = crack.x1 * Math.sin(rad) + crack.y1 * Math.cos(rad);
        ctx.beginPath();
        ctx.arc(cx + rx1, cy + ry1, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Draw Craters
    ctx.fillStyle = this.palette.crater;
    this.craters.forEach(crater => {
      const rx = crater.cx * Math.cos(rad) - crater.cy * Math.sin(rad);
      const ry = crater.cx * Math.sin(rad) + crater.cy * Math.cos(rad);
      ctx.beginPath();
      ctx.arc(cx + rx, cy + ry, crater.r, 0, Math.PI * 2);
      ctx.fill();

      // crater glow rim
      ctx.strokeStyle = "rgba(239, 68, 68, 0.35)";
      ctx.lineWidth = 0.8;
      ctx.stroke();
    });

    // Outer Answer Badge Ring - exact bumpy outline of the meteor body (viền theo hình dạng khối thiên thạch!)
    ctx.strokeStyle = this.color;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    this.points.forEach((pt, idx) => {
      const rx = pt.dx * Math.cos(rad) - pt.dy * Math.sin(rad);
      const ry = pt.dx * Math.sin(rad) + pt.dy * Math.cos(rad);
      if (idx === 0) ctx.moveTo(cx + rx, cy + ry);
      else ctx.lineTo(cx + rx, cy + ry);
    });
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // 3. SEAMLESS ANSWER BADGE CONTAINER
    ctx.save();
    const badgeW = 95;
    const badgeH = 26;
    ctx.fillStyle = "rgba(2, 6, 23, 0.9)"; // Dark obsidian slate
    ctx.strokeStyle = this.color;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(cx - badgeW / 2, cy - badgeH / 2, badgeW, badgeH, 6);
    ctx.fill();
    ctx.stroke();

    // Choice Value Text
    drawMathText(ctx, `${this.label}. ${this.answer}`, cx, cy, "bold 13px Inter, sans-serif", "#ffffff");
    ctx.restore();
  }
}

class ParticleExplosion {
  x: number;
  y: number;
  color: string;
  age: number = 0;
  duration: number = 32;
  active: boolean = true;
  particles: { vx: number; vy: number; r: number; c: string }[] = [];

  constructor(x: number, y: number, color: string) {
    this.x = x;
    this.y = y;
    this.color = color;

    // Create sparks particles
    for (let i = 0; i < 20; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.0 + Math.random() * 5.5;
      this.particles.push({
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: 1.5 + Math.random() * 3.5,
        c: i % 4 === 0 ? '#ffffff' : i % 2 === 0 ? '#f59e0b' : color
      });
    }
  }

  update() {
    this.age++;
    if (this.age >= this.duration) {
      this.active = false;
    }
    this.particles.forEach(p => {
      p.vx *= 0.95;
      p.vy *= 0.95;
    });
  }

  draw(ctx: CanvasRenderingContext2D) {
    const alpha = Math.max(0, 1 - this.age / this.duration);
    ctx.save();
    
    // Draw expanding shock rings
    ctx.strokeStyle = this.color;
    ctx.globalAlpha = alpha * 0.55;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 12 + this.age * 3.5, 0, Math.PI * 2);
    ctx.stroke();

    // Draw fly sparks
    ctx.globalAlpha = alpha;
    this.particles.forEach(p => {
      ctx.fillStyle = p.c;
      ctx.beginPath();
      const px = this.x + p.vx * this.age;
      const py = this.y + p.vy * this.age;
      ctx.arc(px, py, p.r, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
  }
}

class FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  age: number = 0;
  duration: number = 40;
  active: boolean = true;

  constructor(x: number, y: number, text: string, color: string) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
  }

  update() {
    this.y -= 0.8; // Float upwards
    this.age++;
    if (this.age >= this.duration) {
      this.active = false;
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    const alpha = Math.max(0, 1 - this.age / this.duration);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.color;
    ctx.font = "bold 15px Inter, system-ui, sans-serif";
    ctx.shadowColor = "rgba(0, 0, 0, 0.4)";
    ctx.shadowBlur = 4;
    ctx.textAlign = "center";
    ctx.fillText(this.text, this.x, this.y);
    ctx.restore();
  }
}

class SoundManager {
  private ctx: AudioContext | null = null;
  public enabled: boolean = false;

  private init() {
    if (!this.ctx) {
      try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        this.ctx = new AudioContextClass();
      } catch (err) {
        console.warn("AudioContext load aborted", err);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public playLaser() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(800, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.35);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.35);
  }

  public playExplosion() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    try {
      const bufferSize = ctx.sampleRate * 0.45;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(650, now);
      filter.frequency.exponentialRampToValueAtTime(60, now + 0.4);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      noise.start(now);
      noise.stop(now + 0.45);
    } catch (e) {
      // Fallback synthesizer
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(20, now + 0.4);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    }
  }

  public playCrash() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(160, now);
    osc1.frequency.linearRampToValueAtTime(35, now + 0.65);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(110, now);
    osc2.frequency.linearRampToValueAtTime(25, now + 0.65);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.65);
    osc2.stop(now + 0.65);
  }

  public playTick() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1400, now);

    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playLevelUp() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const freqs = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);

      gain.gain.setValueAtTime(0.1, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.2);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.2);
    });
  }
}

export const SpaceMathDefenderCanvas: React.FC<SpaceMathDefenderCanvasProps> = ({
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
  customMeteorSpeed,
  setCustomMeteorSpeed,
  customQuestionTime,
  setCustomQuestionTime,
  fontSize = 'medium'
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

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

  const [timeLeft, setTimeLeft] = useState<number>(30);
  const [totalTime, setTotalTime] = useState<number>(30);

  const [isMuted, setIsMuted] = useState<boolean>(() => {
    return localStorage.getItem('spacemath_muted') === 'true';
  });

  const soundManagerRef = useRef<SoundManager | null>(null);
  if (!soundManagerRef.current) {
    soundManagerRef.current = new SoundManager();
  }

  useEffect(() => {
    if (soundManagerRef.current) {
      soundManagerRef.current.enabled = !isMuted;
    }
    localStorage.setItem('spacemath_muted', String(isMuted));
  }, [isMuted]);

  // High score tracking from local storage to match iPad Highscore: 128,500
  const [highScore, setHighScore] = useState<number>(() => {
    const saved = localStorage.getItem('spacemath_high_score');
    return saved ? parseInt(saved, 10) : 128500;
  });

  useEffect(() => {
    if (scoreCount > highScore) {
      setHighScore(scoreCount);
      localStorage.setItem('spacemath_high_score', String(scoreCount));
    }
  }, [scoreCount, highScore]);

  // Visual text overlay outputs
  const [feedbackOverlay, setFeedbackOverlay] = useState<{ text: string; color: string } | null>(null);
  const [combatLog, setCombatLog] = useState<string>("Khởi động hệ thống pháo phòng thủ liên hành tinh! Hãy phản xạ nhanh!");
  const [selectedLabel, setSelectedLabel] = useState<string | null>(null);

  // Store references of objects to reuse in the Canvas Animation loop
  const stateRef = useRef<{
    player: PlayerShip | null;
    enemies: MeteorEnemy[];
    bullets: Bullet[];
    explosions: ParticleExplosion[];
    floatingTexts: FloatingText[];
    laserTarget: MeteorEnemy | null;
    laserProgress: number;
    allMeteorsAttacking: boolean;
    hasTriggeredCrashDamage: boolean;
    isResolving: boolean;
    flashScreenTime: number;
    scaleWidth: number;
    scaleHeight: number;
    stars: { x: number; y: number; speed: number; size: number }[];
    debris: { x: number; y: number; speed: number; radius: number; angle: number; rotationSpeed: number }[];
    selectedLabel: string | null;
    wrongAnswerToRegister: string | null;
    accumulatedMs: number;
    totalTime: number;
    lastTimeLeftSet: number;
  }>({
    player: null,
    enemies: [],
    bullets: [],
    explosions: [],
    floatingTexts: [],
    laserTarget: null,
    laserProgress: 0,
    allMeteorsAttacking: false,
    hasTriggeredCrashDamage: false,
    isResolving: false,
    flashScreenTime: 0,
    scaleWidth: 800,
    scaleHeight: 460,
    stars: [],
    debris: [],
    selectedLabel: null,
    wrongAnswerToRegister: null,
    accumulatedMs: 0,
    totalTime: 30,
    lastTimeLeftSet: 30
  });

  // Sync state values on question change
  useEffect(() => {
    if (gameOver || !activeQuestionPart) return;

    const qTime = customQuestionTime !== undefined ? customQuestionTime : (activeQuestionPart.time_limit_seconds || 30);
    setTimeLeft(qTime);
    setTotalTime(qTime);

    stateRef.current.accumulatedMs = 0;
    stateRef.current.totalTime = qTime;
    stateRef.current.lastTimeLeftSet = qTime;
  }, [activeQuestionPart, gameOver, customQuestionTime]);

  // Generate starfield once on mount
  useEffect(() => {
    const starsList = [];
    for (let i = 0; i < 70; i++) {
      starsList.push({
        x: Math.random() * 800,
        y: Math.random() * 460,
        speed: 0.15 + Math.random() * 1.5,
        size: 0.5 + Math.random() * 1.5
      });
    }
    stateRef.current.stars = starsList;

    const debrisList = [];
    for (let i = 0; i < 8; i++) {
      debrisList.push({
        x: Math.random() * 800,
        y: Math.random() * 460,
        speed: 0.08 + Math.random() * 0.25,
        radius: 3 + Math.random() * 6,
        angle: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 1.5
      });
    }
    stateRef.current.debris = debrisList;
  }, []);

  // Re-generate enemies when properties change
  useEffect(() => {
    if (!activeQuestionPart) return;

    const playArea = { left: 0, right: 800, top: 0, bottom: 460 };
    const player = new PlayerShip(playArea);
    stateRef.current.player = player;
    stateRef.current.enemies = [];
    stateRef.current.bullets = [];
    stateRef.current.explosions = [];
    stateRef.current.floatingTexts = [];
    stateRef.current.laserTarget = null;
    stateRef.current.laserProgress = 0;
    stateRef.current.allMeteorsAttacking = false;
    stateRef.current.hasTriggeredCrashDamage = false;
    stateRef.current.isResolving = false;
    stateRef.current.selectedLabel = null;
    stateRef.current.wrongAnswerToRegister = null;

    // Optional audio chirp when target loaded
    soundManagerRef.current?.playLevelUp();
    
    setSelectedLabel(null);
    setFeedbackOverlay(null);

    // Position meteors spaced across top area
    const choices = activeQuestionPart.choices;
    const count = choices.length;
    const gap = 800 / (count + 1);

    const labels = ["A", "B", "C", "D"];
    const enemiesList: MeteorEnemy[] = [];
    for (let i = 0; i < count; i++) {
      const x = gap * (i + 1);
      const y = 60 + Math.random() * 30; // initial heights
      const label = labels[i] || "A";
      const answer = String(choices[i]);
      const initialSpeed = 0.45 + Math.random() * 0.2;
      enemiesList.push(new MeteorEnemy(x, y, label, answer, initialSpeed));
    }

    stateRef.current.enemies = enemiesList;
    setCombatLog(`🚨 Phát hiện biên đội Thiên Thạch mới! Nhấn phím hoặc Click đáp án định danh chuẩn lý thuyết.`);
  }, [activeQuestionPart]);

  // Track keystrokes
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameOver || !activeQuestionPart || stateRef.current.isResolving) return;

      const key = e.key.toUpperCase();
      if (['A', 'B', 'C', 'D'].includes(key)) {
        triggerActionChoice(key);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeQuestionPart, gameOver]);

  // Lock target and drive spaceship beneath it
  const triggerActionChoice = (label: string) => {
    if (stateRef.current.isResolving || gameOver) return;

    const matchedEnemy = stateRef.current.enemies.find(item => item.label === label);
    if (!matchedEnemy || !matchedEnemy.active) return;

    setSelectedLabel(label);
    stateRef.current.selectedLabel = label; // Force sync with ref because renderFRame captured the state closures
    stateRef.current.isResolving = true;
    setCombatLog(`🚀 Khóa mục tiêu pháo plasma vào Thiên Thạch [${label}]! Di chuyển chiến hạm...`);

    // Play sweep laser target sound
    soundManagerRef.current?.playLaser();

    const player = stateRef.current.player;
    if (player) {
      player.setTargetX(matchedEnemy.x);
    }
  };

  // Evaluate laser results
  const evaluateLaserImpact = (target: MeteorEnemy) => {
    const isCorrect = String(target.answer) === String(activeQuestionPart.correct_answer);

    const boom = new ParticleExplosion(target.x, target.y, isCorrect ? '#34d399' : '#f87171');
    stateRef.current.explosions.push(boom);

    if (isCorrect) {
      target.active = false;
      setFeedbackOverlay({ text: "💥 CHUẨN XÁC!", color: "text-emerald-400 border-emerald-500 bg-emerald-950/90 shadow-[0_0_20px_#10b981]" });
      setCombatLog(`🎉 Tuyệt vời! Thiên thạch đúng [${target.label}] đã bị bắn nát, giải phóng năng lượng.`);

      // Add feedback floating score to canvas
      stateRef.current.floatingTexts.push(
        new FloatingText(target.x, target.y - 12, `+${activeQuestionPart.reward_points} ĐIỂM`, "#10b981")
      );

      // Play successful explosion sound
      soundManagerRef.current?.playExplosion();

      // 2. Clear all other meteors immediately on correct answer
      stateRef.current.enemies.forEach(item => {
        if (item !== target) {
          item.active = false;
        }
      });

      // Submit correct selection to parent App.tsx
      registerAnswerSelection(String(target.answer));

    } else {
      // 3. Wrong choice launches ALL remaining meteors rapidly at spaceship (Kamikaze attack)
      setFeedbackOverlay({ text: "❌ THẤT BẠI!", color: "text-red-400 border-red-500 bg-red-950/90 shadow-[0_0_20px_#ef4444]" });
      setCombatLog(`⚠️ BẢN TIN SAI! Toàn bộ thiên thạch còn lại rơi tự do cực nhanh đâm thẳng chiến hạm!`);

      // Add red floating text
      stateRef.current.floatingTexts.push(
        new FloatingText(target.x, target.y - 12, "-1 GIÁP", "#f43f5e")
      );

      // Play crash siren sound
      soundManagerRef.current?.playCrash();

      stateRef.current.wrongAnswerToRegister = String(target.answer);
      stateRef.current.allMeteorsAttacking = true;
      stateRef.current.hasTriggeredCrashDamage = false;
    }
  };

  // Trigger Kamikaze crash on timeout
  const triggerTimeoutAttack = () => {
    if (stateRef.current.isResolving || gameOver) return;

    stateRef.current.isResolving = true;
    setFeedbackOverlay({ text: "⏰ HẾT GIỜ!", color: "text-amber-400 border-amber-500 bg-amber-950/90 shadow-[0_0_20px_#f59e0b]" });
    setCombatLog(`🚨 Đồng hồ báo động! Vượt quá thời gian phản ứng, toán quân thiên thạch lao nhanh xuống!`);

    // Add orange floating timeout text
    stateRef.current.floatingTexts.push(
      new FloatingText(400, 200, "QUÁ GIỜ!", "#fbbf24")
    );

    soundManagerRef.current?.playCrash();

    stateRef.current.wrongAnswerToRegister = "TIMEOUT_TRIGGER";
    stateRef.current.allMeteorsAttacking = true;
    stateRef.current.hasTriggeredCrashDamage = false;
  };

  // Apply visual damage to spaceship
  const applyDamageFromCrash = () => {
    stateRef.current.flashScreenTime = 16;
    setCombatLog(`🔥 BÙM! Chiến hạm bị đâm trực diện bởi các thiên thạch kamikaze! Mất 1 Máu!`);

    const shipX = stateRef.current.player?.x || 400;
    // Series of dramatic orange-red shockwaves on coordinates
    stateRef.current.explosions.push(new ParticleExplosion(shipX, 415, "#f43f5e"));
    stateRef.current.explosions.push(new ParticleExplosion(shipX - 15, 410, "#f97316"));
    stateRef.current.explosions.push(new ParticleExplosion(shipX + 15, 410, "#ef4444"));

    soundManagerRef.current?.playCrash();

    // Submit wrong selection to parent App.tsx
    const answerToRegister = stateRef.current.wrongAnswerToRegister || "INCORRECT_CHOSEN_VALUE";
    registerAnswerSelection(answerToRegister);
  };

  // Animation draw sequence loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let isActive = true;
    let animId: number;
    let lastTime = Date.now();

    const renderFrame = () => {
      if (!isActive) return;
      const state = stateRef.current;
      const now = Date.now();
      const dt = now - lastTime;
      lastTime = now;

      // Accumulate elapsed active time when game was not paused/resolving
      if (!state.isResolving && !gameOver && !state.allMeteorsAttacking) {
        state.accumulatedMs += dt;
      }

      // Smooth percentage of elapsed question time
      const fraction = Math.min(1.0, state.accumulatedMs / (state.totalTime * 1000));

      // Sync and render high-precision timers smoothly below HUD
      const calcTimeLeft = Math.max(0, Math.ceil(state.totalTime - (state.accumulatedMs / 1000)));
      if (calcTimeLeft !== state.lastTimeLeftSet) {
        state.lastTimeLeftSet = calcTimeLeft;
        setTimeLeft(calcTimeLeft);

        if (calcTimeLeft > 0 && calcTimeLeft <= 5) {
          soundManagerRef.current?.playTick();
        }
        
        // Trigger timeout if time reached zero
        if (calcTimeLeft === 0) {
          triggerTimeoutAttack();
        }
      }

      // 4. IMPRESSIVE SCI-FI CELESTIAL BACKGROUND DRAWING
      // Deep cosmological space back gradient
      const gradient = ctx.createRadialGradient(400, 230, 40, 400, 230, 560);
      gradient.addColorStop(0, "#070b1e"); // very dark navy blue
      gradient.addColorStop(0.6, "#03040b"); // infinite near-black void
      gradient.addColorStop(1, "#010103");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 800, 460);

      // Multi-layer glowing celestial nebulas (mixing hot crimson and gaseous cyan teal)
      ctx.save();
      
      // Nebula cloud 1: Gaseous hot amethyst-magenta (centered-left)
      ctx.globalAlpha = 0.12 + Math.abs(Math.sin(Date.now() / 4200)) * 0.05;
      const neb1 = ctx.createRadialGradient(280, 220, 5, 280, 220, 320);
      neb1.addColorStop(0, "#d946ef"); // bright magenta
      neb1.addColorStop(0.4, "#6366f1"); // deep violet indigo
      neb1.addColorStop(1, "transparent");
      ctx.fillStyle = neb1;
      ctx.beginPath();
      ctx.arc(280, 220, 320, 0, Math.PI * 2);
      ctx.fill();

      // Nebula cloud 2: High-contrast cooling cyan plasma (centered-right, matching screenshot)
      ctx.globalAlpha = 0.09 + Math.abs(Math.cos(Date.now() / 3655)) * 0.04;
      const neb2 = ctx.createRadialGradient(510, 160, 10, 510, 160, 230);
      neb2.addColorStop(0, "#06b6d4"); // cyan light
      neb2.addColorStop(0.5, "#0891b2"); // darker oceanic teal
      neb2.addColorStop(1, "transparent");
      ctx.fillStyle = neb2;
      ctx.beginPath();
      ctx.arc(510, 160, 230, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // DRAW REALISTIC DETAILED PLANETS
      // Planet 1: Large dark-gray volcanic celestial sphere (Top-Left, matching reference image)
      ctx.save();
      const p1x = 160, p1y = 110, p1r = 45;
      // Draw standard base color
      const p1Grad = ctx.createRadialGradient(p1x - 12, p1y - 12, 1, p1x, p1y, p1r);
      p1Grad.addColorStop(0, "#272a3d"); // illuminated stone-violet
      p1Grad.addColorStop(0.5, "#161722"); // dark stone
      p1Grad.addColorStop(1, "#07080f"); // shadow
      ctx.fillStyle = p1Grad;
      ctx.beginPath();
      ctx.arc(p1x, p1y, p1r, 0, Math.PI * 2);
      ctx.fill();

      // Lunar crater decorations on Planet 1 (shadowed craters)
      ctx.fillStyle = "rgba(4, 5, 12, 0.5)";
      const cratersP1 = [
        { cx: -15, cy: -10, r: 4 },
        { cx: -20, cy: 12, r: 6 },
        { cx: 5, cy: -18, r: 5 },
        { cx: -5, cy: -3, r: 8 },
        { cx: 12, cy: 10, r: 4.5 },
      ];
      cratersP1.forEach(c => {
        ctx.beginPath();
        ctx.arc(p1x + c.cx, p1y + c.cy, c.r, 0, Math.PI * 2);
        ctx.fill();
        // crater light rim
        ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
        ctx.lineWidth = 0.5;
        ctx.stroke();
      });

      // Layered dark crescent shadows overlapping the volcanic sphere
      const p1Shadow = ctx.createRadialGradient(p1x - 18, p1y - 18, 5, p1x, p1y, p1r + 2);
      p1Shadow.addColorStop(0, "rgba(0,0,0,0)");
      p1Shadow.addColorStop(0.7, "rgba(0,0,0,0.5)");
      p1Shadow.addColorStop(1, "rgba(4, 5, 12, 0.98)");
      ctx.fillStyle = p1Shadow;
      ctx.beginPath();
      ctx.arc(p1x, p1y, p1r + 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Planet 2: Beautiful ringed Saturn-class gas giant (Top-Right, matching reference image)
      ctx.save();
      const p2x = 610, p2y = 120, p2r = 25;
      
      // Render saturn rings first (drawn underneath back-half of planet)
      ctx.save();
      ctx.translate(p2x, p2y);
      ctx.rotate(-18 * Math.PI / 180); // Slanted tilt angle
      
      // Outer planetary rings looping
      const ringGrad = ctx.createLinearGradient(-55, 0, 55, 0);
      ringGrad.addColorStop(0, "rgba(100, 116, 139, 0.05)");
      ringGrad.addColorStop(0.35, "rgba(186, 116, 61, 0.45)"); // warm sandstone dust
      ringGrad.addColorStop(0.5, "rgba(251, 191, 36, 0.5)"); // gold stripe
      ringGrad.addColorStop(0.65, "rgba(186, 116, 61, 0.45)");
      ringGrad.addColorStop(1, "rgba(100, 116, 139, 0.05)");
      
      ctx.strokeStyle = ringGrad;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 52, 9, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.lineWidth = 2.2;
      ctx.strokeStyle = "rgba(254, 240, 138, 0.35)"; // fine gap rings lines
      ctx.beginPath();
      ctx.ellipse(0, 0, 60, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Render the gas sphere
      const p2Grad = ctx.createRadialGradient(p2x - 8, p2y - 8, 1, p2x, p2y, p2r);
      p2Grad.addColorStop(0, "#fbc02d"); // bright gold stripes
      p2Grad.addColorStop(0.4, "#b45309"); // warmer bronze
      p2Grad.addColorStop(1, "#1e0f03"); // shadow
      ctx.fillStyle = p2Grad;
      ctx.beginPath();
      ctx.arc(p2x, p2y, p2r, 0, Math.PI * 2);
      ctx.fill();

      // Gas atmospheric stripe bands
      ctx.fillStyle = "rgba(120, 53, 4, 0.35)";
      ctx.fillRect(p2x - p2r + 2, p2y - 9, p2r * 2 - 4, 3);
      ctx.fillRect(p2x - p2r + 5, p2y + 4, p2r * 2 - 10, 4);

      // Overlap front shadow for 3D realism
      const p2Shadow = ctx.createRadialGradient(p2x - 10, p2y - 10, 4, p2x, p2y, p2r + 1);
      p2Shadow.addColorStop(0, "rgba(0,0,0,0)");
      p2Shadow.addColorStop(0.8, "rgba(0,0,0,0.45)");
      p2Shadow.addColorStop(1, "rgba(15, 10, 5, 0.95)");
      ctx.fillStyle = p2Shadow;
      ctx.beginPath();
      ctx.arc(p2x, p2y, p2r + 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Twinkling drift stars background
      ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
      state.stars.forEach(star => {
        star.y += star.speed;
        if (star.y > 460) {
          star.y = 0;
          star.x = Math.random() * 800;
        }
        
        const twinkle = 0.35 + Math.abs(Math.sin(Date.now() / 400 + star.x)) * 0.65;
        ctx.fillStyle = `rgba(255, 255, 255, ${twinkle})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();

        // Parallax celestial trail
        if (star.size > 1.3) {
          ctx.fillStyle = `rgba(147, 197, 253, ${twinkle * 0.25})`;
          ctx.beginPath();
          ctx.arc(star.x, star.y + 1, star.size * 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Render slowly drifting background space shards/debris rocks (matching screenshot)
      ctx.save();
      state.debris.forEach(rock => {
        rock.y += rock.speed;
        rock.angle += rock.rotationSpeed;
        if (rock.y > 470) {
          rock.y = -20;
          rock.x = Math.random() * 800;
        }

        ctx.save();
        ctx.translate(rock.x, rock.y);
        ctx.rotate(rock.angle * Math.PI / 180);
        ctx.fillStyle = "rgba(64, 60, 61, 0.45)"; // transluscent gray stone
        ctx.strokeStyle = "rgba(90, 85, 87, 0.3)";
        ctx.lineWidth = 1;
        
        // Draw polygonal rock shard
        ctx.beginPath();
        const pts = 6;
        for (let i = 0; i < pts; i++) {
          const a = (i * Math.PI * 2) / pts;
          const r = rock.radius * (0.85 + Math.sin(i * 1.7) * 0.15);
          const px = r * Math.cos(a);
          const py = r * Math.sin(a);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
      ctx.restore();

      // Subtle cyber grid lines on bottom for cockpit console theme
      ctx.strokeStyle = "rgba(99, 102, 241, 0.03)";
      ctx.lineWidth = 1;
      for (let i = 0; i <= 800; i += 50) {
        ctx.beginPath();
        ctx.moveTo(i, 400);
        ctx.lineTo(i + (i - 400) * 0.3, 460);
        ctx.stroke();
      }

      // Update and Draw Ship
      if (state.player) {
        const reached = state.player.move();
        state.player.draw(ctx);

        // Fire laser if targeted & spaceship has aligned beneath it
        if (reached && state.isResolving && !state.laserTarget && !state.allMeteorsAttacking && state.selectedLabel) {
          const target = state.enemies.find(itm => itm.label === state.selectedLabel);
          if (target && target.active) {
            state.laserTarget = target;
            state.laserProgress = 0;
            setCombatLog(`⚡ Khai phong pháo quang học, kích hoạt phản ứng plasma tiêu diệt [${state.selectedLabel}]!`);
          } else {
            state.isResolving = false;
          }
        }
      }

      // Update and Render Laser
      if (state.laserTarget && state.player) {
        state.laserProgress += 0.12; // Laser speed

        // Draw crosshair lock-on target indicator on the target meteor
        ctx.save();
        ctx.strokeStyle = "rgba(244, 63, 94, 0.8)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        const pulseRadius = 40 + Math.sin(Date.now() / 80) * 8;
        ctx.arc(state.laserTarget.x, state.laserTarget.y, pulseRadius, 0, Math.PI * 2);
        ctx.stroke();
        
        ctx.setLineDash([]);
        ctx.strokeStyle = "#f43f5e";
        ctx.beginPath();
        // Inner cursor dots
        ctx.arc(state.laserTarget.x, state.laserTarget.y, 4, 0, Math.PI * 2);
        ctx.fillStyle = "#f43f5e";
        ctx.fill();
        
        // Crosshair lines
        ctx.moveTo(state.laserTarget.x - pulseRadius - 8, state.laserTarget.y);
        ctx.lineTo(state.laserTarget.x - pulseRadius + 2, state.laserTarget.y);
        ctx.moveTo(state.laserTarget.x + pulseRadius - 2, state.laserTarget.y);
        ctx.lineTo(state.laserTarget.x + pulseRadius + 8, state.laserTarget.y);
        ctx.moveTo(state.laserTarget.x, state.laserTarget.y - pulseRadius - 8);
        ctx.lineTo(state.laserTarget.x, state.laserTarget.y - pulseRadius + 2);
        ctx.moveTo(state.laserTarget.x, state.laserTarget.y + pulseRadius - 2);
        ctx.lineTo(state.laserTarget.x, state.laserTarget.y + pulseRadius + 8);
        ctx.stroke();
        ctx.restore();

        if (state.laserProgress >= 1.0) {
          evaluateLaserImpact(state.laserTarget);
          state.laserTarget = null;
          state.laserProgress = 0;
        } else {
          const startX = state.player.x;
          const startY = state.player.y - 25;
          const endX = startX + (state.laserTarget.x - startX) * state.laserProgress;
          const endY = startY + (state.laserTarget.y - startY) * state.laserProgress;

          ctx.save();
          // Beautiful continuous light blue sci-fi laser
          // 1. Thick radial blast glow
          const beamGrad = ctx.createLinearGradient(startX, startY, endX, endY);
          beamGrad.addColorStop(0, "rgba(34, 211, 238, 0.1)");
          beamGrad.addColorStop(0.5, "rgba(6, 182, 212, 0.5)"); // heavy cyan halo
          beamGrad.addColorStop(1, "rgba(14, 165, 233, 0.15)");
          
          ctx.strokeStyle = beamGrad;
          ctx.lineWidth = 14;
          ctx.beginPath();
          ctx.moveTo(startX, startY);
          ctx.lineTo(endX, endY);
          ctx.stroke();

          // 2. High potency neon outer shell
          ctx.strokeStyle = "#22d3ee"; // fluorescent cyan
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(startX, startY);
          ctx.lineTo(endX, endY);
          ctx.stroke();

          // 3. Ultra white-hot lightning core channel
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(startX, startY);
          ctx.lineTo(endX, endY);
          ctx.stroke();

          // 4. Plasma burst spray at impact intersection point (endX, endY)
          ctx.fillStyle = "#ffffff";
          for (let i = 0; i < 4; i++) {
            const sx = endX + (Math.random() - 0.5) * 16;
            const sy = endY + (Math.random() - 0.5) * 16;
            ctx.beginPath();
            ctx.arc(sx, sy, 1.8 + Math.random() * 2, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.restore();
        }
      }

      // Update and Draw Meteors
      state.enemies.forEach(item => {
        if (!item.active) return;

        if (state.allMeteorsAttacking) {
          // Kamikaze Homing Attack (diving straight down onto ship)
          const shipX = state.player ? state.player.x : 400;
          const shipY = state.player ? state.player.y : 415;
          const dx = shipX - item.x;
          const dy = shipY - item.y;
          const dist = Math.hypot(dx, dy);

          if (dist > 14) {
            // Dive rapidly down to crash ship
            item.x += (dx / dist) * 18;
            item.y += (dy / dist) * 18;
            item.angle += 18;
          } else {
            // Collide explosion
            item.active = false;
            state.explosions.push(new ParticleExplosion(item.x, item.y, '#f59e0b'));

            if (!state.hasTriggeredCrashDamage) {
              state.hasTriggeredCrashDamage = true;
              applyDamageFromCrash();
            }
          }
        } else {
          // Standard falling based on perfect time-sync!
          if (!state.isResolving) {
            item.y = item.startY + fraction * (425 - item.startY);
            item.angle += item.rotationSpeed;
          }
        }

        item.draw(ctx);

        // Standard bottom boundary crash checks
        if (!state.allMeteorsAttacking && item.active) {
          if (item.y >= 424.9 || fraction >= 1.0) {
            // Mark all active to attack rapidly as penalty
            setCombatLog(`⏰ Thiết giáp lỗi! Thiên thạch sạt chạm hàng rào điện từ phòng thủ!`);
            state.wrongAnswerToRegister = "TIMEOUT_BARRIER_FAIL";
            state.allMeteorsAttacking = true;
            state.hasTriggeredCrashDamage = false;
            triggerTimeoutAttack();
          }
        }
      });

      // Update and Draw Explosions
      state.explosions.forEach(exp => {
        exp.update();
        exp.draw(ctx);
      });
      state.explosions = state.explosions.filter(exp => exp.active);

      // Update and Draw Floating Texts
      state.floatingTexts.forEach(txt => {
        txt.update();
        txt.draw(ctx);
      });
      state.floatingTexts = state.floatingTexts.filter(txt => txt.active);

      // 5. INTUITIVE SPACESHIP COCKPIT HUD (MATCHING SCREENSHOT)
      ctx.save();
      
      // Top background shadow bar to make HUD extremely clear
      const hudBarGrad = ctx.createLinearGradient(0, 0, 0, 48);
      hudBarGrad.addColorStop(0, "rgba(2, 6, 23, 0.45)");
      hudBarGrad.addColorStop(1, "rgba(2, 6, 23, 0)");
      ctx.fillStyle = hudBarGrad;
      ctx.fillRect(0, 0, 800, 48);

      // LEFT SECTION: HP Bar & Level
      const hpLeft = 24;
      const hpTop = 22;
      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold 13px 'Courier New', monospace, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("HP: ", hpLeft, hpTop);

      // Render outer bar brackets
      ctx.fillStyle = "rgba(71, 85, 105, 0.6)"; // unactivated block color
      ctx.fillText("[----------]", hpLeft + 28, hpTop);

      // Segment filled blocks based on current health (3 - wrongCount)
      const healthPct = Math.max(0, 3 - wrongCount) / 3; // percentage left
      const filledBlocks = Math.round(healthPct * 10);
      let filledString = "";
      for (let i = 0; i < filledBlocks; i++) {
        filledString += "█";
      }
      ctx.fillStyle = "#22c55e"; // bright neon green
      ctx.fillText(filledString, hpLeft + 35, hpTop);

      // Level Indicator below HP
      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold 13px 'Courier New', monospace, sans-serif";
      const currentLevelStr = `Level ${activeQuestionPart ? (activeQuestionPart.id % 5 + 1) : 4}`;
      ctx.fillText(currentLevelStr, hpLeft, hpTop + 16);

      // CENTER SECTION: Countdown Timer "Time Remaining: MM:SS"
      ctx.textAlign = "center";
      ctx.fillStyle = "#e2e8f0"; // slate-white light
      ctx.font = "bold 13px 'Courier New', monospace, sans-serif";
      
      // format timeLeft into MM:SS
      const minStr = "00";
      const secStr = timeLeft < 10 ? `0${timeLeft}` : `${timeLeft}`;
      const timeRemainingStr = `Time Remaining: ${minStr}:${secStr}`;
      ctx.fillText(timeRemainingStr, 400, hpTop);

      // RIGHT SECTION: Score & Highscore
      ctx.textAlign = "right";
      
      // Score in beautiful orange (matching screenshot: "Score: 125,750")
      const scoreX = 776;
      ctx.fillStyle = "#f97316"; // retro orange
      ctx.font = "bold 13px 'Courier New', monospace, sans-serif";
      ctx.fillText(`Score: ${scoreCount.toLocaleString()}`, scoreX, hpTop);

      // Highscore in cool light cyan/white (matching screenshot: "Highscore: 128,500")
      ctx.fillStyle = "#38bdf8"; // bright neon cyan
      ctx.font = "bold 12px 'Courier New', monospace, sans-serif";
      ctx.fillText(`Highscore: ${highScore.toLocaleString()}`, scoreX, hpTop + 16);

      ctx.restore();

      // Red Screen Flash impact warning
      if (state.flashScreenTime > 0) {
        ctx.fillStyle = `rgba(239, 68, 68, ${0.1 + (state.flashScreenTime / 16) * 0.35})`;
        ctx.fillRect(0, 0, 800, 460);
        state.flashScreenTime--;
      }

      animId = requestAnimationFrame(renderFrame);
    };

    renderFrame();

    return () => {
      isActive = false;
      cancelAnimationFrame(animId);
    };
  }, [activeQuestionPart, gameOver]);

  // Handle clicking direct on Canvas
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (gameOver || !activeQuestionPart || stateRef.current.isResolving) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 800;
    const y = ((e.clientY - rect.top) / rect.height) * 460;

    const clickedEnemy = stateRef.current.enemies.find(enemy => {
      if (!enemy.active) return false;
      const dx = Math.abs(enemy.x - x);
      const dy = Math.abs(enemy.y - y);
      return dx < 50 && dy < 45;
    });

    if (clickedEnemy) {
      triggerActionChoice(clickedEnemy.label);
    }
  };

  const timePercent = (timeLeft / totalTime) * 100;
  const isTimeLow = timeLeft <= 5;

  return (
    <div ref={containerRef} className="w-full max-w-4xl mx-auto flex flex-col gap-4">
      
      {/* Cockpit control info widgets header overlay */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full">
        {/* State 1: Health Shield Bar */}
        <div className="flex flex-col justify-center p-4 bg-slate-950/80 backdrop-blur border border-white/10 rounded-2xl shadow-[0_4px_20px_0_rgba(15,23,42,0.6)]">
          <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest leading-none block mb-2">🛡️ GIÁP VỎ CHIẾN HẠM (HEALTH)</span>
          <div className="flex items-center gap-2">
            {[1, 2, 3].map((index) => {
              const active = index <= (3 - wrongCount);
              return (
                <Heart
                  key={index}
                  className={`w-6 h-6 transition-all duration-300 ${
                    active 
                      ? 'text-rose-500 fill-rose-500 filter drop-shadow-[0_0_8px_#f43f5e] scale-110' 
                      : 'text-slate-800 fill-slate-950 scale-95 opacity-35'
                  }`}
                />
              );
            })}
            <span className="text-xs font-mono font-black text-slate-300 ml-2">
              {3 - wrongCount}/3 Mạng sống
            </span>
          </div>
        </div>

        {/* State 2: High Visibility Reaction timer */}
        <div className="flex flex-col justify-center p-4 bg-slate-950/80 backdrop-blur border border-white/10 rounded-2xl shadow-[0_4px_20px_0_rgba(15,23,42,0.6)]">
          <div className="flex justify-between items-center mb-2">
            <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest leading-none">⏳ ĐẾM NGƯỢC PHẢN ỨNG</span>
            <span className={`text-xs font-mono font-black ${isTimeLow ? 'text-red-500 animate-pulse' : 'text-cyan-400'}`}>
              {timeLeft} Giây
            </span>
          </div>
          <div className="w-full bg-black/55 h-2.5 rounded-full overflow-hidden p-0.5 border border-white/5">
            <div 
              className={`h-full rounded-full transition-all duration-150 ${
                isTimeLow 
                  ? 'bg-gradient-to-r from-red-600 to-rose-500 shadow-[0_0_8px_#f43f5e] animate-pulse' 
                  : timeLeft <= 10 
                  ? 'bg-gradient-to-r from-amber-500 to-yellow-400 shadow-[0_0_8px_#f59e0b]' 
                  : 'bg-gradient-to-r from-teal-500 to-emerald-400 shadow-[0_0_8px_#34d399]'
              }`}
              style={{ width: `${timePercent}%` }}
            />
          </div>
        </div>

        {/* State 3: Synchronized Question and Falling Speed Slider */}
        <div className="flex flex-col justify-center p-4 bg-slate-950/80 backdrop-blur border border-white/10 rounded-2xl shadow-[0_4px_20px_0_rgba(15,23,42,0.6)]">
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-[10px] font-extrabold text-emerald-400 uppercase tracking-widest leading-none">⏱️ THỜI GIAN TRẢ LỜI & RƠI</span>
            <span className="text-xs font-mono font-black text-emerald-400">{customQuestionTime || 30} Giây</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min="5"
              max="120"
              step="5"
              value={customQuestionTime || 30}
              onChange={(e) => setCustomQuestionTime && setCustomQuestionTime(parseInt(e.target.value, 10))}
              className="w-full h-1.5 bg-black/60 rounded-lg appearance-none cursor-pointer accent-emerald-400 border border-white/5"
            />
          </div>
        </div>
      </div>

      {/* Dynamic Question layout indicator */}
      <div className="bg-slate-900/90 backdrop-blur border border-white/10 p-5 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-xl">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[9px] bg-indigo-500/10 border border-indigo-400/20 text-indigo-300 font-extrabold uppercase px-2 py-0.5 rounded-full tracking-wider flex items-center gap-1 shadow-sm">
              <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-ping" />
              Chiến Trường Không Gian
            </span>
            <span className="text-slate-400 text-xs font-semibold">Chủ đề: {activeQuestionPart?.topic || "Toán Học Đại Số"}</span>
          </div>
          <h3 className="text-md sm:text-lg font-bold text-white leading-snug flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            {parseAndRenderMath(activeQuestionPart?.question)}
          </h3>
        </div>
        <div className="flex items-center gap-2 bg-black/40 border border-white/5 px-3 py-1.5 rounded-xl font-mono text-xs text-amber-300 font-bold shrink-0">
          <Target className="w-4 h-4 text-amber-400 animate-pulse animate-spin-slow" />
          <span>+{activeQuestionPart?.reward_points} Điểm</span>
        </div>
      </div>

      {/* Primary HTML5 Interactive Game Box wrapper */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-850 bg-[#020617] shadow-3xl transition-all duration-300">
        <canvas
          ref={canvasRef}
          width={800}
          height={460}
          onClick={handleCanvasClick}
          className="w-auto max-w-full h-auto max-h-[40vh] md:max-h-[45vh] lg:max-h-[50vh] xl:max-h-[52vh] aspect-[800/460] block mx-auto cursor-crosshair"
        />

        {/* FEEDBACK OVERLAY BANNER */}
        {feedbackOverlay && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none animate-fade-in z-20">
            <div className={`px-8 py-4 rounded-2xl border-2 shadow-2xl ${feedbackOverlay.color} flex flex-col items-center gap-1 transform scale-105 duration-200`}>
              <span className="text-xl md:text-2xl font-black tracking-wide">{feedbackOverlay.text}</span>
              <span className="text-[10px] text-white/70 font-semibold uppercase tracking-wider">Hệ thống đang chuẩn bị nạp tọa độ tiếp...</span>
            </div>
          </div>
        )}


      </div>

      {/* Explanation text container */}
      {gameExplanation && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-start gap-3 shadow animate-fade-in">
          <span className="text-lg bg-emerald-500/20 text-emerald-400 w-8 h-8 rounded-full flex items-center justify-center shrink-0">💡</span>
          <div>
            <h5 className="text-xs font-black text-emerald-400 uppercase tracking-wider mb-0.5">Lời giải bài toán minh họa:</h5>
            <p className="text-slate-300 text-xs md:text-sm leading-relaxed flex flex-wrap items-center gap-x-1.5 gap-y-0.5">{parseAndRenderMath(gameExplanation)}</p>
          </div>
        </div>
      )}

      {/* Control Quick Guide Tip Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-[10px] text-slate-500 font-bold uppercase tracking-wider border-t border-white/5 pt-3">
        <div className="flex items-center gap-1.5 ">
          <Shield className="w-3.5 h-3.5 text-sky-400" />
          <span>Kích hoạt pháo bập phòng thủ bằng bàn phím <kbd className="bg-slate-800 text-slate-200 px-1 py-0.5 rounded font-mono border border-slate-700">A</kbd> <kbd className="bg-slate-800 text-slate-200 px-1 py-0.5 rounded font-mono border border-slate-700">B</kbd> <kbd className="bg-slate-800 text-slate-200 px-1 py-0.5 rounded font-mono border border-slate-700">C</kbd> <kbd className="bg-slate-800 text-slate-200 px-1 py-0.5 rounded font-mono border border-slate-700">D</kbd> hoặc click vào mục tiêu</span>
        </div>
        <span className="text-indigo-400">Meteor Space Physics v3.0</span>
      </div>
    </div>
  );
};
