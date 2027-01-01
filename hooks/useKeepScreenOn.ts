import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect } from 'react';

// Keeps the screen from turning off while `active`. Each use needs its own tag,
// so that releasing one does not release the others.
export function useKeepScreenOn(active: boolean, tag: string): void {
  useEffect(() => {
    if (!active) return;
    // Only a convenience: if the system refuses, the screen just turns off.
    const activated = activateKeepAwakeAsync(tag).catch(() => {});
    return () => {
      activated.then(() => deactivateKeepAwake(tag)).catch(() => {});
    };
  }, [active, tag]);
}
