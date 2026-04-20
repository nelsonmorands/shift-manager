import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, Clock } from 'lucide-react'
import toast from 'react-hot-toast'
import { templateApi } from '../services/api'

const EMPTY = { shiftName: '', defaultStartTime: '08:00', defaultEndTime: '16:00' }

function fmtTime(t) {
  if (!t) return '—'
  return typeof t === 'string' ? t.substring(0, 5) : t
}

// Página principal para gestionar las plantillas de turno
export default function TemplatesPage() {
  const qc = useQueryClient()
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState(EMPTY)

  // Carga la lista de plantillas de turno desde la API
  const { data: templates = [], isLoading } = useQuery({
    queryKey: ['templates'],
    queryFn: templateApi.getAll,
  })

  // Función para invalidar la caché de plantillas después de crear, actualizar o eliminar
  const invalidate = () => qc.invalidateQueries({ queryKey: ['templates'] })

  // Mutaciones para crear, actualizar y eliminar plantillas de turno con manejo de éxito y error
  const createMut = useMutation({ mutationFn: templateApi.create, onSuccess: () => { toast.success('Plantilla creada'); invalidate(); closeModal() } })
  const updateMut = useMutation({ mutationFn: ({ id, dto }) => templateApi.update(id, dto), onSuccess: () => { toast.success('Plantilla actualizada'); invalidate(); closeModal() } })
  const deleteMut = useMutation({ mutationFn: templateApi.delete, onSuccess: () => { toast.success('Plantilla eliminada'); invalidate() } })

  // Carga la lista de empleados activos para mostrar en el filtro y en el formulario de creación/edición de turnos
  const openCreate = () => { setForm(EMPTY); setModal({ mode: 'create' }) }
  const openEdit   = (t)  => { setForm({ shiftName: t.shiftName, defaultStartTime: fmtTime(t.defaultStartTime), defaultEndTime: fmtTime(t.defaultEndTime) }); setModal({ mode: 'edit', id: t.id }) }
  const closeModal = () => setModal(null)

  // Maneja el envío del formulario para crear o actualizar plantillas de turno, validando que la hora de fin sea mayor que la hora de inicio
  const handleSubmit = (e) => {
    e.preventDefault()
    if (form.defaultStartTime && form.defaultEndTime && form.defaultEndTime <= form.defaultStartTime) {
      toast.error('La hora de fin debe ser mayor que la hora de inicio')
      return
    }
    if (modal.mode === 'create') createMut.mutate(form)
    else updateMut.mutate({ id: modal.id, dto: form })
  }

  // Función para calcular la duración del turno a partir de las horas de inicio y fin, considerando casos donde el turno cruza la medianoche
  const calcDuration = (start, end) => {
    if (!start || !end) return ''
    const [sh, sm] = start.split(':').map(Number)
    const [eh, em] = end.split(':').map(Number)
    let mins = (eh * 60 + em) - (sh * 60 + sm)
    if (mins < 0) mins += 1440
    const h = Math.floor(mins / 60), m = mins % 60
    return `${h}h${m > 0 ? ` ${m}m` : ''}`
  }

  return (
    <div className="container-fluid p-4">
      <div className="d-flex justify-content-between align-items-start mb-4">
        <div>
          <h1 className="h3 fw-bold mb-1">Plantillas de Turno</h1>
          <p className="text-body-secondary mb-0 small">Define horarios estándar reutilizables</p>
        </div>
        <button className="btn btn-primary d-flex align-items-center gap-2" onClick={openCreate}>
          <Plus size={15} /> Nueva plantilla
        </button>
      </div>

      <div className="card">
        <div className="card-body p-0">
          {isLoading ? (
            <p className="text-body-secondary p-4 mb-0">Cargando...</p>
          ) : templates.length === 0 ? (
            <div className="text-center py-5 text-body-secondary">
              <Clock size={40} className="mb-2 opacity-50 mx-auto" />
              <p className="mb-0">No hay plantillas de turno</p>
            </div>
          ) : (
            <table className="table table-hover mb-0">
              <thead>
                <tr>
                  <th>Nombre del turno</th>
                  <th>Hora inicio</th>
                  <th>Hora fin</th>
                  <th>Duración</th>
                  <th className="text-end">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {templates.map(t => (
                  <tr key={t.id}>
                    <td className="fw-semibold">{t.shiftName}</td>
                    <td><span className="badge badge-blue">{fmtTime(t.defaultStartTime)}</span></td>
                    <td><span className="badge badge-blue">{fmtTime(t.defaultEndTime)}</span></td>
                    <td className="text-body-secondary">
                      {calcDuration(fmtTime(t.defaultStartTime), fmtTime(t.defaultEndTime))}
                    </td>
                    <td>
                      <div className="d-flex gap-2 justify-content-end">
                        <button className="btn btn-lg btn-outline-secondary" onClick={() => openEdit(t)}>
                          <Pencil size={13} />
                        </button>
                        <button className="btn btn-lg btn-danger"
                          onClick={() => confirm(`¿Eliminar plantilla "${t.shiftName}"?`) && deleteMut.mutate(t.id)}>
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
                  <h5 className="modal-title">{modal.mode === 'create' ? 'Nueva plantilla' : 'Editar plantilla'}</h5>
                  <button type="button" className="btn-close" onClick={closeModal} />
                </div>
                <form onSubmit={handleSubmit}>
                  <div className="modal-body">
                    <div className="mb-3">
                      <label className="form-label">Nombre del turno</label>
                      <input className="form-control" value={form.shiftName}
                        onChange={e => setForm({ ...form, shiftName: e.target.value })}
                        placeholder="Turno Matutino" maxLength={50} required />
                      <div className="form-text text-end">{form.shiftName.length}/50</div>
                    </div>
                    <div className="row g-3">
                      <div className="col-6">
                        <label className="form-label">Hora inicio</label>
                        <input type="time" className="form-control" value={form.defaultStartTime}
                          onChange={e => setForm({ ...form, defaultStartTime: e.target.value })} required />
                      </div>
                      <div className="col-6">
                        <label className="form-label">Hora fin</label>
                        <input type="time" className="form-control" value={form.defaultEndTime}
                          onChange={e => setForm({ ...form, defaultEndTime: e.target.value })} required />
                      </div>
                    </div>
                    {form.defaultStartTime && form.defaultEndTime && (
                      <p className="text-body-secondary small mt-2 mb-0">
                        Duración: <strong className="text-primary">
                          {calcDuration(form.defaultStartTime, form.defaultEndTime)}
                        </strong>
                      </p>
                    )}
                  </div>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancelar</button>
                    <button type="submit" className="btn btn-primary"
                      disabled={createMut.isPending || updateMut.isPending}>
                      {modal.mode === 'create' ? 'Crear' : 'Guardar cambios'}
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
