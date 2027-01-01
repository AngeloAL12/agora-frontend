import { convertFormDataAsync } from 'expo/src/winter/fetch/convertFormData';
import { toUploadPart } from '@/utils/uploadPart';

jest.mock('expo-file-system', () => ({
  File: jest.fn().mockImplementation((uri: string) => ({
    uri,
    bytes: async () => new TextEncoder().encode('file-contents'),
  })),
}));

describe('toUploadPart', () => {
  it('is serialized by Expo fetch with its name, type and contents', async () => {
    const part = toUploadPart({
      uri: 'file:///cache/123.jpg',
      name: 'evidence.jpg',
      type: 'image/jpeg',
    });
    const formData = { entries: () => [['file', part]] } as unknown as FormData;

    const { body } = await convertFormDataAsync(formData, 'boundary');
    const text = new TextDecoder().decode(body);

    expect(text).toContain('name="file"; filename="evidence.jpg"');
    expect(text).toContain('content-type: image/jpeg');
    expect(text).toContain('file-contents');
  });
});
