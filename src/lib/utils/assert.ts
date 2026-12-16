export function assertDefined<T>(
  value: T | null | undefined,
  message: string,
): T {
  if (value === null || value === undefined || value === "") {
    throw new Error(message);
  }

  return value;
}
