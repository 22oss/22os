import Anthropic from "@anthropic-ai/sdk";
import { jsonSchemaOutputFormat } from "@anthropic-ai/sdk/helpers/json-schema";
import { cacheLife } from "next/cache";
import { KINDS, type BusinessKind } from "@/domain/business";
import { INSIGHT_SCHEMA, INSIGHT_SYSTEM, insightPrompt, insightTier, readInsight, type ReviewInput, type ReviewInsight } from "@/domain/insight";

const API = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

class Declined extends Error {}

/** 오늘의 분석 횟수를 다루는 DB 함수를 부른다. insight_calls_today는 읽기, count_insight_call은 하나 올리기. 실패하면 null. */
async function calls(fn: "insight_calls_today" | "count_insight_call"): Promise<number | null> {
  try {
    const res = await fetch(`${API}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: KEY!, "Content-Type": "application/json" }, body: "{}" });
    const n: unknown = res.ok ? await res.json() : null;
    return typeof n === "number" ? n : null;
  } catch {
    return null;
  }
}

/**
 * 같은 가게의 같은 리뷰 묶음은 하루 동안 한 번만 모델에 묻는다. 여러 서버가 함께 쓰는 캐시에 둔다.
 */
async function analyze(name: string, kind: string, reviews: ReviewInput[]): Promise<{ insight: ReviewInsight; light: boolean }> {
  "use cache: remote";
  cacheLife("days");

  // 여기까지 왔으면 캐시에 없어서 모델을 실제로 부르는 것이다. 오늘 이미 한 횟수로 모델을 고른다.
  const used = await calls("insight_calls_today");
  const light = insightTier(used === null ? null : used + 1) === "light";
  // 키는 서버의 환경 변수 ANTHROPIC_API_KEY에서 읽는다. 저장소에는 넣지 않는다.
  const client = new Anthropic();
  const common = {
    max_tokens: 16000,
    // 리뷰 몇십 개를 정리하는 일이라 깊이 생각할 필요가 없다
    output_config: { effort: "low" as const, format: jsonSchemaOutputFormat(INSIGHT_SCHEMA) },
    system: INSIGHT_SYSTEM,
    messages: [{ role: "user" as const, content: insightPrompt(name, kind, reviews) }],
  };
  const response = light
    ? await client.beta.messages.parse({ ...common, model: "claude-haiku-5-5" })
    : await client.beta.messages.parse({
        ...common,
        model: "claude-opus-5-5",
        // 모델이 답을 거절하면 같은 요청을 다른 모델이 이어받는다 (값싼 모델에는 이 기능이 없다)
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
      });
  if (response.stop_reason === "refusal") throw new Declined();
  const insight = readInsight(response.parsed_output);
  if (!insight) throw new Error(`unexpected output (stop_reason: ${response.stop_reason})`);
  // 분석이 끝난 것만 센다. 키가 없거나 호출이 실패한 시도는 세지 않는다.
  await calls("count_insight_call");
  return { insight, light };
}

const fail = (error: string, status: number) => Response.json({ error }, { status });

type Row = { name: string; kind: BusinessKind; reviews: { rating: number; text: string; created_at: string }[] };

/** 그 가게의 리뷰를 읽고 요약과 개선점을 돌려준다 (사장님 요약 화면) */
export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const id = (body as { businessId?: unknown } | null)?.businessId;
  if (typeof id !== "string" || !/^[\w-]{1,40}$/.test(id)) return fail("bad_request", 400);
  if (!API || !KEY) return fail("not_configured", 503);

  // 그 가게의 사업주와 총관리자만 부른다. 누가 부르는지는 DB가 로그인 토큰으로 확인한다(can_manage).
  const auth = request.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return fail("login_required", 401);
  const allowed: unknown = await fetch(`${API}/rest/v1/rpc/can_manage`, {
    method: "POST",
    headers: { apikey: KEY, Authorization: auth, "Content-Type": "application/json" },
    body: JSON.stringify({ target: id }),
  })
    .then((r) => (r.ok ? r.json() : false))
    .catch(() => false);
  if (allowed !== true) return fail("forbidden", 403);

  // 화면이 보낸 글을 받지 않고 DB에서 직접 읽는다. 그래야 이 주소가 아무 글이나 모델에 보내는 통로가 되지 않는다.
  // 리뷰가 아주 많으면 최근 100개만 읽고, 몇 개를 읽었는지 함께 돌려준다.
  const res = await fetch(`${API}/rest/v1/businesses?id=eq.${id}&select=name,kind,reviews(rating,text,created_at)&reviews.order=created_at.desc&reviews.limit=100`, {
    headers: { apikey: KEY },
  });
  if (!res.ok) return fail("upstream", 502);
  const [row] = (await res.json()) as Row[];
  if (!row) return fail("not_found", 404);
  if (row.reviews.length === 0) return fail("no_reviews", 422);

  const reviews = row.reviews.map((r) => ({ rating: r.rating, text: r.text, date: r.created_at.slice(0, 10) }));
  try {
    return Response.json({ ...(await analyze(row.name, KINDS[row.kind]?.name ?? "가게", reviews)), count: reviews.length });
  } catch (error) {
    if (error instanceof Declined) return fail("declined", 422);
    if (error instanceof Anthropic.AuthenticationError) return fail("not_configured", 503);
    if (error instanceof Anthropic.RateLimitError) return fail("busy", 429);
    if (error instanceof Anthropic.APIError) {
      console.error("review insight: Claude API error", error.status, error.message);
      return fail("upstream", 502);
    }
    // 키를 아예 넣지 않았으면 SDK가 요청을 보내기 전에 멈춘다
    if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) return fail("not_configured", 503);
    console.error("review insight failed", error);
    return fail("failed", 500);
  }
}
