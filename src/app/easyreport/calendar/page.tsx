import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Calendario attività | EasyReport",
};

export default function CalendarPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-8">
      <h1 className="text-xl font-semibold mb-2">
        Calendario attività di closing
      </h1>
      <p className="text-sm text-slate-300">
        Qui andrà la vista calendario / Gantt del processo di closing 
        (task, dipendenze, SLA, ecc.).
      </p>
    </div>
  );
}
