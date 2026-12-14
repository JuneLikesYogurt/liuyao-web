import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { ReadingImportForm } from "@/components/history/reading-import-form";
import { isAdminSession, TOKEN_COOKIE, USER_ROLE_COOKIE } from "@/lib/auth-cookie";

export default async function ImportReadingsPage() {
  const session = await cookies();
  if (!isAdminSession(session.get(TOKEN_COOKIE)?.value, session.get(USER_ROLE_COOKIE)?.value)) {
    redirect("/history");
  }
  return <ReadingImportForm />;
}
