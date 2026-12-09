"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuthState } from "react-firebase-hooks/auth";
import CsvDownload from "@/components/csv-download";
import { Input } from "@/components/ui/input";
import { auth } from "@/app/firebase";
import { searchHitsSchema } from "@/lib/api";
import { gameTitle, studentLabels } from "@/lib/display-name";
import { apiGet } from "@/lib/fetch";
import { AdminGate } from "@/components/auth-gate";
import { useAuthorProfiles } from "@/lib/use-author-profiles";

function Highlighted({ text, needle }: { text: string; needle: string }) {
  const index = text.toLowerCase().indexOf(needle.toLowerCase());
  if (index < 0 || !needle) return <>{text}</>;
  return (
    <>
      {text.slice(0, index)}
      <mark className="bg-green-900 text-green-200">
        {text.slice(index, index + needle.length)}
      </mark>
      {text.slice(index + needle.length)}
    </>
  );
}

export default function SearchPage() {
  const [user, loadingAuth] = useAuthState(auth);
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setQuery(input.trim()), 300);
    return () => clearTimeout(timer);
  }, [input]);

  const enabled = !loadingAuth && !!user && query.length >= 2;
  const search = useQuery({
    queryKey: ["admin-search", query, user?.uid ?? "signed-out"],
    enabled,
    staleTime: 30 * 1000,
    queryFn: async () => {
      if (!user) throw new Error("Sign in to search");
      const data = await apiGet(
        user,
        `/admin/search?q=${encodeURIComponent(query)}`,
        searchHitsSchema,
        "Could not search games",
      );
      if (data === null) throw new Error("Could not search games");
      return data;
    },
  });

  const hits = enabled ? search.data : undefined;
  const profiles = useAuthorProfiles(
    (hits ?? []).map((hit) => hit.game).sort(),
  );
  const participant = (hit: { game: string; game_name: string | null }) =>
    studentLabels(profiles.data?.get(hit.game), hit.game_name, hit.game).primary;

  const error =
    search.error instanceof Error ? search.error.message : null;

  return (
    <AdminGate loading={false} loadingMessage="Loading…" error={null}>
      <div className="px-8 pt-10 pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Search the code of every game"
            className="max-w-md bg-background shadow-none"
            autoFocus
          />
          <CsvDownload
            filename="search-results.csv"
            headers={["Game ID", "Participant", "Game", "Path", "Line", "Match"]}
            rows={input.trim() === query
              ? (hits ?? []).flatMap((hit) => hit.matches.map((match) => ({ hit, match })))
              : []}
            toRow={({ hit, match }) => [
              hit.game, participant(hit), gameTitle(hit.game_name), match.path, match.line, match.text,
            ]}
          />
        </div>
        <p className="mt-2 text-xs text-zinc-500">
          Case-insensitive, over each game&apos;s latest saved files. At least
          two characters.
        </p>
      </div>
      {error ? <p className="px-8 text-sm text-red-300">{error}</p> : null}
      {enabled && search.isFetching && !hits ? (
        <p className="px-8 text-sm text-zinc-500">Searching…</p>
      ) : null}
      {hits && hits.length === 0 ? (
        <p className="px-8 text-sm text-zinc-500">No games match.</p>
      ) : null}
      <ol className="w-full">
        {(hits ?? []).map((hit, index) => {
          return (
            <li
              key={hit.game}
              className={`border-b border-zinc-900 px-8 py-5 ${
                index % 2 === 0 ? "bg-black" : "bg-zinc-950"
              }`}
            >
              <Link
                href={`/admin/students/${hit.game}`}
                className="font-medium text-zinc-200 hover:text-green-300"
              >
                {participant(hit)}
              </Link>
              <span className="ml-2 text-sm text-zinc-500">
                {gameTitle(hit.game_name)}
              </span>
              <ul className="mt-2 flex flex-col gap-1 font-mono text-xs">
                {hit.matches.map((match) => (
                  <li
                    key={`${match.path}:${match.line}`}
                    className="flex gap-3 text-zinc-400"
                  >
                    <span className="shrink-0 text-zinc-500">
                      {match.path}:{match.line}
                    </span>
                    <span className="min-w-0 truncate whitespace-pre">
                      <Highlighted text={match.text} needle={query} />
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>
    </AdminGate>
  );
}
