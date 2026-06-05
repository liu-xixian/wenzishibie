import React, { useState } from "react";
import { Trash2, HelpCircle, BookOpen, AlertTriangle, ArrowUpDown, ChevronDown, Check } from "lucide-react";
import { Mistake } from "../types";

interface MistakesBookProps {
  mistakes: Mistake[];
  onRemoveMistake: (id: string) => void;
  onShowExplain: (word: string) => void;
  onRetestWord: (word: string) => void;
}

export default function MistakesBook({ mistakes, onRemoveMistake, onShowExplain, onRetestWord }: MistakesBookProps) {
  const [selectedUnit, setSelectedUnit] = useState<number | "all">("all");
  const [sortOrder, setSortOrder] = useState<"count_desc" | "time_desc">("count_desc");
  const [searchQuery, setSearchQuery] = useState("");

  // Filtering
  const filteredMistakes = mistakes.filter((m) => {
    const matchesUnit = selectedUnit === "all" || m.unit === selectedUnit;
    const matchesQuery = m.item.includes(searchQuery) || m.pinyin.includes(searchQuery);
    return matchesUnit && matchesQuery;
  });

  // Sorting
  const sortedMistakes = [...filteredMistakes].sort((a, b) => {
    if (sortOrder === "count_desc") {
      return b.errorCount - a.errorCount;
    } else {
      return new Date(b.lastErrorTime).getTime() - new Date(a.lastErrorTime).getTime();
    }
  });

  // Extract unique Units
  const unitsList = Array.from(new Set(mistakes.map((m) => m.unit))).sort((a, b) => a - b);

  return (
    <div className="bg-white rounded-[32px] p-6 shadow-sm border-2 border-rose-50/100 border-b-8 border-rose-500">
      <div className="flex items-center gap-2.5 mb-5 border-b-2 border-rose-100 pb-3">
        <span className="text-3xl">📓</span>
        <div>
          <h2 className="text-2xl font-black text-rose-600">智能错题中心</h2>
          <p className="text-gray-500 text-sm mt-0.5">
            听写或闯关中写错的笔顺汉字及拼音会自动记录至此。错题与艾宾浩斯复习引擎智能关联，连续正确3次即可毕业自动移除！
          </p>
        </div>
      </div>

      {/* Filters & Sorting */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-center mb-6">
        <div className="flex flex-wrap gap-2.5 items-center w-full md:w-auto">
          {/* Unit Filter */}
          <span className="text-xs font-bold text-gray-500">单元筛选:</span>
          <button
            onClick={() => setSelectedUnit("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
              selectedUnit === "all"
                ? "bg-rose-500 border-rose-600 text-white shadow-sm"
                : "bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100"
            }`}
          >
            全部
          </button>
          {unitsList.map((unit) => (
            <button
              key={unit}
              onClick={() => setSelectedUnit(unit)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                selectedUnit === unit
                  ? "bg-rose-500 border-rose-600 text-white shadow-sm"
                  : "bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100"
              }`}
            >
              第 {unit} 单元
            </button>
          ))}
        </div>

        {/* Searching and sorting dropdowns */}
        <div className="flex flex-wrap gap-3 w-full md:w-auto justify-end">
          <input
            type="text"
            placeholder="搜索错字、词语..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="px-4 py-2 border-2 border-rose-100 rounded-xl text-xs font-semibold outline-none focus:border-rose-400 bg-rose-50/10 placeholder-gray-400"
          />

          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as any)}
            className="px-3 py-2 border border-rose-200 rounded-xl text-xs font-bold text-gray-700 bg-white"
          >
            <option value="count_desc">🗂️ 按错误次数排序 (TOP 榜)</option>
            <option value="time_desc">⏰ 按最后错题时间排序</option>
          </select>
        </div>
      </div>

      {sortedMistakes.length === 0 ? (
        <div className="border-4 border-dashed border-gray-100 rounded-3xl p-12 text-center flex flex-col items-center">
          <span className="text-6xl animate-bounce">🎈</span>
          <h3 className="font-bold text-gray-400 text-lg mt-5">空空如也！暂时没有错题记录！</h3>
          <p className="text-gray-400 text-xs mt-1.5 max-w-xs">
            恭喜！孩子真的很聪明，继续保持，在听写闯关中拿下满分吧！
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sortedMistakes.map((mistake) => (
            <div
              key={mistake.id}
              className={`rounded-2xl p-4 border bg-white flex flex-col justify-between gap-3 shadow hover:shadow-md transition relative overflow-hidden group ${
                mistake.errorCount >= 5 ? "border-rose-300 bg-rose-50/10" : "border-gray-200"
              }`}
            >
              {/* Top info row */}
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-xs font-bold text-gray-400 font-mono">
                    第{mistake.unit}单元 - 《{mistake.lessonTitle}》
                  </span>
                  <div className="mt-1 flex items-baseline gap-2">
                    <h3 className="text-2xl font-extrabold text-gray-800 tracking-wider">
                      {mistake.item}
                    </h3>
                    <span className="text-xs font-bold text-gray-400 font-mono">
                      {mistake.pinyin}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-end">
                  {mistake.errorCount >= 5 && (
                    <span className="bg-red-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full mb-1 flex items-center gap-0.5 animate-pulse">
                      <AlertTriangle size={8} /> 重灾区
                    </span>
                  )}
                  <span className="bg-rose-50 text-rose-800 text-[10px] px-2 py-0.5 rounded-full font-extrabold border border-rose-200 shadow-inner">
                    错 {mistake.errorCount} 次
                  </span>
                </div>
              </div>

              {/* Spaced learning progress badge */}
              <div className="bg-gray-50 border border-gray-100 rounded-xl p-2.5 flex items-center justify-between text-xs">
                <div>
                  <p className="text-[10px] text-gray-400 font-bold">间隔复习进度 (连续正确才毕业):</p>
                  <div className="flex gap-1.5 mt-1 items-center">
                    {Array.from({ length: 3 }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`w-3 h-3 rounded-full border flex items-center justify-center text-[8px] font-bold ${
                          idx < mistake.consecutiveCorrectCount
                            ? "bg-emerald-400 border-emerald-500 text-white"
                            : "bg-gray-100 border-gray-300 text-gray-300"
                        }`}
                      >
                        {idx < mistake.consecutiveCorrectCount ? "✓" : idx + 1}
                      </span>
                    ))}
                    <span className="text-[10px] font-bold text-gray-500 ml-1">
                      {mistake.consecutiveCorrectCount >= 3 ? "🎓 毕业" : `差 ${3 - mistake.consecutiveCorrectCount}次`}
                    </span>
                  </div>
                </div>

                {/* Remaining hour review timer */}
                <div className="text-right">
                  <p className="text-[10px] text-gray-400 font-bold">复习时机</p>
                  <p className="font-extrabold text-blue-600 mt-1">
                    {mistake.ebbinghausStage === 0
                      ? "今晚之前"
                      : mistake.ebbinghausStage === 1
                      ? "明天"
                      : mistake.ebbinghausStage === 2
                      ? "第3天"
                      : "第5天"}
                  </p>
                </div>
              </div>

              {/* Actions panel */}
              <div className="flex gap-2 border-t border-gray-100 pt-3 mt-1 justify-between items-center bg-gray-50/40 p-2 rounded-xl">
                <button
                  onClick={() => onShowExplain(mistake.item)}
                  className="flex-1 bg-violet-50 hover:bg-violet-100 text-violet-700 font-bold py-1.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1 border border-violet-200 shadow-sm"
                >
                  💡 智能讲解
                </button>
                <button
                  onClick={() => onRetestWord(mistake.item)}
                  className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-1.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1 active:scale-95 shadow-sm"
                >
                  ✍️ 再测一次
                </button>
                <button
                  onClick={() => onRemoveMistake(mistake.id)}
                  className="text-gray-400 hover:text-gray-600 p-2 hover:bg-gray-100 rounded-lg transition"
                  title="删除此项"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
