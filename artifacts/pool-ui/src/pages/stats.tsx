import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/format";

type StatsPoint = {
  date: string;
  blocks: number;
  reward: number;
  solo: number;
  pplns: number;
};

type StatsResponse = {
  days: number;
  series: StatsPoint[];
  totalBlocks: number;
  totalReward: number;
  bestDay: { date: string; blocks: number } | null;
};

const PERIODS = [7, 30, 90] as const;

function shortDate(iso: string): string {
  const [, m, d] = iso.split("-");
  return `${d}.${m}`;
}

function useBlocksStats(days: number) {
  return useQuery<StatsResponse>({
    queryKey: ["blocks-stats", days],
    queryFn: async () => {
      const res = await fetch(`/api/pool/blocks/stats?days=${days}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as StatsResponse;
    },
    refetchInterval: 60_000,
    staleTime: 30_000,
  });
}

function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card className="border-border">
      <CardContent className="p-4">
        <div className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">{label}</div>
        <div className="text-2xl font-bold font-mono mt-1">{value}</div>
        {hint ? <div className="text-[11px] font-mono text-muted-foreground mt-1">{hint}</div> : null}
      </CardContent>
    </Card>
  );
}

export default function Statistics() {
  const [days, setDays] = useState<number>(30);
  const { data, isLoading, error } = useBlocksStats(days);

  // Дополняем ряд нулями за дни без блоков, чтобы график не «схлопывался».
  const series = useMemo<StatsPoint[]>(() => {
    const byDate = new Map((data?.series ?? []).map((p) => [p.date, p]));
    const out: StatsPoint[] = [];
    const today = new Date();
    for (let i = days - 1; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setUTCDate(d.getUTCDate() - i);
      const iso = d.toISOString().slice(0, 10);
      out.push(byDate.get(iso) ?? { date: iso, blocks: 0, reward: 0, solo: 0, pplns: 0 });
    }
    return out;
  }, [data?.series, days]);

  const cumulative = useMemo(() => {
    let acc = 0;
    return series.map((p) => {
      acc += p.blocks;
      return { date: p.date, blocks: acc };
    });
  }, [series]);

  const totalBlocks = series.reduce((a, p) => a + p.blocks, 0);
  const totalReward = series.reduce((a, p) => a + p.reward, 0);
  const best = series.reduce<StatsPoint | null>(
    (acc, p) => (!acc || p.blocks > acc.blocks ? p : acc),
    null,
  );
  const activeDays = series.filter((p) => p.blocks > 0).length;

  if (error) {
    return (
      <div className="p-8 text-center text-destructive font-mono bg-destructive/10 border border-destructive/20 rounded-md">
        Error loading block statistics
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold font-mono tracking-tight uppercase">Block Statistics</h1>
        <div className="flex items-center gap-2">
          {PERIODS.map((p) => (
            <Button
              key={p}
              variant={days === p ? "default" : "outline"}
              size="sm"
              className="font-mono text-xs h-8"
              onClick={() => setDays(p)}
            >
              {p}d
            </Button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-[88px] w-full bg-muted/20" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Blocks found" value={String(totalBlocks)} hint={`period: ${days} days`} />
          <StatCard
            label="Average / day"
            value={(totalBlocks / days).toFixed(2)}
            hint={`active days: ${activeDays}`}
          />
          <StatCard
            label="Best day"
            value={best && best.blocks > 0 ? String(best.blocks) : "0"}
            hint={best && best.blocks > 0 ? shortDate(best.date) : "no data"}
          />
          <StatCard label="Rewards" value={formatCurrency(totalReward)} hint="gross, before fees" />
        </div>
      )}

      <Card className="border-border">
        <CardHeader className="border-b border-border/50">
          <CardTitle className="text-sm font-mono text-muted-foreground">
            Blocks per day
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
                <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={shortDate}
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  interval="preserveStartEnd"
                  minTickGap={24}
                />
                <YAxis
                  allowDecimals={false}
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: 6,
                    fontFamily: "monospace",
                    fontSize: 12,
                  }}
                  labelFormatter={(v: string) => v}
                  formatter={(v: number) => [`${v} blocks`, "Found"]}
                />
                <Bar dataKey="blocks" fill="#3b82f6" radius={[2, 2, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border">
        <CardHeader className="border-b border-border/50">
          <CardTitle className="text-sm font-mono text-muted-foreground">
            Cumulative blocks
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={cumulative} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
                <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={shortDate}
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  interval="preserveStartEnd"
                  minTickGap={24}
                />
                <YAxis
                  allowDecimals={false}
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: 6,
                    fontFamily: "monospace",
                    fontSize: 12,
                  }}
                  formatter={(v: number) => [`${v} total`, "Blocks"]}
                />
                <Line
                  type="monotone"
                  dataKey="blocks"
                  stroke="#22c55e"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
