"use client";
import { API_ROUTE } from "@/lib/api-route";
import { auth } from "../firebase";
import { useAuthState } from "react-firebase-hooks/auth";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState, useRef } from "react";
import { toast } from "sonner";
import GameContainer from "./game-container";
import Game from "./game";
import SessionGameTooling from "./game-tooling";
import { failureDetail, playerSessionSchema } from "@/lib/api";
import { apiGet } from "@/lib/fetch";

export function useSession(session_id: string) {
  const [user] = useAuthState(auth);
  return useQuery({
    queryKey: ["session", session_id],
    enabled: !!user,
    queryFn: () =>
      apiGet(user, `/sessions/${session_id}`, playerSessionSchema, "Could not load the session."),
  });
}

function GameBox({
  name,
  session_id,
  game,
  tooling,
  isFullscreen,
  toggleFullscreen,
  restartHref,
}: {
  name: string;
  session_id: string;
  game: number;
  tooling?: React.ReactNode;
  isFullscreen: boolean;
  toggleFullscreen: () => void;
  restartHref: string;
}) {
  const [user] = useAuthState(auth);
  const router = useRouter();
  const ref = useRef<HTMLDivElement | null>(null);
  const [connected, setConnected] = useState<boolean>(false);
  const [gameRunning, setGameRunning] = useState<boolean>(true);
  const [restarting, setRestarting] = useState<boolean>(false);

  const restart = async () => {
    if (restarting) return;
    if (!user) {
      toast("Sign in to restart");
      return;
    }
    setRestarting(true);
    try {
      const response = await fetch(`${API_ROUTE}/sessions/${session_id}/restart`, {
        method: "POST",
        headers: { Authorization: `Bearer ${await user.getIdToken()}` },
      });
      if (!response.ok) {
        toast(await failureDetail(response, "Could not restart"));
        setRestarting(false);
        return;
      }
      const created = playerSessionSchema.parse(await response.json());
      router.replace(restartHref.replace("{id}", created.id));
    } catch (error) {
      console.error(error);
      toast("Could not restart");
      setRestarting(false);
    }
  };
  const onRestart = () => void restart();

  return (
    <div
      className={`flex flex-col flex-1 ${
        gameRunning ? "bg-black" : "bg-zinc-900"
      } bg-opacity-90 rounded-lg items-stretch`}
      style={{
        maxWidth: `calc(${100 / (isFullscreen ? 1 : 1)}% - ${
          ((isFullscreen ? 1 : 1) - 1) / 2
        }rem`,
      }}
      onClick={() => ref.current?.focus?.()}
    >
      <GameContainer
        name={name}
        tooling={
          <>
            <SessionGameTooling
              session_id={session_id}
              restarting={restarting}
              onRestart={onRestart}
              toggleFullscreen={toggleFullscreen}
            />
            {connected || !gameRunning ? null : (
              <span className="font-bold text-red-600">connecting...</span>
            )}
            {tooling}
          </>
        }
        key={game}
      >
        <Game
          key={session_id}
          session_id={session_id}
          setConnected={setConnected}
          inputRef={ref}
          setGameRunning={setGameRunning}
          restarting={restarting}
          onRestart={onRestart}
        />
      </GameContainer>
    </div>
  );
}

export default function Games({
  session_id,
  n_placeholder_games = 2,
  tooling,
  children,
  restartHref = "/play/{id}",
}: {
  session_id: string;
  n_placeholder_games?: number;
  tooling?: React.ReactNode;
  children?: React.ReactNode;
  restartHref?: string;
}) {
  const session = useSession(session_id).data;
  const [fullscreenGameId, setFullscreenGameId] = useState<number | null>(null);

  return (
    <>
      {session ? (
        <>
          {(fullscreenGameId == null || fullscreenGameId === 0) && (
            <GameBox
              key={session_id}
              name="Game" session_id={session_id}
              game={0}
              tooling={tooling}
              isFullscreen={fullscreenGameId === 0}
              toggleFullscreen={() =>
                setFullscreenGameId(fullscreenGameId === 0 ? null : 0)
              }
              restartHref={restartHref}
            />
          )}
        </>
      ) : (
        <>
          {Array.from(Array(n_placeholder_games).keys()).map((i) => (
            <div
              key={i}
              className="flex flex-col flex-1 bg-black bg-opacity-90 rounded-lg items-stretch"
              style={{ maxWidth: `${100 / n_placeholder_games}%` }}
            >
              <GameContainer tooling={tooling} name="Loading..." />
            </div>
          ))}
        </>
      )}
      {fullscreenGameId == null && children}
    </>
  );
}
