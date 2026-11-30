import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { blobAuthMode, createBlobServiceClient, isBlobConfigured } from '../../src/utils/blobClient.js';

const KEYS = ['AZURE_STORAGE_CONNECTION_STRING', 'AZURE_STORAGE_ACCOUNT_URL'] as const;

describe('blobClient', () => {
  const saved: Record<string, string | undefined> = {};

  beforeEach(() => {
    for (const k of KEYS) {
      saved[k] = process.env[k];
      delete process.env[k];
    }
  });

  afterEach(() => {
    for (const k of KEYS) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  });

  it('reports none and throws when nothing is configured', () => {
    expect(blobAuthMode()).toBe('none');
    expect(isBlobConfigured()).toBe(false);
    expect(() => createBlobServiceClient()).toThrow(/not configured/);
  });

  it('uses Entra ID when only the account URL is set', () => {
    process.env.AZURE_STORAGE_ACCOUNT_URL = 'https://example.blob.core.windows.net/';
    expect(blobAuthMode()).toBe('entra-id');
    const client = createBlobServiceClient();
    expect(client.url).toBe('https://example.blob.core.windows.net/');
  });

  it('prefers the connection string when both are set', () => {
    process.env.AZURE_STORAGE_ACCOUNT_URL = 'https://other.blob.core.windows.net/';
    process.env.AZURE_STORAGE_CONNECTION_STRING =
      'DefaultEndpointsProtocol=https;AccountName=example;AccountKey=ZmFrZQ==;EndpointSuffix=core.windows.net';
    expect(blobAuthMode()).toBe('connection-string');
    expect(createBlobServiceClient().url).toContain('example.blob.core.windows.net');
  });

  it('honours explicit options over the environment', () => {
    expect(blobAuthMode({ accountUrl: 'https://x.blob.core.windows.net/' })).toBe('entra-id');
  });
});
