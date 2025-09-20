import { useEffect, useState } from 'react';

export function useEventSource(url: string) {
  const [data, setData] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const source = new EventSource(url);

    source.onmessage = (event) => {
      setData(event.data);
    };

    source.onerror = () => {
      setError('Failed to connect to the server.');
      source.close();
    };

    return () => {
      source.close();
    };
  }, [url]);

  return { data, error };
}