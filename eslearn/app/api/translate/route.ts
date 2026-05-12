import { createHash } from "crypto";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const { text } = await req.json();
  if (!text?.trim()) {
    return NextResponse.json({ error: "empty text" }, { status: 400 });
  }

  const appid = process.env.BAIDU_TRANSLATE_APPID;
  const key = process.env.BAIDU_TRANSLATE_KEY;
  if (!appid || !key) {
    return NextResponse.json({ error: "translate not configured" }, { status: 500 });
  }

  const salt = Date.now().toString();
  const sign = createHash("md5").update(appid + text + salt + key).digest("hex");

  const params = new URLSearchParams({ q: text, from: "auto", to: "zh", appid, salt, sign });
  const res = await fetch(`https://fanyi-api.baidu.com/api/trans/vip/translate?${params}`);
  const data = await res.json();

  if (data.error_code) {
    return NextResponse.json({ error: data.error_msg }, { status: 500 });
  }

  const translation = (data.trans_result as { dst: string }[])?.[0]?.dst ?? "";
  return NextResponse.json({ translation });
}
