# Texops Manager – Documentación Técnica

Sistema de Gestión de Turnos de Trabajo  

**Versión:** 1.0.0  
**Fecha:** Abril 2026  
**Stack:** Spring Boot + React  

---

## Tabla de Contenidos

1. Instrucciones de Ejecución  
2. Validación de Turnos  
3. API REST  
4. Base de Datos  
5. Arquitectura  

---

# 1. Instrucciones de Ejecución

## 1.1 Ejecución Local

### Prerrequisitos
- Java 17+
- Maven 3.6+
- Node.js 18+
- SQL Server
- Archivo `.env`

###  Crear la base de datos en SQL Server
```sql
CREATE DATABASE database_name;
```

---

## Variables de Entorno
```
Copiar .env.example como .env y completar los valores
```

### Backend (puerto 8080)
```bash
cd backend
mvn clean package -DskipTests
mvn spring-boot:run
```

### Frontend (puerto 5173)
```bash
cd frontend
npm install
npm run dev
```

---

## 1.2 Docker

```bash
# Construir y levantar todos los servicios (recomendado)
docker compose up --build

# Modo desatendido (background)
docker compose up --build -d

# Reconstruir sin caché (para cambios de dependencias)
docker compose build --no-cache
docker compose up -d

# Detener servicios
docker compose down
```
```
⚠️ El docker-compose.yml no gestiona SQL Server. La base de datos debe estar disponible antes de levantar los contenedores. Configurar DB_HOST con la IP o hostname del servidor de base de datos.
```
---

## 1.3 Variables de Entorno

| Variable | Descripción | Ejemplo |
|----------|------------|--------|
| DB_HOST | Host DB | localhost o ip |
| DB_PORT | Puerto | 1433 |
| DB_NAME | Nombre DB | database_name |
| DB_USER | Usuario | sa |
| DB_PASSWORD | Contraseña | — |
| BACKEND_PORT | Puerto backend | 8080 |
| FRONTEND_PORT | Puerto frontend | 80 |
| CORS_ALLOWED_ORIGIN | CORS | http://localhost |

---

# 2. Validación de Turnos

## Regla de solapamiento

A.startTime < B.endTime AND A.endTime > B.startTime

### Solapamiento en Turnos Manuales (WorkShiftService)
Cuando un usuario crea o edita un turno individual (WorkShift), el sistema verifica que el nuevo horario no colisione con ningún turno ya existente ese mismo día para el mismo empleado.

Condición de superposición
Dos turnos [A.inicio, A.fin) y [B.inicio, B.fin) se superponen si y solo si:

A.startTime < B.endTime  AND  A.endTime > B.startTime
Los límites exactos no se consideran superposición (un turno que termina a las 12:00 y otro que empieza a las 12:00 son válidos).

Flujo:

1. Obtener turnos del día

    Se cargan todos los WorkShift del empleado para la fecha indicada.

2. Excluir el turno actual (en edición)

    Si es una actualización, el propio turno se filtra para no compararlo consigo mismo.

3. Aplicar condición de solapamiento

    startTime.isBefore(endTime) AND endTime.isAfter(startTime) — algoritmo de intervalos estándar.

4. Lanzar excepción si hay colisión

    El GlobalExceptionHandler captura la excepción y retorna HTTP 400 con el mensaje descriptivo.

5. Guardar si no hay colisión

    El turno se persiste y se marca con isManual = true.

### Solapamiento en Reglas de Asignación (ScheduleAssignmentService)
Al crear o editar una regla de asignación (ScheduleAssignment), se valida que la plantilla de horario no colisione con otras asignaciones activas del mismo empleado que compartan al menos un día de la semana en el mismo período de fechas.

Condiciones que deben cumplirse simultáneamente
- Mismo empleado
- Al menos un día de la semana en común (e.g., ambas aplican el lunes)
- Período de fechas solapado (las vigencias se intersectan)
- Horario solapado (los tiempos de las plantillas se intersectan)

### Prioridad de Turnos Manuales en Generación Automática (ShiftGeneratorService)

Durante la generación automática de turnos, el sistema respeta los turnos marcados como manuales (isManual = true). 
Si existe un turno manual que se superponga con el turno que se intentaría generar, la generación automática lo omite silenciosamente.

---

# 3. API REST

Base URL: `/api`

## API REST — Endpoints

### Empleados
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET    | `/api/employees`              | Listar todos |
| GET    | `/api/employees/active`       | Solo activos |
| POST   | `/api/employees`              | Crear |
| PUT    | `/api/employees/{id}`         | Actualizar |
| PATCH  | `/api/employees/{id}/toggle-active` | Activar/Inactivar |
| DELETE | `/api/employees/{id}`         | Eliminar |

### Plantillas de Turno
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET    | `/api/shift-templates`        | Listar todas |
| POST   | `/api/shift-templates`        | Crear |
| PUT    | `/api/shift-templates/{id}`   | Actualizar |
| DELETE | `/api/shift-templates/{id}`   | Eliminar |

### Asignaciones de Horario
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET    | `/api/schedule-assignments`               | Listar todas |
| GET    | `/api/schedule-assignments/employee/{id}` | Por empleado |
| POST   | `/api/schedule-assignments`               | Crear |
| PUT    | `/api/schedule-assignments/{id}`          | Actualizar |
| DELETE | `/api/schedule-assignments/{id}`          | Eliminar |

### Turnos de Trabajo
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET    | `/api/work-shifts?from=YYYY-MM-DD&to=YYYY-MM-DD` | Por rango de fechas |
| POST   | `/api/work-shifts`            | Crear manual |
| PUT    | `/api/work-shifts/{id}`       | Actualizar (marca como manual) |
| DELETE | `/api/work-shifts/{id}`       | Eliminar |
| **POST** | **`/api/work-shifts/generate`** | **Generar desde reglas** |

## Ejemplo Employee

```json
{
  "id": 1,
  "code": "EMP-001",
  "name": "Juan Pérez",
  "active": true
}
```

---

# 4. Base de Datos

## Motor y Configuración

| Parámetro | Valor |
|----------|------------
Motor	| Microsoft SQL Server 2022 |
Puerto | por defecto	1433 |
Driver JDBC |	com.microsoft.sqlserver.jdbc.SQLServerDriver |
Dialecto Hibernate |	org.hibernate.dialect.SQLServerDialect |
DDL Auto |	update — crea/actualiza tablas al iniciar sin borrar datos |
Cifrado	| encrypt=true; trustServerCertificate=true |

## Tablas principales

- employees  
- shift_templates  
- schedule_assignments  
- work_shifts  

## Diagrama Relacional

```
┌──────────────┐          ┌────────────────────────┐          ┌─────────────────┐
│  employees   │ 1──────N │ schedule_assignments   │ N──────1 │  shift_templates│
│──────────────│          │──────────────────────  │          │─────────────────│
│ id (PK)      │          │ id (PK)                │          │ id (PK)         │
│ code (UQ)    │          │ employee_id (FK)       │          │ shift_name (UQ) │
│ name         │          │ shift_template_id (FK) │          │ default_start   │
│ active       │          │ start_date             │          │ default_end     │
└──────────────┘          │ end_date               │          └─────────────────┘
        │                 └────────────────────────┘
        │                           │ 1
        │                           │
        │                    ┌───────────────┐
        │                    │assignment_days│
        │                    │───────────────│
        │                    │assignment_id  │
        │                    │days_of_week   │
        │                    └───────────────┘
        │
        │ 1──────N
        │
┌──────────────┐
│  work_shifts │
│──────────────│
│ id (PK)      │
│ employee_id  │
│ date         │
│ start_time   │
│ end_time     │
│ is_manual    │
└──────────────┘
```


---

# 5. Arquitectura

Browser → Nginx → React / Spring Boot → SQL Server

---

## Estructura del proyecto

```
texops-manager/
├── backend/          ← Spring Boot (Maven)
└── frontend/         ← React (Vite)
```

## Manejo de errores

```json
{
  "message": "Error",
  "timestamp": "2024-01-15T10:30:00"
}
```
## Lógica del generador de turnos

El endpoint `/api/work-shifts/generate` ejecuta `ShiftGeneratorService`:

1. Busca todas las `ScheduleAssignment` activas en el rango solicitado.
2. Para cada día del rango, verifica si el `dayOfWeek` está en la lista de la regla.
3. Si existe un `WorkShift` para ese empleado+fecha:
   - `isManual = true` → **NO sobreescribe** (respeta ediciones manuales).
   - `isManual = false` → **Sobreescribe** (re-generación idempotente).
4. Crea o actualiza el `WorkShift` correspondiente.

#### Body para `/generate`
```json
{
  "fromDate": "2025-01-01",
  "toDate":   "2025-01-31",
  "employeeId": null
}
```
> `employeeId: null` genera para todos los empleados activos.

---