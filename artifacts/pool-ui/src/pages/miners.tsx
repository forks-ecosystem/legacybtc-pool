import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useListMiners } from "@workspace/api-client-react";
import { formatHashrate, formatCurrency, formatRelativeTime, truncateAddress } from "@/lib/format";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search, ChevronRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useCard } from "@/hooks/use-card";
import { useKeyboardList } from "@/hooks/use-keyboard-list";

export default function Miners() {
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");
  const { data, isLoading, error } = useListMiners({});
  const { open, close } = useCard();

  const renderMinerCard = (m: NonNullable<typeof data>['miners'][number]) => {
    open(
      <div className="font-mono max-w-sm">
        <h2 className="text-lg font-bold mb-3">Miner</h2>
        <table className="w-full text-sm">
          <tbody>
            <tr className="border-b border-border">
              <td className="text-muted-foreground py-1.5 pr-4 align-top">Address</td>
              <td className="py-1.5 text-right">
                <span className="text-xs break-all text-primary">{m.address}</span>
              </td>
            </tr>
            <tr className="border-b border-border">
              <td className="text-muted-foreground py-1.5 pr-4 align-top">Mode</td>
              <td className="py-1.5 text-right uppercase">{m.mode || '-'}</td>
            </tr>
            <tr className="border-b border-border">
              <td className="text-muted-foreground py-1.5 pr-4 align-top">Hashrate</td>
              <td className="py-1.5 text-right font-semibold text-primary">
                {formatHashrate(m.hashrate)}
              </td>
            </tr>
            <tr className="border-b border-border">
              <td className="text-muted-foreground py-1.5 pr-4 align-top">Workers</td>
              <td className="py-1.5 text-right">{m.workerCount}</td>
            </tr>
            <tr className="border-b border-border">
              <td className="text-muted-foreground py-1.5 pr-4 align-top">Pending</td>
              <td className="py-1.5 text-right">{formatCurrency(m.pendingBalance)} LBTC</td>
            </tr>
            <tr className="border-b border-border">
              <td className="text-muted-foreground py-1.5 pr-4 align-top">Total Paid</td>
              <td className="py-1.5 text-right">{formatCurrency(m.totalPaid)} LBTC</td>
            </tr>
            <tr>
              <td className="text-muted-foreground py-1.5 pr-4 align-top">Last Seen</td>
              <td className="py-1.5 text-right">{formatRelativeTime(m.lastSeen)}</td>
            </tr>
          </tbody>
        </table>

        <div className="flex gap-2 mt-4 pt-3 border-t border-border">
          <button
            onClick={() => {
              setLocation(`/miners/${m.address}`);
              close();
            }}
            className="flex-1 px-3 py-2 text-xs font-mono rounded bg-muted hover:bg-muted/80 text-foreground border border-border cursor-pointer text-center"
          >
            1 Open Miner
          </button>
        </div>
      </div>
    );
  };

  const { containerRef, handleKeyDown } = useKeyboardList({
    items: data?.miners ?? [],
    onEnter: renderMinerCard,
  });

  // blur → scroll → focus
  useEffect(() => {
    const c = containerRef.current;
    if (!c || !data?.miners) return;

    const rows = c.querySelectorAll<HTMLElement>('[data-list-item]');
    rows.forEach((row) => {
      const anyRow = row as any;
      if (anyRow.__patchedFocus) return;

      const orig = row.focus;
      row.focus = function (opts?: FocusOptions) {
        const prev = document.activeElement as HTMLElement | null;
        if (prev && prev !== this && prev.matches?.('[data-list-item]')) {
          prev.blur();
        }
        this.scrollIntoView({
          block: 'nearest',
          inline: 'nearest',
          behavior: 'instant' as ScrollBehavior,
        });
        orig.call(this, { ...opts, preventScroll: true });
      };
      anyRow.__patchedFocus = true;
    });
  }, [data?.miners, containerRef]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (search.trim()) {
      setLocation(`/miners/${search.trim()}`);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold font-mono tracking-tight uppercase">Active Miners</h1>
        <Skeleton className="h-12 w-full max-w-md bg-card" />
        <Card className="border-border">
          <CardContent className="p-0">
            <div className="space-y-2 p-4">
              {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                <Skeleton key={i} className="h-12 w-full bg-muted/20" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 text-center text-destructive font-mono bg-destructive/10 border border-destructive/20 rounded-md">
        Error loading miners
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h1 className="text-3xl font-bold font-mono tracking-tight uppercase">Active Miners</h1>

        <form onSubmit={handleSearch} className="flex gap-2 max-w-md w-full">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by LBTC Address..."
              className="pl-9 font-mono bg-card border-border focus-visible:ring-primary"
            />
          </div>
          <Button type="submit" variant="secondary" className="font-mono font-bold">
            Search
          </Button>
        </form>
      </div>

      <Card className="border-border">
        <CardHeader className="border-b border-border/50">
          <CardTitle className="text-sm font-mono text-muted-foreground flex justify-between">
            <span>
              Total Miners: <span className="text-foreground">{data.total}</span>
            </span>
          </CardTitle>
        </CardHeader>

        <CardContent className="p-0">
          <div
            ref={containerRef}
            onKeyDown={handleKeyDown}
            style={{
              scrollBehavior: 'auto',
              transform: 'translateZ(0)',
              backfaceVisibility: 'hidden',
            }}
            className="relative h-[calc(100vh-220px)] overflow-auto scroll-pt-24 scroll-pb-20 [&>div]:overflow-visible"
          >
            <Table>
              <TableHeader
                className="sticky top-0 z-20 bg-card shadow-[inset_0_-1px_0_hsl(var(--border))]"
                style={{ transform: 'translateZ(0)', willChange: 'transform' }}
              >
                <TableRow className="border-border/50 hover:bg-transparent bg-card">
                  <TableHead className="font-mono text-muted-foreground font-bold bg-card pl-[20px]">
                    Miner Address
                  </TableHead>
                  <TableHead className="font-mono text-muted-foreground font-bold bg-card">Mode</TableHead>
                  <TableHead className="font-mono text-muted-foreground font-bold bg-card">Hashrate</TableHead>
                  <TableHead className="font-mono text-muted-foreground font-bold bg-card">Workers</TableHead>
                  <TableHead className="font-mono text-muted-foreground font-bold bg-card">Pending</TableHead>
                  <TableHead className="font-mono text-muted-foreground font-bold text-right bg-card">
                    Last Seen
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {data.miners.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center p-8 font-mono text-muted-foreground">
                      No active miners found.
                    </TableCell>
                  </TableRow>
                ) : (
                  data.miners.map((miner) => (
                    <TableRow
                      key={miner.address}
                      data-list-item
                      tabIndex={0}
                      style={{ transition: 'none' }}
                      className={
                        "border-border/50 focus:outline-none group " +
                        "hover:!bg-transparent focus:!bg-transparent " +
                        "focus:shadow-[inset_3px_0_0_0_#3b82f6] " +
                        "[&>td]:!py-3 [&>td]:!leading-6"
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') renderMinerCard(miner);
                        if (e.key === '1') {
                          setLocation(`/miners/${miner.address}`);
                          close();
                        }
                      }}
                    >
                      <TableCell className="font-mono pl-[20px]">
                        <span
                          onClick={() => setLocation(`/miners/${miner.address}`)}
                          className="text-primary hover:underline flex items-center gap-2 cursor-pointer"
                        >
                          {truncateAddress(miner.address)}
                          <ChevronRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </span>
                      </TableCell>

                      <TableCell>
                        {miner.mode && (
                          <Badge
                            variant="outline"
                            className={`text-[10px] font-mono uppercase ${
                              miner.mode === 'solo' ? 'border-primary/50 text-primary' : ''
                            }`}
                          >
                            {miner.mode}
                          </Badge>
                        )}
                      </TableCell>

                      <TableCell className="font-mono text-primary font-semibold">
                        {formatHashrate(miner.hashrate)}
                      </TableCell>

                      <TableCell className="font-mono">{miner.workerCount}</TableCell>

                      <TableCell className="font-mono">
                        {formatCurrency(miner.pendingBalance)}
                      </TableCell>

                      <TableCell className="text-right font-mono text-muted-foreground">
                        {formatRelativeTime(miner.lastSeen)}
                      </TableCell>
                    </TableRow>
                  ))
                )}

                {/* буферные строки */}
                {[0, 1, 2].map((i) => (
                  <TableRow
                    key={`pad-${i}`}
                    aria-hidden="true"
                    className="border-0 hover:bg-transparent focus:bg-transparent pointer-events-none"
                  >
                    <TableCell colSpan={6} className="h-12 p-0 border-0" />
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
