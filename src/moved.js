// This address is retired: the school site now lives at NEW_HOME.
// Devices with nothing left to send go straight there. A device that is still signed in
// first sends its saved work to the database, then goes there.
import { getMeta } from './services/schoolStorage';

const NEW_HOME = 'https://rsr-school.github.io/';
const openedAt = Date.now();

export const goToNewHome = () => window.location.replace(NEW_HOME);

/** True when this device is leaving for the new address. */
export async function leaveIfNothingSaved() {
  let owner = null;
  try {
    owner = await getMeta('userId');
  } catch { /* storage is blocked, so nothing is saved here */ }
  if (owner) return false;
  goToNewHome();
  return true;
}

/** Only just after opening, so nobody is moved in the middle of typing. */
export function leaveWhenAllSent(state) {
  if (state.status === 'ok' && !state.pending && state.lastSyncAt && Date.now() - openedAt < 20000) goToNewHome();
}
