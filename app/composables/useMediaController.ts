const clientStopHandlers = new Map<string, () => void>()

export function useMediaController() {
  const activeId = useState<string | null>('active-media-id', () => null)

  function register(id: string, stopFn: () => void): () => void {
    if (import.meta.client) {
      clientStopHandlers.set(id, stopFn)
    }
    return () => {
      if (import.meta.client) {
        clientStopHandlers.delete(id)
      }
      if (activeId.value === id) {
        activeId.value = null
      }
    }
  }

  function activate(id: string) {
    if (activeId.value && activeId.value !== id) {
      clientStopHandlers.get(activeId.value)?.()
    }
    activeId.value = id
  }

  function deactivate(id: string) {
    if (activeId.value === id) {
      activeId.value = null
    }
  }

  function stopAll() {
    if (activeId.value) {
      clientStopHandlers.get(activeId.value)?.()
      activeId.value = null
    }
  }

  function isActive(id: string): boolean {
    return activeId.value === id
  }

  return {
    activeId: readonly(activeId),
    register,
    activate,
    deactivate,
    stopAll,
    isActive,
  }
}

