import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, Filter, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { workShiftApi, employeeApi } from '../services/api'

// Estructura del formulario para crear/editar turnos de trabajo

function fmtTime(t) {
  if (!t) return ''
  return typeof t === 'string' ? t.substring(0, 5) : String(t)
}

const today = new Date()
const DEFAULT_FROM = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().slice(0, 10)
const DEFAULT_TO   = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().slice(0, 10)

const EMPTY_FILTERS = { employeeId: '', from: DEFAULT_FROM, to: DEFAULT_TO, type: 'all' }
const EMPTY_FORM    = { employeeId: '', date: '', startTime: '', endTime: '' }

// Componente para checkbox con estado indeterminado, usado para seleccionar/deseleccionar todos los turnos
function IndeterminateCheckbox({ checked, indeterminate, onChange }) {
  const ref = useRef(null)
  if (ref.current) ref.current.indeterminate = indeterminate
  return <input type="checkbox" className="form-check-input" ref={ref} checked={checked} onChange={onChange} />
}

// Página principal para gestionar los turnos de trabajo con filtros avanzados y acciones masivas
export default function WorkShiftsPage() {
  const qc = useQueryClient()
  const [filters, setFilters]   = useState(EMPTY_FILTERS)
  const [applied, setApplied]   = useState(null)
  const [selected, setSelected] = useState(new Set())
  const [modal, setModal]       = useState(null)
  const [form, setForm]         = useState(EMPTY_FORM)

  // Carga las asignaciones, empleados activos y plantillas de turno desde la API
  const { data: employees = [] } = useQuery({ queryKey: ['employees-active'], queryFn: employeeApi.getAllActive })

  // Carga los turnos de trabajo según los filtros aplicados, deshabilitando la consulta hasta que se apliquen los filtros por primera vez
  const { data: allShifts = [], isLoading } = useQuery({
    queryKey: ['workShifts', applied?.from, applied?.to, applied?.employeeId],
    queryFn: () => workShiftApi.getByRange(applied.from, applied.to, applied.employeeId || undefined),
    enabled: !!(applied?.from && applied?.to),
  })

  // Filtra los turnos según el tipo seleccionado (manual, automático o todos) después de aplicar los filtros de fecha y empleado
  const shifts = !applied ? [] : applied.type === 'manual'
    ? allShifts.filter(s => s.isManual)
    : applied.type === 'auto'
    ? allShifts.filter(s => !s.isManual)
    : allShifts

  // Función para invalidar la caché de turnos después de crear, actualizar o eliminar, forzando su recarga desde la API con los filtros aplicados
  const invalidate = () => qc.invalidateQueries({ queryKey: ['workShifts'] })

  // Mutaciones para crear, actualizar y eliminar turnos de trabajo con manejo de éxito y error, usando la API correspondiente para cada acción
  const createMut = useMutation({
    mutationFn: workShiftApi.createManual,
    onSuccess: () => { toast.success('Turno creado'); invalidate(); closeModal() },
  })
  const updateMut = useMutation({
    mutationFn: ({ id, dto }) => workShiftApi.update(id, dto),
    onSuccess: () => { toast.success('Turno actualizado'); invalidate(); closeModal() },
  })
  const deleteMut = useMutation({
    mutationFn: workShiftApi.delete,
    onSuccess: () => { toast.success('Turno eliminado'); setSelected(s => { const n = new Set(s); return n }); invalidate() },
  })
  // Mutación para eliminar múltiples turnos seleccionados a la vez, mostrando una confirmación antes de proceder
  const bulkDeleteMut = useMutation({
    mutationFn: (ids) => Promise.all(ids.map(id => workShiftApi.delete(id))),
    onSuccess: (_, ids) => { toast.success(`${ids.length} turno(s) eliminados`); setSelected(new Set()); invalidate() },
  })

  // Función para aplicar los filtros seleccionados, guardándolos en el estado "applied" para activar la consulta de turnos y reiniciando la selección
  const applyFilters = (e) => {
    e.preventDefault()
    setApplied({ ...filters })
    setSelected(new Set())
  }

  // Función para limpiar los filtros y volver al estado inicial, también reiniciando la selección y desactivando la consulta de turnos hasta que se apliquen nuevos filtros
  const clearFilters = () => {
    setFilters(EMPTY_FILTERS)
    setApplied(null)
    setSelected(new Set())
  }

  // Función para seleccionar o deseleccionar un turno individualmente, actualizando el estado "selected" que contiene los IDs de los turnos seleccionados
  const toggleSelect = (id) => setSelected(prev => {
    const next = new Set(prev)
    next.has(id) ? next.delete(id) : next.add(id)
    return next
  })

  // Función para seleccionar o deseleccionar todos los turnos mostrados, comparando el tamaño del conjunto de seleccionados con la cantidad total de turnos para determinar si se deben seleccionar todos o ninguno
  const toggleAll = () =>
    setSelected(selected.size === shifts.length ? new Set() : new Set(shifts.map(s => s.id)))

  const closeModal = () => setModal(null)

  // Abre el modal para crear un nuevo turno manual, reseteando el formulario a su estado vacío
  const openCreate = () => { setForm(EMPTY_FORM); setModal({ mode: 'create' }) }
  const openEdit   = (s) => {
    setForm({ employeeId: s.employeeId, date: s.date, startTime: fmtTime(s.startTime), endTime: fmtTime(s.endTime) })
    setModal({ mode: 'edit', id: s.id })
  }

  // Maneja el envío del formulario para crear o actualizar turnos de trabajo, validando que la hora de fin sea mayor que la hora de inicio y formateando los datos antes de enviarlos a la API
  const handleSubmit = (e) => {
    e.preventDefault()
    if (form.startTime && form.endTime && form.endTime <= form.startTime) {
      toast.error('La hora de fin debe ser mayor que la hora de inicio')
      return
    }
    // Prepara el objeto DTO con los datos del formulario, convirtiendo los IDs a números y manejando el caso de fecha de fin vacía para permitir turnos sin fecha de fin definida
    const dto = { ...form, employeeId: Number(form.employeeId) }
    if (modal.mode === 'create') createMut.mutate(dto)
    else updateMut.mutate({ id: modal.id, dto })
  }

  // Variables para determinar si todos o algunos turnos están seleccionados, usadas para el estado del checkbox de selección global
  const allSelected  = shifts.length > 0 && selected.size === shifts.length
  const someSelected = selected.size > 0 && !allSelected

  return (
    <div className="container-fluid p-4">
      <div className="d-flex justify-content-between align-items-start mb-4">
        <div>
          <h1 className="h3 fw-bold mb-1">Turnos de Trabajo</h1>
          <p className="text-body-secondary mb-0 small">Consulta y administra turnos con filtros avanzados</p>
        </div>
        <button className="btn btn-primary d-flex align-items-center gap-2" onClick={openCreate}>
          <Plus size={15} /> Nuevo turno
        </button>
      </div>

      {/* Filters */}
      <div className="card mb-3">
        <div className="card-body py-3">
          <form onSubmit={applyFilters}>
            <div className="row g-3 align-items-end">
              <div className="col-md-3">
                <label className="form-label small mb-1">Empleado</label>
                <select className="form-select" value={filters.employeeId}
                  onChange={e => setFilters({ ...filters, employeeId: e.target.value })}>
                  <option value="">Todos</option>
                  {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                </select>
              </div>
              <div className="col-md-2">
                <label className="form-label small mb-1">Desde</label>
                <input type="date" className="form-control" value={filters.from}
                  onChange={e => setFilters({ ...filters, from: e.target.value })} required />
              </div>
              <div className="col-md-2">
                <label className="form-label small mb-1">Hasta</label>
                <input type="date" className="form-control" value={filters.to}
                  onChange={e => setFilters({ ...filters, to: e.target.value })} required />
              </div>
              <div className="col-md-2">
                <label className="form-label small mb-1">Tipo</label>
                <select className="form-select" value={filters.type}
                  onChange={e => setFilters({ ...filters, type: e.target.value })}>
                  <option value="all">Todos</option>
                  <option value="auto">Automático</option>
                  <option value="manual">Manual</option>
                </select>
              </div>
              <div className="col-md-3 d-flex gap-2">
                <button type="submit" className="btn btn-primary d-flex align-items-center gap-2">
                  <Filter size={15} /> Buscar
                </button>
                {applied && (
                  <button type="button" className="btn btn-outline-secondary d-flex align-items-center gap-2"
                    onClick={clearFilters}>
                    <X size={15} /> Limpiar
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Bulk action bar */}
      {selected.size > 0 && (
        <div className="d-flex align-items-center gap-3 rounded-2 px-3 py-2 mb-3"
          style={{ background: 'rgba(79,124,255,0.1)', border: '1px solid rgba(79,124,255,0.3)' }}>
          <span className="text-primary fw-semibold small">{selected.size} seleccionado(s)</span>
          <button className="btn btn-danger d-flex align-items-center gap-2 ms-auto"
            onClick={() => confirm(`¿Eliminar ${selected.size} turno(s)?`) && bulkDeleteMut.mutate([...selected])}
            disabled={bulkDeleteMut.isPending}>
            <Trash2 size={15} /> Eliminar seleccionados
          </button>
          <button className="btn btn-lg btn-outline-secondary" onClick={() => setSelected(new Set())}>
            <X size={15} />
          </button>
        </div>
      )}

      {/* Table */}
      <div className="card">
        <div className="card-body p-0">
          {!applied ? (
            <div className="text-center py-5 text-body-secondary">
              <Filter size={40} className="mb-2 opacity-50 mx-auto" />
              <p className="mb-0">Selecciona un rango de fechas y pulsa Buscar</p>
            </div>
          ) : isLoading ? (
            <p className="text-body-secondary p-4 mb-0">Cargando...</p>
          ) : shifts.length === 0 ? (
            <div className="text-center py-5 text-body-secondary">
              <p className="mb-0">No se encontraron turnos con los filtros aplicados</p>
            </div>
          ) : (
            <table className="table table-hover mb-0">
              <thead>
                <tr>
                  <th style={{ width: 44 }}>
                    <IndeterminateCheckbox
                      checked={allSelected}
                      indeterminate={someSelected}
                      onChange={toggleAll}
                    />
                  </th>
                  <th>Fecha</th>
                  <th>Empleado</th>
                  <th>Inicio</th>
                  <th>Fin</th>
                  <th>Tipo</th>
                  <th className="text-end">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {shifts.map(s => (
                  <tr key={s.id} className={selected.has(s.id) ? 'table-active' : ''}>
                    <td>
                      <input type="checkbox" className="form-check-input"
                        checked={selected.has(s.id)} onChange={() => toggleSelect(s.id)} />
                    </td>
                    <td className="small">{s.date}</td>
                    <td className="fw-medium">{s.employeeName}</td>
                    <td><span className="badge badge-blue">{fmtTime(s.startTime)}</span></td>
                    <td><span className="badge badge-blue">{fmtTime(s.endTime)}</span></td>
                    <td>
                      <span className={`badge ${s.isManual ? 'badge-yellow' : 'badge-green'}`}>
                        {s.isManual ? 'Manual' : 'Automático'}
                      </span>
                    </td>
                    <td>
                      <div className="d-flex gap-2 justify-content-end">
                        <button className="btn btn-lg btn-outline-secondary" onClick={() => openEdit(s)}>
                          <Pencil size={13} />
                        </button>
                        <button className="btn btn-lg btn-danger"
                          onClick={() => confirm('¿Eliminar este turno?') && deleteMut.mutate(s.id)}>
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modal */}
      {modal && (
        <>
          <div className="modal-backdrop fade show" />
          <div className="modal fade show d-block" tabIndex="-1" onClick={closeModal}>
            <div className="modal-dialog" onClick={e => e.stopPropagation()}>
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">{modal.mode === 'create' ? 'Nuevo turno manual' : 'Editar turno'}</h5>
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
