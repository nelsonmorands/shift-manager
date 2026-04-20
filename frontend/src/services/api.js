import axios from 'axios'
import toast from 'react-hot-toast'

const api = axios.create({ baseURL: '/api' })

// Interceptor para manejar errores de respuesta de la API, mostrando un mensaje de error con toast y rechazando la promesa para que el error pueda ser manejado en las mutaciones
api.interceptors.response.use(
  res => res,
  err => {
    const msg = err.response?.data?.message || err.response?.data?.error || 'Error de servidor'
    toast.error(msg)
    return Promise.reject(err)
  }
)

// Gestiona empleados, con funciones para obtener la lista completa, obtener solo los activos, crear, actualizar, activar/desactivar y eliminar empleados
export const employeeApi = {
  getAll:       () => api.get('/employees').then(r => r.data),
  getAllActive:  () => api.get('/employees/active').then(r => r.data),
  create:       (dto) => api.post('/employees', dto).then(r => r.data),
  update:       (id, dto) => api.put(`/employees/${id}`, dto).then(r => r.data),
  toggleActive: (id) => api.patch(`/employees/${id}/toggle-active`).then(r => r.data),
  delete:       (id) => api.delete(`/employees/${id}`),
}

// Gestiona plantillas de turno, con funciones para obtener la lista completa, crear, actualizar y eliminar plantillas de turno
export const templateApi = {
  getAll:  () => api.get('/shift-templates').then(r => r.data),
  create:  (dto) => api.post('/shift-templates', dto).then(r => r.data),
  update:  (id, dto) => api.put(`/shift-templates/${id}`, dto).then(r => r.data),
  delete:  (id) => api.delete(`/shift-templates/${id}`),
}

// Gestiona asignaciones de horarios, con funciones para obtener la lista completa, obtener asignaciones por empleado, crear, actualizar y eliminar asignaciones
export const assignmentApi = {
  getAll:       () => api.get('/schedule-assignments').then(r => r.data),
  getByEmployee:(id) => api.get(`/schedule-assignments/employee/${id}`).then(r => r.data),
  create:       (dto) => api.post('/schedule-assignments', dto).then(r => r.data),
  update:       (id, dto) => api.put(`/schedule-assignments/${id}`, dto).then(r => r.data),
  delete:       (id) => api.delete(`/schedule-assignments/${id}`),
}

// Gestiona turnos de trabajo, con funciones para obtener turnos por rango de fechas y opcionalmente por empleado, crear turnos manuales, actualizar, eliminar y generar turnos automáticamente a partir de asignaciones y plantillas
export const workShiftApi = {
  getByRange:   (from, to, employeeId) => {
    const params = { from, to }
    if (employeeId) params.employeeId = employeeId
    return api.get('/work-shifts', { params }).then(r => r.data)
  },
  createManual: (dto) => api.post('/work-shifts', dto).then(r => r.data),
  update:       (id, dto) => api.put(`/work-shifts/${id}`, dto).then(r => r.data),
  delete:       (id) => api.delete(`/work-shifts/${id}`),
  generate:     (dto) => api.post('/work-shifts/generate', dto).then(r => r.data),
}
