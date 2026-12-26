// src/pages/Home.tsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Heart, History as HistoryIcon, BarChart3, Music2 } from "lucide-react";
import { useUserStore } from "../store/userStore";
import RecommendSection from "../components/RecommendSection";

/* ============ 时间文案 ============ */
type TimeSlot = "morning" | "noon" | "afternoon" | "evening" | "lateNight";

function getTimeSlot(d: Date): TimeSlot {
  const h = d.getHours();
  if (h >= 5 && h < 11) return "morning";
  if (h >= 11 && h < 14) return "noon";
  if (h >= 14 && h < 18) return "afternoon";
  if (h >= 18 && h < 23) return "evening";
  return "lateNight";
}

const GREETINGS: Record<TimeSlot, { title: string; subtitles: string[] }> = {
  morning: {
    title: "早上好",
    subtitles: [
      "新的一天开始啦，来点轻快的音乐唤醒耳朵吧 ☀️",
      "早安，今天也要元气满满哦～",
      "晨光正好，配一首歌刚刚好。",
    ],
  },
  noon: {
    title: "中午好",
    subtitles: [
      "午休时间，放首歌放松一下眼睛和耳朵吧 🍱",
      "吃饱了没？来点音乐消消食。",
      "中午好，记得休息一下再继续。",
    ],
  },
  afternoon: {
    title: "下午好",
    subtitles: [
      "下午容易犯困，来点节奏感强的提提神 ☕",
      "阳光正好，适合听点慵懒的歌。",
      "下午好，摸鱼也要有背景音乐。",
    ],
  },
  evening: {
    title: "晚上好",
    subtitles: [
      "忙完一天啦，舒舒服服听会儿歌吧 🌙",
      "晚上好，今天的歌单准备好了吗？",
      "夜幕降临，让音乐陪你收尾。",
    ],
  },
  lateNight: {
    title: "深夜好",
    subtitles: [
      "夜深了，一个人 emo 嘛 (￣y▽,￣)╭ 记得好好睡觉哦~",
      "深夜了，耳机音量调小一点，别吵到梦。",
      "还不睡吗？那就再听一首吧 🌌",
    ],
  },
};

function useGreeting() {
  const [slot, setSlot] = useState<TimeSlot>(() => getTimeSlot(new Date()));
  const [subtitle, setSubtitle] = useState("");

  useEffect(() => {
    const update = () => {
      const s = getTimeSlot(new Date());
      setSlot(s);
      const list = GREETINGS[s].subtitles;
      setSubtitle(list[Math.floor(Math.random() * list.length)]);
    };
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  return { title: GREETINGS[slot].title, subtitle };
}

/* ============ 快捷入口 ============ */
function QuickEntry({
  to,
  icon,
  label,
  desc,
  color,
}: {
  to: string;
  icon: React.ReactNode;
  label: string;
  desc?: string;
  color: string;
}) {
  return (
    <Link
      to={to}
      className="group flex items-center gap-3 p-4 bg-neutral-900/60 backdrop-blur-xl border border-white/[0.06] hover:bg-neutral-800/80 hover:border-white/[0.12] rounded-2xl transition-all duration-300 hover:-translate-y-0.5"
    >
      <div
        className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-110"
        style={{ backgroundColor: color }}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-sm font-medium text-neutral-100 group-hover:text-white transition-colors">
          {label}
        </div>
        {desc && (
          <div className="text-xs text-neutral-500 truncate mt-0.5">{desc}</div>
        )}
      </div>
    </Link>
  );
}

/* ============ 页面 ============ */
export default function Home() {
  const { title, subtitle } = useGreeting();

  const likedIds = useUserStore((s) => s.likedIds);
  const history = useUserStore((s) => s.history);
  const playlists = useUserStore((s) => s.playlists);

  return (
    <div className="p-6 space-y-10 animate-fade-up">
      {/* 品牌 + 问候语 */}
      <div className="flex flex-col items-center text-center pt-4 md:pt-8">
        <div className="text-xs font-medium uppercase tracking-[0.3em] text-neutral-500 mb-6">
          Silence Music
        </div>
        <h1 className="text-3xl md:text-5xl font-bold tracking-tight mb-2">
          {title}
        </h1>
        <p className="text-sm md:text-base text-neutral-400 max-w-md">
          {subtitle}
        </p>
      </div>

      {/* 快捷入口 */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto w-full">
        <QuickEntry
          to="/liked"
          icon={<Heart size={20} className="text-accent" fill="currentColor" />}
          label="我喜欢的音乐"
          desc={`${likedIds.length} 首`}
          color="rgba(236,72,153,0.12)"
        />
        <QuickEntry
          to="/history"
          icon={<HistoryIcon size={20} className="text-blue-400" />}
          label="最近播放"
          desc={`${history.length} 条记录`}
          color="rgba(59,130,246,0.12)"
        />
        <QuickEntry
          to="/toplist"
          icon={<BarChart3 size={20} className="text-emerald-400" />}
          label="排行榜"
          desc="官方榜与更多榜单"
          color="rgba(16,185,129,0.12)"
        />
        <QuickEntry
          to="/my"
          icon={<Music2 size={20} className="text-purple-400" />}
          label="我的歌单"
          desc={`${playlists.length} 个自建歌单`}
          color="rgba(139,92,246,0.12)"
        />
      </section>

      {/* 每日推荐 */}
      <RecommendSection />
    </div>
  );
}
