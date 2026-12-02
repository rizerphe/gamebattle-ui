import type { LeaderboardEntry } from "@/lib/api";
import { gameTitle } from "@/lib/display-name";

const COLUMNS = "grid grid-cols-[2rem_1fr_7.5rem_4.5rem_4.5rem] items-baseline gap-4 px-4";

/** Bordered, divided table shell shared by the leaderboard page and the home preview. */
export function Table({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col divide-y divide-zinc-800 border-t border-green-900">
      {children}
    </div>
  );
}

export function HeaderRow() {
  return (
    <div className={`${COLUMNS} py-2 text-sm font-bold uppercase whitespace-nowrap text-green-400`}>
      <span className="text-right">#</span>
      <span>Game</span>
      <span className="text-right">Times played</span>
      <span className="text-right">Teacher</span>
      <span className="text-right">Student</span>
    </div>
  );
}

/** Same box as a rated `EntryRow`, with bars where the text will be. */
export function SkeletonRow() {
  const bar = "h-4 animate-pulse self-center rounded bg-zinc-800";
  return (
    // 1.5rem line (text-base) + py-3, as in a real row.
    <div className={`${COLUMNS} h-12 py-3`} aria-hidden>
      <span className={`${bar} w-4 justify-self-end`} />
      <span className={`${bar} w-2/3`} />
      <span className={`${bar} w-8 justify-self-end`} />
      <span className={`${bar} w-8 justify-self-end`} />
      <span className={`${bar} w-8 justify-self-end`} />
    </div>
  );
}

export function EntryRow({
  place,
  entry,
}: {
  place: number;
  entry: LeaderboardEntry;
}) {
  const own = entry.own;
  if (entry.score === null) {
    return (
      <div className={`${COLUMNS} cursor-pointer py-3 text-zinc-600 opacity-60`}>
        <span className="text-right">-</span>
        <span className="truncate">{gameTitle(entry.name)}</span>
        <span className="col-span-3 text-right text-sm italic">not rated yet</span>
      </div>
    );
  }
  const elo = (value: number | null) => (value === null ? "-" : value.toFixed(0));
  return (
    <div
      className={`${COLUMNS} cursor-pointer py-3 hover:bg-green-950 ${
        own ? "bg-green-950/60 font-bold text-green-100" : "text-zinc-300"
      }`}
    >
      <span className="text-right tabular-nums text-green-500">{place}</span>
      <span className="truncate">{gameTitle(entry.name)}</span>
      <span className="text-right tabular-nums text-zinc-500">{entry.times_played}</span>
      <span className="text-right tabular-nums text-green-300">{elo(entry.teacher_elo)}</span>
      <span className="text-right tabular-nums text-green-300">{elo(entry.student_elo)}</span>
    </div>
  );
}
