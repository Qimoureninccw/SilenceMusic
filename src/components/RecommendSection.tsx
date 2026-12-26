// src/components/RecommendSection.tsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles, Music2, RefreshCw } from "lucide-react";
import {
  getRecommendSongs,
  getRecommendResource,
  type DailySong,
  type DailyPlaylist,
} from "../api/music";
import SongCard, { PlaylistCard } from "./SongCard";
import { usePlayerStore } from "../store/playerStore";

export default function RecommendSection() {
  const navigate = useNavigate();
  const playAll = usePlayerStore((s) => s.playAll);

  const [songs, setSongs] = useState<DailySong[]>([]);
  const [playlists, setPlaylists] = useState<DailyPlaylist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = async (afresh = false) => {
    setLoading(true);
    setError("");
    try {
      const [s, p] = await Promise.all([
        getRecommendSongs(afresh),
        getRecommendResource(),
      ]);
      setSongs((s ?? []).slice(0, 10));
      setPlaylists((p ?? []).slice(0, 10));
    } catch (e: any) {
      setError(e?.message || "加载失败");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const s = await getRecommendSongs(true);
      setSongs((s ?? []).slice(0, 10));
    } catch (e: any) {
      setError(e?.message || "刷新失败");
    } finally {
      setRefreshing(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-8">
        <div>
          <div className="h-5 w-28 bg-neutral-800/70 rounded mb-4 animate-pulse" />
          <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="w-[160px] shrink-0 space-y-2 animate-pulse"
              >
                <div className="aspect-square rounded-xl bg-neutral-800/70" />
                <div className="h-3 w-3/4 bg-neutral-800/70 rounded" />
                <div className="h-2.5 w-1/2 bg-neutral-800/70 rounded" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-neutral-900/60 border border-white/[0.06] rounded-2xl p-6 text-center">
        <div className="text-sm text-neutral-300 mb-1">推荐加载失败</div>
        <div className="text-xs text-neutral-500 mb-4">{error}</div>
        <button
          onClick={() => load()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.08] text-xs transition-colors"
        >
          <RefreshCw size={14} /> 重试
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* 每日推荐歌曲 */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg md:text-xl font-bold tracking-tight flex items-center gap-2">
            <Sparkles size={18} className="text-accent" />
            每日推荐歌曲
          </h2>
          <div className="flex items-center gap-3">
            <span className="text-xs text-neutral-500 hidden sm:inline">
              每天 0 点更新
            </span>
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="p-1.5 rounded-lg text-neutral-500 hover:text-white hover:bg-white/[0.06] disabled:opacity-40 transition-colors"
              title="刷新日推"
              aria-label="刷新日推"
            >
              <RefreshCw
                size={14}
                className={refreshing ? "animate-spin" : ""}
              />
            </button>
          </div>
        </div>

        {songs.length === 0 ? (
          <div className="bg-neutral-900/60 border border-white/[0.06] rounded-2xl py-12 text-center text-neutral-500 text-sm">
            暂无每日推荐歌曲
          </div>
        ) : (
          <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2 -mx-1 px-1">
            {songs.map((song, idx) => (
              <SongCard
                key={song.id}
                song={song}
                onPlay={() => playAll(songs as any, idx)}
              />
            ))}
          </div>
        )}
      </section>

      {/* 每日推荐歌单 */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg md:text-xl font-bold tracking-tight flex items-center gap-2">
            <Music2 size={18} className="text-accent" />
            每日推荐歌单
          </h2>
          <span className="text-xs text-neutral-500 hidden sm:inline">
            根据你的口味
          </span>
        </div>

        {playlists.length === 0 ? (
          <div className="bg-neutral-900/60 border border-white/[0.06] rounded-2xl py-12 text-center text-neutral-500 text-sm">
            暂无每日推荐歌单
          </div>
        ) : (
          <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2 -mx-1 px-1">
            {playlists.map((pl) => (
              <PlaylistCard
                key={pl.id}
                playlist={pl}
                onClick={() => navigate(`/playlist/${pl.id}`)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
