import { useEffect, useRef, useState } from 'react'
import { registerSW } from 'virtual:pwa-register'

interface InstallEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}
export function usePWA() {
  const [online, setOnline] = useState(navigator.onLine)
  const [offlineReady, setOfflineReady] = useState(false)
  const [needRefresh, setNeedRefresh] = useState(false)
  const [installEvent, setInstallEvent] = useState<InstallEvent | null>(null)
  const updateSW = useRef<((reload?: boolean) => Promise<void>) | null>(null)
  useEffect(() => {
    const onOnline = () => setOnline(true)
    const onOffline = () => setOnline(false)
    const onInstall = (event: Event) => {
      event.preventDefault()
      setInstallEvent(event as InstallEvent)
    }
    const installed = () => setInstallEvent(null)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    window.addEventListener('beforeinstallprompt', onInstall)
    window.addEventListener('appinstalled', installed)
    if (import.meta.env.PROD)
      updateSW.current = registerSW({
        immediate: true,
        onOfflineReady: () => setOfflineReady(true),
        onNeedRefresh: () => setNeedRefresh(true),
        onRegisteredSW: () => {
          navigator.serviceWorker.ready.then(() => setOfflineReady(true)).catch(console.error)
        },
        onRegisterError: (error) => console.error('No se pudo preparar el modo sin conexión', error),
      })
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      window.removeEventListener('beforeinstallprompt', onInstall)
      window.removeEventListener('appinstalled', installed)
    }
  }, [])
  async function install() {
    if (!installEvent) return false
    await installEvent.prompt()
    const choice = await installEvent.userChoice
    setInstallEvent(null)
    return choice.outcome === 'accepted'
  }
  return {
    online,
    offlineReady,
    needRefresh,
    install,
    canInstall: !!installEvent,
    update: () => updateSW.current?.(true),
  }
}
