import type { TokenCredential } from '@azure/identity';
import { BlobSASPermissions, BlobServiceClient, SASProtocol } from '@azure/storage-blob';
import type { UserDelegationKey } from '@azure/storage-blob';
import type { Files } from '../deps.ts';

const MINUTE_MS = 60_000;
const SAS_MINUTES = 10, KEY_MINUTES = 60, KEY_MARGIN_MINUTES = 10, CLOCK_SKEW_MINUTES = 5;

// The release container: a blob read as text, or a read-only link to it signed by the Function's identity.
export function azureFiles(credential: TokenCredential, account: string, container: string): Files {
  const service = new BlobServiceClient(`https://${account}.blob.core.windows.net`, credential);
  const blobs = service.getContainerClient(container);
  let held: { key: UserDelegationKey; until: number } | null = null;

  // Asked for an hour; used until 10 minutes before it ends, so a link signed with it outlives none of it.
  async function delegationKey(now: number): Promise<UserDelegationKey> {
    if (!held || now >= held.until) {
      const ends = now + KEY_MINUTES * MINUTE_MS;
      const key = await service.getUserDelegationKey(new Date(now - CLOCK_SKEW_MINUTES * MINUTE_MS), new Date(ends));
      held = { key, until: ends - KEY_MARGIN_MINUTES * MINUTE_MS };
    }
    return held.key;
  }

  return {
    async text(name) {
      try {
        return (await blobs.getBlobClient(name).downloadToBuffer()).toString('utf8');
      } catch (err) {
        const { statusCode, code } = err as { statusCode?: number; code?: string };
        if (statusCode === 404 && code !== 'ContainerNotFound') return null;
        throw err;
      }
    },
    async signed(name) {
      const blob = blobs.getBlobClient(name);
      if (!(await blob.exists())) return null;
      const now = Date.now();
      const options = { permissions: BlobSASPermissions.parse('r'), expiresOn: new Date(now + SAS_MINUTES * MINUTE_MS), protocol: SASProtocol.Https };
      return blob.generateUserDelegationSasUrl(options, await delegationKey(now));
    },
  };
}
