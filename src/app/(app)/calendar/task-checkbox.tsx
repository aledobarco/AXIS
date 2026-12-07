"use client";

import { useOptimistic, useTransition } from "react";
import { toggleTask } from "@/modules/calendar/actions";
import { formatDate } from "@/lib/format";

type Task = { id: string; title: string; due_on: string | null; status: string; priority: string; source: string };

export function TaskCheckbox({ task, today }: { task: Task; today: string }) {
  const [done, setDone] = useOptimistic(task.status === "done");
  const [, start] = useTransition();
  const overdue = !done && task.due_on && task.due_on < today;
  return (
    <label className="flex items-center gap-3 text-sm">
      <input
        type="checkbox"
        className="size-[18px] accent-[#c9b37e]"
        checked={done}
        onChange={(e) => {
          const next = e.target.checked;
          start(async () => {
            setDone(next);
            const fd = new FormData();
            fd.set("id", task.id);
            fd.set("done", String(next));
            await toggleTask(undefined, fd);
          });
        }}
      />
      <span className={`flex-1 min-w-0 truncate ${done ? "line-through text-ink-3" : ""}`}>{task.title}</span>
      {task.source === "demo" && <span className="text-[10px] text-gold">Exemplo</span>}
      <span className={`num text-xs whitespace-nowrap ${overdue ? "text-negative" : task.due_on === today ? "text-warning" : "text-ink-3"}`}>
        {task.due_on ? (overdue ? "Atrasada" : task.due_on === today ? "Hoje" : formatDate(task.due_on).replace(/ \d{4}$/, "")) : "Sem prazo"}
      </span>
    </label>
  );
}
