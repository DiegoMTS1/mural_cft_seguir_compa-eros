import { useEffect, useRef } from 'react'
import {
  conectarStream,
  suscribirseMensajes,
  suscribirseMensajesMuro,
  suscribirseReconexion,
} from '../services/stream'

// suscribe un componente al canal de tiempo real:
// - alRecibirMensaje(msg): cada evento del canal elegido
// - alReconectar(): el socket volvió a abrirse tras una caída
//   (pudieron perderse eventos → conviene refetchear la vista)
//
// el tercer argumento elige el canal:
//   sin opciones   → solo eventos del mural global
//   { muroId }     → solo eventos de ese muro privado
//
// los callbacks se guardan en refs: cambiar su identidad en cada render
// no vuelve a suscribir ni a abrir el socket
export function usePostStream(alRecibirMensaje, alReconectar, opciones) {
  const { muroId = null } = opciones ?? {}
  const refMensaje = useRef(alRecibirMensaje)
  const refReconectar = useRef(alReconectar)

  useEffect(() => {
    refMensaje.current = alRecibirMensaje
    refReconectar.current = alReconectar
  })

  useEffect(() => {
    conectarStream()
    const oyente = (m) => refMensaje.current?.(m)
    const quitarMensaje = muroId
      ? suscribirseMensajesMuro(muroId, oyente)
      : suscribirseMensajes(oyente)
    const quitarReconexion = suscribirseReconexion(() =>
      refReconectar.current?.(),
    )

    return () => {
      quitarMensaje()
      quitarReconexion()
    }
  }, [muroId])
}
