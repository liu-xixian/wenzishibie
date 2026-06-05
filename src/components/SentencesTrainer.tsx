import React, { useState, useEffect } from "react";
import { Volume2, BookOpen, Check, RefreshCw, HelpCircle, ArrowRight, Play, Award, Sparkles } from "lucide-react";
import { Lesson, AttemptLog } from "../types";

interface SentencesTrainerProps {
  lessons: Lesson[];
  onAddAttempts: (logs: AttemptLog[]) => void;
}

type DrillMode = "cloze" | "dictation" | "reorder" | "recitation";

export default function SentencesTrainer({ lessons, onAddAttempts }: SentencesTrainerProps) {
  const [selectedLessonId, setSelectedLessonId] = useState<string>(lessons[0]?.id || "");
  const [drillMode, setDrillMode] = useState<DrillMode>("cloze");

  // Game flow states
  const [activeSentence, setActiveSentence] = useState<string>("");
  const [clozeAnswer, setClozeAnswer] = useState<string>("");
  const [clozeMissingWord, setClozeMissingWord] = useState<string>("");
  const [clozeSentenceString, setClozeSentenceString] = useState<string>("");

  const [studentInput, setStudentInput] = useState<string>("");
  const [reorderChips, setReorderChips] = useState<{ id: string; val: string }[]>([]);
  const [reorderSelection, setReorderSelection] = useState<string[]>([]);

  const [hasChecked, setHasChecked] = useState<boolean>(false);
  const [isCorrect, setIsCorrect] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  // Active lesson
  const activeLesson = lessons.find((l) => l.id === selectedLessonId);

  useEffect(() => {
    loadNewSentence();
  }, [selectedLessonId, drillMode]);

  const loadNewSentence = () => {
    if (!activeLesson || activeLesson.sentences.length === 0) {
      setActiveSentence("");
      return;
    }

    const sentences = activeLesson.sentences;
    // pick one random sentence
    const randomSentence = sentences[Math.floor(Math.random() * sentences.length)];
    setActiveSentence(randomSentence);
    
    // Clear outputs
    setStudentInput("");
    setReorderSelection([]);
    setHasChecked(false);
    setIsCorrect(false);

    // Initializers according to type
    if (drillMode === "cloze") {
      // Pick a 2 character segment from core sentence
      const cleanSentence = randomSentence.replace(/[，。？！、]/g, " ");
      const pieces = cleanSentence.split(" ").filter((p) => p.length >= 2);
      let missing = "春风";
      if (pieces.length > 0) {
        missing = pieces[Math.floor(Math.random() * pieces.length)].slice(0, 2);
      }
      setClozeMissingWord(missing);
      setClozeSentenceString(randomSentence.replace(missing, " ______ "));
      setClozeAnswer("");
    } else if (drillMode === "reorder") {
      // Reorder: Split into characters or chunks
      const marksReg = /[，。？！、]/g;
      const cleanLine = randomSentence.replace(marksReg, "");
      const splits = cleanLine.split("").map((val, idx) => ({
        id: `c_${idx}_${val}`,
        val,
      }));
      // Suffle chips
      const shuffled = [...splits].sort(() => Math.random() - 0.5);
      setReorderChips(shuffled);
    }
  };

  const handleSpeakSentence = () => {
    if ("speechSynthesis" in window && activeSentence) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(activeSentence);
      utterance.lang = "zh-CN";
      utterance.rate = 0.8; // Year 2 sentence slower speed
      utterance.onstart = () => setIsPlaying(true);
      utterance.onend = () => setIsPlaying(false);
      utterance.onerror = () => setIsPlaying(false);
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleChipClick = (chip: { id: string; val: string }) => {
    if (hasChecked) return;
    // Filter chosen
    setReorderSelection([...reorderSelection, chip.val]);
    setReorderChips(reorderChips.filter((c) => c.id !== chip.id));
  };

  const handleRemoveChip = (valStr: string, idx: number) => {
    if (hasChecked) return;
    setReorderSelection(reorderSelection.filter((_, i) => i !== idx));
    setReorderChips([...reorderChips, { id: `c_restored_${idx}_${valStr}`, val: valStr }]);
  };

  const handleCheckAnswer = () => {
    let checkPass = false;
    let typedStr = studentInput.trim();

    if (drillMode === "cloze") {
      checkPass = clozeAnswer.trim() === clozeMissingWord;
      typedStr = clozeAnswer;
    } else if (drillMode === "reorder") {
      const compiled = reorderSelection.join("");
      const cleanLine = activeSentence.replace(/[，。？！、]/g, "");
      checkPass = compiled === cleanLine;
      typedStr = compiled;
    } else {
      // Dictation and Recitation full text compare
      const cleanStudent = typedStr.replace(/[，。？！、\s]/g, "");
      const cleanTarget = activeSentence.replace(/[，。？！、\s]/g, "");
      checkPass = cleanStudent === cleanTarget;
    }

    setIsCorrect(checkPass);
    setHasChecked(true);

    const log: AttemptLog = {
      id: "att_sentence_" + Date.now(),
      item: activeSentence,
      type: "sentence_practice",
      studentAnswer: typedStr,
      correctAnswer: activeSentence,
      isCorrect: checkPass,
      score: checkPass ? 100 : 0,
      time: new Date().toISOString(),
    };

    onAddAttempts([log]);

    if ("speechSynthesis" in window) {
      if (checkPass) {
        speakText("你太了不起了，句子回答正确！奖励大红花一朵！");
      } else {
        speakText("不对哦，仔细观察课文重点句，我们再试一次吧！");
      }
    }
  };

  const speakText = (text: string) => {
    if ("speechSynthesis" in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "zh-CN";
      utterance.rate = 1;
      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <div className="bg-white rounded-[32px] p-6 shadow-sm border-2 border-cyan-50/100 border-b-8 border-cyan-500">
      <div className="flex items-center gap-2.5 mb-5 border-b-2 border-cyan-100 pb-3">
        <span className="text-3xl">📖</span>
        <div>
          <h2 className="text-2xl font-black text-cyan-600">核心重点课文句复习</h2>
          <p className="text-gray-500 text-sm mt-0.5">
            二年级下册课文经典必背重点句钻研。内置 填空、听写、排序、默写四种课中高互动训练，提高阅读写作造句硬基础！
          </p>
        </div>
      </div>

      {/* Inputs controls */}
      <div className="bg-cyan-50/40 p-4 rounded-2xl border-2 border-cyan-100 mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Lesson selection */}
        <div>
          <label className="text-xs font-bold text-cyan-800">1. 选择听写句子课文来源</label>
          <select
            value={selectedLessonId}
            onChange={(e) => setSelectedLessonId(e.target.value)}
            className="w-full mt-1.5 px-3 py-2 bg-white rounded-xl border border-cyan-200 text-sm font-bold text-gray-700 outline-none focus:border-cyan-400"
          >
            {lessons.map((lesson) => (
              <option key={lesson.id} value={lesson.id}>
                第{lesson.unit}单元 - {lesson.title} {lesson.sentences.length > 0 ? `(${lesson.sentences.length}句)` : "(无重点句)"}
              </option>
            ))}
          </select>
        </div>

        {/* Training Modes */}
        <div>
          <label className="text-xs font-bold text-cyan-800">2. 重大训练模式切换</label>
          <div className="flex gap-2 mt-1.5">
            {[
              { type: "cloze", label: "填空题 (字词)" },
              { type: "dictation", label: "听写题 (看音)" },
              { type: "reorder", label: "排序题 (连线)" },
              { type: "recitation", label: "默写题 (背诵)" },
            ].map(({ type, label }) => (
              <button
                key={type}
                onClick={() => setDrillMode(type as any)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                  drillMode === type
                    ? "bg-cyan-500 border-cyan-600 text-white shadow-sm"
                    : "bg-white border-cyan-200 text-cyan-700 hover:bg-cyan-50"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {activeSentence ? (
        <div className="bg-sky-50/20 rounded-3xl p-6 border-2 border-sky-100 flex flex-col gap-6">
          {/* Driller Workspace */}
          <div className="flex flex-col items-center gap-4">
            {/* Play sentence sound */}
            {(drillMode === "dictation" || drillMode === "recitation" || hasChecked) && (
              <button
                onClick={handleSpeakSentence}
                className="bg-cyan-500 hover:bg-cyan-600 border-cyan-700 border-b-4 text-white font-bold px-4 py-2 rounded-full flex items-center gap-1.5 shadow active:scale-95 transition"
              >
                <Volume2 size={18} />
                <span>教师标准语音发音</span>
              </button>
            )}

            {/* Sub-modes details */}
            {drillMode === "cloze" && (
              <div className="text-center my-4 flex flex-col items-center">
                <span className="text-2xl font-bold text-sky-950 tracking-wider">
                  {clozeSentenceString}
                </span>
                <p className="text-xs text-gray-400 mt-2">请填入句子中少掉的词语，正确的是以下哪个字词？</p>
                <div className="flex gap-2 mt-4">
                  {[clozeMissingWord, "春雨", "柳枝", "碧玉"].sort().map((item, idx) => (
                    <button
                      key={idx}
                      disabled={hasChecked}
                      onClick={() => setClozeAnswer(item)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold border transition ${
                        clozeAnswer === item
                          ? "bg-cyan-500 border-cyan-600 text-white shadow"
                          : "bg-white border-cyan-200 text-cyan-800 hover:bg-cyan-50"
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {drillMode === "dictation" && (
              <div className="text-center my-4 flex flex-col items-center w-full max-w-lg">
                <div className="bg-gray-100/50 p-4 rounded-xl text-gray-400 italic text-xs mb-3">
                  🔊 老师已朗读了重点句。请根据声音输入标准完整的拼音汉字句：
                </div>
                <input
                  type="text"
                  placeholder="在这里打字写出句子，注意标点符号，例如：雷锋叔叔留下了足迹。"
                  value={studentInput}
                  disabled={hasChecked}
                  onChange={(e) => setStudentInput(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border-2 border-cyan-200 text-center text-sm font-bold bg-white text-gray-700 focus:border-cyan-500"
                />
              </div>
            )}

            {drillMode === "reorder" && (
              <div className="text-center my-2 flex flex-col items-center w-full">
                {/* Visual results stack */}
                <div className="bg-white border-2 border-cyan-100 rounded-2xl p-4 min-h-[50px] w-full max-w-xl flex flex-wrap gap-2 justify-center items-center">
                  {reorderSelection.length === 0 ? (
                    <span className="text-xs text-gray-400 font-semibold italic">下面汉字已被吹乱了，点击下方字块重新组装：</span>
                  ) : (
                    reorderSelection.map((val, idx) => (
                      <button
                        key={idx}
                        disabled={hasChecked}
                        onClick={() => handleRemoveChip(val, idx)}
                        className="bg-yellow-150 border-2 border-yellow-400 text-yellow-950 font-bold px-3 py-1 rounded-xl text-base shadow hover:bg-red-50 hover:border-red-300 transition"
                      >
                        {val}
                      </button>
                    ))
                  )}
                </div>

                {/* Scrambled source elements */}
                <div className="flex flex-wrap gap-2.5 justify-center max-w-xl mt-6">
                  {reorderChips.map((chip) => (
                    <button
                      key={chip.id}
                      disabled={hasChecked}
                      onClick={() => handleChipClick(chip)}
                      className="bg-cyan-50 border-2 border-cyan-200 text-cyan-950 font-bold px-3.5 py-1.5 rounded-xl text-base shadow hover:scale-105 active:scale-95 transition hover:bg-cyan-100 cursor-pointer"
                    >
                      {chip.val}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {drillMode === "recitation" && (
              <div className="text-center my-4 flex flex-col items-center w-full max-w-lg">
                <span className="text-sm font-bold text-cyan-800 bg-sky-100 rounded-full px-4 py-1 flex items-center gap-1">
                  💡 2nd Grade Core Recitation/默写任务
                </span>
                <p className="text-xs text-gray-400 mt-2">
                  本课包含必背唐诗或经典语句。请闭起眼睛回想一下，在这里默写写出来：
                </p>
                <textarea
                  placeholder="在这里输入，比如：不知细叶谁裁出，二月春风似剪刀。"
                  value={studentInput}
                  disabled={hasChecked}
                  onChange={(e) => setStudentInput(e.target.value)}
                  className="w-full mt-3 px-4 py-3 rounded-2xl border-2 border-cyan-200 text-center text-sm font-bold bg-white text-gray-700 outline-none focus:border-cyan-500 h-24"
                />
              </div>
            )}

            {/* Check action button */}
            {!hasChecked ? (
              <button
                onClick={handleCheckAnswer}
                className="bg-emerald-500 hover:bg-emerald-600 border-emerald-750 border-b-4 text-white font-extrabold px-6 py-2.5 rounded-xl text-sm shadow active:scale-95 transition"
              >
                检查对错
              </button>
            ) : (
              <button
                onClick={loadNewSentence}
                className="bg-cyan-500 hover:bg-cyan-600 border-cyan-700 border-b-4 text-white font-extrabold px-6 py-2.5 rounded-xl text-sm shadow active:scale-95 transition flex items-center gap-1"
              >
                <span>下一句挑战</span>
                <ArrowRight size={14} />
              </button>
            )}
          </div>

          {/* Results prompt card */}
          {hasChecked && (
            <div
              className={`p-4 rounded-2xl border-2 flex items-center justify-between gap-3 animate-fadeIn ${
                isCorrect
                  ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                  : "bg-rose-50 border-rose-300 text-rose-800"
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="text-3xl">{isCorrect ? "🎉" : "⚠️"}</span>
                <div>
                  <h4 className="font-extrabold text-base">
                    {isCorrect ? "哇噻，句子默写完全正确！" : "有些字词写错了哦。"}
                  </h4>
                  <p className="text-xs font-semibold mt-1">
                    标准课文重点句：
                    <strong className="underline decoration-wavy text-blue-950 font-extrabold mx-1 bg-white px-2 py-0.5 rounded border">
                      {activeSentence}
                    </strong>
                  </p>
                </div>
              </div>

              {isCorrect && (
                <span className="bg-yellow-400 text-yellow-950 text-[10px] font-bold px-2 py-1 rounded flex items-center gap-0.5">
                  <Sparkles size={10} /> +20 积分!
                </span>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-12 text-gray-450 border border-dashed rounded-3xl">
          <p className="font-bold">本节语文课暂无重点默写句段。</p>
          <p className="text-xs text-gray-400 mt-1">请尝试切换为第1、2、5或7单元课文进行段落大闯关！</p>
        </div>
      )}
    </div>
  );
}
