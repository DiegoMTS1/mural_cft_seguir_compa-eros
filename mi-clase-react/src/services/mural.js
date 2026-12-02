import { API_URL } from './api'

// todos los endpoints de muros llevan el token del login
function cabeceras() {
  return {
    Authorization: `Bearer ${localStorage.getItem('token')}`,
    'Content-Type': 'application/json',
  }
}

// GET /walls/mine → { owned, joined }: muros creados por mí
// (incluye los ocultos) y muros a los que me uní con código
export async function obtenerMisMuros() {
  const respuesta = await fetch(`${API_URL}/walls/mine`, {
    headers: cabeceras(),
  })
  const datos = await respuesta.json()

  if (!respuesta.ok) {
    const error = new Error(datos.error || 'No se pudieron obtener tus muros')
    error.status = respuesta.status
    throw error
  }

  return datos
}

// POST /walls → crea un muro y devuelve el objeto wall
// (incluye el inviteCode generado para compartir)
export async function crearMuro(nombre) {
  const respuesta = await fetch(`${API_URL}/walls`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify({ name: nombre }),
  })
  const datos = await respuesta.json()

  if (!respuesta.ok) {
    const error = new Error(datos.error || 'No se pudo crear el muro')
    error.status = respuesta.status
    throw error
  }

  return datos.wall
}

// POST /walls/join → une al usuario al muro con ese código de invitación.
// el código no distingue mayúsculas. devuelve el objeto wall.
// errores: 404 código inválido, 409 ya eres miembro
export async function unirseAMuro(codigo) {
  const respuesta = await fetch(`${API_URL}/walls/join`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify({ code: codigo }),
  })
  const datos = await respuesta.json()

  if (!respuesta.ok) {
    const error = new Error(datos.error || 'No se pudo unir al muro')
    error.status = respuesta.status
    throw error
  }

  return datos.wall
}

// GET /walls/:id → detalle del muro con members completos.
// errores: 403 si no eres miembro, 404 si no existe
export async function obtenerMuro(muroId) {
  const respuesta = await fetch(`${API_URL}/walls/${muroId}`, {
    headers: cabeceras(),
  })
  const datos = await respuesta.json()

  if (!respuesta.ok) {
    const error = new Error(datos.error || 'No se pudo obtener el muro')
    error.status = respuesta.status
    throw error
  }

  return datos.wall
}

// Solo el dueño puede ocultar o volver a mostrar su muro.
export async function cambiarVisibilidadMuro(muroId, oculto) {
  const accion = oculto ? 'hide' : 'unhide'
  const respuesta = await fetch(`${API_URL}/walls/${muroId}/${accion}`, {
    method: 'POST',
    headers: cabeceras(),
  })
  const datos = await respuesta.json()

  if (!respuesta.ok) {
    const error = new Error(
      datos.error ||
        (oculto ? 'No se pudo ocultar el muro' : 'No se pudo mostrar el muro'),
    )
    error.status = respuesta.status
    throw error
  }

  return datos.wall
}

// GET /walls/:id/posts?limit=10&cursor=... → posts de UN muro.
// mismo patrón de paginación del feed global: nextCursor null = no hay más
export async function obtenerPostsMuro(muroId, cursor) {
  let url = `${API_URL}/walls/${muroId}/posts?limit=10`
  if (cursor) url += `&cursor=${cursor}`

  const respuesta = await fetch(url, { headers: cabeceras() })
  const datos = await respuesta.json()

  if (!respuesta.ok) {
    const error = new Error(
      datos.error || 'No se pudieron obtener las publicaciones del muro',
    )
    error.status = respuesta.status
    throw error
  }

  return datos
}

