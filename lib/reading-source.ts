export function formatReadingSource(source: string | null | undefined): string {
  switch (source) {
    case "web_cast": return "页面摇卦";
    case "web_entry": return "页面手动录入";
    case "import_self": return "后台导入·自摇";
    case "import_classic": return "后台导入·古籍";
    default: return "历史记录";
  }
}
