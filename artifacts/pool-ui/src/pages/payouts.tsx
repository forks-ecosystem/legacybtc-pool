import { useListPayouts } from "@workspace/api-client-react";
import { formatCurrency, formatRelativeTime, formatDateTime, truncateAddress, EXPLORER_TX } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Link, useLocation } from "wouter";
import { useCard } from "@/hooks/use-card";
import { useKeyboardList } from "@/hooks/use-keyboard-list";
import { useEffect } from "react";

export default function Payouts() {
  const { data, isLoading, error } = useListPayouts({ limit: 100 });
  const { open, openUrl, close } = useCard();
  const [, navigate] = useLocation();

  const renderPayoutCard = (p: NonNullable<typeof data>['payouts'][number]) => {
    open(
      <div className="font-mono max-w-sm">
        <h2 className="text-lg font-bold mb-3">Payout</h2>
        <table className="w-full text-sm">
          <tbody>
            <tr className="border-b border-border">
              <td className="text-muted-foreground py-1.5 pr-4 align-top">Miner</td>
              <td className="py-1.5 text-right text-primary">{truncateAddress(p.address)}</td>
            </tr>
            <tr className="border-b border-border">
              <td className="text-muted-foreground py-1.5 pr-4 align-top">Amount</td>
              <td className="py-1.5 text-right font-semibold">{formatCurrency(p.amount)} LBTC</td>
            </tr>
            <tr className="border-b border-border">
              <td className="text-muted-foreground py-1.5 pr-4 align-top">TXID</td>
              <td className="py-1.5 text-right">
                <span className="text-xs break-all">{p.txid || 'Pending'}</span>
              </td>
            </tr>
            <tr className="border-b border-border">
              <td className="text-muted-foreground py-1.5 pr-4 align-top">Block</td>
              <td className="py-1.5 text-right">{p.blockHeight ?? '-'}</td>
            </tr>
            <tr>
              <td className="text-muted-foreground py-1.5 pr-4 align-top">Created</td>
              <td className="py-1.5 text-right">{formatDateTime(p.createdAt)}</td>
            </tr>
          </tbody>
        </table>

        <div className="flex gap-2 mt-4 pt-3 border-t border-border">
          {p.txid && (
            <button
              onClick={() => openUrl(`${EXPLORER_TX}${p.txid}`)}
              className="flex-1 px-3 py-2 text-xs font-mono rounded bg-muted hover:bg-muted/80 text-foreground border border-border cursor-pointer text-center"
            >
              1 Explorer
            </button>
          )}
          <button
            onClick={() => {
              navigate(`/miners/${p.address}`);
              close();
            }}
            className="flex-1 px-3 py-2 text-xs font-mono rounded bg-muted hover:bg-muted/80 text-foreground border border-border cursor-pointer text-center"
          >
            2 Miner
          </button>
        </div>
      </div>
    );
  };

  const { containerRef, handleKeyDown } = useKeyboardList({
    items: data?.payouts ?? [],
    onEnter: renderPayoutCard,
  });

  // blur → scroll → focus (как в blocks.tsx)
  useEffect(() => {
    const c = containerRef.current;
    if (!c || !data?.payouts) return;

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
  }, [data?.payouts, containerRef]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold font-mono tracking-tight uppercase">Recent Payouts</h1>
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
        Error loading payouts
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold font-mono tracking-tight uppercase">Recent Payouts</h1>
      </div>

      <Card className="border-border">
        <CardHeader className="border-b border-border/50">
          <CardTitle className="text-sm font-mono text-muted-foreground flex justify-between">
            <span>
              Total Payouts: <span className="text-foreground">{data.total}</span>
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
            className="relative h-[calc(100vh-170px)] overflow-auto scroll-pt-24 scroll-pb-20 [&>div]:overflow-visible"
          >
            <Table>
              <TableHeader
                className="sticky top-0 z-20 bg-card shadow-[inset_0_-1px_0_hsl(var(--border))]"
                style={{ transform: 'translateZ(0)', willChange: 'transform' }}
              >
                <TableRow className="border-border/50 hover:bg-transparent bg-card">
                  <TableHead className="font-mono text-muted-foreground font-bold bg-card pl-[20px]">Miner</TableHead>
                  <TableHead className="font-mono text-muted-foreground font-bold bg-card">Amount</TableHead>
                  <TableHead className="font-mono text-muted-foreground font-bold bg-card">TXID</TableHead>
                  <TableHead className="font-mono text-muted-foreground font-bold text-right bg-card">Time</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {data.payouts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center p-8 font-mono text-muted-foreground">
                      No payouts have been processed yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  data.payouts.map((p) => (
                    <TableRow
                      key={p.id}
                      data-list-item
                      tabIndex={0}
                      style={{ transition: 'none' }}
                      className={
                        "border-border/50 focus:outline-none " +
                        "hover:!bg-transparent focus:!bg-transparent " +
                        "focus:shadow-[inset_3px_0_0_0_#3b82f6] " +
                        "[&>td]:!py-3 [&>td]:!leading-6"
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') renderPayoutCard(p);
                        if (e.key === '1' && p.txid) openUrl(`${EXPLORER_TX}${p.txid}`);
                        if (e.key === '2') {
                          navigate(`/miners/${p.address}`);
                          close();
                        }
                      }}
                    >
                      <TableCell className="font-mono pl-[20px]">
                        <Link
                          href={`/miners/${p.address}`}
                          className="text-primary hover:underline"
                        >
                          {truncateAddress(p.address)}
                        </Link>
                      </TableCell>

                      <TableCell className="font-mono font-bold">
                        {formatCurrency(p.amount)}
                      </TableCell>

                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {p.txid ? (
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              openUrl(`${EXPLORER_TX}${p.txid}`);
                            }}
                            className="text-primary hover:underline font-mono text-xs cursor-pointer bg-transparent border-0 p-0"
                          >
                            {truncateAddress(p.txid)}
                          </button>
                        ) : (
                          'Pending'
                        )}
                      </TableCell>

                      <TableCell
                        className="text-right font-mono text-muted-foreground whitespace-nowrap"
                        title={formatDateTime(p.createdAt)}
                      >
                        {formatRelativeTime(p.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))
                )}

                {/* буферные строки внизу */}
                {[0, 1, 2].map((i) => (
                  <TableRow
                    key={`pad-${i}`}
                    aria-hidden="true"
                    className="border-0 hover:bg-transparent focus:bg-transparent pointer-events-none"
                  >
                    <TableCell colSpan={4} className="h-12 p-0 border-0" />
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
