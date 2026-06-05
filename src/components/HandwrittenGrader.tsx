import React, { useState } from "react";
import { Upload, Camera, FileCheck, CheckCircle2, XCircle, AlertCircle, RefreshCw, Star } from "lucide-react";
import { Lesson, AttemptLog } from "../types";

interface HandwrittenGraderProps {
  lessons: Lesson[];
  onAddAttempts: (logs: AttemptLog[]) => void;
  onRecordMistakes: (wrongs: { item: string; pinyin: string; type: "character" | "word" | "sentence"; lessonId: string; lessonTitle: string; unit: number }[]) => void;
}

export default function HandwrittenGrader({ lessons, onAddAttempts, onRecordMistakes }: HandwrittenGraderProps) {
  const [selectedLessonId, setSelectedLessonId] = useState<string>(lessons[0]?.id || "");
  const [correctItemType, setCorrectItemType] = useState<"char" | "word" | "sentence">("word");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [gradingResult, setGradingResult] = useState<{
    overallScore: number;
    corrections: {
      correctItem: string;
      pinyin: string;
      isCorrect: boolean;
      studentWrite: string;
      errorType: "correct" | "wrong_char" | "missing_char" | "extra_char" | "pinyin_error";
      highlightDiff: string;
      feedback: string;
    }[];
    motivationalWords: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const activeLesson = lessons.find((l) => l.id === selectedLessonId);

  // Get the reference target items for comparison
  const targetChecklist = activeLesson
    ? correctItemType === "char"
      ? activeLesson.characters
      : correctItemType === "word"
      ? activeLesson.words
      : activeLesson.sentences
    : [];

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setImagePreview(event.target.result as string);
          setGradingResult(null);
          setErrorMsg(null);
          setSuccessMsg(null);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGradePaper = async () => {
    if (!imagePreview || !activeLesson) return;
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const response = await fetch("/api/correct", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: imagePreview,
          correctAnswers: targetChecklist,
          mode: correctItemType === "char" ? "pinyin_to_word" : "ocr-correction",
        }),
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || "服务端批改识别失败，请检查API密钥。");
      }

      const data = await response.json();
      setGradingResult(data);

      // Record logs and errors in parent state for persistence
      const logs: AttemptLog[] = data.corrections.map((c: any) => ({
        id: "att_" + idxHash(c.correctItem),
        item: c.correctItem,
        type: correctItemType === "char" ? "pinyin_to_word" : "word_to_pinyin",
        studentAnswer: c.studentWrite,
        correctAnswer: c.correctItem,
        isCorrect: c.isCorrect,
        score: c.isCorrect ? 100 : 0,
        time: new Date().toISOString(),
      }));

      onAddAttempts(logs);

      // Extract wrong ones to record inside the mistake book
      const wrongs = data.corrections
        .filter((c: any) => !c.isCorrect)
        .map((c: any) => ({
          item: c.correctItem,
          pinyin: c.pinyin,
          type: correctItemType === "char" ? "character" : correctItemType === "word" ? "word" : "sentence",
          lessonId: activeLesson.id,
          lessonTitle: activeLesson.title,
          unit: activeLesson.unit,
        }));

      if (wrongs.length > 0) {
        onRecordMistakes(wrongs);
      }

      setSuccessMsg(`🎉 拍照批改完成！获得打分：${data.overallScore} 分！已智能同步错题本和打卡进度。`);
    } catch (err: any) {
      setErrorMsg(err.message || "进行AI拍照批改时发生错误，请稍后重试。");
    } finally {
      setLoading(false);
    }
  };

  const idxHash = (str: string) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs(hash).toString(36);
  };

  return (
    <div className="bg-white rounded-[32px] p-6 shadow-sm border-2 border-emerald-50/100 border-b-8 border-emerald-500">
      <div className="flex items-center gap-2.5 mb-4 pb-3 border-b-2 border-emerald-100">
        <span className="text-3xl">💯</span>
        <div>
          <h2 className="text-2xl font-black text-emerald-600 flex items-center gap-2">
            <span>AI拍照听写批改</span>
            <span className="text-xs bg-emerald-50 border border-emerald-200 text-emerald-700 px-2.5 py-1 rounded-full font-bold flex items-center gap-1">
              📷 离线纸笔 拍图批改
            </span>
          </h2>
          <p className="text-gray-500 text-sm mt-0.5">
            提倡孩子在线下纸笔、练习本上进行实际字词听写，完成后一键拍照上传，AI将自动检测手写汉字，识别错字、多字及漏字！
          </p>
        </div>
      </div>

      {successMsg && (
        <div className="bg-emerald-50 text-emerald-800 border-2 border-emerald-300 p-4 rounded-2xl mb-4 font-bold flex items-center gap-2 animate-bounce">
          <span>✨</span>
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-50 text-rose-800 border-2 border-rose-300 p-4 rounded-2xl mb-4 font-bold flex items-center gap-2">
          <AlertCircle size={20} className="text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Inputs controls */}
      <div className="bg-teal-50/40 p-4 rounded-2xl border-2 border-teal-100/50 mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Lesson selection */}
        <div>
          <label className="text-xs font-bold text-teal-800">1. 选择对应的课文/段落</label>
          <select
            value={selectedLessonId}
            onChange={(e) => {
              setSelectedLessonId(e.target.value);
              setGradingResult(null);
            }}
            className="w-full mt-1.5 px-3 py-2 bg-white rounded-xl border border-teal-200 text-sm font-bold text-gray-700 outline-none focus:border-teal-400"
          >
            {lessons.map((lesson) => (
              <option key={lesson.id} value={lesson.id}>
                第{lesson.unit}单元 - {lesson.title} {lesson.subTitle ? `(${lesson.subTitle})` : ""}
              </option>
            ))}
          </select>
        </div>

        {/* Item type */}
        <div>
          <label className="text-xs font-bold text-teal-800">2. 听写检测类型</label>
          <div className="flex gap-2 mt-1.5">
            {[
              { type: "char", label: "生字写字表" },
              { type: "word", label: "词语表词组" },
              { type: "sentence", label: "课文重点句" },
            ].map(({ type, label }) => (
              <button
                key={type}
                onClick={() => {
                  setCorrectItemType(type as any);
                  setGradingResult(null);
                }}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                  correctItemType === type
                    ? "bg-teal-500 border-teal-600 text-white shadow-sm"
                    : "bg-white border-teal-200 text-teal-700 hover:bg-teal-50"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* References overview */}
        <div>
          <label className="text-xs font-bold text-teal-800">标准答案对比名单预览 ({targetChecklist.length}个):</label>
          <div className="mt-1.5 max-h-16 overflow-y-auto border border-teal-100 bg-white rounded-xl p-2 text-xs font-semibold text-gray-500 flex flex-wrap gap-1">
            {targetChecklist.map((item, idx) => (
              <span key={idx} className="bg-gray-50 px-1 py-0.5 rounded text-gray-600">
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Main graders segment */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Upload paper preview (5 cols) */}
        <div className="lg:col-span-12 xl:col-span-5 flex flex-col gap-4">
          <div className="border border-teal-100 bg-teal-50/10 rounded-3xl p-5 flex flex-col items-center justify-center text-center relative group min-h-[300px]">
            {imagePreview ? (
              <div className="w-full h-full flex flex-col items-center">
                <img
                  src={imagePreview}
                  alt="Grading Paper"
                  className="max-h-72 object-contain rounded-2xl shadow-md border-2 border-teal-100"
                />
                <button
                  onClick={() => {
                    setImagePreview(null);
                    setGradingResult(null);
                  }}
                  className="mt-3 text-red-500 bg-red-50 hover:bg-red-100 px-4 py-1.5 rounded-full font-bold text-xs"
                >
                  更换听写照片
                </button>
              </div>
            ) : (
              <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer py-10">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                <div className="bg-teal-500 text-white p-4 rounded-full shadow-md mb-3 hover:scale-105 transition">
                  <Camera size={32} />
                </div>
                <h3 className="font-bold text-gray-700 text-lg">上传或手机拍摄听写纸照片</h3>
                <p className="text-gray-400 text-xs mt-2.5 max-w-xs leading-relaxed">
                  请在光线明亮的环境下从正上方拍摄，保证生字清晰，背景整洁
                </p>
              </label>
            )}
          </div>

          {imagePreview && !gradingResult && (
            <button
              onClick={handleGradePaper}
              disabled={loading}
              className={`w-full py-3.5 rounded-2xl font-bold text-white shadow-md border-b-4 flex items-center justify-center gap-1.5 text-base transition-all ${
                loading
                  ? "bg-gray-400 border-gray-600 cursor-not-allowed"
                  : "bg-teal-500 hover:bg-teal-600 border-teal-700 active:scale-95"
              }`}
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-3 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>小艾老师阅卷批改中...</span>
                </>
              ) : (
                <>
                  <FileCheck size={20} />
                  <span>批改写好的答卷</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* AI Grader results summary (7 cols) */}
        <div className="lg:col-span-12 xl:col-span-7">
          {loading && (
            <div className="bg-teal-50/40 rounded-3xl p-8 flex flex-col items-center justify-center text-center border-2 border-teal-100 h-full min-h-[300px]">
              <span className="text-5xl animate-spin animate-duration-3000">💯</span>
              <h3 className="font-bold text-lg text-teal-950 mt-4">语文老师阅卷批改中...</h3>
              <p className="text-gray-500 text-xs max-w-xs mt-2 leading-relaxed">
                小艾老师正在逐个识别手写汉字的笔画偏旁、汉字读音音标、偏旁radical是否标准，请稍候。
              </p>
            </div>
          )}

          {!loading && !gradingResult && (
            <div className="border-4 border-dashed border-gray-100 rounded-3xl p-8 flex flex-col items-center justify-center text-center h-full min-h-[300px]">
              <FileCheck className="text-gray-200" size={64} />
              <h4 className="font-bold text-gray-400 mt-4 text-base">等待上传答卷分析</h4>
              <p className="text-gray-400 text-xs mt-1.5 max-w-xs leading-relaxed">
                完成上传后，AI将生成详尽的智能评分表，高亮画出具体写错的笔画结构、拼音音调，提供精深的错字诊断以及鼓励评语。
              </p>
            </div>
          )}

          {!loading && gradingResult && (
            <div className="relative bg-teal-50/20 rounded-3xl p-6 border-2 border-teal-100 flex flex-col justify-between h-full gap-5 animate-fadeIn">
              <div>
                {/* Score & Encouragement Header */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b-2 border-teal-100pb pb-4 mb-4 gap-4">
                  <div className="flex items-center gap-3">
                    <div className="relative flex items-center justify-center w-20 h-20 rounded-full bg-yellow-400 text-yellow-950 border-4 border-white shadow-md">
                      <div className="absolute text-3xl font-extrabold font-mono mt-[-2px]">{gradingResult.overallScore}</div>
                      <span className="absolute bottom-1 right-1 text-xs">分</span>
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-gray-800">听写批改报告单</h3>
                      <p className="text-sm font-semibold text-teal-700 flex items-center gap-0.5 mt-0.5">
                        <Star size={12} className="fill-current text-yellow-400" />
                        <span>课文: 《{activeLesson?.title}》</span>
                      </p>
                    </div>
                  </div>

                  <p className="bg-white/90 border border-teal-200 text-teal-800 rounded-2xl px-4 py-2 text-xs font-bold max-w-xs shadow-sm">
                    💬 {gradingResult.motivationalWords}
                  </p>
                </div>

                {/* Analysis Line List */}
                <h4 className="text-xs font-bold text-teal-800 mb-2">批改对发明细:</h4>
                <div className="flex flex-col gap-3 max-h-80 overflow-y-auto scrollbar-none pr-1">
                  {gradingResult.corrections.map((item, idx) => {
                    const errorBadge = {
                      correct: { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200", icon: <CheckCircle2 size={16} /> },
                      wrong_char: { bg: "bg-red-50", text: "text-red-700", border: "border-red-200", icon: <XCircle size={16} /> },
                      missing_char: { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200", icon: <AlertCircle size={16} /> },
                      extra_char: { bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-200", icon: <AlertCircle size={16} /> },
                      pinyin_error: { bg: "bg-cyan-50", text: "text-cyan-700", border: "border-cyan-200", icon: <XCircle size={16} /> },
                    }[item.errorType || (item.isCorrect ? "correct" : "wrong_char")] || { bg: "bg-gray-50", text: "text-gray-700", border: "border-gray-200", icon: <CheckCircle2 size={16} /> };

                    return (
                      <div
                        key={idx}
                        className={`p-3 rounded-2xl border-2 shadow-sm flex flex-col gap-2 transition ${errorBadge.bg} ${errorBadge.border}`}
                      >
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <span className={errorBadge.text}>{errorBadge.icon}</span>
                            <span className="text-sm font-bold text-gray-800">
                              标准示范: {item.correctItem}
                            </span>
                            <span className="text-xs text-gray-400 font-mono font-bold">
                              ({item.pinyin})
                            </span>
                          </div>

                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${errorBadge.bg} ${errorBadge.text} border-current border`}>
                            {item.isCorrect
                              ? "完全正确"
                              : {
                                  wrong_char: "错字提醒",
                                  missing_char: "漏字遗漏",
                                  extra_char: "多字多笔",
                                  pinyin_error: "拼音音标错",
                                }[item.errorType] || "有待改进"}
                          </span>
                        </div>

                        {!item.isCorrect && (
                          <div className="bg-white/80 p-2.5 rounded-xl border border-gray-100 flex flex-col gap-1">
                            <p className="text-xs text-gray-700 font-medium">
                              ✍️ 学生答案:{" "}
                              <span className="text-red-500 font-bold decoration-wavy decoration-red-500 underline">
                                {item.studentWrite || "(空白未写)"}
                              </span>
                            </p>
                            <p className="text-xs text-gray-600 font-bold mt-0.5">
                              ⚠️ 错误说明: <span className="text-red-600 underline decoration-dotted">{item.highlightDiff}</span>
                            </p>
                            <p className="text-[11px] text-gray-500 leading-relaxed italic mt-1 bg-teal-50/20 p-1.5 rounded-lg">
                              💡 老师解析: {item.feedback}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Refresh buttons */}
              <button
                onClick={() => {
                  setImagePreview(null);
                  setGradingResult(null);
                }}
                className="w-full bg-teal-500 hover:bg-teal-600 border-teal-700 border-b-4 text-white font-bold py-2.5 rounded-2xl flex items-center justify-center gap-1.5 shadow"
              >
                <RefreshCw size={16} />
                <span>批改另外一份作业</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
