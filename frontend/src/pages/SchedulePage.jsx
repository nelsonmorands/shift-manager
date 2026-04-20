import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, Zap, Plus, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import dayjs from 'dayjs'
import 'dayjs/locale/es'
import { workShiftApi, employeeApi } from '../services/api'

// Configura dayjs para usar el idioma español y que la semana inicie en lunes
dayjs.locale('es')

// Etiquetas de los días de la semana para el encabezado del calendario
const DAY_LABELS = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do']

// Función para formatear horas en formato HH:mm
function fmtTime(t) {
  if (!t) return ''
  return typeof t === 'string' ? t.substring(0, 5) : String(t)
}

// Página principal para gestionar el calendario de turnos, con vista mensual, generación automática y edición manual de turnos
export default function SchedulePage() {
  // React Query client para manejo de caché y estado global
  const qc = useQueryClient()
  const today = dayjs()
  const [currentMonth, setCurrentMonth] = useState(today.startOf('month'))
  const [filterEmp, setFilterEmp] = useState('')
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState({ employeeId: '', date: '', startTime: '', endTime: '' })

  const from = currentMonth.format('YYYY-MM-DD')
  const to   = currentMonth.endOf('month').format('YYYY-MM-DD')

  // Carga los turnos dentro del rango de fechas del mes actual, filtrados por empleado si se selecciona alguno
  const { data: shifts = [] } = useQuery({
    queryKey: ['workShifts', from, to, filterEmp],
    queryFn: () => workShiftApi.getByRange(from, to, filterEmp || undefined),
  })

  // Carga la lista de empleados activos para mostrar en el filtro y en el formulario de creación/edición de turnos
  const { data: employees = [] } = useQuery({ queryKey: ['employees-active'], queryFn: employeeApi.getAllActive })

  // Función para invalidar la caché de turnos después de crear, actualizar o eliminar
  const invalidate = () => qc.invalidateQueries({ queryKey: ['workShifts'] })

  // Mutación para generar turnos automáticamente a partir de las asignaciones, con manejo de éxito y error
  const generateMut = useMutation({
    mutationFn: (req) => workShiftApi.generate(req),
    onSuccess: (data) => { toast.success(`${data.length} turnos generados`); invalidate() },
  })

  // Mutaciones para crear, actualizar y eliminar turnos manuales con manejo de éxito y error
  const createMut = useMutation({ mutationFn: workShiftApi.createManual, onSuccess: () => { toast.success('Turno creado'); invalidate(); closeModal() } })
  const updateMut = useMutation({ mutationFn: ({ id, dto }) => workShiftApi.update(id, dto), onSuccess: () => { toast.success('Turno actualizado'); invalidate(); closeModal() } })
  const deleteMut = useMutation({ mutationFn: workShiftApi.delete, onSuccess: () => { toast.success('Turno eliminado'); invalidate() } })

  const closeModal = () => setModal(null)

  // Maneja el clic en el botón de generar turnos, construyendo la solicitud con el rango de fechas y el filtro de empleado si se aplica
  const handleGenerate = () => {
    const req = { fromDate: from, toDate: to }
    if (filterEmp) req.employeeId = Number(filterEmp)
    generateMut.mutate(req)
  }

  // Maneja el envío del formulario para crear o actualizar turnos, validando que la hora de fin sea mayor que la hora de inicio
  const handleSubmit = (e) => {
    e.preventDefault()
    if (form.startTime && form.endTime && form.endTime <= form.startTime) {
      toast.error('La hora de fin debe ser mayor que la hora de inicio')
      return
    }
    const dto = { ...form, employeeId: Number(form.employeeId) }
    if (modal.mode === 'create') createMut.mutate(dto)
    else updateMut.mutate({ id: modal.id, dto })
  }

  // Construye la matriz de días para mostrar en el calendario, asegurándose de incluir días del mes anterior y siguiente para completar las semanas
  const firstDay = currentMonth.startOf('month')
  const lastDay  = currentMonth.endOf('month')
  const calStart = firstDay.day() === 0
    ? firstDay.subtract(6, 'day')
    : firstDay.subtract(firstDay.day() - 1, 'day')

  const days = []
  let cursor = calStart
  // Agrega días al calendario hasta completar las semanas, limitando a un máximo de 7 semanas para evitar casos extremos
  while (cursor.isBefore(lastDay.endOf('week').add(1, 'day')) || days.length % 7 !== 0) {
    days.push(cursor)
    cursor = cursor.add(1, 'day')
    if (days.length >= 49) break
  }
  while (days.length % 7 !== 0) {
    days.push(cursor)
    cursor = cursor.add(1, 'day')
  }
  
  // Agrupa los turnos por fecha para facilitar su renderizado en el calendario
  const shiftsByDate = {}
  shifts.forEach(s => {
    if (!shiftsByDate[s.date]) shiftsByDate[s.date] = []
    shiftsByDate[s.date].push(s)
  })

  return (
    <div className="container-fluid p-4">
      <div className="d-flex justify-content-between align-items-start mb-4">
        <div>
          <h1 className="h3 fw-bold mb-1">Calendario de Turnos</h1>
          <p className="text-body-secondary mb-0 small">Vista mensual de turnos generados y manuales</p>
        </div>
        <div className="d-flex gap-2">
          <button className="btn btn-outline-secondary d-flex align-items-center gap-2"
            onClick={() => setModal({ mode: 'create' })}>
            <Plus size={15} /> Manual
          </button>
          <button className="btn btn-primary d-flex align-items-center gap-2"
            onClick={handleGenerate} disabled={generateMut.isPending}>
            <Zap size={15} /> {generateMut.isPending ? 'Generando...' : 'Generar turnos'}
          </button>
        </div>
      </div>

      {/* Month navigation + filter */}
      <div className="d-flex align-items-center gap-3 mb-3">
        <button className="btn btn-lg btn-outline-secondary"
          onClick={() => setCurrentMonth(m => m.subtract(1, 'month'))}>
          <ChevronLeft size={15} />
        </button>
        <span className="fw-semibold text-capitalize" style={{ minWidth: 160, textAlign: 'center' }}>
          {currentMonth.format('MMMM YYYY')}
        </span>
        <button className="btn btn-lg btn-outline-secondary"
          onClick={() => setCurrentMonth(m => m.add(1, 'month'))}>
          <ChevronRight size={15} />
        </button>
        <select className="form-select form-select-sm ms-auto" style={{ maxWidth: 220 }}
          value={filterEmp} onChange={e => setFilterEmp(e.target.value)}>
          <option value="">Todos los empleados</option>
          {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
        </select>
      </div>

      {/* Calendar */}
      <div className="card overflow-hidden">
        <div className="calendar-header">
          {DAY_LABELS.map(d => (
            <div key={d} className="calendar-day-header text-uppercase text-body-secondary fw-bold small">
              {d}
            </div>
          ))}
        </div>
        <div className="calendar-grid">
          {days.map((day, i) => {
            const dateStr = day.format('YYYY-MM-DD')
            const isCurrentMonth = day.month() === currentMonth.month()
            const isToday = day.isSame(today, 'day')
            const dayShifts = shiftsByDate[dateStr] || []

            return (
              <div key={i}
                className={`calendar-cell ${isToday ? 'calendar-cell-today' : ''} ${!isCurrentMonth ? 'opacity-25' : ''}`}
                style={{
                  borderRight: (i + 1) % 7 !== 0 ? '1px solid var(--bs-border-color)' : 'none',
                  borderBottom: i < days.length - 7 ? '1px solid var(--bs-border-color)' : 'none',
                }}
              >
                <div className="mb-1">
                  <span className={`calendar-day-number ${isToday ? 'bg-primary text-white rounded-circle' : ''}`}>
                    {day.date()}
                  </span>
                </div>
                {dayShifts.map(s => (
                  <div key={s.id}
                    className={`shift-chip ${s.isManual ? 'shift-chip-manual' : 'shift-chip-auto'}`}
                    onClick={() => {
                      setForm({ employeeId: s.employeeId, date: s.date, startTime: fmtTime(s.startTime), endTime: fmtTime(s.endTime) })
                      setModal({ mode: 'edit', id: s.id })
                    }}
                  >
                    <div className="fw-semibold text-truncate" style={{ fontSize: 10 }}>
                      {s.employeeName?.split(' ')[0]}
                    </div>
                    <div className="text-body-secondary" style={{ fontSize: 10 }}>
                      {fmtTime(s.startTime)}–{fmtTime(s.endTime)}
                    </div>
                  </div>
                ))}
              </div>
            )
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="d-flex gap-3 mt-2 small text-body-secondary">
        <span className="d-flex align-items-center gap-2">
          <span className="shift-chip-auto d-inline-block rounded-1" style={{ width: 12, height: 12 }} />
          Generado automáticamente
        </span>
        <span className="d-flex align-items-center gap-2">
          <span className="shift-chip-manual d-inline-block rounded-1" style={{ width: 12, height: 12 }} />
          Ingresado manualmente
        </span>
      </div>

      {/* Modal */}
      {modal && (
        <>
          <div className="modal-backdrop fade show" />
          <div className="modal fade show d-block" tabIndex="-1" onClick={closeModal}>
            <div className="modal-dialog" onClick={e => e.stopPropagation()}>
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">{modal.mode === 'create' ? 'Turno manual' : 'Editar turno'}</h5>
                  <div className="d-flex align-items-center gap-2 ms-auto">
                    {modal.mode === 'edit' && (
                      <button className="btn btn-lg btn-danger"
                        onClick={() => { if (confirm('¿Eliminar este turno?')) { deleteMut.mutate(modal.id); closeModal() } }}>
                        <Trash2 size={13} />
                      </button>
                    )}
                    <button type="button" className="btn-close" onClick={closeModal} />
                  </div>
                </div>
                <form onSubmit={handleSubmit}>
                  <div className="modal-body">
                    {modal.mode === 'create' && (
                      <div className="mb-3">
                        <label className="form-label">Empleado</label>
                        <select className="form-select" value={form.employeeId}
                          onChange={e => setForm({ ...form, employeeId: e.target.value })} required>
                          <option value="">Seleccionar empleado...</option>
                          {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                        </select>
                      </div>
                    )}
                    <div className="mb-3">
                      <label className="form-label">Fecha</label>
                      <input type="date" className="form-control" value={form.date}
                        onChange={e => setForm({ ...form, date: e.target.value })}
                        required readOnly={modal.mode === 'edit'} />
                    </div>
                    <div className="row g-3">
                      <div className="col-6">
                        <label className="form-label">Hora inicio</label>
                        <input type="time" className="form-control" value={form.startTime}
                          onChange={e => setForm({ ...form, startTime: e.target.value })} required />
                      </div>
                      <div className="col-6">
                        <label className="form-label">Hora fin</label>
                        <input type="time" className="form-control" value={form.endTime}
                          onChange={e => setForm({ ...form, endTime: e.target.value })} required />
                      </div>
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancelar</button>
                    <button type="submit" className="btn btn-primary"
                      disabled={createMut.isPending || updateMut.isPending}>
                      {modal.mode === 'create' ? 'Crear turno' : 'Guardar'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
