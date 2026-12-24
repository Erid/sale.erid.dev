import { useEffect, useEffectEvent, useState } from "react"

/**
 * Text that is sent shortly after typing stops, for a value held elsewhere, such as the address.
 * `send` skips the wait.
 */
export function useDelayedInput(value: string, onSend: (value: string) => void) {
  const [input, setInput] = useState(value)
  const [sent, setSent] = useState(value)
  const [lastValue, setLastValue] = useState(value)

  // Follow a change made elsewhere, such as "Clear filters", but never replace what is being
  // typed with the late answer to an earlier change.
  if (value !== lastValue) {
    setLastValue(value)
    if (value !== sent) {
      setSent(value)
      setInput(value)
    }
  }

  function send(next: string) {
    setInput(next)
    if (next === sent) return
    setSent(next)
    onSend(next)
  }

  const sendAfterDelay = useEffectEvent(send)

  useEffect(() => {
    const timer = setTimeout(() => sendAfterDelay(input), 250)
    return () => clearTimeout(timer)
  }, [input])

  return { input, setInput, send }
}
