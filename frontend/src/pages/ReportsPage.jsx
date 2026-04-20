import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Download, ChevronDown, ChevronRight } from 'lucide-react'
import { workShiftApi, employeeApi, assignmentApi } from '../services/api'
import { downloadCsv, downloadPdf, calcDurationMinutes, formatMinutes } from '../utils/reportUtils'

const today = new Date()

// Valores por defecto para el filtro de turnos: desde el primer día del mes hasta el último día del mes
const DEFAULT_FROM = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().slice(0, 10)
const DEFAULT_TO   = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().slice(0, 10)

// Mapeo de días para mostrar en los reportes: 1=Lu, 2=Ma, 3=Mi, 4=Ju, 5=Vi, 6=Sá, 7=Do
const DAYS_LABELS = { 1: 'Lu', 2: 'Ma', 3: 'Mi', 4: 'Ju', 5: 'Vi', 6: 'Sá', 7: 'Do' }

// Función para formatear la hora en formato HH:mm, manejando tanto strings como objetos Date
function fmtTime(t) {
  if (!t) return ''
  return typeof t === 'string' ? t.substring(0, 5) : String(t)
}

// Componente para mostrar una tabla de vista previa con un número limitado de filas y un mensaje indicando si hay más registros
function PreviewTable({ headers, rows }) {
  const preview = rows.slice(0, 8)
  return (
    <div>
      <table className="table table-sm mb-1">
        <thead>
          <tr>{headers.map(h => <th key={h} className="small">{h}</th>)}</tr>
        </thead>
        <tbody>
          {preview.map((r, i) => (
            <tr key={i}>{r.map((c, j) => <td key={j} className="small">{c}</td>)}</tr>
          ))}
        </tbody>
      </table>
      {rows.length > 8 && (
        <p className="text-body-secondary small mb-0">… y {rows.length - 8} registros más</p>
      )}
    </div>
  )
}

// Componente para mostrar los botones de exportación a CSV y PDF, deshabilitados si no hay datos
function ExportButtons({ disabled, onCsv, onPdf }) {
  return (
    <div className="d-flex gap-2 mt-3">
      <button className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-2"
        onClick={onCsv} disabled={disabled}>
        <Download size={13} /> CSV
      </button>
      <button className="btn btn-outline-primary btn-sm d-flex align-items-center gap-2"
        onClick={onPdf} disabled={disabled}>
        <Download size={13} /> PDF
      </button>
    </div>
  )
}

// Componente para mostrar una sección colapsable con un título y un icono de flecha que indica si está abierta o cerrada
function CollapseCard({ title, open, onToggle, children }) {
  return (
    <div className="card mb-3">
      <div
        className="card-header fw-semibold d-flex align-items-center gap-2"
        style={{ cursor: 'pointer', userSelect: 'none' }}
        onClick={onToggle}
      >
        {open ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
        {title}
      </div>
      {open && <div className="card-body">{children}</div>}
    </div>
  )
}

// Página principal para visualizar y exportar reportes del sistema, incluyendo turnos, horas por empleado, asignaciones y catálogo de empleados
export default function ReportsPage() {
  const [shiftsFilter, setShiftsFilter] = useState({ from: DEFAULT_FROM, to: DEFAULT_TO, employeeId: '' })
  const [applied, setApplied] = useState(null)
  const [open, setOpen] = useState({ s1: true, s2: true, s3: false, s4: false })
  const toggle = (key) => setOpen(o => ({ ...o, [key]: !o[key] }))

  // Carga la lista de empleados, asignaciones y turnos desde la API utilizando React Query
  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: employeeApi.getAll })
  const { data: assignments = [] } = useQuery({ queryKey: ['assignments'], queryFn: assignmentApi.getAll })

  const { data: shifts = [], isFetching: shiftsLoading } = useQuery({
    queryKey: ['report-shifts', applied?.from, applied?.to, applied?.employeeId],
    queryFn: () => workShiftApi.getByRange(applied.from, applied.to, applied.employeeId || undefined),
    enabled: !!(applied?.from && applied?.to),
  })

  // Turnos del período seleccionado, con formato para mostrar en la tabla y exportar a CSV/PDF
  const shiftsHeaders = ['Fecha', 'Empleado', 'Inicio', 'Fin', 'Duración', 'Tipo']
  const shiftsRows = shifts.map(s => [
    s.date,
    s.employeeName,
    fmtTime(s.startTime),
    fmtTime(s.endTime),
    formatMinutes(calcDurationMinutes(s.startTime, s.endTime)),
    s.isManual ? 'Manual' : 'Automático',
  ])

  // Resumen de horas por empleado, calculado a partir de los turnos cargados en la sección anterior, con formato para mostrar en la tabla y exportar a CSV/PDF
  const hoursMap = {}
  shifts.forEach(s => {
    if (!hoursMap[s.employeeName]) hoursMap[s.employeeName] = { count: 0, minutes: 0 }
    hoursMap[s.employeeName].count++
    hoursMap[s.employeeName].minutes += calcDurationMinutes(s.startTime, s.endTime)
  })
  const hoursHeaders = ['Empleado', 'Nº Turnos', 'Total Horas']
  const hoursRows = Object.entries(hoursMap)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([name, { count, minutes }]) => [name, String(count), formatMinutes(minutes)])

  // Asignaciones vigentes, con formato para mostrar en la tabla y exportar a CSV/PDF, incluyendo el nombre del empleado, el turno asignado, los días de la semana y las fechas de inicio y fin de la asignación
  const assignHeaders = ['Empleado', 'Turno', 'Días', 'Inicio', 'Fin']
  const assignRows = assignments.map(a => [
    a.employeeName,
    a.shiftName,
    (a.daysOfWeek || []).map(d => DAYS_LABELS[d]).join(', '),
    a.startDate,
    a.endDate || 'Indefinido',
  ])

  // Catalogo de empleados, con formato para mostrar en la tabla y exportar a CSV/PDF, incluyendo el código, nombre y estado de cada empleado
  const empHeaders = ['Código', 'Nombre', 'Estado']
  const empRows = employees.map(e => [e.code, e.name, e.active ? 'Activo' : 'Inactivo'])

  const applyShiftsFilter = (e) => {
    e.preventDefault()
    setApplied({ ...shiftsFilter })
  }

  return (
    <div className="container-fluid p-4">
      <div className="mb-4">
        <h1 className="h3 fw-bold mb-1">Reportes</h1>
        <p className="text-body-secondary mb-0 small">Exporta datos del sistema en CSV o PDF</p>
      </div>

      {/* ── 1. Turnos del Período ── */}
      <CollapseCard title="1. Turnos del Período" open={open.s1} onToggle={() => toggle('s1')}>
        <>
          <form onSubmit={applyShiftsFilter} className="row g-3 align-items-end mb-3">
            <div className="col-md-3">
              <label className="form-label small mb-1">Desde</label>
              <input type="date" className="form-control form-control-sm" value={shiftsFilter.from}
                onChange={e => setShiftsFilter(f => ({ ...f, from: e.target.value }))} required />
            </div>
            <div className="col-md-3">
              <label className="form-label small mb-1">Hasta</label>
              <input type="date" className="form-control form-control-sm" value={shiftsFilter.to}
                onChange={e => setShiftsFilter(f => ({ ...f, to: e.target.value }))} required />
            </div>
            <div className="col-md-4">
              <label className="form-label small mb-1">Empleado</label>
              <select className="form-select form-select-sm" value={shiftsFilter.employeeId}
                onChange={e => setShiftsFilter(f => ({ ...f, employeeId: e.target.value }))}>
                <option value="">Todos</option>
                {employees.filter(e => e.active).map(e => (
                  <option key={e.id} value={e.id}>{e.name}</option>
                ))}
              </select>
            </div>
            <div className="col-md-2">
              <button type="submit" className="btn btn-primary btn-sm w-100" disabled={shiftsLoading}>
                {shiftsLoading ? 'Cargando…' : 'Cargar'}
              </button>
            </div>
          </form>
          {applied && !shiftsLoading && shifts.length === 0 && (
            <p className="text-body-secondary small">No hay turnos en el período seleccionado.</p>
          )}
          {shifts.length > 0 && <PreviewTable headers={shiftsHeaders} rows={shiftsRows} />}
          <ExportButtons
            disabled={!shifts.length}
            onCsv={() => downloadCsv(`turnos_${applied.from}_${applied.to}.csv`, shiftsHeaders, shiftsRows)}
            onPdf={() => downloadPdf(`turnos_${applied.from}_${applied.to}.pdf`,
              `Turnos del Período: ${applied.from} – ${applied.to}`, shiftsHeaders, shiftsRows)}
          />
        </>
      </CollapseCard>

      {/* ── 2. Resumen de Horas ── */}
      <CollapseCard title="2. Resumen de Horas por Empleado" open={open.s2} onToggle={() => toggle('s2')}>
        <>
          <p className="text-body-secondary small mb-3">
            Calculado a partir de los turnos cargados en la sección anterior.
          </p>
          {applied && !shiftsLoading && hoursRows.length === 0 && (
            <p className="text-body-secondary small">No hay datos.</p>
          )}
          {hoursRows.length > 0 && <PreviewTable headers={hoursHeaders} rows={hoursRows} />}
          <ExportButtons
            disabled={!hoursRows.length}
            onCsv={() => downloadCsv('horas_empleados.csv', hoursHeaders, hoursRows)}
            onPdf={() => downloadPdf('horas_empleados.pdf',
              `Resumen de Horas: ${applied?.from} – ${applied?.to}`, hoursHeaders, hoursRows)}
          />
        </>
      </CollapseCard>

      {/* ── 3. Asignaciones Vigentes ── */}
      <CollapseCard title="3. Asignaciones Vigentes" open={open.s3} onToggle={() => toggle('s3')}>
        <>
          {assignRows.length === 0
            ? <p className="text-body-secondary small">No hay asignaciones registradas.</p>
            : <PreviewTable headers={assignHeaders} rows={assignRows} />
          }
          <ExportButtons
            disabled={!assignRows.length}
            onCsv={() => downloadCsv('asignaciones.csv', assignHeaders, assignRows)}
            onPdf={() => downloadPdf('asignaciones.pdf', 'Asignaciones Vigentes', assignHeaders, assignRows)}
          />
        </>
      </CollapseCard>

      {/* ── 4. Catálogo de Empleados ── */}
      <CollapseCard title="4. Catálogo de Empleados" open={open.s4} onToggle={() => toggle('s4')}>
        <>
          {empRows.length === 0
            ? <p className="text-body-secondary small">No hay empleados registrados.</p>
            : <PreviewTable headers={empHeaders} rows={empRows} />
          }
          <ExportButtons
            disabled={!empRows.length}
            onCsv={() => downloadCsv('empleados.csv', empHeaders, empRows)}
            onPdf={() => downloadPdf('empleados.pdf', 'Catálogo de Empleados', empHeaders, empRows)}
          />
        </>
      </CollapseCard>
    </div>
  )
}
