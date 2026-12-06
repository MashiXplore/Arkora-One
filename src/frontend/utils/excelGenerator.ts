// src/frontend/utils/excelGenerator.ts
// Utilidad profesional para exportar datos a Excel (.csv UTF-8 con BOM o .xls HTML Table)
// Permite abrir directamente en Microsoft Excel preservando caracteres especiales y tildes en español
// Skill: modern-web-guidance, react-modernization

export interface ExcelColumn<T = Record<string, unknown>> {
  header: string;
  key: string;
  transform?: (value: unknown, row: T) => string | number;
}

/**
 * Exporta un arreglo de objetos a un archivo CSV estructurado con BOM UTF-8
 */
export function exportToCsv<T extends Record<string, unknown>>(
  filename: string,
  columns: ExcelColumn<T>[],
  data: T[]
): void {
  const sanitizeCell = (val: unknown): string => {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const headersLine = columns.map((col) => sanitizeCell(col.header)).join(';');
  const dataLines = data.map((row) =>
    columns
      .map((col) => {
        const rawVal = row[col.key];
        const finalVal = col.transform ? col.transform(rawVal, row) : rawVal;
        return sanitizeCell(finalVal);
      })
      .join(';')
  );

  const csvContent = '\uFEFF' + [headersLine, ...dataLines].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Exporta un arreglo a un archivo .xls nativo mediante tabla XML/HTML enriquecida
 */
export function exportToExcelTable<T extends Record<string, unknown>>(
  filename: string,
  sheetTitle: string,
  columns: ExcelColumn<T>[],
  data: T[],
  extraInfo?: { subtitle?: string; date?: string; institution?: string }
): void {
  const headersHtml = columns
    .map(
      (c) =>
        `<th style="background-color: #1e3a8a; color: #ffffff; font-weight: bold; padding: 8px; border: 1px solid #cbd5e1; text-align: left;">${c.header}</th>`
    )
    .join('');

  const rowsHtml = data
    .map((row, idx) => {
      const bg = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
      const cells = columns
        .map((col) => {
          const rawVal = row[col.key];
          const finalVal = col.transform ? col.transform(rawVal, row) : rawVal ?? '';
          return `<td style="padding: 6px 8px; border: 1px solid #cbd5e1; font-size: 11px;">${finalVal}</td>`;
        })
        .join('');
      return `<tr style="background-color: ${bg};">${cells}</tr>`;
    })
    .join('');

  const excelHtml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>${sheetTitle.slice(0, 31)}</x:Name>
              <x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/plain; charset=UTF-8"/>
    </head>
    <body style="font-family: Arial, sans-serif;">
      ${
        extraInfo?.institution
          ? `<h2 style="color: #0f172a; margin: 0 0 4px 0;">${extraInfo.institution}</h2>`
          : ''
      }
      <h3 style="color: #1e40af; margin: 0 0 4px 0;">${sheetTitle}</h3>
      ${
        extraInfo?.subtitle
          ? `<p style="color: #64748b; font-size: 12px; margin: 0 0 12px 0;">${extraInfo.subtitle} - Generado el: ${
              extraInfo.date || new Date().toLocaleString('es-BO')
            }</p>`
          : ''
      }
      <table style="border-collapse: collapse; width: 100%;">
        <thead>
          <tr>${headersHtml}</tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    </body>
    </html>
  `;

  const blob = new Blob([excelHtml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.xls') ? filename : `${filename}.xls`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
