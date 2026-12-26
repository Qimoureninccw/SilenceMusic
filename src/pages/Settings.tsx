// src/pages/Settings.tsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Trash2,
  HardDrive,
  Database,
  AlertTriangle,
  Check,
  Palette,
  Pipette,
  Activity,
  Image as ImageIcon,
  RefreshCw,
} from "lucide-react";
import { usePlayerStore } from "../store/playerStore";
import type { Quality } from "../api/types";
import { clearAllCache } from "../utils/cache";
import type { PlayMode } from "../store/playerStore";
import { useThemeStore, THEMES, isValidHex } from "../store/themeStore";
import { useBgStore } from "../store/bgStore";
import { useBgImageStore } from "../store/bgImageStore";
import { useCustomBgStore } from "../store/customBgStore";
import { Image as Upload, X } from "lucide-react";

const QUALITY_OPTIONS: { value: Quality; label: string; desc: string }[] = [
  { value: "standard", label: "标准", desc: "128 kbps" },
  { value: "higher", label: "较高", desc: "192 kbps" },
  { value: "exhigh", label: "极高", desc: "320 kbps（推荐）" },
  { value: "lossless", label: "无损", desc: "FLAC 约 30MB" },
  { value: "hires", label: "Hi-Res", desc: "更高采样率" },
  { value: "jymaster", label: "超清母带", desc: "最高音质" },
];

const MODE_OPTIONS: { value: PlayMode; label: string }[] = [
  { value: "order", label: "顺序播放" },
  { value: "repeat", label: "列表循环" },
  { value: "repeatOne", label: "单曲循环" },
  { value: "shuffle", label: "随机播放" },
];

function SectionTitle({
  icon,
  children,
  danger,
}: {
  icon?: React.ReactNode;
  children: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <h2
      className={`text-xs font-medium uppercase tracking-wider mb-3 flex items-center gap-2 ${
        danger ? "text-red-400" : "text-neutral-500"
      }`}
    >
      {icon}
      {children}
    </h2>
  );
}

export default function Settings() {
  const navigate = useNavigate();
  const quality = usePlayerStore((s) => s.quality);
  const setQuality = usePlayerStore((s) => s.setQuality);
  const mode = usePlayerStore((s) => s.mode);
  const setMode = usePlayerStore((s) => s.setMode);
  const clear = usePlayerStore((s) => s.clear);

  const themeId = useThemeStore((s) => s.themeId);
  const setTheme = useThemeStore((s) => s.setTheme);
  const customAccent = useThemeStore((s) => s.customAccent);
  const setCustomTheme = useThemeStore((s) => s.setCustomTheme);

  const { speed, blur, opacity, scale, setBgOption, resetBg } = useBgStore();

  const [hexInput, setHexInput] = useState(customAccent ?? "#ec4899");

  useEffect(() => {
    if (customAccent) setHexInput(customAccent);
  }, [customAccent]);

  const normalizedHex = hexInput.startsWith("#") ? hexInput : "#" + hexInput;
  const hexValid = isValidHex(normalizedHex);

  const handleHexChange = (value: string) => {
    setHexInput(value);
    const normalized = value.startsWith("#") ? value : "#" + value;
    if (isValidHex(normalized)) setCustomTheme(normalized);
  };

  const apiBase =
    import.meta.env.VITE_API_BASE ?? "https://silence-music-api.de5.net";

  const handleClearCache = () => {
    if (!confirm("清空所有接口缓存？（不影响喜欢、歌单、历史）")) return;
    clearAllCache();
    alert("缓存已清空");
  };

  const handleClearQueue = () => {
    if (!confirm("清空当前播放列表？")) return;
    clear();
  };

  const handleResetAll = () => {
    if (
      !confirm(
        "⚠️ 这将删除：我喜欢的音乐、所有自建歌单、播放历史、播放列表。确定继续？",
      )
    )
      return;
    if (!confirm("再次确认：此操作不可恢复！")) return;
    localStorage.clear();
    location.reload();
  };

  const bgUrl = useBgImageStore((s) => s.url);
  const bgBlur = useBgImageStore((s) => s.blur);
  const bgOpacity = useBgImageStore((s) => s.opacity);
  const bgSetBlur = useBgImageStore((s) => s.setBlur);
  const bgSetOpacity = useBgImageStore((s) => s.setOpacity);
  const bgRefresh = useBgImageStore((s) => s.refresh);
  const bgClear = useBgImageStore((s) => s.clear);
  const bgSource = useBgImageStore((s) => s.source);
  const bgLoading = useBgImageStore((s) => s.loading);
  const bgError = useBgImageStore((s) => s.error);
  const customUrl = useCustomBgStore((s) => s.objectUrl);
  const customLoading = useCustomBgStore((s) => s.loading);
  const setCustomFromFile = useCustomBgStore((s) => s.setFromFile);
  const clearCustom = useCustomBgStore((s) => s.clear);

  return (
    <div className="p-6 max-w-3xl animate-fade-up">
      <button
        onClick={() => navigate(-1)}
        className="p-2 rounded-full hover:bg-white/[0.08] text-neutral-400 hover:text-white transition-colors mb-4"
        title="返回"
        aria-label="返回"
      >
        <ArrowLeft size={20} />
      </button>

      <h1 className="text-2xl font-bold tracking-tight mb-8">设置</h1>

      {/* 主题色 */}
      <section className="mb-10">
        <SectionTitle icon={<Palette size={14} />}>主题色</SectionTitle>
        <div className="bg-neutral-900/60 border border-white/[0.06] rounded-2xl p-5">
          {/* 预设主题 */}
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-3">
            {THEMES.map((t) => {
              const active = themeId === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setTheme(t.id)}
                  className="flex flex-col items-center gap-2 group"
                  title={t.name}
                  aria-label={`主题：${t.name}`}
                >
                  <div
                    className={`w-10 h-10 rounded-full transition-all ${
                      active
                        ? "scale-110 ring-2 ring-offset-2 ring-offset-neutral-900"
                        : "hover:scale-105"
                    }`}
                    style={
                      {
                        backgroundColor: t.accent,
                        // @ts-ignore
                        "--tw-ring-color": t.accent,
                      } as any
                    }
                  />
                  <span
                    className={`text-xs transition-colors ${
                      active ? "text-white" : "text-neutral-500"
                    }`}
                  >
                    {t.name}
                  </span>
                </button>
              );
            })}
          </div>

          {/* 自定义颜色 */}
          <div className="mt-5 pt-5 border-t border-white/[0.06]">
            <div className="flex flex-col sm:flex-row sm:items-end gap-3">
              <label
                className="relative w-10 h-10 rounded-full cursor-pointer shrink-0 ring-1 ring-white/[0.1] mx-auto sm:mx-0"
                style={{
                  backgroundColor: hexValid ? normalizedHex : "#ec4899",
                  boxShadow:
                    themeId === "custom"
                      ? `0 0 0 2px #171717, 0 0 0 4px ${normalizedHex}`
                      : "none",
                }}
                title="点击选择颜色"
              >
                <input
                  type="color"
                  value={hexValid ? normalizedHex : "#ec4899"}
                  onChange={(e) => {
                    setHexInput(e.target.value);
                    setCustomTheme(e.target.value);
                  }}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  aria-label="选择自定义颜色"
                />
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <Pipette size={16} className="text-white/80 drop-shadow" />
                </div>
              </label>

              <div className="flex-1 w-full">
                <label className="text-xs text-neutral-500 block mb-1">
                  自定义颜色
                </label>
                <input
                  type="text"
                  value={hexInput}
                  onChange={(e) => handleHexChange(e.target.value)}
                  placeholder="#ec4899"
                  maxLength={7}
                  className={`w-full bg-neutral-800/80 rounded-lg px-3 py-2 text-sm outline-none font-mono transition-colors ${
                    hexValid
                      ? "focus:ring-1 focus:ring-accent/60"
                      : "ring-1 ring-red-500/50"
                  }`}
                  aria-label="自定义颜色 HEX"
                />
              </div>

              <button
                onClick={() => hexValid && setCustomTheme(normalizedHex)}
                disabled={!hexValid}
                className="px-4 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.08] disabled:opacity-40 text-sm transition-colors w-full sm:w-auto"
              >
                应用
              </button>
            </div>
          </div>

          {/* 跟随封面 */}
          <div className="mt-5 pt-5 border-t border-white/[0.06]">
            <button
              onClick={() => setTheme("cover")}
              className={`w-full flex items-center justify-between px-3 py-3 rounded-xl transition-colors ${
                themeId === "cover"
                  ? "bg-white/[0.06] ring-1 ring-accent/50"
                  : "hover:bg-white/[0.04]"
              }`}
              aria-label="跟随当前播放封面"
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-9 h-9 rounded-full ring-1 ring-white/[0.1]"
                  style={{
                    background:
                      "conic-gradient(from 0deg, #ec4899, #8b5cf6, #3b82f6, #06b6d4, #10b981, #f59e0b, #ec4899)",
                  }}
                />
                <div className="text-left">
                  <div className="text-sm">跟随当前播放封面</div>
                  <div className="text-xs text-neutral-500 mt-0.5">
                    从歌曲封面提取主色
                  </div>
                </div>
              </div>
              {themeId === "cover" && (
                <Check size={18} className="text-accent" />
              )}
            </button>
          </div>
        </div>
      </section>

      {/* 全屏播放光影 */}
      <section className="mb-10">
        <div className="flex items-center justify-between mb-3">
          <SectionTitle icon={<Activity size={14} />}>
            全屏播放光影
          </SectionTitle>
          <button
            onClick={resetBg}
            className="text-xs text-neutral-500 hover:text-white transition-colors -mt-3"
          >
            重置默认
          </button>
        </div>

        <div className="bg-neutral-900/60 border border-white/[0.06] rounded-2xl p-5 space-y-6">
          <RangeRow
            label="流动速度"
            valueText={`${speed} 秒/圈`}
            min={5}
            max={60}
            step={1}
            value={speed}
            onChange={(v) => setBgOption("speed", v)}
          />
          <RangeRow
            label="光球大小"
            valueText={`${scale.toFixed(1)} 倍`}
            min={0.5}
            max={2.5}
            step={0.1}
            value={scale}
            onChange={(v) => setBgOption("scale", v)}
          />
          <RangeRow
            label="光晕亮度"
            valueText={`${Math.round(opacity * 100)}%`}
            min={0.1}
            max={1.0}
            step={0.05}
            value={opacity}
            onChange={(v) => setBgOption("opacity", v)}
          />
          <RangeRow
            label="发散程度"
            valueText={`${blur} px`}
            min={0}
            max={100}
            step={5}
            value={blur}
            onChange={(v) => setBgOption("blur", v)}
          />
        </div>
        <div className="text-xs text-neutral-500 mt-2 leading-relaxed">
          适当调大「发散程度」可以让边缘更柔和；如果设备性能一般，可以调低流动速度。
        </div>
      </section>

      {/* 全局背景图 */}
      <section className="mb-10">
        <SectionTitle icon={<ImageIcon size={14} />}>全局背景图</SectionTitle>
        <div className="bg-neutral-900/60 border border-white/[0.06] rounded-2xl p-5 space-y-5">
          <div className="mt-5 pt-5 border-t border-white/[0.06] space-y-4">
            <div className="text-sm font-medium">自定义背景</div>
            {customUrl ? (
              <div className="relative h-32 rounded-xl overflow-hidden bg-neutral-800 ring-1 ring-white/[0.06]">
                <img
                  src={customUrl}
                  alt="自定义背景预览"
                  className="w-full h-full object-cover"
                />
                <button
                  onClick={() => clearCustom()}
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 hover:bg-black/80 text-white"
                  aria-label="移除自定义背景"
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <label className="flex items-center justify-center gap-2 h-24 rounded-xl border border-dashed border-white/[0.12] hover:border-accent/50 hover:bg-white/[0.03] cursor-pointer transition-colors text-sm text-neutral-400">
                <Upload size={16} />
                {customLoading ? "保存中..." : "选择本地图片作为背景"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setCustomFromFile(f);
                    e.currentTarget.value = "";
                  }}
                />
              </label>
            )}

            <div className="text-xs text-neutral-500 leading-relaxed">
              自定义图片会保存在浏览器本地（IndexedDB），优先级高于随机背景图；移除后恢复随机背景。
            </div>
          </div>
          {/* 预览 */}
          <div className="relative h-32 rounded-xl overflow-hidden bg-neutral-800 ring-1 ring-white/[0.06]">
            {bgUrl && !bgError ? (
              <img
                src={bgUrl}
                alt="背景预览"
                className="w-full h-full object-cover"
                style={{ filter: `blur(${bgBlur}px)`, opacity: bgOpacity }}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-neutral-600 text-xs">
                {bgError ? "加载失败，已使用纯色兜底" : "暂无背景图"}
              </div>
            )}
          </div>

          <RangeRow
            label="模糊程度"
            valueText={`${bgBlur} px`}
            min={0}
            max={40}
            step={1}
            value={bgBlur}
            onChange={bgSetBlur}
          />
          <RangeRow
            label="透明度"
            valueText={`${Math.round(bgOpacity * 100)}%`}
            min={0}
            max={1}
            step={0.05}
            value={bgOpacity}
            onChange={bgSetOpacity}
          />

          <div className="flex gap-3">
            <button
              onClick={() => bgRefresh()}
              disabled={bgLoading}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.08] disabled:opacity-40 text-sm transition-colors"
            >
              <RefreshCw
                size={14}
                className={bgLoading ? "animate-spin" : ""}
              />
              {bgLoading ? "加载中..." : "刷新图片"}
            </button>
            <button
              onClick={() => bgClear()}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.08] text-sm transition-colors"
            >
              <Trash2 size={14} />
              使用纯色背景
            </button>
          </div>

          <div className="text-xs text-neutral-500 leading-relaxed">
            背景图仅在工作区（播放页之外）显示；每次打开网页会重新获取一张。加载失败时自动回退为纯色背景。
          </div>
          <div className="text-xs text-neutral-500">
            当前来源：
            {bgLoading
              ? "检测中..."
              : bgError
                ? "纯色兜底"
                : bgSource === "yppp"
                  ? "yppp"
                  : bgSource === "uapis"
                    ? "uapis（备用）"
                    : "纯色兜底"}
          </div>
        </div>
      </section>

      {/* 音质 */}
      <section className="mb-10">
        <SectionTitle>播放音质</SectionTitle>
        <div className="bg-neutral-900/60 border border-white/[0.06] rounded-2xl divide-y divide-white/[0.04] overflow-hidden">
          {QUALITY_OPTIONS.map((opt) => {
            const active = quality === opt.value;
            return (
              <button
                key={opt.value}
                onClick={() => setQuality(opt.value)}
                className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-white/[0.04] transition-colors text-left"
                aria-label={`音质：${opt.label}`}
              >
                <div>
                  <div className="text-sm">{opt.label}</div>
                  <div className="text-xs text-neutral-500 mt-0.5">
                    {opt.desc}
                  </div>
                </div>
                {active && <Check size={18} className="text-accent shrink-0" />}
              </button>
            );
          })}
        </div>
        <div className="text-xs text-neutral-500 mt-2 leading-relaxed">
          无损及以上音质需要 VIP 账号才能获取，若获取失败会自动回退。
        </div>
      </section>

      {/* 默认播放模式 */}
      <section className="mb-10">
        <SectionTitle>默认播放模式</SectionTitle>
        <div className="bg-neutral-900/60 border border-white/[0.06] rounded-2xl divide-y divide-white/[0.04] overflow-hidden">
          {MODE_OPTIONS.map((opt) => {
            const active = mode === opt.value;
            return (
              <button
                key={opt.value}
                onClick={() => setMode(opt.value)}
                className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-white/[0.04] transition-colors text-left"
                aria-label={`播放模式：${opt.label}`}
              >
                <div className="text-sm">{opt.label}</div>
                {active && <Check size={18} className="text-accent shrink-0" />}
              </button>
            );
          })}
        </div>
      </section>

      {/* 数据管理 */}
      <section className="mb-10">
        <SectionTitle>数据管理</SectionTitle>
        <div className="bg-neutral-900/60 border border-white/[0.06] rounded-2xl divide-y divide-white/[0.04] overflow-hidden">
          <button
            onClick={handleClearCache}
            className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-white/[0.04] transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <Database size={18} className="text-neutral-500 shrink-0" />
              <div>
                <div className="text-sm">清空接口缓存</div>
                <div className="text-xs text-neutral-500 mt-0.5">
                  清空搜索结果、歌单、歌词等临时缓存
                </div>
              </div>
            </div>
          </button>

          <button
            onClick={handleClearQueue}
            className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-white/[0.04] transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <HardDrive size={18} className="text-neutral-500 shrink-0" />
              <div>
                <div className="text-sm">清空播放列表</div>
                <div className="text-xs text-neutral-500 mt-0.5">
                  当前队列会被清空，不影响喜欢和歌单
                </div>
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* 危险操作 */}
      <section className="mb-10">
        <SectionTitle icon={<AlertTriangle size={14} />} danger>
          危险操作
        </SectionTitle>
        <div className="bg-neutral-900/60 border border-red-900/30 rounded-2xl overflow-hidden">
          <button
            onClick={handleResetAll}
            className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-red-950/40 transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <Trash2 size={18} className="text-red-500 shrink-0" />
              <div>
                <div className="text-sm text-red-400">重置所有本地数据</div>
                <div className="text-xs text-neutral-500 mt-0.5">
                  删除喜欢、歌单、历史、播放列表，恢复出厂设置
                </div>
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* 关于 */}
      <section>
        <SectionTitle>关于</SectionTitle>
        <div className="bg-neutral-900/60 border border-white/[0.06] rounded-2xl px-4 py-4 text-sm space-y-3">
          <div className="flex justify-between">
            <span className="text-neutral-500">应用名</span>
            <span>Silence Music</span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-500">版本</span>
            <span>RC_V5.7_Weekend_Build</span>
          </div>
          <div className="flex justify-between items-center gap-4">
            <span className="text-neutral-500 shrink-0">API 地址</span>
            <span className="text-xs text-neutral-400 truncate max-w-[60%] font-mono">
              {apiBase}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ============ 内部小组件：滑块行 ============ */
function RangeRow({
  label,
  valueText,
  min,
  max,
  step,
  value,
  onChange,
}: {
  label: string;
  valueText: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="flex justify-between text-xs mb-2">
        <span className="text-neutral-300">{label}</span>
        <span className="text-neutral-500 tabular-nums">{valueText}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full player-range cursor-pointer"
        aria-label={label}
      />
    </div>
  );
}
