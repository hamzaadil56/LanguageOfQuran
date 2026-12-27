import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PhoneFrame } from './PhoneFrame';
import { PhoneThumbnail } from './PhoneThumbnail';
import { PrimaryButton } from './loq/PrimaryButton';
import { ProgressHeader } from './loq/ProgressHeader';

it('exposes hotspot attributes and callbacks', () => {
  const onHotspot = vi.fn();
  const { container } = render(
    <PrimaryButton label="آگے بڑھیں" hotspot="continue" onClick={() => onHotspot('continue')} />,
  );
  fireEvent.click(container.querySelector('[data-hotspot="continue"]')!);
  expect(onHotspot).toHaveBeenCalledWith('continue');

  const header = render(<ProgressHeader title="آپ کا استاد" stepLabel="قدم ۲ از ۶" progress={0.5} onBack={() => onHotspot('back')} />);
  fireEvent.click(header.container.querySelector('[data-hotspot="back"]')!);
  expect(onHotspot).toHaveBeenLastCalledWith('back');
});

it('scopes theme and hotspot outlines inside the phone frame', () => {
  const { container } = render(<PhoneFrame theme="dark" showHotspots><p>Preview</p></PhoneFrame>);
  const scope = container.querySelector('[data-theme="dark"]');
  expect(scope).not.toBeNull();
  expect(scope?.getAttribute('data-show-hotspots')).toBe('true');
  const thumb = render(<PhoneThumbnail><p>Thumb</p></PhoneThumbnail>);
  expect(thumb.container.querySelector('[inert]')).not.toBeNull();
  expect(screen.getByText('Preview')).toBeInTheDocument();
});
