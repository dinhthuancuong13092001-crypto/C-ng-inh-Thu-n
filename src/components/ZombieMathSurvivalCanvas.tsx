import React, { useState, useEffect, useRef } from 'react';
import { 
  Shield, Heart, HelpCircle, Clock, Zap, Volume2, VolumeX, Settings, RefreshCw,
  Trash2, Send, RotateCcw, Swords, Play, Sparkles, AlertCircle, CheckCircle2, User, Cpu, X, Plus
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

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
  grade?: string;
  setGrade?: (val: string) => void;
  topic?: string;
  setTopic?: (val: string) => void;
  difficulty?: string;
  setDifficulty?: (val: string) => void;
  questionSource?: string;
  setQuestionSource?: (val: string) => void;
  aiCustomTopic?: string;
  setAiCustomTopic?: (val: string) => void;
  aiQuestionCount?: number;
  setAiQuestionCount?: (val: number) => void;
  generateQuestionsWithAI?: (gameKey?: string) => Promise<void>;
  genLoading?: boolean;
}

interface Plant {
  id: string;
  lane: number; // 1 to 5
  cell: number; // 1 to 10
  type: 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6';
  hp: number;
  maxHp: number;
}

interface Zombie {
  id: string;
  lane: number; // 1 to 5
  cell: number; // 1 to 10
  type: 'Z1' | 'Z2' | 'Z3' | 'Z4' | 'Z5' | 'Z6';
  hp: number;
  maxHp: number;
  speed: number;
  isSlowed: boolean; // affected by Ice Peashooter
  nextTurnFrozen: boolean; // marked Frozen during attack stage, can't move next turn
}

const PLANT_IMAGES = {
  P1: [
    "https://raw.githubusercontent.com/shilpachowdary/Plants-vs-Zombies/master/images/Peashooter.png",
    "https://raw.githubusercontent.com/Adit-G/Plants-vs-Zombies/master/images/Peashooter.png"
  ],
  P2: [
    "https://raw.githubusercontent.com/shilpachowdary/Plants-vs-Zombies/master/images/SnowPea.png",
    "https://raw.githubusercontent.com/Adit-G/Plants-vs-Zombies/master/images/SnowPea.png"
  ],
  P3: [
    "https://raw.githubusercontent.com/shilpachowdary/Plants-vs-Zombies/master/images/WallNut.png",
    "https://raw.githubusercontent.com/Adit-G/Plants-vs-Zombies/master/images/WallNut.png"
  ],
  P4: [
    "https://raw.githubusercontent.com/shilpachowdary/Plants-vs-Zombies/master/images/SunFlower.png",
    "https://raw.githubusercontent.com/Adit-G/Plants-vs-Zombies/master/images/SunFlower.png"
  ],
  P5: [
    "https://raw.githubusercontent.com/shilpachowdary/Plants-vs-Zombies/master/images/Repeater.png",
    "https://raw.githubusercontent.com/Adit-G/Plants-vs-Zombies/master/images/Repeater.png"
  ],
  P6: [
    "https://raw.githubusercontent.com/shilpachowdary/Plants-vs-Zombies/master/images/PotatoMine.png",
    "https://raw.githubusercontent.com/Adit-G/Plants-vs-Zombies/master/images/PotatoMine.png"
  ]
};

const PLANT_EMOJIS = {
  P1: '🟢',
  P2: '❄️',
  P3: '🧱',
  P4: '🌻',
  P5: '🔫',
  P6: '🥔'
};

function PlantImage({ 
  type, 
  className = "w-11 h-11", 
  alt = "Cây" 
}: { 
  type: 'P1' | 'P2' | 'P3' | string; 
  className?: string; 
  alt?: string; 
}) {
  const [imgIndex, setImgIndex] = useState(0);
  const [failed, setFailed] = useState(false);

  const urls = PLANT_IMAGES[type as keyof typeof PLANT_IMAGES] || [];
  const emoji = PLANT_EMOJIS[type as keyof typeof PLANT_EMOJIS] || '🌱';

  if (failed || urls.length === 0 || imgIndex >= urls.length) {
    return <span className="select-none text-2xl md:text-3xl flex items-center justify-center">{emoji}</span>;
  }

  return (
    <img
      src={urls[imgIndex]}
      alt={alt}
      className={`${className} object-contain select-none`}
      referrerPolicy="no-referrer"
      onError={() => {
        if (imgIndex + 1 < urls.length) {
          setImgIndex(imgIndex + 1);
        } else {
          setFailed(true);
        }
      }}
    />
  );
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
  customQuestionTime = 40,
  fontSize = 115,
  isFullscreen = false,
  grade,
  setGrade,
  topic,
  setTopic,
  difficulty,
  setDifficulty,
  questionSource,
  setQuestionSource,
  aiCustomTopic,
  setAiCustomTopic,
  aiQuestionCount,
  setAiQuestionCount,
  generateQuestionsWithAI,
  genLoading,
}) => {
  // Sound setup
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showQuickConfig, setShowQuickConfig] = useState(false);
  const [configError, setConfigError] = useState<string | null>(null);

  // Game configuration & Game Modes
  // 'pvp' = Local 1v1 split screen (Hotseat), 'pve_plant' = Player is Plants vs CPU Zombie, 'pve_zombie' = Player is Zombie vs CPU Plants
  const [gameModeType, setGameModeType] = useState<'pvp' | 'pve_plant' | 'pve_zombie'>('pvp');
  
  // Game state
  const [turn, setTurn] = useState<number>(1);
  const [plants, setPlants] = useState<Plant[]>([
    { id: 'p-init-1', lane: 1, cell: 1, type: 'P1', hp: 1, maxHp: 1 },
    { id: 'p-init-2', lane: 3, cell: 3, type: 'P3', hp: 6, maxHp: 6 },
    { id: 'p-init-3', lane: 5, cell: 1, type: 'P2', hp: 1, maxHp: 1 },
  ]);
  const [zombies, setZombies] = useState<Zombie[]>([
    { id: 'z-init-1', lane: 1, cell: 10, type: 'Z1', hp: 4, maxHp: 4, speed: 1, isSlowed: false, nextTurnFrozen: false },
    { id: 'z-init-2', lane: 3, cell: 8, type: 'Z2', hp: 8, maxHp: 8, speed: 1, isSlowed: true, nextTurnFrozen: false },
    { id: 'z-init-3', lane: 4, cell: 9, type: 'Z4', hp: 6, maxHp: 6, speed: 1, isSlowed: false, nextTurnFrozen: false },
  ]);

  // Phase transitions: 
  // 'ANSWER_PHASE' -> math answer inputs
  // 'PLACEMENT_PHASE' -> placing plant (if qualified) / selecting zombie lane (if qualified)
  // 'COMBAT_PHASE' -> running attacks & movements and logging results
  // 'GAME_OVER' -> victory / defeat screen
  const [phase, setPhase] = useState<'ANSWER_PHASE' | 'PLACEMENT_PHASE' | 'COMBAT_PHASE' | 'GAME_OVER'>('ANSWER_PHASE');

  // Answer tracking
  const [p1AnswerStr, setP1AnswerStr] = useState<string>(''); // Plants answer input or choice selected
  const [p2AnswerStr, setP2AnswerStr] = useState<string>(''); // Zombie answer input or choice selected
  const [p1Locked, setP1Locked] = useState<boolean>(false);
  const [p2Locked, setP2Locked] = useState<boolean>(false);

  // Validation outcomes
  const [p1IsCorrect, setP1IsCorrect] = useState<boolean | null>(null);
  const [p2IsCorrect, setP2IsCorrect] = useState<boolean | null>(null);

  // New Turn-Based answering and Point-accumulating States
  const [answeringTeam, setAnsweringTeam] = useState<'PLANTS' | 'ZOMBIES'>('PLANTS');
  const [plantsPoints, setPlantsPoints] = useState<number>(1); // Khởi đầu cho 1 điểm chơi vui vẻ
  const [zombiesPoints, setZombiesPoints] = useState<number>(1); // Khởi đầu cho 1 điểm chơi vui vẻ
  const [projectiles, setProjectiles] = useState<{ id: string; lane: number; startCell: number; endCell: number; type: 'P1' | 'P2'; }[]>([]);

  // Combat logger
  const [combatLogs, setCombatLogs] = useState<string[]>([]);
  const [asciiMap, setAsciiMap] = useState<string>('');

  // Placement variables
  const [activePlacingPlant, setActivePlacingPlant] = useState<'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6' | null>(null);
  const [activePlacingZombie, setActivePlacingZombie] = useState<'Z1' | 'Z2' | 'Z3' | 'Z4' | 'Z5' | 'Z6' | null>(null);
  const [p1HasPlaced, setP1HasPlaced] = useState<boolean>(false);
  const [p2HasPlaced, setP2HasPlaced] = useState<boolean>(false);

  // States for our beautiful new Placement Assistant Popup Modal
  const [showPlacementModal, setShowPlacementModal] = useState<boolean>(false);
  const [modalSelectedPlant, setModalSelectedPlant] = useState<'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6'>('P1');
  const [modalSelectedPlantLane, setModalSelectedPlantLane] = useState<number>(3);
  const [modalSelectedPlantCell, setModalSelectedPlantCell] = useState<number>(1);
  
  const [modalSelectedZombie, setModalSelectedZombie] = useState<'Z1' | 'Z2' | 'Z3' | 'Z4' | 'Z5' | 'Z6'>('Z1');
  const [modalSelectedZombieLane, setModalSelectedZombieLane] = useState<number>(3);

  // Keyboard/CLI standard console text for matching "(cú pháp: Phe Cây: [A], Phe Zombie: [B])"
  const [cliInputText, setCliInputText] = useState<string>('');
  const [cliError, setCliError] = useState<string | null>(null);

  // Tab for LHS details under battle grid to keep layout compact
  const [activeAuxTab, setActiveAuxTab] = useState<'guide' | 'ascii'>('guide');

  // Dynamic sound synthesizer functions
  const playSynthSound = (soundType: 'laser' | 'explosion' | 'hurt' | 'shove' | 'spawn' | 'victory') => {
    if (!soundEnabled) return;
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const audioCtx = new AudioContextClass();
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      const now = audioCtx.currentTime;

      if (soundType === 'laser') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.exponentialRampToValueAtTime(150, now + 0.12);
        gainNode.gain.setValueAtTime(0.15, now);
        gainNode.gain.linearRampToValueAtTime(0.001, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.12);
      } else if (soundType === 'explosion') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(20, now + 0.3);
        gainNode.gain.setValueAtTime(0.3, now);
        gainNode.gain.linearRampToValueAtTime(0.001, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
      } else if (soundType === 'hurt') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.setValueAtTime(90, now + 0.08);
        gainNode.gain.setValueAtTime(0.2, now);
        gainNode.gain.linearRampToValueAtTime(0.001, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
      } else if (soundType === 'shove') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.1);
        gainNode.gain.setValueAtTime(0.1, now);
        gainNode.gain.linearRampToValueAtTime(0.001, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
      } else if (soundType === 'spawn') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.exponentialRampToValueAtTime(600, now + 0.15);
        gainNode.gain.setValueAtTime(0.15, now);
        gainNode.gain.linearRampToValueAtTime(0.001, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.15);
      } else if (soundType === 'victory') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, now); // C5
        osc.frequency.setValueAtTime(659.25, now + 0.1); // E5
        osc.frequency.setValueAtTime(783.99, now + 0.2); // G5
        osc.frequency.setValueAtTime(1046.50, now + 0.3); // C6
        gainNode.gain.setValueAtTime(0.2, now);
        gainNode.gain.linearRampToValueAtTime(0.01, now + 0.5);
        osc.start(now);
        osc.stop(now + 0.5);
      }
    } catch (e) {
      console.warn("Synth audio error: ", e);
    }
  };

  // Safe cleaner/comparator for math input validation
  const checkAnswerStrict = (userAns: string, part: QuestionPart): boolean => {
    if (!userAns || !part) return false;
    const cleanUser = userAns.trim().toLowerCase();
    const cleanCorrect = String(part.correct_answer).trim().toLowerCase();
    
    // Exact match
    if (cleanUser === cleanCorrect) return true;
    
    // Normalize LaTeX fractions: e.g. replacing \dfrac with \frac, removing spaces and curly brackets
    const normalizeMath = (str: string) => {
      return str.replace(/\\dfrac/g, '\\frac')
                .replace(/\\/g, '')
                .replace(/[\s{}]/g, '')
                .replace(/\//g, '');
    };
    if (normalizeMath(cleanUser) === normalizeMath(cleanCorrect)) return true;

    // Direct choices index matching (A, B, C, D)
    const letterMap = ['a', 'b', 'c', 'd'];
    const userIdxOfLetter = letterMap.indexOf(cleanUser);
    if (userIdxOfLetter !== -1 && part.choices && part.choices[userIdxOfLetter]) {
      const optionVal = String(part.choices[userIdxOfLetter]).trim().toLowerCase();
      if (optionVal === cleanCorrect || normalizeMath(optionVal) === normalizeMath(cleanCorrect)) {
        return true;
      }
    }

    // Check if correct answer is in options, and match that button index
    if (part.choices) {
      for (let idx = 0; idx < part.choices.length; idx++) {
        if (String(part.choices[idx]).trim().toLowerCase() === cleanCorrect) {
          if (cleanUser === letterMap[idx] || cleanUser === String(idx + 1)) {
            return true;
          }
        }
      }
    }

    return false;
  };

  // Parse command block if typed in form: "Phe Cây: [A]" or "Phe Zombie: [B]" depending on active answering team.
  const parseCliCommands = (cliText: string) => {
    setCliError(null);
    if (!cliText.trim()) {
      setCliError("Vui lòng nhập cú pháp câu trả lời!");
      return;
    }

    const cleaned = cliText.trim().toLowerCase();
    
    if (answeringTeam === 'PLANTS') {
      const p1Regex = /(?:phe\s+)?cây\s*:\s*([^\s,;]+)|(?:phe\s+)?cay\s*:\s*([^\s,;]+)/i;
      const match = cliText.match(p1Regex);
      let ans = '';
      if (match) {
        ans = (match[1] || match[2] || '').trim().toUpperCase();
      } else if (['a', 'b', 'c', 'd'].includes(cleaned)) {
        ans = cleaned.toUpperCase();
      }

      if (!ans) {
        setCliError("Lượt Phe Cây đang diễn ra! Cú pháp đúng: 'Phe Cây: A' hoặc gõ đơn giản 'A'");
        return;
      }
      setP1AnswerStr(ans);
      handleP1AnswerSubmit(ans);
    } else {
      const p2Regex = /(?:phe\s+)?zombie\s*:\s*([^\s,;]+)|(?:phe\s+)?thay\s*ma\s*:\s*([^\s,;]+)|(?:phe\s+)?thây\s*ma\s*:\s*([^\s,;]+)/i;
      const match = cliText.match(p2Regex);
      let ans = '';
      if (match) {
        ans = (match[1] || match[2] || match[3] || '').trim().toUpperCase();
      } else if (['a', 'b', 'c', 'd'].includes(cleaned)) {
        ans = cleaned.toUpperCase();
      }

      if (!ans) {
        setCliError("Lượt Phe Zombie đang diễn ra! Cú pháp đúng: 'Phe Zombie: B' hoặc gõ đơn giản 'B'");
        return;
      }
      setP2AnswerStr(ans);
      handleP2AnswerSubmit(ans);
    }
  };

  const handleP1AnswerSubmit = (p1Val?: string) => {
    const finalP1 = p1Val !== undefined ? p1Val : p1AnswerStr;
    if (!finalP1) {
      setCliError("Vui lòng chọn đáp án cho Phe Cây!");
      return;
    }

    let ans1Correct = false;
    if (gameModeType === 'pve_zombie') {
      // computer auto answer correctly 72%
      ans1Correct = Math.random() < 0.72;
    } else {
      ans1Correct = checkAnswerStrict(finalP1, activeQuestionPart);
    }

    setP1IsCorrect(ans1Correct);
    setP1Locked(true);

    if (ans1Correct) {
      setPlantsPoints(prev => prev + 1);
      setCorrectCount(prev => prev + 1);
      playSynthSound('laser');
    } else {
      setWrongCount(prev => prev + 1);
      playSynthSound('hurt');
    }

    // Switch answering team to ZOMBIES and load a NEW question!
    setAnsweringTeam('ZOMBIES');
    onNext();

    // Clear and reset the answers fields for the new question
    setP2AnswerStr('');
    setP2Locked(false);
    setP2IsCorrect(null);
    setCliInputText('');
    setCliError(null);
  };

  const handleP2AnswerSubmit = (p2Val?: string) => {
    const finalP2 = p2Val !== undefined ? p2Val : p2AnswerStr;
    if (!finalP2) {
      setCliError("Vui lòng chọn đáp án cho Phe Zombie!");
      return;
    }

    let ans2Correct = false;
    if (gameModeType === 'pve_plant') {
      // computer auto answer correctly 70%
      ans2Correct = Math.random() < 0.70;
    } else {
      ans2Correct = checkAnswerStrict(finalP2, activeQuestionPart);
    }

    setP2IsCorrect(ans2Correct);
    setP2Locked(true);

    if (ans2Correct) {
      setZombiesPoints(prev => prev + 1);
      setStreakCount(prev => prev + 1);
      playSynthSound('laser');
    } else {
      setStreakCount(0);
      playSynthSound('hurt');
    }

    // Move directly to placement phase!
    setPhase('PLACEMENT_PHASE');
    setCliInputText('');
    setCliError(null);
  };

  // Submit and validate answers (Legacy compatible)
  const handleSubmitAnswersCombined = () => {
    if (answeringTeam === 'PLANTS') {
      handleP1AnswerSubmit();
    } else {
      handleP2AnswerSubmit();
    }
  };

  // Render text-based ASCII representation of the 5x10 board
  const generateAsciiMap = (currentPlants: Plant[], currentZombies: Zombie[], turnNum: number, p1Score: number, p2Score: number) => {
    let output = `================ BÀN CỜ TRẬN ĐẤU (LƯỢT ${turnNum}) ================\n`;
    
    for (let laneIdx = 1; laneIdx <= 5; laneIdx++) {
      output += `Làn ${laneIdx}: `;
      const cellStrings: string[] = [];
      
      for (let cellIdx = 1; cellIdx <= 10; cellIdx++) {
        const plantAt = currentPlants.find(p => p.lane === laneIdx && p.cell === cellIdx);
        const zombieAt = currentZombies.filter(z => z.lane === laneIdx && z.cell === cellIdx);
        
        let cellStr = '.';
        if (plantAt) {
          cellStr = `[${plantAt.type}:${plantAt.hp}HP]`;
        } else if (zombieAt.length > 0) {
          // Represent leftmost or strongest zombie
          const leadingZ = zombieAt[0];
          const iceTag = leadingZ.isSlowed || leadingZ.nextTurnFrozen ? '(Băng)' : '';
          cellStr = `[${leadingZ.type}:${leadingZ.hp}HP${iceTag}]`;
        }
        
        cellStrings.push(cellStr);
      }
      
      output += cellStrings.join(' -- ') + '\n';
    }
    
    output += `----------------------------------------------------------\n`;
    output += `[Thống kê câu đúng] Phe Cây: ${currentPlants.length} cây | Phe Zombie: ${currentZombies.length} thây ma\n`;
    output += `[Số câu hỏi còn lại]: ${40 - turnNum} câu\n`;
    output += `==========================================================`;
    
    setAsciiMap(output);
  };

  // Generate ASCII block whenever board elements shift
  useEffect(() => {
    generateAsciiMap(plants, zombies, turn, correctCount, wrongCount);
  }, [plants, zombies, turn, correctCount, wrongCount]);

  // Handle auto-displaying beautiful placement assistant popup modal when placement phase begins
  useEffect(() => {
    if (phase === 'PLACEMENT_PHASE') {
      setShowPlacementModal(true);
      // Auto-assign first empty plant cell (lane 1-5, cell 1-5) to avoid conflict on default submit
      let foundLane = 3;
      let foundCell = 1;
      let found = false;
      for (let c = 1; c <= 5; c++) {
        for (let l = 1; l <= 5; l++) {
          if (!plants.some(p => p.lane === l && p.cell === c)) {
            foundLane = l;
            foundCell = c;
            found = true;
            break;
          }
        }
        if (found) break;
      }
      setModalSelectedPlantLane(foundLane);
      setModalSelectedPlantCell(foundCell);
      
      // Auto-assign first lane for zombie
      setModalSelectedZombieLane(Math.floor(Math.random() * 5) + 1);
    } else {
      setShowPlacementModal(false);
    }
  }, [phase]);

  // Clearing projectiles automatically
  useEffect(() => {
    if (projectiles.length > 0) {
      const timer = setTimeout(() => {
        setProjectiles([]);
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [projectiles]);

  // Execute Combat and Move Stage
  const handleResolveCombatAndMove = () => {
    playSynthSound('explosion');
    setPhase('COMBAT_PHASE');
    const logs: string[] = [];
    logs.push(`🚀 CHUẨN BỊ GIAO CHIẾN & DI CHUYỂN (LƯỢT ${turn})`);

    // Create deep clones
    let updatedPlants = plants.map(p => ({ ...p }));
    let updatedZombies = zombies.map(z => ({ ...z }));

    const activeProjectiles: typeof projectiles = [];

    // Helper to evaluate Potato Mine (P6) explosions
    const triggerPotatoMines = () => {
      const activeMines = updatedPlants.filter(p => p.type === 'P6');
      let explodedMineIds: string[] = [];
      let deadZombieIds: string[] = [];
      
      activeMines.forEach(mine => {
        // Find any zombies standing on the same cell
        const zombiesOnMine = updatedZombies.filter(z => z.lane === mine.lane && z.cell === mine.cell);
        if (zombiesOnMine.length > 0) {
          explodedMineIds.push(mine.id);
          logs.push(`💥 [Làn ${mine.lane} Ô ${mine.cell}] Mìn Khoai Tây ĐÃ PHÁT NỔ! Gây 10 Sát thương diện rộng lên các Zombie tại đây!`);
          zombiesOnMine.forEach(z => {
            z.hp -= 10;
            if (z.hp <= 0) {
              logs.push(`💀 Zombie loại ${z.type} bị tiêu diệt bởi Mìn Khoai Tây.`);
              deadZombieIds.push(z.id);
            }
          });
        }
      });
      
      updatedPlants = updatedPlants.filter(p => !explodedMineIds.includes(p.id));
      updatedZombies = updatedZombies.filter(z => !deadZombieIds.includes(z.id) && z.hp > 0);
    };

    // TRIGGER POTATO MINES: Before movement phase
    triggerPotatoMines();

    // --- PHASE 4.1: PLANTS ATTACK FLOW & PROJECTILE VISUALS ---
    for (let l = 1; l <= 5; l++) {
      const activeLanesPlants = updatedPlants.filter(p => p.lane === l && (p.type === 'P1' || p.type === 'P2' || p.type === 'P5'));
      const activeLanesZombies = updatedZombies.filter(z => z.lane === l);

      if (activeLanesPlants.length > 0 && activeLanesZombies.length > 0) {
        // Find leading zombie (leftmost, lowest cell)
        activeLanesZombies.sort((a, b) => a.cell - b.cell);
        const leadingZombie = activeLanesZombies[0];

        // Add shoot projectiles for each active shooter plant
        activeLanesPlants.forEach(plant => {
          if (plant.type === 'P5') {
            // Repeater shoots double!
            activeProjectiles.push({
              id: `project-${Date.now()}-${plant.id}-1`,
              lane: l,
              startCell: plant.cell,
              endCell: leadingZombie.cell,
              type: 'P1'
            });
            activeProjectiles.push({
              id: `project-${Date.now()}-${plant.id}-2`,
              lane: l,
              startCell: plant.cell,
              endCell: Math.max(1, leadingZombie.cell - 0.5),
              type: 'P1'
            });
          } else {
            activeProjectiles.push({
              id: `project-${Date.now()}-${plant.id}`,
              lane: l,
              startCell: plant.cell,
              endCell: leadingZombie.cell,
              type: (plant.type === 'P2' ? 'P2' : 'P1') as 'P1' | 'P2'
            });
          }
        });

        // Compute total damage
        let totalDmg = 0;
        activeLanesPlants.forEach(p => {
          if (p.type === 'P5') {
            totalDmg += 2; // Double damage for Repeater
          } else {
            totalDmg += 1;
          }
        });

        if (totalDmg > 0) {
          const oldHp = leadingZombie.hp;
          leadingZombie.hp -= totalDmg;
          logs.push(`[Làn ${l}] Cây phòng thủ bắn gây ${totalDmg} Sát thương lên Zombie tiên phong tại Ô ${leadingZombie.cell}.`);
          
          if (leadingZombie.type === 'Z4' && leadingZombie.hp <= 3 && oldHp > 3) {
            logs.push(`📰⚡ [Làn ${l}] Zombie Đọc Báo bị rách tờ báo! Nó nổi nộ điên cuồng và tốc độ gia tăng gấp đôi!`);
          }
          if (leadingZombie.type === 'Z6' && leadingZombie.hp <= 2 && oldHp > 2) {
            logs.push(`🎈💥 [Làn ${l}] Khinh khí cầu của Zombie bị bắn xịt hơi! Nó rơi xuống mặt đất đi bộ như Zombie thường.`);
          }

          const hasIce = activeLanesPlants.some(p => p.type === 'P2');
          if (hasIce) {
            leadingZombie.nextTurnFrozen = true;
            leadingZombie.isSlowed = true;
            logs.push(`⚔️ [Làn ${l}] Zombie đã trúng Đạn Băng từ Cây Đậu Băng, bị làm chậm hiệu lực lượt tới!`);
          }

          if (leadingZombie.hp <= 0) {
            logs.push(`💀 [Làn ${l}] Zombie ${leadingZombie.type} tại Ô ${leadingZombie.cell} bị tiêu diệt!`);
            updatedZombies = updatedZombies.filter(z => z.id !== leadingZombie.id);
          }
        }
      }
    }

    setProjectiles(activeProjectiles);

    // --- PHASE 4.2: ZOMBIES MOVE OR BITE FLOW ---
    // Process zombies closest to the left FIRST to avoid clipping errors
    for (let l = 1; l <= 5; l++) {
      let activeLanesZombies = updatedZombies.filter(z => z.lane === l);
      activeLanesZombies.sort((a, b) => a.cell - b.cell); // Closest to left moves first

      const tempLaneZombies: Zombie[] = [];

      activeLanesZombies.forEach((zombie) => {
        // Balloon Zombie (Z6) flies above plants if HP > 2 (first 2 HP are flight mode)
        const isFlying = zombie.type === 'Z6' && zombie.hp > 2;

        // Check if there is a Plant in the immediate left cell
        const blockingPlantIdx = isFlying 
          ? -1 
          : updatedPlants.findIndex(p => p.lane === l && p.cell === zombie.cell - 1);

        if (blockingPlantIdx !== -1) {
          // Blocked by a plant! Zombie bites the plant
          const targetPlant = updatedPlants[blockingPlantIdx];
          targetPlant.hp -= 1;
          logs.push(`🧟 [Làn ${l}] Zombie tại Ô ${zombie.cell} cắn, gây 1 ST lên Cây tại Ô ${targetPlant.cell} (HP cây còn: ${targetPlant.hp}/${targetPlant.maxHp}).`);

          if (targetPlant.hp <= 0) {
            logs.push(`🍂 [Làn ${l}] Cây loại ${targetPlant.type} tại Ô ${targetPlant.cell} đã ngã xuống!`);
            // Remove plant
            updatedPlants = updatedPlants.filter(p => p.id !== targetPlant.id);
          }

          // Remains at current position because it is blocked
          tempLaneZombies.push({ ...zombie });
        } else {
          // Unblocked! Zombie moves left
          let moveTarget = zombie.cell;

          // Check slow state from the PREVIOUS turn (nextTurnFrozen blocks action)
          if (zombie.nextTurnFrozen) {
            logs.push(`🥶 [Làn ${l}] Zombie tại Ô ${zombie.cell} bị đóng băng cóng người, mất lượt không thể di chuyển!`);
            zombie.nextTurnFrozen = false; // consume frozen state
            zombie.isSlowed = true;        // visually slowed state remains
            tempLaneZombies.push({ ...zombie });
          } else {
            // Can move. Speed defines range
            // Z3 moves with speed 2
            // Z4 enraged (HP <= 3) moves with speed 2
            const pathRange = (zombie.type === 'Z3' || (zombie.type === 'Z4' && zombie.hp <= 3)) ? 2 : 1;
            let currentX = zombie.cell;

            for (let step = 1; step <= pathRange; step++) {
              const targetX = currentX - 1;
              // Check if any plant blocks this specific target cell unless flying
              const plantOnPath = isFlying ? null : updatedPlants.find(p => p.lane === l && p.cell === targetX);
              if (plantOnPath) {
                // Stopped by a plant on the path!
                break;
              } else {
                currentX = targetX;
              }
            }

            if (currentX !== zombie.cell) {
              const zLabel = zombie.type === 'Z4' && zombie.hp <= 3 ? 'Z4 (Nộ Hỏa)' : zombie.type;
              if (isFlying) {
                logs.push(`🎈✈️ [Làn ${l}] Zombie Khinh Khí Cầu bay lướt bên trên phòng tuyến, tiến thẳng sang Ô ${currentX}.`);
              } else {
                logs.push(`🏃 [Làn ${l}] Zombie ${zLabel} di chuyển từ Ô ${zombie.cell} sang Ô ${currentX}.`);
              }
            }

            zombie.cell = currentX;
            tempLaneZombies.push({ ...zombie });
          }
        }
      });

      // Update remaining zombies list for this lane
      updatedZombies = updatedZombies.filter(z => z.lane !== l).concat(tempLaneZombies);
    }

    // TRIGGER POTATO MINES: After movement phase (check for stepping onto mines)
    triggerPotatoMines();

    // --- PHASE 4.3: SUNFLOWER GENERATES POINTS ---
    const activeSunflowers = updatedPlants.filter(p => p.type === 'P4');
    if (activeSunflowers.length > 0) {
      const extraPts = activeSunflowers.length;
      setPlantsPoints(prev => prev + extraPts);
      logs.push(`🌞 [Năng lượng] ${activeSunflowers.length} Cây Hướng Dương tạo ra thêm +${extraPts} điểm mua Cây cho bạn!`);
    }

    // Update global state with resolved turns
    setPlants(updatedPlants);
    setZombies(updatedZombies);
    setCombatLogs(logs);

    // --- PHASE 4.4: CHECK FOR END GAME CONDITIONS ---
    const zombieReachedDefenses = updatedZombies.some(z => z.cell <= 1);
    if (zombieReachedDefenses) {
      logs.push(`🚨 TOÀN BỘ PHÒNG THỦ BỊ CHỌC THỦNG! Zombie đã tràn vào nông trại! GAME OVER.`);
      setPhase('GAME_OVER');
      setGameOver(true);
      playSynthSound('hurt');
    }
  };

  // Transition turn count and fetch next question
  const advanceToNextTurn = () => {
    setTurn(prev => prev + 1);
    
    // reset turn variables
    setP1Locked(false);
    setP2Locked(false);
    setP1AnswerStr('');
    setP2AnswerStr('');
    setP1IsCorrect(null);
    setP2IsCorrect(null);
    setP1HasPlaced(false);
    setP2HasPlaced(false);
    setActivePlacingPlant(null);
    setActivePlacingZombie(null);
    setCliInputText('');
    setCliError(null);

    // reset turn-based answering state
    setAnsweringTeam('PLANTS');

    // trigger parent callback to load next trivia question
    onNext();
    setPhase('ANSWER_PHASE');
  };

  const placePlant = (type: 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6', laneNum: number, cellNum: number): boolean => {
    let cost = 1;
    let pMaxHP = 1;
    switch (type) {
      case 'P1': cost = 1; pMaxHP = 1; break;
      case 'P2': cost = 2; pMaxHP = 1; break;
      case 'P3': cost = 2; pMaxHP = 6; break;
      case 'P4': cost = 1; pMaxHP = 2; break;
      case 'P5': cost = 3; pMaxHP = 2; break;
      case 'P6': cost = 1; pMaxHP = 1; break;
    }
    
    if (plantsPoints < cost) {
      setCliError(`Bạn không đủ điểm đúng tích luỹ! Trồng ${type} cần ${cost}đ, hiện tại bạn chỉ có ${plantsPoints}đ.`);
      return false;
    }

    if (cellNum > 5) {
      setCliError("Học sĩ Phe Cây chỉ được phép đặt cây từ Ô 1 đến Ô 5!");
      return false;
    }
    
    const exists = plants.some(p => p.lane === laneNum && p.cell === cellNum);
    if (exists) {
      setCliError(`Ô ${cellNum} tại Làn ${laneNum} đã có thực thể sinh sống!`);
      return false;
    }

    const newPlant: Plant = {
      id: `plant-${Date.now()}`,
      lane: laneNum,
      cell: cellNum,
      type: type,
      hp: pMaxHP,
      maxHp: pMaxHP
    };

    setPlants(prev => [...prev, newPlant]);
    setPlantsPoints(prev => prev - cost);
    setP1HasPlaced(true);
    playSynthSound('spawn');
    setCliError(null);
    return true;
  };

  const placeZombie = (type: 'Z1' | 'Z2' | 'Z3' | 'Z4' | 'Z5' | 'Z6', laneNum: number): boolean => {
    let cost = 1;
    let zMaxHP = 4;
    let zSpeed = 1;

    switch (type) {
      case 'Z1': cost = 1; zMaxHP = 4; zSpeed = 1; break;
      case 'Z2': cost = 2; zMaxHP = 8; zSpeed = 1; break;
      case 'Z3': cost = 2; zMaxHP = 4; zSpeed = 2; break;
      case 'Z4': cost = 2; zMaxHP = 6; zSpeed = 1; break;
      case 'Z5': cost = 3; zMaxHP = 12; zSpeed = 1; break;
      case 'Z6': cost = 2; zMaxHP = 4; zSpeed = 1; break;
    }

    if (zombiesPoints < cost) {
      setCliError(`Bạn không đủ điểm đúng tích luỹ! Triệu hồi ${type} cần ${cost}đ, hiện tại bạn chỉ có ${zombiesPoints}đ.`);
      return false;
    }

    const newZombie: Zombie = {
      id: `zombie-${Date.now()}`,
      lane: laneNum,
      cell: 10,
      type: type,
      hp: zMaxHP,
      maxHp: zMaxHP,
      speed: zSpeed,
      isSlowed: false,
      nextTurnFrozen: false
    };

    setZombies(prev => [...prev, newZombie]);
    setZombiesPoints(prev => prev - cost);
    setP2HasPlaced(true);
    playSynthSound('spawn');
    setCliError(null);
    return true;
  };

  // Placement action handlers for Board clicks
  const handleCellClick = (laneNum: number, cellNum: number) => {
    if (phase !== 'PLACEMENT_PHASE') return;

    if (activePlacingPlant) {
      const ok = placePlant(activePlacingPlant, laneNum, cellNum);
      if (ok) {
        setActivePlacingPlant(null);
      }
    } else if (activePlacingZombie) {
      const ok = placeZombie(activePlacingZombie, laneNum);
      if (ok) {
        setActivePlacingZombie(null);
      }
    }
  };

  // Shovel mechanism to clear custom plants
  const handleShovelPlant = (pId: string) => {
    setPlants(prev => prev.filter(p => p.id !== pId));
    playSynthSound('shove');
  };

  // Helper to trigger computer actions for PvE mode automatically during answering and placement phase
  useEffect(() => {
    // 1. Auto-submit answers for CPU in ANSWER_PHASE
    if (phase === 'ANSWER_PHASE') {
      if (gameModeType === 'pve_zombie' && answeringTeam === 'PLANTS' && !p1Locked) {
        const timer = setTimeout(() => {
          handleP1AnswerSubmit('A'); // CPU chooses choice key
        }, 1200);
        return () => clearTimeout(timer);
      }
      if (gameModeType === 'pve_plant' && answeringTeam === 'ZOMBIES' && !p2Locked) {
        const timer = setTimeout(() => {
          handleP2AnswerSubmit('A'); // CPU Zombie submits
        }, 1200);
        return () => clearTimeout(timer);
      }
    }

    // 2. Auto-shop placement for CPU in PLACEMENT_PHASE
    if (phase === 'PLACEMENT_PHASE') {
      if (gameModeType === 'pve_plant' && zombiesPoints > 0) {
        // Computer is Zombies, spends its accumulated zombiesPoints!
        let currentPoints = zombiesPoints;
        const newZombies: Zombie[] = [];
        let limit = 0;

        while (currentPoints > 0 && limit < 5) {
          limit++;
          let selectedType: 'Z1' | 'Z2' | 'Z3' | 'Z4' | 'Z5' | 'Z6' = 'Z1';
          let cost = 1;

          if (currentPoints >= 3) {
            const types: Array<'Z1' | 'Z2' | 'Z3' | 'Z4' | 'Z5' | 'Z6'> = ['Z1', 'Z2', 'Z3', 'Z4', 'Z5', 'Z6'];
            selectedType = types[Math.floor(Math.random() * types.length)];
          } else if (currentPoints >= 2) {
            const types: Array<'Z1' | 'Z2' | 'Z3' | 'Z4' | 'Z6'> = ['Z1', 'Z2', 'Z3', 'Z4', 'Z6'];
            selectedType = types[Math.floor(Math.random() * types.length)];
          } else {
            selectedType = 'Z1';
          }

          let zMaxHP = 4;
          let zSpeed = 1;
          switch (selectedType) {
            case 'Z1': cost = 1; zMaxHP = 4; zSpeed = 1; break;
            case 'Z2': cost = 2; zMaxHP = 8; zSpeed = 1; break;
            case 'Z3': cost = 2; zMaxHP = 4; zSpeed = 2; break;
            case 'Z4': cost = 2; zMaxHP = 6; zSpeed = 1; break;
            case 'Z5': cost = 3; zMaxHP = 12; zSpeed = 1; break;
            case 'Z6': cost = 2; zMaxHP = 4; zSpeed = 1; break;
          }

          if (currentPoints < cost) {
            selectedType = 'Z1';
            cost = 1;
            zMaxHP = 4;
            zSpeed = 1;
          }

          const rLane = Math.floor(Math.random() * 5) + 1;

          newZombies.push({
            id: `zombie-cpu-${Date.now()}-${limit}`,
            lane: rLane,
            cell: 10,
            type: selectedType,
            hp: zMaxHP,
            maxHp: zMaxHP,
            speed: zSpeed,
            isSlowed: false,
            nextTurnFrozen: false
          });

          currentPoints -= cost;
        }

        if (newZombies.length > 0) {
          setZombies(prev => [...prev, ...newZombies]);
        }
        setZombiesPoints(currentPoints);
        setP2HasPlaced(true);
      }

      if (gameModeType === 'pve_zombie' && plantsPoints > 0) {
        // Computer is Plants, spends its accumulated plantsPoints!
        let currentPoints = plantsPoints;
        const newPlants: Plant[] = [];
        let limit = 0;

        while (currentPoints > 0 && limit < 5) {
          limit++;
          let selectedType: 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6' = 'P1';
          let cost = 1;

          // Select wider types of plants if points available
          if (currentPoints >= 3) {
            const types: Array<'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6'> = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'];
            selectedType = types[Math.floor(Math.random() * types.length)];
          } else if (currentPoints >= 2) {
            const types: Array<'P1' | 'P2' | 'P3' | 'P4' | 'P6'> = ['P1', 'P2', 'P3', 'P4', 'P6'];
            selectedType = types[Math.floor(Math.random() * types.length)];
          } else {
            const types: Array<'P1' | 'P4' | 'P6'> = ['P1', 'P4', 'P6'];
            selectedType = types[Math.floor(Math.random() * types.length)];
          }

          let pMaxHP = 1;
          switch (selectedType) {
            case 'P1': cost = 1; pMaxHP = 1; break;
            case 'P2': cost = 2; pMaxHP = 1; break;
            case 'P3': cost = 2; pMaxHP = 6; break;
            case 'P4': cost = 1; pMaxHP = 2; break;
            case 'P5': cost = 3; pMaxHP = 2; break;
            case 'P6': cost = 1; pMaxHP = 1; break;
          }

          if (currentPoints < cost) {
            selectedType = 'P1';
            cost = 1;
            pMaxHP = 1;
          }

          // find empty spot in columns 1-5
          let found = false;
          let spotLimit = 0;
          while (!found && spotLimit < 25) {
            spotLimit++;
            const rLane = Math.floor(Math.random() * 5) + 1;
            const rCell = Math.floor(Math.random() * 5) + 1;
            const occupied = plants.some(p => p.lane === rLane && p.cell === rCell) ||
                             newPlants.some(p => p.lane === rLane && p.cell === rCell);
            if (!occupied) {
              newPlants.push({
                id: `plant-cpu-${Date.now()}-${limit}`,
                lane: rLane,
                cell: rCell,
                type: selectedType,
                hp: pMaxHP,
                maxHp: pMaxHP
              });
              found = true;
            }
          }

          currentPoints -= cost;
        }

        if (newPlants.length > 0) {
          setPlants(prev => [...prev, ...newPlants]);
        }
        setPlantsPoints(currentPoints);
        setP1HasPlaced(true);
      }
    }
  }, [phase, answeringTeam, gameModeType, p1Locked, p2Locked, plantsPoints, zombiesPoints]);

  return (
    <div className="flex flex-col gap-5 w-full max-w-7xl mx-auto p-5 md:p-8 bg-[#02050e]/95 backdrop-blur-3xl rounded-[36px] border border-cyan-500/20 shadow-[0_0_120px_rgba(6,182,212,0.18)] relative overflow-hidden text-slate-100 font-sans">
      
      {/* HUD Scanner Horizontal laser scan line */}
      <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-500 to-transparent opacity-60 animate-pulse pointer-events-none" />
      
      {/* Cybernetic Grid & Organic Glare Background Effects */}
      <div className="absolute inset-0 bg-radial-grid opacity-10 pointer-events-none" />
      <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-emerald-500/10 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-rose-500/10 blur-[120px] rounded-full pointer-events-none" />

      {/* TACTICAL HOLOPLOT HEADER PANEL */}
      <div className="relative z-10 bg-gradient-to-b from-cyan-950/25 to-[#050f24]/50 border border-cyan-800/25 p-3 rounded-[16px] shadow-[inset_0_1px_3px_rgba(34,211,238,0.1)] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div className="flex items-center gap-2.5">
          <div className="hidden sm:flex p-1.5 rounded-lg bg-gradient-to-br from-cyan-500/20 to-teal-500/10 border border-cyan-400/20 text-cyan-400 shadow-[0_0_6px_rgba(34,211,238,0.1)] shrink-0">
            <Swords className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
              <span className="px-1.5 py-0.5 bg-cyan-500/10 text-[7px] text-cyan-300 border border-cyan-500/20 rounded-full font-black tracking-widest uppercase flex items-center gap-1 shrink-0">
                <span className="w-1 h-1 rounded-full bg-cyan-400 animate-ping" />
                TACTICAL MATRIX DECIPHER V2.0
              </span>
              <span className="text-[7.5px] bg-rose-500/10 border border-rose-500/20 px-1 py-0.5 text-rose-450 rounded-full font-bold">
                Lớp {grade}
              </span>
            </div>
            <h2 className="text-[11px] sm:text-xs font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-emerald-300 to-rose-400 uppercase tracking-widest leading-none">
              MATH vs ZOMBIES: BẠN ĐỒNG MẬT MÃ
            </h2>
          </div>
        </div>

        {/* Console Deck Options Switcher */}
        <div className="flex flex-wrap items-center gap-1.5 bg-[#020714]/85 p-1 rounded-xl border border-cyan-950/70 w-full sm:w-auto self-stretch sm:self-auto justify-between sm:justify-end">
          <div className="grid grid-cols-3 gap-0.5 w-auto">
            <button
              onClick={() => {
                setGameModeType('pvp');
                advanceToNextTurn();
              }}
              className={`px-2 py-1 rounded-lg text-[9.5px] font-black tracking-wide transition-all flex items-center justify-center gap-1 cursor-pointer ${
                gameModeType === 'pvp' 
                  ? 'bg-cyan-500 text-slate-900 font-bold shadow-[0_0_8px_rgba(6,182,212,0.35)] border-transparent' 
                  : 'text-slate-400 hover:text-white bg-transparent hover:bg-slate-900/45'
              }`}
            >
              <User className="w-3 h-3" />
              1v1 PvP
            </button>
            
            <button
              onClick={() => {
                setGameModeType('pve_plant');
                advanceToNextTurn();
              }}
              className={`px-2 py-1 rounded-lg text-[9.5px] font-black tracking-wide transition-all flex items-center justify-center gap-1 cursor-pointer ${
                gameModeType === 'pve_plant' 
                  ? 'bg-emerald-500 text-slate-900 font-bold shadow-[0_0_8px_rgba(16,185,129,0.35)] border-transparent' 
                  : 'text-slate-400 hover:text-white bg-transparent hover:bg-slate-900/45'
              }`}
            >
              <Cpu className="w-3 h-3" />
              Chơi Cây
            </button>

            <button
              onClick={() => {
                setGameModeType('pve_zombie');
                advanceToNextTurn();
              }}
              className={`px-2 py-1 rounded-lg text-[9.5px] font-black tracking-wide transition-all flex items-center justify-center gap-1 cursor-pointer ${
                gameModeType === 'pve_zombie' 
                  ? 'bg-rose-500 text-slate-900 font-bold shadow-[0_0_8px_rgba(244,63,94,0.35)] border-transparent' 
                  : 'text-slate-400 hover:text-white bg-transparent hover:bg-slate-900/45'
              }`}
            >
              <Cpu className="w-3 h-3" />
              Zombie
            </button>
          </div>
          
          <div className="flex gap-1">
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className={`p-1 w-7 h-7 rounded-lg transition-all cursor-pointer flex items-center justify-center ${
                soundEnabled ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30' : 'bg-slate-950 hover:bg-slate-900 text-slate-500'
              }`}
              title={soundEnabled ? "Tắt âm thanh" : "Bật âm thanh"}
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>

            <button
              onClick={() => setShowQuickConfig(!showQuickConfig)}
              className={`p-1 px-2 h-7 rounded-lg transition-all cursor-pointer flex items-center gap-1 border ${
                showQuickConfig 
                  ? 'bg-pink-500 text-slate-950 border-pink-400 shadow-[0_0_10px_rgba(236,72,153,0.3)] font-bold' 
                  : 'bg-[#040b1e] text-pink-450 border-pink-500/10 hover:border-pink-400/45 hover:text-pink-300'
              }`}
              title="Đổi Khối Lớp, Độ khó, Chủ đề và sinh lại đề AI"
            >
              <Settings className="w-3.5 h-3.5" />
              <span className="text-[8.5px] font-black hidden sm:inline">CHỦ ĐỀ</span>
            </button>
          </div>
        </div>
      </div>

      {/* QUICK ACADEMICS CONFIG DRAWER */}
      <AnimatePresence>
        {showQuickConfig && (
          <motion.div
            initial={{ opacity: 0, y: -20, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -20, height: 0 }}
            className="overflow-hidden bg-[#03091c]/95 border-x border-b border-pink-500/30 rounded-3xl p-5 relative z-20 flex flex-col gap-5 text-white shadow-3xl"
          >
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 border-b border-indigo-950 pb-3">
              <div>
                <h3 className="text-xs uppercase font-black text-pink-400 tracking-wider flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-pink-500 animate-pulse" />
                  KHOA HỌC THIẾT KẾ GIÁO ÁN TOÁN HỌC TRỰC TUYẾN
                </h3>
                <p className="text-[10px] text-slate-400">
                  Điều chỉnh cấp học, thử thách và độ phức tạp bài toán nhanh chóng mà không làm gián đoạn tiến trình.
                </p>
              </div>
              <button 
                onClick={() => setShowQuickConfig(false)}
                className="text-[10px] uppercase font-black px-3 py-1.5 bg-slate-900 hover:bg-slate-850 text-slate-400 hover:text-white rounded-lg border border-slate-800"
              >
                Đóng bảng
              </button>
            </div>

            {configError && (
              <div className="bg-rose-500/10 border border-rose-500/25 p-3 rounded-xl flex items-center gap-2 text-rose-450 text-xs font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{configError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
              {/* Grade select sector */}
              <div className="flex flex-col gap-2">
                <label className="text-[9.5px] text-slate-400 font-black uppercase tracking-wider">CẤP KHỐI LỚP:</label>
                <div className="grid grid-cols-4 gap-1">
                  {["3", "4", "5", "6", "7", "8", "9"].map((gOption) => (
                    <button
                      key={gOption}
                      type="button"
                      onClick={() => setGrade && setGrade(gOption)}
                      className={`py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                        grade === gOption
                          ? 'bg-cyan-500 text-slate-950 font-black shadow-[0_0_10px_rgba(6,182,212,0.3)]'
                          : 'bg-[#040e24] border border-cyan-950/20 text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
                      }`}
                    >
                      Lớp {gOption}
                    </button>
                  ))}
                </div>
              </div>

              {/* Difficulty set sector */}
              <div className="flex flex-col gap-2">
                <label className="text-[9.5px] text-slate-400 font-black uppercase tracking-wider">HẠNG NĂNG LỰC TOÁN MỨC ĐỘ:</label>
                <div className="grid grid-cols-3 gap-1">
                  {[
                    { key: 'easy', label: 'Dễ' },
                    { key: 'medium', label: 'Vừa' },
                    { key: 'hard', label: 'Khó' }
                  ].map((dOption) => (
                    <button
                      key={dOption.key}
                      type="button"
                      onClick={() => setDifficulty && setDifficulty(dOption.key)}
                      className={`py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                        difficulty === dOption.key
                          ? 'bg-amber-500 text-slate-950 font-black shadow-[0_0_10px_rgba(245,158,11,0.3)]'
                          : 'bg-[#040e24] border border-cyan-950/20 text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
                      }`}
                    >
                      {dOption.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Learning library source set */}
              <div className="flex flex-col gap-2">
                <label className="text-[9.5px] text-slate-400 font-black uppercase tracking-wider">CỔNG DỮ LIỆU ĐỀ THI:</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { key: 'static', label: 'Sách giáo khoa' },
                    { key: 'ai', label: 'Trọng tài AI' }
                  ].map((srcOption) => (
                    <button
                      key={srcOption.key}
                      type="button"
                      onClick={() => setQuestionSource && setQuestionSource(srcOption.key)}
                      className={`py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                        questionSource === srcOption.key
                          ? 'bg-indigo-500 text-white font-black shadow-[0_0_10px_rgba(99,102,241,0.3)]'
                          : 'bg-[#040e24] border border-cyan-950/20 text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
                      }`}
                    >
                      {srcOption.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Subject topic filter */}
              <div className="flex flex-col gap-2">
                <label className="text-[9.5px] text-slate-400 font-black uppercase tracking-wider">LỰA CHỌN CHỦ ĐỀ:</label>
                {questionSource === 'ai' ? (
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      className="flex-1 px-3 py-2 bg-[#040e24] border border-cyan-950 text-xs font-bold text-slate-200 rounded-xl focus:outline-none focus:border-cyan-500"
                      value={aiCustomTopic || ""}
                      onChange={(e) => setAiCustomTopic && setAiCustomTopic(e.target.value)}
                      placeholder="Nhập: phân số, số mũ..."
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (!generateQuestionsWithAI) return;
                        setConfigError(null);
                        try {
                          await generateQuestionsWithAI('zombie');
                        } catch (err: any) {
                          setConfigError(err?.message || "Lỗi nảy sinh khi tạo đề AI");
                        }
                      }}
                      disabled={genLoading}
                      className="px-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:brightness-110 text-slate-950 font-black rounded-xl text-[11px] flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {genLoading ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Mở khóa AI</span>
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  <select
                    className="w-full px-3 py-2 bg-[#040e24] border border-cyan-950 text-xs font-bold text-slate-250 rounded-xl focus:outline-none focus:border-cyan-500 cursor-pointer"
                    value={topic || ""}
                    onChange={(e) => setTopic && setTopic(e.target.value)}
                  >
                    {[
                      "Phép cộng phân số",
                      "Phép trừ phân số",
                      "Nhân chia phân số",
                      "Quy đồng mẫu số",
                      "Bảng nhân chia số tự nhiên",
                      "Số học cơ bản",
                      "Hỗn số và số thập phân",
                      "Toán đố có lời văn"
                    ].map((topItem) => (
                      <option key={topItem} value={topItem} className="bg-[#03091c] text-white font-sans">
                        {topItem}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div className="text-[10px] text-slate-400 bg-slate-950/50 p-3 rounded-2xl border border-indigo-950/60 font-semibold flex flex-wrap gap-2 items-center">
              <span className="text-[8px] font-black px-2 py-0.5 bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 rounded-md">PHÂN MỀM THIẾT LẬP HOÀN CHỈNH</span>
              <span>
                Cấp lớp: <strong className="text-white">Lớp {grade}</strong> • Mức: <strong className="text-amber-400">{difficulty === 'easy' ? 'Dễ' : difficulty === 'hard' ? 'Khó' : 'Trung bình'}</strong> • Chủ đề: <strong className="text-cyan-400">{questionSource === 'ai' ? (aiCustomTopic || "Định lý tự do") : topic}</strong> • Học kịch bản: <strong className="text-pink-400">{questionSource === 'ai' ? 'Trí tuệ nhân tạo' : 'Hệ thống thiết kế sẵn'}</strong>
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Grid layouts: LHS contains interactive 3D board, RHS contains question and action input panels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: HOLOPLOT BATTLEFIELD MATRIX V2 (lg:col-span-8) */}
        <div className="lg:col-span-8 flex flex-col gap-5">
          
          {/* Tactical Indicator Ribbon */}
          <div className="flex flex-wrap justify-between items-center bg-[#03091c]/80 p-2.5 px-3.5 rounded-xl border border-cyan-500/20 shadow-[0_0_10px_rgba(6,182,212,0.05)] gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping shrink-0" />
              <span className="text-[10px] md:text-xs font-black tracking-widest text-cyan-400 uppercase">
                TIẾN TRÌNH CHIẾN TRƯỜNG LƯỢT: <span className="font-mono text-white text-xs bg-cyan-950/60 px-1.5 py-0.5 rounded border border-cyan-800/40">{turn}</span>
              </span>
            </div>
            
            <div className="flex gap-1.5">
              <span className="px-2 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-450 font-black text-[10px] uppercase border border-emerald-500/20 shadow-[inset_0_1px_3px_rgba(16,185,129,0.1)] flex items-center gap-1">
                <span className="w-1 h-1 rounded-full bg-emerald-400" />
                VƯỜN CÂY: {plants.length} Đơn Vị
              </span>
              <span className="px-2 py-0.5 rounded-lg bg-rose-500/10 text-rose-400 font-black text-[10px] uppercase border border-rose-500/20 shadow-[inset_0_1px_3px_rgba(244,63,94,0.1)] flex items-center gap-1">
                <span className="w-1 h-1 rounded-full bg-rose-500 animate-pulse" />
                THÂY MA: {zombies.length} Đơn Vị
              </span>
            </div>
          </div>

          {/* Interactive grid container representing lanes */}
          <div className="bg-[#010411]/90 backdrop-blur-md rounded-[32px] p-5 md:p-6 border border-cyan-500/15 shadow-3xl overflow-x-auto relative">
            <div className="absolute inset-0 bg-grid-pattern opacity-[0.03] pointer-events-none" />
            
            <div className="min-w-[800px] relative z-10">
              
              {/* Row header cell labels (1 to 10) - styled as real board tactical sectors */}
              <div className="grid grid-cols-10 gap-2 mb-3.5 px-0.5 text-center font-mono text-[9px] font-extrabold text-slate-500 select-none">
                {Array.from({ length: 10 }).map((_, idx) => {
                  const isPlantSide = idx < 5;
                  return (
                    <div 
                      key={idx} 
                      className={`py-1.5 rounded-xl border transition-all ${
                        isPlantSide 
                          ? "text-cyan-400 bg-cyan-950/10 border-cyan-500/10 shadow-[0_0_8px_rgba(6,182,212,0.04)] font-black" 
                          : "text-rose-450 bg-rose-950/10 border-rose-550/10 shadow-[0_0_8px_rgba(244,63,94,0.04)] font-black"
                      }`}
                    >
                      Khu {idx + 1}
                      <span className="block text-[6.5px] opacity-70 font-black tracking-widest mt-0.5 uppercase">
                        {isPlantSide ? '🌻 CÂY' : '🧟 QUYẾT CHIẾN'}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* 5 lanes representing pathways */}
              <div className="flex flex-col gap-3.5">
                {Array.from({ length: 5 }).map((_, laneIdx) => {
                  const laneNum = laneIdx + 1;
                  return (
                    <div 
                      key={laneNum} 
                      className="grid grid-cols-10 gap-2 items-center bg-[#03091e]/40 p-2.5 rounded-2xl border border-cyan-950/30 hover:bg-[#03091e]/80 transition-all relative group shadow-sm"
                    >
                      {/* Lane numbering badge indicator */}
                      <div className="absolute -left-1 top-1/2 -translate-y-1/2 w-4.5 h-6 rounded-r bg-[#091533] border-y border-r border-cyan-500/20 text-cyan-400 flex items-center justify-center font-mono text-[9px] font-black pointer-events-none select-none shadow-[0_0_10px_rgba(6,182,212,0.1)]">
                        L{laneNum}
                      </div>

                      {/* Active flying projectiles on this lane */}
                      {projectiles.filter(p => p.lane === laneNum).map(proj => {
                        const startPct = ((proj.startCell - 0.5) * 10);
                        const endPct = ((proj.endCell - 0.5) * 10);
                        return (
                          <motion.div
                            key={proj.id}
                            initial={{ left: `${startPct}%`, opacity: 1, scale: 0.7 }}
                            animate={{ left: `${endPct}%`, opacity: [1, 1, 0], scale: [0.8, 1.2, 0.4] }}
                            transition={{ duration: 0.85, ease: "easeOut" }}
                            className={`absolute top-1/2 -translate-y-1/2 w-5.5 h-5.5 rounded-full flex items-center justify-center text-xs shadow-lg filter select-none ${
                              proj.type === 'P2' 
                                ? 'bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-505 border border-cyan-100 shadow-[0_0_15px_rgba(34,211,238,0.9)] animate-pulse' 
                                : 'bg-gradient-to-r from-emerald-450 via-green-500 to-emerald-600 border border-emerald-250 shadow-[0_0_15px_rgba(16,185,129,0.7)]'
                            }`}
                            style={{ zIndex: 30 }}
                          >
                            {proj.type === 'P2' ? (
                              <span className="text-[10px] text-white select-none animate-spin-slow">❄️</span>
                            ) : (
                              <span className="text-[8px] text-white">🟢</span>
                            )}
                          </motion.div>
                        );
                      })}

                      {/* Cells representation */}
                      {Array.from({ length: 10 }).map((_, cellIdx) => {
                        const cellNum = cellIdx + 1;
                        const plantObj = plants.find(p => p.lane === laneNum && p.cell === cellNum);
                        const laneZombies = zombies.filter(z => z.lane === laneNum && z.cell === cellNum);

                        const isPlantPlacementCell = cellNum <= 5;
                        const activePlantCost = activePlacingPlant === 'P1' ? 1 : 2;
                        const isP1PlacingEligible = phase === 'PLACEMENT_PHASE' && plantsPoints >= activePlantCost && activePlacingPlant && isPlantPlacementCell;
                        
                        const activeZombieCost = activePlacingZombie === 'Z1' ? 1 : 2;
                        const isP2PlacingEligible = phase === 'PLACEMENT_PHASE' && zombiesPoints >= activeZombieCost && activePlacingZombie && cellNum === 10;

                        // Alternating checkerboard color patterns
                        const isEvenCell = (laneIdx + cellIdx) % 2 === 0;
                        const defaultCellBg = isPlantPlacementCell 
                          ? (isEvenCell ? 'bg-[#031510]/50 border-cyan-950/20' : 'bg-[#051c14]/30 border-cyan-950/15')
                          : (isEvenCell ? 'bg-[#150720]/50 border-rose-950/20' : 'bg-[#1d0a2c]/30 border-rose-950/15');

                        return (
                          <div
                            key={cellNum}
                            onClick={() => handleCellClick(laneNum, cellNum)}
                            className={`aspect-square relative flex flex-col items-center justify-center rounded-xl transition-all border ${
                              plantObj 
                                ? 'bg-gradient-to-b from-[#0e2a22] to-[#041a12] border-emerald-500/30 shadow-xl' 
                                : laneZombies.length > 0 
                                ? 'bg-gradient-to-b from-[#2d0f28] to-[#1c0418] border-rose-500/30 shadow-xl'
                                : defaultCellBg
                            } ${
                              isP1PlacingEligible 
                                ? 'border-dashed border-emerald-400 bg-emerald-500/20 cursor-pointer animate-pulse ring-2 ring-emerald-500/30' 
                                : isP2PlacingEligible 
                                ? 'border-dashed border-rose-450 bg-rose-500/20 cursor-pointer animate-pulse ring-2 ring-rose-550/30' 
                                : 'hover:border-cyan-500/40 hover:scale-[1.03]'
                            }`}
                          >
                            {/* Visual Plant overlay wrapped in highly dynamic 3D depth design */}
                            {plantObj && (
                              <motion.div 
                                initial={{ scale: 0, y: 15 }}
                                animate={{ scale: 1, y: 0 }}
                                className="flex flex-col items-center justify-center text-center w-full h-full relative z-20"
                              >
                                {/* 3D Shadow Base Drop */}
                                <div className="absolute bottom-1 w-11 h-3 bg-black/50 blur-[3px] rounded-full scale-y-[0.3] pointer-events-none" />
                                
                                {/* 3D Cyber Grass mound Pedestal */}
                                <div className="absolute bottom-1 w-11 h-6 bg-gradient-to-b from-emerald-500 to-emerald-800 rounded-full border-t border-emerald-300/40 shadow-[0_4px_12px_rgba(0,0,0,0.6)] flex items-center justify-center transform scale-y-[0.5] overflow-visible pointer-events-none">
                                  <div className="w-8 h-8 rounded-full bg-[#02091c] border border-emerald-900 translate-y-[2px]" />
                                </div>

                                {/* Floating Breathing Character Graphic */}
                                <motion.div
                                  animate={{
                                    y: [2, -6, 2],
                                    rotateY: [0, 4, 0],
                                    scale: [1, 1.05, 1]
                                  }}
                                  transition={{
                                    duration: 2.6 + (Math.random() * 0.4),
                                    repeat: Infinity,
                                    ease: "easeInOut"
                                  }}
                                  className="z-10 flex flex-col items-center select-none"
                                >
                                  {/* Holographic Glowing Ring under the specific plant */}
                                  <div className={`absolute -bottom-1.5 w-10 h-10 rounded-full border-2 ${
                                    plantObj.type === 'P2' 
                                      ? 'border-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.6)] animate-pulse' 
                                      : plantObj.type === 'P3'
                                      ? 'border-amber-500 shadow-[0_0_12px_rgba(245,158,11,0.5)]'
                                      : 'border-green-400 shadow-[0_0_12px_rgba(34,197,94,0.6)]'
                                  } transform scale-y-[0.3] -rotate-[5deg] pointer-events-none`} />

                                  <span className={`text-3xl md:text-4xl filter drop-shadow-[0_10px_10px_rgba(0,0,0,0.7)] ${
                                    plantObj.type === 'P2' ? 'animate-pulse' : ''
                                  } flex items-center justify-center`}>
                                    <PlantImage 
                                      type={plantObj.type} 
                                      className="w-11 h-11 filter drop-shadow-[0_4px_6px_rgba(0,0,0,0.5)]" 
                                      alt={plantObj.type === 'P1' ? 'Đậu thường' : plantObj.type === 'P2' ? 'Đậu băng' : 'Tường chắn'} 
                                    />
                                  </span>
                                </motion.div>
                                
                                {/* Label badge & HP meter */}
                                <div className="absolute top-1 left-1.5 scale-90 bg-slate-950/90 text-white border border-slate-850 px-1 rounded text-[7px] font-black font-mono">
                                  {plantObj.type}
                                </div>

                                <div className="absolute bottom-1 px-1.5 py-0.5 rounded-md bg-slate-950/95 border border-emerald-555/40 text-emerald-350 font-mono font-bold text-[8px] flex items-center gap-0.5 shadow-md">
                                  <Heart className="w-2.5 h-2.5 text-rose-500 fill-rose-500" />
                                  <span>{plantObj.hp}</span>
                                </div>

                                {/* Custom Shovel button */}
                                {phase === 'PLACEMENT_PHASE' && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleShovelPlant(plantObj.id);
                                    }}
                                    className="absolute -top-1 -right-1 p-0.5 bg-rose-950 hover:bg-rose-850 text-rose-400 rounded cursor-pointer scale-75 opacity-90 transition-opacity hover:rotate-12 hover:scale-105"
                                    title="Thu hồi cây giải phóng ô đất"
                                  >
                                    <Trash2 className="w-2.5 h-2.5" />
                                  </button>
                                )}
                              </motion.div>
                            )}

                            {/* Visual Zombie overlay wrapped in highly dynamic 3D depth design */}
                            {laneZombies.length > 0 && (
                              <motion.div 
                                initial={{ scale: 0, y: 15 }}
                                animate={{ scale: 1, y: 0 }}
                                className="flex flex-col items-center justify-center w-full h-full relative z-20"
                              >
                                {/* 3D Shadow Base Drop */}
                                <div className="absolute bottom-1 w-11 h-3 bg-black/60 blur-[3px] rounded-full scale-y-[0.3] pointer-events-none" />
                                
                                {/* 3D Creepy Gravel/Cemetery dirt mound Pedestal */}
                                <div className="absolute bottom-1 w-11 h-6 bg-gradient-to-b from-purple-800 to-slate-950 rounded-full border-t border-purple-500/30 shadow-[0_4px_12px_rgba(0,0,0,0.75)] flex items-center justify-center transform scale-y-[0.5] overflow-visible pointer-events-none">
                                  <div className="w-8 h-8 rounded-full bg-[#020516] border border-purple-950 translate-y-[2px]" />
                                </div>

                                {/* Floating Breathing Character Graphic */}
                                <motion.div
                                  animate={{
                                    y: [2, -5, 2],
                                    rotateZ: [-1.5, 1.5, -1.5],
                                    scale: [1, 1.03, 1]
                                  }}
                                  transition={{
                                    duration: 2.8 + (Math.random() * 0.4),
                                    repeat: Infinity,
                                    ease: "easeInOut"
                                  }}
                                  className="z-10 flex flex-col items-center select-none"
                                >
                                  {/* Cybernetic Toxic Underglow light circle */}
                                  <div className={`absolute -bottom-1.5 w-10 h-10 rounded-full border-2 ${
                                    laneZombies[0].isSlowed 
                                      ? 'border-sky-400 shadow-[0_0_12px_rgba(14,165,233,0.5)] animate-pulse' 
                                      : laneZombies[0].type === 'Z3' || (laneZombies[0].type === 'Z4' && laneZombies[0].hp <= 3)
                                      ? 'border-orange-550 shadow-[0_0_12px_rgba(249,115,22,0.5)]'
                                      : laneZombies[0].type === 'Z5'
                                      ? 'border-amber-500 shadow-[0_0_12px_rgba(217,119,6,0.5)]'
                                      : 'border-purple-400 shadow-[0_0_12px_rgba(168,85,247,0.5)]'
                                  } transform scale-y-[0.3] -rotate-[5deg] pointer-events-none`} />

                                  <span className={`text-3xl md:text-4xl filter drop-shadow-[0_10px_10px_rgba(0,0,0,0.7)] ${
                                    laneZombies[0].isSlowed ? 'text-sky-305 filter hue-rotate-[160deg] brightness-125 saturate-125' : ''
                                  }`}>
                                    {laneZombies[0].type === 'Z1' ? '🧟' : 
                                     laneZombies[0].type === 'Z2' ? '🪖' : 
                                     laneZombies[0].type === 'Z3' ? '🏃' : 
                                     laneZombies[0].type === 'Z4' ? (laneZombies[0].hp <= 3 ? '🤬' : '📰') : 
                                     laneZombies[0].type === 'Z5' ? '🛢️' : '🎈'}
                                  </span>

                                  {/* Speed trails for Athletic Runner Zombie (Z3) or Enraged Newspaper Zombie Z4 */}
                                  {(laneZombies[0].type === 'Z3' || (laneZombies[0].type === 'Z4' && laneZombies[0].hp <= 3)) && (
                                    <div className="absolute right-[-6px] top-1/4 flex flex-col gap-0.5 opacity-70 pointer-events-none font-black text-orange-500 text-[8px]">
                                      ⚡
                                    </div>
                                  )}
                                </motion.div>
                                
                                {/* Label badge & HP meter */}
                                <div className="absolute top-1 left-1.5 scale-90 bg-slate-950/90 text-white border border-slate-850 px-1 rounded text-[7px] font-black font-mono">
                                  {laneZombies[0].type}
                                </div>

                                <div className="absolute bottom-1 px-1.5 py-0.5 rounded-md bg-slate-950/95 border border-rose-500/20 text-rose-350 font-mono font-bold text-[8px] flex items-center gap-0.5 shadow-md">
                                  <Heart className="w-2.5 h-2.5 text-rose-500 fill-rose-500" />
                                  <span>{laneZombies[0].hp}</span>
                                </div>
                                
                                {laneZombies[0].isSlowed && (
                                  <div className="absolute -top-1.5 -right-1 leading-none text-[8px] bg-sky-500 text-slate-950 px-1 py-0.5 rounded font-black scale-90 uppercase">
                                    BĂNG
                                  </div>
                                )}

                                {/* Number of zombies indicator if multiple occupy same slot */}
                                {laneZombies.length > 1 && (
                                  <div className="absolute top-0 right-0 w-4 h-4 bg-red-600 border border-red-500 text-white text-[9px] font-black rounded-full flex items-center justify-center">
                                    +{laneZombies.length - 1}
                                  </div>
                                )}
                              </motion.div>
                            )}

                            {/* Empty territory dotted icon fallback */}
                            {!plantObj && laneZombies.length === 0 && (
                              <span className="text-[10px] font-bold font-mono text-slate-700/40 select-none hover:text-slate-500 transition-colors pointer-events-none">+</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>

            </div>
          </div>

          {/* Compact Tabbed Auxiliary Support Panel (Cẩm Nang & Bản Đồ Radar) */}
          <div className="bg-[#030717]/95 border border-cyan-500/15 rounded-3xl flex flex-col overflow-hidden shadow-2xl">
            {/* Tab Headers */}
            <div className="flex border-b border-cyan-950/60 bg-[#02050f]/80 p-1.5">
              <button
                type="button"
                onClick={() => setActiveAuxTab('guide')}
                className={`flex-1 py-2 px-4 rounded-xl text-[11px] font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer uppercase ${
                  activeAuxTab === 'guide'
                    ? 'bg-cyan-500 text-slate-950 font-black shadow-[0_0_10px_rgba(6,182,212,0.25)]'
                    : 'text-slate-450 hover:text-slate-200 hover:bg-slate-900/50'
                }`}
              >
                📔 Cổng Tra Cứu Cẩm Nang Binh Chủng
              </button>
              <button
                type="button"
                onClick={() => setActiveAuxTab('ascii')}
                className={`flex-1 py-2 px-4 rounded-xl text-[11px] font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer uppercase ${
                  activeAuxTab === 'ascii'
                    ? 'bg-emerald-500 text-slate-950 font-black shadow-[0_0_10px_rgba(16,185,129,0.25)]'
                    : 'text-slate-450 hover:text-slate-200 hover:bg-slate-900/50'
                }`}
              >
                📟 Sơ Đồ Quét Radar Toàn Cảnh
              </button>
            </div>

            {/* Tab Content Area: strictly restricted height to prevent window overflow */}
            <div className="p-4 max-h-[190px] overflow-y-auto">
              {activeAuxTab === 'guide' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[11px] text-slate-300">
                  <div className="bg-[#041221]/50 p-3 rounded-2xl border border-cyan-950/40">
                    <p className="text-emerald-400 font-black mb-2 text-xs uppercase tracking-wider flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      QUÂN ĐỘI LÁ CHẮN XANH (PLANTS):
                    </p>
                    <ul className="space-y-2 flex flex-col">
                      <li className="flex items-center gap-1.5">
                        <PlantImage type="P1" className="w-5 h-5 shrink-0" alt="Đậu thường" />
                        <span><strong>[P1] Đậu Thường:</strong> HP 1. Dame 1/lượt (Giá: 1đ)</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <PlantImage type="P2" className="w-5 h-5 shrink-0" alt="Đậu băng" />
                        <span><strong>[P2] Đậu Băng:</strong> HP 1. Dame 1 + Giảm tốc (Giá: 2đ)</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <PlantImage type="P3" className="w-5 h-5 shrink-0" alt="Củ cải tường" />
                        <span><strong>[P3] Tường Đá:</strong> HP 6 bò tót siêu phòng ngự (Giá: 2đ)</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <PlantImage type="P4" className="w-5 h-5 shrink-0" alt="Hướng dương" />
                        <span><strong>[P4] Hướng Dương:</strong> HP 2. Cộng +1 năng lượng/lượt (Giá: 1đ)</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <PlantImage type="P5" className="w-5 h-5 shrink-0" alt="Đậu 2 nòng" />
                        <span><strong>[P5] Song Phát:</strong> HP 2. Bắn kép 2 Dame cực mạnh (Giá: 3đ)</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <PlantImage type="P6" className="w-5 h-5 shrink-0" alt="Mìn" />
                        <span><strong>[P6] Mìn Khoai:</strong> Kích hoạt nổ 10 Dame phạm vi cực rộng (Giá: 1đ)</span>
                      </li>
                    </ul>
                  </div>
                  
                  <div className="bg-[#1c0816]/50 p-3 rounded-2xl border border-rose-955/20">
                    <p className="text-rose-400 font-black mb-2 text-xs uppercase tracking-wider flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-450 animate-pulse" />
                      BINH ĐOÀN THÂY MA VÔ DIỆN (ZOMBIES):
                    </p>
                    <ul className="space-y-1.5 flex flex-col">
                      <li>🧟 <strong>[Z1] Thường:</strong> HP 4. Tốc 1 ô, cắn 1 đơn vị HP. (Giá: 1đ)</li>
                      <li>🪖 <strong>[Z2] Đội Nón Sắt:</strong> Siêu thủ HP 8. Tốc 1, cắn 1. (Giá: 2đ)</li>
                      <li>🏃 <strong>[Z3] Vận Động Viên:</strong> HP 4. Bứt tốc thần sầu 2 ô/lượt. (Giá: 2đ)</li>
                      <li>📰 <strong>[Z4] Đọc Báo:</strong> HP 6. Rách báo (≤ 3 HP) tăng tốc 2 ô cuồng bạo. (Giá: 2đ)</li>
                      <li>🛢️ <strong>[Z5] Thùng Thép:</strong> HP trâu bò 12. Di chuyển lừ đừ 1 ô/lượt. (Giá: 3đ)</li>
                      <li>🎈 <strong>[Z6] Khí Cầu:</strong> Bay hờ qua tuyến phòng thủ tới khi xịt (≤ 2 HP). (Giá: 2đ)</li>
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="font-mono text-xs text-green-400">
                  <pre className="p-3 bg-[#01040f] rounded-2xl border border-green-500/10 overflow-x-auto text-cyan-400 font-mono text-[9.5px] leading-relaxed select-all">
                    {asciiMap}
                  </pre>
                </div>
              )}
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: CYBER COMMAND MATRIX CENTER (lg:col-span-4) */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          
          {/* Active math question panel with sleek high-production card styling */}
          <div className="bg-gradient-to-b from-[#03091e] via-[#040e2d] to-[#01040f] p-6 rounded-[28px] border border-cyan-500/20 shadow-[0_0_40px_rgba(6,182,212,0.1)] relative overflow-hidden">
            <div className="absolute -right-2 -top-2 w-28 h-28 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
            
            <div className="flex items-center justify-between mb-4 relative z-10">
              <span className="px-3 py-1 bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 rounded-xl text-[9px] uppercase font-black tracking-widest flex items-center gap-1.5 shadow-sm">
                <HelpCircle className="w-3.5 h-3.5 text-cyan-400" />
                Mật Mã Trí Tuệ Toán Học
              </span>
              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-amber-500/10 border border-amber-500/20 rounded-full font-mono text-amber-400 text-xs font-black">
                <Clock className="w-3.5 h-3.5 animate-spin-slow text-amber-400" />
                <span>{customQuestionTime}s</span>
              </div>
            </div>

            <h3 className="text-lg md:text-2xl font-black text-white leading-relaxed mb-6 relative z-10 p-0.5">
              {activeQuestionPart.question}
            </h3>

            {/* Answer multiple choice badges - redesigned with tactile interactive glow cards */}
            <div className="grid grid-cols-1 gap-3.5 relative z-10">
              {activeQuestionPart.choices && activeQuestionPart.choices.map((ch, idx) => {
                const label = ['A', 'B', 'C', 'D'][idx];
                
                // Determine selection state
                const isSelectedByP1 = answeringTeam === 'PLANTS' && p1AnswerStr === label;
                const isSelectedByZ2 = answeringTeam === 'ZOMBIES' && p2AnswerStr === label;
                const isSelected = isSelectedByP1 || isSelectedByZ2;
                
                // Interaction checks
                const canClick = (answeringTeam === 'PLANTS' && gameModeType !== 'pve_zombie' && !p1Locked) ||
                                 (answeringTeam === 'ZOMBIES' && gameModeType !== 'pve_plant' && !p2Locked);

                // Selection dispatch
                const handleSelect = () => {
                  if (!canClick) return;
                  if (answeringTeam === 'PLANTS') {
                    setP1AnswerStr(label);
                    playSynthSound('laser');
                    handleP1AnswerSubmit(label);
                  } else {
                    setP2AnswerStr(label);
                    playSynthSound('laser');
                    handleP2AnswerSubmit(label);
                  }
                };

                return (
                  <motion.button
                    key={idx}
                    type="button"
                    disabled={!canClick}
                    onClick={handleSelect}
                    whileHover={canClick ? { scale: 1.01, y: -1 } : {}}
                    whileTap={canClick ? { scale: 0.99 } : {}}
                    className={`p-4 md:p-5 rounded-2xl text-sm md:text-lg font-black flex items-center gap-3.5 shadow-lg border text-left transition-all relative overflow-hidden focus:outline-none ${
                      isSelectedByP1
                        ? 'bg-emerald-500/10 border-emerald-400 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.25)]'
                        : isSelectedByZ2
                        ? 'bg-rose-500/10 border-rose-450 text-rose-300 shadow-[0_0_15px_rgba(244,63,94,0.25)]'
                        : canClick
                        ? 'bg-[#030716] border-cyan-950/40 text-slate-300 hover:border-cyan-500/40 hover:bg-slate-900/40 hover:text-white cursor-pointer'
                        : 'bg-[#01040f] border-slate-950 text-slate-600 cursor-not-allowed'
                    }`}
                  >
                    <span className={`w-8 h-8 font-mono text-sm md:text-base font-black rounded-lg flex items-center justify-center leading-none transition-all shrink-0 ${
                      isSelectedByP1
                        ? 'bg-emerald-500 text-slate-950 shadow-[0_0_8px_rgba(16,185,129,0.4)]'
                        : isSelectedByZ2
                        ? 'bg-rose-500 text-slate-950 shadow-[0_0_8px_rgba(244,63,94,0.4)]'
                        : 'bg-[#050f22] text-slate-500'
                    }`}>
                      {label}
                    </span>
                    <span className="break-words">{ch}</span>
                    
                    {/* Active check indicator dots */}
                    {isSelected && (
                      <span className={`absolute right-3.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full animate-ping ${
                        isSelectedByP1 ? 'bg-emerald-400' : 'bg-rose-400'
                      }`} />
                    )}
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Player Answer Submissions Panel */}
          {phase === 'ANSWER_PHASE' && (
            <div className="bg-[#03091c]/95 border border-cyan-500/15 p-5.5 rounded-[28px] flex flex-col gap-4 shadow-xl">
              <span className="text-xs uppercase font-black tracking-widest text-[#a855f7] flex items-center gap-1.5">
                <Send className="w-4 h-4 text-purple-400" />
                ĐÁP ÁN ĐỐI KHÁNG TUẦN TỰ
              </span>

              {/* Status banner indicating whose turn it is */}
              <div className="flex flex-col gap-2 p-3 bg-[#01030e] rounded-2xl border border-cyan-950/50 select-none">
                <span className="text-[9px] uppercase tracking-wider text-slate-450 font-black">Lượt đối đầu trực diện:</span>
                <div className="flex items-center justify-between">
                  {answeringTeam === 'PLANTS' ? (
                    <span className="px-3.5 py-1 bg-emerald-500/15 border border-emerald-500/25 text-[#10b981] font-black text-[11px] uppercase rounded-xl animate-pulse flex items-center gap-1.5 animate-pulse">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                      PHE CÂY TRẢ LỜI
                    </span>
                  ) : (
                    <span className="px-3.5 py-1 bg-rose-500/15 border border-rose-500/25 text-[#f43f5e] font-black text-[11px] uppercase rounded-xl animate-pulse flex items-center gap-1.5 animate-pulse">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
                      PHE ZOMBIE TRẢ LỜI
                    </span>
                  )}
                  <div className="text-[10px] text-slate-400 flex gap-2 font-black font-mono">
                    <span className="text-emerald-400">🌻 Cây: {plantsPoints}đ</span>
                    <span className="text-rose-400">🧟 Zombie: {zombiesPoints}đ</span>
                  </div>
                </div>
              </div>

               {/* Hot-seat interactive Answer form split layout */}
              <div className="flex flex-col gap-3">
                
                {/* Plants player split widget */}
                {answeringTeam === 'PLANTS' && (
                  <div className="bg-[#01140e]/40 p-4 rounded-2xl border border-emerald-500/10 flex flex-col gap-2">
                    <div className="flex justify-between items-center">
                      <span className="text-emerald-400 font-black text-[11px] uppercase flex items-center gap-1.5 tracking-wide">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        {gameModeType === 'pve_zombie' ? '🤖 PHE CÂY (MÁY CHƠI)' : '🌻 PHE CÂY (BẠN)'}
                      </span>
                      {p1Locked && <span className="text-[8.5px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full font-black">KHÓA</span>}
                    </div>

                    {gameModeType !== 'pve_zombie' ? (
                      <div className="flex gap-2 mt-1.5">
                        {['A', 'B', 'C', 'D'].map((ch) => (
                          <button
                            key={ch}
                            disabled={p1Locked}
                            onClick={() => {
                              setP1AnswerStr(ch);
                              handleP1AnswerSubmit(ch);
                            }}
                            className={`flex-1 py-2.5 px-3 rounded-xl border text-sm md:text-base font-black transition-all cursor-pointer ${
                              p1AnswerStr === ch
                                ? 'bg-emerald-500 text-slate-950 border-emerald-450 scale-[1.03] font-black shadow-[0_0_12px_rgba(16,185,129,0.3)]'
                                : 'bg-[#020610] border-cyan-950 text-[#94a3b8] hover:text-[#f8fafc]'
                            }`}
                          >
                            {ch}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="text-[10px] text-slate-500 italic">Máy tính đang tự động giải mã toán học...</div>
                    )}
                  </div>
                )}

                {/* Zombie player split widget */}
                {answeringTeam === 'ZOMBIES' && (
                  <div className="bg-[#1c0410]/40 p-4 rounded-2xl border border-rose-500/10 flex flex-col gap-2">
                    <div className="flex justify-between items-center">
                      <span className="text-rose-450 font-black text-[11px] uppercase flex items-center gap-1.5 tracking-wide">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-505" />
                        {gameModeType === 'pve_plant' ? '🤖 PHE ZOMBIE (MÁY CHƠI)' : '🧟 PHE ZOMBIE (BẠN)'}
                      </span>
                      {p2Locked && <span className="text-[8.5px] bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded-full font-black">KHÓA</span>}
                    </div>

                    {gameModeType !== 'pve_plant' ? (
                      <div className="flex gap-2 mt-1.5">
                        {['A', 'B', 'C', 'D'].map((ch) => (
                          <button
                            key={ch}
                            disabled={p2Locked}
                            onClick={() => {
                              setP2AnswerStr(ch);
                              handleP2AnswerSubmit(ch);
                            }}
                            className={`flex-1 py-2.5 px-3 rounded-xl border text-sm md:text-base font-black transition-all cursor-pointer ${
                              p2AnswerStr === ch
                                ? 'bg-rose-500 text-slate-950 border-rose-450 scale-[1.03] font-black shadow-[0_0_12px_rgba(244,63,94,0.3)]'
                                : 'bg-[#020610] border-cyan-950 text-[#94a3b8] hover:text-[#f8fafc]'
                            }`}
                          >
                            {ch}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="text-[10px] text-slate-500 italic">Máy tính đang tự động giải mã toán học...</div>
                    )}
                  </div>
                )}

              </div>

              {cliError && (
                <div className="p-3 bg-rose-955/20 text-rose-400 rounded-xl border border-rose-900/30 text-xs font-bold flex gap-1.5 items-center">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                  <span>{cliError}</span>
                </div>
              )}
            </div>
          )}

          {/* Placements instructions and selection widget */}
          {phase === 'PLACEMENT_PHASE' && (
            <div className="bg-[#080d1a]/95 border border-indigo-950/80 p-5 rounded-3xl flex flex-col gap-5 shadow-2xl relative overflow-hidden">
              <div className="absolute right-0 top-0 w-32 h-32 bg-purple-500/5 blur-3xl pointer-events-none" />
              
              <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                <span className="text-xs uppercase font-black tracking-widest text-indigo-400 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse" />
                  🛠️ KHO VŨ KHÍ & TRIỆU HỒI TÁC CHIẾN
                </span>
                <Sparkles className="w-4 h-4 text-pink-400 animate-pulse" />
              </div>

              {/* Plants placement instructions if having points available */}
              <div className="bg-emerald-950/15 border border-emerald-500/20 p-4.5 rounded-2xl flex flex-col gap-3">
                <div className="flex justify-between items-center text-[10.5px] font-black uppercase text-emerald-400 tracking-wide">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    BỂ ƯƠM MẦM CHIẾN THÁP CÂY
                  </span>
                  <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 rounded-xl font-mono text-[10px] font-bold">
                    {plantsPoints}đ Tích Luỹ
                  </span>
                </div>
                
                {plantsPoints > 0 ? (
                  <>
                    <p className="text-[10px] text-slate-400">
                      Chọn loại cây từ danh mục rồi click vào ô bất kỳ từ <strong className="text-emerald-400">Khuvực 1 đến 5</strong> trên sân đấu:
                    </p>
                    
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { key: 'P1', name: 'Đậu Thường', cost: 1 },
                        { key: 'P2', name: 'Đậu Băng', cost: 2 },
                        { key: 'P3', name: 'Tường Chắn', cost: 2 },
                        { key: 'P4', name: 'Hướng Dương', cost: 1 },
                        { key: 'P5', name: 'Đậu 2 Nòng', cost: 3 },
                        { key: 'P6', name: 'Mìn Khoai', cost: 1 }
                      ].map(type => (
                        <button
                          key={type.key}
                          type="button"
                          onClick={() => {
                            if (plantsPoints < type.cost) {
                              setCliError(`Bạn cần tối thiểu ${type.cost}đ để xây dựng ${type.name}!`);
                              return;
                            }
                            setActivePlacingPlant(type.key as any);
                          }}
                          className={`p-2.5 rounded-xl text-[10px] font-black border flex flex-col items-center gap-1.5 cursor-pointer transition-all ${
                            activePlacingPlant === type.key
                              ? 'bg-emerald-500/20 border-emerald-500 text-white shadow-[0_0_15px_rgba(16,185,129,0.25)] scale-[1.03] -translate-y-0.5'
                              : 'bg-[#040912]/80 border-slate-900 text-slate-400 hover:text-slate-200 hover:border-slate-800'
                          }`}
                        >
                          <span className="text-base flex items-center justify-center filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
                            <PlantImage type={type.key} className="w-7 h-7" alt={type.name} />
                          </span>
                          <span className="truncate max-w-[80px]">{type.name}</span>
                          <span className={`text-[8px] border px-1 py-0.5 rounded font-mono ${
                            activePlacingPlant === type.key
                              ? 'bg-emerald-500/25 border-emerald-500/50 text-emerald-300'
                              : 'bg-slate-900 border-slate-800 text-slate-500'
                          }`}>
                            Giá: {type.cost}đ
                          </span>
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <span className="text-xs text-slate-500 italic block text-center py-4 border border-emerald-950/50 rounded-2xl bg-emerald-950/5 select-none text-[11px]">
                    Phe Cây không đủ điểm tích luỹ để gieo trồng ở lượt trận này!
                  </span>
                )}
              </div>

              {/* Zombies placement instructions if having points available */}
              <div className="bg-rose-955/15 border border-rose-500/20 p-4.5 rounded-2xl flex flex-col gap-3">
                <div className="flex justify-between items-center text-[10.5px] font-black uppercase text-rose-400 tracking-wide">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-rose-450" />
                    BỂ TRIỆU HỒI QUÁI VẬT ZOMBIE
                  </span>
                  <span className="px-2.5 py-1 bg-rose-500/10 text-rose-300 border border-rose-500/25 rounded-xl font-mono text-[10px] font-bold">
                    {zombiesPoints}đ Tích Luỹ
                  </span>
                </div>

                {zombiesPoints > 0 ? (
                  <>
                    <p className="text-[10px] text-slate-400">
                      Chọn quái vật rồi bấm vào bất kỳ làn đường nào ở cột biên <strong className="text-rose-400">Khuvực Ô 10</strong> để phát lệnh tấn công:
                    </p>

                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { key: 'Z1', name: 'Zomb Thường', cost: 1, icon: '🧟' },
                        { key: 'Z2', name: 'Đội Mũ Sắt', cost: 2, icon: '🪖' },
                        { key: 'Z3', name: 'Điền Kinh', cost: 2, icon: '🏃' },
                        { key: 'Z4', name: 'Đọc Báo', cost: 2, icon: '📰' },
                        { key: 'Z5', name: 'Thùng Phuy', cost: 3, icon: '🛢️' },
                        { key: 'Z6', name: 'Khinh Khí Cầu', cost: 2, icon: '🎈' }
                      ].map(type => (
                        <button
                          key={type.key}
                          type="button"
                          onClick={() => {
                            if (zombiesPoints < type.cost) {
                              setCliError(`Bạn cần tối thiểu ${type.cost}đ để triệu hồi ${type.name}!`);
                              return;
                            }
                            setActivePlacingZombie(type.key as any);
                          }}
                          className={`p-2.5 rounded-xl text-[10px] font-black border flex flex-col items-center gap-1.5 cursor-pointer transition-all ${
                            activePlacingZombie === type.key
                              ? 'bg-rose-500/20 border-rose-500 text-white shadow-[0_0_15px_rgba(244,63,94,0.25)] scale-[1.03] -translate-y-0.5'
                              : 'bg-[#040912]/80 border-slate-900 text-slate-400 hover:text-slate-200 hover:border-slate-800'
                          }`}
                        >
                          <span className="text-lg flex items-center justify-center filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
                            {type.icon}
                          </span>
                          <span className="truncate max-w-[80px]">{type.name}</span>
                          <span className={`text-[8px] border px-1 py-0.5 rounded font-mono ${
                            activePlacingZombie === type.key
                              ? 'bg-rose-500/25 border-rose-500/50 text-rose-300'
                              : 'bg-slate-900 border-slate-800 text-slate-500'
                          }`}>
                            Giá: {type.cost}đ
                          </span>
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <span className="text-xs text-slate-500 italic block text-center py-4 border border-rose-950/50 rounded-2xl bg-rose-955/5 select-none text-[11px]">
                    Phe Thây Ma không đủ điểm tích luỹ để triệu hồi xâm chiếm ở lượt này!
                  </span>
                )}
              </div>

              {cliError && (
                <div className="p-3 bg-red-950/20 text-red-400 rounded-xl border border-red-900/30 text-[11px] font-bold flex gap-1.5 items-center">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                  <span>{cliError}</span>
                </div>
              )}

              {/* Force skip / Resolved Combat command trigger */}
              <button
                onClick={handleResolveCombatAndMove}
                className="w-full py-3.5 bg-gradient-to-r from-red-600 to-[#e11d48] hover:brightness-110 text-white text-xs font-black rounded-2xl cursor-pointer shadow-lg hover:shadow-red-500/20 active:scale-95 transition-all text-center uppercase tracking-wider flex items-center justify-center gap-1"
              >
                🚀 Bắt đầu Giao Chiến & Di chuyển Lượt Thử Thách! ⚔️
              </button>
            </div>
          )}

          {/* Combat resolved outcomes log display screen */}
          {phase === 'COMBAT_PHASE' && (
            <div className="bg-[#03091c]/95 border border-cyan-500/15 p-5.5 rounded-[28px] flex flex-col gap-4 shadow-2xl">
              <span className="text-xs uppercase font-black tracking-widest text-[#22c55e] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#22c55e] animate-ping" />
                NHẬT KÝ CHIẾN ĐẤU CẬP NHẬT TỰ ĐỘNG
              </span>

              <div className="max-h-60 overflow-y-auto p-4 bg-[#01040f] border border-cyan-950 rounded-2xl flex flex-col gap-2 font-mono text-[10.5px] text-cyan-455 leading-relaxed">
                {combatLogs.length > 0 ? (
                  combatLogs.map((log, i) => (
                    <div key={i} className="py-1 border-b border-cyan-955/20 last:border-0 text-cyan-400 flex items-start gap-1">
                      <span className="text-cyan-600 select-none">&gt;</span>
                      <span>{log}</span>
                    </div>
                  ))
                ) : (
                  <span className="text-slate-500 italic text-center py-4">Hệ thống đang chuẩn bị nạp kết quả...</span>
                )}
              </div>

              {/* Explanation trigger popup from AI system */}
              {activeQuestionPart.explanation && (
                <div className="p-3.5 bg-cyan-950/20 text-cyan-350 border border-cyan-500/15 rounded-2xl text-[10.5px] leading-relaxed">
                  <span className="font-extrabold uppercase text-cyan-400 block mb-1">💡 GIẢI PHÁP TOÁN LƯỢT CHƠI CỦA TRỌNG TÀI AI:</span>
                  {activeQuestionPart.explanation}
                </div>
              )}

              <button
                onClick={advanceToNextTurn}
                className="w-full py-3.5 bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 text-xs font-black uppercase rounded-xl cursor-pointer transition-transform transform active:scale-95 text-center flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-slate-950 animate-pulse" />
                TIẾN TỚI VÒNG ĐẤU MỚI KẾ TIẾP →
              </button>
            </div>
          )}

          {/* GAME OVER CARD ACTIONS */}
          {phase === 'GAME_OVER' && (
            <div className="bg-slate-950/80 border border-red-500/20 p-5 rounded-3xl flex flex-col gap-4 text-center">
              <span className="text-3xl">☣️</span>
              <h4 className="text-lg font-black text-rose-500 uppercase tracking-tight">KẾT THỨC CUỘC CHIẾN</h4>
              <p className="text-xs text-slate-300">
                Lũ Zombie đã chọc thủng phòng tuyến Cây và tàn bạo xâm nhập vào điền trang hoang phế! Trận đấu dừng lại ở lượt {turn}.
              </p>
              
              <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 text-xs text-slate-400 space-y-1">
                <div>💥 Tổng số lượt tranh tài: <strong>{turn}</strong></div>
                <div>🌻 Cây thành công được dựng: <strong>{plants.length}</strong></div>
                <div>🧟 Zombie thành công được thả: <strong>{zombies.length}</strong></div>
              </div>

              <button
                onClick={() => {
                  setTurn(1);
                  setPlants([
                    { id: 'p-init-1', lane: 1, cell: 1, type: 'P1', hp: 1, maxHp: 1 },
                    { id: 'p-init-2', lane: 3, cell: 3, type: 'P3', hp: 3, maxHp: 3 },
                    { id: 'p-init-3', lane: 5, cell: 1, type: 'P2', hp: 1, maxHp: 1 },
                  ]);
                  setZombies([
                    { id: 'z-init-1', lane: 1, cell: 10, type: 'Z1', hp: 2, maxHp: 2, speed: 1, isSlowed: false, nextTurnFrozen: false },
                    { id: 'z-init-2', lane: 3, cell: 8, type: 'Z2', hp: 4, maxHp: 4, speed: 1, isSlowed: true, nextTurnFrozen: false },
                  ]);
                  setPlantsPoints(1);
                  setZombiesPoints(1);
                  setAnsweringTeam('PLANTS');
                  setPhase('ANSWER_PHASE');
                  setGameOver(false);
                  playSynthSound('victory');
                }}
                className="w-full py-3 bg-red-600 hover:bg-red-500 text-white text-xs font-black uppercase rounded-2xl flex items-center justify-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Thiết Lập Lại & Phục Kết Lại
              </button>
            </div>
          )}

        </div>

      </div>

      {/* PLACEMENT ASSISTANT MODAL WINDOW POPUP OVERLAY */}
      <AnimatePresence>
        {showPlacementModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#020617]/90 backdrop-blur-lg overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 30 }}
              className="bg-[#080d1a] border-2 border-indigo-500/30 p-6 rounded-[32px] w-full max-w-4xl shadow-2xl relative overflow-hidden flex flex-col gap-6"
            >
              {/* Ambient lighting effects */}
              <div className="absolute right-0 top-0 w-64 h-64 bg-indigo-500/10 blur-3xl pointer-events-none" />
              <div className="absolute left-0 bottom-0 w-64 h-64 bg-emerald-500/5 blur-3xl pointer-events-none" />

              {/* Header */}
              <div className="flex items-start justify-between border-b border-indigo-950 pb-4">
                <div>
                  <h3 className="text-xl md:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-indigo-200 to-rose-400 uppercase tracking-tight flex items-center gap-2 font-sans">
                    🛡️ THIẾT LẬP CHIẾN TRƯỜNG TÁC CHIẾN ⚔️
                  </h3>
                  <p className="text-xs text-slate-450 mt-1 leading-relaxed">
                    Đã kết thúc lượt đấu Toán học! Hãy gieo hạt Cây phòng ngự hoặc triệu hồi Thây ma Zombie hành quân chuẩn bị chiến đấu bằng điểm tích luỹ nhận được từ câu trả lời chính xác.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPlacementModal(false)}
                  className="p-2.5 rounded-xl bg-slate-950/50 hover:bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Points row */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-emerald-950/20 border border-emerald-500/20 px-4 py-3 rounded-2xl flex justify-between items-center">
                  <span className="text-xs font-black uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                    🌻 Phe Cây Tích Luỹ
                  </span>
                  <span className="px-3 py-1 bg-emerald-500/20 text-emerald-300 font-mono text-base font-black rounded-xl border border-emerald-400/30">
                    {plantsPoints}đ
                  </span>
                </div>
                <div className="bg-rose-955/20 border border-rose-500/20 px-4 py-3 rounded-2xl flex justify-between items-center">
                  <span className="text-xs font-black uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
                    🧟 Phe Zombie Tích Luỹ
                  </span>
                  <span className="px-3 py-1 bg-rose-500/20 text-rose-300 font-mono text-base font-black rounded-xl border border-rose-400/30">
                    {zombiesPoints}đ
                  </span>
                </div>
              </div>

              {/* Interactive forms wrapper */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                
                {/* PLANTS AREA */}
                <div className="bg-emerald-950/5 border border-emerald-500/10 p-5 rounded-3xl flex flex-col gap-4">
                  <div className="flex items-center justify-between border-b border-emerald-950/50 pb-2">
                    <h4 className="text-sm font-black text-emerald-400 flex items-center gap-2">
                      🥬 KHO CÂY PHÒNG THỦ (CỦA BẠN/AI)
                    </h4>
                    {gameModeType === 'pve_zombie' && (
                      <span className="text-[10px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded-md font-bold uppercase tracking-wide">
                        MÁY TỰ ĐỘNG
                      </span>
                    )}
                  </div>

                  {gameModeType === 'pve_zombie' ? (
                    <div className="py-6 text-center italic text-slate-500 text-xs flex flex-col items-center justify-center gap-2 bg-slate-950/20 rounded-2xl border border-slate-900 h-full">
                      <span>🤖 Trí tuệ AI điều khiển Phe Cây.</span>
                      <span className="text-[10px] text-slate-600">Hệ thống đã tự động gieo trồng cây ngẫu nhiên để phòng ngự.</span>
                    </div>
                  ) : plantsPoints === 0 ? (
                    <div className="py-6 text-center italic text-slate-400 text-xs flex flex-col items-center justify-center gap-2 bg-emerald-950/10 border border-emerald-950/30 rounded-2xl h-full justify-center">
                      <span>🌻 Lượt này bạn không còn điểm để gieo trồng.</span>
                      <span className="text-[10px] text-slate-500">Hãy tiếp tục giải đúng câu hỏi tiếp theo để tích điểm!</span>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <p className="text-[10.5px] text-slate-400 leading-relaxed">
                        1. Chọn Thực Vật phòng thủ muốn trồng:
                      </p>
                      
                      {/* Catalog grid */}
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { key: 'P1', name: 'Đậu Thường', cost: 1 },
                          { key: 'P2', name: 'Đậu Băng', cost: 2 },
                          { key: 'P3', name: 'Tường Chắn', cost: 2 },
                          { key: 'P4', name: 'Hướng Dương', cost: 1 },
                          { key: 'P5', name: 'Đậu 2 Nòng', cost: 3 },
                          { key: 'P6', name: 'Mìn Khoai', cost: 1 }
                        ].map(type => (
                          <button
                            key={type.key}
                            type="button"
                            onClick={() => setModalSelectedPlant(type.key as any)}
                            className={`p-2 rounded-xl text-[10px] font-black border flex flex-col items-center gap-1 cursor-pointer transition-all ${
                              modalSelectedPlant === type.key
                                ? 'bg-emerald-500/20 border-emerald-500 text-white shadow-[0_0_12px_rgba(16,185,129,0.25)] scale-[1.02]'
                                : 'bg-[#040912]/80 border-slate-900 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            <span className="text-base flex items-center justify-center filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
                              <PlantImage type={type.key} className="w-6 h-6" alt={type.name} />
                            </span>
                            <span className="truncate max-w-[70px] text-[9.5px]">{type.name}</span>
                            <span className="text-[8px] font-mono font-bold text-emerald-300">
                              Giá: {type.cost}đ
                            </span>
                          </button>
                        ))}
                      </div>

                      <p className="text-[10.5px] text-slate-400 mt-2">
                        2. Chọn vị trí làn và ô muốn gieo trồng:
                      </p>

                      {/* Coordinates Grid */}
                      <div className="flex flex-col gap-2.5 bg-slate-950/65 p-3 rounded-2xl border border-slate-900">
                        {/* Lane Selector */}
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] uppercase font-black text-slate-400 min-w-[50px]">Làn:</span>
                          <div className="flex gap-1.5 flex-wrap">
                            {[1, 2, 3, 4, 5].map(l => (
                              <button
                                key={l}
                                type="button"
                                onClick={() => setModalSelectedPlantLane(l)}
                                className={`w-7 h-7 rounded-lg text-xs font-black border transition-all ${
                                  modalSelectedPlantLane === l
                                    ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.4)]'
                                    : 'bg-black/40 border-slate-800 text-slate-400 hover:text-white'
                                }`}
                              >
                                {l}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Cell Selector */}
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] uppercase font-black text-slate-400 min-w-[50px]">Ô:</span>
                          <div className="flex gap-1.5 flex-wrap">
                            {[1, 2, 3, 4, 5].map(c => (
                              <button
                                key={c}
                                type="button"
                                onClick={() => setModalSelectedPlantCell(c)}
                                className={`w-7 h-7 rounded-lg text-xs font-black border transition-all ${
                                  modalSelectedPlantCell === c
                                    ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.4)]'
                                    : 'bg-black/40 border-slate-800 text-slate-400 hover:text-white'
                                }`}
                              >
                                {c}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const success = placePlant(modalSelectedPlant, modalSelectedPlantLane, modalSelectedPlantCell);
                          if (success) {
                            // Find next empty cell to improve ergonomics
                            let nextLane = modalSelectedPlantLane;
                            let nextCell = modalSelectedPlantCell;
                            let nextFound = false;
                            for (let c = 1; c <= 5; c++) {
                              for (let l = 1; l <= 5; l++) {
                                if (!plants.some(p => p.lane === l && p.cell === c)) {
                                  nextLane = l;
                                  nextCell = c;
                                  nextFound = true;
                                  break;
                                }
                              }
                              if (nextFound) break;
                            }
                            setModalSelectedPlantLane(nextLane);
                            setModalSelectedPlantCell(nextCell);
                          }
                        }}
                        className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black rounded-xl transition-all shadow-md active:scale-95 text-center flex items-center justify-center gap-1.5 uppercase cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        Gieo Trồng Cây 🌻
                      </button>
                    </div>
                  )}
                </div>

                {/* ZOMBIES AREA */}
                <div className="bg-rose-955/5 border border-rose-500/10 p-5 rounded-3xl flex flex-col gap-4">
                  <div className="flex items-center justify-between border-b border-rose-950/50 pb-2">
                    <h4 className="text-sm font-black text-rose-450 flex items-center gap-2">
                      🧟 THẢ THÂY MA ĐỘT KÍCH (CỦA BẠN/AI)
                    </h4>
                    {gameModeType === 'pve_plant' && (
                      <span className="text-[10px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded-md font-bold uppercase tracking-wide">
                        MÁY TỰ ĐỘNG
                      </span>
                    )}
                  </div>

                  {gameModeType === 'pve_plant' ? (
                    <div className="py-6 text-center italic text-slate-500 text-xs flex flex-col items-center justify-center gap-2 bg-slate-950/20 rounded-2xl border border-slate-900 h-full">
                      <span>🤖 Trí tuệ AI điều khiển Phe Zombie.</span>
                      <span className="text-[10px] text-slate-600">Tuyển quái vật thây ma của máy đã rải đều biên giới hành quân.</span>
                    </div>
                  ) : zombiesPoints === 0 ? (
                    <div className="py-6 text-center italic text-slate-400 text-xs flex flex-col items-center justify-center gap-2 bg-rose-955/10 border border-rose-955/35 rounded-2xl h-full justify-center">
                      <span>🧟 Lượt này bạn không còn điểm để thả Zombie.</span>
                      <span className="text-[10px] text-slate-500">Hãy gieo đúng câu hỏi tiếp theo để tích tụ thêm điểm!</span>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <p className="text-[10.5px] text-slate-400 leading-relaxed">
                        1. Chọn Loại Thây Ma muốn triệu hồi đột kích:
                      </p>

                      {/* Catalog grid */}
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { key: 'Z1', name: 'Zomb Thường', cost: 1, icon: '🧟' },
                          { key: 'Z2', name: 'Đội Mũ Sắt', cost: 2, icon: '🪖' },
                          { key: 'Z3', name: 'Điền Kinh', cost: 2, icon: '🏃' },
                          { key: 'Z4', name: 'Đọc Báo', cost: 2, icon: '📰' },
                          { key: 'Z5', name: 'Thùng Phuy', cost: 3, icon: '🛢️' },
                          { key: 'Z6', name: 'Khinh Khí Cầu', cost: 2, icon: '🎈' }
                        ].map(type => (
                          <button
                            key={type.key}
                            type="button"
                            onClick={() => setModalSelectedZombie(type.key as any)}
                            className={`p-2 rounded-xl text-[10px] font-black border flex flex-col items-center gap-1 cursor-pointer transition-all ${
                              modalSelectedZombie === type.key
                                ? 'bg-rose-500/20 border-rose-500 text-white shadow-[0_0_12px_rgba(244,63,94,0.25)] scale-[1.02]'
                                : 'bg-[#040912]/80 border-slate-900 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            <span className="text-base flex items-center justify-center filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
                              {type.icon}
                            </span>
                            <span className="truncate max-w-[70px] text-[9.5px]">{type.name}</span>
                            <span className="text-[8px] font-mono font-bold text-rose-300">
                              Giá: {type.cost}đ
                            </span>
                          </button>
                        ))}
                      </div>

                      <p className="text-[10.5px] text-slate-400 mt-2">
                        2. Chọn Làn đường tiến quân (Xuất kích ở Cột Ô 10):
                      </p>

                      {/* Coordinates Selector */}
                      <div className="flex flex-col gap-2.5 bg-slate-950/65 p-3 rounded-2xl border border-slate-900">
                        {/* Lane Selector */}
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] uppercase font-black text-slate-400 min-w-[50px]">Làn:</span>
                          <div className="flex gap-1.5 flex-wrap">
                            {[1, 2, 3, 4, 5].map(l => (
                              <button
                                key={l}
                                type="button"
                                onClick={() => setModalSelectedZombieLane(l)}
                                className={`w-7 h-7 rounded-lg text-xs font-black border transition-all ${
                                  modalSelectedZombieLane === l
                                    ? 'bg-rose-500 text-slate-950 border-rose-450 shadow-[0_0_8px_rgba(244,63,94,0.4)]'
                                    : 'bg-black/40 border-slate-800 text-slate-400 hover:text-white'
                                }`}
                              >
                                {l}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const success = placeZombie(modalSelectedZombie, modalSelectedZombieLane);
                          if (success) {
                            // Change lane to random for convenience
                            setModalSelectedZombieLane(Math.floor(Math.random() * 5) + 1);
                          }
                        }}
                        className="w-full py-2.5 bg-rose-500 hover:bg-rose-400 text-slate-950 text-xs font-black rounded-xl transition-all shadow-md active:scale-95 text-center flex items-center justify-center gap-1.5 uppercase cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        Triệu Hồi Thây Ma 🧟
                      </button>
                    </div>
                  )}
                </div>

              </div>

              {/* Error warning label inside popup */}
              {cliError && (
                <div className="p-3 bg-red-950/20 text-red-400 rounded-xl border border-red-900/35 text-[11px] font-bold flex gap-1.5 items-center">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                  <span>{cliError}</span>
                </div>
              )}

              {/* Action Rows */}
              <div className="flex flex-col sm:flex-row gap-3 border-t border-indigo-950 pt-4 mt-2">
                <button
                  type="button"
                  onClick={() => setShowPlacementModal(false)}
                  className="flex-1 py-3 bg-slate-900/90 hover:bg-slate-850 text-slate-300 hover:text-white border border-slate-800 text-xs font-bold rounded-2xl transition-all cursor-pointer text-center"
                >
                  🖱️ Đóng popup để tự nhấn tay trên ô bản cờ
                </button>
                
                <button
                  type="button"
                  onClick={() => {
                    setShowPlacementModal(false);
                    handleResolveCombatAndMove();
                  }}
                  className="flex-1 py-3 bg-gradient-to-r from-red-600 via-orange-500 to-rose-600 hover:brightness-110 text-white text-xs font-black rounded-2xl transition-all shadow-lg active:scale-95 cursor-pointer uppercase tracking-wider text-center"
                >
                  🚀 BẮT ĐẦU GIAO CHIẾN VÀ DI CHUYỂN! ⚔️
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};
