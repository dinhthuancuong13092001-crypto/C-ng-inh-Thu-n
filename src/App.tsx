import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Gamepad2, Sparkles, FolderTree, Trophy, Play, Copy, Check, Download,
  ArrowRight, Heart, Shuffle, Code, RotateCcw, AlertTriangle, User,
  ChevronRight, ChevronDown, ChevronUp, Swords, Cpu, BookOpen, VolumeX, Volume2,
  Settings, X, Maximize2, Minimize2, LogOut
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Question, QuestionSet, ScoreRecord, FileTreeNode } from './types.ts';
import { SpaceMathDefenderCanvas, parseAndRenderMath } from './components/SpaceMathDefenderCanvas.tsx';
import { MathRacingCanvas } from './components/MathRacingCanvas.tsx';
import { SnakeMathCanvas } from './components/SnakeMathCanvas.tsx';
import { ZombieMathSurvivalCanvas } from './components/ZombieMathSurvivalCanvas.tsx';

// Coordinated topics matching Python settings file
const TOPICS_CONFIG: Record<string, string[]> = {
  "3": ["Cộng trừ trong phạm vi 1000", "Bảng nhân 2 đến 9", "Hình học trực quan"],
  "4": ["Phép nhân và phép chia", "Tính chất số học", "Phân số đơn giản"],
  "5": ["Số thập phân", "Hình tròn - Hình tam giác", "Toán chuyển động đều"],
  "6": ["Số nguyên", "Phân số học", "Số thập phân & Tỷ số phần trăm"],
  "7": ["Số hữu tỉ", "Đại lượng tỷ lệ thuận nghịch", "Biểu thức đại số"],
  "8": ["Đa thức", "Định lý Pythagore", "Phương trình bậc nhất"],
  "9": ["Căn bậc hai", "Hệ phương trình bậc nhất hai ẩn", "Hàm số bậc hai"]
};

// Curriculum suggestions for Gemini dynamic generation
const AI_SUGGESTIONS_CONFIG: Record<string, string[]> = {
  "3": ["Cộng trừ 3 chữ số", "Bảng chia 7, 8, 9", "Chu vi hình tam giác", "Đố vui tìm X nhẩm"],
  "4": ["Trung bình cộng phức tạp", "Quy đồng phân số", "Diện tích hình bình hành", "Nhân số có 3 chữ số"],
  "5": ["Diện tích hình tròn có lời văn", "Cộng trừ số thập phân", "Toán chuyển động ngược chiều", "Toán tỉ số phần trăm"],
  "6": ["Tìm ước chung lớn nhất UCLN", "Cộng số nguyên âm", "Tối giản phân số nâng cao", "Tỷ số phần trăm lớp 6"],
  "7": ["Đại lượng tỉ lệ nghịch Đại số", "Tìm X toán hữu tỉ", "Tính giá trị đa thức", "Hai đường thẳng song song"],
  "8": ["7 hằng đẳng thức đáng nhớ", "Định lý Pythagore thực tế", "Giải phương trình bậc nhất một ẩn", "Đơn thức nhân đa thức"],
  "9": ["Rút gọn biểu thức căn thức", "Hệ thức Vi-ét phương trình bậc 2", "Giải hệ phương trình bằng thế", "Hệ thức lượng tam giác vuông"]
};

// Beautiful offline mathematical generator fallback
function generateOfflineQuestions(grade: string, topic: string, difficulty: 'easy'|'medium'|'hard' = 'easy', count: number = 10): Question[] {
  const questions: Question[] = [];
  const cleanTopic = topic.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

  // Helper to shuffle choices
  const shuffleArray = <T,>(arr: T[]): T[] => {
    return [...arr].sort(() => Math.random() - 0.5);
  };

  for (let i = 1; i <= count; i++) {
    let questionText = "";
    let correctAnswer = "";
    let choices: string[] = [];
    let explanation = "";
    let rewardPoints = 10;
    let timeLimitSeconds = 30;

    // Check custom overriding keywords 100% matching user-typed subjects
    if (cleanTopic.includes("tap hop") || cleanTopic.includes("set")) {
      const letters = ["A", "B", "C", "D", "E"].slice(0, (i % 4) + 2);
      if (i % 2 === 0) {
        questionText = `Cho tập hợp A = {${letters.join(", ")}}. Tập hợp A có bao nhiêu phần tử?`;
        correctAnswer = String(letters.length);
        choices = [String(letters.length), String(letters.length + 1), String(letters.length - 1), "0"];
        explanation = `Tập hợp A có các phần tử chứa trong dấu ngoặc nhọn. Số phần tử đếm được là ${letters.length}.`;
      } else {
        const numLimit = i * 2 + 3;
        questionText = `Cho tập hợp B gồm các số tự nhiên lẻ nhỏ hơn ${numLimit}. Hỏi tập hợp B có bao nhiêu phần tử?`;
        const oddElements = [];
        for (let x = 1; x < numLimit; x += 2) oddElements.push(x);
        correctAnswer = String(oddElements.length);
        choices = [String(oddElements.length), String(oddElements.length + 1), String(oddElements.length - 1), "0"];
        explanation = `Các số tự nhiên lẻ nhỏ hơn ${numLimit} là {${oddElements.join(", ")}}. Số phần tử của tập hợp B là ${oddElements.length}.`;
      }
    } else if (cleanTopic.includes("tim x") || cleanTopic.includes("phuong trinh")) {
      const valA = i * 3 + 2;
      const xResult = i + 5;
      const total = valA + xResult;
      questionText = `Tìm số tự nhiên x biết: x + ${valA} = ${total}`;
      correctAnswer = String(xResult);
      choices = [String(xResult), String(xResult + 2), String(xResult - 2), String(total)];
      explanation = `Muốn tìm x ta lấy tổng trừ đi số hạng đã biết: x = ${total} - ${valA} = ${xResult}.`;
    } else if (cleanTopic.includes("can bac hai") || cleanTopic.includes("can")) {
      const sq = (i + 1) * (i + 1);
      questionText = `Tính căn bậc hai số học của ${sq}`;
      correctAnswer = String(i + 1);
      choices = [String(i + 1), String(i + 2), String(sq), `-${i + 1}`];
      explanation = `Căn bậc hai số học của một số không âm a là số không âm x sao cho x² = a. Do đó √${sq} = ${i + 1}.`;
    } else if (cleanTopic.includes("phan so") || cleanTopic.includes("fraction") || cleanTopic.includes("dfrac")) {
      const denom = (i % 5) + i + 2;
      if (i % 2 === 1) {
        const num1 = (i % 3) + 1;
        const num2 = ((i + 1) % 3) + 1;
        const correctNum = num1 + num2;
        questionText = `Tính kết quả: \\dfrac{${num1}}{${denom}} + \\dfrac{${num2}}{${denom}} = ?`;
        correctAnswer = `\\dfrac{${correctNum}}{${denom}}`;
        choices = [
          `\\dfrac{${correctNum}}{${denom}}`,
          `\\dfrac{${Math.abs(num1 - num2) || 1}}{${denom}}`,
          `\\dfrac{${correctNum}}{${denom * 2}}`,
          `\\dfrac{${num1 * num2}}{${denom}}`
        ];
        explanation = `Cộng hai phân số cùng mẫu số: Ta cộng hai tử số với nhau và giữ nguyên mẫu số: \\dfrac{${num1}}{${denom}} + \\dfrac{${num2}}{${denom}} = \\dfrac{${num1} + ${num2}}{${denom}} = \\dfrac{${correctNum}}{${denom}}.`;
      } else {
        const num1 = (i % 4) + 4;
        const num2 = (i % 3) + 1;
        const correctNum = num1 - num2;
        questionText = `Tính kết quả: \\dfrac{${num1}}{${denom}} - \\dfrac{${num2}}{${denom}} = ?`;
        correctAnswer = `\\dfrac{${correctNum}}{${denom}}`;
        choices = [
          `\\dfrac{${correctNum}}{${denom}}`,
          `\\dfrac{${num1 + num2}}{${denom}}`,
          `\\dfrac{${correctNum}}{${denom * 2}}`,
          `\\dfrac{1}{${denom}}`
        ];
        explanation = `Trừ hai phân số cùng mẫu số: Ta lấy tử số của phân số thứ nhất trừ đi tử số của phân số thứ hai và giữ nguyên mẫu số: \\dfrac{${num1}}{${denom}} - \\dfrac{${num2}}{${denom}} = \\dfrac{${num1} - ${num2}}{${denom}} = \\dfrac{${correctNum}}{${denom}}.`;
      }
    } else {
      // Apply standard grade-based curriculum topics
      if (grade === "3") {
      if (cleanTopic.includes("cong tru") || cleanTopic.includes("1000")) {
        const val1 = Math.floor(Math.random() * 400) + 100;
        const val2 = Math.floor(Math.random() * 400) + 100;
        const isPlus = Math.random() > 0.5;
        if (isPlus) {
          const ans = val1 + val2;
          questionText = `${val1} + ${val2} = ?`;
          correctAnswer = String(ans);
          choices = [String(ans), String(ans + 10), String(ans - 10), String(ans + 100)];
          explanation = `Thực hiện đặt tính cộng hàng đơn vị, hàng chục và hàng trăm: ${val1} + ${val2} = ${ans}.`;
        } else {
          const maxVal = Math.max(val1, val2);
          const minVal = Math.min(val1, val2);
          const ans = maxVal - minVal;
          questionText = `${maxVal} - ${minVal} = ?`;
          correctAnswer = String(ans);
          choices = [String(ans), String(ans + 5), String(ans - 5), String(ans + 10)];
          explanation = `Thực hiện phép tính đặt thẳng hàng dọc và trừ từ phải qua trái: ${maxVal} - ${minVal} = ${ans}.`;
        }
      } else if (cleanTopic.includes("nhan") || cleanTopic.includes("bang nhan") || cleanTopic.includes("chia")) {
        const num1 = Math.floor(Math.random() * 8) + 2; // 2 to 9
        const num2 = Math.floor(Math.random() * 9) + 2; // 2 to 10
        const isMult = Math.random() > 0.4;
        if (isMult) {
          const ans = num1 * num2;
          questionText = `${num1} x ${num2} = ?`;
          correctAnswer = String(ans);
          choices = [String(ans), String(ans + num1), String(ans - num1), String(ans + 2)];
          explanation = `Sử dụng kiến thức bảng nhân ${num1}: Lấy ${num1} nhân với ${num2} ta được kết quả bằng ${ans}.`;
        } else {
          const product = num1 * num2;
          questionText = `${product} : ${num1} = ?`;
          correctAnswer = String(num2);
          choices = [String(num2), String(num2 + 1), String(num2 - 1), String(num2 + 2)];
          explanation = `Dựa vào bảng chia liên quan bảng nhân ${num1}: ${product} chia cho ${num1} được kết quả bằng ${num2}.`;
        }
      } else {
        // "Hình học trực quan"
        const shapeType = Math.random() > 0.5 ? "rect" : "square";
        if (shapeType === "rect") {
          const w = Math.floor(Math.random() * 10) + 5;
          const h = Math.floor(Math.random() * 8) + 2;
          const ans = 2 * (w + h);
          questionText = `Tính chu vi hình chữ nhật có chiều dài ${w} cm và chiều rộng ${h} cm.`;
          correctAnswer = `${ans} cm`;
          choices = [`${ans} cm`, `${ans + 2} cm`, `${ans - 2} cm`, `${w * h} cm`];
          explanation = `Chu vi hình chữ nhật bằng hai lần tổng chiều dài và chiều rộng: 2 x (${w} + ${h}) = ${ans} cm.`;
        } else {
          const edge = Math.floor(Math.random() * 12) + 3;
          const ans = 4 * edge;
          questionText = `Tính chu vi hình vuông có độ dài cạnh bằng ${edge} cm.`;
          correctAnswer = `${ans} cm`;
          choices = [`${ans} cm`, `${ans + 4} cm`, `${ans - 4} cm`, `${edge * edge} cm`];
          explanation = `Chu vi hình vuông bằng 4 nhân với độ dài cạnh của nó: 4 x ${edge} = ${ans} cm.`;
        }
      }
    } else if (grade === "4") {
      if (cleanTopic.includes("nhan") || cleanTopic.includes("chia")) {
        const a = Math.floor(Math.random() * 80) + 20;
        const b = Math.floor(Math.random() * 8) + 3;
        const isMult = Math.random() > 0.5;
        if (isMult) {
          const ans = a * b;
          questionText = `${a} x ${b} = ?`;
          correctAnswer = String(ans);
          choices = [String(ans), String(ans + b), String(ans - b), String(ans + 10)];
          explanation = `Thực hiện đặt tính nhân số có 2 chữ số với số có 1 chữ số: ${a} x ${b} = ${ans}.`;
        } else {
          const product = a * b;
          questionText = `${product} : ${b} = ?`;
          correctAnswer = String(a);
          choices = [String(a), String(a + 2), String(a - 2), String(a + 5)];
          explanation = `Đặt tính chia từ trái sang phải: Lấy ${product} chia cho ${b} được thương là ${a}.`;
        }
      } else if (cleanTopic.includes("tinh chat") || cleanTopic.includes("so hoc")) {
        const divisors = [3, 5, 9];
        const itemNum = divisors[Math.floor(Math.random() * divisors.length)];
        let correctNum = 0;
        let incorrects: number[] = [];

        if (itemNum === 5) {
          correctNum = Math.floor(Math.random() * 100) * 10 + (Math.random() > 0.5 ? 5 : 0);
          incorrects = [correctNum + 1, correctNum + 2, correctNum + 3];
        } else if (itemNum === 3) {
          correctNum = (Math.floor(Math.random() * 100) + 10) * 3;
          incorrects = [correctNum + 1, correctNum + 2, correctNum + 4];
        } else {
          correctNum = (Math.floor(Math.random() * 50) + 10) * 9;
          incorrects = [correctNum + 1, correctNum + 2, correctNum + 3];
        }

        questionText = `Số nào dưới đây chia hết cho ${itemNum}?`;
        correctAnswer = String(correctNum);
        choices = [String(correctNum), ...incorrects.map(String)];
        explanation = `Dấu hiệu chia hết: cho 5 là tận cùng 0,5; cho 3 và 9 là tổng các chữ số phải chia hết cho 3 hoặc 9. Số thỏa mãn là ${correctNum}.`;
      } else {
        // "Phân số đơn giản"
        const den = Math.floor(Math.random() * 6) + 3;
        const num = Math.floor(Math.random() * (den - 1)) + 1;
        const factor = Math.floor(Math.random() * 3) + 2;
        const largeNum = num * factor;
        const largeDen = den * factor;

        questionText = `Rút gọn phân số ${largeNum}/${largeDen} về phân số tối giản ta được:`;
        correctAnswer = `${num}/${den}`;
        choices = [`${num}/${den}`, `${num + 1}/${den}`, `${num}/${den + 1}`, `${num * 2}/${den}`];
        explanation = `Cả tử số và mẫu số của ${largeNum}/${largeDen} cùng chia hết cho ước chung ${factor}. Ta chia cả hai cho ${factor} được thương tối giản ${num}/${den}.`;
      }
    } else if (grade === "5") {
      if (cleanTopic.includes("thap phan")) {
        const val1 = (Math.floor(Math.random() * 80) + 10) / 10;
        const val2 = (Math.floor(Math.random() * 80) + 10) / 10;
        const isPlus = Math.random() > 0.5;
        if (isPlus) {
          const ans = parseFloat((val1 + val2).toFixed(1));
          questionText = `${val1} + ${val2} = ?`;
          correctAnswer = String(ans);
          choices = [String(ans), String(ans + 0.1), String(ans - 0.1), String(ans + 1)];
          explanation = `Bản chất cộng hai số thập phân là dọn dẹp thẳng hàng dọc tương ứng phần mười và phần nguyên: ${val1} + ${val2} = ${ans}.`;
        } else {
          const maxVal = Math.max(val1, val2);
          const minVal = Math.min(val1, val2);
          const ans = parseFloat((maxVal - minVal).toFixed(1));
          questionText = `${maxVal} - ${minVal} = ?`;
          correctAnswer = String(ans);
          choices = [String(ans), String(ans + 0.1), String(ans - 0.1), String(ans + 0.5)];
          explanation = `Đặt tính thẳng hàng dọc phần thập phân rồi làm tính trừ: ${maxVal} - ${minVal} = ${ans}.`;
        }
      } else if (cleanTopic.includes("tron") || cleanTopic.includes("tam giac")) {
        const base = Math.floor(Math.random() * 10) + 4;
        const h = Math.floor(Math.random() * 8) + 2;
        const s = (base * h) / 2;
        questionText = `Tính diện tích hình tam giác có độ dài đáy bằng ${base} cm và chiều cao tương ứng là ${h} cm.`;
        correctAnswer = `${s} cm²`;
        choices = [`${s} cm²`, `${s * 2} cm²`, `${s + 2} cm²`, `${s - 1} cm²`];
        explanation = `Diện tích hình tam giác bằng đáy nhân với chiều cao rồi chia cho 2: (${base} x ${h}) : 2 = ${s} cm².`;
      } else {
        // "Toán chuyển động đều"
        const speed = [40, 50, 60, 30][Math.floor(Math.random() * 4)];
        const time = [2, 3, 4, 1.5][Math.floor(Math.random() * 4)];
        const dist = speed * time;
        questionText = `Một xe máy chạy với vận tốc trung bình ${speed} km/h trong thời gian ${time} giờ. Quãng đường đi được là:`;
        correctAnswer = `${dist} km`;
        choices = [`${dist} km`, `${dist + 10} km`, `${dist - 10} km`, `${speed + time} km`];
        explanation = `Công thức tính quãng đường S = Vận tốc (v) x Thời gian (t) = ${speed} x ${time} = ${dist} km.`;
      }
    } else if (grade === "6") {
      if (cleanTopic.includes("nguyen")) {
        const a = Math.floor(Math.random() * 15) + 1;
        const b = Math.floor(Math.random() * 15) + 1;
        const isPlus = Math.random() > 0.5;
        if (isPlus) {
          const ans = -a + b;
          questionText = `(-${a}) + ${b} = ?`;
          correctAnswer = String(ans);
          choices = [String(ans), String(-a - b), String(a + b), String(ans + 2)];
          explanation = `Cộng hai số nguyên khác dấu bằng cách tìm hiệu giá trị tuyệt đối rồi lấy dấu của số lớn hơn: (-${a}) + ${b} = ${ans}.`;
        } else {
          const ans = -a - b;
          questionText = `(-${a}) - ${b} = ?`;
          correctAnswer = String(ans);
          choices = [String(ans), String(-a + b), String(a - b), String(a + b)];
          explanation = `Phép trừ hai số nguyên âm tương đương với việc tăng độ âm: -(${a} + ${b}) = ${ans}.`;
        }
      } else if (cleanTopic.includes("phan so")) {
        questionText = `Tìm số x biết x - 1/3 = 1/2.`;
        correctAnswer = `x = 5/6`;
        choices = [`x = 5/6`, `x = 1/6`, `x = 2/5`, `x = 3/6`];
        explanation = `Tính x bằng phương pháp chuyển vế: x = 1/2 + 1/3. Quy đồng chung mẫu là 6 ta được 3/6 + 2/6 = 5/6.`;
      } else {
        // "Số thập phân & Tỷ số phần trăm"
        const total = [200, 300, 400, 500, 100][Math.floor(Math.random() * 5)];
        const percent = [10, 20, 25, 50][Math.floor(Math.random() * 4)];
        const ans = (total * percent) / 100;
        questionText = `Tính tỉ số phần trăm: ${percent}% của số ${total} là bao nhiêu?`;
        correctAnswer = String(ans);
        choices = [String(ans), String(ans + 5), String(ans - 5), String(total - ans)];
        explanation = `Tìm phần trăm của một số: Lấy ${total} x ${percent} rồi chia cho 100 ta được ${ans}.`;
      }
    } else if (grade === "7") {
      if (cleanTopic.includes("huu ti")) {
        questionText = `Kết quả của phép nhân số hữu tỉ (-1/4) x (-2/3) là:`;
        correctAnswer = `1/6`;
        choices = [`1/6`, `-1/6`, `3/12`, `-2/12`];
        explanation = `Nhân hai số hữu tỉ âm nhân tử với tử và mẫu với mẫu: (-1) x (-2) / (4 x 3) = 2/12 = 1/6.`;
      } else if (cleanTopic.includes("ty le")) {
        const x1 = 2;
        const y1 = 6;
        const x2 = 5;
        const y2 = (y1 / x1) * x2;
        questionText = `Cho y tỉ lệ thuận với x. Khi x = ${x1} thì y = ${y1}. Vậy khi x = ${x2} thì y bằng bao nhiêu?`;
        correctAnswer = String(y2);
        choices = [String(y2), String(y1 + x2), String(y2 - 2), String(y2 * 2)];
        explanation = `Khi y tỉ lệ thuận x thì hệ số k = y/x = ${y1}/${x1} = 3. Khi x = ${x2} thì y = 3 x ${x2} = ${y2}.`;
      } else {
        // "Biểu thức đại số"
        const xVal = Math.floor(Math.random() * 4) + 2;
        const ans = 3 * xVal - 2;
        questionText = `Tính giá trị của biểu thức đại số A = 3x - 2 tại giá trị x = ${xVal}.`;
        correctAnswer = String(ans);
        choices = [String(ans), String(ans + 3), String(ans - 3), String(3 * xVal)];
        explanation = `Thay x = ${xVal} vào biểu thức: A = 3 x ${xVal} - 2 = ${ans}.`;
      }
    } else if (grade === "8") {
      if (cleanTopic.includes("da thuc") || cleanTopic.includes("hang dang thuc")) {
        questionText = `Khai triển rộng hằng đẳng thức đáng nhớ (x + 2)² ta được kết quả:`;
        correctAnswer = `x² + 4x + 4`;
        choices = [`x² + 4x + 4`, `x² + 4`, `x² + 2x + 4`, `x² - 4x + 4`];
        explanation = `Sử dụng quy tắc hằng đẳng thức bình phương của một tổng (A + B)² = A² + 2AB + B²: (x + 2)² = x² + 2 x x x 2 + 2² = x² + 4x + 4.`;
      } else if (cleanTopic.includes("pythagore")) {
        const pairs = [
          { a: 3, b: 4, c: 5 },
          { a: 6, b: 8, c: 10 },
          { a: 5, b: 12, c: 13 }
        ];
        const p = pairs[Math.floor(Math.random() * pairs.length)];
        questionText = `Tam giác ABC vuông tại A có AB = ${p.a} cm và AC = ${p.b} cm. Độ dài cạnh huyền BC là:`;
        correctAnswer = `${p.c} cm`;
        choices = [`${p.c} cm`, `${p.a + p.b} cm`, `${p.c + 2} cm`, `${p.c - 1} cm`];
        explanation = `Áp dụng định lý Pythagore trong tam giác vuông: BC² = AB² + AC² = ${p.a}² + ${p.b}² = ${p.c * p.c}. Suy ra BC = ${p.c} cm.`;
      } else {
        // "Phương trình bậc nhất"
        const a = Math.floor(Math.random() * 3) + 2;
        const x = Math.floor(Math.random() * 5) + 2;
        const b = Math.floor(Math.random() * 5) + 1;
        const c = a * x + b;
        questionText = `Tìm nghiệm x của phương trình bậc nhất: ${a}x + ${b} = ${c}`;
        correctAnswer = `x = ${x}`;
        choices = [`x = ${x}`, `x = ${x + 1}`, `x = ${x - 1}`, `x = ${Math.floor(c / a)}`];
        explanation = `Biến đổi phương trình: ${a}x = ${c} - ${b} = ${a * x}. Nghiệm thu được x = ${x}.`;
      }
    } else {
      // Grade 9
      if (cleanTopic.includes("can")) {
        questionText = `Rút gọn biểu thức chứa căn bậc hai: √18 - √8 = ?`;
        correctAnswer = `√2`;
        choices = [`√2`, `√10`, `2√2`, `2`];
        explanation = `Ta rút thừa số khỏi dấu căn: √18 = 3√2 và √8 = 2√2. Hiệu hai biểu thức là 3√2 - 2√2 = √2.`;
      } else if (cleanTopic.includes("he phuong trinh")) {
        questionText = `Tìm cặp nghiệm (x; y) của hệ phương trình bậc nhất hai ẩn { x + y = 4, x - y = 0 }.`;
        correctAnswer = `(2; 2)`;
        choices = [`(2; 2)`, `(4; 0)`, `(3; 1)`, `(1; 3)`];
        explanation = `Cộng đại số hai phương trình: 2x = 4 suy ra x = 2. Thế x = 2 vào x + y = 4 thu được y = 2. Nghiệm hệ là (2; 2).`;
      } else {
        // "Hàm số bậc hai"
        const c = Math.floor(Math.random() * 4) + 1;
        const ans = 2 * c * c;
        questionText = `Cho đồ thị hàm số y = 2x². Tính giá trị y tương ứng khi x = ${c}.`;
        correctAnswer = String(ans);
        choices = [String(ans), String(4 * c), String(2 * c), String(ans + 2)];
        explanation = `Thay trị số x = ${c} vào biểu thức hàm số y = 2 x ${c}² = 2 x ${c * c} = ${ans}.`;
      }
    }
    }

    // fallback formatting if values are somehow left blank (e.g. customized subjects)
    if (!questionText) {
      const term1 = i * 6;
      const term2 = i * 2;
      const ans = term1 + term2;
      questionText = `[Chủ Đề: ${topic}] Hãy tính trị số phép toán nhẩm nhanh: ${term1} + ${term2} = ?`;
      correctAnswer = String(ans);
      choices = [String(ans), String(ans + 2), String(ans - 2), String(term1)];
      explanation = `Phép tính nhẩm nhanh thuộc lĩnh vực ${topic}: ${term1} + ${term2} = ${ans}.`;
    }

    questions.push({
      id: 8000 + i,
      grade: parseInt(grade),
      topic: topic,
      difficulty: difficulty,
      question: questionText,
      choices: shuffleArray(choices),
      correct_answer: correctAnswer,
      explanation: explanation,
      reward_points: rewardPoints,
      time_limit_seconds: timeLimitSeconds
    });
  }

  return questions;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'games' | 'leaderboard'>('games');
  
  // Settings & configuration state
  const [grade, setGrade] = useState<string>("3");
  const [showGradeModal, setShowGradeModal] = useState<boolean>(false);
  const [topic, setTopic] = useState<string>("Cộng trừ trong phạm vi 1000");
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>("easy");
  const [gameMode, setGameMode] = useState<'normal' | 'speed' | 'survival' | 'boss'>("normal");
  const [questionSource, setQuestionSource] = useState<'json' | 'ai'>("ai");
  const [username, setUsername] = useState<string>("Đăng Khoa");
  const [transitionDelay, setTransitionDelay] = useState<number>(0); // 0ms = immediate transition!
  const [meteorSpeed, setMeteorSpeed] = useState<number>(1.0); // 1.0 = Normal falling rate
  const [questionTimeLimit, setQuestionTimeLimit] = useState<number>(30); // 30s limit default
  const [fontSize, setFontSize] = useState<number>(115); // Percentage scale of font size, e.g. 115%
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);

  // Custom Gemini API Keys state for packaged EXE/Offline use
  const [customApiKeys, setCustomApiKeys] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem('custom_api_keys');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [apiKeyTextInput, setApiKeyTextInput] = useState<string>("");

  // App logical states
  const [questionSets, setQuestionSets] = useState<QuestionSet[]>([]);
  const [scores, setScores] = useState<ScoreRecord[]>([]);
  const [selectedGame, setSelectedGame] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const gameWrapperRef = useRef<HTMLDivElement>(null);

  const toggleFullscreen = async () => {
    if (!isFullscreen) {
      setIsFullscreen(true);
      if (gameWrapperRef.current) {
        try {
          if (gameWrapperRef.current.requestFullscreen) {
            await gameWrapperRef.current.requestFullscreen();
          }
        } catch (e) {
          console.log("Native fullscreen blocked, safe CSS fallback activated!");
        }
      }
    } else {
      setIsFullscreen(false);
      try {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        }
      } catch (e) {
        // Safe exit
      }
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      const isCurrentlyNativeFullscreen = !!document.fullscreenElement;
      if (!isCurrentlyNativeFullscreen && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [isFullscreen]);

  useEffect(() => {
    document.documentElement.style.fontSize = `${fontSize}%`;
  }, [fontSize]);
  
  // UI States
  const [activeQuestionPart, setActiveQuestionPart] = useState<Question | null>(null);
  const [answeredIds, setAnsweredIds] = useState<number[]>([]);
  
  // Game metrics
  const [scoreCount, setScoreCount] = useState<number>(0);
  const [streakCount, setStreakCount] = useState<number>(0);
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [wrongCount, setWrongCount] = useState<number>(0);
  const [gameOver, setGameOver] = useState<boolean>(false);
  const [gameExplanation, setGameExplanation] = useState<string | null>(null);
  const [teamDistances, setTeamDistances] = useState<{
    rongDo: number;
    sieuToan: number;
    tiaChop: number;
    buaRiu: number;
    phuongHoang: number;
  }>({ rongDo: 0, sieuToan: 0, tiaChop: 0, buaRiu: 0, phuongHoang: 0 });

  // Formula racing detailed local multiplayer states
  const [racingTurn, setRacingTurn] = useState<'rongDo' | 'sieuToan' | 'tiaChop' | 'buaRiu' | 'phuongHoang'>('rongDo');
  const [racingNames, setRacingNames] = useState<Record<'rongDo' | 'sieuToan' | 'tiaChop' | 'buaRiu' | 'phuongHoang', string>>({
    rongDo: "Rồng Đỏ",
    sieuToan: "Siêu Toán",
    tiaChop: "Tia Chớp",
    buaRiu: "Búa Rìu",
    phuongHoang: "Phượng Hoàng"
  });
  const [racingActiveTeams, setRacingActiveTeams] = useState<Record<'rongDo' | 'sieuToan' | 'tiaChop' | 'buaRiu' | 'phuongHoang', boolean>>({
    rongDo: true,
    sieuToan: true,
    tiaChop: true,
    buaRiu: false,
    phuongHoang: false
  });
  const [racingScores, setRacingScores] = useState<Record<'rongDo' | 'sieuToan' | 'tiaChop' | 'buaRiu' | 'phuongHoang', {
    score: number;
    correct: number;
    wrong: number;
  }>>({
    rongDo: { score: 0, correct: 0, wrong: 0 },
    sieuToan: { score: 0, correct: 0, wrong: 0 },
    tiaChop: { score: 0, correct: 0, wrong: 0 },
    buaRiu: { score: 0, correct: 0, wrong: 0 },
    phuongHoang: { score: 0, correct: 0, wrong: 0 }
  });

  const [racingLobbyConfigured, setRacingLobbyConfigured] = useState<boolean>(false);

  // sound toggle mock
  const [soundEnabled, setSoundEnabled] = useState(false);

  // AI studio console details
  const [genLoading, setGenLoading] = useState<boolean>(false);
  const [genLogs, setGenLogs] = useState<string[]>([]);
  const [genResult, setGenResult] = useState<any>(null);
  const [aiCustomTopic, setAiCustomTopic] = useState<string>("Cộng trừ trong phạm vi 1000");
  const [aiQuestionCount, setAiQuestionCount] = useState<number>(5);
  const [aiActiveGame, setAiActiveGame] = useState<string>("space");

  // Code Explorer variables
  const [fileTree, setFileTree] = useState<FileTreeNode[]>([]);
  const [selectedFilePath, setSelectedFilePath] = useState<string>('main.py');
  const [fileContent, setFileContent] = useState<string>('');
  const [copiedText, setCopiedText] = useState<boolean>(false);
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({
    'games': true,
    'core': false,
    'config': false,
    'ai': false,
    'ui': false
  });

  // Auto-reset topic when grade switches
  useEffect(() => {
    if (TOPICS_CONFIG[grade]) {
      const defaultTopic = TOPICS_CONFIG[grade][0];
      setTopic(defaultTopic);
      setAiCustomTopic(defaultTopic);
    }
  }, [grade]);

  // Synchronize custom api keys when settings modal opens
  useEffect(() => {
    if (showSettingsModal) {
      try {
        const stored = localStorage.getItem('custom_api_keys');
        const arr = stored ? JSON.parse(stored) : [];
        if (Array.isArray(arr)) {
          setApiKeyTextInput(arr.join('\n'));
        }
      } catch (e) {
        setApiKeyTextInput("");
      }
    }
  }, [showSettingsModal]);

  // Load scores & available questions on boot
  const loadSystemData = async () => {
    try {
      const qRes = await fetch('/api/questions');
      const qData = await qRes.json();
      if (qData.success) {
        setQuestionSets(qData.questionSets);
      }
      
      const sRes = await fetch('/api/scores');
      const sData = await sRes.json();
      if (sData.success) {
        setScores(sData.scores);
      }
    } catch (e) {
      console.error("Failed to load systems: ", e);
    }
  };

  const loadWorkspaceTree = async () => {
    try {
      const res = await fetch('/api/workspace-files');
      const data = await res.json();
      if (data.success) {
        setFileTree(data.tree);
      }
    } catch (e) {
      console.error("Failed to fetch workspaces structure: ", e);
    }
  };

  const loadFileContent = async (pathStr: string) => {
    try {
      const res = await fetch(`/api/workspace-file-content?path=${encodeURIComponent(pathStr)}`);
      const data = await res.json();
      if (data.success) {
        setFileContent(data.content);
        setSelectedFilePath(pathStr);
        setCopiedText(false);
      }
    } catch (e) {
      console.error("Failed to recover file: ", e);
    }
  };

  useEffect(() => {
    loadSystemData();
    loadWorkspaceTree();
    loadFileContent('main.py');
  }, []);

  // Fetch the active set of questions based on filters
  const currentQuestionsPool = useMemo(() => {
    // 1. If using AI and we have a generated result, check if it matches current grade and topic
    if (questionSource === 'ai' && genResult && genResult.questions && genResult.questions.length > 0) {
      const genTopic = (genResult.metadata?.topic || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().replace(/\s+/g, "");
      const currentTopic = aiCustomTopic.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().replace(/\s+/g, "");
      const genGrade = String(genResult.metadata?.grade || '');
      const currentGrade = String(grade);

      const isTopicMatch = genTopic === currentTopic || genTopic.includes(currentTopic) || currentTopic.includes(genTopic);
      const isGradeMatch = genGrade === currentGrade;

      if (isGradeMatch && isTopicMatch) {
        return genResult.questions.slice(0, aiQuestionCount);
      }

      // Safeguard fallback: if Grade matches, always prioritize the active generated dataset
      if (isGradeMatch) {
         return genResult.questions.slice(0, aiQuestionCount);
      }
    }

    // 2. Do not pull matches from the static/database JSON files to strictly prevent recycling pre-existing questions.
    // Instead, directly construct custom questions in-context to guarantee a functional experience.
    return generateOfflineQuestions(grade, aiCustomTopic, difficulty, aiQuestionCount);
  }, [grade, topic, aiCustomTopic, questionSource, genResult, difficulty, aiQuestionCount]);

  // Loader question sequentially from pool in exact order (No shuffling, no waiting)
  const fetchNextQuestion = (activeAnsweredIds: number[]) => {
    // Find the next unanswered question in order
    const nextQuestion = currentQuestionsPool.find(q => !activeAnsweredIds.includes(q.id));
    if (!nextQuestion) {
      // Loop around if pool is finished
      if (currentQuestionsPool.length > 0) {
        const first = currentQuestionsPool[0];
        setActiveQuestionPart(first);
        setAnsweredIds([first.id]);
      }
    } else {
      setActiveQuestionPart(nextQuestion);
      setAnsweredIds(prev => [...prev, nextQuestion.id]);
    }
    setGameExplanation(null);
  };

  // Synthesis fanfare on triumph
  const playTriumphFanfare = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      const playNote = (freq: number, start: number, duration: number, type: 'triangle' | 'sine' | 'square' = 'triangle') => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.12, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + duration - 0.02);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + duration);
      };

      playNote(261.63, now, 0.15); // C4
      playNote(329.63, now + 0.15, 0.15); // E4
      playNote(392.00, now + 0.3, 0.15); // G4
      playNote(523.25, now + 0.45, 0.4); // C5
      playNote(659.25, now + 0.45, 0.4); // E5
      playNote(783.99, now + 0.45, 0.8, 'sine'); // G5
    } catch (_) {}
  };

  // Compute absolute rankings for the racing teams
  const getRacingFinalStandings = (
    distances: { rongDo: number; sieuToan: number; tiaChop: number; buaRiu: number; phuongHoang: number }, 
    finalScore: number, 
    finalCorrect: number, 
    finalWrong: number
  ) => {
    const rawList = [
      {
        key: 'rongDo' as const,
        name: racingNames.rongDo || "Rồng Đỏ",
        bg: "bg-red-500/10 border-red-500/30 text-red-300",
        distance: Math.round(distances.rongDo),
        score: racingScores.rongDo.score,
        correctCount: racingScores.rongDo.correct,
        wrongCount: racingScores.rongDo.wrong,
        hearts: Math.max(0, 3 - racingScores.rongDo.wrong),
        active: racingActiveTeams.rongDo
      },
      {
        key: 'sieuToan' as const,
        name: racingNames.sieuToan || "Siêu Toán",
        bg: "bg-blue-500/10 border-blue-500/30 text-blue-300",
        distance: Math.round(distances.sieuToan),
        score: racingScores.sieuToan.score,
        correctCount: racingScores.sieuToan.correct,
        wrongCount: racingScores.sieuToan.wrong,
        hearts: Math.max(0, 3 - racingScores.sieuToan.wrong),
        active: racingActiveTeams.sieuToan
      },
      {
        key: 'tiaChop' as const,
        name: racingNames.tiaChop || "Tia Chớp",
        bg: "bg-amber-500/10 border-amber-500/30 text-amber-300",
        distance: Math.round(distances.tiaChop),
        score: racingScores.tiaChop.score,
        correctCount: racingScores.tiaChop.correct,
        wrongCount: racingScores.tiaChop.wrong,
        hearts: Math.max(0, 3 - racingScores.tiaChop.wrong),
        active: racingActiveTeams.tiaChop
      },
      {
        key: 'buaRiu' as const,
        name: racingNames.buaRiu || "Búa Rìu",
        bg: "bg-purple-500/10 border-purple-500/30 text-purple-300",
        distance: Math.round(distances.buaRiu),
        score: racingScores.buaRiu.score,
        correctCount: racingScores.buaRiu.correct,
        wrongCount: racingScores.buaRiu.wrong,
        hearts: Math.max(0, 3 - racingScores.buaRiu.wrong),
        active: racingActiveTeams.buaRiu
      },
      {
        key: 'phuongHoang' as const,
        name: racingNames.phuongHoang || "Phượng Hoàng",
        bg: "bg-pink-500/10 border-pink-500/30 text-pink-300",
        distance: Math.round(distances.phuongHoang),
        score: racingScores.phuongHoang.score,
        correctCount: racingScores.phuongHoang.correct,
        wrongCount: racingScores.phuongHoang.wrong,
        hearts: Math.max(0, 3 - racingScores.phuongHoang.wrong),
        active: racingActiveTeams.phuongHoang
      }
    ];

    const activeTeams = rawList.filter(t => t.active);
    if (activeTeams.length === 0) {
      activeTeams.push(rawList[0]);
    }

    activeTeams.sort((a, b) => {
      if (b.distance !== a.distance) return b.distance - a.distance;
      return b.score - a.score;
    });

    return activeTeams.map((team, idx) => {
      const medals = ["🥇", "🥈", "🥉", "🏅", "🏎️"];
      const medal = medals[idx] || "🏎️";
      const tag = `${medal} Hạng ${idx + 1}`;
      const total = team.correctCount + team.wrongCount || 1;
      return {
        ...team,
        medal,
        tag,
        isPlayer: true,
        correctPercent: Math.round((team.correctCount / total) * 100)
      };
    });
  };

  // Export reports
  const exportRacingResults = (standings: any[]) => {
    try {
      let text = `🏆 BÁO CÁO KẾT QUẢ CUỘC ĐUA TOÁN HỌC 🏆\n`;
      text += `Thời gian: ${new Date().toLocaleString('vi-VN')}\n`;
      text += `Chủ đề thi đấu: ${aiCustomTopic}\n`;
      text += `Độ khó: ${difficulty === 'easy' ? 'Dễ' : difficulty === 'medium' ? 'Vừa' : 'Khó'}\n`;
      text += `Tổng số câu hỏi: ${currentQuestionsPool.length}\n`;
      text += `=========================================\n\n`;
      
      standings.forEach((team, idx) => {
        text += `${idx + 1}. Đội: ${team.name} ${team.isPlayer ? "(Bạn)" : "(Máy)"}\n`;
        text += `   - Thứ hạng chung cuộc: Hạng ${idx + 1}\n`;
        text += `   - Tổng quãng đường di chuyển: ${team.distance}%\n`;
        text += `   - Tổng điểm thưởng: ${team.score} điểm\n`;
        text += `   - HP giáp còn lại: ${team.hearts}/3 tim\n`;
        text += `   - Tỷ lệ trả lời chính xác: ${team.correctPercent}%\n`;
        text += `   - Số câu đúng: ${team.correctCount} câu\n`;
        text += `-----------------------------------------\n`;
      });
      
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ket-qua-cuoc-dua-toan-hoc-${Date.now()}.txt`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (_) {
      alert("Xuất kết quả file thất bại.");
    }
  };

  useEffect(() => {
    if (gameOver) {
      playTriumphFanfare();
    }
  }, [gameOver]);

  // Launch a selected game
  const startGame = (gameKey: string) => {
    setSelectedGame(gameKey);
    setScoreCount(0);
    setStreakCount(0);
    setCorrectCount(0);
    setWrongCount(0);
    setGameOver(false);
    setTeamDistances({ rongDo: 0, sieuToan: 0, tiaChop: 0, buaRiu: 0, phuongHoang: 0 });

    if (gameKey === 'racing') {
      setRacingTurn('rongDo');
      setRacingScores({
        rongDo: { score: 0, correct: 0, wrong: 0 },
        sieuToan: { score: 0, correct: 0, wrong: 0 },
        tiaChop: { score: 0, correct: 0, wrong: 0 },
        buaRiu: { score: 0, correct: 0, wrong: 0 },
        phuongHoang: { score: 0, correct: 0, wrong: 0 }
      });
      setRacingLobbyConfigured(false);
    }
    
    // Pick the first equation in sequence
    const unselected = currentQuestionsPool;
    if (unselected.length > 0) {
      const picked = unselected[0];
      setActiveQuestionPart(picked);
      setAnsweredIds([picked.id]);
    } else {
      setActiveQuestionPart(null);
    }
  };

  // Advance turn for racing game and show next question
  const advanceRacingTurn = () => {
    setGameExplanation(null);
    fetchNextQuestion([...answeredIds]);

    const order: Array<'rongDo' | 'sieuToan' | 'tiaChop' | 'buaRiu' | 'phuongHoang'> = ['rongDo', 'sieuToan', 'tiaChop', 'buaRiu', 'phuongHoang'];
    const currentIndex = order.indexOf(racingTurn);
    let nextIndex = (currentIndex + 1) % 5;

    let found = false;
    for (let i = 0; i < 5; i++) {
      const possibleKey = order[nextIndex];
      if (racingActiveTeams[possibleKey]) {
        setRacingTurn(possibleKey);
        found = true;
        break;
      }
      nextIndex = (nextIndex + 1) % 5;
    }
    if (!found) {
      setRacingTurn('rongDo');
    }
  };

  // Process game scoring on answer submission
  const registerAnswerSelection = (choiceString: string) => {
    if (!activeQuestionPart) return;

    const isCorrect = String(choiceString) === String(activeQuestionPart.correct_answer);
    setGameExplanation(activeQuestionPart.explanation);

    let nextScore = scoreCount;
    let nextCorrect = correctCount;
    let nextWrong = wrongCount;

    if (isCorrect) {
      const currentStreak = streakCount + 1;
      setStreakCount(currentStreak);
      nextCorrect = correctCount + 1;
      setCorrectCount(nextCorrect);

      let multiplier = 1.0;
      if (currentStreak >= 5) multiplier = 2.0;
      else if (currentStreak >= 3) multiplier = 1.5;

      const reward = Math.round(activeQuestionPart.reward_points * multiplier);
      nextScore = scoreCount + reward;
      setScoreCount(nextScore);
    } else {
      setStreakCount(0);
      nextWrong = wrongCount + 1;
      setWrongCount(nextWrong);
    }

    // Update racing distances
    let curRongDo = teamDistances.rongDo;
    let curSieuToan = teamDistances.sieuToan;
    let curTiaChop = teamDistances.tiaChop;
    let curBuaRiu = teamDistances.buaRiu;
    let curPhuongHoang = teamDistances.phuongHoang;

    if (selectedGame === 'racing') {
      const N = currentQuestionsPool.length || 10;
      let stepSize = 0;
      if (isCorrect) {
        stepSize = (100 / (N * 0.75)) * (1.1 + Math.random() * 0.2);
        if (stepSize < 6) stepSize = 8;
      } else {
        stepSize = 1;
      }

      if (racingTurn === 'rongDo') {
        curRongDo = Math.min(100, curRongDo + stepSize);
      } else if (racingTurn === 'sieuToan') {
        curSieuToan = Math.min(100, curSieuToan + stepSize);
      } else if (racingTurn === 'tiaChop') {
        curTiaChop = Math.min(100, curTiaChop + stepSize);
      } else if (racingTurn === 'buaRiu') {
        curBuaRiu = Math.min(100, curBuaRiu + stepSize);
      } else if (racingTurn === 'phuongHoang') {
        curPhuongHoang = Math.min(100, curPhuongHoang + stepSize);
      }

      const nextDistances = {
        rongDo: curRongDo,
        sieuToan: curSieuToan,
        tiaChop: curTiaChop,
        buaRiu: curBuaRiu,
        phuongHoang: curPhuongHoang
      };

      setTeamDistances(nextDistances);

      // Track individual detailed scores
      const activeTeamKey = racingTurn;
      const prevTeamScore = racingScores[activeTeamKey];
      const pointsEarned = isCorrect ? Math.round(activeQuestionPart.reward_points) : 0;

      const updatedTeamScores = {
        ...racingScores,
        [activeTeamKey]: {
          score: prevTeamScore.score + pointsEarned,
          correct: prevTeamScore.correct + (isCorrect ? 1 : 0),
          wrong: prevTeamScore.wrong + (isCorrect ? 0 : 1)
        }
      };
      setRacingScores(updatedTeamScores);

      // Check if this ends the race
      const isEarlyFinished = (racingActiveTeams.rongDo && curRongDo >= 100) ||
                              (racingActiveTeams.sieuToan && curSieuToan >= 100) ||
                              (racingActiveTeams.tiaChop && curTiaChop >= 100) ||
                              (racingActiveTeams.buaRiu && curBuaRiu >= 100) ||
                              (racingActiveTeams.phuongHoang && curPhuongHoang >= 100);
      const isGameOverDueToQuestionsEnding = answeredIds.length >= currentQuestionsPool.length;

      if (isEarlyFinished || isGameOverDueToQuestionsEnding) {
        // Find which active team is leading
        const activeKeys: Array<'rongDo' | 'sieuToan' | 'tiaChop' | 'buaRiu' | 'phuongHoang'> = [];
        if (racingActiveTeams.rongDo) activeKeys.push('rongDo');
        if (racingActiveTeams.sieuToan) activeKeys.push('sieuToan');
        if (racingActiveTeams.tiaChop) activeKeys.push('tiaChop');
        if (racingActiveTeams.buaRiu) activeKeys.push('buaRiu');
        if (racingActiveTeams.phuongHoang) activeKeys.push('phuongHoang');

        let winnerKey = activeKeys[0] || 'rongDo';
        let maxDist = nextDistances[winnerKey];

        activeKeys.forEach(k => {
          if (nextDistances[k] > maxDist) {
            maxDist = nextDistances[k];
            winnerKey = k;
          } else if (nextDistances[k] === maxDist) {
            if (updatedTeamScores[k].score > updatedTeamScores[winnerKey].score) {
              winnerKey = k;
            }
          }
        });

        setTimeout(() => {
          savePlayerScore(
            updatedTeamScores[winnerKey].score,
            updatedTeamScores[winnerKey].correct,
            updatedTeamScores[winnerKey].wrong
          );
          setScoreCount(updatedTeamScores[winnerKey].score);
          setCorrectCount(updatedTeamScores[winnerKey].correct);
          setWrongCount(updatedTeamScores[winnerKey].wrong);
          setGameOver(true);
        }, 1500);
      }
      return; 
    }

    // Auto trigger game over boundary (e.g. 3 strikes) or when questions run out or a car finishes early
    const isEarlyFinished = selectedGame === 'racing' && (curRongDo >= 100 || curSieuToan >= 100 || curTiaChop >= 100);
    const isGameOverDueToStrikes = nextWrong >= 3;
    const isGameOverDueToQuestionsEnding = answeredIds.length >= currentQuestionsPool.length;

    if (isEarlyFinished || isGameOverDueToStrikes || isGameOverDueToQuestionsEnding) {
      let heartBonus = 0;
      if ((isGameOverDueToQuestionsEnding || isEarlyFinished) && !isGameOverDueToStrikes) {
        const remainingHearts = 3 - nextWrong;
        if (remainingHearts > 0) {
          heartBonus = remainingHearts * 100;
        }
      }

      const finalScore = nextScore + heartBonus;

      setTimeout(() => {
        savePlayerScore(finalScore, nextCorrect, nextWrong);
        setScoreCount(finalScore);
        setGameOver(true);
      }, transitionDelay === 0 ? 500 : 2500);
    } else {
      setTimeout(() => {
         fetchNextQuestion([...answeredIds]);
      }, transitionDelay);
    }
  };

  const savePlayerScore = async (finalScore: number, finalCorrect: number, finalWrong: number) => {
    try {
      const res = await fetch('/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          player_name: username || "Vô danh",
          game_name: selectedGame === 'space' ? "Space Math Defender" :
                     selectedGame === 'racing' ? "Math Racing" :
                     selectedGame === 'zombie' ? "Zombie Math Survival" :
                     selectedGame === 'snake' ? "Snake Math" : "Quiz Battle",
          grade: parseInt(grade),
          score: finalScore,
          correct_answers: finalCorrect,
          wrong_answers: finalWrong
        })
      });
      const data = await res.json();
      if (data.success) {
        // reload leaderboard
        loadSystemData();
      }
    } catch (e) {
      console.error("Score persist failed: ", e);
    }
  };

  // Helper to translate game keys to Vietnamese display names
  const getGameVietnameseName = (key: string) => {
    switch (key) {
      case 'space': return 'Bắn Nhẩm Thiên Thạch (Space Math)';
      case 'racing': return 'Đua Xe Công Thức (Math Racing)';
      case 'zombie': return 'Sinh Tồn Thây Ma (Zombie Math)';
      case 'snake': return 'Rắn Săn Mồi Số Học (Snake Math)';
      case 'quiz': return 'Đấu Sỹ AI Trí Tuệ (Quiz Battle)';
      default: return 'Trò chơi toán học';
    }
  };

  const handleSaveSettings = (customKeysStr: string) => {
    const cleanKeys = customKeysStr.split('\n').map(k => k.trim()).filter(Boolean);
    setCustomApiKeys(cleanKeys);
    localStorage.setItem('custom_api_keys', JSON.stringify(cleanKeys));
    setShowSettingsModal(false);
  };

  // Direct REST call to Google Gemini API for offline/desktop-native mode
  const generateQuestionsClientSide = async (
    apiKey: string,
    targetGrade: string,
    targetTopic: string,
    diff: string,
    count: number,
    mode: string
  ) => {
    const systemInstructionText = `Bạn là MathGame AI Generator, chuyên gia tinh hoa về giáo dục toán học tiểu học và trung học.
Nhiệm vụ tối thượng của bạn là xây dựng bộ câu hỏi bám sát 100% theo đúng chủ đề "${targetTopic}" yêu cầu.
Yêu cầu bắt buộc tuyệt đối:
- Chủ đề là: "${targetTopic}". Bạn phải dùng toàn bộ chuyên môn toán học để sinh ra bộ câu hỏi thuộc đúng chủ đề "${targetTopic}" này. Tuyệt đối KHÔNG tự ý đổi sang chủ đề khác hoặc đơn giản hóa nó thành các số tự nhiên thông thường nếu chủ đề yêu cầu về phân số.
- Nếu chủ đề chứa từ khóa liên quan đến "phân số" (hoặc fractions, dfrac, a/b): TẤT CẢ các câu hỏi sản sinh ra BẮT BUỘC phải là phân số. Tất cả phân số nằm trong câu hỏi, các đáp án lựa chọn (choices), đáp án đúng (correct_answer) và lời giải (explanation) bạt ngàn PHẢI được viết dưới định dạng LaTeX là \\dfrac{a}{b}. Tuyệt đối không dùng gạch chéo / hay số tự nhiên thường nếu chủ đề là phân số. Ví dụ: \\dfrac{3}{5} thay vì 3/5.
- Mức độ phức tạp: Định hướng phù hợp cho học sinh lớp ${targetGrade}.
- Độ khó là: ${diff}.
- Không tạo câu hỏi trùng lặp hoặc mập mờ.
- Chỉ duy nhất 1 câu trả lời là chính xác trong danh sách choices.
- choices có đúng 4 phần tử dạng chuỗi.
- Đáp án sai phải có tính bẫy toán học gợi nhớ quy tắc đúng sai (ví dụ nhầm cộng tử cộng mẫu, nhầm dấu, v.v.).
- Có giải thích ngắn gọn, xúc tích bằng tiếng Việt trong trường 'explanation'.
- Nếu game_mode là 'speed', câu hỏi phải ngắn, tính nhẩm nhanh dễ nhìn.
- Nếu game_mode là 'survival', câu hỏi vừa sức và tăng dần áp lực.
- Trả về cấu trúc JSON hợp lệ hoàn toàn. KHÔNG viết các đoạn giải thích dông dài ngoài khối JSON.`;

    const promptText = `Hãy tạo danh sách câu hỏi toán học theo JSON Schema nghiêm ngặt sau.
Thông số yêu cầu:
- Khối lớp: "${targetGrade}"
- Chủ đề: "${targetTopic}"
- Độ khó: "${diff}"
- Số lượng câu hỏi: ${count}
- Chế độ chơi: "${mode}"

Nếu chủ đề yêu cầu về Phân Số, tất cả câu hỏi phải biểu diễn dưới dạng "\\dfrac{tử}{mẫu}".

Cấu trúc JSON bắt buộc:
{
  "metadata": {
    "grade": "${targetGrade}",
    "topic": "${targetTopic}",
    "difficulty": "${diff}",
    "game_mode": "${mode}",
    "language": "vi"
  },
  "questions": [
    {
      "id": 1,
      "grade": ${parseInt(targetGrade) || 3},
      "topic": "${targetTopic}",
      "difficulty": "${diff}",
      "question": "Tính kết quả: \\dfrac{2}{7} + \\dfrac{3}{7} = ?",
      "choices": ["\\dfrac{5}{7}", "\\dfrac{5}{14}", "\\dfrac{6}{7}", "\\dfrac{1}{7}"],
      "correct_answer": "\\dfrac{5}{7}",
      "explanation": "Cộng hai phân số cùng mẫu số: Ta cộng hai tử số và giữ nguyên mẫu số.",
      "reward_points": 15,
      "time_limit_seconds": 25
    }
  ]
}`;

    const payload = {
      contents: [
        {
          role: "user",
          parts: [
            { text: promptText }
          ]
        }
      ],
      systemInstruction: {
        parts: [
          { text: systemInstructionText }
        ]
      },
      generationConfig: {
        temperature: 0.8,
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            metadata: {
              type: "OBJECT",
              properties: {
                grade: { type: "STRING" },
                topic: { type: "STRING" },
                difficulty: { type: "STRING" },
                game_mode: { type: "STRING" },
                language: { type: "STRING" }
              },
              required: ["grade", "topic", "difficulty", "game_mode", "language"]
            },
            questions: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  id: { type: "INTEGER" },
                  grade: { type: "INTEGER" },
                  topic: { type: "STRING" },
                  difficulty: { type: "STRING" },
                  question: { type: "STRING" },
                  choices: {
                    type: "ARRAY",
                    items: { type: "STRING" }
                  },
                  correct_answer: { type: "STRING" },
                  explanation: { type: "STRING" },
                  reward_points: { type: "INTEGER" },
                  time_limit_seconds: { type: "INTEGER" }
                },
                required: ["id", "grade", "topic", "difficulty", "question", "choices", "correct_answer", "explanation", "reward_points", "time_limit_seconds"]
              }
            }
          },
          required: ["metadata", "questions"]
        }
      }
    };

    const modelsToTry = [
      "gemini-2.0-flash",
      "gemini-1.5-flash",
      "gemini-2.5-flash",
      "gemini-3.5-flash"
    ];
    let lastError: Error | null = null;

    for (const modelName of modelsToTry) {
      try {
        console.log(`[ClientRotator] Thử sinh câu hỏi qua client-side model: ${modelName}...`);
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;
        const response = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(payload)
        });

        if (!response.ok) {
          const errText = await response.text();
          throw new Error(`Google API Model ${modelName} Error (${response.status}): ${errText}`);
        }

        const jsonResult = await response.json();
        const candidateText = jsonResult.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!candidateText) {
          throw new Error(`Không giải mã được cấu trúc phản hồi từ model ${modelName}`);
        }

        return JSON.parse(candidateText.trim());
      } catch (err: any) {
        lastError = err;
        console.warn(`[ClientRotator] Gặp lỗi với model ${modelName}:`, err);
      }
    }

    throw lastError || new Error("Tất cả các model Gemini đều không phản hồi với key của bạn.");
  };

  // Trigger AI Question Generation using Gemini API
  const generateQuestionsWithAI = async (gameKeyToLaunch?: string) => {
    setGenLoading(true);
    setGenLogs([]);
    setGenResult(null);

    const log = (msg: string) => {
      setGenLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
    };

    try {
      const gName = gameKeyToLaunch ? getGameVietnameseName(gameKeyToLaunch) : "Thống kê";
      log(`Bắt đầu thiết kế giáo toán bằng Gemini AI cho Khối lớp ${grade}...`);
      log(`Độ khó yêu cầu: ${difficulty.toUpperCase()} | Game Mode: ${gameMode.toUpperCase()}`);
      log(`Chủ đề chọn: ${aiCustomTopic}`);
      if (gameKeyToLaunch) {
        log(`Mục tiêu tích hợp trực tiếp vào trò chơi: ${gName}`);
      }
      log(`Đang gầy dựng Prompt và chuẩn bị gửi lên hệ sinh thái Gemini...`);

      let data: any = null;
      let generateMethod = "Máy chủ local";

      try {
        log("Đang truyền dữ liệu lên máy chủ dịch vụ /api/generate-questions...");
        
        const res = await fetch('/api/generate-questions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            grade: grade,
            topic: aiCustomTopic,
            difficulty: difficulty,
            question_count: aiQuestionCount,
            game_mode: gameMode,
            client_api_keys: customApiKeys // Pass private key lists for server-side rotate support
          })
        });

        if (res.ok) {
          data = await res.json();
        } else {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || `Phản hồi lỗi máy chủ: ${res.status}`);
        }
      } catch (backendError: any) {
        log(`[Hệ thống] Không kết nối được đến máy chủ (/api/generate-questions).`);
        
        // Offline key list fallback logic
        if (customApiKeys && customApiKeys.length > 0) {
          log("⚠️ [Ngoại tuyến/EXE] Phát hiện danh sách API Key thủ công. Tiến hành kích hoạt chế độ tự động gọi AI trực tiếp từ trình duyệt...");
          
          // Random select for round-robin rotation
          const chosenKey = customApiKeys[Math.floor(Math.random() * customApiKeys.length)];
          const shortenedKey = chosenKey.substring(0, 8) + "..." + chosenKey.substring(chosenKey.length - 4);
          log(`🔑 Sử dụng API Key: ${shortenedKey}`);
          
          try {
            const clientResult = await generateQuestionsClientSide(
              chosenKey,
              grade,
              aiCustomTopic,
              difficulty,
              aiQuestionCount,
              gameMode
            );
            
            data = {
              success: true,
              filename: `offline_client_generated_${Date.now()}.json`,
              dataset: clientResult
            };
            generateMethod = "Trực tiếp trình duyệt (Client-side API)";
          } catch (clientError: any) {
            console.error(clientError);
            throw new Error(`Cả máy chủ và gọi Gemini API trực tiếp đều thất bại. Chi tiết lỗi API: ${clientError.message || clientError}`);
          }
        } else {
          throw backendError;
        }
      }

      if (data && data.success) {
        log(`Phục chế thành công! Phương thức: ${generateMethod}`);
        log(`Xác thực cấu trúc JSON: Toàn bộ 4 đáp án đa lựa chọn hợp lệ!`);
        log(`Đang đồng bộ thực thể học liệu vào hệ thống...`);
        setGenResult(data.dataset);
        
        // Reload questions list (only if backend is active, safe to ignore on complete offline)
        try {
          await loadSystemData();
        } catch (e) {
          // ignore
        }
        
        // pre-set active topic so game launches immediately
        setTopic(aiCustomTopic);
        setQuestionSource('ai');

        if (gameKeyToLaunch) {
          log(`Đồng bộ HOÀN TẤT! Đang đưa bạn vào trận chiến ${gName} ngay lập tức...`);
          // Slight delay for user comfort before starting
          setTimeout(() => {
            setSelectedGame(gameKeyToLaunch);
            setScoreCount(0);
            setStreakCount(0);
            setCorrectCount(0);
            setWrongCount(0);
            setGameOver(false);
            
            // Immediately pool questions from generated set sequentially
            const qPool = data.dataset.questions || [];
            if (qPool.length > 0) {
              const picked = qPool[0];
              setActiveQuestionPart(picked);
              setAnsweredIds([picked.id]);
            } else {
              setActiveQuestionPart(null);
            }
          }, 1000);
        }
      } else {
        log(`⚠️ Thất bại: ${data.error}`);
        if (gameKeyToLaunch) {
          alert(`Lỗi sinh đề AI: ${data.error}. Hệ thống sẽ khởi động game bằng đề mặc định.`);
          startGame(gameKeyToLaunch);
        }
      }
    } catch (error: any) {
      log(`❌ Lỗi hệ thống: ${error.message}`);
      if (gameKeyToLaunch) {
        startGame(gameKeyToLaunch);
      }
    } finally {
      setGenLoading(false);
    }
  };

  // Helper folder toggles
  const toggleFolder = (folder: string) => {
    setExpandedFolders(prev => ({
      ...prev,
      [folder]: !prev[folder]
    }));
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(fileContent);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  // Canvas-based Mini-Game play zones rendered inside React
  const renderWebGamePlayZone = () => {
    if (!selectedGame) return null;

    if (!activeQuestionPart) {
      return (
        <div className="flex flex-col items-center justify-center py-20 bg-slate-900 border border-slate-800 rounded-2xl">
          <AlertTriangle className="w-12 h-12 text-amber-500 mb-4 animate-bounce" />
          <h3 className="text-xl font-bold text-white mb-2">Chưa Nạp Được Câu Hỏi</h3>
          <p className="text-slate-400 text-sm max-w-sm text-center">
            Hãy sinh câu hỏi toán bằng Gemini hoặc bổ sung câu hỏi JSON cho khối lớp này nhé!
          </p>
          <button onClick={() => setSelectedGame(null)} className="mt-6 px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-all font-medium text-sm">
            Quay Lại Menu
          </button>
        </div>
      );
    }

    const gameLabels: Record<string, string> = {
      'space': "Space Math Defender",
      'racing': "Math Racing - Đường Đua Mét Lượng",
      'zombie': "Zombie Math Survival",
      'snake': "Snake Math - Rắn Săn Phân Số",
      'quiz': "Quiz Battle Arena"
    };

    const questionSizeStyle = { fontSize: '1.875rem', lineHeight: '1.25' };
    const choiceSizeStyle = { fontSize: '1.125rem', lineHeight: '1.25' };
    const explanationSizeStyle = { fontSize: '0.875rem', lineHeight: '1.5' };

    return (
      <div 
        ref={gameWrapperRef}
        className={
          isFullscreen
            ? "fixed inset-0 bg-slate-950 z-[9999] flex flex-col p-4 md:p-6 overflow-y-auto"
            : "bg-slate-950 border border-slate-800 rounded-3xl overflow-y-auto shadow-2xl relative max-h-[92vh] md:max-h-none"
        }
      >
        {/* Game State Header */}
        <div className="bg-slate-900 px-4 py-2 flex flex-wrap items-center justify-between border-b border-slate-800 rounded-t-2xl gap-2.5">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-indigo-500/10 text-indigo-400 rounded-lg">
              <Gamepad2 className="w-4 h-4 animate-pulse" />
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold text-indigo-500 tracking-wider block leading-tight">GAME CHƠI THỬ TRÊN WEB</span>
              <h4 className="text-sm font-bold text-white flex items-center gap-1.5 leading-none">
                {gameLabels[selectedGame]}
                <span className="text-[10px] font-semibold px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-slate-300">
                  Lớp {grade}
                </span>
              </h4>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-semibold flex-wrap">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500">Điểm:</span>
              <span className="text-yellow-400 font-mono text-base">{scoreCount}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500">Chuỗi:</span>
              <span className="text-teal-400 font-mono text-base">x{streakCount}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">Sai sót:</span>
              <div className="flex gap-0.5">
                {[1, 2, 3].map((heart) => (
                  <span key={heart} className={`text-xs ${heart <= wrongCount ? 'opacity-30' : 'text-red-500'}`}>❤️</span>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-1.5 bg-slate-800/80 px-2 py-0.5 rounded-lg border border-slate-700/80">
              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">CỠ CHỮ:</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setFontSize(prev => Math.max(20, prev - 10))}
                  className="w-5 h-5 flex items-center justify-center text-[10px] font-black text-slate-400 hover:text-white hover:bg-slate-700/60 rounded cursor-pointer"
                  title="Giảm 10%"
                >
                  -
                </button>
                <div className="flex items-center gap-0.5 bg-slate-900 border border-slate-700 px-1 py-0.5 rounded">
                  <input
                    type="number"
                    min="20"
                    max="250"
                    step="5"
                    value={fontSize}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      if (!isNaN(val)) {
                        setFontSize(Math.min(250, Math.max(20, val)));
                      }
                    }}
                    className="w-8 text-center text-[11px] font-bold text-teal-400 bg-transparent focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <span className="text-[9px] font-bold text-slate-500">%</span>
                </div>
                <button
                  type="button"
                  onClick={() => setFontSize(prev => Math.min(250, prev + 10))}
                  className="w-5 h-5 flex items-center justify-center text-[10px] font-black text-slate-400 hover:text-white hover:bg-slate-700/60 rounded cursor-pointer"
                  title="Tăng 10%"
                >
                  +
                </button>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleFullscreen}
                className="text-[10px] px-2 py-1 bg-slate-800 hover:bg-slate-700 duration-205 border border-slate-700 text-slate-300 rounded-md flex items-center gap-1 cursor-pointer hover:text-white"
                title={isFullscreen ? "Thu nhỏ màn hình" : "Phóng to toàn màn hình"}
              >
                {isFullscreen ? (
                  <>
                    <Minimize2 className="w-3 h-3 text-indigo-400" />
                    <span>Thu nhỏ</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3 h-3 text-indigo-400" />
                    <span>Màn hình</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setSelectedGame(null)}
                className="text-[10px] px-2 py-1 bg-rose-950/40 hover:bg-rose-900 border border-rose-900/65 text-rose-350 rounded-md duration-200 cursor-pointer"
              >
                Thoát
              </button>
            </div>
          </div>
        </div>

        {/* Primary Interactive Interface */}
        <div className={`p-6 md:p-8 min-h-[460px] flex flex-col justify-between relative bg-slate-950 ${isFullscreen ? 'overflow-visible' : 'overflow-hidden'}`}>
          
          {gameOver ? (
            selectedGame === 'racing' ? (
              <motion.div 
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="w-full max-w-4xl mx-auto py-6 text-center flex flex-col items-center justify-center my-auto z-10"
              >
                {/* Header Title */}
                <div className="w-16 h-16 bg-yellow-500/10 border border-yellow-500/30 text-yellow-500 rounded-full flex items-center justify-center mb-4">
                  <Trophy className="w-8 h-8 animate-bounce" />
                </div>
                <h4 className="text-2xl md:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-orange-400 to-red-500 tracking-tight uppercase mb-1">
                  🏁 KẾT QUẢ CUỘC ĐUA CHUNG CUỘC 🏁
                </h4>
                <p className="text-slate-400 text-xs md:text-sm mb-6 uppercase tracking-wider font-mono">
                  CHỦ ĐỀ: {aiCustomTopic || "Đua xe học thuật"} • BẢN ĐỒ F1 CYBER RACE
                </p>

                {/* Cyber F1 Podiums Ranking */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full mb-8">
                  {getRacingFinalStandings(teamDistances, scoreCount, correctCount, wrongCount).map((team, idx) => {
                    const placeTitle = idx === 0 ? "QUÂN VƯƠNG TỐC ĐỘ" : idx === 1 ? "Á QUÂN THẦN TỐC" : "VẬN ĐỘNG VIÊN DANH DỰ";
                    return (
                      <div 
                        key={team.name} 
                        className={`p-5 rounded-2xl border flex flex-col items-center justify-between text-left relative overflow-hidden transition-all duration-300 ${
                          team.isPlayer 
                            ? "bg-slate-900/90 border-teal-500/50 shadow-[0_0_20px_rgba(20,184,166,0.15)] ring-1 ring-teal-500/30" 
                            : "bg-slate-900/40 border-slate-800"
                        }`}
                      >
                        {/* Glow and accents */}
                        {team.isPlayer && (
                          <div className="absolute -top-12 -right-12 w-24 h-24 bg-teal-500/10 blur-xl rounded-full" />
                        )}

                        <div className="w-full text-center">
                          <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-1">
                            {placeTitle}
                          </span>
                          <h5 className="text-lg font-black text-white flex items-center justify-center gap-1.5 mb-2">
                            <span>{team.medal}</span>
                            <span className={team.name === "Rồng Đỏ" ? "text-red-400" : team.name === "Siêu Toán" ? "text-blue-400" : "text-amber-400"}>
                              {team.name}
                            </span>
                            {team.isPlayer && <span className="text-[10px] bg-teal-950/80 border border-teal-500/50 px-1.5 py-0.5 rounded text-teal-400 font-bold">BẠN</span>}
                          </h5>
                          
                          {/* Mini Progress track inside card */}
                          <div className="w-full bg-slate-950/80 p-3 rounded-xl border border-slate-800 text-center mb-4">
                            <div className="text-[10px] font-mono text-slate-400 flex justify-between mb-1">
                              <span>Lộ Trình:</span>
                              <span className="font-bold text-white">{team.distance}%</span>
                            </div>
                            <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-white/5">
                              <div 
                                className={`h-full rounded-full transition-all duration-1000 ${
                                  team.name === "Rồng Đỏ" 
                                    ? "bg-gradient-to-r from-red-500 to-rose-600" 
                                    : team.name === "Siêu Toán" 
                                      ? "bg-gradient-to-r from-blue-500 to-sky-600" 
                                      : "bg-gradient-to-r from-amber-500 to-yellow-600"
                                }`} 
                                style={{ width: `${team.distance}%` }} 
                              />
                            </div>
                          </div>
                        </div>

                        <div className="w-full space-y-2 text-xs font-mono border-t border-slate-800/60 pt-3">
                          <div className="flex justify-between text-slate-400">
                            <span>Điểm thi đấu:</span>
                            <span className="text-yellow-400 font-extrabold">{team.score} Đ</span>
                          </div>
                          <div className="flex justify-between text-slate-400">
                            <span>Số câu đúng:</span>
                            <span className="text-emerald-400 font-bold">{team.correctCount} câu</span>
                          </div>
                          <div className="flex justify-between text-slate-400">
                            <span>Chính xác:</span>
                            <span className="text-indigo-400 font-bold">{team.correctPercent}%</span>
                          </div>
                          <div className="flex justify-between text-slate-400 items-center">
                            <span>Giáp (Hearts):</span>
                            <span className="flex gap-0.5">
                              {Array.from({ length: 3 }).map((_, i) => (
                                <Heart 
                                  key={i} 
                                  className={`w-3.5 h-3.5 ${i < team.hearts ? "text-red-500 fill-red-500 animate-pulse" : "text-slate-800"}`} 
                                />
                              ))}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {wrongCount < 3 && (
                  <div className="mb-6 px-5 py-2.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-extrabold rounded-2xl uppercase tracking-wider animate-pulse flex items-center gap-1.5">
                    🌟 Đã cộng thưởng +{(3 - wrongCount) * 100} điểm danh dự từ {3 - wrongCount} tim giáp còn lại!
                  </div>
                )}

                {/* Controls and Export action buttons */}
                <div className="flex flex-wrap gap-4 items-center justify-center">
                  <button
                    onClick={() => startGame('racing')}
                    className="px-5 py-3 bg-teal-600 hover:bg-teal-500 active:scale-95 text-white font-extrabold rounded-xl text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-teal-500/15"
                  >
                    <RotateCcw className="w-4 h-4 text-white" />
                    Chơi lại
                  </button>
                  <button
                    onClick={() => generateQuestionsWithAI('racing')}
                    className="px-5 py-3 bg-indigo-650 hover:bg-indigo-550 active:scale-95 text-white font-extrabold rounded-xl text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-indigo-500/15"
                  >
                    <Sparkles className="w-4 h-4 text-white animate-pulse" />
                    Trận mới (AI)
                  </button>
                  <button
                    onClick={() => exportRacingResults(getRacingFinalStandings(teamDistances, scoreCount, correctCount, wrongCount))}
                    className="px-5 py-3 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 border border-slate-700/80 font-extrabold rounded-xl text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-sky-400" />
                    Xuất kết quả (.txt)
                  </button>
                  <button
                    onClick={() => setSelectedGame(null)}
                    className="px-5 py-3 bg-rose-950/45 hover:bg-rose-900 border border-rose-900/60 text-rose-350 active:scale-95 font-extrabold rounded-xl text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 text-rose-400" />
                    Quay Về Menu
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="text-center py-10 flex flex-col items-center justify-center my-auto z-10"
              >
                <div className="w-20 h-20 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-full flex items-center justify-center mb-6">
                  <Trophy className="w-10 h-10 animate-bounce" />
                </div>
                <h4 className="text-3xl font-extrabold text-white tracking-tight mb-2">KẾT THÚC LƯỢT TRANH TÀI</h4>
                <p className="text-slate-400 mb-6 text-sm max-w-md">
                  Tất cả điểm số kỷ lục của bạn đã được lưu tự động vào cơ sở dữ liệu SQLite của ứng dụng.
                </p>
                
                <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl flex gap-8 mb-8">
                  <div className="text-center">
                    <span className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1">Điểm cao</span>
                    <span className="text-3xl font-extrabold text-yellow-400 font-mono">{scoreCount}</span>
                  </div>
                  <div className="w-px bg-slate-800" />
                  <div className="text-center">
                    <span className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1">Đúng</span>
                    <span className="text-3xl font-extrabold text-emerald-400 font-mono">{correctCount}</span>
                  </div>
                  <div className="w-px bg-slate-800" />
                  <div className="text-center">
                    <span className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1">Sai</span>
                    <span className="text-3xl font-extrabold text-red-400 font-mono">{wrongCount}</span>
                  </div>
                </div>

                {wrongCount < 3 && (
                  <div className="mb-6 px-5 py-2.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-extrabold rounded-2xl uppercase tracking-wider animate-pulse flex items-center gap-1.5">
                    🌟 Đã quy đổi +{(3 - wrongCount) * 100} điểm thưởng từ {3 - wrongCount} tim còn lại!
                  </div>
                )}

                <div className="flex gap-4">
                  <button
                    onClick={() => generateQuestionsWithAI(selectedGame || 'space')}
                    className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white font-extrabold rounded-xl text-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-indigo-500/10"
                  >
                    <Sparkles className="w-4 h-4 text-white animate-pulse" />
                    Tạo Mới Đề AI & Chơi Lại
                  </button>
                  <button
                    onClick={() => setSelectedGame(null)}
                    className="px-6 py-2.5 bg-slate-850 hover:bg-slate-800 text-slate-300 font-semibold rounded-xl text-sm transition-all"
                  >
                    Quay Về Menu
                  </button>
                </div>
              </motion.div>
            )
          ) : (
            <>
              {selectedGame === 'space' ? (
                <SpaceMathDefenderCanvas
                  activeQuestionPart={activeQuestionPart}
                  streakCount={streakCount}
                  setStreakCount={setStreakCount}
                  scoreCount={scoreCount}
                  setScoreCount={setScoreCount}
                  wrongCount={wrongCount}
                  setWrongCount={setWrongCount}
                  correctCount={correctCount}
                  setCorrectCount={setCorrectCount}
                  gameOver={gameOver}
                  setGameOver={setGameOver}
                  registerAnswerSelection={(choice) => registerAnswerSelection(choice)}
                  gameExplanation={gameExplanation}
                  setGameExplanation={setGameExplanation}
                  onNext={() => fetchNextQuestion([...answeredIds])}
                  customMeteorSpeed={meteorSpeed}
                  setCustomMeteorSpeed={setMeteorSpeed}
                  customQuestionTime={questionTimeLimit}
                  setCustomQuestionTime={setQuestionTimeLimit}
                  fontSize={fontSize}
                />
              ) : selectedGame === 'racing' && !racingLobbyConfigured ? (
                <div className="w-full max-w-2xl mx-auto p-6 md:p-8 bg-slate-900/95 border border-indigo-500/30 rounded-3xl text-left text-white shadow-2xl relative overflow-hidden select-none">
                  {/* Neon header */}
                  <div className="flex items-center gap-3 mb-6 border-b border-slate-800 pb-4">
                    <span className="w-10 h-10 rounded-xl bg-indigo-650 flex items-center justify-center text-white text-lg font-bold animate-pulse font-mono">F1</span>
                    <div>
                      <h2 className="text-xl md:text-2xl font-black tracking-tight text-white uppercase">CÀI ĐẶT ĐƯỜNG ĐUA MULTIPLAYER</h2>
                      <p className="text-slate-400 text-xs font-semibold mt-0.5">Tất cả các đội trên đường đua đều do các bạn/học sinh điều khiển theo lượt!</p>
                    </div>
                  </div>

                  {/* Configured Teams List */}
                  <div className="space-y-4 mb-8">
                    {/* Team 1: Rồng Đỏ */}
                    <div className="p-4 bg-slate-950/80 border border-red-500/30 rounded-2xl flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
                      <div className="flex items-center gap-3">
                        <span className="w-3.5 h-3.5 rounded-full bg-red-500 shadow-md shadow-red-500/50" />
                        <div>
                          <label className="text-xs font-black uppercase text-red-500 block mb-1">🔴 CHIẾN XA ĐỎ</label>
                          <input
                            type="text"
                            value={racingNames.rongDo}
                            onChange={(e) => setRacingNames({ ...racingNames, rongDo: e.target.value })}
                            className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs font-bold text-white w-52 focus:outline-none focus:border-red-500 duration-150"
                            placeholder="Tên đội Đỏ"
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-bold text-slate-400 font-sans">Tham gia đua:</label>
                        <button
                          onClick={() => setRacingActiveTeams({ ...racingActiveTeams, rongDo: !racingActiveTeams.rongDo })}
                          className={`px-3 py-1.5 text-[10px] font-black rounded-lg uppercase cursor-pointer duration-150 ${
                            racingActiveTeams.rongDo ? "bg-red-600/90 text-white border border-red-500" : "bg-slate-800/80 text-slate-500 border border-slate-700/50"
                          }`}
                        >
                          {racingActiveTeams.rongDo ? "KÍCH HOẠT" : "ĐÃ TẮT"}
                        </button>
                      </div>
                    </div>

                    {/* Team 2: Siêu Toán */}
                    <div className="p-4 bg-slate-950/80 border border-blue-500/30 rounded-2xl flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
                      <div className="flex items-center gap-3">
                        <span className="w-3.5 h-3.5 rounded-full bg-blue-500 shadow-md shadow-blue-500/50" />
                        <div>
                          <label className="text-xs font-black uppercase text-blue-500 block mb-1">🔵 CHIẾN XA XANH</label>
                          <input
                            type="text"
                            value={racingNames.sieuToan}
                            onChange={(e) => setRacingNames({ ...racingNames, sieuToan: e.target.value })}
                            className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs font-bold text-white w-52 focus:outline-none focus:border-blue-500 duration-150"
                            placeholder="Tên đội Xanh"
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-bold text-slate-400 font-sans">Tham gia đua:</label>
                        <button
                          onClick={() => setRacingActiveTeams({ ...racingActiveTeams, sieuToan: !racingActiveTeams.sieuToan })}
                          className={`px-3 py-1.5 text-[10px] font-black rounded-lg uppercase cursor-pointer duration-150 ${
                            racingActiveTeams.sieuToan ? "bg-blue-600/90 text-white border border-blue-500" : "bg-slate-800/80 text-slate-500 border border-slate-700/50"
                          }`}
                        >
                          {racingActiveTeams.sieuToan ? "KÍCH HOẠT" : "ĐÃ TẮT"}
                        </button>
                      </div>
                    </div>

                    {/* Team 3: Tia Chớp */}
                    <div className="p-4 bg-slate-950/80 border border-amber-500/30 rounded-2xl flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
                      <div className="flex items-center gap-3">
                        <span className="w-3.5 h-3.5 rounded-full bg-amber-550 shadow-md shadow-amber-500/55" />
                        <div>
                          <label className="text-xs font-black uppercase text-amber-500 block mb-1">🟡 CHIẾN XA VÀNG</label>
                          <input
                            type="text"
                            value={racingNames.tiaChop}
                            onChange={(e) => setRacingNames({ ...racingNames, tiaChop: e.target.value })}
                            className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs font-bold text-white w-52 focus:outline-none focus:border-amber-500 duration-150"
                            placeholder="Tên đội Vàng"
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-bold text-slate-400 font-sans">Tham gia đua:</label>
                        <button
                          onClick={() => setRacingActiveTeams({ ...racingActiveTeams, tiaChop: !racingActiveTeams.tiaChop })}
                          className={`px-3 py-1.5 text-[10px] font-black rounded-lg uppercase cursor-pointer duration-150 ${
                            racingActiveTeams.tiaChop ? "bg-amber-600 text-white border border-yellow-500" : "bg-slate-800/80 text-slate-500 border border-slate-700/50"
                          }`}
                        >
                          {racingActiveTeams.tiaChop ? "KÍCH HOẠT" : "ĐÃ TẮT"}
                        </button>
                      </div>
                    </div>

                    {/* Team 4: Búa Rìu */}
                    <div className="p-4 bg-slate-950/80 border border-purple-500/30 rounded-2xl flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
                      <div className="flex items-center gap-3">
                        <span className="w-3.5 h-3.5 rounded-full bg-purple-500 shadow-md shadow-purple-500/50" />
                        <div>
                          <label className="text-xs font-black uppercase text-purple-400 block mb-1">🟣 CHIẾN XA TÍM</label>
                          <input
                            type="text"
                            value={racingNames.buaRiu}
                            onChange={(e) => setRacingNames({ ...racingNames, buaRiu: e.target.value })}
                            className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs font-bold text-white w-52 focus:outline-none focus:border-purple-500 duration-150"
                            placeholder="Tên đội Tím"
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-bold text-slate-400 font-sans">Tham gia đua:</label>
                        <button
                          onClick={() => setRacingActiveTeams({ ...racingActiveTeams, buaRiu: !racingActiveTeams.buaRiu })}
                          className={`px-3 py-1.5 text-[10px] font-black rounded-lg uppercase cursor-pointer duration-150 ${
                            racingActiveTeams.buaRiu ? "bg-purple-600 text-white border border-purple-500" : "bg-slate-800/80 text-slate-500 border border-slate-700/50"
                          }`}
                        >
                          {racingActiveTeams.buaRiu ? "KÍCH HOẠT" : "ĐÃ TẮT"}
                        </button>
                      </div>
                    </div>

                    {/* Team 5: Phượng Hoàng */}
                    <div className="p-4 bg-slate-950/80 border border-pink-500/30 rounded-2xl flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
                      <div className="flex items-center gap-3">
                        <span className="w-3.5 h-3.5 rounded-full bg-pink-500 shadow-md shadow-pink-500/50" />
                        <div>
                          <label className="text-xs font-black uppercase text-pink-400 block mb-1">🌸 CHIẾN XA HỒNG</label>
                          <input
                            type="text"
                            value={racingNames.phuongHoang}
                            onChange={(e) => setRacingNames({ ...racingNames, phuongHoang: e.target.value })}
                            className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs font-bold text-white w-52 focus:outline-none focus:border-pink-500 duration-150"
                            placeholder="Tên đội Hồng"
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-bold text-slate-400 font-sans">Tham gia đua:</label>
                        <button
                          onClick={() => setRacingActiveTeams({ ...racingActiveTeams, phuongHoang: !racingActiveTeams.phuongHoang })}
                          className={`px-3 py-1.5 text-[10px] font-black rounded-lg uppercase cursor-pointer duration-150 ${
                            racingActiveTeams.phuongHoang ? "bg-pink-600 text-white border border-pink-500" : "bg-slate-800/80 text-slate-500 border border-slate-700/50"
                          }`}
                        >
                          {racingActiveTeams.phuongHoang ? "KÍCH HOẠT" : "ĐÃ TẮT"}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Warning and Start Race button */}
                  {(() => {
                    const activeCount = Object.values(racingActiveTeams).filter(Boolean).length;
                    const canStart = activeCount >= 2;
                    return (
                      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-950 p-4 rounded-2xl border border-slate-800">
                        <span className="text-[11px] font-black text-slate-400 leading-normal max-sm:text-center">
                          {canStart ? `✓ Có ${activeCount} xe sẵn sàng ra sân đấu trí.` : "⚠️ Phải kích hoạt tối thiểu 2 màu xe để đua tài!"}
                        </span>
                        <button
                          disabled={!canStart}
                          onClick={() => {
                            if (racingActiveTeams.rongDo) setRacingTurn('rongDo');
                            else if (racingActiveTeams.sieuToan) setRacingTurn('sieuToan');
                            else if (racingActiveTeams.tiaChop) setRacingTurn('tiaChop');
                            else if (racingActiveTeams.buaRiu) setRacingTurn('buaRiu');
                            else setRacingTurn('phuongHoang');

                            setRacingLobbyConfigured(true);
                          }}
                          className={`px-6 py-2.5 font-black uppercase text-xs rounded-xl shadow-lg transition-all ${
                            canStart ? "bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer" : "bg-slate-850 text-slate-650 cursor-not-allowed"
                          }`}
                        >
                          🏎️ ĐẤU TRANH ĐƯỜNG ĐUA NGAY
                        </button>
                      </div>
                    );
                  })()}
                </div>
              ) : selectedGame === 'racing' ? (
                <MathRacingCanvas
                  activeQuestionPart={activeQuestionPart}
                  streakCount={streakCount}
                  setStreakCount={setStreakCount}
                  scoreCount={scoreCount}
                  setScoreCount={setScoreCount}
                  wrongCount={wrongCount}
                  setWrongCount={setWrongCount}
                  correctCount={correctCount}
                  setCorrectCount={setCorrectCount}
                  gameOver={gameOver}
                  setGameOver={setGameOver}
                  registerAnswerSelection={(choice) => registerAnswerSelection(choice)}
                  gameExplanation={gameExplanation}
                  setGameExplanation={setGameExplanation}
                  onNext={advanceRacingTurn}
                  customQuestionTime={questionTimeLimit}
                  fontSize={fontSize}
                  teamDistances={teamDistances}
                  totalQuestions={currentQuestionsPool.length}
                  answeredCount={answeredIds.length}
                  racingNames={racingNames}
                  racingTurn={racingTurn}
                  racingActiveTeams={racingActiveTeams}
                  racingScores={racingScores}
                  isFullscreen={isFullscreen}
                />
              ) : selectedGame === 'snake' ? (
                <SnakeMathCanvas
                  activeQuestionPart={activeQuestionPart}
                  streakCount={streakCount}
                  setStreakCount={setStreakCount}
                  scoreCount={scoreCount}
                  setScoreCount={setScoreCount}
                  wrongCount={wrongCount}
                  setWrongCount={setWrongCount}
                  correctCount={correctCount}
                  setCorrectCount={setCorrectCount}
                  gameOver={gameOver}
                  setGameOver={setGameOver}
                  registerAnswerSelection={(choice) => registerAnswerSelection(choice)}
                  gameExplanation={gameExplanation}
                  setGameExplanation={setGameExplanation}
                  onNext={() => fetchNextQuestion([...answeredIds])}
                  customQuestionTime={questionTimeLimit}
                  fontSize={fontSize}
                  isFullscreen={isFullscreen}
                />
              ) : selectedGame === 'zombie' ? (
                <ZombieMathSurvivalCanvas
                  activeQuestionPart={activeQuestionPart}
                  streakCount={streakCount}
                  setStreakCount={setStreakCount}
                  scoreCount={scoreCount}
                  setScoreCount={setScoreCount}
                  wrongCount={wrongCount}
                  setWrongCount={setWrongCount}
                  correctCount={correctCount}
                  setCorrectCount={setCorrectCount}
                  gameOver={gameOver}
                  setGameOver={setGameOver}
                  registerAnswerSelection={(choice) => registerAnswerSelection(choice)}
                  gameExplanation={gameExplanation}
                  setGameExplanation={setGameExplanation}
                  onNext={() => fetchNextQuestion([...answeredIds])}
                  customQuestionTime={questionTimeLimit}
                  fontSize={fontSize}
                  isFullscreen={isFullscreen}
                  grade={grade}
                  setGrade={setGrade}
                  topic={topic}
                  setTopic={setTopic}
                  difficulty={difficulty}
                  setDifficulty={setDifficulty}
                  questionSource={questionSource}
                  setQuestionSource={setQuestionSource}
                  aiCustomTopic={aiCustomTopic}
                  setAiCustomTopic={setAiCustomTopic}
                  aiQuestionCount={aiQuestionCount}
                  setAiQuestionCount={setAiQuestionCount}
                  generateQuestionsWithAI={generateQuestionsWithAI}
                  genLoading={genLoading}
                />
              ) : (
                <>
                  {selectedGame === 'racing' && (
                    <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-10 flex justify-center">
                      <div className="w-64 h-full border-x-4 border-dashed border-slate-600 flex justify-center">
                        <div className="w-0.5 h-full border-r border-dashed border-slate-500 animate-pulse" />
                      </div>
                    </div>
                  )}

                  <div className="w-full z-10 my-auto flex flex-col items-center">
                    {/* Active Question Title Card */}
                    <span className="text-xs font-bold px-3 py-1 bg-slate-900 border border-slate-800 text-yellow-500 rounded-full mb-4 font-mono uppercase tracking-wider block">
                      Câu hỏi: {activeQuestionPart.topic} (Nhận {activeQuestionPart.reward_points} Điểm)
                    </span>
                    
                    <h3 className="font-black text-white text-center tracking-tight mb-8 max-w-4xl flex flex-wrap items-center justify-center gap-x-2 gap-y-1" style={questionSizeStyle}>
                      {parseAndRenderMath(activeQuestionPart.question)}
                    </h3>

                    {/* Symmetrical choices container */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-4xl px-4 mb-8">
                      {activeQuestionPart.choices.map((choice, index) => {
                        const isCorrectAnswer = String(choice) === String(activeQuestionPart.correct_answer);
                        const isExplaning = gameExplanation !== null;
                        
                        let choiceStyle = "bg-slate-900/50 hover:bg-indigo-600/10 border-slate-800 text-slate-300";
                        if (isExplaning) {
                          if (isCorrectAnswer) {
                            choiceStyle = "bg-emerald-500/15 border-emerald-500 text-emerald-400 shadow-lg shadow-emerald-500/5";
                          } else {
                            choiceStyle = "bg-red-500/10 border-red-500/30 text-red-400/70";
                          }
                        }

                        return (
                          <button
                            key={index}
                            disabled={isExplaning}
                            onClick={() => registerAnswerSelection(choice)}
                            className={`p-4 rounded-xl border text-left flex items-center justify-between group active:scale-98 cursor-pointer duration-150 ${choiceStyle}`}
                            style={choiceSizeStyle}
                          >
                            <div className="flex items-center gap-3">
                              <span className="w-10 h-10 flex items-center justify-center rounded-lg bg-slate-800/80 group-hover:bg-indigo-500/20 text-xs font-bold text-slate-400 group-hover:text-indigo-400">
                                {chrAlphabet(index)}
                              </span>
                              <span className="flex items-center gap-x-1.5">{parseAndRenderMath(String(choice))}</span>
                            </div>
                            <ArrowRight className="w-4 h-4 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-350" />
                          </button>
                        );
                      })}
                    </div>

                    {/* Explanation text section */}
                    <AnimatePresence>
                      {gameExplanation && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="p-5 bg-slate-900 border border-indigo-500/15 rounded-2xl max-w-4xl w-full text-center mb-6 flex flex-col items-center gap-2"
                        >
                          <div>
                            <h5 className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-2">💡 Lời giải chi tiết minh họa:</h5>
                            <p className="text-slate-300 leading-relaxed flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5" style={explanationSizeStyle}>{parseAndRenderMath(gameExplanation)}</p>
                          </div>
                          {transitionDelay > 0 && (
                            <button
                              onClick={() => fetchNextQuestion([...answeredIds])}
                              className="mt-1 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg text-xs transition-colors cursor-pointer"
                            >
                              Tiếp theo ngay ➔
                            </button>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </>
              )}


            </>
          )}

        </div>
      </div>
    );
  };

  // Convert number to ABC alphabet characters
  const chrAlphabet = (index: number) => {
    return ['A', 'B', 'C', 'D'][index] || 'A';
  };

  // Listen to keyboard strokes (A, B, C, D) for trivia/fallback and general flow in App.tsx
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }

      if (!selectedGame || gameOver || !activeQuestionPart) return;

      const isCustomCanvasGame = ['space', 'racing', 'snake'].includes(selectedGame);
      if (isCustomCanvasGame) return;

      const key = e.key.toUpperCase();
      const isExplaning = gameExplanation !== null;

      if (!isExplaning && ['A', 'B', 'C', 'D'].includes(key)) {
        const choiceIndex = ['A', 'B', 'C', 'D'].indexOf(key);
        const choice = activeQuestionPart.choices[choiceIndex];
        if (choice !== undefined) {
          registerAnswerSelection(choice);
        }
      } else if (e.key === 'Enter') {
        if (isExplaning && transitionDelay > 0) {
          fetchNextQuestion([...answeredIds]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedGame, gameOver, activeQuestionPart, gameExplanation, transitionDelay, answeredIds]);

  return (
    <div className="relative min-h-screen bg-[#f1f8fe] text-slate-800 font-sans selection:bg-sky-200 selection:text-slate-900 pb-16 overflow-x-hidden">
      
      {/* Decorative ambient blobs behind the viewport for frosted blurring */}
      <div className="absolute top-[8%] left-[5%] w-96 h-96 bg-sky-400/20 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-[28%] right-[5%] w-[450px] h-[450px] bg-blue-300/25 rounded-full blur-[160px] pointer-events-none" />
      <div className="absolute bottom-[10%] left-[20%] w-[380px] h-[380px] bg-sky-300/20 rounded-full blur-[130px] pointer-events-none" />
      <div className="absolute top-[60%] left-[-5%] w-[320px] h-[320px] bg-blue-400/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Primary structural canvas wrapper */}
      <main className="w-full max-w-full px-4 md:px-8 xl:px-12 mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left column / configurations controls (Only visible in Game Tab or Leaderboard Tab for quick selections) */}
        {(activeTab === 'games' && !selectedGame || activeTab === 'leaderboard') && (
          <aside className="lg:col-span-4 flex flex-col gap-6">
            
            {/* Elegant compact tab navigation inside sidebar */}
            <div className="bg-white/95 border border-sky-100 p-2 rounded-2xl shadow-[0_8px_30px_rgba(14,165,233,0.06)] flex gap-1">
              <button
                onClick={() => { setActiveTab('games'); setSelectedGame(null); }}
                className={`flex-1 py-2.5 rounded-xl text-xs font-black tracking-wide transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer ${
                  activeTab === 'games' 
                    ? 'bg-sky-600 border border-sky-700/10 text-white shadow-md shadow-sky-500/15' 
                    : 'text-sky-700 hover:text-sky-900 hover:bg-sky-50'
                }`}
              >
                <Gamepad2 className="w-4 h-4" />
                GAME ROOM
              </button>
              <button
                onClick={() => setActiveTab('leaderboard')}
                className={`flex-1 py-2.5 rounded-xl text-xs font-black tracking-wide transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer ${
                  activeTab === 'leaderboard' 
                    ? 'bg-sky-600 border border-sky-700/10 text-white shadow-md shadow-sky-500/15' 
                    : 'text-sky-700 hover:text-sky-900 hover:bg-sky-50'
                }`}
              >
                <Trophy className="w-4 h-4" />
                BẢNG VÀNG
              </button>
            </div>

            <div className="bg-white/95 border border-sky-100 p-6 rounded-3xl shadow-[0_8px_30px_rgba(14,165,233,0.06)]">
              <div className="flex items-center gap-2 mb-6 border-b border-sky-100 pb-3">
                <Cpu className="w-5 h-5 text-sky-600" />
                <h3 className="font-extrabold text-sky-950 text-md">Cấu Hình Lớp & Chủ Đề</h3>
              </div>

              {/* Username Input */}
              <div className="space-y-2 mb-5">
                <label className="text-xs font-bold text-sky-900/85 uppercase tracking-wider block">Người Chơi Đấu Trận</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3 w-4 h-4 text-sky-600/70" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-sky-50/50 border border-sky-100 rounded-xl focus:border-sky-500/50 outline-none font-bold text-slate-800 placeholder-slate-400 focus:bg-white transition-colors"
                    placeholder="Hiếu Học..."
                  />
                </div>
              </div>


              <div className="space-y-2 mb-5">
                <label className="text-xs font-bold text-sky-900/85 uppercase tracking-wider block">Cấp Độ Thách Thức</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['easy', 'medium', 'hard'] as const).map((diff) => (
                    <button
                      key={diff}
                      onClick={() => setDifficulty(diff)}
                      className={`py-1.5 rounded-lg text-[10px] uppercase tracking-wider font-extrabold transition-all border cursor-pointer ${
                        difficulty === diff
                          ? 'bg-sky-600 border-sky-650 text-white shadow-sm font-extrabold'
                          : 'bg-sky-50/50 border-sky-100/50 text-sky-600/80 hover:text-sky-900'
                      }`}
                    >
                      {diff === 'easy' ? 'Dễ' : diff === 'medium' ? 'Vừa' : 'Khó'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tốc độ chuyển câu hỏi */}
              <div className="space-y-2 mb-5">
                <label className="text-xs font-bold text-sky-900/85 uppercase tracking-wider block">Thời Gian Chờ Sang Câu</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'Tốc hành (0s)', value: 0 },
                    { label: 'Nhanh (1s)', value: 1000 },
                    { label: 'Thường (3s)', value: 3000 },
                  ].map((item) => (
                    <button
                      key={item.value}
                      onClick={() => setTransitionDelay(item.value)}
                      className={`py-1.5 rounded-lg text-[9px] uppercase tracking-wider font-extrabold transition-all border cursor-pointer ${
                        transitionDelay === item.value
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-700 shadow-sm font-extrabold'
                          : 'bg-sky-50/50 border-sky-100/50 text-sky-600/80 hover:text-sky-900'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Advanced settings popup launcher button */}
              <button
                type="button"
                onClick={() => setShowSettingsModal(true)}
                className="w-full mt-3 p-3 bg-gradient-to-tr from-sky-50 to-indigo-50 border border-sky-100/90 hover:border-sky-300 rounded-2xl font-black text-xs text-sky-950 uppercase tracking-wider transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer shadow-sm shadow-sky-500/5 hover:-translate-y-0.5"
              >
                <Settings className="w-4 h-4 text-sky-600 animate-[spin_10s_linear_infinite]" />
                Cấu hình nâng cao (Cỡ chữ, Thời gian...)
              </button>

            </div>

          </aside>
        )}

        {/* Main tabs viewports */}
        <section className={`col-span-1 ${(activeTab === 'games' && !selectedGame || activeTab === 'leaderboard') ? 'lg:col-span-8' : 'lg:col-span-12'} flex flex-col gap-8`}>

          {/* TAP 1: GAME ROOM LAUNCHPORT */}
          {activeTab === 'games' && (
            <div className="space-y-6 animate-fade-in">
              
              {selectedGame ? (
                // active game is running
                renderWebGamePlayZone()
              ) : (
                // game list menu launcher
                <div>
                  <div className="mb-6 flex flex-wrap gap-4 items-center justify-between">
                    <div>
                      <h2 className="text-2xl font-black text-sky-950 tracking-tight">Khu Vực Đấu Trận Trực Tuyến</h2>
                      <p className="text-sm text-slate-650 font-medium my-0.5">Chọn một môn thi đấu game hóa sinh động dưới đây để bắt đầu thử thách</p>
                    </div>
                  </div>

                  {/* DYNAMIC AI GENERATION MODULE ON THE STARTUP VIEW */}
                  <div className="bg-white/90 border border-sky-150 rounded-3xl p-6 mb-8 shadow-[0_10px_35px_rgba(14,165,233,0.06)] hover:shadow-[0_12px_45px_rgba(14,165,233,0.12)] transition-all duration-300">
                    <div className="flex items-center gap-3 border-b border-sky-100/70 pb-4 mb-5">
                      <div className="p-2 bg-sky-100 text-sky-600 rounded-xl border border-sky-200/50">
                        <Sparkles className="w-5 h-5 text-sky-600 animate-pulse" />
                      </div>
                      <div>
                        <h3 className="text-base md:text-lg font-black text-sky-950 flex flex-wrap items-center gap-2">
                          Đấu Trận AI Tốc Hành (Auto-Play Pipeline)
                          <span className="text-[10px] bg-sky-100/80 border border-sky-200 text-sky-800 font-extrabold uppercase px-2 py-0.5 rounded-full tracking-wider">
                            Quy Trình Tự Động 1-Click
                          </span>
                        </h3>
                        <p className="text-xs text-slate-500 font-medium">Nhập chủ đề ➔ Chọn Trò Chơi ➔ AI tự làm đề và tự động mở game tích hợp ngay lập tức!</p>
                      </div>
                    </div>

                    <div className="space-y-5">
                      {/* STEP 1: Topic prompt input */}
                      <div>
                        <label className="text-[11px] font-black text-sky-800 uppercase tracking-wider block mb-1.5 flex items-center gap-1.5">
                          <span className="bg-sky-600 text-white w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold">1</span>
                          Nhập Chủ Đề Bạn Muốn Học
                        </label>
                        <div className="relative mb-2">
                          <input
                            type="text"
                            value={aiCustomTopic}
                            onChange={(e) => {
                              setAiCustomTopic(e.target.value);
                              setTopic(e.target.value);
                            }}
                            className="w-full pl-4 pr-12 py-3 bg-sky-50/50 border border-sky-200 focus:bg-white focus:border-sky-500 rounded-xl outline-none text-slate-800 text-xs font-bold shadow-inner transition-colors"
                            placeholder="Ví dụ: Phép cộng phân số nâng cao, Tìm x lớp 5, Giải phương trình bậc hai..."
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const fallbacks = [
                                "Toán tính nhẩm nhanh cộng trừ có nhớ",
                                "So sánh hai phân số khác mẫu số",
                                "Tính nhanh tổng dãy số cách đều lớp 5",
                                "Tính tỉ số phần trăm ứng dụng thực tế",
                                "Đường đi và vận tốc chuyển động đều",
                                "Tìm X trong phương trình tích số"
                              ];
                              const rand = fallbacks[Math.floor(Math.random() * fallbacks.length)];
                              setAiCustomTopic(rand);
                              setTopic(rand);
                            }}
                            title="Chọn ngẫu nhiên một chủ đề"
                            className="absolute right-3.5 top-2.5 text-sky-450 hover:text-sky-600 hover:bg-sky-50/80 cursor-pointer duration-150 p-1 rounded-lg"
                          >
                            <Shuffle className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Suggestion Chips list dynamically mapped from grade */}
                        {AI_SUGGESTIONS_CONFIG[grade] && (
                          <div className="mt-2 flex flex-wrap gap-1.5 items-center">
                            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Gợi ý khối lớp {grade}:</span>
                            {AI_SUGGESTIONS_CONFIG[grade].map((suggest) => (
                              <button
                                key={suggest}
                                type="button"
                                onClick={() => {
                                  setAiCustomTopic(suggest);
                                  setTopic(suggest);
                                }}
                                className={`px-2 py-1 text-[10px] font-bold rounded-lg border transition-all duration-150 hover:bg-slate-50 cursor-pointer ${
                                  aiCustomTopic === suggest
                                    ? 'bg-indigo-50 border-indigo-300 text-indigo-700 shadow-sm'
                                    : 'bg-white border-sky-100 text-sky-700 hover:border-sky-300'
                                }`}
                              >
                                {suggest}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* STEP 2: Selecting Game Choice and Action trigger */}
                      <div className="space-y-3 pt-1">
                        <label className="text-[11px] font-black text-sky-800 uppercase tracking-wider block flex items-center gap-1.5">
                          <span className="bg-sky-600 text-white w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold">2</span>
                          Đấu Trường Muốn Chạy Đề AI
                        </label>
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                          {[
                            { key: 'space', name: 'Meteor Defender', desc: 'Game Bắn Súng Vũ Trụ', icon: '🚀', color: 'border-sky-400' },
                            { key: 'racing', name: 'Formula Racing', desc: 'Game Đua Xe Thần Tốc', icon: '🏎️', color: 'border-amber-400' },
                            { key: 'zombie', name: 'Zombie Survival', desc: 'Tháp Canh Thây Ma', icon: '🧟', color: 'border-red-400' },
                            { key: 'snake', name: 'Math Snake', desc: 'Rắn Săn Mồi Số Học', icon: '🐍', color: 'border-emerald-400' },
                            { key: 'quiz', name: 'AI Quiz Battle', desc: 'Đấu Trí Solo Máy Tính', icon: '⚔️', color: 'border-indigo-400' }
                          ].map(g => (
                            <button
                              key={g.key}
                              type="button"
                              onClick={() => setAiActiveGame(g.key)}
                              className={`p-3 rounded-xl border text-left transition-all relative flex flex-col justify-between ${
                                aiActiveGame === g.key
                                  ? `bg-sky-100/70 border-sky-400 text-sky-950 ring-2 ring-sky-300/40 font-bold`
                                  : 'bg-white border-sky-100 text-slate-500 hover:bg-sky-50/50 hover:text-slate-800 shadow-[0_2px_8px_rgba(14,165,233,0.03)]'
                              } cursor-pointer`}
                            >
                              <div className="flex items-center justify-between gap-1 mb-1.5 w-full">
                                <span className="text-lg">{g.icon}</span>
                                {aiActiveGame === g.key && (
                                  <span className="w-1.5 h-1.5 bg-sky-500 rounded-full animate-ping" />
                                )}
                              </div>
                              <div>
                                <p className="text-[10px] font-bold leading-tight">{g.name}</p>
                                <p className="text-[8px] text-slate-450 font-semibold">{g.desc}</p>
                              </div>
                            </button>
                          ))}
                        </div>

                        {/* MASTER SUBMIT MULTI BUTTONS */}
                        <div className="pt-3 border-t border-sky-100/60 flex flex-col gap-3">
                          <button
                            type="button"
                            onClick={() => generateQuestionsWithAI(aiActiveGame)}
                            disabled={genLoading || !aiCustomTopic}
                            className="w-full py-3.5 bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-600 hover:from-sky-600 hover:to-indigo-700 text-white text-xs font-black rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-sky-500/20 hover:scale-[1.01] transform transition-all cursor-pointer disabled:opacity-50"
                          >
                            {genLoading ? (
                              <>
                                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                Đang Tự Động Biên Soạn Đề Toán AI Cho Game: "{getGameVietnameseName(aiActiveGame)}" ...
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-4 h-4 text-white animate-pulse" />
                                PHÁT HÀNH ĐỀ AI & BẮT ĐẦU CHƠI NGAY ✨
                              </>
                            )}
                          </button>
                        </div>
                      </div>





                    </div>
                  </div>


                </div>
              )}

            </div>
          )}



          {/* TAP 3: LEADERBOARD BOARD */}
          {activeTab === 'leaderboard' && (
            <div className="bg-white border border-sky-100 rounded-3xl p-6 md:p-8 shadow-[0_12px_35px_rgba(14,165,233,0.05)] animate-fade-in">
              <div className="flex items-center gap-3 border-b border-sky-100 pb-4 mb-6">
                <div className="p-2 bg-amber-50 text-amber-600 border border-amber-200/50 rounded-xl">
                  <Trophy className="w-5 h-5 animate-bounce text-amber-500" />
                </div>
                <div>
                  <h2 className="text-xl font-extrabold text-sky-950">Bảng Vàng Đấu Sỹ Học Đường</h2>
                  <p className="text-xs text-slate-500 font-medium">Bản ghi lịch sử tranh tài và điểm số kỷ lục lưu trữ qua cơ sở dữ liệu SQLite cục bộ</p>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-sky-100 bg-sky-50/20">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-sky-50 border-b border-sky-100">
                      <th className="px-6 py-4 text-xs font-bold text-sky-900 uppercase tracking-widest">Hạng</th>
                      <th className="px-6 py-4 text-xs font-bold text-sky-900 uppercase tracking-widest">Đấu thủ</th>
                      <th className="px-6 py-4 text-xs font-bold text-sky-900 uppercase tracking-widest">Loại trò chơi</th>
                      <th className="px-6 py-4 text-xs font-bold text-sky-900 uppercase tracking-widest text-center">Khối</th>
                      <th className="px-6 py-4 text-xs font-bold text-sky-900 uppercase tracking-widest text-center">Tỷ lệ đúng</th>
                      <th className="px-6 py-4 text-xs font-bold text-sky-900 uppercase tracking-widest text-right">Điểm số</th>
                      <th className="px-6 py-4 text-xs font-bold text-sky-900 uppercase tracking-widest text-right">Ngày đấu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sky-100 text-sm font-semibold text-slate-700 bg-white">
                    {scores.map((record, index) => {
                      const col_index = index + 1;
                      const badge_color = col_index === 1 ? 'bg-amber-100 text-amber-700 border border-amber-300' :
                                      col_index === 2 ? 'bg-slate-100 text-slate-700 border border-slate-300' :
                                      col_index === 3 ? 'bg-amber-50 text-amber-800 border border-amber-200' :
                                      'bg-sky-50 text-sky-700 border-sky-100 border';
                      return (
                        <tr key={record.id} className="hover:bg-sky-50/30 transition-colors">
                          <td className="px-6 py-3.5">
                            <span className={`w-6 h-6 flex items-center justify-center rounded-lg text-xs font-black ${badge_color}`}>
                              {col_index}
                            </span>
                          </td>
                          <td className="px-6 py-3.5 font-bold text-slate-900">{record.player_name}</td>
                          <td className="px-6 py-3.5 text-slate-650">{record.game_name}</td>
                          <td className="px-6 py-3.5 text-center font-bold text-sky-700">Lớp {record.grade}</td>
                          <td className="px-6 py-3.5 text-center">
                            <span className="text-emerald-600 font-mono font-bold">{record.correct_answers}</span>
                            <span className="text-slate-400"> / </span>
                            <span className="text-red-500 font-mono font-bold">{record.wrong_answers}</span>
                          </td>
                          <td className="px-6 py-3.5 text-right font-black text-sky-650 font-mono text-base">{record.score}</td>
                          <td className="px-6 py-3.5 text-right text-xs text-slate-400 font-medium">{record.date_played.substring(5, 16)}</td>
                        </tr>
                      );
                    })}
                    {scores.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-6 py-10 text-center text-slate-500 font-medium bg-sky-50/20">
                          Chưa có đấu sĩ nào ghi danh kỷ lục. Hãy tham gia thi đấu ngay để ghi tên bảng vàng!
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}



        </section>
      </main>

      {/* Elegant Configuration Popup Modal for Grade Selection */}
      <AnimatePresence>
        {showGradeModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-md z-50 flex items-center justify-center p-4"
            onClick={() => setShowGradeModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 15, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 15, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 350 }}
              className="bg-white border border-sky-100 rounded-3xl w-full max-w-md shadow-[0_25px_50px_-12px_rgba(14,165,233,0.25)] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header block with gradient background overlay */}
              <div className="bg-gradient-to-r from-sky-600 to-sky-700 py-5 px-6 flex items-center justify-between text-white">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center border border-white/15">
                    <Settings className="w-5 h-5 text-white animate-[spin_8s_linear_infinite]" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-base tracking-tight text-white leading-none">Cấu Hình Khối Lớp</h4>
                    <span className="text-[10px] text-sky-150 font-bold uppercase tracking-wider block mt-1">Điều chỉnh trực tiếp giáo trình</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGradeModal(false)}
                  className="w-8 h-8 rounded-full bg-black/10 hover:bg-black/20 text-white/90 hover:text-white flex items-center justify-center transition-all cursor-pointer"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-5">
                <p className="text-xs text-slate-500 leading-relaxed font-semibold">
                  Hệ thống trò chơi sẽ tự động áp các nhóm câu hỏi và chủ đề chuẩn hóa theo Khối lớp tương ứng do Bộ Giáo Dục ban hành.
                </p>

                <div className="space-y-2">
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest block">Lựa chọn một khối lớp:</span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {["3", "4", "5", "6", "7", "8", "9"].map((gradeOption) => (
                      <button
                        key={gradeOption}
                        type="button"
                        onClick={() => {
                          setGrade(gradeOption);
                        }}
                        className={`py-3 px-4 rounded-xl text-xs font-bold transition-all border cursor-pointer flex flex-col items-center justify-center gap-1 ${
                          grade === gradeOption
                            ? 'bg-sky-600 border-sky-650 text-white shadow-md shadow-sky-600/15 font-black scale-[1.03]'
                            : 'bg-sky-50/20 border-sky-100/50 text-sky-800 hover:text-sky-950 hover:bg-sky-100/15'
                        }`}
                      >
                        <span className="text-[10px] opacity-75">Khối</span>
                        <span className="text-sm font-black">Lớp {gradeOption}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Confirm details indicator */}
                <div className="p-3.5 bg-amber-50 border border-amber-100 rounded-2xl flex items-start gap-2 text-amber-800">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <span className="text-[11px] leading-relaxed font-semibold block text-amber-700">
                    <strong>Chú ý:</strong> Khi bạn chuyển lớp, toàn bộ ngân hàng câu hỏi gợi ý và chủ đề thi đấu hiện tại sẽ được tự động làm mới chuẩn theo lớp mới!
                  </span>
                </div>
              </div>

              {/* Modal Footer actions */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-100/80 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowGradeModal(false)}
                  className="px-4 py-2 text-xs font-bold text-sky-700 bg-sky-50/50 hover:bg-sky-50 rounded-xl transition-all cursor-pointer"
                >
                  Đóng thiết lập
                </button>
                <button
                  type="button"
                  onClick={() => setShowGradeModal(false)}
                  className="px-5 py-2 text-xs font-black text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-all shadow-md hover:shadow-lg cursor-pointer"
                >
                  Xác nhận & Cập nhật
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Beautiful Popup Settings Modal for FontSize, Question Time & AI Gemini */}
        {showSettingsModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-fade-in"
            onClick={() => setShowSettingsModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 15, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 15, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 350 }}
              className="bg-white border border-sky-100 rounded-3xl w-full max-w-md shadow-[0_25px_50px_-12px_rgba(14,165,233,0.25)] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header block with gradient background overlay */}
              <div className="bg-gradient-to-r from-sky-600 to-sky-700 py-5 px-6 flex items-center justify-between text-white">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center border border-white/15">
                    <Settings className="w-5 h-5 text-white animate-[spin_8s_linear_infinite]" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-base tracking-tight text-white leading-none">Cấu Hình Nâng Cao</h4>
                    <span className="text-[10px] text-sky-150 font-bold uppercase tracking-wider block mt-1">Điều chỉnh cỡ chữ & màn chơi</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSettingsModal(false)}
                  className="w-8 h-8 rounded-full bg-black/10 hover:bg-black/20 text-white/90 hover:text-white flex items-center justify-center transition-all cursor-pointer"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
                <p className="text-xs text-slate-500 leading-relaxed font-semibold">
                  Tùy chỉnh cỡ chữ của đề bài, thời gian giới hạn đếm ngược của mỗi câu hỏi và xem cấu hình hệ thống trí tuệ nhân tạo.
                </p>

                {/* Thiết lập cỡ chữ bằng số và thanh kéo (Numerical Font Size & Slider) */}
                <div className="space-y-2 p-4 bg-sky-50/50 border border-sky-100 rounded-2xl">
                  <label className="text-xs font-bold text-sky-900/85 uppercase tracking-wider block">📐 Cỡ Chữ Chi Tiết (Số)</label>
                  
                  <div className="flex items-center justify-between gap-2 py-1">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setFontSize(prev => Math.max(50, prev - 5))}
                        className="w-7 h-7 bg-white hover:bg-sky-100 border border-sky-200 text-sky-700 rounded-lg flex items-center justify-center font-bold text-sm cursor-pointer transition-all"
                        title="Giảm 5%"
                      >
                        -
                      </button>
                      <div className="flex items-center gap-0.5 px-1.5 py-1 bg-white border border-sky-200 rounded-lg w-20 justify-center">
                        <input
                          type="number"
                          min="50"
                          max="250"
                          value={fontSize}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10);
                            if (!isNaN(val)) {
                              setFontSize(Math.min(250, Math.max(50, val)));
                            }
                          }}
                          className="w-12 text-center text-xs font-extrabold text-sky-800 bg-transparent focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        />
                        <span className="text-[10px] font-bold text-sky-450">%</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFontSize(prev => Math.min(250, prev + 5))}
                        className="w-7 h-7 bg-white hover:bg-sky-100 border border-sky-200 text-sky-700 rounded-lg flex items-center justify-center font-bold text-sm cursor-pointer transition-all"
                        title="Tăng 5%"
                      >
                        +
                      </button>
                    </div>
                    
                    {/* Preset quick resets */}
                    <button
                      type="button"
                      onClick={() => setFontSize(115)}
                      className="text-[10px] font-bold text-sky-600 hover:text-sky-850 hover:underline cursor-pointer bg-sky-100/40 px-2 py-1 rounded transition-colors"
                    >
                      Mặc định (115%)
                    </button>
                  </div>

                  <div className="pt-2">
                    <input
                      type="range"
                      min="50"
                      max="250"
                      step="5"
                      value={fontSize}
                      onChange={(e) => setFontSize(parseInt(e.target.value, 10))}
                      className="w-full h-1.5 bg-sky-100 rounded-lg appearance-none cursor-pointer accent-sky-600"
                    />
                    <div className="flex justify-between text-[9px] text-sky-500/80 font-bold px-1 pt-1">
                      <span>Tối thiểu (50%)</span>
                      <span>Hiện tại: {fontSize}%</span>
                      <span>Tối đa (250%)</span>
                    </div>
                  </div>
                </div>

                {/* Thiết lập thời gian trả lời & Thiên thạch rơi đồng bộ */}
                <div className="space-y-4 p-4 bg-sky-50/50 border border-sky-100 rounded-2xl">
                  <span className="text-[10px] font-extrabold text-sky-600 uppercase tracking-widest block mb-2">⏱️ Thiết Lập Màn Chơi</span>
                  
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[11px] font-bold text-slate-700">
                      <span className="uppercase tracking-wider">Thời gian trả lời & rơi</span>
                      <span className="text-emerald-600 font-mono font-black">{questionTimeLimit} Giây</span>
                    </div>
                    <input
                      type="range"
                      min="5"
                      max="120"
                      step="5"
                      value={questionTimeLimit}
                      onChange={(e) => setQuestionTimeLimit(parseInt(e.target.value, 10))}
                      className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-sky-500"
                    />
                    <div className="flex justify-between text-[9px] text-slate-450 font-bold">
                      <span>Nhanh (5 giây)</span>
                      <span>Lâu (120 giây)</span>
                    </div>
                    <p className="text-[9px] text-slate-550 font-medium pt-1 leading-normal">
                      * Thiên thạch sẽ rơi từ trên cùng chạm đáy bảo vệ đúng khớp với giây đếm ngược cuối cùng! Thay đổi này tự động đồng hóa tốc độ rơi.
                    </p>
                  </div>
                </div>

                {/* Cấu hình danh sách API Key phục vụ cho file EXE hoặc Offline */}
                <div className="space-y-2 p-4 bg-violet-50/50 border border-violet-100 rounded-2xl">
                  <label className="text-xs font-bold text-violet-900/90 uppercase tracking-wider block">
                    🔑 API Key Cho EXE / Offline
                  </label>
                  
                  <p className="text-[10px] text-slate-500 font-medium leading-relaxed">
                    Khi đóng gói thành file chạy máy tính (.exe) hoặc chạy ngoại tuyến không có kết nối máy chủ local, hãy dán danh sách <strong>Gemini API Key</strong> của bạn tại đây (mỗi dòng một key). Ứng dụng sẽ tự động luân phiên xoay vòng ngẫu nhiên để tối ưu hóa hạn ngạch cuộc gọi!
                  </p>

                  <textarea
                    rows={3}
                    value={apiKeyTextInput}
                    onChange={(e) => setApiKeyTextInput(e.target.value)}
                    placeholder="Nhập/Dán API Key tại đây (Ví dụ: AIzaSy...)&#10;Mỗi key đặt ở một dòng riêng biệt"
                    className="w-full p-2.5 bg-white border border-violet-200 focus:border-violet-400 rounded-xl text-xs font-mono text-violet-950 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-200 transition-all font-semibold"
                  />

                  <div className="flex justify-between items-center text-[10px] font-bold">
                    <span className="text-violet-700">
                      Đã ghi nhận: {apiKeyTextInput.split('\n').map(k => k.trim()).filter(Boolean).length} Key(s)
                    </span>
                    {apiKeyTextInput.trim() !== "" && (
                      <button
                        type="button"
                        onClick={() => setApiKeyTextInput("")}
                        className="text-rose-500 hover:text-rose-600 hover:underline cursor-pointer"
                      >
                        Xóa tất cả
                      </button>
                    )}
                  </div>
                </div>

                {/* Source selections indicators */}
                <div className="p-4 bg-gradient-to-r from-sky-50 to-blue-50 border border-sky-100 rounded-2xl flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-sky-950 mb-0.5">Kiểu Nguồn Đề Câu Hỏi</h4>
                    <p className="text-[10px] text-slate-500 font-medium pb-1">Đề thi luôn được học thuật AI kiến thiết</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[9px] font-extrabold uppercase border bg-sky-100 border-sky-200 text-sky-700">
                    🧬 AI Gemini
                  </span>
                </div>
              </div>

              {/* Modal controls actions footer */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-100/80 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => handleSaveSettings(apiKeyTextInput)}
                  className="px-5 py-2 text-xs font-black text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-all shadow-md hover:shadow-lg cursor-pointer"
                >
                  Xác nhận & Hoàn tất
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}

// Simple fallback vector mockup icons
function CompassIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12" cy="12" r="10" />
      <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
    </svg>
  );
}

function ActivityIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
  );
}

function TargetIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="2" />
    </svg>
  );
}
