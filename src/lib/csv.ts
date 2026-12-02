export function encodeCsv(rows: (number | string)[][]) {
  return (
    "\uFEFF" +
    rows
      .map((row) =>
        row
          .map((v) => {
            const s =
              typeof v === "string" && /^[=+@-]/.test(v) ? "'" + v : String(v);
            return '"' + s.replaceAll('"', '""') + '"';
          })
          .join(","),
      )
      .join("\r\n")
  );
}
export function download(
  name: string,
  head: string[],
  rows: (number | string)[][],
) {
  const a = document.createElement("a"),
    url = URL.createObjectURL(
      new Blob([encodeCsv([head, ...rows])], {
        type: "text/csv;charset=utf-8",
      }),
    );
  a.href = url;
  a.download = name + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function parseCsv(src: string) {
  const text = src.replace(/^\uFEFF/, "");
  const first = text.split(/\r?\n/)[0];
  const sep =
    (first.match(/;/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0)
      ? ";"
      : ",";
  const result: string[][] = [];
  let row: string[] = [],
    v = "",
    q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (q && text[i + 1] === '"') {
        v += '"';
        i++;
      } else q = !q;
    } else if (c === sep && !q) {
      row.push(v.trim());
      v = "";
    } else if (!q && (c === "\n" || c === "\r")) {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(v.trim());
      if (row.some(Boolean)) result.push(row);
      row = [];
      v = "";
    } else v += c;
  }
  if (q) throw Error("Invalid quoted field");
  row.push(v.trim());
  if (row.some(Boolean)) result.push(row);
  return result;
}
