import React, { useState } from "react";
import { Upload, FileImage, Sparkles, Check, Play, Plus, BookOpen, AlertCircle } from "lucide-react";
import { Lesson } from "../types";

interface OcrExtractorProps {
  onAddCustomLesson: (lesson: Lesson) => void;
}

export default function OcrExtractor({ onAddCustomLesson }: OcrExtractorProps) {
  const [dragActive, setDragActive] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [extractedData, setExtractedData] = useState<{
    title: string;
    subTitle: string;
    characters: { char: string; pinyin: string }[];
    words: { word: string; pinyin: string }[];
    sentences: string[];
  } | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setErrorMsg("只支持上传图片格式文件哦，请重新选择。");
      return;
    }
    setErrorMsg(null);
    setSuccessMsg(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        setImagePreview(e.target.result as string);
        setExtractedData(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleOcrSubmit = async () => {
    if (!imagePreview) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const response = await fetch("/api/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: imagePreview,
          mimeType: "image/png",
        }),
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || "服务端分析失败，请检查API密钥配置。");
      }

      const data = await response.json();
      setExtractedData({
        title: data.title || "拼音生字课",
        subTitle: data.subTitle || "拍照提取内容",
        characters: data.characters || [],
        words: data.words || [],
        sentences: data.sentences || [],
      });
    } catch (err: any) {
      setErrorMsg(err.message || "智能OCR识别发生错误，请稍后重试。");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveLesson = () => {
    if (!extractedData) return;

    // Convert extracted data format into official Lesson object
    const newLesson: Lesson = {
      id: "custom_" + Date.now(),
      unit: 99, // Custom Unit
      title: extractedData.title,
      subTitle: extractedData.subTitle,
      type: "课文",
      characters: extractedData.characters.map((c) => c.char),
      words: extractedData.words.map((w) => w.word),
      sentences: extractedData.sentences,
    };

    onAddCustomLesson(newLesson);
    setSuccessMsg(`🎉 成功添加自定义课文《${extractedData.title}》！现在可以在听写闯关中开始练习了！`);
    setExtractedData(null);
    setImagePreview(null);
  };

  return (
    <div className="bg-white rounded-[32px] p-6 shadow-sm border-2 border-purple-50/100 border-b-8 border-purple-500">
      <div className="flex items-center gap-2.5 mb-4 pb-3 border-b-2 border-purple-100">
        <span className="text-3xl">📸</span>
        <div>
          <h2 className="text-2xl font-black text-purple-600 flex items-center gap-2">
            <span>教材智能识别提取</span>
            <span className="text-xs bg-purple-50 border border-purple-200 text-purple-700 px-2.5 py-1 rounded-full font-bold flex items-center gap-1">
              <Sparkles size={12} /> AI 视觉识别
            </span>
          </h2>
          <p className="text-gray-500 text-sm mt-0.5">
            长辈可以上传教材课本照片、练习册生字截图、生词表，AI将自动检测提取标准汉字和重点句，生成复习计划。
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Upload & Preview Side (5 Column) */}
        <div className="lg:col-span-12 xl:col-span-5 flex flex-col gap-4">
          <div
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            className={`border-4 border-dashed rounded-3xl p-6 flex flex-col items-center justify-center text-center transition-all cursor-pointer relative min-h-[250px] ${
              dragActive ? "border-sky-500 bg-sky-50" : "border-sky-200 hover:border-sky-400 bg-sky-50/30"
            }`}
          >
            {imagePreview ? (
              <div className="relative w-full h-full flex flex-col items-center">
                <img
                  src={imagePreview}
                  alt="Textbook Preview"
                  className="max-h-64 object-contain rounded-2xl shadow-md border-2 border-sky-100"
                />
                <button
                  onClick={() => {
                    setImagePreview(null);
                    setExtractedData(null);
                  }}
                  className="mt-3 text-red-500 font-bold text-sm bg-red-50 hover:bg-red-100 px-3 py-1 rounded-full transition"
                >
                  更换一张照片
                </button>
              </div>
            ) : (
              <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="bg-white p-4 rounded-full shadow-md text-sky-500 mb-3 border-2 border-sky-100">
                  <Upload size={32} />
                </div>
                <p className="font-bold text-lg text-gray-700">拖拽到这里，或点击上传教材照片</p>
                <p className="text-gray-400 text-xs mt-2">支持生字本、书页课文、生词表截图</p>
              </label>
            )}
          </div>

          {imagePreview && !extractedData && (
            <button
              onClick={handleOcrSubmit}
              disabled={loading}
              className={`w-full py-3.5 rounded-2xl font-bold text-white shadow-md border-b-4 flex items-center justify-center gap-2 text-base transition-all ${
                loading
                  ? "bg-gray-400 border-gray-600"
                  : "bg-sky-500 hover:bg-sky-600 border-sky-700 active:scale-95"
              }`}
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-3 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>小艾老师正在扫描书中生字...</span>
                </>
              ) : (
                <>
                  <Sparkles size={20} className="text-yellow-200" />
                  <span>立即启动 AI 智能识别</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* Results Analysis Side (7 Column) */}
        <div className="lg:col-span-12 xl:col-span-7">
          {loading && (
            <div className="bg-sky-50/50 rounded-3xl p-8 flex flex-col items-center justify-center text-center border-2 border-sky-100 h-full min-h-[300px]">
              <span className="text-5xl animate-bounce">🕵️‍♀️</span>
              <h3 className="font-bold text-lg text-sky-950 mt-4">正在进行深度 OCR 视觉扫描...</h3>
              <p className="text-gray-500 text-sm max-w-sm mt-1.5">
                AI机器人正在精确定位图片中的生字、对应的拼音表、常用拼读短句，稍等片刻哦，一节全新的拼音汉字听写课马上生成！
              </p>
            </div>
          )}

          {!loading && !extractedData && (
            <div className="border-4 border-dashed border-gray-100 rounded-3xl p-8 flex flex-col items-center justify-center text-center h-full min-h-[300px]">
              <FileImage className="text-gray-200" size={64} />
              <h4 className="font-bold text-gray-400 mt-4 text-lg">等待教材资料上传</h4>
              <p className="text-gray-400 text-xs mt-1 max-w-xs">
                当您上传课本并启动识别后，此处会展示AI自动提取生成的写字表、词语表，并能一键保存为您的个人复习资料。
              </p>
            </div>
          )}

          {!loading && extractedData && (
            <div className="bg-sky-50/40 rounded-3xl p-6 border-2 border-sky-100 flex flex-col h-full justify-between gap-5 animate-fadeIn">
              <div>
                <h3 className="text-xl font-bold text-sky-900 border-b-2 border-sky-100 pb-2 flex items-center gap-1.5">
                  <BookOpen size={20} />
                  <span>AI 课程智能构建预览</span>
                </h3>

                {/* Lesson Title input and editor */}
                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-sky-800">课程名称 (可编辑修正)</label>
                    <input
                      type="text"
                      value={extractedData.title}
                      onChange={(e) => setExtractedData({ ...extractedData, title: e.target.value })}
                      className="w-full mt-1.5 px-3 py-2 bg-white rounded-xl border border-sky-200 text-sm font-bold text-gray-700 outline-none focus:border-sky-400"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-sky-800">章节详情/小标题</label>
                    <input
                      type="text"
                      value={extractedData.subTitle}
                      onChange={(e) => setExtractedData({ ...extractedData, subTitle: e.target.value })}
                      className="w-full mt-1.5 px-3 py-2 bg-white rounded-xl border border-sky-200 text-sm font-bold text-gray-700 outline-none focus:border-sky-400"
                    />
                  </div>
                </div>

                {/* Extracted Characters */}
                {extractedData.characters.length > 0 && (
                  <div className="mt-5">
                    <p className="text-xs font-bold text-violet-800 flex items-center gap-1 mb-2">
                      <span className="w-2 h-2 rounded-full bg-violet-400"></span>
                      写字表 (生字 / {extractedData.characters.length}个):
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {extractedData.characters.map((item, idx) => (
                        <div
                          key={idx}
                          className="bg-white border-2 border-violet-100 px-3 py-1.5 rounded-xl shadow-sm text-center flex flex-col"
                        >
                          <span className="text-xs text-violet-500 font-mono font-bold">{item.pinyin}</span>
                          <span className="text-base font-bold text-violet-950 mt-0.5">{item.char}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Extracted Words */}
                {extractedData.words.length > 0 && (
                  <div className="mt-5">
                    <p className="text-xs font-bold text-emerald-800 flex items-center gap-1 mb-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                      词语表 (词汇 / {extractedData.words.length}个):
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      {extractedData.words.map((item, idx) => (
                        <div
                          key={idx}
                          className="bg-white border-2 border-emerald-100 px-3 py-1.5 rounded-xl shadow-sm text-center flex flex-col"
                        >
                          <span className="text-[10px] text-emerald-500 font-mono font-bold leading-none">{item.pinyin}</span>
                          <span className="text-sm font-bold text-emerald-950 mt-1">{item.word}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Extracted Sentences */}
                {extractedData.sentences.length > 0 && (
                  <div className="mt-5">
                    <p className="text-xs font-bold text-pink-800 flex items-center gap-1 mb-2">
                      <span className="w-2 h-2 rounded-full bg-pink-400"></span>
                      重点局朗诵 (核心句子 / {extractedData.sentences.length}个):
                    </p>
                    <div className="flex flex-col gap-2">
                      {extractedData.sentences.map((sentence, idx) => (
                        <div
                          key={idx}
                          className="bg-white border-2 border-pink-100 px-3 py-2 rounded-xl shadow-sm text-sm font-bold text-pink-950"
                        >
                          {sentence}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Confirm / Action button */}
              <button
                onClick={handleSaveLesson}
                className="w-full mt-4 bg-emerald-505 bg-emerald-400 hover:bg-emerald-500 border-emerald-600 border-b-4 text-white font-bold py-3 px-6 rounded-2xl flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all text-base"
              >
                <Plus size={20} />
                <span>一键保存至我的个人词语听写库</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
