import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

// Función para escapar valores de celdas en CSV, manejando comas, comillas y saltos de línea según las reglas de formato CSV
function escapeCell(v) {
  const s = String(v ?? '')
  return s.includes(',') || s.includes('"') || s.includes('\n')
    ? `"${s.replace(/"/g, '""')}"`
    : s
}

// Función para descargar un archivo CSV generado a partir de un título, encabezados y filas de datos, creando un blob con codificación UTF-8 y usando un enlace temporal para iniciar la descarga
export function downloadCsv(filename, headers, rows) {
  const lines = [headers, ...rows].map(r => r.map(escapeCell).join(','))
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

// Función para descargar un archivo PDF generado a partir de un título, encabezados y filas de datos, usando jsPDF y autoTable para formatear el contenido y guardando el archivo con el nombre especificado
export function downloadPdf(filename, title, headers, rows) {
  const doc = new jsPDF()
  doc.setFontSize(14)
  doc.text(title, 14, 16)
  autoTable(doc, {
    head: [headers],
    body: rows,
    startY: 22,
    styles: { fontSize: 8 },
    headStyles: { fillColor: [79, 124, 255] },
  })
  doc.save(filename)
}

// Función para calcular la duración en minutos entre dos horas dadas en formato "HH:mm", considerando casos donde la hora de fin es menor que la hora de inicio (cruce de medianoche)
export function calcDurationMinutes(startTime, endTime) {
  if (!startTime || !endTime) return 0
  const [sh, sm] = String(startTime).substring(0, 5).split(':').map(Number)
  const [eh, em] = String(endTime).substring(0, 5).split(':').map(Number)
  let mins = (eh * 60 + em) - (sh * 60 + sm)
  if (mins < 0) mins += 1440
  return mins
}

// Función para formatear una duración dada en minutos a un formato legible de horas y minutos, omitiendo los minutos si son cero
export function formatMinutes(mins) {
  if (!mins) return '0h'
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return m > 0 ? `${h}h ${m}m` : `${h}h`
}
