import * as XLSX from "xlsx";

const normalizeHeader = (val) =>
    String(val || "")
        .trim()
        .toLowerCase()
        .replace(/[\s_-]+/g, "");

/**
 * Parses .csv, .xlsx, or .xls files into sheet names, headers, and row objects.
 */
export async function parseSpreadsheetFile(file) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "array" });
    const sheetNames = workbook.SheetNames || [];
    const sheets = {};

    for (const name of sheetNames) {
        const sheet = workbook.Sheets[name];
        const matrix = XLSX.utils.sheet_to_json(sheet, {
            header: 1,
            defval: "",
            blankrows: false
        });

        if (!matrix || matrix.length === 0) {
            sheets[name] = { headers: [], rows: [] };
            continue;
        }

        const rawHeaderRow = matrix[0] || [];
        const maxCols = matrix.reduce((max, row) => Math.max(max, row.length), rawHeaderRow.length);

        const headers = [];
        const usedNames = new Set();
        for (let c = 0; c < maxCols; c++) {
            let colName = String(rawHeaderRow[c] ?? "").trim();
            if (!colName) colName = `Column ${c + 1}`;
            if (usedNames.has(colName)) {
                colName = `${colName} (${c + 1})`;
            }
            usedNames.add(colName);
            headers.push(colName);
        }

        const rows = [];
        for (let r = 1; r < matrix.length; r++) {
            const rawRow = matrix[r] || [];
            const rowObj = {};
            let hasValue = false;
            for (let c = 0; c < headers.length; c++) {
                const cellVal = rawRow[c] !== undefined && rawRow[c] !== null ? String(rawRow[c]).trim() : "";
                if (cellVal) hasValue = true;
                rowObj[headers[c]] = cellVal;
            }
            if (hasValue) rows.push(rowObj);
        }

        sheets[name] = { headers, rows };
    }

    return {
        fileName: file.name,
        sheetNames,
        sheets
    };
}

/**
 * Auto-maps spreadsheet headers to target fields using field keys and aliases.
 */
export function autoMapColumns(headers = [], fieldDefs = []) {
    const mapping = {};
    const normalizedMap = new Map();

    headers.forEach((h) => {
        normalizedMap.set(normalizeHeader(h), h);
    });

    for (const field of fieldDefs) {
        const candidates = [field.key, field.label, ...(field.aliases || [])];
        let matched = "";
        for (const candidate of candidates) {
            const found = normalizedMap.get(normalizeHeader(candidate));
            if (found) {
                matched = found;
                break;
            }
        }
        mapping[field.key] = matched;
    }

    return mapping;
}

/**
 * Builds normalized payload objects from raw sheet rows using the user's column mapping.
 */
export function buildMappedRows(rawRows = [], mapping = {}, transformRow) {
    const mapped = [];
    for (const raw of rawRows) {
        const record = {};
        for (const [targetKey, sourceHeader] of Object.entries(mapping)) {
            record[targetKey] = sourceHeader ? String(raw[sourceHeader] ?? "").trim() : "";
        }
        const finalRow = transformRow ? transformRow(record) : record;
        if (finalRow) mapped.push(finalRow);
    }
    return mapped;
}
