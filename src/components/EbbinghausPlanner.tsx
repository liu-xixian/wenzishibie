import React from "react";
import { GraduationCap, Hourglass, Calendar, CheckSquare, Sparkles, Trophy, RotateCcw } from "lucide-react";
import { Mistake } from "../types";

interface EbbinghausPlannerProps {
  mistakes: Mistake[];
  onShowExplain: (word: string) => void;
  onRetestWord: (word: string) => void;
}

export default function EbbinghausPlanner({ mistakes, onShowExplain, onRetestWord }: EbbinghausPlannerProps) {
  // Grouping mistakes based on their scheduled stage:
  // stage 0: Tonight, stage 1: Day 1, stage 2: Day 3, stage 3: Day 5, stage 4: Graduated
  const tonightQueue = mistakes.filter((m) => m.ebbinghausStage === 0);
  const day1Queue = mistakes.filter((m) => m.ebbinghausStage === 1);
  const day3Queue = mistakes.filter((m) => m.ebbinghausStage === 2);
  const day5Queue = mistakes.filter((m) => m.ebbinghausStage === 3);
  const graduatedQueue = mistakes.filter((m) => m.ebbinghausStage === 4 || m.consecutiveCorrectCount >= 3);

  const totalOngoingCount = tonightQueue.length + day1Queue.length + day3Queue.length + day5Queue.length;

  return (
    <div className="bg-white rounded-[32px] p-6 shadow-sm border-2 border-indigo-50/100 border-b-8 border-indigo-500">
      <div className="flex items-center gap-2.5 mb-5 border-b-2 border-indigo-100 pb-3">
        <span className="text-3xl">⏳</span>
        <div>
          <h2 className="text-2xl font-black text-indigo-600">艾宾浩斯科学复习计划</h2>
          <p className="text-gray-500 text-sm mt-0.5">
            根据德国心理学家艾宾浩斯拉记忆遗忘曲线进行遗忘追踪。根据抗遗忘复习节点自动推送生僻字，连续成功听写3次，即可荣誉“毕业”！
          </p>
        </div>
      </div>

      {/* Spaced Repeation visual banner */}
      <div className="bg-indigo-950 text-white rounded-2xl p-5 mb-8 flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="text-center md:text-left">
          <h3 className="font-extrabold text-lg flex items-center gap-1.5 justify-center md:justify-start">
            <Sparkles className="text-yellow-400" size={18} />
            <span>智能记忆状态监控盘</span>
          </h3>
          <p className="text-xs text-indigo-200 mt-2 max-w-sm font-semibold">
            目前有 <strong className="text-yellow-300 text-sm">{totalOngoingCount}</strong> 个汉字在智能抗遗忘循环中，有 <strong className="text-emerald-300 text-sm">{graduatedQueue.length}</strong> 个汉字已成功解锁，荣誉毕业！
          </p>
        </div>

        <div className="flex gap-4">
          <div className="bg-white/10 p-3 rounded-xl border border-white/15 text-center px-4 font-bold">
            <p className="text-[10px] text-indigo-300">抗遗忘战斗值</p>
            <p className="text-lg mt-0.5 font-mono text-yellow-300">
              {mistakes.length === 0
                ? "100%"
                : `${Math.round(((graduatedQueue.length) / (mistakes.length)) * 100)}%`}
            </p>
          </div>
          <div className="bg-white/10 p-3 rounded-xl border border-white/15 text-center px-4 font-bold">
            <p className="text-[10px] text-indigo-300">遗忘红线阈值</p>
            <p className="text-lg mt-0.5 font-mono text-rose-400">
              {tonightQueue.length > 5 ? "🔴 偏高" : "🟢 极佳"}
            </p>
          </div>
        </div>
      </div>

      {/* Progress Repetition Intervals Grid Columns */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 border-b border-indigo-100 pb-8">
        {/* Interval: Tonight (Stage 0) */}
        <div className="bg-rose-50/40 rounded-2xl border-2 border-rose-100 p-4">
          <div className="flex justify-between items-center border-b border-rose-200 pb-2 mb-3">
            <h4 className="font-extrabold text-sm text-rose-950 flex items-center gap-1">
              <Hourglass className="text-rose-500 animate-spin animate-duration-10000" size={14} />
              <span>本晚复习 ({tonightQueue.length})</span>
            </h4>
            <span className="text-[10px] uppercase font-mono font-bold text-rose-500">Node 1</span>
          </div>

          <div className="flex flex-col gap-2 max-h-64 overflow-y-auto pr-1">
            {tonightQueue.map((m) => (
              <div key={m.id} className="bg-white border rounded-xl p-2 shadow-sm flex flex-col gap-1.5 justify-between">
                <div>
                  <span className="font-extrabold text-gray-800 text-sm leading-none bg-orange-50 px-1 rounded">{m.item}</span>
                  <span className="text-[10px] text-gray-400 font-mono font-semibold ml-1.5">{m.pinyin}</span>
                </div>
                <div className="flex gap-1.5 justify-end">
                  <button onClick={() => onShowExplain(m.item)} className="text-[9px] bg-sky-100 text-sky-800 font-bold px-1.5 py-0.5 rounded hover:bg-sky-200">讲解</button>
                  <button onClick={() => onRetestWord(m.item)} className="text-[9px] bg-emerald-500 text-white font-bold px-1.5 py-0.5 rounded hover:bg-emerald-600">听写</button>
                </div>
              </div>
            ))}
            {tonightQueue.length === 0 && (
              <p className="text-gray-400 text-xs italic text-center py-6">本晚大胜，暂无复习任务</p>
            )}
          </div>
        </div>

        {/* Interval: Day 1 (Stage 1) */}
        <div className="bg-sky-50/40 rounded-2xl border-2 border-sky-100 p-4">
          <div className="flex justify-between items-center border-b border-sky-200 pb-2 mb-3">
            <h4 className="font-extrabold text-sm text-sky-950 flex items-center gap-1">
              <Calendar className="text-sky-500" size={14} />
              <span>第1天复习 ({day1Queue.length})</span>
            </h4>
            <span className="text-[10px] uppercase font-mono font-bold text-sky-500">Node 2</span>
          </div>

          <div className="flex flex-col gap-2 max-h-64 overflow-y-auto pr-1">
            {day1Queue.map((m) => (
              <div key={m.id} className="bg-white border rounded-xl p-2 shadow-sm flex flex-col gap-1.5 justify-between">
                <div>
                  <span className="font-extrabold text-gray-800 text-sm leading-none bg-orange-50 px-1 rounded">{m.item}</span>
                  <span className="text-[10px] text-gray-400 font-mono font-semibold ml-1.5">{m.pinyin}</span>
                </div>
                <div className="flex gap-1.5 justify-end">
                  <button onClick={() => onShowExplain(m.item)} className="text-[9px] bg-sky-100 text-sky-800 font-bold px-1.5 py-0.5 rounded hover:bg-sky-200">讲解</button>
                  <button onClick={() => onRetestWord(m.item)} className="text-[9px] bg-emerald-500 text-white font-bold px-1.5 py-0.5 rounded hover:bg-emerald-600">听写</button>
                </div>
              </div>
            ))}
            {day1Queue.length === 0 && (
              <p className="text-gray-400 text-xs italic text-center py-6">记忆良好，没有第1天错题</p>
            )}
          </div>
        </div>

        {/* Interval: Day 3 (Stage 2) */}
        <div className="bg-amber-50/40 rounded-2xl border-2 border-amber-100 p-4">
          <div className="flex justify-between items-center border-b border-amber-200 pb-2 mb-3">
            <h4 className="font-extrabold text-sm text-amber-950 flex items-center gap-1">
              <Calendar className="text-amber-500" size={14} />
              <span>第3天复习 ({day3Queue.length})</span>
            </h4>
            <span className="text-[10px] uppercase font-mono font-bold text-amber-500">Node 3</span>
          </div>

          <div className="flex flex-col gap-2 max-h-64 overflow-y-auto pr-1">
            {day3Queue.map((m) => (
              <div key={m.id} className="bg-white border rounded-xl p-2 shadow-sm flex flex-col gap-1.5 justify-between">
                <div>
                  <span className="font-extrabold text-gray-800 text-sm leading-none bg-orange-50 px-1 rounded">{m.item}</span>
                  <span className="text-[10px] text-gray-400 font-mono font-semibold ml-1.5">{m.pinyin}</span>
                </div>
                <div className="flex gap-1.5 justify-end">
                  <button onClick={() => onShowExplain(m.item)} className="text-[9px] bg-sky-100 text-sky-800 font-bold px-1.5 py-0.5 rounded hover:bg-sky-200">讲解</button>
                  <button onClick={() => onRetestWord(m.item)} className="text-[9px] bg-emerald-500 text-white font-bold px-1.5 py-0.5 rounded hover:bg-emerald-600">听写</button>
                </div>
              </div>
            ))}
            {day3Queue.length === 0 && (
              <p className="text-gray-400 text-xs italic text-center py-6">记忆保持中，暂无本期任务</p>
            )}
          </div>
        </div>

        {/* Interval: Day 5 (Stage 3) */}
        <div className="bg-violet-50/40 rounded-2xl border-2 border-violet-100 p-4">
          <div className="flex justify-between items-center border-b border-violet-200 pb-2 mb-3">
            <h4 className="font-extrabold text-sm text-violet-950 flex items-center gap-1">
              <Calendar className="text-violet-500" size={14} />
              <span>第5天复习 ({day5Queue.length})</span>
            </h4>
            <span className="text-[10px] uppercase font-mono font-bold text-violet-500">Node 4</span>
          </div>

          <div className="flex flex-col gap-2 max-h-64 overflow-y-auto pr-1">
            {day5Queue.map((m) => (
              <div key={m.id} className="bg-white border rounded-xl p-2 shadow-sm flex flex-col gap-1.5 justify-between">
                <div>
                  <span className="font-extrabold text-gray-800 text-sm leading-none bg-orange-50 px-1 rounded">{m.item}</span>
                  <span className="text-[10px] text-gray-400 font-mono font-semibold ml-1.5">{m.pinyin}</span>
                </div>
                <div className="flex gap-1.5 justify-end">
                  <button onClick={() => onShowExplain(m.item)} className="text-[9px] bg-sky-100 text-sky-800 font-bold px-1.5 py-0.5 rounded hover:bg-sky-200">讲解</button>
                  <button onClick={() => onRetestWord(m.item)} className="text-[9px] bg-emerald-500 text-white font-bold px-1.5 py-0.5 rounded hover:bg-emerald-600">听写</button>
                </div>
              </div>
            ))}
            {day5Queue.length === 0 && (
              <p className="text-gray-400 text-xs italic text-center py-6">完美，记忆终点没有累积</p>
            )}
          </div>
        </div>
      </div>

      {/* Graduation Hall of Fame (生字毕业名人堂 ⭐) */}
      <div className="mt-8 bg-emerald-50/30 p-5 rounded-2xl border-2 border-emerald-200">
        <h4 className="text-sm font-bold text-emerald-950 flex items-center gap-1.5 mb-3 border-b-2 border-emerald-200/50 pb-2">
          <GraduationCap className="text-emerald-500" size={18} />
          <span>汉字毕业荣誉名人堂 (听写大吉!)</span>
        </h4>

        {graduatedQueue.length === 0 ? (
          <p className="text-gray-400 text-xs text-center py-4 italic">
            这里收藏完美掌握的词汇。快去重新测试错题，连续正确3次让它们在此聚会吧！🏅
          </p>
        ) : (
          <div className="flex flex-wrap gap-2.5">
            {graduatedQueue.map((m) => (
              <div
                key={m.id}
                className="bg-white border-2 border-emerald-200 px-4 py-2 rounded-xl flex items-center gap-2 shadow-sm animate-fadeIn"
              >
                <span className="text-lg">🏅</span>
                <div>
                  <p className="font-extrabold text-gray-800 leading-none text-base">{m.item}</p>
                  <p className="text-[9px] font-mono font-bold text-emerald-500 mt-1">{m.pinyin}</p>
                </div>
                <span className="bg-emerald-500 font-bold text-[9px] text-white px-1 ml-1.5 rounded animate-pulse">毕业</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
