import { useCallback, useEffect, useState } from 'react';

import { useAuth } from '@/context/AuthContext';
import { readPreferences, savePreferences } from '@/lib/preferencesStorage';

export type AiConsentStatus = 'loading' | 'needed' | 'granted';

// Permission to share chat data with the AI provider, asked once per account
export function useAiConsent() {
  const { user } = useAuth();
  const userId = user?.id;
  const [status, setStatus] = useState<AiConsentStatus>('loading');

  useEffect(() => {
    let isMounted = true;
    setStatus('loading');
    readPreferences()
      .catch(() => null)
      .then((prefs) => {
        if (!isMounted) return;
        const granted =
          userId != null && !!prefs?.aiConsentUserIds?.includes(userId);
        setStatus(granted ? 'granted' : 'needed');
      });
    return () => {
      isMounted = false;
    };
  }, [userId]);

  const accept = useCallback(async () => {
    setStatus('granted');
    if (userId == null) return;
    // If saving fails the permission lasts for this visit and is asked again
    try {
      const prefs = await readPreferences();
      await savePreferences({
        ...prefs,
        aiConsentUserIds: [...(prefs?.aiConsentUserIds ?? []), userId],
      });
    } catch (error) {
      console.warn('No se pudo guardar el permiso de Bufi', error);
    }
  }, [userId]);

  return { status, accept };
}
