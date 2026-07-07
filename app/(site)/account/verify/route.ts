import { NextResponse } from "next/server";
import { consumeMagicLink } from "@/lib/auth";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = url.searchParams.get("token") ?? "";
  const customer = token ? await consumeMagicLink(token) : null;

  return NextResponse.redirect(new URL(customer ? "/account" : "/account/login?expired=1", url));
}
