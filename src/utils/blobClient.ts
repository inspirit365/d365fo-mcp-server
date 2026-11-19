/**
 * Azure Blob Storage client factory.
 *
 * Two ways to authenticate, checked in this order:
 *   1. AZURE_STORAGE_CONNECTION_STRING — account key / SAS (original behaviour).
 *   2. AZURE_STORAGE_ACCOUNT_URL — Entra ID via DefaultAzureCredential, so no
 *      secret is needed: managed identity on App Service, OIDC/workload identity
 *      in CI (azure/login), or `az login` / VS Code credentials on a dev machine.
 *      For a user-assigned managed identity, set AZURE_CLIENT_ID (read by
 *      DefaultAzureCredential itself).
 *
 * The identity needs a data-plane role on the container or account:
 * Storage Blob Data Reader to download, Storage Blob Data Contributor to upload.
 */

import { BlobServiceClient } from '@azure/storage-blob';
import { DefaultAzureCredential } from '@azure/identity';

export interface BlobAuthOptions {
  connectionString?: string;
  accountUrl?: string;
}

export type BlobAuthMode = 'connection-string' | 'entra-id' | 'none';

function resolve(options?: BlobAuthOptions): { connectionString?: string; accountUrl?: string } {
  return {
    connectionString: options?.connectionString || process.env.AZURE_STORAGE_CONNECTION_STRING || undefined,
    accountUrl: options?.accountUrl || process.env.AZURE_STORAGE_ACCOUNT_URL || undefined,
  };
}

/** Which authentication the current configuration would use. */
export function blobAuthMode(options?: BlobAuthOptions): BlobAuthMode {
  const { connectionString, accountUrl } = resolve(options);
  if (connectionString) return 'connection-string';
  if (accountUrl) return 'entra-id';
  return 'none';
}

/** True when either a connection string or an account URL is configured. */
export function isBlobConfigured(options?: BlobAuthOptions): boolean {
  return blobAuthMode(options) !== 'none';
}

/**
 * Create a BlobServiceClient from the configured authentication.
 * Throws when neither a connection string nor an account URL is set.
 */
export function createBlobServiceClient(options?: BlobAuthOptions): BlobServiceClient {
  const { connectionString, accountUrl } = resolve(options);
  if (connectionString) {
    return BlobServiceClient.fromConnectionString(connectionString);
  }
  if (accountUrl) {
    return new BlobServiceClient(accountUrl, new DefaultAzureCredential());
  }
  throw new Error(
    'Azure Storage not configured: set AZURE_STORAGE_CONNECTION_STRING (account key) ' +
      'or AZURE_STORAGE_ACCOUNT_URL (Entra ID / managed identity)',
  );
}
