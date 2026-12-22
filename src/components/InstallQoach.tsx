import { useEffect, useState } from 'react'
import './InstallQoach.css'

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

type NavigatorWithStandalone = Navigator & { standalone?: boolean }

const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || Boolean((navigator as NavigatorWithStandalone).standalone)

const isAppleTouchDevice = () => {
  const touchMac = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || touchMac
}

/** A small, optional install affordance. Browsers retain their normal
 * Add-to-Home-Screen menu too; this gives iPhone users the exact next step. */
export function InstallQoach() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [standalone, setStandalone] = useState(true)
  const [showAppleHelp, setShowAppleHelp] = useState(false)
  const [isAppleDevice, setIsAppleDevice] = useState(false)

  useEffect(() => {
    setStandalone(isStandalone())
    setIsAppleDevice(isAppleTouchDevice())

    const onBeforeInstall = (event: Event) => {
      event.preventDefault()
      setDeferredPrompt(event as BeforeInstallPromptEvent)
    }
    const onInstalled = () => {
      setDeferredPrompt(null)
      setStandalone(true)
      setShowAppleHelp(false)
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const install = async () => {
    if (!deferredPrompt) return
    await deferredPrompt.prompt()
    await deferredPrompt.userChoice
    setDeferredPrompt(null)
  }

  if (standalone || (!deferredPrompt && !isAppleDevice)) return null

  return <div className="install-qoach">
    <button
      type="button"
      className="install-qoach__trigger"
      onClick={() => deferredPrompt ? void install() : setShowAppleHelp((current) => !current)}
      aria-expanded={showAppleHelp}
      aria-controls="qoach-install-help"
    >
      <span aria-hidden="true">＋</span> Add Qoach
    </button>
    {showAppleHelp && <div id="qoach-install-help" className="install-qoach__help" role="status">
      <p><strong>Add Qoach to your Home Screen</strong></p>
      <p>In Safari, tap <span aria-hidden="true">□↑</span> Share, then choose <em>Add to Home Screen</em>.</p>
      <button type="button" className="install-qoach__close" onClick={() => setShowAppleHelp(false)}>Close</button>
    </div>}
  </div>
}
