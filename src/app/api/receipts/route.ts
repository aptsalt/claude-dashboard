import { NextResponse } from "next/server";
import { getReceipts, appendReceipt } from "@/lib/receipts";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date") || undefined;
  return NextResponse.json({ receipts: getReceipts(date) });
}

export async function POST(request: Request) {
  try {
    const { type, name, action, detail } = await request.json();
    appendReceipt(type, name, action, detail);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
