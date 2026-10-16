import Echo from 'laravel-echo'
import Pusher from 'pusher-js'

declare global {
  interface Window {
    Pusher: typeof Pusher
    Echo: Echo<'reverb'>
  }
}

window.Pusher = Pusher

let echoInstance: Echo<'reverb'> | null = null

export function getEcho(): Echo<'reverb'> | null {
  const token = localStorage.getItem('auth_token')
  if (!token) {
    if (echoInstance) {
      echoInstance.disconnect()
      echoInstance = null
    }
    return null
  }

  if (echoInstance) {
    return echoInstance
  }

  try {
    const host = import.meta.env.VITE_REVERB_HOST || window.location.hostname
    const port = Number(import.meta.env.VITE_REVERB_PORT || 8080)
    const scheme = import.meta.env.VITE_REVERB_SCHEME || 'ws'
    const key = import.meta.env.VITE_REVERB_APP_KEY || 'graduation-platform-reverb-key'

    echoInstance = new Echo({
      broadcaster: 'reverb',
      key: key,
      wsHost: host,
      wsPort: port,
      wssPort: port,
      forceTLS: scheme === 'https' || scheme === 'wss',
      enabledTransports: ['ws', 'wss'],
      authEndpoint: '/api/broadcasting/auth',
      auth: {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      },
    })

    window.Echo = echoInstance
  } catch (err) {
    console.warn('Failed to initialize Laravel Echo WebSocket client:', err)
    echoInstance = null
  }

  return echoInstance
}

export function disconnectEcho() {
  if (echoInstance) {
    echoInstance.disconnect()
    echoInstance = null
  }
}
