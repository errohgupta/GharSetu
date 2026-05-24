import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

const MAINTENANCE_FILE = path.join(process.env.TEMP || "/tmp", "gharsetu-maintenance.json");

export async function GET() {
  try {
    if (fs.existsSync(MAINTENANCE_FILE)) {
      const data = JSON.parse(fs.readFileSync(MAINTENANCE_FILE, "utf-8"));
      return NextResponse.json({ enabled: true, message: data.message || "" });
    }
    return NextResponse.json({ enabled: false, message: "" });
  } catch {
    return NextResponse.json({ enabled: false, message: "" });
  }
}
