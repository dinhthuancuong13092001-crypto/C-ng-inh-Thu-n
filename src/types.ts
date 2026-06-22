export interface Question {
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

export interface QuestionSet {
  filename: string;
  grade: string;
  topic: string;
  difficulty: string;
  game_mode: string;
  questionCount: number;
  content: {
    metadata: {
      grade: string;
      topic: string;
      difficulty: string;
      game_mode: string;
      language: string;
    };
    questions: Question[];
  };
}

export interface ScoreRecord {
  id: number;
  player_name: string;
  game_name: string;
  grade: number;
  score: number;
  correct_answers: number;
  wrong_answers: number;
  date_played: string;
}

export interface FileTreeNode {
  name: string;
  isDirectory: boolean;
  path: string;
  size?: number;
  children?: FileTreeNode[];
}
