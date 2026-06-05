import React, { useState, useEffect } from "react";
import { Sparkles, BookOpen, AlertTriangle, AlertCircle, Check, HelpCircle, Loader2 } from "lucide-react";
import { AIExplanation } from "../types";

interface ExplanationGuideProps {
  word: string;
  onClose?: () => void;
}

export default function ExplanationGuide({ word, onClose }: ExplanationGuideProps) {
  const [loading, setLoading] = useState(false);
  const [explanation, setExplanation] = useState<AIExplanation | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Active quiz state
  const [quizAnswers, setQuizAnswers] = useState<{ [idx: number]: string }>({});
  const [quizChecked, setQuizChecked] = useState(false);
  const [quizScore, setQuizScore] = useState<number | null>(null);

  useEffect(() => {
    if (!word) return;
    fetchExplanation();
  }, [word]);

  const fetchExplanation = async () => {
    setLoading(true);
    setErrorMsg(null);
    setExplanation(null);
    setQuizAnswers({});
    setQuizChecked(false);
    setQuizScore(null);

    try {
      const res = await fetch("/api/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ word }),
      });

      if (!res.ok) {
        throw new Error("小艾老师解析出错，请检查API密钥。");
      }

      const data = await res.json();
      setExplanation({
        word: data.word,
        origin: data.origin,
        memoryTips: data.memoryTips,
        illustrationPrompt: data.illustrationPrompt,
        warningTips: data.warningTips,
        collocations: data.collocations || [],
      });
    } catch (err: any) {
      setErrorMsg(err.message || "请求解析失败，请重试。");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectQuiz = (idx: number, opt: string) => {
    if (quizChecked) return;
    setQuizAnswers({ ...quizAnswers, [idx]: opt });
  };

  const handleCheckQuiz = () => {
    if (!explanation) return;
    let correctCount = 0;
    explanation.collocations.forEach((colloc, idx) => {
      // Correct answer is the collocation string itself
      const chosen = quizAnswers[idx];
      if (chosen === colloc) {
        correctCount++;
      }
    });

    setQuizScore(correctCount);
    setQuizChecked(true);
  };

  return (
    <div className="bg-white rounded-[32px] p-6 shadow-sm border-2 border-yellow-100 border-b-8 border-yellow-500">
      <div className="flex justify-between items-center border-b-2 border-yellow-100 pb-3 mb-5">
        <div className="flex items-center gap-2">
          <span className="text-3xl">💡</span>
          <div>
            <h2 className="text-xl font-black font-sans text-gray-800">
              智能字词原理解析: <strong className="text-yellow-600 text-2xl font-black mx-1">“ {word} ”</strong>
            </h2>
            <p className="text-xs text-gray-400 font-semibold mt-0.5">
              通过字源演变故事、拆字口诀、和容易混淆的形近字对比，深度理解字词。
            </p>
          </div>
        </div>

        {onClose && (
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 font-bold text-sm bg-gray-100 w-8 h-8 rounded-full flex items-center justify-center transition cursor-pointer"
          >
            ✕
          </button>
        )}
      </div>

      {loading && (
        <div className="flex flex-col items-center justify-center p-12 text-center text-pink-700 min-h-[300px]">
          <Loader2 className="animate-spin text-pink-500 mb-4" size={48} />
          <h3 className="font-extrabold text-lg mt-2">小艾老师正在画字源原理图...</h3>
          <p className="text-xs text-gray-400 mt-1 max-w-xs">
            我们将调用大语言模型进行本字在甲骨文、古篆 radical 组装下的释义，并拼装记忆儿歌，马上到来！
          </p>
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-50 text-rose-850 p-4 rounded-xl border-2 border-rose-200 text-center">
          <p className="font-bold text-sm">{errorMsg}</p>
          <button
            onClick={fetchExplanation}
            className="mt-3 bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold px-4 py-1.5 rounded-lg"
          >
            重新尝试
          </button>
        </div>
      )}

      {explanation && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fadeIn">
          {/* Detailed analysis left (8 Column) */}
          <div className="lg:col-span-8 flex flex-col gap-5">
            {/* Card 1: Radical Origin (字源故事) */}
            <div className="bg-orange-50/30 p-4 rounded-2xl border-2 border-orange-100/50">
              <h4 className="text-xs font-bold text-orange-950 flex items-center gap-1.5 mb-2 border-b border-orange-100 pb-1">
                <span>🏮</span> ① 字源释义 (Radical Components History):
              </h4>
              <p className="text-sm text-gray-700 leading-relaxed font-semibold">
                {explanation.origin}
              </p>
            </div>

            {/* Card 2: Memory Tips & Rhyming (拆字记忆 & 记忆口诀) */}
            <div className="bg-yellow-50/40 p-4 rounded-2xl border-2 border-yellow-200">
              <h4 className="text-xs font-bold text-yellow-950 flex items-center gap-1.5 mb-2 border-b border-yellow-200 pb-1">
                <span>🌸</span> ② 拆字记忆口诀 (Mnemonic Rhyme):
              </h4>
              <p className="text-sm text-gray-800 leading-relaxed font-extrabold bg-white p-3 rounded-xl shadow-inner border border-yellow-100 text-center my-1.5">
                {explanation.memoryTips}
              </p>
            </div>

            {/* Card 3: Confusion Warn (形近字易错字提醒 ⚠️) */}
            <div className="bg-rose-50 text-rose-950 p-4 rounded-2xl border-2 border-rose-200">
              <h4 className="text-xs font-bold text-rose-950 flex items-center gap-1.5 mb-2 border-b border-rose-300 pb-1">
                <AlertTriangle size={14} className="text-rose-500" />
                <span>③ 易错笔画及形近字重点对比:</span>
              </h4>
              <p className="text-sm text-gray-800 leading-relaxed font-semibold">
                {explanation.warningTips}
              </p>
            </div>
          </div>

          {/* Interactive collocations right (4 Column) */}
          <div className="lg:col-span-4 flex flex-col gap-5">
            {/* Cartoon generated prompt banner */}
            <div className="bg-violet-50/40 p-4 rounded-2xl border-2 border-violet-100 flex flex-col items-center gap-3 text-center">
              <h4 className="text-xs font-extrabold text-violet-950 flex items-center gap-1">
                <span>🎨</span> 儿童卡通画图意境参考:
              </h4>

              {/* Draw beautiful simulated watercolor scene inside SVG ! */}
              <svg width="100" height="100" viewBox="0 0 100 100" className="bg-white rounded-2xl border-2 border-violet-100 shadow p-1">
                {/* Simulated cute scenery drawings */}
                <circle cx="50" cy="50" r="42" fill="#fffef2" />
                <circle cx="50" cy="50" r="30" fill="#e0f2fe" opacity="0.6" />
                <circle cx="28" cy="30" r="14" fill="#fef08a" opacity="0.8" className="animate-pulse" />
                <path d="M10 80 Q30 65 50 80 T90 80 L90 90 L10 90 Z" fill="#86efac" />
                <circle cx="45" cy="72" r="6" fill="#fca5a5" />
                <circle cx="58" cy="73" r="5" fill="#93c5fd" />
                <path d="M45 78 Q51.5 82 58 78" stroke="#374151" strokeWidth="2" fill="none" />
                <text x="35" y="48" fontSize="22" fontStyle="bold" fill="#be185d">字</text>
                <text x="56" y="55" fontSize="16" fill="#1e3a8a">画</text>
              </svg>

              <blockquote className="text-[10px] text-violet-700 bg-white p-2.5 rounded-xl border border-violet-100 italic leading-relaxed font-medium">
                “ {explanation.illustrationPrompt} ”
              </blockquote>
            </div>

            {/* Smart collocation quiz game! */}
            {explanation.collocations.length > 0 && (
              <div className="bg-emerald-50/50 p-4 rounded-2xl border-2 border-emerald-200">
                <h4 className="text-xs font-extrabold text-emerald-950 flex items-center gap-1.5 mb-2.5 border-b border-emerald-200 pb-1">
                  <span>🎯</span> 智能组词小测试 (选择连线):
                </h4>

                <div className="flex flex-col gap-3">
                  {explanation.collocations.map((colloc, idx) => {
                    const cleanedHeading = colloc.split("(")[0]?.replace(word, "______") || "______";
                    const isPassed = quizChecked && quizAnswers[idx] === colloc;

                    return (
                      <div key={idx} className="bg-white p-2.5 rounded-xl border border-emerald-100">
                        <p className="text-xs font-extrabold text-gray-700">
                          {idx + 1}. “ {word} ” + {cleanedHeading} 组词?
                        </p>
                        <div className="flex gap-2.5 mt-2">
                          {[colloc, `错词_${idx}`, `假词_${idx}`].sort().map((option, oIdx) => {
                            const parsedLabel = option.startsWith("错词_")
                              ? "错误配对"
                              : option.startsWith("假词_")
                              ? "无此搭配"
                              : option;

                            const isSelected = quizAnswers[idx] === option;

                            return (
                              <button
                                key={oIdx}
                                disabled={quizChecked}
                                onClick={() => handleSelectQuiz(idx, option)}
                                className={`flex-1 py-1 rounded text-[10px] font-bold border transition ${
                                  isSelected
                                    ? "bg-emerald-500 border-emerald-600 text-white shadow-sm"
                                    : "bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100"
                                }`}
                              >
                                {parsedLabel}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}

                  {!quizChecked ? (
                    <button
                      onClick={handleCheckQuiz}
                      disabled={Object.keys(quizAnswers).length < explanation.collocations.length}
                      className={`w-full py-2 rounded-xl text-xs font-bold text-white border-b-4 ${
                        Object.keys(quizAnswers).length === explanation.collocations.length
                          ? "bg-emerald-500 border-emerald-700 hover:bg-emerald-600 cursor-pointer active:scale-95"
                          : "bg-gray-300 border-gray-400 cursor-not-allowed"
                      }`}
                    >
                      检查组词对错!
                    </button>
                  ) : (
                    <div className="bg-white border p-2.5 rounded-xl text-center text-xs">
                      <p className="font-extrabold text-emerald-800">
                        🎉 打分: {quizScore} / {explanation.collocations.length}
                      </p>
                      <button
                        onClick={() => {
                          setQuizAnswers({});
                          setQuizChecked(false);
                          setQuizScore(null);
                        }}
                        className="mt-1.5 text-blue-500 text-[10px] font-extrabold hover:underline"
                      >
                        重新测试配对
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
