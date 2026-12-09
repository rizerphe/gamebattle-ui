"use client";

import { Download } from "lucide-react";
import { usePlayer } from "@/components/permissions";
import { Button } from "@/components/ui/button";
import { downloadCsv, type CsvCell } from "@/lib/csv";

export default function CsvDownload<Row>({
  filename,
  headers,
  rows,
  toRow,
  className,
  title,
}: {
  filename: string;
  headers: readonly string[];
  rows: readonly Row[];
  toRow: (row: Row, index: number) => readonly CsvCell[];
  className?: string;
  title?: string;
}) {
  const { data: player, isSuccess } = usePlayer();
  if (!isSuccess || !player.admin) return null;

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className={className}
      disabled={rows.length === 0}
      title={title}
      onClick={() => downloadCsv(filename, headers, rows.map(toRow))}
    >
      <Download aria-hidden="true" />
      Download CSV
    </Button>
  );
}
