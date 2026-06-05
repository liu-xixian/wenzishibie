import React, { useState, useEffect, useRef } from "react";
import { Volume2, RotateCcw, AlertTriangle, CheckCircle2, ChevronRight, HelpCircle, FastForward, Play, Pause, Sparkles, BookOpen } from "lucide-react";
import { Lesson, AttemptLog } from "../types";

interface DictationBoardProps {
  lessons: Lesson[];
  onAddAttempts: (logs: AttemptLog[]) => void;
  onRecordMistakes: (wrongs: { item: string; pinyin: string; type: "character" | "word" | "sentence"; lessonId: string; lessonTitle: string; unit: number }[]) => void;
  onShowExplain: (word: string) => void;
}

export default function DictationBoard({ lessons, onAddAttempts, onRecordMistakes, onShowExplain }: DictationBoardProps) {
  const [selectedLessonId, setSelectedLessonId] = useState<string>(lessons[0]?.id || "");
  const [dictationMode, setDictationMode] = useState<"pinyin_to_word" | "word_to_pinyin" | "mixed">("pinyin_to_word");
  const [voiceRate, setVoiceRate] = useState<number>(0.85); // 0.85 rate is standard slower primary level speed
  const [isPlaying, setIsPlaying] = useState(false);

  // Active testing sequence state
  const [activeList, setActiveList] = useState<{ item: string; pinyin: string; type: "character" | "word" | "sentence" }[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(-1);
  const [studentInput, setStudentInput] = useState<string>("");
  const [showAnswer, setShowAnswer] = useState<boolean>(false);
  const [submittedAttempts, setSubmittedAttempts] = useState<AttemptLog[]>([]);

  // Active lesson helper
  const activeLesson = lessons.find((l) => l.id === selectedLessonId);

  // Pre-generate items when lesson or type changes
  useEffect(() => {
    if (!activeLesson) return;

    let list: { item: string; pinyin: string; type: "character" | "word" | "sentence" }[] = [];

    // Extract characters pinyins (using best estimate)
    activeLesson.characters.forEach((char) => {
      // Find standard estimate mapping (rough pinyin maps on some letters)
      list.push({ item: char, pinyin: getRoughPinyin(char), type: "character" });
    });

    // Extract words
    activeLesson.words.forEach((word) => {
      list.push({ item: word, pinyin: getRoughPinyin(word), type: "word" });
    });

    if (dictationMode === "mixed") {
      activeLesson.sentences.forEach((sentence) => {
        list.push({ item: sentence, pinyin: "重点句默写", type: "sentence" });
      });
      // Shuffle list
      list = [...list].sort(() => Math.random() - 0.5);
    } else {
      // Sort standard
      list = [...list];
    }

    setActiveList(list);
    setCurrentIndex(-1);
    setStudentInput("");
    setShowAnswer(false);
    setSubmittedAttempts([]);
  }, [selectedLessonId, dictationMode]);

  // Voice synthesis logic using Web Speech API
  const speakText = (text: string, rate: number = 0.85) => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel(); // Stop playing ongoing speech
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "zh-CN";
      utterance.rate = rate; // Speed control
      utterance.pitch = 1.05; // Marginally child-friendly pitch

      // Attempt to set a standard Chinese female voice if available
      const voices = window.speechSynthesis.getVoices();
      const cnVoice = voices.find(
        (v) =>
          v.lang.includes("ZH") ||
          v.lang.includes("zh") ||
          v.name.includes("Mandarin") ||
          v.name.toLowerCase().includes("xiaoxiao")
      );
      if (cnVoice) {
        utterance.voice = cnVoice;
      }

      utterance.onstart = () => setIsPlaying(true);
      utterance.onend = () => setIsPlaying(false);
      utterance.onerror = () => setIsPlaying(false);

      window.speechSynthesis.speak(utterance);
    } else {
      alert("您的浏览器不支持TTS语音合成，建议换用Chrome或Safari浏览器。");
    }
  };

  // Helper mapping rough standard pinyin definitions
  const getRoughPinyin = (item: string): string => {
    // Standard basic mappings extracted for Grade 2 Volume 2 Chinese
    const database: { [key: string]: string } = {
      // Characters
      诗: "shī", 村: "cūn", 童: "tóng", 趁: "chèn", 碧: "bì", 妆: "zhuāng", 绿: "lǜ", 丝: "sī", 剪: "jiǎn",
      脱: "tuō", 袄: "ǎo", 寻: "xún", 羞: "xiū", 姑: "gū", 遮: "zhē", 掩: "yǎn", 探: "tàn", 嫩: "nèn",
      符: "fú", 解: "jiě", 触: "chù", 杜: "dù", 鹃: "juān", 冲: "chōng", 荡: "dàng", 桃: "táo", 杏: "xìng",
      鲜: "xiān", 邮: "yóu", 递: "dì", 员: "yuán", 原: "yuán", 叔: "shū", 局: "jú", 堆: "duī", 礼: "lǐ",
      寄: "jì", 漏: "lòu", 懊: "ào", 丧: "sàng", 邓: "dèng", 植: "zhí", 格: "gé", 引: "yǐn", 注: "zhù",
      满: "mǎn", 休: "xiū", 息: "xī", 坛: "tán", 龄: "líng", 挖: "wā", 茁: "zhuó", 移: "yí", 扶: "fú",
      锋: "fēng", 昨: "zuó", 冒: "mào", 留: "liú", 弯: "wān", 背: "bèi", 洒: "sǎ", 温: "wēn", 暖: "nuǎn",
      曾: "céng", 蒙: "méng", 泞: "nìng", 顺: "shùn", 迈: "mài", 能: "néng", 桌: "zhuō", 味: "wèi", 买: "mǎi",
      具: "jù", 甘: "gān",甜: "tián", 菜: "cài", 劳: "láo", 糕: "gāo", 特: "tè", 粉: "fěn", 糖: "táng",
      蔗: "zhè", 汁: "zhī", 匹: "pǐ", 妹: "mèi", 波: "bō", 纹: "wén", 像: "xiàng", 景: "jǐng", 恋: "liàn",
      舍: "shě", 求: "qiú", 郊: "jiāo", 泛: "fàn", 软: "ruǎn", 毯: "tǎn", 骑: "qí", 跨: "kuà",
      州: "zhōu", 华: "huá", 岛: "dǎo", 峡: "xiá", 族: "zú", 谊: "yì", 齐: "qí", 奋: "fèn", 涌: "yǒng",
      峰: "fēng", 耸: "sǒng", 繁: "fán", 荣: "róng", 贴: "tiē", 街: "jiē", 舟: "zhōu", 艾: "ài", 敬: "jìng",
      转: "zhuǎn", 团: "tuán", 热: "rè", 闹: "nào", 宵: "xiāo", 巷: "xiàng", 祭: "jì", 饼: "bǐng", 赏: "shǎng", 菊: "jú",
      贝: "bèi", 壳: "ké", 甲: "jiǎ", 骨: "gǔ", 钱: "qián", 币: "bì", 与: "yǔ", 财: "cái", 购: "gòu", 漂: "piào",
      珍: "zhēn", 饰: "shì", 品: "pǐn", 损: "sǔn", 贫: "pín", 烧: "shāo", 茄: "qié", 烤: "kǎo", 鸭: "yā",
      肉: "ròu", 鸡: "jī", 蛋: "dàn", 炒: "chǎo", 饭: "fàn", 菠: "bō", 煎: "jiān", 煮: "zhǔ",
      爆: "bào", 炖: "dùn", 蒸: "zhēng",

      // Words
      古诗: "gǔ shī", 村居: "cūn jū", 儿童: "ér tóng", 碧玉: "bì yù", 化妆: "huà zhuāng",
      绿丝: "lǜ sī", 剪刀: "jiǎn dāo", 春烟: "chūn yān", 拂堤: "fú dī",
      春天: "chūn tiān", 寻找: "xún zhǎo", 姑娘: "gū niang", 仔细: "zǐ xì", 野花: "yě huā",
      柳枝: "liǔ zhī", 秋千: "qiū qiān", 桃花: "táo huā", 杏花: "xìng huā", 脱掉: "tuō diào",
      棉袄: "mián ǎo", 探出: "tàn chū", 鲜花: "xiān huā", 邮递员: "yóu dì yuán", 先生: "xiān sheng",
      原来: "yuán lái", 大叔: "dà shū", 邮局: "yóu jú", 太太: "tài tai", 做客: "zuò kè",
      惊奇: "jīng qí", 快活: "kuài huó", 美好: "měi hǎo", 礼物: "lǐ wù", 包裹: "bāo guǒ",
      爷爷: "yé ye", 植树: "zhí shù", 碧空如洗: "bì kōng rú xǐ", 万里无云: "wàn lǐ wú yún",
      公园: "gōng yuán", 格外: "gé wài", 引人注目: "yǐn rén zhù mù", 已经: "yǐ jīng", 
      输入: "shū rù", 汗珠: "hàn zhū", 休息: "xiū xi", 树苗: "shù miáo", 扶正: "fú zhèng",
      足迹: "zú jì", 昨天: "zuó tiān", 迷路: "mí lù", 温暖: "wēn nuǎn", 春风: "chūn fēng",
      爱心: "ài xīn", 泥泞: "ní nìng", 年迈: "nián mài", 晶莹: "jīng yíng", 寻觅: "xún mì",
      也许: "yě xǔ", 桌子: "zhuō zi", 平时: "píng shí", 难道: "nán dào", 味道: "wèi dao",
      就是: "jiù shì", 农民: "nóng mín", 加工: "jiā gōng", 种子: "zhǒng zi", 农具: "nóng jù",
      甜菜: "tián cài", 工具: "gōng jù", 劳动: "láo dòng", 经过: "jīng guò",
      出色: "chū sè", 妹妹: "mèi mei", 河水: "hé shuǐ", 碧绿: "bì lǜ", 波纹: "bō wén",
      河岸: "hé àn", 柳叶: "liǔ yè", 非常: "fēi cháng", 景色: "jǐng sè", 恋恋不舍: "liàn liàn bù shě",
      柳树: "liǔ shù", 枝条: "zhī tiáo", 高兴: "gāo xìng",
      神州: "shén zhōu", 中华: "zhōng huá", 山川: "shān chuān", 黄河: "huáng hé", 长江: "cháng jiāng",
      长城: "cháng chéng", 台湾岛: "tái wān dǎo", 海峡: "hǎi xiá", 民族: "mín zú", 情谊: "qíng yì",
      奋发: "fèn fā", 繁荣: "fán róng", 节日: "jié rì", 春节: "chūn jié", 花灯: "huā dēng",
      清明节: "qīng míng jié", 先人: "xiān rén", 龙舟: "lóng zhōu", 中秋: "zhōng qiū", 转眼: "zhuǎn yǎn",
      团圆: "tuán yuán", 热闹: "rè nao", 元宵: "yuán xiāo", 敬老: "jìng lǎo", 身体: "shēn tǐ",
      贝壳: "bèi ké", 自己: "zì jǐ", 动物: "dòng wù", 甲骨文: "jiǎ gǔ wén", 样子: "yàng zi",
      可以: "kě yǐ", 钱币: "qián bì", 钱财: "qián cái", 有关: "yǒu guān", 比如: "bǐ rú",
      赔本: "péi běn", 贫穷: "pín qióng", 美食: "měi shí", 红烧: "hóng shāo", 茄子: "qié zi",
      烤鸭: "kǎo yā", 羊肉: "yáng ròu", 蛋炒饭: "dàn chǎo fàn", 豆腐: "dòu fu", 小鸡: "xiǎo jī",
      蘑菇: "mó gu", 水煮鱼: "shuǐ zhǔ yú", 小米粥: "xiǎo mǐ zhōu"
    };

    if (database[item]) return database[item];
    
    // Fallback split string character representation
    const chars = item.split("");
    const result = chars.map(c => database[c] || "?").join(" ");
    return result;
  };

  // Launching first item in list
  const handleStartDictation = () => {
    if (activeList.length === 0) return;
    setCurrentIndex(0);
    setStudentInput("");
    setSubmittedAttempts([]);
    setShowAnswer(false);
    triggerVoiceVocal(activeList[0]);
  };

  const triggerVoiceVocal = (item: { item: string; pinyin: string; type: "character" | "word" | "sentence" }) => {
    if (dictationMode === "pinyin_to_word") {
      // Play pinyin standard notation
      speakText(`${item.pinyin}。请写出拼音对应的词语`);
    } else if (dictationMode === "word_to_pinyin") {
      // Play Chinese characters
      speakText(`${item.item}。请写出拼写读音拼音`);
    } else {
      // Mixed random mode - read original item directly
      speakText(`${item.item}。听写`);
    }
  };

  const handleNextItem = () => {
    if (currentIndex + 1 < activeList.length) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      setStudentInput("");
      setShowAnswer(false);
      triggerVoiceVocal(activeList[nextIdx]);
    } else {
      // Finished all items!
      setCurrentIndex(-99); // -99 represents completion state
    }
  };

  const handleSubmitAnswer = () => {
    if (currentIndex < 0 || currentIndex >= activeList.length) return;

    const currentPair = activeList[currentIndex];
    
    // Normalization check
    const normalizedInput = studentInput.trim().replace(/\s+/g, " ");
    let isCorrect = false;

    if (dictationMode === "pinyin_to_word" || currentPair.type === "sentence") {
      // Comparing simplified characters string
      isCorrect = normalizedInput === currentPair.item;
    } else {
      // Comparing pinyin text. Remove space and check
      isCorrect = normalizedInput.replace(/\s/g, "") === currentPair.pinyin.replace(/\s/g, "");
    }

    const log: AttemptLog = {
      id: "att_" + Date.now() + "_" + currentIndex,
      item: currentPair.item,
      type: dictationMode === "pinyin_to_word" ? "pinyin_to_word" : "word_to_pinyin",
      studentAnswer: studentInput,
      correctAnswer: dictationMode === "pinyin_to_word" ? currentPair.item : currentPair.pinyin,
      isCorrect,
      score: isCorrect ? 100 : 0,
      time: new Date().toISOString(),
    };

    setSubmittedAttempts([...submittedAttempts, log]);
    onAddAttempts([log]);

    if (!isCorrect) {
      // Send failed answer to the parent mistakes record engine
      onRecordMistakes([
        {
          item: currentPair.item,
          pinyin: currentPair.pinyin,
          type: currentPair.type,
          lessonId: activeLesson?.id || "custom",
          lessonTitle: activeLesson?.title || "自定义听写",
          unit: activeLesson?.unit || 99,
        },
      ]);
    }

    setShowAnswer(true);

    // Play ding / wrong sound effect for active kid responses
    if (isCorrect) {
      speakText("答对啦，真棒！", 1);
    } else {
      speakText("写错了哦，没关系，看看正确示范吧！", 0.95);
    }
  };

  // Keyboard shortcut to inject accents into inputs directly
  const injectAccent = (vowel: string) => {
    setStudentInput(studentInput + vowel);
  };

  return (
    <div className="bg-white rounded-[32px] p-6 shadow-sm border-2 border-blue-50/100 border-b-8 border-blue-500">
      <div className="flex items-center gap-2.5 mb-4 border-b-2 border-blue-100 pb-3">
        <span className="text-3xl">✍️</span>
        <div>
          <h2 className="text-2xl font-black text-blue-600 flex items-center gap-2">
            <span>AI智能听写闯关赛</span>
            <span className="text-xs bg-blue-50 border border-blue-200 text-blue-700 px-2.5 py-1 rounded-full font-bold flex items-center gap-1">
              <Sparkles size={12} /> 标准普通话一级乙等教师原声
            </span>
          </h2>
          <p className="text-gray-500 text-sm mt-0.5">
            跟随专业小学语文老师的原声发音开始拼音字词闯关吧！写错的汉字会自动进入艾宾浩斯复习计划，获得智能讲解哦。
          </p>
        </div>
      </div>

      {/* Dictation options control */}
      {currentIndex === -1 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 my-6">
          <div className="bg-orange-50/50 p-5 rounded-2xl border border-orange-100 flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-orange-950 flex items-center gap-1.5 text-base">
                <BookOpen size={18} />
                <span>1. 选择学习内容章节</span>
              </h3>
              <select
                value={selectedLessonId}
                onChange={(e) => setSelectedLessonId(e.target.value)}
                className="w-full mt-3 px-4 py-2.5 bg-white rounded-xl border-2 border-orange-200 text-sm font-bold text-gray-700 outline-none focus:border-orange-400"
              >
                {lessons.map((lesson) => (
                  <option key={lesson.id} value={lesson.id}>
                    第{lesson.unit}单元 - {lesson.title} {lesson.subTitle ? `(${lesson.subTitle})` : ""}
                  </option>
                ))}
              </select>

              <div className="mt-4 bg-white/70 p-3 rounded-xl text-xs font-semibold text-gray-500">
                <p className="font-bold text-orange-900 mb-1">写字表生字预览 ({activeLesson?.characters.length}个):</p>
                <p className="tracking-wider">{activeLesson?.characters.join("、")}</p>
                <p className="font-bold text-orange-900 mt-2 mb-1">词语表生词预览 ({activeLesson?.words.length}个):</p>
                <p className="tracking-wider text-gray-400">{activeLesson?.words.join("  |  ")}</p>
              </div>
            </div>
          </div>

          <div className="bg-pink-50/50 p-5 rounded-2xl border border-pink-100 flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-pink-950 flex items-center gap-1.5 text-base">
                <span>⚙️</span>
                <span>2. 选择测试听写模式</span>
              </h3>

              <div className="grid grid-cols-3 gap-2.5 mt-3">
                {[
                  { mode: "pinyin_to_word", label: "读拼音写汉字" },
                  { mode: "word_to_pinyin", label: "读汉字写拼音" },
                  { mode: "mixed", label: "混合挑战赛" },
                ].map(({ mode, label }) => (
                  <button
                    key={mode}
                    onClick={() => setDictationMode(mode as any)}
                    className={`p-3 rounded-xl border-2 text-xs font-bold transition flex flex-col items-center gap-1.5 justify-center text-center ${
                      dictationMode === mode
                        ? "bg-pink-500 border-pink-600 text-white shadow-md active:scale-95"
                        : "bg-white border-pink-200 text-pink-700 hover:bg-pink-50"
                    }`}
                  >
                    <span className="text-xl">
                      {mode === "pinyin_to_word" ? "拼" : mode === "word_to_pinyin" ? "汉" : "🎲"}
                    </span>
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              {/* Speech rate slider */}
              <div className="mt-4">
                <label className="text-xs font-bold text-pink-900 flex justify-between">
                  <span>老师朗读语速控制:</span>
                  <span className="font-mono text-pink-600">{voiceRate === 0.6 ? "极慢 (适应初学)" : voiceRate === 0.85 ? "慢速 (标准复习)" : "较快 (高级挑战)"}</span>
                </label>
                <input
                  type="range"
                  min="0.5"
                  max="1.2"
                  step="0.15"
                  value={voiceRate}
                  onChange={(e) => setVoiceRate(parseFloat(e.target.value))}
                  className="w-full mt-2"
                />
              </div>
            </div>

            <button
              onClick={handleStartDictation}
              className="w-full mt-5 bg-orange-400 hover:bg-orange-500 border-orange-600 border-b-4 text-white font-bold py-3 px-4 rounded-xl text-base shadow active:scale-95 transition"
            >
              🚀 开启听写闯关之门
            </button>
          </div>
        </div>
      )}

      {/* Dictation game actively writing */}
      {currentIndex >= 0 && currentIndex < activeList.length && (
        <div className="py-2 animate-fadeIn flex flex-col md:flex-row gap-6">
          {/* Active Workboard Area (7 Column) */}
          <div className="flex-1 flex flex-col gap-4">
            <div className="bg-orange-50/20 rounded-3xl p-6 border-2 border-orange-100 flex flex-col items-center">
              {/* Question overview */}
              <div className="flex items-center gap-8 mb-5">
                <button
                  onClick={() => triggerVoiceVocal(activeList[currentIndex])}
                  className="bg-orange-500 hover:bg-orange-600 border-orange-700 border-b-4 active:scale-95 transition text-white px-5 py-3 rounded-full flex items-center gap-2 font-bold shadow-md animate-pulse animate-duration-1000 cursor-pointer"
                >
                  <Volume2 size={24} />
                  <span>老师朗读单词</span>
                </button>
                
                <span className="text-sm font-semibold text-gray-500">
                  进度: <strong className="text-orange-600 font-mono">{currentIndex + 1}</strong> / {activeList.length}
                </span>
              </div>

              {/* Big central visual grid depending on the mode */}
              {dictationMode === "pinyin_to_word" ? (
                // Pinyin to Word: Give pinyin, user writes character
                <div className="flex flex-col items-center my-4">
                  <div className="text-3xl font-mono font-bold text-gray-500 tracking-wider bg-orange-100/50 px-6 py-2 rounded-full border border-orange-200">
                    {activeList[currentIndex].pinyin}
                  </div>
                  <div className="text-gray-400 text-xs mt-2">请在下方输入框中写出正确的汉字</div>
                </div>
              ) : (
                // Word to Pinyin: Give character, user writes pinyin
                <div className="flex flex-col items-center my-4 gap-2">
                  <div className="flex gap-2">
                    {activeList[currentIndex].item.split("").map((c, i) => (
                      <div
                        key={i}
                        className="relative w-20 h-20 bg-[#fffcee] border-2 border-red-500 flex items-center justify-center text-4xl font-extrabold text-red-950 font-sans shadow-inner rounded-xl"
                        style={{
                          backgroundImage: `
                            linear-gradient(to right, rgba(239, 68, 68, 0.15) 1px, transparent 1px),
                            linear-gradient(to bottom, rgba(239, 68, 68, 0.15) 1px, transparent 1px)
                          `,
                          backgroundSize: "20px 20px",
                          backgroundPosition: "center",
                        }}
                      >
                        {c}
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-2">请在下方输入框中输入这字的正确拼音，并标好声调</p>
                </div>
              )}

              {/* Submitting text entry */}
              <div className="w-full max-w-md mt-4">
                <input
                  type="text"
                  value={studentInput}
                  disabled={showAnswer}
                  onChange={(e) => setStudentInput(e.target.value)}
                  placeholder={
                    dictationMode === "pinyin_to_word"
                      ? "在这里输入汉字，例如：家园"
                      : "在这里输入拼音，字母之间留一空格，例如：jiā yuán"
                  }
                  className="w-full px-5 py-4 text-center rounded-2xl border-2 border-orange-300 font-bold text-xl outline-none focus:border-orange-500 bg-white shadow-inner transition"
                />

                {/* Accents tools panel for Pinyin entry helpfulness */}
                {dictationMode === "word_to_pinyin" && !showAnswer && (
                  <div className="mt-3 p-3 bg-cyan-50/50 rounded-2xl border border-cyan-100">
                    <p className="text-[11px] font-bold text-cyan-800 text-center mb-1.5 flex items-center justify-center gap-1">
                      <span>💡</span> 声调快捷输入面板 (点击拼音字母可直接输入):
                    </p>
                    <div className="flex flex-wrap justify-center gap-1">
                      {[
                        "ā", "á", "ǎ", "à", "ō", "ó", "ǒ", "ò", "ē", "é", "ě", "è",
                        "ī", "í", "ǐ", "ì", "ū", "ú", "ǔ", "ù", "ǖ", "ǘ", "ǚ", "ǜ"
                      ].map((v) => (
                        <button
                          key={v}
                          onClick={() => injectAccent(v)}
                          className="bg-white hover:bg-cyan-100 text-cyan-900 border border-cyan-200 font-mono font-bold w-7 h-7 rounded flex items-center justify-center cursor-pointer text-xs"
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Actions buttons */}
                {!showAnswer ? (
                  <button
                    onClick={handleSubmitAnswer}
                    disabled={!studentInput.trim()}
                    className={`w-full mt-4 py-3 rounded-xl text-base font-bold text-white shadow-md border-b-4 flex items-center justify-center gap-1.5 transition-all ${
                      studentInput.trim()
                        ? "bg-emerald-500 hover:bg-emerald-600 border-emerald-700 active:scale-95"
                        : "bg-gray-300 border-gray-400 cursor-not-allowed"
                    }`}
                  >
                    <span>提交听写答案</span>
                  </button>
                ) : (
                  <div className="mt-4 flex gap-3">
                    {/* Explain button if student got it wrong */}
                    {submittedAttempts[submittedAttempts.length - 1]?.isCorrect === false && (
                      <button
                        onClick={() => onShowExplain(activeList[currentIndex].item)}
                        className="flex-1 bg-pink-100 hover:bg-pink-200 text-pink-700 font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-1 transition"
                      >
                        💡 智能原理解析
                      </button>
                    )}
                    <button
                      onClick={handleNextItem}
                      className="flex-1 bg-orange-400 hover:bg-orange-500 border-orange-600 border-b-4 text-white font-bold py-2.5 px-4 rounded-xl text-sm flex items-center justify-center gap-1 active:scale-95 transition"
                    >
                      <span>继续下一关</span>
                      <ChevronRight size={16} />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Answer check highlight */}
            {showAnswer && (
              <div
                className={`p-4 rounded-2xl border-2 flex items-center gap-3 animate-fadeIn ${
                  submittedAttempts[submittedAttempts.length - 1]?.isCorrect
                    ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                    : "bg-rose-50 border-rose-300 text-rose-800"
                }`}
              >
                {submittedAttempts[submittedAttempts.length - 1]?.isCorrect ? (
                  <>
                    <CheckCircle2 size={32} className="text-emerald-500" />
                    <div>
                      <h4 className="font-bold text-base leading-none">太棒啦，回答正确！</h4>
                      <p className="text-xs opacity-75 mt-1">恭喜你闯过此关！学习积分增加啦！</p>
                    </div>
                  </>
                ) : (
                  <>
                    <AlertTriangle size={32} className="text-rose-500" />
                    <div>
                      <h4 className="font-bold text-base leading-none">写错了哦，不要气馁！</h4>
                      <p className="text-xs opacity-90 mt-1 leading-relaxed">
                        标准答案：
                        <strong className="underline text-sm font-mono text-rose-950 font-extrabold mx-1.5 bg-white px-2 py-0.5 rounded-lg border border-rose-200">
                          {dictationMode === "pinyin_to_word"
                            ? activeList[currentIndex].item
                            : activeList[currentIndex].pinyin}
                        </strong>
                      </p>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Right logs list (4 Column) */}
          <div className="w-full md:w-64 bg-orange-50/20 border-2 border-orange-100 rounded-3xl p-4 flex flex-col justify-between">
            <div>
              <h4 className="font-bold text-xs text-orange-950 mb-3 border-b border-orange-100 pb-1 flex items-center gap-1">
                <span>🎒</span> 闯关成绩单 ({submittedAttempts.length} / {activeList.length})
              </h4>

              <div className="flex flex-col gap-2 max-h-60 overflow-y-auto pr-1">
                {submittedAttempts.map((log, idx) => (
                  <div
                    key={idx}
                    className={`p-2 rounded-xl border text-xs flex justify-between items-center ${
                      log.isCorrect
                        ? "bg-emerald-50/55 border-emerald-100 text-emerald-800"
                        : "bg-rose-50/55 border-rose-100 text-rose-800"
                    }`}
                  >
                    <span className="font-bold">{log.item}</span>
                    <span className="font-mono text-[10px]">
                      {log.isCorrect ? "✅ 答对" : "❌ 错题"}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={() => {
                setCurrentIndex(-1);
                window.speechSynthesis.cancel();
              }}
              className="mt-4 bg-gray-50 border border-orange-100 hover:bg-orange-50 text-gray-500 text-xs font-bold py-2 rounded-xl"
            >
              ↩️ 退出听写，返回主菜单
            </button>
          </div>
        </div>
      )}

      {/* Finished Summary Results Screen */}
      {currentIndex === -99 && (
        <div className="bg-yellow-50/50 p-6 rounded-3xl border-2 border-yellow-200 text-center flex flex-col items-center gap-4 animate-bounceReady">
          <span className="text-6xl animate-bounce">🏆</span>
          <h3 className="text-2xl font-bold text-yellow-950">恭喜你！顺利通关！</h3>
          <p className="text-gray-600 font-medium text-sm max-w-sm">
            你已经完成了本课《{activeLesson?.title}》的听写挑战！
            今天总听写：<strong className="text-orange-600">{activeList.length}</strong> 字，
            正确率达到：
            <strong className="text-emerald-600 font-mono text-lg">
              {Math.round(
                (submittedAttempts.filter((a) => a.isCorrect).length / activeList.length) * 100
              )}
              %
            </strong>
            。
          </p>

          <div className="flex gap-3">
            <button
              onClick={() => setCurrentIndex(-1)}
              className="bg-orange-400 hover:bg-orange-500 border-orange-600 border-b-4 text-white font-bold px-6 py-2.5 rounded-xl shadow active:scale-95 transition"
            >
              继续挑战其他课文
            </button>
            <button
              onClick={handleStartDictation}
              className="bg-white border border-orange-200 px-6 py-2.5 rounded-xl text-gray-700 font-bold"
            >
              重新听写本课
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
