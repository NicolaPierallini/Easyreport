// src/app/page.tsx

export default function DashboardLandingPage() {
  const stats = [
    {
      label: "Ricavi totali",
      value: "€2,45M",
      change: "+4,8%",
      trend: "up",
    },
    {
      label: "Valore medio ordine",
      value: "€430",
      change: "-0,7%",
      trend: "down",
    },
    {
      label: "Biglietti venduti",
      value: "5.920",
      change: "+3,2%",
      trend: "up",
    },
    {
      label: "Pageviews",
      value: "812.340",
      change: "+19,4%",
      trend: "up",
    },
  ];

  const upcomingEvents = [
    {
      name: "Midnight Waves Festival",
      date: "21 Nov",
      location: "Roma · Nuvola Convention Center",
      category: "Festival",
    },
    {
      name: "Neon Nights Live",
      date: "05 Dic",
      location: "Milano · Fabrique",
      category: "Concerto",
    },
    {
      name: "Skyline Sessions",
      date: "12 Dic",
      location: "Torino · OGR",
      category: "DJ Set",
    },
    {
      name: "Echoes & Lights Tour",
      date: "22 Gen",
      location: "Bologna · Unipol Arena",
      category: "Tour",
    },
  ];

  const orders = [
    {
      id: "3101",
      date: "9 Mag 2024",
      customer: "Leslie Alexander",
      event: "Midnight Waves Festival",
      amount: "€84,00",
    },
    {
      id: "3102",
      date: "5 Mag 2024",
      customer: "Michael Foster",
      event: "Neon Nights Live",
      amount: "€259,00",
    },
    {
      id: "3103",
      date: "28 Apr 2024",
      customer: "Dries Vincent",
      event: "Skyline Sessions",
      amount: "€149,00",
    },
    {
      id: "3104",
      date: "23 Apr 2024",
      customer: "Lindsay Walton",
      event: "Echoes & Lights Tour",
      amount: "€96,00",
    },
    {
      id: "3105",
      date: "18 Apr 2024",
      customer: "Courtney Henry",
      event: "Midnight Waves Festival",
      amount: "€84,00",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 lg:px-8">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500 text-sm font-semibold">
                CA
              </div>
              <span className="text-sm font-semibold tracking-tight text-slate-50">
                Catalyst-like
              </span>
            </div>

            <nav className="hidden items-center gap-4 text-sm font-medium text-slate-400 md:flex">
              <button className="rounded-full bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-50">
                Dashboard
              </button>
              <button className="rounded-full px-3 py-1 text-xs hover:bg-slate-800 hover:text-slate-100">
                Eventi
              </button>
              <button className="rounded-full px-3 py-1 text-xs hover:bg-slate-800 hover:text-slate-100">
                Ordini
              </button>
              <button className="rounded-full px-3 py-1 text-xs hover:bg-slate-800 hover:text-slate-100">
                Impostazioni
              </button>
            </nav>
          </div>

          <div className="flex flex-1 items-center justify-end gap-3 md:gap-4">
            <div className="hidden w-full max-w-xs items-center gap-2 rounded-full border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-slate-400 shadow-sm md:flex">
              <span className="text-base leading-none">⌕</span>
              <input
                type="text"
                placeholder="Cerca eventi, ordini..."
                className="h-5 flex-1 bg-transparent text-xs text-slate-100 outline-none placeholder:text-slate-500"
              />
            </div>

            <button
              type="button"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-800 bg-slate-900 text-xs hover:bg-slate-800"
            >
              🔔
            </button>

            <button
              type="button"
              className="flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900 px-2 py-1 text-left text-xs hover:bg-slate-800"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 text-[10px] font-semibold">
                NP
              </span>
              <span className="hidden flex-col leading-tight md:flex">
                <span className="font-medium text-slate-50">
                  Nicola Pierallini
                </span>
                <span className="text-[11px] text-slate-400">
                  nicola@example.com
                </span>
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="mx-auto max-w-7xl px-4 py-6 lg:px-8 lg:py-10">
        <div className="grid gap-6 lg:grid-cols-[280px,1fr]">
          {/* Left column: upcoming events + small links */}
          <aside className="space-y-6">
            <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-50">
                    Prossimi eventi
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Gestisci la pipeline dei tuoi show.
                  </p>
                </div>
                <button className="text-[11px] font-medium text-indigo-400 hover:text-indigo-300">
                  Vedi tutti
                </button>
              </div>

              <ul className="space-y-3">
                {upcomingEvents.map((event) => (
                  <li
                    key={event.name}
                    className="group flex gap-3 rounded-xl border border-slate-800/70 bg-slate-900/60 p-3 text-xs hover:border-indigo-500/70 hover:bg-slate-900"
                  >
                    <div className="flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-indigo-500/10 text-[11px] font-semibold text-indigo-300">
                      {event.date}
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <p className="truncate text-[13px] font-medium text-slate-50">
                        {event.name}
                      </p>
                      <p className="truncate text-[11px] text-slate-400">
                        {event.location}
                      </p>
                      <span className="mt-1 inline-flex w-fit items-center rounded-full bg-slate-800/80 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                        {event.category}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-xs text-slate-300">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-50">Supporto</span>
                <button className="text-[11px] font-medium text-indigo-400 hover:text-indigo-300">
                  Apri ticket
                </button>
              </div>
              <p className="text-[11px] text-slate-400">
                Hai bisogno di aiuto con il setup o vuoi migrare da un&apos;altra
                piattaforma? Il nostro team è disponibile 7/7.
              </p>
              <div className="mt-2 flex items-center justify-between border-t border-slate-800 pt-3 text-[11px]">
                <span className="text-slate-400">Changelog</span>
                <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
                  v1.4 · Nuove API
                </span>
              </div>
            </section>
          </aside>

          {/* Right column: overview + stats + table */}
          <section className="space-y-6">
            {/* Greeting + time filters */}
            <div className="flex flex-col gap-4 border-b border-slate-800 pb-4 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-500">
                  Pannello di controllo
                </p>
                <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-50 sm:text-3xl">
                  Buon pomeriggio, Nicola
                </h1>
                <p className="mt-1 text-sm text-slate-400">
                  Riepilogo delle performance dei tuoi eventi live e delle
                  vendite ticket.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <button className="rounded-full bg-slate-800 px-3 py-1 font-medium text-slate-50">
                  Ultima settimana
                </button>
                <button className="rounded-full px-3 py-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100">
                  Ultime 2 settimane
                </button>
                <button className="rounded-full px-3 py-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100">
                  Ultimo mese
                </button>
                <button className="rounded-full px-3 py-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100">
                  Ultimo trimestre
                </button>
              </div>
            </div>

            {/* Stats cards */}
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/60 p-4 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-slate-400">
                      {stat.label}
                    </p>
                    <span className="text-[11px] text-slate-500">Live</span>
                  </div>
                  <p className="mt-2 text-xl font-semibold tracking-tight text-slate-50">
                    {stat.value}
                  </p>
                  <p
                    className={
                      "mt-1 inline-flex items-center gap-1 text-[11px] font-medium " +
                      (stat.trend === "up"
                        ? "text-emerald-400"
                        : "text-rose-400")
                    }
                  >
                    <span>
                      {stat.trend === "up" ? "▲" : "▼"} {stat.change}
                    </span>
                    <span className="text-slate-500">vs settimana scorsa</span>
                  </p>
                </div>
              ))}
            </div>

            {/* Recent orders */}
            <section className="rounded-2xl border border-slate-800 bg-slate-900/60 shadow-sm">
              <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-4 py-3">
                <div className="flex flex-col">
                  <h2 className="text-sm font-semibold text-slate-50">
                    Ordini recenti
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Gli ultimi biglietti venduti sulle tue venue.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-[11px] text-slate-200 hover:bg-slate-800">
                    Esporta
                  </button>
                  <button className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-[11px] text-slate-200 hover:bg-slate-800">
                    Nuovo ordine
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full border-separate border-spacing-0 text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-900/80 text-[11px] text-slate-400">
                      <th className="sticky left-0 z-10 bg-slate-900/80 px-4 py-2 font-medium">
                        N. ordine
                      </th>
                      <th className="px-4 py-2 font-medium">Data</th>
                      <th className="px-4 py-2 font-medium">Cliente</th>
                      <th className="px-4 py-2 font-medium">Evento</th>
                      <th className="px-4 py-2 font-medium text-right">
                        Importo
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order, idx) => (
                      <tr
                        key={order.id}
                        className={
                          "border-b border-slate-800/80 text-[11px] text-slate-200 " +
                          (idx % 2 === 0 ? "bg-slate-950" : "bg-slate-900/60")
                        }
                      >
                        <td className="sticky left-0 z-10 bg-inherit px-4 py-2 font-medium text-slate-50">
                          #{order.id}
                        </td>
                        <td className="px-4 py-2 text-slate-300">
                          {order.date}
                        </td>
                        <td className="px-4 py-2">{order.customer}</td>
                        <td className="px-4 py-2 text-slate-200">
                          {order.event}
                        </td>
                        <td className="px-4 py-2 text-right font-medium">
                          {order.amount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </section>
        </div>
      </main>
    </div>
  );
}
