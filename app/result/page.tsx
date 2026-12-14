import { cookies } from "next/headers";
import Link from "next/link";

import { DeleteGuaButton } from "@/components/history/delete-gua-button";
import { BenGuaDetailContent } from "@/components/result/ben-gua-detail";
import { ChartTimeEditor } from "@/components/result/chart-time-editor";
import { YongshenDayZhiTrend } from "@/components/result/yongshen-day-zhi-trend";
import { YongshenTrendProvider } from "@/components/result/yongshen-trend-context";
import { isAdminSession, TOKEN_COOKIE, USER_ROLE_COOKIE } from "@/lib/auth-cookie";
import { formatReadingDate } from "@/lib/cast-datetime";
import { getLiuYaoDetail } from "@/lib/get-liuyao-detail";
import { formatReadingSource } from "@/lib/reading-source";

interface ResultPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

function parseMoving(mingdong: string | null | undefined): number[] {
  if (!mingdong) return [];
  return mingdong
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((n) => Number(n))
    .filter((n) => Number.isFinite(n) && n >= 1 && n <= 6);
}

async function ResultPage({ searchParams }: ResultPageProps) {
  const sp = await searchParams;
  const idParam = sp.liuyao_id;
  const liuyaoId = Array.isArray(idParam) ? idParam[0] : idParam;

  if (!liuyaoId) {
    return (
      <div className="page page--narrow"><div className="empty-state"><strong>尚未取得卦象</strong><p>请从起卦页面开始排盘。</p><Link href="/" className="button">返回起卦</Link></div>
      </div>
    );
  }

  const detail = await getLiuYaoDetail(liuyaoId);
  const cookieStore = await cookies();
  const isAdmin = isAdminSession(
    cookieStore.get(TOKEN_COOKIE)?.value,
    cookieStore.get(USER_ROLE_COOKIE)?.value
  );
  const returnTo = isAdmin ? "/admin/history" : "/history";
  const moving = parseMoving(detail.mingdong);
  const benguaGuaId = detail.bengua?.gua_id ?? "";
  const bianguaGuaId = detail.biangua?.gua_id ?? "";

  return (
    <div className="page detail-page real-detail-page">
      <nav className="detail-index" aria-label="卦例页内导航"><div className="detail-index__inner"><a className="detail-index__link" href="#pan" aria-current="true">天机六爻</a><a className="detail-index__link" href="#yongshen-hint">用神提示</a><a className="detail-index__link" href="#trend">日月趋势</a><a className="detail-index__link" href="#feedback">本卦反馈</a></div></nav>
      <YongshenTrendProvider key={liuyaoId}>
      <div className="detail-grid">
        <aside className="reading-board" aria-label="排盘结果">
          <div className="reading-board__title"><div className="reading-board__folio"><span>天机六爻</span><i>{formatReadingSource(detail.source)}</i></div>{detail.title?.trim() ? <h1 className="reading-board__question">{detail.title}</h1> : null}<div className="reading-board__meta"><span>{formatReadingDate(detail.date, detail.month, detail.day)}</span></div></div>
          <div className="pillars">{[["年柱", detail.year],[detail.date ? "月柱" : "月建", detail.month],[detail.date ? "日柱" : "日辰", detail.day],["时柱", detail.hour],["旬空", detail.xunkong]].map(([label, value]) => <div className="pillar-cell" key={label}><strong>{value ?? "—"}</strong><small>{label}</small></div>)}</div>
          <div className="real-pan" id="pan">
          {detail.bengua ? (
            <BenGuaDetailContent
              liuyaoId={String(liuyaoId)}
              detail={detail}
              moving={moving}
              benguaGuaId={benguaGuaId}
              bianguaGuaId={bianguaGuaId}
            />
          ) : <div className="empty-state"><strong>排盘数据尚未返回</strong></div>}
          </div>
          <div className="board-foot"><span>动爻：{moving.length ? moving.join("、") : "无"}</span></div>
          {isAdmin && <ChartTimeEditor id={liuyaoId} timing={detail} />}
        </aside>
        <article className="detail-content real-detail-notes">
          <div id="yongshen-hint-slot" />
          <YongshenDayZhiTrend liuyaoId={String(liuyaoId)} />
          <div id="yongshen-feedback-slot" />
          <div className="feedback-actions"><Link href="/history" className="button">返回排盘记录</Link><Link href="/" className="button button--outline">再起一卦</Link><DeleteGuaButton
              id={liuyaoId}
              title={detail.title}
              loginNext={`/result?liuyao_id=${encodeURIComponent(liuyaoId)}`}
              returnTo={returnTo}
            /></div>
        </article>
      </div>
      </YongshenTrendProvider>
    </div>
  );
}

export default ResultPage;
