import { clsx, type ClassValue } from 'clsx';

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}

export function generateIdentifier(teamKey: string, number: number): string {
  return `${teamKey}-${number}`;
}
