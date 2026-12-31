#!/usr/bin/env node
/**
 * Runs `react-native run-android`, booting the default Android emulator first
 * when no device is connected. Pixel_7 is the default because Pixel_10 is too
 * heavy for everyday development; override with LOQ_ANDROID_AVD.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const DEFAULT_AVD = 'Pixel_7';
const BOOT_TIMEOUT_MS = 240_000;
const mobileRoot = path.resolve(import.meta.dirname, '..');
const extraArgs = process.argv.slice(2);

function findSdkRoot() {
  const candidates = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    path.join(os.homedir(), 'Library', 'Android', 'sdk'),
    path.join(os.homedir(), 'Android', 'Sdk'),
  ].filter(Boolean);

  return candidates.find((dir) =>
    existsSync(path.join(dir, 'platform-tools', 'adb')),
  );
}

function adbBinary(sdkRoot) {
  return path.join(sdkRoot, 'platform-tools', 'adb');
}

function connectedDevices(adb) {
  const result = spawnSync(adb, ['devices'], { encoding: 'utf8' });
  if (result.status !== 0) return [];
  return result.stdout
    .split('\n')
    .slice(1)
    .map((line) => line.trim().split(/\s+/))
    .filter(([serial, state]) => serial && state === 'device')
    .map(([serial]) => serial);
}

function runReactNative() {
  const localBin = path.resolve(mobileRoot, '../node_modules/.bin/react-native');
  const command = existsSync(localBin) ? localBin : 'react-native';
  const result = spawnSync(command, ['run-android', ...extraArgs], {
    cwd: mobileRoot,
    stdio: 'inherit',
    env: process.env,
  });
  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }
  process.exit(result.status ?? 1);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForBoot(adb, serial) {
  const deadline = Date.now() + BOOT_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const devices = connectedDevices(adb);
    if (devices.includes(serial)) {
      const booted = spawnSync(
        adb,
        ['-s', serial, 'shell', 'getprop', 'sys.boot_completed'],
        { encoding: 'utf8' },
      );
      if (booted.stdout.trim() === '1') return true;
    }
    await sleep(2000);
  }
  return false;
}

const sdkRoot = findSdkRoot();
if (!sdkRoot) {
  console.error(
    'Could not find the Android SDK. Set ANDROID_HOME or ANDROID_SDK_ROOT.',
  );
  process.exit(1);
}

const adb = adbBinary(sdkRoot);
const emulator = path.join(sdkRoot, 'emulator', 'emulator');
const avd = process.env.LOQ_ANDROID_AVD || DEFAULT_AVD;

// Respect an explicit ANDROID_SERIAL or any already-running emulator/device.
if (!process.env.ANDROID_SERIAL && connectedDevices(adb).length === 0) {
  const available = spawnSync(emulator, ['-list-avds'], { encoding: 'utf8' });
  const avds = (available.stdout || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  if (!avds.includes(avd)) {
    console.error(
      `AVD "${avd}" not found.${
        avds.length ? ` Available AVDs: ${avds.join(', ')}` : ''
      }\nSet LOQ_ANDROID_AVD to choose another AVD.`,
    );
    process.exit(1);
  }

  console.log(`Starting Android emulator ${avd}...`);
  const child = spawn(
    emulator,
    ['-avd', avd, '-netdelay', 'none', '-netspeed', 'full'],
    {
      detached: true,
      stdio: 'ignore',
      env: { ...process.env, ANDROID_HOME: sdkRoot, ANDROID_SDK_ROOT: sdkRoot },
    },
  );
  child.unref();

  const deadline = Date.now() + BOOT_TIMEOUT_MS;
  let serial = null;
  while (Date.now() < deadline && !serial) {
    const devices = connectedDevices(adb);
    if (devices.length > 0) serial = devices[0];
    else await sleep(2000);
  }

  if (!serial || !(await waitForBoot(adb, serial))) {
    console.error(`Timed out waiting for the ${avd} emulator to boot.`);
    process.exit(1);
  }
  console.log(`Emulator ${avd} is ready.`);
}

runReactNative();
