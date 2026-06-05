import React, { useState, useEffect } from "react";
import Header from "./components/Header";
import OcrExtractor from "./components/OcrExtractor";
import DictationBoard from "./components/DictationBoard";
import HandwrittenGrader from "./components/HandwrittenGrader";
import MistakesBook from "./components/MistakesBook";
import EbbinghausPlanner from "./components/EbbinghausPlanner";
import SentencesTrainer from "./components/SentencesTrainer";
import AnalyticsDashboard from "./components/AnalyticsDashboard";
import ExplanationGuide from "./components/ExplanationGuide";

import { PRELOADED_SYLLABUS } from "./data/syllabus";
import { Lesson, Mistake, AttemptLog, Badge, UserStats } from "./types";
import { Sparkles, Trophy, Award, Calendar, Flame, AlertCircle } from "lucide-react";

const PRELOADED_BADGES: Badge[] = [
  { id: "b1", name: "新手听写大侠", description: "完成第1次AI智能听写测试", icon: "🎈" },
  { id: "b2", name: "打卡自律王", description: "连续每日打卡学习达到3天", icon: "🔥" },
  { id: "b3", name: "遗忘克星", description: "在艾宾浩斯复习计划中成功让第一个汉字毕业", icon: "🎓" },
  { id: "b4", name: "汉字满分神童", description: "在任何拍照批改或听写挑战中获得100满分", icon: "⭐" },
  { id: "b5", name: "好学宝宝", description: "查看5次汉字字源深度原理解析", icon: "📖" },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<string>("dictation");

  // Domain persistence states
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [mistakes, setMistakes] = useState<Mistake[]>([]);
  const [attempts, setAttempts] = useState<AttemptLog[]>([]);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [stats, setStats] = useState<UserStats>({
    points: 100, // starting gift
    totalCheckInDays: 1,
    todayDurationMinutes: 12,
    totalDictatedCount: 0,
  });

  const [explainWord, setExplainWord] = useState<string | null>(null);
  const [appError, setAppError] = useState<string | null>(null);

  // Initialize and load from local storage
  useEffect(() => {
    try {
      const savedLessons = localStorage.getItem("ai_lessons");
      if (savedLessons) {
        setLessons(JSON.parse(savedLessons));
      } else {
        setLessons(PRELOADED_SYLLABUS);
        localStorage.setItem("ai_lessons", JSON.stringify(PRELOADED_SYLLABUS));
      }

      const savedMistakes = localStorage.getItem("ai_mistakes");
      if (savedMistakes) {
        setMistakes(JSON.parse(savedMistakes));
      }

      const savedAttempts = localStorage.getItem("ai_attempts");
      if (savedAttempts) {
        setAttempts(JSON.parse(savedAttempts));
      }

      const savedBadges = localStorage.getItem("ai_badges");
      if (savedBadges) {
        setBadges(JSON.parse(savedBadges));
      } else {
        setBadges(PRELOADED_BADGES);
        localStorage.setItem("ai_badges", JSON.stringify(PRELOADED_BADGES));
      }

      const savedStats = localStorage.getItem("ai_stats");
      if (savedStats) {
        setStats(JSON.parse(savedStats));
      }
    } catch (err) {
      setAppError("初始化本地学习数据档案库时遇到小故障，我们已重置保护策略。");
    }
  }, []);

  const saveStatsToStore = (newStats: UserStats) => {
    setStats(newStats);
    localStorage.setItem("ai_stats", JSON.stringify(newStats));
  };

  // Check and unlock badges based on milestones
  const checkMissionsUnlock = (updatedMistakes: Mistake[], updatedAttempts: AttemptLog[]) => {
    let changed = false;
    const nextBadges = badges.map((badge) => {
      if (badge.unlockedAt) return badge;

      let unlockCondition = false;
      if (badge.id === "b1" && updatedAttempts.length >= 1) {
        unlockCondition = true;
      } else if (badge.id === "b2" && stats.totalCheckInDays >= 3) {
        unlockCondition = true;
      } else if (badge.id === "b3" && updatedMistakes.some((m) => m.consecutiveCorrectCount >= 3 || m.ebbinghausStage === 4)) {
        unlockCondition = true;
      } else if (badge.id === "b4" && updatedAttempts.some((a) => a.score === 100)) {
        unlockCondition = true;
      } else if (badge.id === "b5" && stats.points >= 250) {
        unlockCondition = true;
      }

      if (unlockCondition) {
        changed = true;
        // play small notification
        if ("speechSynthesis" in window) {
          const u = new SpeechSynthesisUtterance(`恭喜你！解锁了全新学习成就勋章：${badge.name}！`);
          u.lang = "zh-CN";
          window.speechSynthesis.speak(u);
        }
        return { ...badge, unlockedAt: new Date().toISOString() };
      }
      return badge;
    });

    if (changed) {
      setBadges(nextBadges);
      localStorage.setItem("ai_badges", JSON.stringify(nextBadges));
      // Reward bonus points!
      saveStatsToStore({
        ...stats,
        points: stats.points + 50,
      });
    }
  };

  // Add parsed OCR Textbook lessons
  const handleAddCustomLesson = (newLesson: Lesson) => {
    const list = [newLesson, ...lessons];
    setLessons(list);
    localStorage.setItem("ai_lessons", JSON.stringify(list));
    // Reward points for importing lessons
    saveStatsToStore({
      ...stats,
      points: stats.points + 30,
    });
  };

  // Record user attempt evaluations
  const handleAddAttempts = (newLogs: AttemptLog[]) => {
    const list = [...newLogs, ...attempts];
    setAttempts(list);
    localStorage.setItem("ai_attempts", JSON.stringify(list));

    const correctCount = newLogs.filter((l) => l.isCorrect).length;
    // Update stats total counts
    const updatedStats = {
      ...stats,
      points: stats.points + correctCount * 15, // 15 points per correct write!
      totalDictatedCount: stats.totalDictatedCount + newLogs.length,
    };
    saveStatsToStore(updatedStats);
    checkMissionsUnlock(mistakes, list);
  };

  // Auto record or update mistakes
  const handleRecordMistakes = (
    wrongs: {
      item: string;
      pinyin: string;
      type: "character" | "word" | "sentence";
      lessonId: string;
      lessonTitle: string;
      unit: number;
    }[]
  ) => {
    let changed = false;
    const nextMistakes = [...mistakes];

    wrongs.forEach((wrong) => {
      const idx = nextMistakes.findIndex((m) => m.item === wrong.item);
      if (idx >= 0) {
        // Increment mistake count, reset consecutive correct count to 0, start ebbinghaus cycle again from stage 0!
        nextMistakes[idx] = {
          ...nextMistakes[idx],
          errorCount: nextMistakes[idx].errorCount + 1,
          consecutiveCorrectCount: 0,
          ebbinghausStage: 0,
          lastErrorTime: new Date().toISOString(),
        };
      } else {
        // Create new mistake entry
        nextMistakes.push({
          id: "m_" + Date.now() + "_" + Math.random().toString(36).substr(2, 5),
          item: wrong.item,
          pinyin: wrong.pinyin,
          itemType: wrong.type,
          lessonId: wrong.lessonId,
          lessonTitle: wrong.lessonTitle,
          unit: wrong.unit,
          errorCount: 1,
          lastErrorTime: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          ebbinghausStage: 0,
          consecutiveCorrectCount: 0,
          nextReviewTime: new Date(Date.now() + 10 * 60000).toISOString(), // next review in 10 mins
        });
      }
      changed = true;
    });

    if (changed) {
      setMistakes(nextMistakes);
      localStorage.setItem("ai_mistakes", JSON.stringify(nextMistakes));
      checkMissionsUnlock(nextMistakes, attempts);
    }
  };

  // Remove standard completed mistake manually or automated
  const handleRemoveMistake = (id: string) => {
    const list = mistakes.filter((m) => m.id !== id);
    setMistakes(list);
    localStorage.setItem("ai_mistakes", JSON.stringify(list));
  };

  // Daily Check in Action
  const handleCheckIn = () => {
    const today = new Date().toLocaleDateString();
    if (stats.lastCheckInDate === today) {
      alert("宝贝，你今天已经打过卡啦！今天听写练习了吗？加油哦！");
      return;
    }

    const updatedStats = {
      ...stats,
      totalCheckInDays: stats.totalCheckInDays + 1,
      lastCheckInDate: today,
      points: stats.points + 20, // Check-in reward points!
    };
    saveStatsToStore(updatedStats);

    if ("speechSynthesis" in window) {
      const u = new SpeechSynthesisUtterance("打卡成功！祝你今天听写关卡全红，汉字越写越漂亮！");
      u.lang = "zh-CN";
      window.speechSynthesis.speak(u);
    }
    alert("🎉 打卡自律大成功！获得额外 +20 积分奖章！明天不要忘了继续努力哦！");
  };

  // Retesting single mistake triggers Ebbinghaus graduation progression!
  const handleRetestAction = (wordStr: string) => {
    // Open standard dictation workspace for the containing lesson of that word
    const targetMistake = mistakes.find((m) => m.item === wordStr);
    if (!targetMistake) return;

    // Simulate grading test
    const isCorrect = window.confirm(`【模拟重新听写】汉字: "${wordStr}"。\n选择 '确定' 模拟回答正确；选择 '取消' 模拟回答错误。`);
    
    const logs: AttemptLog = {
      id: "att_retest_" + Date.now(),
      item: wordStr,
      type: "pinyin_to_word",
      studentAnswer: isCorrect ? wordStr : "错误尝试",
      correctAnswer: wordStr,
      isCorrect,
      score: isCorrect ? 100 : 0,
      time: new Date().toISOString(),
    };

    handleAddAttempts([logs]);

    // Perform ebbinghaus schedule change update
    const nextMistakes = mistakes.map((m) => {
      if (m.item === wordStr) {
        if (isCorrect) {
          const nextConsec = m.consecutiveCorrectCount + 1;
          const nextStage = nextConsec >= 3 ? 4 : m.ebbinghausStage + 1; // stage 4 represents graduation!
          return {
            ...m,
            consecutiveCorrectCount: nextConsec,
            ebbinghausStage: nextStage,
          };
        } else {
          // Wrong again. Reset cycle!
          return {
            ...m,
            consecutiveCorrectCount: 0,
            ebbinghausStage: 0,
            errorCount: m.errorCount + 1,
          };
        }
      }
      return m;
    });

    setMistakes(nextMistakes);
    localStorage.setItem("ai_mistakes", JSON.stringify(nextMistakes));

    if (isCorrect) {
      alert(`🎉 重新测试成功！艾宾浩斯复习进度 +1，目前连续正确 ${targetMistake.consecutiveCorrectCount + 1} 次！连对 3 次即可在这个板块荣誉毕业！`);
    } else {
      alert("❌ 听写再次失败。抗遗忘复习进度重置。我们在右方启动智能讲解看看这个字怎么写吧。");
    }

    checkMissionsUnlock(nextMistakes, [...attempts, logs]);
  };

  return (
    <div className="bg-[#F0F9FF] min-h-screen text-[#2D3436] pb-16 font-sans">
      <div className="max-w-6xl mx-auto px-4 pt-6">
        {/* Kid animated header widgets */}
        <Header
          stats={stats}
          badges={badges}
          activeTab={activeTab}
          setActiveTab={(tab) => {
            setActiveTab(tab);
            setExplainWord(null); // Clear selected item in header changes
          }}
          onCheckIn={handleCheckIn}
        />

        {appError && (
          <div className="bg-red-50 border-2 border-red-300 rounded-[24px] p-4 mb-6 flex items-center gap-2 text-red-900 font-semibold animate-pulse">
            <AlertCircle size={20} className="text-red-700" />
            <span>{appError}</span>
          </div>
        )}

        {/* Global Modal Overlay for item dictionary explanation (AI图文讲解) */}
        {explainWord && (
          <div className="mb-6 animate-fadeIn">
            <ExplanationGuide word={explainWord} onClose={() => setExplainWord(null)} />
          </div>
        )}

        {/* Tab Modules workspace routing */}
        <main className="transition-all duration-300">
          {activeTab === "dictation" && (
            <DictationBoard
              lessons={lessons}
              onAddAttempts={handleAddAttempts}
              onRecordMistakes={handleRecordMistakes}
              onShowExplain={(word) => setExplainWord(word)}
            />
          )}

          {activeTab === "ocr" && (
            <OcrExtractor onAddCustomLesson={handleAddCustomLesson} />
          )}

          {activeTab === "correct" && (
            <HandwrittenGrader
              lessons={lessons}
              onAddAttempts={handleAddAttempts}
              onRecordMistakes={handleRecordMistakes}
            />
          )}

          {activeTab === "mistakes" && (
            <MistakesBook
              mistakes={mistakes}
              onRemoveMistake={handleRemoveMistake}
              onShowExplain={(word) => setExplainWord(word)}
              onRetestWord={handleRetestAction}
            />
          )}

          {activeTab === "ebbinghaus" && (
            <EbbinghausPlanner
              mistakes={mistakes}
              onShowExplain={(word) => setExplainWord(word)}
              onRetestWord={handleRetestAction}
            />
          )}

          {activeTab === "sentence" && (
            <SentencesTrainer lessons={lessons} onAddAttempts={handleAddAttempts} />
          )}

          {activeTab === "analytics" && (
            <AnalyticsDashboard stats={stats} mistakes={mistakes} />
          )}
        </main>

        {/* Unlocked Badges overview strip at footer - styled with High Density card aesthetics */}
        <div className="mt-12 bg-white rounded-[32px] p-6 border-2 border-blue-50/100 border-b-8 border-blue-500 shadow-sm flex flex-col md:flex-row items-center gap-5 justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-black text-blue-600 flex items-center gap-1.5">
              <Award className="text-orange-500 animate-pulse" size={18} />
              <span>我的学习荣誉画廊:</span>
            </h3>
          </div>

          <div className="flex flex-wrap gap-2.5 justify-center md:justify-end">
            {badges.map((badge) => (
              <div
                key={badge.id}
                className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition ${
                  badge.unlockedAt
                    ? "bg-amber-50 border-2 border-amber-200 text-amber-900 shadow-sm"
                    : "bg-gray-50 border border-gray-200/80 text-gray-400 opacity-60"
                }`}
                title={badge.description}
              >
                <span>{badge.icon}</span>
                <span>{badge.name}</span>
                {badge.unlockedAt && <span className="bg-amber-400 text-yellow-950 font-black text-[9px] px-1 rounded">得</span>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
