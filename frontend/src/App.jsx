import { Routes, Route, NavLink, Navigate } from 'react-router-dom'
import { Users, Clock, CalendarDays, LayoutGrid, Menu, X, Table2, FileText } from 'lucide-react'
import { useState } from 'react'
import EmployeesPage   from './pages/EmployeesPage'
import TemplatesPage   from './pages/TemplatesPage'
import AssignmentsPage from './pages/AssignmentsPage'
import SchedulePage    from './pages/SchedulePage'
import WorkShiftsPage  from './pages/WorkShiftsPage'
import ReportsPage     from './pages/ReportsPage'

// Define la navegación del sidebar con rutas, iconos y etiquetas
const NAV = [
  { to: '/employees',   icon: Users,        label: 'Empleados'    },
  { to: '/templates',   icon: Clock,        label: 'Plantillas'   },
  { to: '/assignments', icon: LayoutGrid,   label: 'Asignaciones' },
  { to: '/schedule',    icon: CalendarDays, label: 'Calendario'   },
  { to: '/workshifts',  icon: Table2,       label: 'Turnos'       },
  { to: '/reports',     icon: FileText,     label: 'Reportes'     },
]

// Componente principal de la aplicación que incluye el sidebar y las rutas principales
export default function App() {
  const [open, setOpen] = useState(true)

  return (
    <div className="d-flex min-vh-100">
      <aside
        className="d-flex flex-column flex-shrink-0 border-end bg-body-tertiary"
        style={{ width: open ? 220 : 64, transition: 'width 0.2s' }}
      >
        <div className="d-flex align-items-center border-bottom px-3 py-3" style={{ minHeight: 60 }}>
          {open ? (
            <>
              <div
                className="rounded-2 bg-primary d-flex align-items-center justify-content-center flex-shrink-0"
                style={{ width: 32, height: 32 }}
              >
                <CalendarDays size={16} color="#fff" />
              </div>
              <span className="fw-bold ms-2">Manager</span>
              <button
                onClick={() => setOpen(false)}
                className="btn btn-outline-secondary ms-auto p-2"
              >
                <X size={14} />
              </button>
            </>
          ) : (
            <button
              onClick={() => setOpen(true)}
              className="btn btn-outline-secondary mx-auto p-2"
            >
              <Menu size={14} />
            </button>
          )}
        </div>

        <nav className="nav nav-pills flex-column flex-grow-1 p-2">
          {NAV.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `nav-link d-flex align-items-center gap-2 mb-1 ${isActive ? 'active' : 'text-body-secondary'}`
              }
            >
              <Icon size={16} className="flex-shrink-0" />
              {open && <span style={{ fontSize: 13 }}>{label}</span>}
            </NavLink>
          ))}
        </nav>

        {open && (
          <div className="px-3 py-2 border-top">
            <p className="text-body-secondary mb-0" style={{ fontSize: 11 }}>v1.0.0 — ShiftManager</p>
          </div>
        )}
      </aside>

      <main className="flex-grow-1 overflow-auto">
        <Routes>
          <Route path="/" element={<Navigate to="/employees" replace />} />
          <Route path="/employees"   element={<EmployeesPage />} />
          <Route path="/templates"   element={<TemplatesPage />} />
          <Route path="/assignments" element={<AssignmentsPage />} />
          <Route path="/schedule"    element={<SchedulePage />} />
          <Route path="/workshifts"  element={<WorkShiftsPage />} />
          <Route path="/reports"     element={<ReportsPage />} />
        </Routes>
      </main>
    </div>
  )
}
