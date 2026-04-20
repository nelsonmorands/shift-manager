import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, ToggleLeft, ToggleRight, Users } from 'lucide-react'
import toast from 'react-hot-toast'
import { employeeApi } from '../services/api'

// Estructura del formulario para crear/editar empleados
const EMPTY = { code: '', name: '', active: true }

// Página principal para gestionar el catálogo de empleados
export default function EmployeesPage() {
  const qc = useQueryClient()
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState(EMPTY)

  // Carga la lista de empleados desde la API
  const { data: employees = [], isLoading } = useQuery({
    queryKey: ['employees'],
    queryFn: employeeApi.getAll,
  })

  // Función para invalidar la caché de empleados después de crear, actualizar o eliminar
  const invalidate = () => qc.invalidateQueries({ queryKey: ['employees'] })

  // Mutaciones para crear, actualizar, eliminar y activar/desactivar empleados con manejo de éxito y error
  const createMut = useMutation({ mutationFn: employeeApi.create, onSuccess: () => { toast.success('Empleado creado'); invalidate(); closeModal() } })
  const updateMut = useMutation({ mutationFn: ({ id, dto }) => employeeApi.update(id, dto), onSuccess: () => { toast.success('Empleado actualizado'); invalidate(); closeModal() } })
  const deleteMut = useMutation({ mutationFn: employeeApi.delete, onSuccess: () => { toast.success('Empleado eliminado'); invalidate() } })
  const toggleMut = useMutation({ mutationFn: employeeApi.toggleActive, onSuccess: () => invalidate() })

  // Abre el modal para crear una nueva asignación o editar una existente
  const openCreate = () => { setForm(EMPTY); setModal({ mode: 'create' }) }
  // Abre el modal con los datos del empleado seleccionado para editar
  const openEdit   = (emp) => { setForm({ code: emp.code, name: emp.name, active: emp.active }); setModal({ mode: 'edit', id: emp.id }) }
  // Cierra el modal y limpia el estado del formulario
  const closeModal = () => setModal(null)

  // Maneja el envío del formulario para crear o actualizar empleados
  const handleSubmit = (e) => {
    e.preventDefault()
    if (modal.mode === 'create') createMut.mutate(form)
    else updateMut.mutate({ id: modal.id, dto: form })
  }

  return (
    <div className="container-fluid p-4">
      <div className="d-flex justify-content-between align-items-start mb-4">
        <div>
          <h1 className="h3 fw-bold mb-1">Empleados</h1>
          <p className="text-body-secondary mb-0 small">Gestiona el catálogo de empleados del sistema</p>
        </div>
        <button className="btn btn-primary d-flex align-items-center gap-2" onClick={openCreate}>
          <Plus size={15} /> Nuevo empleado
        </button>
      </div>

      <div className="card">
        <div className="card-body p-0">
          {isLoading ? (
            <p className="text-body-secondary p-4 mb-0">Cargando...</p>
          ) : employees.length === 0 ? (
            <div className="text-center py-5 text-body-secondary">
              <Users size={40} className="mb-2 opacity-50 mx-auto" />
              <p className="mb-0">No hay empleados registrados</p>
            </div>
          ) : (
            <table className="table table-hover mb-0">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Nombre</th>
                  <th>Estado</th>
                  <th className="text-end">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {employees.map(emp => (
                  <tr key={emp.id}>
                    <td><code className="text-white fs-6 text-white">{emp.code}</code></td>
                    <td className="fw-medium">{emp.name}</td>
                    <td>
                      <span className={`badge ${emp.active ? 'badge-green' : 'badge-red'}`}>
                        {emp.active ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td>
                      <div className="d-flex gap-2 justify-content-end">
                        <button className="btn btn-lg btn-outline-secondary" title="Cambiar estado"
                          onClick={() => toggleMut.mutate(emp.id)}>
                          {emp.active ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
                        </button>
                        <button className="btn btn-lg btn-outline-secondary" onClick={() => openEdit(emp)}>
                          <Pencil size={13} />
                        </button>
                        <button className="btn btn-lg btn-danger"
                          onClick={() => confirm(`¿Eliminar a "${emp.name}"?`) && deleteMut.mutate(emp.id)}>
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
                  <h5 className="modal-title">{modal.mode === 'create' ? 'Nuevo empleado' : 'Editar empleado'}</h5>
                  <button type="button" className="btn-close" onClick={closeModal} />
                </div>
                <form onSubmit={handleSubmit}>
                  <div className="modal-body">
                    <div className="mb-3">
                      <label className="form-label">Código</label>
                      <input className="form-control" value={form.code}
                        onChange={e => setForm({ ...form, code: e.target.value })}
                        placeholder="EMP-001" maxLength={20} required />
                      <div className="form-text text-end">{form.code.length}/20</div>
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Nombre completo</label>
                      <input className="form-control" value={form.name}
                        onChange={e => setForm({ ...form, name: e.target.value })}
                        placeholder="Juan Pérez" maxLength={100} required />
                      <div className="form-text text-end">{form.name.length}/100</div>
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Estado</label>
                      <select className="form-select" value={form.active}
                        onChange={e => setForm({ ...form, active: e.target.value === 'true' })}>
                        <option value="true">Activo</option>
                        <option value="false">Inactivo</option>
                      </select>
                    </div>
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
