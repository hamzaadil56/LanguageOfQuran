import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it } from 'vitest';
import ScreensPage from './ScreensPage';

it('shows grouped screens with links to detail pages', () => {
  render(<MemoryRouter><ScreensPage /></MemoryRouter>);
  expect(screen.getByRole('heading', { name: 'Onboarding' })).toBeInTheDocument();
  expect(screen.getByText('Splash')).toBeInTheDocument();
  const link = screen.getByRole('link', { name: /Splash/ });
  expect(link).toHaveAttribute('href', '/screens/splash');
});
