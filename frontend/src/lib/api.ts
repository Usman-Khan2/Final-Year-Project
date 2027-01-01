const apiBase = import.meta.env.VITE_API_URL ?? "";

export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${apiBase}/api/v1${path}`, {
    ...options,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = Array.isArray(body.message)
      ? body.message[0]
      : body.message;
    throw new Error(message || "Something went wrong. Please try again.");
  }
  return body as T;
}

export async function uploadImage(file: File): Promise<string> {
  const form = new FormData();
  form.append('image', file);
  const response = await fetch(`${apiBase}/api/v1/media/images`, {
    method: 'POST',
    credentials: 'include',
    body: form,
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = Array.isArray(body.message) ? body.message[0] : body.message;
    throw new Error(message || 'Image could not be uploaded.');
  }
  return body.url as string;
}

export async function uploadPrivateImage(file: File): Promise<string> {
  const form = new FormData();
  form.append('image', file);
  const response = await fetch(`${apiBase}/api/v1/media/private-images`, {
    method: 'POST',
    credentials: 'include',
    body: form,
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = Array.isArray(body.message) ? body.message[0] : body.message;
    throw new Error(message || 'Progress photo could not be uploaded.');
  }
  return body.key as string;
}
