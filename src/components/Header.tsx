import React from "react";
import { Award, Calendar, Flame, GraduationCap, Heart, Sparkles, BookOpen } from "lucide-react";
import { Badge, UserStats } from "../types";

interface HeaderProps {
  stats: UserStats;
  badges: Badge[];
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onCheckIn: () => void;
}

export default function Header({ stats, badges, activeTab, setActiveTab, onCheckIn }: HeaderProps) {
  const unlockedCount = badges.filter((b) => b.unlockedAt).length;

  return (
    <header className="bg-white border-b-8 border-blue-500 rounded-[32px] p-6 shadow-sm mb-8">
      <div className="flex flex-col lg:flex-row justify-between items-center gap-6">
        {/* Left Side: Mascot and Identity in High Density style */}
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-yellow-400 rounded-2xl flex items-center justify-center shadow-lg shrink-0 transform hover:scale-105 transition-all">
            <span className="text-3xl">✍️</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl md:text-3xl font-black text-blue-600 tracking-tight">AI语文听写小老师</h1>
              <span className="bg-yellow-100 text-yellow-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-yellow-300">
                二年级专版
              </span>
            </div>
            <p className="text-xs font-bold text-blue-400 uppercase tracking-widest mt-0.5">
              人教版 · 小学二年级下册 · 智能学堂
            </p>
          </div>
        </div>

        {/* Right Side: Interactive Kid Stats customized beautifully */}
        <div className="flex flex-wrap justify-center gap-3.5 bg-gray-50/50 p-3 rounded-[24px] border-2 border-gray-100">
          {/* Points */}
          <div className="bg-green-100 border-2 border-green-200 px-4 py-2 rounded-2xl flex items-center gap-2 text-green-700 font-extrabold shadow-sm">
            <span className="text-lg">⭐</span>
            <div className="text-left">
              <p className="text-[10px] opacity-75 uppercase leading-none">学习积分</p>
              <p className="text-base font-mono leading-none mt-1">{stats.points}</p>
            </div>
          </div>

          {/* Continual Streak */}
          <div className="bg-blue-50 border-2 border-blue-200 px-4 py-2 rounded-2xl flex items-center gap-2 text-blue-700 font-extrabold shadow-sm">
            <Flame className="text-orange-500 animate-pulse" size={18} />
            <div className="text-left">
              <p className="text-[10px] opacity-75 uppercase leading-none">连续打卡</p>
              <p className="text-base font-mono leading-none mt-1">{stats.totalCheckInDays} 天</p>
            </div>
          </div>

          {/* Badges Unlocked */}
          <div className="bg-purple-100 border-2 border-purple-200 px-4 py-2 rounded-2xl flex items-center gap-2 text-purple-700 font-extrabold shadow-sm">
            <Award className="text-purple-600" size={18} />
            <div className="text-left">
              <p className="text-[10px] opacity-75 uppercase leading-none">解锁勋章</p>
              <p className="text-base font-mono leading-none mt-1">{unlockedCount} / {badges.length}</p>
            </div>
          </div>

          {/* Check-In Button */}
          <button
            onClick={onCheckIn}
            className="bg-blue-600 hover:bg-blue-700 text-white font-black px-5 py-2.5 rounded-full text-xs shadow-md shadow-blue-200 border-b-4 border-blue-800 transition-all hover:translate-y-[-2px] active:translate-y-[0px] cursor-pointer inline-flex items-center gap-1.5"
          >
            <Calendar size={14} />
            <span>日常打卡</span>
          </button>
        </div>
      </div>

      {/* Tabs Navigation configured with gorgeous rounded card layout style */}
      <nav className="flex flex-wrap gap-2.5 mt-6 border-t-2 border-blue-100 pt-4 overflow-x-auto select-none scrollbar-none">
        {[
          { tab: "dictation", label: "✍️ 听写闯关" },
          { tab: "ocr", label: "📸 拍照识词" },
          { tab: "correct", label: "💯 拍照批改" },
          { tab: "mistakes", label: "📓 错题本" },
          { tab: "ebbinghaus", label: "⏳ 复习计划" },
          { tab: "sentence", label: "📖 重点句练习" },
          { tab: "analytics", label: "📊 日常报告" },
        ].map(({ tab, label }) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-5 py-2.5 rounded-2xl font-black text-xs transition-all focus:outline-none flex items-center gap-1.5 cursor-pointer whitespace-nowrap border-2 ${
                isActive
                  ? "bg-blue-600 text-white border-blue-600 shadow-md border-b-4 border-b-blue-800 translate-y-[-1px]"
                  : "bg-blue-50/50 border-blue-100 text-blue-700 hover:bg-blue-100/70 hover:translate-y-[-1px]"
              }`}
            >
              {label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
