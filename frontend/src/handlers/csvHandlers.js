/**
 * Shared CSV parsing and export handlers for Leads and Email Accounts.
 */
export function exportLeadsToCsv(leads, showToast) {
    if (!leads || leads.length === 0) {
        showToast?.("No leads to export", "error");
        return;
    }

    const headers = ["Name", "Email", "Phone", "Company", "Country", "Industry", "Source", "Status", "Tags"];
    const rows = leads.map((l) => [
        l.name,
        l.email,
        l.phone || "",
        l.company || "",
        l.country || "",
        l.industry || "",
        l.source || "",
        l.status || "",
        (l.tags || []).join(";")
    ]);

    const csv = [headers, ...rows]
        .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
        .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "leads-export.csv";
    a.click();
    URL.revokeObjectURL(url);
    showToast?.("Leads exported as CSV", "success");
}

export function parseCsvLeads(text) {
    const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

    if (lines.length === 0) return [];

    const firstCols = lines[0].split(",").map((c) => c.trim().toLowerCase());
    const hasHeader = firstCols.includes("name") && firstCols.includes("email");
    const startIdx = hasHeader ? 1 : 0;

    const parsed = [];
    for (let i = startIdx; i < lines.length; i++) {
        const cols = lines[i].split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
        if (cols.length >= 2 && cols[0] && cols[1]) {
            parsed.push({
                name: cols[0],
                email: cols[1],
                phone: cols[2] || "",
                company: cols[3] || "",
                country: cols[4] || "",
                industry: cols[5] || "",
                source: cols[6]?.toLowerCase() || "website",
                status: cols[7]?.toLowerCase() || "new",
                tags: cols[8]
                    ? cols[8]
                          .split(";")
                          .map((t) => t.trim())
                          .filter(Boolean)
                          .slice(0, 5)
                    : []
            });
        }
    }
    return parsed;
}

export function parseCsvAccounts(text) {
    const lines = text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);

    if (lines.length === 0) return [];

    const firstCols = lines[0].split(",").map((c) => c.trim().toLowerCase());
    const hasHeader =
        firstCols.includes("name") &&
        firstCols.includes("email") &&
        (firstCols.includes("apppassword") ||
            firstCols.includes("app_password") ||
            firstCols.includes("app-password"));

    const startIndex = hasHeader ? 1 : 0;
    const rows = [];

    for (let i = startIndex; i < lines.length; i++) {
        const cols = lines[i].split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
        if (cols.length >= 3 && cols[0] && cols[1] && cols[2]) {
            rows.push({
                name: cols[0],
                email: cols[1],
                appPassword: cols[2],
                ...(cols[3] ? { category: cols[3].toLowerCase() } : {})
            });
        }
    }

    return rows;
}
