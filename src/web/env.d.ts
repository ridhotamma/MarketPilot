declare module '*.css';
declare module '*.html' {
  const bundle: { index: string; files: Record<string, Blob> };
  export default bundle;
}
