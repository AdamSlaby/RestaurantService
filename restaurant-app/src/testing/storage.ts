/** Everything in `storage` as one object, so a test can compare it as a whole value. */
export function contentsOf(storage: Storage): Record<string, string> {
  const contents: Record<string, string> = {};
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i)!;
    contents[key] = storage.getItem(key)!;
  }
  return contents;
}
