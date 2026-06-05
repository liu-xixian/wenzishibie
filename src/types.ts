/**
 * Domain Models for AI语文听写小老师
 */

export interface Lesson {
  id: string; // e.g. "l1", "l2"
  unit: number; // Unit number, e.g. 1, 2...
  title: string; // e.g. "古诗二首"
  subTitle?: string; // e.g. "村居 / 咏柳"
  type: "课文" | "识字" | "语文园地";
  characters: string[]; // 写字表 characters, e.g. ["诗", "童"]
  words: string[]; // 词语表 words, e.g. ["春天", "寻找"]
  sentences: string[]; // 课文重点句, e.g. ["草长莺飞二月天，拂堤杨柳醉春烟。"]
}

export interface Mistake {
  id: string;
  item: string; // The incorrect character, word or sentence
  pinyin: string; // Pinyin representation
  itemType: "character" | "word" | "sentence";
  lessonId: string;
  lessonTitle: string;
  unit: number;
  errorCount: number;
  lastErrorTime: string; // ISO string
  createdAt: string; // ISO string
  // Ebbinghaus revision status
  ebbinghausStage: number; // 0: Tonight, 1: Day 1, 2: Day 3, 3: Day 5, 4: Graduated (Correct 3 times consecutively)
  consecutiveCorrectCount: number; // Count of consecutive correct sessions, 3 means Auto-Graduated!
  nextReviewTime: string; // ISO string
}

export interface AttemptLog {
  id: string;
  item: string;
  type: "pinyin_to_word" | "word_to_pinyin" | "sentence_practice";
  studentAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  score: number; // 0 to 100
  time: string;
}

export interface AIExplanation {
  word: string;
  origin: string; // 字源解释 (Left part, Right part, ancient origin)
  memoryTips: string; // 拆字记忆 & 记忆口诀
  illustrationPrompt: string; // Cartoon illustration description for kids
  illustrationSvg?: string; // Inline SVG representing a kid-friendly visual illustration helper!
  warningTips: string; // 易错字提醒, e.g. "不要写成：缓、援、媛"
  collocations: string[]; // 智能组词, e.g. ["温暖阳光", "极其温暖", "温暖人心"]
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string; // emoji or lucide icon name
  unlockedAt?: string; // when user achieved it
}

export interface UserStats {
  points: number;
  totalCheckInDays: number;
  lastCheckInDate?: string;
  todayDurationMinutes: number;
  totalDictatedCount: number;
}

export interface AIReport {
  date: string;
  summary: string; // text explanation
  dictationCount: number;
  correctRate: number; // e.g. 91
  achievementPoints: number;
  weakCharacters: string[]; // Characters that need focus
  progressMsg: string; // e.g. "比昨天提高了 8%"
  encouragement: string; // Kid friendly motivational quote
}
