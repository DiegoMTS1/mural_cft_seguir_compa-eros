import { useEffect, useMemo, useRef, useState } from 'react'
import { obtenerUsuarios } from '../services/usuario'

const AVATAR_GRADIENTS = [
  'from-cft-naranja to-cft-coral',
  'from-cft-coral to-cft-durazno',
  'from-cft-carbon to-neutral-500',
  'from-cft-durazno to-cft-naranja',
  'from-cft-naranja to-cft-carbon',
]

function iniciales(usuario) {
  const n = usuario.name?.[0] ?? ''
  const a = usuario.lastName?.[0] ?? ''
  return (n + a).toUpperCase() || '?'
}

function fechaRegistro(createdAt) {
  if (!createdAt) return 'Fecha desconocida'
  return new Intl.DateTimeFormat('es-CL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(createdAt))
}

function cargarSeguimiento(clave) {
  if (!clave) return { ids: [], error: '' }

  try {
    const guardados = JSON.parse(localStorage.getItem(clave) || '[]')
    if (!Array.isArray(guardados)) {
      return { ids: [], error: 'No se pudo leer la lista de compañeros seguidos.' }
    }

    return {
      ids: guardados.filter((id) => typeof id === 'string'),
      error: '',
    }
  } catch {
    return { ids: [], error: 'No se pudo leer la lista de compañeros seguidos.' }
  }
}

function TarjetaCompanero({ usuario, indice, siguiendo, onCambiarSeguimiento }) {
  const gradiente = AVATAR_GRADIENTS[indice % AVATAR_GRADIENTS.length]

  return (
    <article className="flex flex-col items-center rounded-2xl border border-neutral-200 bg-white p-6 text-center shadow-sm transition-shadow hover:shadow-md">
      <div className="rounded-full bg-gradient-to-tr from-cft-durazno via-cft-coral to-cft-naranja p-[3px]">
        <div
          className={`flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br ${gradiente} text-2xl font-bold text-white ring-4 ring-white`}
        >
          {iniciales(usuario)}
        </div>
      </div>
      <h2 className="mt-4 text-base font-semibold text-cft-carbon">
        {usuario.name} {usuario.lastName}
      </h2>
      <p className="mt-1 w-full truncate text-sm text-neutral-500">{usuario.email}</p>
      <span className="mt-3 rounded-full bg-neutral-100 px-3 py-1 font-mono text-xs text-neutral-600">
        {usuario.rut}
      </span>
      <p className="mt-4 border-t border-neutral-100 pt-3 text-xs text-neutral-400">
        Se unió el {fechaRegistro(usuario.createdAt)}
      </p>
      <button
        type="button"
        onClick={() => onCambiarSeguimiento(usuario, siguiendo)}
        aria-label={`${siguiendo ? 'Dejar de seguir a' : 'Seguir a'} ${usuario.name} ${usuario.lastName}`}
        className={`mt-4 w-full rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
          siguiendo
            ? 'border border-neutral-300 text-neutral-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700'
            : 'bg-cft-naranja text-white hover:bg-cft-coral'
        }`}
      >
        {siguiendo ? 'Dejar de seguir' : 'Seguir'}
      </button>
    </article>
  )
}

function MisCompaneros({ usuario }) {
  const [usuarios, setUsuarios] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const [busqueda, setBusqueda] = useState('')
  const identidadUsuario = usuario?.id ?? usuario?.email
  const claveSeguimiento = identidadUsuario
    ? `mis-companeros-seguidos:${identidadUsuario}`
    : null
  const [seguimiento, setSeguimiento] = useState(() =>
    cargarSeguimiento(claveSeguimiento),
  )
  const [companeroPendiente, setCompaneroPendiente] = useState(null)
  const dialogoRef = useRef(null)

  useEffect(() => {
    obtenerUsuarios()
      .then(setUsuarios)
      .catch((e) => setError(e.message))
      .finally(() => setCargando(false))
  }, [])

  useEffect(() => {
    if (companeroPendiente && dialogoRef.current && !dialogoRef.current.open) {
      dialogoRef.current.showModal()
    }
  }, [companeroPendiente])

  const query = busqueda.trim().toLowerCase()
  const otrosUsuarios = useMemo(
    () =>
      usuarios.filter(
        (u) =>
          (usuario?.id === undefined ||
            usuario?.id === null ||
            String(u.id) !== String(usuario.id)) &&
          u.email?.toLowerCase() !== usuario?.email?.toLowerCase(),
      ),
    [usuarios, usuario],
  )

  const seguidos = useMemo(
    () =>
      otrosUsuarios.filter((u) => seguimiento.ids.includes(String(u.id))),
    [otrosUsuarios, seguimiento.ids],
  )

  const resultados = useMemo(() => {
    if (!query) return []
    return otrosUsuarios.filter((u) =>
      `${u.name ?? ''} ${u.lastName ?? ''} ${u.email ?? ''} ${u.rut ?? ''}`
        .toLowerCase()
        .includes(query),
    )
  }, [otrosUsuarios, query])

  function guardarSeguimiento(id, seguir) {
    if (!claveSeguimiento) {
      setSeguimiento((actual) => ({
        ...actual,
        error: 'No se pudo identificar tu cuenta para guardar el seguimiento.',
      }))
      return false
    }

    const idUsuario = String(id)
    const nuevosIds = seguir
      ? seguimiento.ids.includes(idUsuario)
        ? seguimiento.ids
        : [...seguimiento.ids, idUsuario]
      : seguimiento.ids.filter((idSeguido) => idSeguido !== idUsuario)

    try {
      localStorage.setItem(claveSeguimiento, JSON.stringify(nuevosIds))
      setSeguimiento({ ids: nuevosIds, error: '' })
      return true
    } catch {
      setSeguimiento((actual) => ({
        ...actual,
        error: 'No se pudo guardar el cambio. Revisa el almacenamiento del navegador.',
      }))
      return false
    }
  }

  function cambiarSeguimiento(companero, siguiendo) {
    if (siguiendo) {
      setCompaneroPendiente(companero)
      return
    }

    guardarSeguimiento(companero.id, true)
  }

  function confirmarDejarDeSeguir() {
    if (
      companeroPendiente &&
      guardarSeguimiento(companeroPendiente.id, false)
    ) {
      setCompaneroPendiente(null)
    }
  }

  const filtrados = useMemo(() => {
    if (!query) return seguidos
    return seguidos.filter((u) =>
      `${u.name ?? ''} ${u.lastName ?? ''} ${u.email ?? ''} ${u.rut ?? ''}`
        .toLowerCase()
        .includes(query),
    )
  }, [seguidos, query])

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-cft-carbon">
            Mis compañeros
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            {cargando
              ? 'Cargando comunidad…'
              : `Sigues a ${seguidos.length} ${seguidos.length === 1 ? 'compañero' : 'compañeros'}`}
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <svg
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400"
            fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
          </svg>
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            aria-label="Buscar compañeros para seguir"
            placeholder="Buscar compañeros por nombre, email o RUT…"
            className="w-full rounded-full border border-neutral-300 bg-white py-2.5 pr-4 pl-10 text-sm text-cft-carbon placeholder-neutral-400 transition-colors outline-none focus:border-cft-naranja focus:ring-2 focus:ring-cft-naranja/20"
          />
        </div>
      </header>

      {seguimiento.error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {seguimiento.error}
        </p>
      )}

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="font-medium text-red-700">No se pudieron cargar los compañeros</p>
          <p className="mt-1 text-sm text-red-500">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 rounded-full bg-red-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700"
          >
            Reintentar
          </button>
        </div>
      )}

      {!cargando && !error && query && (
        <section className="space-y-4" aria-labelledby="resultados-titulo">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="resultados-titulo" className="text-xl font-semibold text-cft-carbon">
              Resultados de búsqueda
            </h2>
            <span className="text-sm text-neutral-500">
              {resultados.length} {resultados.length === 1 ? 'persona' : 'personas'}
            </span>
          </div>
          {resultados.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-600">
              No encontramos compañeros que coincidan con “{busqueda.trim()}”.
            </p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {resultados.map((u, i) => (
                <TarjetaCompanero
                  key={u.id}
                  usuario={u}
                  indice={i}
                  siguiendo={seguimiento.ids.includes(String(u.id))}
                  onCambiarSeguimiento={cambiarSeguimiento}
                />
              ))}
            </div>
          )}
        </section>
      )}

      <section className="space-y-4" aria-labelledby="seguidos-titulo">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="seguidos-titulo" className="text-xl font-semibold text-cft-carbon">
            Compañeros que sigues
          </h2>
          {!cargando && !error && (
            <span className="text-sm text-neutral-500">
              {filtrados.length} {filtrados.length === 1 ? 'compañero' : 'compañeros'}
            </span>
          )}
        </div>

        {cargando && !error && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="flex animate-pulse flex-col items-center rounded-2xl border border-neutral-200 bg-white p-6"
              >
                <div className="h-20 w-20 rounded-full bg-neutral-200" />
                <div className="mt-4 h-4 w-32 rounded bg-neutral-200" />
                <div className="mt-2 h-3 w-40 rounded bg-neutral-100" />
              </div>
            ))}
          </div>
        )}

        {!cargando && !error && filtrados.length === 0 && (
          <p className="rounded-2xl border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-600">
            {query
              ? 'Ninguno de tus compañeros seguidos coincide con esta búsqueda.'
              : 'Aún no sigues a ningún compañero. Busca a alguien para comenzar.'}
          </p>
        )}

        {!cargando && !error && filtrados.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtrados.map((u, i) => (
              <TarjetaCompanero
                key={u.id}
                usuario={u}
                indice={i}
                siguiendo
                onCambiarSeguimiento={cambiarSeguimiento}
              />
            ))}
          </div>
        )}
      </section>

      {companeroPendiente && (
        <dialog
          ref={dialogoRef}
          aria-labelledby="confirmar-seguimiento-titulo"
          aria-describedby="confirmar-seguimiento-descripcion"
          onCancel={(evento) => {
            evento.preventDefault()
            setCompaneroPendiente(null)
          }}
          className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-neutral-200 bg-white p-6 text-cft-carbon shadow-xl backdrop:bg-neutral-900/40"
        >
          <h2
            id="confirmar-seguimiento-titulo"
            className="text-xl font-semibold"
          >
            Confirmar acción
          </h2>
          <p
            id="confirmar-seguimiento-descripcion"
            className="mt-3 text-sm text-neutral-600"
          >
            ¿Estás seguro de que deseas dejar de seguir a{' '}
            <span className="font-semibold text-cft-carbon">
              {companeroPendiente.name} {companeroPendiente.lastName}
            </span>
            ? Esta persona dejará de aparecer en tu lista de compañeros seguidos.
          </p>
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setCompaneroPendiente(null)}
              className="rounded-full border border-neutral-300 px-5 py-2.5 text-sm font-semibold text-neutral-700 transition-colors hover:bg-neutral-100"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={confirmarDejarDeSeguir}
              className="rounded-full bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700"
            >
              Sí, dejar de seguir
            </button>
          </div>
        </dialog>
      )}
    </div>
  )
}

export default MisCompaneros
