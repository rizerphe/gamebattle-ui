"use client";
import Link from "next/link";
import { useEffect } from "react";
import { auth, login, logout } from "@/app/firebase";
import { useAuthState } from "react-firebase-hooks/auth";
import Button from "@/components/app-button";
import CodeSummary from "@/components/code-summary";
import CompetitionInfo from "@/components/home-stats";
import { canCompareAs } from "@/lib/phase";
import { Countdown, nextStart } from "@/components/countdown";
import { usePhase, usePlayer } from "@/components/permissions";

const compact = "px-5 py-4 text-lg";

function Box({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col w-full max-w-lg gap-4">
      <div className="flex flex-col p-8 bg-black shadow-md gap-8 rounded-md bg-opacity-90 shadow-black">
        {children}
      </div>
    </div>
  );
}

/** A primary action: title and an arrow. */
function Action({
  href,
  title,
  disabled,
}: {
  href: string;
  title: string;
  disabled?: boolean;
}) {
  const classes =
    "flex flex-row items-center justify-between rounded border px-6 py-5 text-3xl font-bold";
  return disabled ? (
    <div className={`${classes} border-zinc-800 bg-zinc-900 text-zinc-500`}>
      {title}
    </div>
  ) : (
    <Link
      href={href}
      className={`border-green-800 ${classes} bg-green-950/50 hover:bg-green-950`}
    >
      {title}
      <span className="text-green-400">-&gt;</span>
    </Link>
  );
}

export default function PlayWindow() {
  const [user, loading] = useAuthState(auth);
  const phase = usePhase();
  const state = phase.data;
  const refetchPhase = phase.refetch;
  const player = usePlayer().data;
  const nextAt = state ? nextStart(state)?.at : undefined;

  // Refetch the phase when the countdown ends, and keep trying every second
  // until the server reports the new phase (which re-runs this effect).
  useEffect(() => {
    if (nextAt === undefined) return;
    let interval: number | undefined;
    const timeout = window.setTimeout(
      () => {
        void refetchPhase();
        interval = window.setInterval(() => void refetchPhase(), 1000);
      },
      Math.max(0, nextAt * 1000 - Date.now()),
    );
    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(interval);
    };
  }, [nextAt, state?.phase, refetchPhase]);

  if (state?.phase === "preparation") {
    return (
      <Countdown
        at={nextStart(state)}
        login={!loading && !user ? () => void login() : null}
      />
    );
  }
  if (loading || !state) return null;

  if (!user) {
    return (
      <Box>
        <Button className={compact} onClick={() => login()}>
          Log In with Google
        </Button>
        <p className="text-base text-center text-zinc-500">
          Use your school email to log in.
        </p>
      </Box>
    );
  }

  if (player && !player.allowed) {
    return (
      <Box>
        <p role="alert" className="text-lg text-center text-red-300">
          Your account does not have access to this service. Sign in with a
          different account, or ask an admin to add you.
        </p>
        <Button className={compact} onClick={() => logout()}>
          Log Out
        </Button>
      </Box>
    );
  }

  if (state.phase === "development") {
    return (
      <Box>
        <Action href="/edit" title="Develop" />
        <CodeSummary />
        <Link
          href="/leaderboard"
          className="text-lg text-teal-400 hover:text-teal-300"
        >
          Go to leaderboard -&gt;
        </Link>
      </Box>
    );
  }

  // Playing is possible in competition, and for admins in review too.
  const playable = canCompareAs(state.phase, player?.admin ?? false);
  return (
    <Box>
      <Action href="/play" title="Play" disabled={!playable} />
      {player && !player.can_rate ? (
        <p role="alert" className="text-sm text-center text-amber-300">
          You don&apos;t own a competing game, so your ratings won&apos;t count
          towards the leaderboard.
        </p>
      ) : null}
      <CompetitionInfo />
    </Box>
  );
}
