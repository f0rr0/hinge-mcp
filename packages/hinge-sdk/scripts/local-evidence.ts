export async function readLocalEvidence<T>(name: string): Promise<T> {
  const path = `research/hinge/captures/${name}`;
  const file = Bun.file(new URL(`../../../${path}`, import.meta.url));
  if (!(await file.exists())) throw new Error(`Missing local capture evidence: ${path}`);
  return (await file.json()) as T;
}
