import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, LayoutGrid } from 'lucide-react'
import toast from 'react-hot-toast'
import { assignmentApi, employeeApi, templateApi } from '../services/api'

// Dias 1=Lu, 2=Ma, 3=Mi, 4=Ju, 5=Vi, 6=Sá, 7=Do
const DAYS = [
  { value: 1, label: 'Lu' }, { value: 2, label: 'Ma' }, { value: 3, label: 'Mi' },
  { value: 4, label: 'Ju' }, { value: 5, label: 'Vi' }, { value: 6, label: 'Sá' },
  { value: 7, label: 'Do' },
]

// Estructura del formulario para crear/editar asignaciones
const EMPTY = { employeeId: '', shiftTemplateId: '', daysOfWeek: [], startDate: '', endDate: '' }

// Componente para seleccionar días de la semana con botones tipo "chip"
function DayChips({ value, onChange }) {
  const toggle = (d) => {
    if (value.includes(d)) onChange(value.filter(x => x !== d))
    else onChange([...value, d].sort((a, b) => a - b))
  }
  return (
    <div className="d-flex flex-wrap gap-2">
      {DAYS.map(d => (
        <button
          key={d.value}
          type="button"
          className={`btn btn-sm rounded-pill ${value.includes(d.value) ? 'btn-primary' : 'btn-outline-secondary'}`}
          onClick={() => toggle(d.value)}
        >
          {d.label}
        </button>
      ))}
    </div>
  )
}

// Función para mostrar los días de la semana en formato legible
function formatDays(days) {
  if (!days?.length) return '—'
  return days.map(d => DAYS.find(x => x.value === d)?.label).join(', ')
}

// Página principal para gestionar las asignaciones de horarios
export default function AssignmentsPage() {
  const qc = useQueryClient()
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState(EMPTY)

  // Carga las asignaciones, empleados activos y plantillas de turno desde la API
  const { data: assignments = [], isLoading } = useQuery({ queryKey: ['assignments'], queryFn: assignmentApi.getAll })
  const { data: employees  = [] } = useQuery({ queryKey: ['employees-active'], queryFn: employeeApi.getAllActive })
  const { data: templates  = [] } = useQuery({ queryKey: ['templates'], queryFn: templateApi.getAll })

  // Función para invalidar la caché de asignaciones después de crear, actualizar o eliminar
  const invalidate = () => qc.invalidateQueries({ queryKey: ['assignments'] })

  // Mutaciones para crear, actualizar y eliminar asignaciones con manejo de éxito y error
  const createMut = useMutation({ mutationFn: assignmentApi.create, onSuccess: () => { toast.success('Asignación creada'); invalidate(); closeModal() } })
  const updateMut = useMutation({ mutationFn: ({ id, dto }) => assignmentApi.update(id, dto), onSuccess: () => { toast.success('Asignación actualizada'); invalidate(); closeModal() } })
  const deleteMut = useMutation({ mutationFn: assignmentApi.delete, onSuccess: () => { toast.success('Asignación eliminada'); invalidate() } })

  // Abre el modal para crear una nueva asignación o editar una existente
  const openCreate = () => { setForm(EMPTY); setModal({ mode: 'create' }) }
  
  // Abre el modal con los datos de la asignación seleccionada para editar
  const openEdit   = (a) => {
    setForm({
      employeeId: a.employeeId, shiftTemplateId: a.shiftTemplateId,
      daysOfWeek: a.daysOfWeek, startDate: a.startDate, endDate: a.endDate || '',
    })
    setModal({ mode: 'edit', id: a.id })
  }
  // Cierra el modal y limpia el estado del formulario
  const closeModal = () => setModal(null)

  // Maneja el envío del formulario para crear o actualizar asignaciones
  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.daysOfWeek.length) { toast.error('Selecciona al menos un día'); return }
    const dto = { ...form, employeeId: Number(form.employeeId), shiftTemplateId: Number(form.shiftTemplateId), endDate: form.endDate || null }
    if (modal.mode === 'create') createMut.mutate(dto)
    else updateMut.mutate({ id: modal.id, dto })
  }

  return (
    <div className="container-fluid p-4">
      <div className="d-flex justify-content-between align-items-start mb-4">
        <div>
          <h1 className="h3 fw-bold mb-1">Asignaciones de Horario</h1>
          <p className="text-body-secondary mb-0 small">Vincula empleados con plantillas y días de la semana</p>
        </div>
        <button className="btn btn-primary d-flex align-items-center gap-2" onClick={openCreate}>
          <Plus size={15} /> Nueva asignación
        </button>
      </div>

      <div className="card">
        <div className="card-body p-0">
          {isLoading ? (
            <p className="text-body-secondary p-4 mb-0">Cargando...</p>
          ) : assignments.length === 0 ? (
            <div className="text-center py-5 text-body-secondary">
              <LayoutGrid size={40} className="mb-2 opacity-50 mx-auto" />
              <p className="mb-0">No hay asignaciones registradas</p>
            </div>
          ) : (
            <table className="table table-hover mb-0">
              <thead>
                <tr>
                  <th>Empleado</th>
                  <th>Turno</th>
                  <th>Días</th>
                  <th>Vigencia</th>
                  <th className="text-end">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {assignments.map(a => (
                  <tr key={a.id}>
                    <td className="fw-medium">{a.employeeName}</td>
                    <td><span className="badge badge-blue">{a.shiftName}</span></td>
                    <td className="text-body-secondary small">{formatDays(a.daysOfWeek)}</td>
                    <td className="text-body-secondary small">
                      {a.startDate} {a.endDate ? `→ ${a.endDate}` : '→ indefinido'}
                    </td>
                    <td>
                      <div className="d-flex gap-2 justify-content-end">
                        <button className="btn btn-lg btn-outline-secondary" onClick={() => openEdit(a)}>
                          <Pencil size={13} />
                        </button>
                        <button className="btn btn-lg btn-danger"
                          onClick={() => confirm('¿Eliminar esta asignación?') && deleteMut.mutate(a.id)}>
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

      {modal && (
        <>
          <div className="modal-backdrop fade show" />
          <div className="modal fade show d-block" tabIndex="-1" onClick={closeModal}>
            <div className="modal-dialog" onClick={e => e.stopPropagation()}>
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">{modal.mode === 'create' ? 'Nueva asignación' : 'Editar asignación'}</h5>
                  <button type="button" className="btn-close" onClick={closeModal} />
                </div>
                <form onSubmit={handleSubmit}>
                  <div className="modal-body">
                    <div className="mb-3">
                      <label className="form-label">Empleado</label>
                      <select className="form-select" value={form.employeeId}
                        onChange={e => setForm({ ...form, employeeId: e.target.value })} required>
                        <option value="">Seleccionar empleado...</option>
                        {employees.map(e => <option key={e.id} value={e.id}>{e.name} ({e.code})</option>)}
                      </select>
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Plantilla de turno</label>
                      <select className="form-select" value={form.shiftTemplateId}
                        onChange={e => setForm({ ...form, shiftTemplateId: e.target.value })} required>
                        <option value="">Seleccionar plantilla...</option>
                        {templates.map(t => <option key={t.id} value={t.id}>{t.shiftName}</option>)}
                      </select>
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Días de la semana</label>
                      <DayChips value={form.daysOfWeek} onChange={d => setForm({ ...form, daysOfWeek: d })} />
                    </div>
                    <div className="row g-3">
                      <div className="col-6">
                        <label className="form-label">Fecha inicio</label>
                        <input type="date" className="form-control" value={form.startDate}
                          onChange={e => setForm({ ...form, startDate: e.target.value })} required />
                      </div>
                      <div className="col-6">
                        <label className="form-label">Fecha fin (opcional)</label>
                        <input type="date" className="form-control" value={form.endDate}
                          onChange={e => setForm({ ...form, endDate: e.target.value })} />
                      </div>
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancelar</button>
                    <button type="submit" className="btn btn-primary"
                      disabled={createMut.isPending || updateMut.isPending}>
                      {modal.mode === 'create' ? 'Crear' : 'Guardar'}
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
