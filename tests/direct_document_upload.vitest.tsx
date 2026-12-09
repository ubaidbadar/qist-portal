// @vitest-environment node
import { afterEach, expect, test, vi } from 'vitest';
import axios from 'axios';
import api, { apiPost } from '../src/config/api';
import { uploadDocument } from '../src/features/documents/queries';

vi.mock('../src/config/api', () => ({ default: { put: vi.fn() }, apiPost: vi.fn() }));
afterEach(() => { vi.restoreAllMocks(); vi.clearAllMocks(); });

const signal = new AbortController().signal;
const file = new File(['abc'], 'private-customer-name.pdf', { type: 'application/pdf' });
const upload = () => uploadDocument({ customerId: 'customer' }, file, 'phone_box', '', 'key', vi.fn(), signal);
const url = 'https://api.cloudinary.com/v1_1/fixture/raw/upload';
const ticket = { url, fields: { public_id: 'fixture', signature: 'signed' } };

test('sends file bytes only to Cloudinary and finalizes with their hash and size', async () => {
  vi.mocked(apiPost).mockResolvedValue({ _id: 'doc', processing: 'uploading', directUpload: ticket });
  const provider = vi.spyOn(axios, 'post').mockResolvedValue({});
  vi.mocked(api.put).mockResolvedValue({ data: { data: { processing: 'processing' } } });
  expect(await upload()).toEqual({ processing: 'processing' });
  const [destination, body, options] = provider.mock.calls[0]!;
  expect(destination).toBe(url);
  expect(options?.withCredentials).toBe(false);
  const data = body as FormData;
  expect(data.get('signature')).toBe('signed');
  expect((data.get('file') as File).name).toBe('document');
  expect(await (data.get('file') as File).text()).toBe('abc');
  expect(api.put).toHaveBeenCalledWith('/documents/doc/content', {
    bytes: 3, sha256: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  }, { signal, params: { transfer: 'direct' } });
});

test('a provider failure leaves the intent available for retry', async () => {
  vi.mocked(apiPost).mockResolvedValue({ _id: 'doc', processing: 'uploading', directUpload: ticket });
  vi.spyOn(axios, 'post').mockRejectedValue(new Error('connection lost'));
  await expect(upload()).rejects.toThrow('connection lost');
  expect(api.put).not.toHaveBeenCalled();
});

test('older deployments continue accepting binary content through Qist', async () => {
  vi.mocked(apiPost).mockResolvedValue({ _id: 'doc', processing: 'uploading' });
  vi.mocked(api.put).mockResolvedValue({ data: { data: { processing: 'processing' } } });
  await upload();
  expect(api.put).toHaveBeenCalledWith('/documents/doc/content', file, expect.objectContaining({ signal }));
});
