import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PhoneFrame } from './PhoneFrame';
import { PhoneThumbnail } from './PhoneThumbnail';
import { MemoryRouter } from 'react-router-dom';
import { AppShell } from './AppShell';
import { ChoiceRow } from './loq/ChoiceRow';
import { CompletionToast } from './loq/CompletionToast';
import { LanguageOptionCard } from './loq/LanguageOptionCard';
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

it('keeps the progress header back target and spacer at 44px', () => {
  const withBack = render(
    <ProgressHeader title="آپ کا استاد" stepLabel="قدم ۲ از ۶" progress={0.5} onBack={() => {}} />,
  );
  const back = withBack.container.querySelector('[data-hotspot="back"]')!;
  expect(back.classList.contains('size-11')).toBe(true);
  expect(back.classList.contains('size-10')).toBe(false);
  withBack.unmount();

  const withoutBack = render(
    <ProgressHeader title="آپ کا استاد" stepLabel="قدم ۲ از ۶" progress={0.5} />,
  );
  const spacer = withoutBack.container.querySelector('header > div > span')!;
  expect(spacer.classList.contains('size-11')).toBe(true);
  expect(spacer.classList.contains('size-10')).toBe(false);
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

describe('RTL-safe primitive layout', () => {
  it('uses logical flex directions so the primitives match mobile visual order', () => {
    const { container: button } = render(<PrimaryButton label="آگے" hotspot="continue" onClick={() => {}} />);
    const buttonEl = button.querySelector('[data-hotspot="continue"]')!;
    expect(buttonEl.classList.contains('flex-row')).toBe(true);
    expect(buttonEl.firstElementChild?.textContent).toBe('آگے');
    expect(buttonEl.lastElementChild?.tagName.toLowerCase()).toBe('svg');

    const { container: toast } = render(<CompletionToast title="سبق مکمل" xp={10} />);
    const toastEl = toast.querySelector('[role="status"]')!;
    expect(toastEl.classList.contains('flex-row')).toBe(true);
    expect(toastEl.querySelector('.items-start')).not.toBeNull();

    const { container: option } = render(
      <LanguageOptionCard glyph="ع" name="اردو" description="قومی زبان" selected onSelect={() => {}} hotspot="lang-ur" />,
    );
    expect(option.querySelector('[data-hotspot="lang-ur"] .flex-row')).not.toBeNull();
  });

  it('never uses physical flip classes that mirror under dir="rtl"', () => {
    const { container } = render(
      <>
        <PrimaryButton label="آگے" hotspot="continue" onClick={() => {}} />
        <ProgressHeader title="آپ کا استاد" stepLabel="قدم ۲ از ۶" progress={0.5} onBack={() => {}} />
        <ChoiceRow label="اردو" selected onClick={() => {}} hotspot="choice" />
        <LanguageOptionCard glyph="ع" name="اردو" description="قومی زبان" selected onSelect={() => {}} />
        <LanguageOptionCard glyph="E" name="English" description="Soon" selected={false} disabled badge="جلد" />
        <CompletionToast title="سبق مکمل" xp={10} />
      </>,
    );
    expect(container.querySelectorAll('[class*="row-reverse"], [class*="items-end"], [class*="justify-end"]')).toHaveLength(0);
  });

  it('keeps the progress header as back, title, counter with a start-anchored fill', () => {
    const { container } = render(
      <ProgressHeader title="آپ کا استاد" stepLabel="قدم ۲ از ۶" progress={0.5} onBack={() => {}} />,
    );
    const row = container.querySelector('header > div')!;
    expect(row.children).toHaveLength(3);
    expect(row.children[0].tagName.toLowerCase()).toBe('button');
    expect(row.children[1].tagName.toLowerCase()).toBe('h2');
    expect(row.children[1].textContent).toBe('آپ کا استاد');
    expect(row.children[2].textContent).toBe('قدم ۲ از ۶');

    const track = container.querySelector('header > div:last-child')!;
    expect(track.classList.contains('justify-start')).toBe(true);
  });

  it('keeps nav links at least 44px tall', () => {
    render(
      <MemoryRouter>
        <AppShell />
      </MemoryRouter>,
    );
    const links = screen.getAllByRole('link');
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link.classList.contains('min-h-11')).toBe(true);
    }
  });
});
