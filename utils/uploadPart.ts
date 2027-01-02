import { File } from 'expo-file-system';

type LocalFile = {
  uri: string;
  name: string;
  type: string;
};

/**
 * Builds a multipart part for a local file.
 *
 * Expo's `fetch` rejects React Native's `{ uri, name, type }` objects and only
 * accepts strings, Blobs, or objects exposing `bytes()`. A bare `File` would
 * take its name and type from the cached path, so they are passed explicitly.
 */
export function toUploadPart({ uri, name, type }: LocalFile): Blob {
  const file = new File(uri);

  return { name, type, bytes: () => file.bytes() } as unknown as Blob;
}
