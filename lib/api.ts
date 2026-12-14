import { getClientAuthToken } from "@/lib/client-auth-token";

export interface CastLiuYaoParams {
  title: string;
  date: string;
  result: string;
  source?: "web_cast" | "web_entry";
}

export interface CastLiuYaoResult {
  liuyao_id: number;
}

export async function castLiuYao(
  params: CastLiuYaoParams
): Promise<CastLiuYaoResult> {
  // Use same-origin proxy to avoid browser CORS issues.
  const token = getClientAuthToken();

  const res = await fetch("/api/cast", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify(params)
  });

  if (!res.ok) {
    throw new Error("起卦接口调用失败");
  }

  const data = (await res.json()) as CastLiuYaoResult;
  if (!Number.isFinite(data.liuyao_id)) {
    throw new Error("无法解析起卦结果");
  }
  return data;
}

/** 用神计数：同源 `/api/result/count-yongshen` → 后端 `GET /result/countYongshen` */
export async function fetchCountYongshen(params: {
  liuyaoId: string;
  yongshen: number;
}): Promise<number> {
  const { liuyaoId, yongshen } = params;
  if (!Number.isFinite(yongshen) || yongshen < 1 || yongshen > 6) {
    throw new Error("用神爻位无效");
  }

  const q = new URLSearchParams({
    liuyao_id: String(liuyaoId),
    yongshen: String(yongshen)
  });

  const token = getClientAuthToken();

  const res = await fetch(`/api/result/count-yongshen?${q.toString()}`, {
    method: "GET",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    }
  });

  const raw = await res.text();
  let payload: unknown;
  try {
    payload = raw ? JSON.parse(raw) : null;
  } catch {
    payload = null;
  }

  if (!res.ok) {
    const fromJson =
      payload &&
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload
        ? String((payload as { error?: unknown }).error ?? "")
        : "";
    const hint = fromJson || raw.trim().slice(0, 120);
    throw new Error(hint || `请求失败（${res.status}）`);
  }

  if (
    payload &&
    typeof payload === "object" &&
    payload !== null &&
    "value" in payload &&
    typeof (payload as { value: unknown }).value === "number"
  ) {
    const v = (payload as { value: number }).value;
    if (Number.isFinite(v)) return v;
  }

  throw new Error("无法解析用神计数结果");
}

export interface CountYongshenGridResult {
  /** 长度 144，`values[0]` = 子月子日，下标 = monthIndex * 12 + dayIndex */
  values: number[];
  month_zhi: string;
  current_day_zhi: string;
}

export function parseCountYongshenGridPayload(
  payload: unknown
): CountYongshenGridResult | null {
  if (!payload || typeof payload !== "object") return null;
  const o = payload as Record<string, unknown>;
  if (!Array.isArray(o.values) || o.values.length !== 144) return null;
  if (typeof o.month_zhi !== "string" || typeof o.current_day_zhi !== "string") {
    return null;
  }
  const values: number[] = [];
  for (const x of o.values) {
    if (typeof x !== "number" || !Number.isFinite(x)) return null;
    values.push(x);
  }
  return {
    values,
    month_zhi: o.month_zhi,
    current_day_zhi: o.current_day_zhi
  };
}

/** 144 月支×日支：同源 `/api/result/count-yongshen-grid` → 后端 `GET /result/countYongshenGrid` */
export async function fetchCountYongshenGrid(params: {
  liuyaoId: string;
  yongshen: number;
}): Promise<CountYongshenGridResult> {
  const { liuyaoId, yongshen } = params;
  if (!Number.isFinite(yongshen) || yongshen < 1 || yongshen > 6) {
    throw new Error("用神爻位无效");
  }

  const q = new URLSearchParams({
    liuyao_id: String(liuyaoId),
    yongshen: String(yongshen)
  });

  const token = getClientAuthToken();

  const res = await fetch(`/api/result/count-yongshen-grid?${q.toString()}`, {
    method: "GET",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    }
  });

  const raw = await res.text();
  let payload: unknown;
  try {
    payload = raw ? JSON.parse(raw) : null;
  } catch {
    payload = null;
  }

  if (!res.ok) {
    const fromJson =
      payload &&
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload
        ? String((payload as { error?: unknown }).error ?? "")
        : "";
    const hint = fromJson || raw.trim().slice(0, 120);
    throw new Error(hint || `请求失败（${res.status}）`);
  }

  const parsed = parseCountYongshenGridPayload(payload);
  if (!parsed) {
    throw new Error("无法解析月日地支网格");
  }
  return parsed;
}

export interface YongshenRecord {
  yongshen: number;
  count_value: number;
  feedback_correct: boolean | null;
  feedback_time?: string | null;
}

export type FeedbackTextField = "gua_analysis" | "prediction_result" | "actual_result";
export type FeedbackTimingField = "predicted_timing" | "actual_timing";

export interface FulfillmentTiming {
  year: string | null;
  month: string | null;
  day: string | null;
  hour: string | null;
}

export interface GuaFeedbackFields {
  gua_analysis: string | null;
  prediction_result: string | null;
  actual_result: string | null;
  predicted_timing: FulfillmentTiming | null;
  actual_timing: FulfillmentTiming | null;
}

export const FEEDBACK_TEXT_LIMIT = 500;

export function countFeedbackCharacters(value: string | null): number {
  return Array.from(value ?? "").length;
}

/** 整卦字段全量保存，空值可清除旧内容。 */
export async function saveResultFeedback(params: {
  liuyaoId: string;
  yongshen: number;
  feedback_correct: boolean | null;
  feedback: GuaFeedbackFields;
}): Promise<void> {
  const { liuyaoId, yongshen, feedback_correct, feedback } = params;
  if (!Number.isFinite(yongshen) || yongshen < 0 || yongshen > 6) {
    throw new Error("用神爻位无效");
  }

  const token = getClientAuthToken();

  const res = await fetch("/api/result/feedback", {
    method: "PUT",
    headers: {
      "content-type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify({
      liuyao_id: Number(liuyaoId),
      yongshen,
      feedback_correct,
      ...feedback
    })
  });

  if (!res.ok) {
    const raw = await res.text();
    let hint = raw.trim().slice(0, 120);
    try {
      const parsed = raw ? JSON.parse(raw) : null;
      if (
        parsed &&
        typeof parsed === "object" &&
        parsed !== null &&
        "error" in parsed
      ) {
        hint = String((parsed as { error?: unknown }).error ?? hint);
      }
    } catch {
      // keep raw hint
    }
    throw new Error(hint || `保存失败（${res.status}）`);
  }
}

/** 单卦信息。`gua_id` 为自上而下（[0]=上爻，[5]=初爻）；`yao_zhi`/`yao_liuqin` 与 UI 中 `index` 一致（[0]=初爻，[5]=上爻），与 `gua_id` 字符顺序相反，前端对 `gua_id` 单独用下标 `5-index` 对齐。 */
export interface GuaInfo {
  /** 六位阴阳串：索引 0 = 上爻，索引 5 = 初爻 */
  gua_id: string;
  name: string;
  guagong: string;
  shi: number;
  ying: number;
  /** 六位地支，与 `index` 一致：索引 0 = 初爻，5 = 上爻 */
  yao_zhi: string[];
  /** 六位六亲，与 `index` 一致：索引 0 = 初爻，5 = 上爻 */
  yao_liuqin: string[];
  /** 六位天干，与 `yao_zhi` 同序；`yao1_gan` 为初爻即索引 0 */
  yao_gan?: string[];
  /** 伏神地支，与 `yao_zhi` 同序；无伏神可为空串或缺省 */
  yao_zhi_fu?: string[];
  /** 伏神六亲，与 `yao_liuqin` 同序 */
  yao_liuqin_fu?: string[];
}

export interface LiuYaoDetail extends Partial<GuaFeedbackFields> {
  selected_yongshen?: number[];
  liuyao_id: number;
  title: string | null;
  source?: string | null;
  date: string | null;
  year: string | null;
  month: string | null;
  day: string | null;
  hour: string | null;
  xunkong: string | null;
  mingdong: string | null;
  andong: string | null;
  bengua: GuaInfo | null;
  biangua: GuaInfo | null;
  /** 六兽等，与 `index` 一致：索引 0 = 初爻，5 = 上爻 */
  bengua_liushou_by_yao: string[] | null;
  /** 各爻用神计算与应验反馈 */
  yongshen_records?: YongshenRecord[] | null;
  [key: string]: unknown;
}
