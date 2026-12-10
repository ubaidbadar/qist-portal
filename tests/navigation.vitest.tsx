// @vitest-environment jsdom
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import type { Session } from '@shop/shared';
import App from '../src/app';
import api from '../src/config/api';
import { queryClient } from '../src/app/query_client';
import { signIn, signOut } from '../src/auth/session';

const customerId = '000000000000000000000001';
const customer = { _id: customerId, fullName: 'Test Customer', guarantors: [], homeBranch: null, createdAt: '2026-11-09', cnic: '3310012345671', phone: '03001234567', altPhone: '', address: 'Test address' };
const collections = { date: '2026-11-09', total: 0, count: 0, byMethod: [], byStaff: [] };
const responses: Record<string, unknown> = {
  '/dashboard': { collections, overdue: [], payments: [], contracts: [] },
  '/customers': { items: [], nextCursor: null },
  '/inventory': { items: [], nextCursor: null },
  '/devices': { items: [], nextCursor: null },
  [`/customers/${customerId}`]: customer,
  '/contracts': { items: [], nextCursor: null },
  '/payments/overview': { items: [], nextCursor: null, collections },
  [`/customers/${customerId}/overview`]: { customer, contracts: { items: [], nextCursor: null } },
  '/users/overview': { members: [], branches: [] },
  '/auth/google/config': { enabled: false, clientId: null },
};
let requests: string[];
let pending: (() => void)[];
let fail = false;
function Navigation() {
  const navigate = useNavigate();
  return <button onClick={() => navigate('/customers')}>Test navigation</button>;
}
function mount(path: string) {
  return render(<StrictMode><QueryClientProvider client={queryClient}><MemoryRouter initialEntries={[path]}><Navigation /><App /></MemoryRouter></QueryClientProvider></StrictMode>);
}
async function release() {
  await waitFor(() => expect(pending.length).toBeGreaterThan(0));
  pending.splice(0).forEach((resolve) => resolve());
}
beforeEach(() => {
  requests = []; pending = []; fail = false;
  window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener() {}, removeEventListener() {} });
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(400);
  signIn({ accessToken: 'test', user: { _id: 'owner', role: 'owner', fullName: 'Owner', email: 'owner@example.com', emailVerifiedAt: '2026-11-09', mustChangePassword: false }, org: { name: 'Test shop' }, branches: [] } as unknown as Session);
  api.defaults.adapter = async (config) => {
    requests.push(config.url!);
    await new Promise<void>((resolve) => pending.push(resolve));
    if (fail) throw new Error('Connection failed');
    if (!(config.url! in responses)) throw new Error(`Unexpected request: ${config.url}`);
    return { data: { data: responses[config.url!] }, status: 200, statusText: 'OK', headers: {}, config };
  };
});
afterEach(() => { cleanup(); signOut(); window.google = undefined; vi.restoreAllMocks(); vi.unstubAllGlobals(); responses['/auth/google/config'] = { enabled: false, clientId: null }; });

describe('portal navigation request budget', () => {
  it.each(['/', '/customers', '/inventory', '/contracts', '/payments', `/customers/${customerId}`, '/settings?tab=team', '/contracts/new', `/contracts/new?customerId=${customerId}`])('loads %s with one data request under StrictMode', async (path) => {
    mount(path);
    await waitFor(() => expect(requests).toHaveLength(1));
    expect(screen.queryByLabelText('Loading page')).toBeNull();
    expect(screen.queryByRole('status', { name: 'Loading', exact: true })).toBeNull();
    await release();
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expect(requests).toHaveLength(1);
    expect(screen.queryByRole('alert')).toBeNull();
  });
  it('opens a dedicated account page with existing actions and no additional API calls', async () => {
    mount('/account');
    expect(screen.getByRole('heading', { name: 'Account', exact: true })).toBeTruthy();
    const main = within(document.getElementById('main')!);
    expect(main.getByText('owner@example.com')).toBeTruthy();
    expect(main.getByRole('link', { name: 'Inventory' })).toBeTruthy();
    expect(main.getByRole('link', { name: 'Settings' })).toBeTruthy();
    expect(main.getByRole('button', { name: 'Sign out' })).toBeTruthy();
    const search = main.getByRole('button', { name: 'Search pages and customers' });
    const heading = main.getByRole('heading', { name: 'Account', exact: true });
    expect(heading.closest('header')?.contains(search)).toBe(true);
    expect(search.textContent).toBe('');
    expect(screen.getByRole('navigation', { name: 'Mobile main' }).classList.contains('border-t')).toBe(false);
    fireEvent.click(search);
    expect(await screen.findByRole('combobox', { name: 'Search pages and customers' })).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('combobox', { name: 'Search pages and customers' })).toBeNull());
    expect(requests).toEqual([]);
    fireEvent.click(main.getByRole('link', { name: 'Inventory' }));
    await release();
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expect(requests).toEqual(['/devices']);
  });
  it('redirects the legacy signup URL to the single sign-in screen', async () => {
    signOut();
    mount('/signup');
    expect(await screen.findByRole('heading', { name: 'Sign in to Qist' })).toBeTruthy();
    expect(screen.queryByText(/create an account/i)).toBeNull();
    expect(screen.queryByLabelText(/phone/i)).toBeNull();
    expect(screen.getByLabelText('Email address')).toBeTruthy();
  });

  it('shows one Google sign-in slot and no duplicate modal trigger while config loads', async () => {
    signOut();
    queryClient.removeQueries({ queryKey: ['auth', 'google-config'] });
    mount('/login');

    expect(screen.getByRole('status', { name: 'Loading Google sign-in' }).textContent).toBe('Continue with Google');
    expect(document.querySelectorAll('[data-google-signin-slot]')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: 'Continue with Google' })).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('New to Qist? Use Google above to set up your shop.')).toBeTruthy();

    await waitFor(() => expect(requests).toEqual(['/auth/google/config']));
    await release();
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expect(requests).toHaveLength(1);
  });

  it('starts the SDK before the Google configuration API responds, then renders the official button', async () => {
    signOut();
    queryClient.removeQueries({ queryKey: ['auth', 'google-config'] });
    const initialize = vi.fn();
    const renderButton = vi.fn();
    window.google = { accounts: { id: { initialize, renderButton } } };
    responses['/auth/google/config'] = { enabled: true, clientId: 'test-client-id' };

    mount('/login');
    await waitFor(() => expect(requests).toContain('/auth/google/config'));
    expect(renderButton).not.toHaveBeenCalled();
    await release();
    await waitFor(() => expect(renderButton).toHaveBeenCalledTimes(1));
    expect(initialize).toHaveBeenCalledWith(expect.objectContaining({ client_id: 'test-client-id' }));
  });

  it('does not recreate Google iframes on unrelated component changes or same-width resize events', async () => {
    signOut();
    queryClient.removeQueries({ queryKey: ['auth', 'google-config'] });
    const renderButton = vi.fn();
    const initialize = vi.fn();
    window.google = { accounts: { id: { initialize, renderButton } } };
    responses['/auth/google/config'] = { enabled: true, clientId: 'test-client-id' };

    let resized: (() => void) | undefined;
    class ResizeObserverFake {
      constructor(callback: () => void) { resized = callback; }
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', ResizeObserverFake);

    mount('/login');
    await release();
    await waitFor(() => expect(renderButton).toHaveBeenCalledTimes(1));
    resized?.();
    expect(renderButton).toHaveBeenCalledTimes(1);

    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'fixture@example.invalid' } });
    resized?.();
    expect(renderButton).toHaveBeenCalledTimes(1);
    expect(document.querySelectorAll('[data-google-signin-slot]')).toHaveLength(1);
  });

  it('isolates delayed SDK writes after genuine resize and after unmount', async () => {
    signOut();
    queryClient.removeQueries({ queryKey: ['auth', 'google-config'] });
    const renderButton = vi.fn();
    window.google = { accounts: { id: { initialize: vi.fn(), renderButton } } };
    responses['/auth/google/config'] = { enabled: true, clientId: 'test-race-client-id' };
    let width = 400;
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => width);
    let resized: (() => void) | undefined;
    class Observer {
      constructor(callback: () => void) { resized = callback; }
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', Observer);
    const app = mount('/login');
    const slot = document.querySelector('[data-google-signin-slot]');
    expect(slot).toBeTruthy();
    expect(slot?.classList.contains('h-11')).toBe(true);
    await release();
    await waitFor(() => expect(renderButton).toHaveBeenCalledTimes(1));
    const first = renderButton.mock.calls[0][0] as HTMLElement;
    expect(slot?.contains(first)).toBe(true);
    resized?.();
    expect(renderButton).toHaveBeenCalledTimes(1);

    width = 320;
    resized?.();
    expect(renderButton).toHaveBeenCalledTimes(2);
    const second = renderButton.mock.calls[1][0] as HTMLElement;
    expect(second).not.toBe(first);
    expect(first.isConnected).toBe(false);
    second.append(document.createElement('iframe'));
    // A delayed first SDK operation appends after the second completed.
    first.append(document.createElement('iframe'));
    expect(slot?.querySelectorAll('iframe')).toHaveLength(1);
    expect(slot?.contains(second)).toBe(true);
    expect(document.querySelector('[data-google-signin-slot]')).toBe(slot);

    app.unmount();
    resized?.();
    expect(renderButton).toHaveBeenCalledTimes(2);
    expect(second.isConnected).toBe(false);
  });

  it('keeps the shell mounted and uses zero requests on a fresh cached revisit', async () => {
    const app = mount('/'); await release();
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    fireEvent.click(screen.getByText('Test navigation'));
    await release(); await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expect(requests).toEqual(['/dashboard', '/customers']);
    app.unmount(); mount('/customers');
    expect(screen.queryByLabelText('Loading page')).toBeNull();
    expect(requests).toHaveLength(2);
  });
  it('shows an error after one failed read and makes one explicit retry', async () => {
    fail = true; mount('/payments'); await release();
    await screen.findByText('Connection failed');
    expect(requests).toHaveLength(1);
    fail = false; fireEvent.click(screen.getByRole('button', { name: /try again|retry/i }));
    await release(); await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expect(requests).toHaveLength(2);
    expect(screen.queryByText('Connection failed')).toBeNull();
  });
});
