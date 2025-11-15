"use client";

import { useEffect, useMemo, useState } from "react";

import type {
  InventoryItemSnapshot,
  InventorySnapshot,
} from "@/types/inventory";

type ConnectionState = "connecting" | "live" | "retrying";

const phaseCopy = {
  morning: {
    title: "Morning Cycle",
    descriptor: "Inbound dock verification & replenishment prep",
    accent: "bg-emerald-500/10 text-emerald-600 border-emerald-500/30",
    gradient: "from-emerald-500/20 via-lime-500/10",
  },
  night: {
    title: "Nightly Close",
    descriptor: "Outbound reconciliation & overnight staging",
    accent: "bg-indigo-500/10 text-indigo-500 border-indigo-500/30",
    gradient: "from-indigo-500/20 via-sky-500/10",
  },
} as const;

const statusStyles: Record<
  InventoryItemSnapshot["status"],
  { label: string; className: string }
> = {
  healthy: {
    label: "Healthy",
    className:
      "bg-emerald-500/10 text-emerald-600 border border-emerald-500/25",
  },
  watch: {
    label: "Watch",
    className: "bg-amber-500/10 text-amber-600 border border-amber-500/25",
  },
  critical: {
    label: "Critical",
    className: "bg-rose-500/10 text-rose-600 border border-rose-500/25",
  },
};

const formatTime = (iso: string) =>
  new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(iso));

const formatDateTime = (iso: string) =>
  new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(iso));

const classNames = (...classes: Array<string | undefined>) =>
  classes.filter(Boolean).join(" ");

const useInventoryStream = () => {
  const [snapshots, setSnapshots] = useState<InventorySnapshot[]>([]);
  const [connectionState, setConnectionState] =
    useState<ConnectionState>("connecting");
  const [channel, setChannel] = useState(0);

  useEffect(() => {
    let isMounted = true;
    const source = new EventSource("/api/stream");

    source.onmessage = (event) => {
      if (!isMounted) return;
      const payload: InventorySnapshot = JSON.parse(event.data);
      setSnapshots((previous) => {
        const next = [payload, ...previous];
        return next.slice(0, 6);
      });
      setConnectionState("live");
    };

    source.onerror = () => {
      if (!isMounted) return;
      setConnectionState("retrying");
      source.close();
      setTimeout(() => {
        if (!isMounted) return;
        setChannel((value) => value + 1);
      }, 2500);
    };

    return () => {
      isMounted = false;
      source.close();
    };
  }, [channel]);

  return {
    snapshots,
    latest: snapshots[0],
    history: snapshots.slice(1),
    connectionState,
  };
};

const TrendIcon = ({ trend }: { trend: InventoryItemSnapshot["trend"] }) => {
  if (trend === "up") {
    return (
      <span className="inline-flex items-center text-emerald-500">
        <svg
          className="mr-1 h-3 w-3"
          viewBox="0 0 12 12"
          fill="none"
          aria-hidden
        >
          <path
            d="M2.25 7.5L5.5 4.25L7.25 6L9.75 3.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M9.75 6.5V3.5H6.75"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        Rising
      </span>
    );
  }

  if (trend === "down") {
    return (
      <span className="inline-flex items-center text-rose-500">
        <svg
          className="mr-1 h-3 w-3"
          viewBox="0 0 12 12"
          fill="none"
          aria-hidden
        >
          <path
            d="M2.25 4.5L5.5 7.75L7.25 6L9.75 8.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M9.75 5.5V8.5H6.75"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        Falling
      </span>
    );
  }

  return (
    <span className="inline-flex items-center text-zinc-500">
      <svg
        className="mr-1 h-3 w-3"
        viewBox="0 0 12 12"
        fill="none"
        aria-hidden
      >
        <path
          d="M2 6H10"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      Holding
    </span>
  );
};

const InventoryCard = ({ item }: { item: InventoryItemSnapshot }) => {
  const fillPercent = Math.min(
    100,
    Math.round((item.quantity / item.target) * 100),
  );

  return (
    <article className="rounded-2xl border border-zinc-200/60 bg-white/75 p-5 shadow-sm shadow-zinc-950/5 backdrop-blur-sm transition hover:-translate-y-0.5 hover:shadow-md hover:shadow-emerald-500/10">
      <header className="flex items-start justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-zinc-400">
            {item.sku}
          </p>
          <h3 className="mt-1 text-lg font-semibold text-zinc-900">
            {item.name}
          </h3>
          <p className="text-sm text-zinc-500">
            {item.category} · {item.location}
          </p>
        </div>
        <span
          className={classNames(
            "rounded-full px-3 py-1 text-xs font-medium",
            statusStyles[item.status].className,
          )}
        >
          {statusStyles[item.status].label}
        </span>
      </header>

      <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
        <div>
          <p className="text-xs uppercase text-zinc-400">On-hand</p>
          <p className="mt-1 text-2xl font-semibold text-zinc-900">
            {item.quantity.toLocaleString()}
          </p>
          <TrendIcon trend={item.trend} />
        </div>
        <div>
          <p className="text-xs uppercase text-zinc-400">Target Window</p>
          <p className="mt-1 text-2xl font-semibold text-zinc-900">
            {item.target.toLocaleString()}
          </p>
          <p className="text-xs text-zinc-500">
            Threshold {item.threshold.toLocaleString()}
          </p>
        </div>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between text-xs text-zinc-500">
          <span>Fill rate</span>
          <span>{fillPercent}%</span>
        </div>
        <div className="mt-2 h-2 rounded-full bg-zinc-200">
          <div
            className={classNames(
              "h-full rounded-full transition-all",
              fillPercent >= 100 ? "bg-emerald-500" : "bg-indigo-500",
            )}
            style={{ width: `${Math.min(fillPercent, 100)}%` }}
          />
        </div>
      </div>

      <footer className="mt-4 grid grid-cols-3 gap-3 text-xs text-zinc-500">
        <div className="rounded-lg border border-zinc-200/70 bg-zinc-50/80 p-2">
          <p className="font-medium text-zinc-400">Inbound</p>
          <p className="text-base font-semibold text-emerald-600">
            {item.inbound}
          </p>
        </div>
        <div className="rounded-lg border border-zinc-200/70 bg-zinc-50/80 p-2">
          <p className="font-medium text-zinc-400">Outbound</p>
          <p className="text-base font-semibold text-rose-500">
            {item.outbound}
          </p>
        </div>
        <div className="rounded-lg border border-zinc-200/70 bg-zinc-50/80 p-2">
          <p className="font-medium text-zinc-400">Variance</p>
          <p
            className={classNames(
              "text-base font-semibold",
              item.variance >= 0 ? "text-emerald-600" : "text-rose-500",
            )}
          >
            {item.variance >= 0 ? "+" : ""}
            {item.variance}
          </p>
        </div>
      </footer>

      {item.notes ? (
        <p className="mt-4 rounded-xl border border-amber-400/40 bg-amber-50 px-3 py-2 text-xs text-amber-700">
          {item.notes}
        </p>
      ) : null}
    </article>
  );
};

const ConnectionBadge = ({ state }: { state: ConnectionState }) => {
  const styles: Record<ConnectionState, string> = {
    connecting:
      "bg-amber-500/10 border border-amber-500/40 text-amber-600 animate-pulse",
    live: "bg-emerald-500/10 border border-emerald-500/30 text-emerald-600",
    retrying:
      "bg-rose-500/10 border border-rose-500/40 text-rose-600 animate-pulse",
  };

  const labels: Record<ConnectionState, string> = {
    connecting: "Connecting",
    live: "Live Feed",
    retrying: "Reconnecting…",
  };

  return (
    <span
      className={classNames(
        "inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium",
        styles[state],
      )}
    >
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-50" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-current" />
      </span>
      {labels[state]}
    </span>
  );
};

export default function HomePage() {
  const { latest, history, connectionState } = useInventoryStream();

  const stats = useMemo(() => {
    if (!latest) {
      return null;
    }

    return [
      {
        label: "Total units on hand",
        value: latest.summary.totalUnits.toLocaleString(),
        hint: `${latest.items.length} tracked lines`,
      },
      {
        label: "Low stock items",
        value: latest.summary.lowStockCount.toString(),
        hint:
          latest.summary.lowStockCount === 0
            ? "All items above threshold"
            : "Schedule replenishment today",
      },
      {
        label: "Fill rate",
        value: `${latest.summary.averageFillRate}%`,
        hint: latest.summary.cycleLabel,
      },
    ];
  }, [latest]);

  const hasData = Boolean(latest);
  const phase = latest?.phase ?? "morning";
  const phaseTheme = phaseCopy[phase];

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-950 via-slate-950 to-zinc-900 text-zinc-50">
      <main className="relative mx-auto flex min-h-screen max-w-6xl flex-col gap-8 px-6 pb-20 pt-14">
        <div
          className={classNames(
            "absolute inset-x-24 top-10 h-56 rounded-full blur-3xl transition-opacity",
            `bg-gradient-to-r ${phaseTheme.gradient} to-transparent`,
          )}
        />
        <header className="relative flex flex-col gap-6 rounded-3xl border border-white/5 bg-white/5 p-8 shadow-2xl shadow-emerald-500/10 backdrop-blur-lg">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-3">
                <ConnectionBadge state={connectionState} />
                <span className="text-xs uppercase tracking-[0.28em] text-zinc-400">
                  Warehouse Control Tower
                </span>
              </div>
              <h1 className="mt-4 text-3xl font-semibold tracking-tight text-white md:text-4xl">
                Realtime Inventory Pulse
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-zinc-300 md:text-base">
                Streaming morning and nightly checkpoints across inbound,
                outbound, and replenishment queues so supervisors can react
                before the shift is on the floor.
              </p>
            </div>
            {hasData ? (
              <div className="rounded-3xl border border-white/10 bg-white/5 px-5 py-4 shadow-lg shadow-emerald-500/10">
                <p className="text-xs uppercase tracking-[0.24em] text-zinc-400">
                  Current window
                </p>
                <p className="mt-2 text-lg font-semibold text-white">
                  {phaseTheme.title}
                </p>
                <p className="mt-1 text-sm text-zinc-300">
                  {phaseTheme.descriptor}
                </p>
                <p className="mt-3 text-xs text-zinc-400">
                  Next cycle · {latest?.summary.nextWindow}
                </p>
              </div>
            ) : null}
          </div>

          {stats ? (
            <dl className="grid gap-4 rounded-2xl border border-white/5 bg-zinc-900/30 p-6 sm:grid-cols-3">
              {stats.map((stat) => (
                <div key={stat.label}>
                  <dt className="text-xs uppercase tracking-[0.2em] text-zinc-400">
                    {stat.label}
                  </dt>
                  <dd className="mt-2 text-3xl font-semibold text-white">
                    {stat.value}
                  </dd>
                  <p className="mt-1 text-xs text-zinc-400">{stat.hint}</p>
                </div>
              ))}
            </dl>
          ) : (
            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-sm text-zinc-300">
              <span className="h-3 w-3 animate-spin rounded-full border-2 border-zinc-700 border-t-white" />
              Waiting for first inventory heartbeat…
            </div>
          )}
        </header>

        {hasData && latest?.alerts.length ? (
          <section className="relative rounded-3xl border border-amber-500/20 bg-amber-500/10 p-6 text-amber-100">
            <h2 className="text-sm font-semibold uppercase tracking-[0.26em] text-amber-200">
              Shift alerts
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-amber-100">
              {latest.alerts.map((alert) => (
                <li
                  key={alert}
                  className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3"
                >
                  {alert}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="relative flex flex-col gap-6 rounded-3xl border border-white/5 bg-white/5 p-8 shadow-inner shadow-black/20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-white">
                Inventory by critical flows
              </h2>
              <p className="text-sm text-zinc-400">
                Live reconciliation with shift-ready insights for warehouses,
                cross-docks, and fulfillment hubs.
              </p>
            </div>
            {latest ? (
              <p className="text-xs uppercase tracking-[0.28em] text-zinc-500">
                Last update · {formatDateTime(latest.timestamp)}
              </p>
            ) : null}
          </div>

          {hasData ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {latest.items.map((item) => (
                <InventoryCard key={item.sku} item={item} />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-48 animate-pulse rounded-2xl border border-white/10 bg-white/5"
                />
              ))}
            </div>
          )}
        </section>

        {history.length ? (
          <section className="relative rounded-3xl border border-white/5 bg-white/5 p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-white">
                Timeline · prior pulses
              </h2>
              <span className="text-xs uppercase tracking-[0.26em] text-zinc-500">
                {history.length} snapshots retained
              </span>
            </div>
            <div className="mt-6 space-y-4">
              {history.map((snapshot) => (
                <article
                  key={`${snapshot.phase}-${snapshot.timestamp}`}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-zinc-900/50 p-5"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {phaseCopy[snapshot.phase].title}
                    </p>
                    <p className="text-xs text-zinc-400">
                      {formatDateTime(snapshot.summary.lastUpdated)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400">
                    <span className="rounded-full border border-white/10 px-3 py-1 text-zinc-300">
                      {snapshot.summary.totalUnits.toLocaleString()} units
                    </span>
                    <span className="rounded-full border border-white/10 px-3 py-1">
                      {snapshot.summary.lowStockCount} low stock
                    </span>
                    <span className="rounded-full border border-white/10 px-3 py-1">
                      {snapshot.summary.averageFillRate}% fill
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        <footer className="relative flex flex-col items-start gap-2 pb-8 text-xs text-zinc-500">
          <p>Realtime telemetry generated for demo purposes.</p>
          {latest ? (
            <p>
              Cycle captured at {formatTime(latest.summary.lastUpdated)} · next
              check window commences {latest.summary.nextWindow}
            </p>
          ) : null}
        </footer>
      </main>
    </div>
  );
}
