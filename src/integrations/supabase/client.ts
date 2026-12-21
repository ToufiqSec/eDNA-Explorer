/**
 * Server-side Supabase Storage REST integration for persistent eDNA datasets and reports.
 * Requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in server environment variables.
 */

export interface SupabaseConfigStatus {
  configured: boolean;
  url: string | null;
  storageBuckets: string[];
}

function getSupabaseCredentials(): { cleanUrl: string; serviceKey: string } | null {
  const url = process.env.SUPABASE_URL?.trim() || process.env.VITE_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) return null;
  return {
    cleanUrl: url.replace(/\/+$/, ''),
    serviceKey,
  };
}

function encodeStoragePath(objectPath: string): string {
  return objectPath
    .split('/')
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

export function getSupabaseIntegrationStatus(): SupabaseConfigStatus {
  const creds = getSupabaseCredentials();
  return {
    configured: Boolean(creds),
    url: creds?.cleanUrl || null,
    storageBuckets: ['edna-datasets', 'edna-reports'],
  };
}

export async function mirrorFileToSupabaseStorage(
  bucket: 'edna-datasets' | 'edna-reports',
  objectPath: string,
  content: Buffer,
  contentType: string
): Promise<{ mirrored: boolean; path: string; error?: string }> {
  const creds = getSupabaseCredentials();
  if (!creds) {
    return { mirrored: false, path: objectPath, error: 'Supabase Storage credentials not configured.' };
  }

  try {
    const encodedPath = encodeStoragePath(objectPath);
    const targetUrl = `${creds.cleanUrl}/storage/v1/object/${bucket}/${encodedPath}`;
    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${creds.serviceKey}`,
        apikey: creds.serviceKey,
        'Content-Type': contentType,
        'x-upsert': 'true',
      },
      body: new Uint8Array(content),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      return {
        mirrored: false,
        path: `${bucket}/${objectPath}`,
        error: `Supabase Storage upload failed (${response.status}): ${errText.slice(0, 200)}`,
      };
    }

    return { mirrored: true, path: `${bucket}/${objectPath}` };
  } catch (err) {
    return {
      mirrored: false,
      path: `${bucket}/${objectPath}`,
      error: err instanceof Error ? err.message : 'Supabase Storage upload failed.',
    };
  }
}

export async function downloadFromSupabaseStorage(
  bucket: 'edna-datasets' | 'edna-reports',
  objectPath: string
): Promise<Buffer | null> {
  const creds = getSupabaseCredentials();
  if (!creds) return null;

  try {
    const encodedPath = encodeStoragePath(objectPath);
    const targetUrl = `${creds.cleanUrl}/storage/v1/object/${bucket}/${encodedPath}`;
    const response = await fetch(targetUrl, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${creds.serviceKey}`,
        apikey: creds.serviceKey,
      },
    });
    if (!response.ok) return null;
    const arrayBuf = await response.arrayBuffer();
    return Buffer.from(arrayBuf);
  } catch {
    return null;
  }
}

export async function deleteFromSupabaseStorage(
  bucket: 'edna-datasets' | 'edna-reports',
  objectPath: string
): Promise<boolean> {
  const creds = getSupabaseCredentials();
  if (!creds) return false;

  try {
    const encodedPath = encodeStoragePath(objectPath);
    const targetUrl = `${creds.cleanUrl}/storage/v1/object/${bucket}/${encodedPath}`;
    const response = await fetch(targetUrl, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${creds.serviceKey}`,
        apikey: creds.serviceKey,
      },
    });
    return response.ok;
  } catch {
    return false;
  }
}
