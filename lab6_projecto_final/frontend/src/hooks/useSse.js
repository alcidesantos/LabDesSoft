// frontend/src/hooks/useSse.js
import { useEffect, useRef } from "react";

const SSE_URL = import.meta.env.VITE_SSE_URL || "http://localhost:3005/events/alerts";

/**
 * Liga-se ao SSE de alertas e chama onEvent(eventName, payload) por cada evento.
 * Reconecta automaticamente (o EventSource já o faz por omissão).
 */
export function useSse(onEvent) {
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  useEffect(() => {
    const es = new EventSource(SSE_URL);

    es.addEventListener("connected", () => {
      // ligação estabelecida (heartbeat)
    });

    es.addEventListener("alert.created", (e) => {
      try {
        const data = JSON.parse(e.data);
        onEventRef.current?.("alert.created", data.payload ?? data);
      } catch {
        // ignora
      }
    });

    es.onerror = () => {
      // O EventSource reconecta automaticamente; não fazemos nada.
    };

    return () => {
      es.close();
    };
  }, []);
}