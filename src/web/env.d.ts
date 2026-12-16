declare module '*.css';
declare module '*.webp' {
  const src: string;
  export default src;
}
declare module '*.html' {
  const bundle: { index: string; files: Record<string, Blob> };
  export default bundle;
}
