export { prisma as db } from "./lib/prisma";

/** Portfolio demo: no DB secrets required when NEXT_PUBLIC_PORTFOLIO_DEMO=true */
export function isPortfolioDemo(): boolean {
  return process.env.NEXT_PUBLIC_PORTFOLIO_DEMO === "true";
}

export type PortfolioDemoBooking = {
  id: string;
  title: string;
  description: string | null;
  walletAddress: string;
  date: string;
  time: string;
  duration: number;
  status:
    | "PENDING"
    | "APPROVED"
    | "REJECTED"
    | "COMPLETED"
    | "CANCELLED"
    | "STREAMING";
  streamKey: string | null;
  youtubeUrl: string | null;
  isPostedOnXValid: boolean;
  createdAt: string;
  updatedAt: string;
};

function portfolioBookingMap(): Map<string, PortfolioDemoBooking> {
  const g = globalThis as unknown as {
    __portfolioDemoBookings?: Map<string, PortfolioDemoBooking>;
  };
  if (!g.__portfolioDemoBookings) {
    g.__portfolioDemoBookings = new Map();
  }
  return g.__portfolioDemoBookings;
}

export function portfolioBookingsList(
  walletAddress?: string | null,
): PortfolioDemoBooking[] {
  let rows = Array.from(portfolioBookingMap().values());
  if (walletAddress) {
    const w = walletAddress.toLowerCase();
    rows = rows.filter((b) => b.walletAddress.toLowerCase() === w);
  }
  return rows.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export function portfolioBookingsCreate(input: {
  title: string;
  description?: string | null;
  walletAddress: string;
  date: string;
  time: string;
  duration: number;
}): PortfolioDemoBooking {
  const id = `portfolio-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  const now = new Date().toISOString();
  const row: PortfolioDemoBooking = {
    id,
    title: input.title,
    description: input.description ?? null,
    walletAddress: input.walletAddress.toLowerCase(),
    date: input.date,
    time: input.time,
    duration: input.duration,
    status: "PENDING",
    streamKey: null,
    youtubeUrl: null,
    isPostedOnXValid: false,
    createdAt: now,
    updatedAt: now,
  };
  portfolioBookingMap().set(id, row);
  return row;
}

export function portfolioBookingsGet(
  id: string,
): PortfolioDemoBooking | undefined {
  return portfolioBookingMap().get(id);
}

export function portfolioBookingsUpdate(
  id: string,
  patch: Partial<
    Pick<
      PortfolioDemoBooking,
      | "status"
      | "isPostedOnXValid"
      | "streamKey"
      | "youtubeUrl"
      | "description"
      | "title"
    >
  >,
): PortfolioDemoBooking | undefined {
  const cur = portfolioBookingMap().get(id);
  if (!cur) return undefined;
  const next: PortfolioDemoBooking = {
    ...cur,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  portfolioBookingMap().set(id, next);
  return next;
}

export function portfolioBookingsDelete(id: string): PortfolioDemoBooking | undefined {
  const cur = portfolioBookingMap().get(id);
  if (!cur) return undefined;
  portfolioBookingMap().delete(id);
  return cur;
}
